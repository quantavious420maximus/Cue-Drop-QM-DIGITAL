import { describe, expect, it } from 'vitest'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { setDemoClock } from '../../src/domain/control/take'
import { controlView } from '../../src/domain/control/view'
import { dayFrames } from '../../src/domain/control/day'
import { finViewOf } from '../../src/domain/financiar/access'
import { financeNow } from '../../src/domain/financiar/clock'
import { invoiceRows } from '../../src/domain/financiar/views'
import { finPanel, type FinPanel } from '../../src/domain/financiar/panel'
import { startPrepared } from '../../src/domain/scenarii/engine'
import { HARD_EVENING, HARD_EVENING_ID } from '../../src/domain/scenarii/seara-grea'
import { createFinanciarResolvers } from '../../src/twin/financiar-resolvers'
import { controlStore } from '../control/helpers'

/**
 * UX-001 (P0 validation, docs/ux-master/02-P0.md). They compare the figures of one place as the surfaces of Event Control get them, at the
 * same real instant: every surface that shows the stock of a bar at a moment shows the same value.
 */

const REAL = new Date('2026-12-04T20:00:00Z')

describe('UX-001: one snapshot, one figure', () => {
  it('KPI of an open zone and the sector row of the right column come from the same telemetry step (same poll answer)', () => {
    const store = controlStore()
    const v = controlView(store, REAL, ALL_SCOPE, null, 'sector-2') // Zona Nibiru Arena
    expect(v.zone?.live).toBeTruthy()
    const row = v.sectors.find((s) => s.id === v.zone!.id)!
    expect(v.zone!.live!.people).toBe(row.people)
    expect(v.zone!.live!.fill).toBe(row.fill)
  })

  // UX-001 fixed: the place panel (FinancePanel -> scena_finPanel) used to be read at financeNow(), an instant on the accounts' calendar, and
  // stockAt() then added the demo clock offset a second time (82% vs 55%; on the hard evening bar 6 showed 7.3% vs 14.4%). The resolver now
  // passes the real instant; finPanel reads only the invoices on the accounts' calendar. These go through the resolver, the real call site.
  const panelStock = (store: ReturnType<typeof controlStore>, id: string, now: Date): number =>
    (createFinanciarResolvers(store, () => now).Query.scena_finPanel(null, { id, level: 'place' }, { access: { kind: 'owner' } } as never) as FinPanel).stock[0].level

  it('the place panel shows the same stock as the right column for the same bar at the same moment (real clock)', () => {
    const store = controlStore()
    const view = controlView(store, REAL, ALL_SCOPE, null)
    const board = view.stock.find((s) => s.id === 'bar-3')!
    expect(panelStock(store, 'bar-3', REAL)).toBeCloseTo(board.stock, 6)
  })

  it('the place panel shows the same stock as the right column with the demo clock on a festival evening', () => {
    const store = controlStore()
    expect(setDemoClock(store, { day: '2026-07-09', minute: 22 * 60 }, REAL).ok).toBe(true)
    const view = controlView(store, REAL, ALL_SCOPE, null)
    const board = view.stock.find((s) => s.id === 'bar-3')!
    expect(panelStock(store, 'bar-3', REAL)).toBeCloseTo(board.stock, 6)
  })

  it('on the prepared hard evening bar 6 shows the counted level in the place panel and in the right column', async () => {
    const store = controlStore()
    const T0 = new Date('2026-12-12T17:00:00Z')
    expect((await startPrepared(store, HARD_EVENING_ID, T0)).ok).toBe(true)
    const board = controlView(store, T0, ALL_SCOPE, null).stock.find((s) => s.id === HARD_EVENING.bar_id)!
    expect(board.stock).toBeCloseTo(HARD_EVENING.stock, 3)
    expect(panelStock(store, HARD_EVENING.bar_id, T0)).toBeCloseTo(board.stock, 6)
  })

  it('the overdue invoices of the panel are still read on the accounts calendar (same list as the invoices page)', () => {
    const store = controlStore()
    expect(setDemoClock(store, { day: '2026-07-09', minute: 22 * 60 }, REAL).ok).toBe(true)
    const accounts = invoiceRows(store, finViewOf(ALL_SCOPE), financeNow(store, REAL)).filter((r) => r.status === 'restanta')
    const place = accounts.find((r) => r.work_point_id)!.work_point_id
    const panel = finPanel(store, place, 'place', REAL, ALL_SCOPE)!
    const expected = accounts.filter((r) => r.work_point_id === place)
    expect(panel.overdue.length).toBeGreaterThan(0)
    expect(panel.overdue.map((o) => [o.id, o.days_late]).sort()).toEqual(expected.map((r) => [r.invoice.id, r.days_late]).sort())
  })

  it('the place panel stock is the control stock when stockAt gets the real instant (what the existing stock test checks)', () => {
    const store = controlStore()
    expect(setDemoClock(store, { day: '2026-07-09', minute: 22 * 60 }, REAL).ok).toBe(true)
    const view = controlView(store, REAL, ALL_SCOPE, null)
    const panel = finPanel(store, 'bar-3', 'place', REAL, ALL_SCOPE)!
    expect(panel.stock[0].level).toBeCloseTo(view.stock.find((s) => s.id === 'bar-3')!.stock, 9)
  })

  // Interpolation is NOT the cause of the 13,919 / 13,985 / 14,056 gap: between two 4-minute day frames the straight line the cursor draws
  // (components/control/frames.ts) is within a few people of the exact simulated value. The gap comes from moments: see 02-P0.md.
  it('interpolated day frames stay within a few people of the exact view of the same instant (cursor mode)', () => {
    const store = controlStore()
    expect(setDemoClock(store, { day: '2026-07-09', minute: 14 * 60 }, REAL).ok).toBe(true)
    const f = dayFrames(store, REAL, ALL_SCOPE)
    // an instant halfway between two frames in the evening
    const i = f.t.findIndex((t) => t > REAL.getTime() + 3 * 3600_000)
    const mid = (f.t[i] + f.t[i + 1]) / 2
    const exact = controlView(store, REAL, ALL_SCOPE, null, null, { at: new Date(mid), mode: 'future', clamped: false })
    let maxGap = 0
    f.sector_ids.forEach((id, k) => {
      const lerp = (f.people[i][k] + f.people[i + 1][k]) / 2
      const real = exact.sectors.find((s) => s.id === id)!.people
      maxGap = Math.max(maxGap, Math.abs(lerp - real))
    })
    expect(maxGap).toBeLessThanOrEqual(5)
  })
})
