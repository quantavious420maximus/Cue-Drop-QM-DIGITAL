import { describe, expect, it } from 'vitest'
import { accountNetworks } from '../../src/domain/antifrauda/networks'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { simulateLaunch, SIMULATED_LABEL } from '../../src/domain/antifrauda/simulate'
import { launchStats, stoppedAttempts } from '../../src/domain/antifrauda/stats'
import { list } from '../../src/domain/journal'
import { NOW, setup } from './helpers'

function run(seed: number, humans = 40, bots = 30, rate = 10) {
  const store = setup()
  startLaunch(store, { admit_per_tick: rate }, 'o', NOW)
  const r = simulateLaunch(store, { humans, bots, seed }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return { store, summary: r.value }
}

describe('simulateLaunch', () => {
  it('e determinist pentru aceeași sămânță și diferă pentru alta', () => {
    const a = run(7)
    const b = run(7)
    expect(a.summary).toEqual(b.summary)
    expect(launchStats(a.store, NOW)).toEqual(launchStats(b.store, NOW))
    expect(run(8, 40, 30).summary).not.toEqual(a.summary)
  })

  it('boții ies cu scor mai mare decât oamenii', () => {
    const { summary } = run(3)
    expect(summary.average_score.bots).toBeGreaterThan(summary.average_score.humans)
    expect(summary.average_score.bots).toBeGreaterThanOrEqual(70)
    expect(summary.average_score.humans).toBeLessThan(40)
  })

  it('oamenii cumpără, boții sunt opriți', () => {
    const { store, summary } = run(5, 20, 20)
    expect(summary).toMatchObject({ humans: 20, bots: 20, admitted: 40, attempts: 40 })
    expect(summary.orders).toBe(20)
    expect(summary.by_decision.trece).toBe(20)
    expect(summary.by_decision.verificare + summary.by_decision.coada_lenta).toBe(20)
    expect(summary.tickets).toBeGreaterThanOrEqual(20)
    expect([...store.orders.values()].every((o) => o.email.includes('.') && !o.email.startsWith('bilet'))).toBe(true)
  })

  it('trece prin funcțiile reale: coadă, scor, jurnal, coadă lentă', () => {
    const { store, summary } = run(11, 10, 12, 4)
    expect(summary.ticks).toBe(Math.ceil(22 / 4))
    expect(list(store, { type: 'queue.joined' }).length).toBeGreaterThanOrEqual(22)
    expect(list(store, { type: 'risk.scored' })).toHaveLength(22)
    expect([...store.queue.values()].some((e) => e.lane === 'slow')).toBe(true)
  })

  it('tot ce creează e synthetic: true, iar boții se găsesc ca rețea', () => {
    const { store } = run(2, 6, 9)
    expect([...store.attempts.values()].every((a) => a.synthetic && a.simulated)).toBe(true)
    expect([...store.queue.values()].every((e) => e.synthetic)).toBe(true)
    expect([...store.orders.values()].every((o) => o.synthetic)).toBe(true)
    expect([...store.tickets.values()].every((t) => t.synthetic)).toBe(true)
    expect([...store.fans.values()].filter((f) => f.email.includes('sim') || f.email.startsWith('bilet')).every((f) => f.synthetic)).toBe(true)
    const ours = store.journal.all().filter((e) => /^(cart|order|ticket|queue|risk|launch)\./.test(e.type))
    expect(ours.length).toBeGreaterThan(30)
    expect(ours.every((e) => e.synthetic)).toBe(true)
    expect(SIMULATED_LABEL).toBe('Boți simulați de noi')
    const nets = accountNetworks(store)
    expect(nets.length).toBeGreaterThanOrEqual(1)
    expect(nets[0].members.length).toBeGreaterThanOrEqual(9)
    expect(JSON.stringify(nets)).not.toMatch(/bilet\d/)
  })

  it('cere o lansare pornită și numere întregi, cu un singur participant cel puțin', () => {
    const store = setup()
    expect(simulateLaunch(store, { humans: 5, bots: 5, seed: 1 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'LAUNCH_NOT_ACTIVE' }] })
    startLaunch(store, {}, 'o', NOW)
    for (const bad of [{ humans: 0, bots: 0 }, { humans: -1, bots: 3 }, { humans: 1.5, bots: 3 }, { humans: 5000, bots: 1 }]) {
      expect(simulateLaunch(store, { ...bad, seed: 1 }, NOW).ok).toBe(false)
    }
    expect(simulateLaunch(store, { humans: 1, bots: 0, seed: Number.NaN }, NOW).ok).toBe(false)
    expect(store.attempts.size).toBe(0)
  })

  it('doar oameni: toți cumpără; doar boți: nimeni nu cumpără', () => {
    expect(run(4, 8, 0).summary).toMatchObject({ orders: 8, by_decision: { trece: 8 } })
    const bots = run(4, 0, 10).summary
    expect(bots.orders).toBeLessThan(3)
    expect(bots.average_score.humans).toBe(0)
  })
})

describe('launchStats din jurnal', () => {
  it('numără coada, admiterile, biletele și motivele opririlor', () => {
    const { store, summary } = run(9, 15, 15, 5)
    const stats = launchStats(store, new Date(0))
    expect(stats.admitted).toBe(30 + stats.by_decision.coada_lenta * 0) // normal lane only: 30 sessions
    expect(stats.in_queue).toBe(stats.by_decision.coada_lenta) // cei din coada lentă încă așteaptă
    expect(stats.sold_tickets).toBe(summary.tickets)
    expect(stats.by_decision).toEqual(summary.by_decision)
    expect(stats.stopped.length).toBeGreaterThan(0)
    const top = stats.stopped[0]
    expect(top.count).toBeGreaterThan(0)
    expect(stats.stopped.map((s) => s.count)).toEqual([...stats.stopped.map((s) => s.count)].sort((a, b) => b - a))
    expect(stats.stopped.find((s) => s.rule === 'over_limit')).toMatchObject({ label: 'Peste limita de bilete pe persoană' })
    expect(stats.stopped.find((s) => s.rule === 'too_fast')?.count).toBeGreaterThan(0)
  })

  it('numără doar de la `since` încolo; fără nimic, totul e zero', () => {
    const { store } = run(9, 5, 5)
    const later = launchStats(store, new Date(NOW.getTime() + 1000))
    expect(later).toEqual({ in_queue: 0, admitted: 0, sold_tickets: 0, stopped: [], by_decision: { trece: 0, verificare: 0, coada_lenta: 0 } })
    expect(launchStats(setup(), new Date(0))).toEqual(later)
  })

  it('tabelul opririlor are motive în cuvinte, e-mailuri mascate și stare', () => {
    const { store } = run(9, 5, 12)
    const rows = stoppedAttempts(store, new Date(0))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.simulated && r.buyer.includes('***') && r.reasons.length > 0 && r.fan_id !== null)).toBe(true)
    expect(rows.every((r) => r.reasons.every((x) => x.text.endsWith('.') || x.text.endsWith(')') || x.text.length > 20))).toBe(true)
    expect(rows.some((r) => r.status === 'În coada lentă')).toBe(true)
    expect(rows[0].score).toBeGreaterThanOrEqual(rows[rows.length - 1].score - 100)
    expect(JSON.stringify(rows)).not.toMatch(/@example\.test"[^}]*bilet\d/)
  })
})
