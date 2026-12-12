import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub, ROLE_COOKIE, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { moneyScope } from '../../src/domain/bani/access'
import { csvOf } from '../../src/domain/bani/tables'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { runTool } from '../../src/domain/qm/tools'
import { handleReport } from '../../src/lib/report-server'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { MemorySink } from '../../src/domain/ingest/sink'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { at, controlStore } from '../control/helpers'
import { postOf, scopeFor } from '../mesaje/helpers'
import { ctxFor } from '../qm/helpers'

const NOW = at(22, 14)
const store = controlStore()
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const role = (r: 'organizator' | 'client' | 'artist' | 'echipa'): Access => ({ kind: 'role', claim: { role: r, sub: '-' } })

const finance = postOf(store, '13')
const financeTeam = postOf(store, '13', 'sef_echipa')
const field = postOf(store, '47', 'executie')
const otherHead = postOf(store, '47')

describe('paginile cu bani: organizator, proprietar și șeful Financiar', () => {
  it('cine deschide', () => {
    const open = (a: Access | null) => canView(store, a, { page: 'bani' }, NOW)
    expect(open(OWNER)).toBe(true)
    expect(open(role('organizator'))).toBe(true)
    expect(open(asPost(finance.id))).toBe(true)
  })
  it('cine nu: un post de teren, un șef de alt departament, un șef de echipă, client, artist, echipă, fără sesiune', () => {
    const open = (a: Access | null) => canView(store, a, { page: 'bani' }, NOW)
    expect(open(asPost(field.id))).toBe(false)
    expect(open(asPost(otherHead.id))).toBe(false)
    expect(open(asPost(financeTeam.id))).toBe(false)
    expect(open(asPost('nu-exista'))).toBe(false)
    for (const r of ['client', 'artist', 'echipa'] as const) expect(open(role(r)), r).toBe(false)
    expect(open(null)).toBe(false)
  })
  it('un link de post expirat nu mai deschide nimic, nici la Financiar', () => {
    expect(canView(store, { kind: 'role', claim: { role: 'post', sub: postSub(finance.id, 'link-9999') } }, { page: 'bani' }, NOW)).toBe(false)
  })
  it('moneyScope pe scopuri', () => {
    expect(moneyScope(ALL_SCOPE)).toBe(true)
    expect(moneyScope(scopeFor(store, finance.id))).toBe(true)
    expect(moneyScope(scopeFor(store, field.id))).toBe(false)
    expect(moneyScope(scopeFor(store, otherHead.id))).toBe(false)
    expect(moneyScope(null)).toBe(false)
  })
  it('căile: postul lui Financiar ajunge la paginile cu bani, un client nu', () => {
    const post: RoleClaim = { role: 'post', sub: postSub(finance.id) }
    for (const p of ['/consola/venituri', '/consola/parteneri', '/consola/parteneri/stand-1', '/consola/raport', '/consola/export/venituri/pe-ore']) {
      expect(roleAllowsPath(post, p), p).toBe(true)
      expect(roleAllowsPath({ role: 'organizator', sub: '-' }, p), p).toBe(true)
      expect(roleAllowsPath({ role: 'client', sub: '-' }, p), p).toBe(false)
      expect(roleAllowsPath({ role: 'artist', sub: 'x' }, p), p).toBe(false)
    }
    // the report's route is open to every session past the gate, like the brief's, and answers 403 itself (tested below)
    expect(roleAllowsPath(post, '/api/raport')).toBe(true)
    expect(roleAllowsPath(post, '/consola/facturi')).toBe(false)
  })
})

describe('exportul CSV', () => {
  it('fiecare tabel are BOM, antet și rânduri; un tabel necunoscut dă null', () => {
    for (const [page, slugs] of [['venituri', ['pe-ore', 'pe-zile', 'locuri', 'produse', 'bilete', 'recomandari']], ['parteneri', ['parteneri']], ['raport', ['zile', 'probleme', 'venituri', 'lectii']]] as const) {
      for (const slug of slugs) {
        const f = csvOf(store, NOW, page, slug)
        expect(f, `${page}/${slug}`).not.toBeNull()
        expect(f!.body.startsWith('﻿')).toBe(true)
        expect(f!.body.split('\r\n').length).toBeGreaterThan(1)
        expect(f!.filename).toBe(`scena-${page}-${slug}.csv`)
      }
    }
    expect(csvOf(store, NOW, 'venituri', 'nu-exista')).toBeNull()
  })
  it('raportul unui partener are orele lui', () => {
    const f = csvOf(store, NOW, 'parteneri', 'partener-stand-1', 'stand-1')
    expect(f).not.toBeNull()
    expect(f!.body).toContain('Ora;Oameni în medie')
  })
})

describe('QM și banii', () => {
  it('organizatorul primește cifrele; un post de teren primește un refuz fără cifre', () => {
    const ok = runTool(ctxFor(store, ALL_SCOPE, NOW), 'revenue_today', {})
    expect(ok.ok).toBe(true)
    expect(ok.data.spend_lei).toBeGreaterThan(0)
    const best = runTool(ctxFor(store, ALL_SCOPE, NOW), 'best_place', { kind: 'bar' })
    expect(best.ok && best.data.place).toBeTruthy()
    for (const id of [field.id, otherHead.id, financeTeam.id]) {
      for (const tool of ['revenue_today', 'best_place']) {
        const r = runTool(ctxFor(store, scopeFor(store, id), NOW), tool, {})
        expect(r.ok, `${tool} ${id}`).toBe(false)
        expect(JSON.stringify(r.data)).toBe('{}')
      }
    }
    expect(runTool(ctxFor(store, scopeFor(store, finance.id), NOW), 'revenue_today', {}).ok).toBe(true)
  })
})

describe('fiecare pagină și rută cu bani își verifică singură sesiunea', () => {
  const files = ['src/app/consola/venituri/page.tsx', 'src/app/consola/parteneri/page.tsx', 'src/app/consola/parteneri/[id]/page.tsx', 'src/app/consola/raport/page.tsx']
  it.each(files)('%s cheamă requireView pe pagina „bani”', (file) => {
    const src = readFileSync(file, 'utf8')
    expect(src).toContain('requireView(')
    expect(src).toContain("page: 'bani'")
  })
  it('ruta de export răspunde 403 înainte de orice date', () => {
    const src = readFileSync('src/app/consola/export/[pagina]/[tabel]/route.ts', 'utf8')
    expect(src).toContain("page: 'bani'")
    expect(src.indexOf('403')).toBeGreaterThan(-1)
    expect(src.indexOf("page: 'bani'")).toBeLessThan(src.indexOf('csvOf('))
  })
  it('acțiunea de confirmare trece prin scopul sesiunii, nu prin parolă oarbă', () => {
    const src = readFileSync('src/app/consola/venituri/actions.ts', 'utf8')
    expect(src).toContain('scopeForAccess(')
    expect(src).toContain('confirmAdvice(')
  })
})

describe('ruta /api/raport', () => {
  const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
  const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: 'sk-ant-TEST' }
  const exp = Math.floor(NOW.getTime() / 1000) + 3600
  const cookie = async (claim: RoleClaim | 'owner' | null): Promise<string> => (claim === null ? '' : claim === 'owner' ? `${GATE_COOKIE}=${await signSession(SECRET, exp)}` : `${ROLE_COOKIE}=${await signRoleSession(SECRET, claim, exp)}`)
  const mk = (calls: { n: number }): QmDeps => ({
    env: ENV,
    now: () => NOW,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => ({ messages: { create: async () => { calls.n++; return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Au intrat 99999999 de oameni.' }] } as never } } }) as ClaudeLike,
    fetch: (() => Promise.reject(new Error('nu aici'))) as typeof fetch,
    limiters: newLimiters(),
  })
  const call = async (claim: RoleClaim | 'owner' | null, d: QmDeps) => handleReport(new Request('http://localhost/api/raport', { method: 'POST', headers: { ...(claim ? { cookie: await cookie(claim) } : {}), 'content-type': 'application/json' }, body: '{}' }), d, new MemorySink())

  it('fără sesiune 401; client, artist, echipă, post de teren și alt șef 403, fără niciun apel la model', async () => {
    const calls = { n: 0 }
    const d = mk(calls)
    expect((await call(null, d)).status).toBe(401)
    for (const claim of [{ role: 'client', sub: 'x' }, { role: 'artist', sub: 'x' }, { role: 'echipa', sub: 'x' }, { role: 'post', sub: postSub(field.id) }, { role: 'post', sub: postSub(otherHead.id) }] as RoleClaim[]) expect((await call(claim, d)).status, claim.role + claim.sub).toBe(403)
    expect(calls.n).toBe(0)
  })
  it('organizatorul, proprietarul și șeful Financiar primesc rezumatul; o cifră inventată duce la șablonul local', async () => {
    const calls = { n: 0 }
    const d = mk(calls)
    for (const who of ['owner', { role: 'organizator', sub: '-' }, { role: 'post', sub: postSub(finance.id) }] as (RoleClaim | 'owner')[]) {
      const r = await call(who, d)
      expect(r.status).toBe(200)
      const body = (await r.json()) as { source: string; fallback_reason: string; facts: { title: string } }
      expect(body.source).toBe('local')
      expect(body.fallback_reason).toBe('ungrounded_numbers')
      expect(body.facts.title).toBe('Raportul de după eveniment')
    }
    expect(calls.n).toBe(3)
  })
  it(`cel mult ${6} pe oră pentru o sesiune, apoi 429 fără cerere în plus la model`, async () => {
    const calls = { n: 0 }
    const d = mk(calls)
    for (let i = 0; i < 6; i++) expect((await call('owner', d)).status).toBe(200)
    expect((await call('owner', d)).status).toBe(429)
    expect(calls.n).toBe(6)
  })
})
