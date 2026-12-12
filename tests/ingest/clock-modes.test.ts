import { describe, expect, it } from 'vitest'
import { controlState, writeControl } from '../../src/domain/control/state'
import { setDemoClock } from '../../src/domain/control/take'
import { simulatedTrace, telemetryTrace } from '../../src/domain/control/telemetry'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { demoEpoch, ingestConfig, writeEmitter } from '../../src/domain/ingest/config'
import { generateWindow, startCursor } from '../../src/domain/ingest/emitter'
import { loadLiveFeed } from '../../src/domain/ingest/feed'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { PRODUCERS } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import type { Store } from '../../src/domain/store'
import { controlStore } from '../control/helpers'
import { iso, liveStore, valid } from './helpers'

const demo = PRODUCERS[0]
const HOURS: [number, number][] = [[0, 30], [3, 30], [5, 59], [6, 1], [13, 59], [14, 1], [18, 30], [23, 59]]
type Mode = 'iulie real' | 'în afara lui iulie (program reluat)' | 'ceas demo'
const MODES: Mode[] = ['iulie real', 'în afara lui iulie (program reluat)', 'ceas demo']

function setup(mode: Mode, h: number, m: number): { store: Store; now: Date } | null {
  const store = liveStore()
  if (mode === 'iulie real') return { store, now: new Date(Date.UTC(2026, 6, 9, h, m, 17)) }
  if (mode === 'în afara lui iulie (program reluat)') return { store, now: new Date(Date.UTC(2026, 10, 27, h, m, 17)) }
  const now = new Date(Date.UTC(2026, 10, 27, 1, 22, 40))
  const minute = (h < 12 ? h + 24 : h) * 60 + m
  if (minute >= 1800) return null // the demo clock stops at 06:00
  const r = setDemoClock(store, { day: '2026-07-09', minute }, now)
  expect(r.ok).toBe(true)
  return { store, now }
}

/** Starts an epoch the way the route does and plays ticks through the real ingest code until the cursor reaches now. */
async function run(store: Store, now: Date, sink: MemorySink, epoch = 1) {
  const cursor0 = startCursor(store, now)
  writeEmitter(store, { running: true, cursor_ms: cursor0, epoch, clock_offset_min: controlState(store).clock_offset_min }, now)
  let cursor = cursor0
  let sent = 0
  let covered = cursor0
  for (let i = 0; i < 80; i++) {
    const r = generateWindow(store, now, cursor, { epoch })
    expect(r.coveredUntilMs).toBeLessThanOrEqual(now.getTime())
    for (let k = 0; k < r.events.length; k += 500) {
      const out = await ingestBatch({ store, sink, producer: demo, body: { events: r.events.slice(k, k + 500) }, now })
      expect(out.ok).toBe(true)
      if (out.ok) expect(out.result, JSON.stringify(out.result.errors.slice(0, 3))).toMatchObject({ rejected: 0 })
    }
    sent += r.events.length
    cursor = covered = r.coveredUntilMs
    if (!r.more) break
  }
  return { cursor0, covered, sent }
}

describe('emițătorul în toate modurile de ceas', () => {
  for (const mode of MODES) {
    for (const [h, m] of HOURS) {
      const label = `${mode}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      it(label, async () => {
        const s = setup(mode, h, m)
        if (!s) return
        const { store, now } = s
        const sink = new MemorySink()
        const { cursor0, covered, sent } = await run(store, now, sink)
        // the cursor is never ahead of the real clock, and neither is what a tick covers
        expect(cursor0).toBeLessThanOrEqual(now.getTime())
        expect(covered).toBeLessThanOrEqual(now.getTime())
        expect(cursor0).toBeGreaterThanOrEqual(now.getTime() - 23 * 3_600_000)
        const sim = simulatedTrace(store, now).at(-1)!
        if (sim.totals.entered > 0) {
          expect(sent, 'the simulation has people inside, so something must be sent').toBeGreaterThan(0)
          // what was sent lands in the minutes the live telemetry reads
          await loadLiveFeed(store, sink, now)
          const live = telemetryTrace(store, now).at(-1)!
          expect(Math.abs(live.totals.entered - sim.totals.entered)).toBeLessThanOrEqual(sim.gates.length)
          expect(controlView(store, now, ALL_SCOPE, null).data.no_data).toBe(false)
        } else {
          expect(sent).toBe(0)
        }
      })
    }
  }

  it('înainte de deschidere sau după sfârșitul zilei nu există „deschidere” în trecut: cursorul e chiar ora de acum', () => {
    const closed = setup('iulie real', 13, 59)!
    expect(startCursor(closed.store, closed.now)).toBe(closed.now.getTime())
    const ended = setup('iulie real', 6, 1)!
    expect(startCursor(ended.store, ended.now)).toBe(ended.now.getTime())
  })

  it('un cursor în viitor se aduce la ora de acum și se scrie în last_error, nu blochează în tăcere', () => {
    const store = controlStore()
    const now = new Date(Date.UTC(2026, 10, 27, 1, 22, 40))
    writeEmitter(store, { running: true, cursor_ms: now.getTime() + 3 * 3_600_000 }, now)
    const e = ingestConfig(store).emitter
    expect(e.cursor_ms).toBe(now.getTime())
    expect(e.last_error).toMatch(/Cursorul/)
    writeEmitter(store, { cursor_ms: now.getTime() - 1000 }, now)
    expect(ingestConfig(store).emitter.cursor_ms).toBe(now.getTime() - 1000)
  })
})

describe('epoci ale emițătorului', () => {
  const at = new Date(Date.UTC(2026, 10, 27, 1, 22, 40))
  const clock = (store: Store, minute: number) => setDemoClock(store, { day: '2026-07-09', minute }, at)

  it('după ce se mută ceasul demo, evenimentele vechi ale emițătorului nu se mai numără; după o epocă nouă numără doar ale ei', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    clock(store, 18 * 60 + 30)
    await run(store, at, sink, 1)
    await loadLiveFeed(store, sink, at)
    const first = telemetryTrace(store, at).at(-1)!.totals.entered
    expect(first).toBeGreaterThan(10_000)

    clock(store, 20 * 60) // the clock moves, the emitter has not restarted
    expect(demoEpoch(store)).toBe(-1)
    await loadLiveFeed(store, sink, at)
    expect(telemetryTrace(store, at).at(-1)!.totals.entered, 'old epoch must not show under the new clock').toBe(0)

    await run(store, at, sink, 2)
    await loadLiveFeed(store, sink, at)
    const sim = simulatedTrace(store, at).at(-1)!
    const second = telemetryTrace(store, at).at(-1)!.totals.entered
    expect(Math.abs(second - sim.totals.entered)).toBeLessThanOrEqual(sim.gates.length)
    expect(second).not.toBe(first + sim.totals.entered) // not a sum of the two periods
  })

  it('un start nou în același ceas începe o epocă nouă: nu se dublează, nu rămâne un amestec', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    clock(store, 18 * 60 + 30)
    await run(store, at, sink, 1)
    await run(store, at, sink, 2)
    await loadLiveFeed(store, sink, at)
    const sim = simulatedTrace(store, at).at(-1)!
    expect(Math.abs(telemetryTrace(store, at).at(-1)!.totals.entered - sim.totals.entered)).toBeLessThanOrEqual(sim.gates.length)
  })

  it('evenimentele producătorilor reali nu au epocă și se numără mereu; doar emițătorul demo are voie să trimită epoch', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    clock(store, 18 * 60 + 30)
    const t = at.getTime() - 5_000
    const porti = PRODUCERS[1]
    const v = valid(store, t, 'porti')
    const out = await ingestBatch({ store, sink, producer: porti, body: { events: [v.gate({ id: 'porti-real-1' }), v.gate({ id: 'porti-real-2', epoch: 3 })] }, now: at })
    expect(out.ok && out.result.errors).toEqual([{ index: 1, reason: 'epoch_not_allowed' }])
    await run(store, at, sink, 1)
    clock(store, 20 * 60)
    await loadLiveFeed(store, sink, at)
    // the old demo epoch is gone, the real scan is still there
    const view = controlView(store, at, ALL_SCOPE, null)
    expect(view.totals.entered).toBe(1)
    expect(iso(t)).toBeTruthy()
    writeControl(store, { ...controlState(store) })
  })
})
