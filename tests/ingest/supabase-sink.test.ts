import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { toStored } from '../../src/domain/ingest/events'
import { SupabaseSink } from '../../src/domain/ingest/supabase-sink'
import { StoreUnavailableError, type FetchLike } from '../../src/domain/remote-store'
import { getTwinStore } from '../../src/twin/context'
import { valid } from './helpers'

interface Call {
  url: string
  method: string
  headers: Record<string, string>
  body: string | null
}

function fake(answer: (call: Call) => { status?: number; json?: unknown; headers?: Record<string, string> }): { fetch: FetchLike; calls: Call[] } {
  const calls: Call[] = []
  const fetchImpl: FetchLike = async (url, init) => {
    const call: Call = { url, method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string>, body: typeof init?.body === 'string' ? init.body : null }
    calls.push(call)
    const a = answer(call)
    return new Response(a.json === undefined ? null : JSON.stringify(a.json), { status: a.status ?? 200, headers: a.headers })
  }
  return { fetch: fetchImpl, calls }
}

const sink = (f: FetchLike): SupabaseSink => new SupabaseSink({ url: 'https://abc.supabase.co', key: 'anon-fixture', accessKey: 'access-fixture', fetch: f })
const events = () => {
  const v = valid(getTwinStore(), Date.now())
  return [v.gate(), v.payment(), v.stock()].map((e) => toStored(e, new Date(Date.UTC(2026, 6, 9, 18, 0, 0))))
}

describe('Supabase: sinkul prin PostgREST', () => {
  it('adaugă cu ignore-duplicates și numără ce a intrat din răspuns', async () => {
    const batch = events()
    const { fetch, calls } = fake(() => ({ json: [{ id: batch[0].id }, { id: batch[2].id }] }))
    const out = await sink(fetch).append(batch, Date.now())
    expect(out).toEqual({ accepted: 2, duplicates: 1 })
    const c = calls[0]
    expect(c.method).toBe('POST')
    expect(c.url).toBe('https://abc.supabase.co/rest/v1/scena_events?on_conflict=id&select=id')
    expect(c.headers.Prefer).toBe('resolution=ignore-duplicates,return=representation')
    expect(c.headers.apikey).toBe('anon-fixture')
    expect(c.headers['x-scena-key']).toBe('access-fixture')
    expect(JSON.parse(c.body as string)).toHaveLength(3)
    // what is sent is the stored row: no hash of a wristband in it
    expect(c.body).not.toMatch(/wristband|consent/)
  })
  it('trimite received_at, ora Scenei la ușă, nu o lasă pe seama ceasului bazei de date', async () => {
    const { fetch, calls } = fake(() => ({ json: [] }))
    await sink(fetch).append(events(), Date.UTC(2026, 6, 9, 18, 0, 0))
    const rows = JSON.parse(calls[0].body as string) as { ts: string; received_at: string }[]
    expect(rows.every((r) => r.received_at === '2026-07-09T18:00:00.000Z')).toBe(true)
  })

  it('un lot gol nu face nicio cerere', async () => {
    const { fetch, calls } = fake(() => ({ json: [] }))
    expect(await sink(fetch).append([], 0)).toEqual({ accepted: 0, duplicates: 0 })
    expect(calls).toHaveLength(0)
  })

  it('o eroare a bazei de date devine StoreUnavailableError, fără corpul răspunsului', async () => {
    const { fetch } = fake(() => ({ status: 500, json: { message: 'secret intern' } }))
    await expect(sink(fetch).append(events(), 0)).rejects.toBeInstanceOf(StoreUnavailableError)
    await expect(sink(fetch).append(events(), 0)).rejects.toThrow(/nu au putut fi salvate/)
  })

  it('citește minutele pe pagini de 1000 și le transformă în numere', async () => {
    const page = (n: number) => Array.from({ length: n }, (_, i) => ({ minute: '2026-07-09T18:04:00+00:00', kind: 'gate_in', ref: `g${i}`, count: '3', amount: 0 }))
    const { fetch, calls } = fake((c) => ({ status: 206, json: c.headers.Range === '0-999' ? page(1000) : page(7) }))
    const rows = await sink(fetch).minutes({ fromMs: Date.parse('2026-07-09T18:00:00Z'), toMs: Date.parse('2026-07-09T19:00:00Z'), series: ['gate_in', 'gate_out'] })
    expect(rows).toHaveLength(1007)
    expect(rows[0]).toMatchObject({ series: 'gate_in', count: 3, minute: Date.parse('2026-07-09T18:04:00Z') })
    expect(calls.map((c) => c.headers.Range)).toEqual(['0-999', '1000-1999'])
    expect(calls[0].url).toContain('kind=in.(gate_in,gate_out)')
    expect(calls[0].url).toContain('minute=gte.2026-07-09T18%3A00%3A00.000Z')
  })

  it('cere și agregatele epocii demo (gate_in.e7) și le numără ca serie de bază cu epocă', async () => {
    const f = fake((c) => ({ json: c.url.includes('scena_event_minutes') ? [{ minute: '2026-07-09T18:04:00+00:00', kind: 'gate_in.e7', ref: 'p1', count: 4, amount: 0 }, { minute: '2026-07-09T18:04:00+00:00', kind: 'gate_in', ref: 'p1', count: 1, amount: 0 }, { minute: '2026-07-09T18:04:00+00:00', kind: 'ciudat', ref: 'p1', count: 9, amount: 0 }] : [] }))
    const rows = await sink(f.fetch).minutes({ fromMs: 0, toMs: Date.now(), series: ['gate_in'], epoch: 7 })
    expect(f.calls[0].url).toContain('kind=in.(gate_in,gate_in.e7)')
    expect(rows.map((r) => [r.series, r.epoch, r.count])).toEqual([['gate_in', 7, 4], ['gate_in', 0, 1]])
    await sink(f.fetch).minutes({ fromMs: 0, toMs: Date.now(), series: ['gate_in'] })
    expect(f.calls[1].url).toContain('kind=in.(gate_in)')
  })

  it('totalurile pe zi, ultimul eveniment și sănătatea', async () => {
    const f = fake((c) => {
      if (c.url.includes('scena_event_days')) return { json: [{ day: '2026-07-09', kind: 'gate_in', ref: 'p1', count: 12, amount: 0 }] }
      if (c.url.includes('select=received_at')) return { json: [{ received_at: '2026-07-09T18:04:11+00:00' }] }
      if (c.url.includes('scena_event_minutes')) return { json: [{ minute: '2026-07-09T18:04:00+00:00' }] }
      return { json: [] }
    })
    const s = sink(f.fetch)
    expect(await s.days(['2026-07-09'], ['gate_in'])).toEqual([{ day: '2026-07-09', series: 'gate_in', epoch: 0, ref: 'p1', count: 12, amount: 0 }])
    expect(await s.lastReceivedAt()).toBe(Date.parse('2026-07-09T18:04:11Z'))
    expect(await s.health()).toEqual({ reachable: true, last_minute: Date.parse('2026-07-09T18:04:00Z') })
    expect((await sink(fake(() => ({ status: 503, json: {} })).fetch).health()).reachable).toBe(false)
    expect(await s.days([], ['gate_in'])).toEqual([])
  })

  it('numără respingerile cu funcția din SQL și statisticile producătorilor cu un HEAD numărat', async () => {
    const f = fake((c) => (c.method === 'HEAD' ? { headers: { 'content-range': '*/60' } } : c.url.includes('rpc/') ? { status: 204 } : { json: [{ received_at: '2026-07-09T18:04:11+00:00' }] }))
    const s = sink(f.fetch)
    await s.noteRejects('porti', { unknown_gate: 2 }, Date.now())
    expect(f.calls[0].url).toBe('https://abc.supabase.co/rest/v1/rpc/scena_note_reject')
    expect(JSON.parse(f.calls[0].body as string)).toEqual({ p_source: 'porti', p_reason: 'unknown_gate', p_n: 2 })
    const stats = await s.producerStats(['porti'], Date.parse('2026-07-09T18:05:00Z'))
    expect(stats).toEqual([{ source: 'porti', last_received_at: Date.parse('2026-07-09T18:04:11Z'), rows_last_5min: 60 }])
    expect(f.calls.find((c) => c.method === 'HEAD')?.headers.Prefer).toBe('count=exact')
  })

  it('refuză un URL fără https', () => {
    expect(() => new SupabaseSink({ url: 'http://exemplu.ro', key: 'k' })).toThrow(/https/)
  })
})

describe('supabase/scena_events.sql', () => {
  const sql = readFileSync(join(__dirname, '../../supabase/scena_events.sql'), 'utf8')
  it('se poate rula de două ori: tot ce creează e „if not exists”, „or replace” sau precedat de „drop … if exists”', () => {
    for (const m of sql.matchAll(/^create (table|index|trigger|policy|function|or replace function)\b[^\n]*/gim)) {
      const line = m[0].toLowerCase()
      if (line.startsWith('create table') || line.startsWith('create index')) expect(line).toContain('if not exists')
    }
    expect(sql).toMatch(/create trigger scena_events_aggregate/)
    expect(sql).toMatch(/drop trigger if exists scena_events_aggregate/)
    for (const name of ['scena_events_insert', 'scena_events_select', 'scena_event_minutes_select', 'scena_event_days_select', 'scena_event_rejects_select']) expect(sql).toContain(`drop policy if exists ${name}`)
    expect(sql).not.toMatch(/^\s*drop table/im)
    expect(sql).not.toMatch(/^\s*truncate/im)
  })
  it('securitatea la nivel de rând e pornită peste tot și politicile folosesc scena_key_ok()', () => {
    for (const t of ['scena_events', 'scena_event_minutes', 'scena_event_days', 'scena_event_rejects']) expect(sql).toContain(`alter table public.${t} enable row level security`)
    expect(sql).toMatch(/create policy scena_events_insert[^;]*with check \(public\.scena_key_ok\(\)\)/)
    expect(sql).toMatch(/create policy scena_events_select[^;]*using \(public\.scena_key_ok\(\)\)/)
    // the existing function is only called, never redefined
    expect(sql).not.toMatch(/create or replace function public\.scena_key_ok/i)
    // the only definition is a stub that denies, made only when the function does not exist at all
    const stub = /if to_regprocedure\('public\.scena_key_ok\(\)'\) is null then\s+create function public\.scena_key_ok\(\) returns boolean language sql stable as 'select false';\s+end if;/
    expect(sql).toMatch(stub)
    expect(sql.match(/^\s*create [^\n]*function public\.scena_key_ok/gim)).toHaveLength(1)
  })
  it('trigger-ul pune epoca emițătorului în kind (gate_in.e7), ca sinkul să o poată filtra', () => {
    expect(sql).toMatch(/if new\.payload \? 'epoch' then\s+s := s \|\| '\.e' \|\| \(new\.payload->>'epoch'\);/)
  })
  it('ține minutele și zilele cu un trigger, id-ul e cheia primară și există index pe received_at', () => {
    expect(sql).toMatch(/id\s+text primary key/)
    expect(sql).toMatch(/primary key \(minute, kind, ref\)/)
    expect(sql).toMatch(/after insert on public\.scena_events[\s\S]*for each row/)
    expect(sql).toMatch(/security definer/)
    expect(sql).toMatch(/create index if not exists scena_events_received_idx/)
    expect(sql).toMatch(/7 days/)
  })
  it('ziua de festival se taie la 06:00 ora Bucureștiului, la fel ca dayKeyOf din aplicație', () => {
    expect(sql).toMatch(/\(new\.ts at time zone 'Europe\/Bucharest'\) - interval '6 hours'/)
    expect(sql).not.toMatch(/at time zone 'UTC'\) - interval '6 hours'/)
  })
  it('nu are coloane pentru brățări, acorduri sau persoane', () => {
    expect(sql).not.toMatch(/^\s+(wristband|consent|email|phone)\b/im)
  })
})
