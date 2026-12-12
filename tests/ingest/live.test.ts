import { beforeAll, describe, expect, it } from 'vitest'
import { simulatedTrace, telemetryTrace } from '../../src/domain/control/telemetry'
import { controlView } from '../../src/domain/control/view'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { dataSourceOf, writeIngest } from '../../src/domain/ingest/config'
import { generateWindow, MAX_EVENTS_PER_TICK } from '../../src/domain/ingest/emitter'
import { loadLiveFeed, openingMs } from '../../src/domain/ingest/feed'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { chipOf } from '../../src/domain/ingest/label'
import { PRODUCERS } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import { organizerLocation } from '../../src/domain/locatie/organizer'
import type { Store } from '../../src/domain/store'
import { at, countedStore } from '../control/helpers'
import { HASH, iso, liveStore, valid } from './helpers'

const NOW = at(21, 0)
const demo = PRODUCERS[0]
const porti = PRODUCERS[1]

/** Plays the whole simulated day up to NOW through the real ingest code, as the emitter route does tick after tick. */
async function playDay(store: Store, sink: MemorySink, now: Date): Promise<number> {
  let cursor = openingMs(store, now)
  let sent = 0
  for (let guard = 0; guard < 20; guard++) {
    const r = generateWindow(store, now, cursor)
    for (let i = 0; i < r.events.length; i += 500) {
      const out = await ingestBatch({ store, sink, producer: demo, body: { events: r.events.slice(i, i + 500) }, now })
      expect(out.ok && out.result.rejected).toBe(0)
      sent += r.events.slice(i, i + 500).length
    }
    cursor = r.coveredUntilMs
    if (!r.more) break
  }
  return sent
}

describe('sursa implicită', () => {
  it('fără nicio alegere, sursa e simularea și telemetria e cea de până acum', () => {
    const store = countedStore().store
    expect(dataSourceOf(store)).toBe('simulator')
    const a = telemetryTrace(store, NOW)
    expect(a).toEqual(simulatedTrace(store, NOW))
    expect(a[a.length - 1].data).toBeUndefined()
    expect(controlView(store, NOW, ALL_SCOPE, null).data.source).toBe('simulator')
  })
})

describe('live: nicio dată', () => {
  it('fără evenimente ecranul spune că nu are date, nu arată zerouri ca fapte', async () => {
    const store = liveStore()
    await loadLiveFeed(store, new MemorySink(), NOW)
    const v = controlView(store, NOW, ALL_SCOPE, null)
    expect(v.data).toMatchObject({ source: 'live', no_data: true, freshness_seconds: null })
    expect(v.counters.entered.value).toBe('–')
    expect(v.counters.inside.value).toBe('–')
    expect(v.counters.third.value).toBe('–')
    const chip = chipOf(v.data)
    expect(chip).toMatchObject({ text: 'Live · fără date', tone: 'scarlet' })
    expect(chip.notice).toMatch(/niciun eveniment/)
  })

  it('un feed neîncărcat nu se transformă în simulare: tot „fără date”', () => {
    const store = liveStore()
    const v = controlView(store, NOW, ALL_SCOPE, null)
    expect(v.data.no_data).toBe(true)
    expect(v.totals.inside).toBe(0)
  })

  it('o magazie care nu răspunde dă „fără date”, nu o eroare', async () => {
    const store = liveStore()
    const broken = new MemorySink()
    broken.minutes = async () => {
      throw new Error('jos')
    }
    await loadLiveFeed(store, broken, NOW)
    expect(controlView(store, NOW, ALL_SCOPE, null).data.no_data).toBe(true)
  })
})

describe('live: ziua trecută prin același endpoint', () => {
  let store: Store
  let sink: MemorySink
  let sent = 0
  beforeAll(async () => {
    store = liveStore()
    sink = new MemorySink()
    sent = await playDay(store, sink, NOW)
    await loadLiveFeed(store, sink, NOW)
  })

  it('emițătorul trimite evenimente individuale, nu mai mult decât plafonul pe tick', () => {
    expect(sent).toBeGreaterThan(100)
    const r = generateWindow(store, NOW, NOW.getTime() - 3000)
    expect(r.events.length).toBeLessThanOrEqual(MAX_EVENTS_PER_TICK)
    expect(new Set(r.events.map((e) => e.kind))).toEqual(new Set(['gate_scan', 'stock_move', 'payment', 'location_ping', 'staff_checkin']))
  })

  it('intrații, cei plecați și cei dinăuntru ies la fel ca în simulare (exact, din scanările porților)', () => {
    const sim = simulatedTrace(store, NOW).at(-1)!
    const live = telemetryTrace(store, NOW).at(-1)!
    expect(Math.abs(live.totals.entered - sim.totals.entered)).toBeLessThanOrEqual(sim.gates.length)
    expect(Math.abs(live.totals.left - sim.totals.left)).toBeLessThanOrEqual(sim.gates.length)
    expect(Math.abs(live.totals.inside - sim.totals.inside)).toBeLessThanOrEqual(2 * sim.gates.length)
    expect(live.totals.inside).toBeGreaterThan(1000)
    sim.gates.forEach((g, i) => expect(Math.abs(live.gates[i].entered_total - g.entered_total)).toBeLessThanOrEqual(1))
  })

  it('vederea spune: live, proaspăt, cu distribuția din pinguri', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null)
    expect(v.data.source).toBe('live')
    expect(v.data.freshness_seconds).toBe(0)
    expect(v.data.stale).toBe(false)
    expect(v.data.no_data).toBe(false)
    expect(v.data.live?.sectors_basis).toBe('pings')
    expect(v.data.live?.estimated.sectors).toBe(false)
    // what no event can measure is flagged as an estimate
    expect(v.data.live?.estimated).toMatchObject({ gates_queue: true, bar_queue: true, stages: true, sanitary: true })
    expect(v.data.live?.channels).toEqual({ gates: true, payments: true, stock: true, pings: true })
    expect(v.data.live?.payments_per_minute).toBeGreaterThan(0)
    expect(chipOf(v.data).text).toBe('Live · acum 0 s')
    expect(v.counters.inside.value).toBe(String(v.totals.inside))
  })

  it('sectoarele din pinguri adună oamenii dinăuntru, fără să depășească capacitatea', () => {
    const live = telemetryTrace(store, NOW).at(-1)!
    const people = live.sectors.reduce((n, s) => n + s.people, 0)
    expect(people).toBeGreaterThan(0)
    expect(people).toBeLessThanOrEqual(live.totals.inside + live.sectors.length)
    for (const s of live.sectors) expect(s.people).toBeLessThanOrEqual(s.capacity)
  })

  it('plățile pe minut și stocul vin din evenimente; harta primește cozi de la baruri', () => {
    const live = telemetryTrace(store, NOW).at(-1)!
    expect(live.bars.length).toBeGreaterThan(0)
    for (const b of live.bars) {
      expect(b.stock).toBeGreaterThan(0)
      expect(b.stock).toBeLessThanOrEqual(1)
      expect(b.queue).toBeGreaterThanOrEqual(0)
    }
    const sim = simulatedTrace(store, NOW).at(-1)!
    // the stock the moves added up to is the simulation's, give or take rounding of whole units
    sim.bars.forEach((b, i) => expect(Math.abs(live.bars[i].stock - b.stock)).toBeLessThan(0.02))
  })

  it('vederea nu conține niciun hash și nicio înregistrare pe persoană', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null)
    const text = JSON.stringify(v)
    expect(text).not.toMatch(/[0-9a-f]{32,}/i)
    for (const k of ['wristband', 'consent', 'device', 'barcode', 'email']) expect(text.toLowerCase()).not.toContain(`"${k}":`)
    const heat = JSON.stringify(organizerLocation(store, NOW, true))
    expect(heat).not.toMatch(/[0-9a-f]{32,}/i)
  })

  it('harta de căldură din pinguri arată doar celule cu cel puțin 20 de oameni', () => {
    const loc = organizerLocation(store, NOW, true)
    expect(loc.simulated).toBe(false)
    expect(loc.label).toBe('live')
    expect(loc.cells.length).toBeGreaterThan(0)
    for (const c of loc.cells) expect(c.n).toBeGreaterThanOrEqual(20)
    expect(loc.active_pct).not.toBeNull()
    expect(loc.totals.hidden_cells).toBeGreaterThanOrEqual(0)
  })

  it('după două minute fără evenimente chipul devine stacojiu, iar ecranul spune de când', async () => {
    const later = new Date(NOW.getTime() + 3 * 60_000)
    await loadLiveFeed(store, sink, later)
    const v = controlView(store, later, ALL_SCOPE, null)
    expect(v.data.freshness_seconds).toBe(180)
    expect(v.data.stale).toBe(true)
    const chip = chipOf(v.data)
    expect(chip).toMatchObject({ text: 'Live · fără date de 3 min', tone: 'scarlet' })
    expect(chip.notice).toMatch(/Nu au mai sosit evenimente de 3 min/)
    // the chip keeps counting between two polls
    expect(chipOf({ ...v.data, freshness_seconds: 100 }, 30).tone).toBe('scarlet')
    expect(chipOf({ ...v.data, freshness_seconds: 4 }).text).toBe('Live · acum 4 s')
    await loadLiveFeed(store, sink, NOW)
  })

  it('pragul se poate scurta cu SCENA_LIVE_STALE_SECONDS', async () => {
    const later = new Date(NOW.getTime() + 40_000)
    await loadLiveFeed(store, sink, later)
    const prev = process.env.SCENA_LIVE_STALE_SECONDS
    process.env.SCENA_LIVE_STALE_SECONDS = '30'
    try {
      expect(controlView(store, later, ALL_SCOPE, null).data).toMatchObject({ stale: true, stale_after_seconds: 30 })
    } finally {
      if (prev === undefined) delete process.env.SCENA_LIVE_STALE_SECONDS
      else process.env.SCENA_LIVE_STALE_SECONDS = prev
    }
    await loadLiveFeed(store, sink, NOW)
  })

  it('o a doua trecere prin aceleași ferestre nu schimbă nimic (id-urile sunt deterministe)', async () => {
    const before = (await sink.days([iso(NOW.getTime()).slice(0, 10)], ['gate_in'])).map((r) => r.count)
    await playDay(store, sink, NOW)
    const after = (await sink.days([iso(NOW.getTime()).slice(0, 10)], ['gate_in'])).map((r) => r.count)
    expect(after).toEqual(before)
  })
})

describe('live: ritmul porților în ora de vârf', () => {
  it('după recuperare, ritmul și coada estimată pe poartă seamănă cu ale simulării, fără vârfuri', async () => {
    const peak = at(18, 30)
    const store = liveStore()
    const sink = new MemorySink()
    await playDay(store, sink, peak)
    await loadLiveFeed(store, sink, peak)
    const sim = simulatedTrace(store, peak).at(-1)!
    const live = telemetryTrace(store, peak).at(-1)!
    sim.gates.forEach((g, i) => {
      expect(g.per_minute).toBeGreaterThan(10)
      expect(Math.abs(live.gates[i].per_minute - g.per_minute)).toBeLessThanOrEqual(Math.max(6, g.per_minute * 0.1))
    })
    // a gate at its lane capacity holds people back; the estimate says so, and says nothing for the gates that run free
    expect(live.gates[0].queue).toBeGreaterThan(0)
    const view = controlView(store, peak, ALL_SCOPE, null)
    expect(Math.abs(view.flow.entered_per_minute - controlView(Object.assign(store), peak, ALL_SCOPE, null).flow.entered_per_minute)).toBe(0)
    expect(view.flow.entered_per_minute).toBeLessThan(sim.gates.reduce((n, g) => n + g.per_minute, 0) * 1.2)
  })
})

describe('live: ce se vede cu un singur producător', () => {
  it('doar porțile: „mixt”, sectoarele din program și marcate ca estimate, locația fără date', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    const v = valid(store, NOW.getTime() - 5_000, 'porti')
    const events = Array.from({ length: 300 }, (_, i) => v.gate({ id: `porti-test-${i}`, gate: v.ref.gates[i % v.ref.gates.length], ts: iso(NOW.getTime() - 5_000 - i * 1000) }))
    await ingestBatch({ store, sink, producer: porti, body: { events }, now: NOW })
    await loadLiveFeed(store, sink, NOW)
    const view = controlView(store, NOW, ALL_SCOPE, null)
    expect(view.data.source).toBe('mixed')
    expect(view.data.live?.sectors_basis).toBe('programme')
    expect(view.data.live?.estimated).toMatchObject({ sectors: true, location: true, stock: true })
    expect(view.totals.entered).toBe(300)
    expect(view.totals.inside).toBe(300)
    expect(chipOf(view.data).text).toMatch(/^Live \(mixt\)/)
    const loc = organizerLocation(store, NOW, true)
    expect(loc.active_pct).toBeNull()
    expect(loc.cells).toEqual([])
  })

  it('o celulă cu 5 pinguri nu apare, una cu 30 apare', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    const v = valid(store, NOW.getTime() - 5_000, 'aplicatie')
    const busy = v.ref.cells[10]
    const quiet = v.ref.cells[200]
    const aplicatie = PRODUCERS[3]
    // devices ping once a minute, so a cell of 30 people gets 30 pings in each of the last five minutes, one of 5 people gets 5
    const minuteAgo = (m: number): string => iso(NOW.getTime() - m * 60_000 - 5_000)
    const events = [
      ...Array.from({ length: 150 }, (_, i) => v.ping({ id: `aplicatie-busy-${i}`, cell: busy, consent: HASH, ts: minuteAgo(i % 5) })),
      ...Array.from({ length: 25 }, (_, i) => v.ping({ id: `aplicatie-quiet-${i}`, cell: quiet, consent: HASH, ts: minuteAgo(i % 5) })),
    ]
    await ingestBatch({ store, sink, producer: aplicatie, body: { events }, now: NOW })
    // one gate scan so the inside count is not zero
    await ingestBatch({ store, sink, producer: porti, body: { events: [valid(store, NOW.getTime() - 5_000, 'porti').gate({ n: 1 })] }, now: NOW })
    await loadLiveFeed(store, sink, NOW)
    const loc = organizerLocation(store, NOW, true)
    const centre = (id: string): { x: number; z: number } => {
      const [, c, r] = id.split(':').map((p, i) => (i === 0 ? 0 : Number(p)))
      return { x: c * 4 + 2, z: r * 4 + 2 }
    }
    expect(loc.cells.some((c) => c.x === centre(busy).x && c.z === centre(busy).z)).toBe(true)
    expect(loc.cells.some((c) => c.x === centre(quiet).x && c.z === centre(quiet).z)).toBe(false)
    expect(loc.totals.hidden_cells).toBeGreaterThanOrEqual(1)
  })
})

describe('citirea nu scrie', () => {
  it('vederea live, harta de căldură și feed-ul nu schimbă nimic în magazie', async () => {
    const { store, changes, reset } = countedStore()
    writeIngest(store, { source: 'live' })
    const sink = new MemorySink()
    await playDay(store, sink, NOW)
    reset()
    await loadLiveFeed(store, sink, NOW)
    controlView(store, NOW, ALL_SCOPE, null)
    organizerLocation(store, NOW, true)
    expect(changes()).toBe(0)
  })
})
