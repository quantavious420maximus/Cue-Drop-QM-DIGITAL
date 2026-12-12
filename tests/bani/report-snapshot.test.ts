import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { templateReport, whyMissing, type ReportFacts } from '../../src/domain/bani/report'
import { sameSnapshot, snapshotDigest, snapshotRef, takeReportSnapshot } from '../../src/domain/bani/report-snapshot'
import { composeReport } from '../../src/domain/bani/report-text'
import { revenueView } from '../../src/domain/bani/revenue'
import { issuesAt } from '../../src/domain/control/issues'
import { takeAction } from '../../src/domain/control/take'
import { MemorySink } from '../../src/domain/ingest/sink'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import type { Store } from '../../src/domain/store'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { translator } from '../../src/lib/i18n'
import { newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { handleReport, STALE } from '../../src/lib/report-server'
import { at, controlStore } from '../control/helpers'

/**
 * UX-019: the report is one frozen dataset taken at one instant. The tiles, the tables and the summary (local or written by Claude) come out of it, and the
 * summary route writes from that same dataset or refuses.
 */

const T = at(22, 14)
const LATER = at(23, 40)
const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'

function deps(store: Store, now: Date, opts: { key?: boolean; say?: (facts: ReportFacts) => string; calls?: { n: number } } = {}): QmDeps {
  const env: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ...(opts.key ? { ANTHROPIC_API_KEY: 'sk-ant-TEST' } : {}) }
  return {
    env,
    now: () => now,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () =>
      ({
        messages: {
          create: async (body: { messages: { content: string }[] }) => {
            if (opts.calls) opts.calls.n++
            return { stop_reason: 'end_turn', content: [{ type: 'text', text: (opts.say ?? (() => 'Au intrat 99999999 de oameni.'))(JSON.parse(body.messages[0].content) as ReportFacts) }] } as never
          },
        },
      }) as unknown as ClaudeLike,
    fetch: (() => Promise.reject(new Error('nu aici'))) as typeof fetch,
    limiters: newLimiters(),
  }
}

async function ask(d: QmDeps, body: unknown, now: Date): Promise<{ status: number; body: Record<string, unknown> }> {
  const cookie = `${GATE_COOKIE}=${await signSession(SECRET, Math.floor(now.getTime() / 1000) + 3600)}`
  const res = await handleReport(new Request('http://localhost/api/raport', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(body) }), d, new MemorySink())
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

afterEach(() => void vi.restoreAllMocks())

describe('raportul: un singur set de date înghețat', () => {
  it('o citire, un instant: cifrele casetelor și faptele textului sunt aceleași numere', async () => {
    const store = controlStore()
    const rev = revenueView(store, T)
    const snap = await takeReportSnapshot(store, T, rev)
    expect(snap.taken_at).toBe(T.toISOString())
    expect(snap.money.spend).toBe(rev.totals.spend)
    expect(snap.money.payments).toBe(rev.totals.payments)
    // the tile (the money) and the text (the facts) are the same figure, and the same count of payments
    expect(snap.facts.revenue.spend_lei).toBe(Math.round(snap.money.spend / 100))
    expect(snap.facts.revenue.payments).toBe(snap.money.payments)
    expect(snap.facts.revenue.tickets_lei).toBe(Math.round(snap.money.tickets / 100))
    expect(snap.facts.revenue.basket_lei).toBe(snap.money.basket === null ? null : Math.round(snap.money.basket / 100))
    for (const lang of ['ro', 'en'] as const) expect(ungroundedNumbers(templateReport(snap.facts, lang), [snap.facts]), lang).toEqual([])
  })

  it('e înghețat: nimic din el nu se mai poate schimba după ce a fost luat', async () => {
    const snap = await takeReportSnapshot(controlStore(), T)
    expect(Object.isFrozen(snap)).toBe(true)
    expect(Object.isFrozen(snap.facts.revenue)).toBe(true)
    expect(Object.isFrozen(snap.facts.attendance.days[0])).toBe(true)
    expect(() => void ((snap.facts.revenue as { payments: number }).payments = 1)).toThrow()
    expect(() => void ((snap.money as { spend: number }).spend = 1)).toThrow()
  })

  it('amprenta numește setul: aceeași citire dă aceeași amprentă, alt instant sau altă cifră dă alta', async () => {
    const store = controlStore()
    const a = await takeReportSnapshot(store, T)
    const b = await takeReportSnapshot(store, T)
    expect(a.digest).toMatch(/^[0-9a-f]{64}$/)
    expect(b.digest).toBe(a.digest)
    expect((await takeReportSnapshot(store, LATER)).digest).not.toBe(a.digest)
    expect(await snapshotDigest({ taken_at: a.taken_at, facts: a.facts, money: { ...a.money, payments: a.money.payments + 1 } })).not.toBe(a.digest)
    expect(sameSnapshot(a, { taken_at: a.taken_at, digest: a.digest })).toBe(true)
    expect(sameSnapshot(a, { taken_at: a.taken_at, digest: 'f'.repeat(64) })).toBe(false)
  })

  it('referința din cerere: doar un instant ISO și o amprentă întreagă', () => {
    const ok = { taken_at: T.toISOString(), digest: 'a'.repeat(64) }
    expect(snapshotRef(ok)).toEqual(ok)
    for (const bad of [null, {}, { taken_at: 'ieri', digest: ok.digest }, { taken_at: ok.taken_at, digest: 'abc' }, { taken_at: '2026-07-09', digest: ok.digest }, { taken_at: 5, digest: ok.digest }]) expect(snapshotRef(bad), JSON.stringify(bad)).toBeNull()
  })
})

describe('ruta rezumatului scrie din setul paginii sau deloc', () => {
  it('cu referința paginii, mai târziu: textul poartă cifrele casetelor, nu pe cele de la ora cererii', async () => {
    const store = controlStore()
    const page = await takeReportSnapshot(store, T)
    const present = await takeReportSnapshot(store, LATER)
    // the day went on: read now, the money is another figure
    expect(present.facts.revenue.spend_lei).not.toBe(page.facts.revenue.spend_lei)
    expect(present.facts.revenue.payments).not.toBe(page.facts.revenue.payments)

    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const r = await ask(deps(store, LATER), { taken_at: page.taken_at, digest: page.digest, lang: 'ro' }, LATER)
    expect(r.status).toBe(200)
    expect(r.body.taken_at).toBe(page.taken_at)
    expect(r.body.digest).toBe(page.digest)
    expect(r.body.facts).toEqual(page.facts)
    expect(r.body.text).toBe(templateReport(page.facts, 'ro'))
    expect(r.body.text).toContain(page.facts.revenue.spend_lei_text)
    expect(r.body.text).not.toContain(present.facts.revenue.spend_lei_text)
  })

  it('și textul scris de Claude primește exact faptele paginii', async () => {
    const store = controlStore()
    const page = await takeReportSnapshot(store, T)
    let seen: ReportFacts | null = null
    const d = deps(store, LATER, { key: true, say: (facts) => ((seen = facts), `S-au încasat ${facts.revenue.spend_lei_text} de lei din ${facts.revenue.payments} plăți. Cifrele sunt simulate.`) })
    const r = await ask(d, { taken_at: page.taken_at, digest: page.digest, lang: 'ro' }, LATER)
    expect(r.status).toBe(200)
    expect(r.body.source).toBe('claude')
    expect(seen).toEqual(page.facts)
    expect(r.body.text).toContain(`${page.facts.revenue.payments} plăți`)
  })

  it('datele s-au schimbat de la deschiderea paginii: 409, niciun text, nicio cerere la model', async () => {
    const store = controlStore()
    const page = await takeReportSnapshot(store, T)
    const issue = issuesAt(store, T).find((x) => x.suggested_actions.length > 0 && x.chain.decides && !x.kind.startsWith('factura') && !x.kind.startsWith('buget'))!
    expect(takeAction(store, issue.key, issue.suggested_actions[0].kind, issue.chain.decides!.id, new Date(T.getTime() - 60_000)).ok).toBe(true)
    const calls = { n: 0 }
    const r = await ask(deps(store, LATER, { key: true, calls }), { taken_at: page.taken_at, digest: page.digest, lang: 'ro' }, LATER)
    expect(r.status).toBe(409)
    expect(r.body).toEqual({ error: STALE, stale: true })
    expect(calls.n).toBe(0)
  })

  it('o amprentă care nu e a setului și un instant din viitor sunt refuzate la fel', async () => {
    const store = controlStore()
    const page = await takeReportSnapshot(store, T)
    expect((await ask(deps(store, LATER), { taken_at: page.taken_at, digest: '0'.repeat(64) }, LATER)).status).toBe(409)
    const ahead = await takeReportSnapshot(store, LATER)
    expect((await ask(deps(store, T), { taken_at: ahead.taken_at, digest: ahead.digest }, T)).status).toBe(409)
  })

  it('fără referință (o pagină mai veche) răspunde din prezent și spune din ce set a scris', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = controlStore()
    const r = await ask(deps(store, T), {}, T)
    const own = await takeReportSnapshot(store, T)
    expect(r.status).toBe(200)
    expect(r.body.taken_at).toBe(own.taken_at)
    expect(r.body.digest).toBe(own.digest)
  })
})

describe('rezumatul local: în limba paginii, cu un mesaj pe înțelesul omului', () => {
  it('pagina în engleză primește șablonul local în engleză, din aceleași fapte', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = controlStore()
    const page = await takeReportSnapshot(store, T)
    const en = await ask(deps(store, T), { taken_at: page.taken_at, digest: page.digest, lang: 'en' }, T)
    expect(en.body.source).toBe('local')
    expect(en.body.text).toBe(templateReport(page.facts, 'en'))
    expect(en.body.text).toMatch(/people came in/)
    expect(en.body.text).not.toMatch(/au intrat/)
    expect((await composeReport(page.facts, null, 'en')).text).toBe(templateReport(page.facts, 'en'))
    expect((await composeReport(page.facts, null)).text).toBe(templateReport(page.facts, 'ro'))
  })

  it('motivul tehnic ajunge doar în jurnalul serverului; mesajul de pe ecran nu vorbește de chei', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = controlStore()
    await ask(deps(store, T), {}, T)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toContain('no_key')
    await ask(deps(store, T, { key: true }), {}, T)
    expect(String(warn.mock.calls[1][0])).toContain('ungrounded_numbers')
    for (const lang of ['ro', 'en'] as const) {
      const t = translator(lang)
      for (const key of ['pg.rep.fallback', 'pg.rep.stale', 'pg.rep.err'] as const) expect(t(key), `${lang} ${key}`).not.toMatch(/chei|\bkey|verificare|check|model/i)
    }
    expect(translator('ro')('pg.rep.fallback')).toBe('Rezumatul automat nu a putut fi folosit; afișăm rezumatul local.')
    // the component shows the dictionary sentence, never the reason the server sends for its tests
    const src = readFileSync('src/components/bani/report-summary.tsx', 'utf8')
    expect(src).not.toContain('fallback_reason')
    expect(src).toContain("t('pg.rep.fallback')")
    expect(src).toContain('snapshot.digest')
  })
})

describe('o cifră care lipsește spune de ce, niciodată „n/a”', () => {
  it('fiecare lipsă are câteva cuvinte, în ambele limbi', async () => {
    const f = (await takeReportSnapshot(controlStore(), T)).facts
    const none: ReportFacts = { ...f, issues: { ...f.issues, total: 0 }, revenue: { ...f.revenue, payments: 0 } }
    const some: ReportFacts = { ...f, issues: { ...f.issues, total: 3 }, revenue: { ...f.revenue, payments: 9 } }
    expect(whyMissing(none, 'first_action')).toBe('pg.rep.na.noIssues')
    expect(whyMissing(some, 'first_action')).toBe('pg.rep.na.noDecision')
    expect(whyMissing(none, 'resolve')).toBe('pg.rep.na.noIssues')
    expect(whyMissing(some, 'resolve')).toBe('pg.rep.na.noneResolved')
    expect(whyMissing(some, 'median_answer')).toBe('pg.rep.na.noRealAnswer')
    expect(whyMissing(some, 'topup')).toBe('pg.rep.na.notMeasured')
    expect(whyMissing(some, 'peak')).toBe('pg.rep.na.notMeasured')
    expect(whyMissing(none, 'basket')).toBe('pg.rep.na.noPayments')
    expect(whyMissing(none, 'best_place')).toBe('pg.rep.na.noPayments')
    expect(whyMissing(some, 'top_product')).toBe('pg.rep.na.noSales')
    for (const lang of ['ro', 'en'] as const) for (const what of ['first_action', 'resolve', 'median_answer', 'topup', 'basket', 'best_place', 'top_product', 'peak'] as const) expect(translator(lang)(whyMissing(some, what))).not.toMatch(/n\/a/i)
  })

  it('pagina raportului nu mai scrie „n/a” și ia fiecare cifră din setul înghețat', () => {
    const src = readFileSync('src/app/consola/raport/page.tsx', 'utf8')
    expect(src).not.toContain("'pg.money.na'")
    expect(src).not.toMatch(/\brev\.(totals|tickets)\b/)
    expect(src).not.toContain('reportFacts(')
    expect(src.match(/takeReportSnapshot\(/g)).toHaveLength(1)
    expect(src).toContain("t('pg.rep.snapshot'")
  })
})
