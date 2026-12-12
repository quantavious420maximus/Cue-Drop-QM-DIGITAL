import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../src/app/api/ingest/events/route'
import { setDemoClock } from '../../src/domain/control/take'
import { controlClock } from '../../src/domain/control/state'
import { judgeTs, MAX_FUTURE_MS, MAX_PAST_MS, skewMs } from '../../src/domain/ingest/clock'
import { dayKeyOf } from '../../src/domain/ingest/events'
import { loadHistoricFeed } from '../../src/domain/ingest/feed'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { PRODUCERS } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import { setSwitch } from '../../src/domain/ops/switches'
import { applyTicketing, journalNewestFirst } from '../../src/domain/platform/mirror'
import { festivalDayOf } from '../../src/domain/time'
import { getTwinStore } from '../../src/twin/context'
import { setEventSink } from '../../src/twin/ingest-context'
import { HASH, iso, KEYS, liveStore, setupIngestEnv, valid } from './helpers'

const MIN = 60_000
const demo = PRODUCERS[0]
/** Scena's receive time in these tests: a July evening, summer time in Bucharest (UTC+3). */
const RECEIVED = Date.UTC(2026, 6, 9, 18, 0, 0)
const at = (offsetMs: number): Date => new Date(RECEIVED + offsetMs)

async function send(events: unknown[], now = new Date(RECEIVED), sink = new MemorySink(), store = liveStore()) {
  const out = await ingestBatch({ store, sink, producer: demo, body: { events }, now })
  if (!out.ok) throw new Error('batch refused')
  return { result: out.result, sink }
}

describe('the rule: the sender\'s ts is judged against Scena\'s receive time', () => {
  it('judgeTs, to the millisecond: +10 minutes and -24 hours are taken, one millisecond more is not', () => {
    expect(MAX_FUTURE_MS).toBe(10 * MIN)
    expect(MAX_PAST_MS).toBe(24 * 60 * MIN)
    expect(judgeTs(RECEIVED + MAX_FUTURE_MS, RECEIVED)).toBe('ok')
    expect(judgeTs(RECEIVED + MAX_FUTURE_MS + 1, RECEIVED)).toBe('ts_future')
    expect(judgeTs(RECEIVED - MAX_PAST_MS, RECEIVED)).toBe('ok')
    expect(judgeTs(RECEIVED - MAX_PAST_MS - 1, RECEIVED)).toBe('ts_past')
    expect(judgeTs(RECEIVED, RECEIVED)).toBe('ok')
    expect(skewMs(RECEIVED + 5 * MIN, RECEIVED)).toBe(5 * MIN)
    expect(skewMs(RECEIVED - 5 * MIN, RECEIVED)).toBe(-5 * MIN)
  })

  it('at the door: a sender ahead by 10 minutes is accepted, 10 minutes and a millisecond is refused with ts_future', async () => {
    const v = valid(liveStore(), RECEIVED)
    const { result } = await send([v.gate({ ts: iso(RECEIVED + MAX_FUTURE_MS) }), v.gate({ ts: iso(RECEIVED + MAX_FUTURE_MS + 1) })])
    expect(result.accepted).toBe(1)
    expect(result.errors).toEqual([{ index: 1, reason: 'ts_future' }])
  })

  it('at the door: a sender 24 hours behind is accepted, one millisecond more is refused with ts_past', async () => {
    const v = valid(liveStore(), RECEIVED)
    const { result } = await send([v.gate({ ts: iso(RECEIVED - MAX_PAST_MS) }), v.gate({ ts: iso(RECEIVED - MAX_PAST_MS - 1) })])
    expect(result.accepted).toBe(1)
    expect(result.errors).toEqual([{ index: 1, reason: 'ts_past' }])
  })

  it('the rule is the same for every kind of event, ticketing included', async () => {
    const store = liveStore()
    const order = (id: string, ts: string) => ({ id, source: 'demo-emitter', kind: 'order_placed', ts, order_ref: `ord-${id}`, customer_ref: HASH, total: 1000, lines: [{ sku: 'bilet-1zi', qty: 1 }] })
    const v = valid(store, RECEIVED)
    const { result } = await send([v.payment({ ts: iso(RECEIVED + MAX_FUTURE_MS + 1) }), v.stock({ ts: iso(RECEIVED - MAX_PAST_MS - 1) }), v.ping({ ts: iso(RECEIVED + MAX_FUTURE_MS + 1) }), v.staff({ ts: iso(RECEIVED - MAX_PAST_MS - 1) }), order('order-late-1', iso(RECEIVED - MAX_PAST_MS - 1)), order('order-early-1', iso(RECEIVED + MAX_FUTURE_MS + 1))], new Date(RECEIVED), new MemorySink(), store)
    expect(result.errors.map((e) => e.reason)).toEqual(['ts_future', 'ts_past', 'ts_future', 'ts_past', 'ts_past', 'ts_future'])
    expect(result.accepted).toBe(0)
  })

  it('the offset of the sender counts: 21:00+03:00 is 18:00 UTC; the same clock text sent as Z would be three hours ahead', async () => {
    const v = valid(liveStore(), RECEIVED)
    const { result, sink } = await send([v.gate({ id: 'off-ok-1', ts: '2026-07-09T21:00:00+03:00' }), v.gate({ id: 'off-bad-1', ts: '2026-07-09T21:00:00Z' })])
    expect(result.accepted).toBe(1)
    expect(result.errors).toEqual([{ index: 1, reason: 'ts_future' }])
    expect(sink.stored('off-ok-1')?.ts).toBe('2026-07-09T18:00:00.000Z')
  })

  it('a ts that is not an instant with an offset is a schema error, not a guess', async () => {
    const v = valid(liveStore(), RECEIVED)
    const { result } = await send([v.gate({ ts: '2026-07-09T21:00:00' }), v.gate({ ts: '2026-07-09' }), v.gate({ ts: 1783620000000 })])
    expect(result.errors.map((e) => [e.reason, e.field])).toEqual([['schema', 'ts'], ['schema', 'ts'], ['schema', 'ts']])
  })
})

describe('both times are stored', () => {
  it('a taken event keeps the sender\'s ts (normalised to UTC) and Scena\'s received_at, which are not the same thing', async () => {
    const v = valid(liveStore(), RECEIVED)
    const { sink } = await send([v.gate({ id: 'both-ev-1', ts: '2026-07-09T20:55:00+03:00' })])
    expect(sink.stored('both-ev-1')).toMatchObject({ ts: '2026-07-09T17:55:00.000Z', received_at: '2026-07-09T18:00:00.000Z' })
  })

  it('a replay is a no-op: the first received_at stays, and the clocks of the later request do not rewrite it', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    const v = valid(store, RECEIVED)
    const e = v.gate({ id: 'both-replay-1', ts: iso(RECEIVED - 2 * MIN) })
    await send([e], at(0), sink, store)
    const again = await send([e], at(20 * MIN), sink, store)
    expect(again.result).toMatchObject({ accepted: 0, duplicates: 1 })
    expect(sink.stored('both-replay-1')?.received_at).toBe(iso(RECEIVED))
  })

  it('the day total is counted on the sender\'s time, the receive time only says when it arrived', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    const v = valid(store, RECEIVED)
    // sent at 01:00 UTC on the 10th (04:00 in Bucharest), about the 9th, received after 07:00 in Bucharest: the 10th began at 03:00 UTC
    const received = new Date(Date.UTC(2026, 6, 10, 4, 5, 0))
    await send([v.gate({ id: 'day-ev-1', ts: iso(Date.UTC(2026, 6, 10, 1, 0, 0)) }), v.gate({ id: 'day-ev-2', ts: iso(Date.UTC(2026, 6, 10, 4, 0, 0)) })], received, sink, store)
    const rows = await sink.days(['2026-07-09', '2026-07-10'], ['gate_in'])
    expect(rows.map((r) => [r.day, r.count]).sort()).toEqual([['2026-07-09', 1], ['2026-07-10', 1]])
  })

  it('the ticketing journal keeps both too', () => {
    const store = liveStore()
    const ev = { id: 'tk-both-1', source: 'demo-emitter', kind: 'order_placed' as const, ts: '2026-07-09T20:30:00+03:00', order_ref: 'ord-both-1', customer_ref: HASH, total: 500, lines: [{ sku: 'bilet-1zi', qty: 1 }] }
    applyTicketing(store, [{ index: 0, event: ev }], new Date(RECEIVED))
    expect(journalNewestFirst(store)[0]).toMatchObject({ id: 'tk-both-1', ts: '2026-07-09T17:30:00.000Z', received_at: iso(RECEIVED) })
  })

  it('ordering: an event is counted in the minute it names, whatever order the batches arrive in; the receive time follows arrival', async () => {
    const store = liveStore()
    const v = valid(store, RECEIVED)
    const early = v.gate({ id: 'ord-early-1', ts: iso(RECEIVED - 30 * MIN) })
    const late = v.gate({ id: 'ord-late-1', ts: iso(RECEIVED - 1 * MIN) })
    const inOrder = new MemorySink()
    await send([early], at(-MIN), inOrder, store)
    await send([late], at(0), inOrder, store)
    const swapped = new MemorySink()
    await send([late], at(-MIN), swapped, store)
    await send([early], at(0), swapped, store)
    // the same aggregates in both orders: they are sums, they do not depend on arrival
    const q = { fromMs: RECEIVED - 60 * MIN, toMs: RECEIVED + MIN, series: ['gate_in' as const] }
    const norm = (rows: Awaited<ReturnType<MemorySink['minutes']>>) => rows.map((r) => [r.minute, r.count]).sort()
    expect(norm(await swapped.minutes(q))).toEqual(norm(await inOrder.minutes(q)))
    // the receive time is by arrival: in the swapped run the older event arrived last, so it has the later received_at
    expect(inOrder.stored('ord-early-1')!.received_at < inOrder.stored('ord-late-1')!.received_at).toBe(true)
    expect(swapped.stored('ord-early-1')!.received_at > swapped.stored('ord-late-1')!.received_at).toBe(true)
    expect(await swapped.lastReceivedAt()).toBe(RECEIVED)
  })
})

describe('the demo clock does not move the receive time', () => {
  it('with the simulated clock far away from the real one, the receive time is still the real one and the rule is judged on it', async () => {
    const store = liveStore()
    const real = new Date(Date.UTC(2026, 10, 27, 1, 22, 0)) // real now: November
    expect(setDemoClock(store, { day: '2026-07-09', minute: 21 * 60 }, real).ok).toBe(true)
    // the screens follow July 9, 21:00 ...
    expect(controlClock(store, real).toISOString()).toBe('2026-07-09T21:00:00.000Z')
    const v = valid(store, real.getTime())
    const simulated = controlClock(store, real).getTime()
    const sink = new MemorySink()
    const { result } = await send([v.gate({ id: 'sim-ok-1', ts: iso(real.getTime() - MIN) }), v.gate({ id: 'sim-bad-1', ts: iso(simulated) })], real, sink, store)
    // ... but what is taken is what is near the REAL receive time; a sender that stamps with the simulated clock is months behind
    expect(result.accepted).toBe(1)
    expect(result.errors).toEqual([{ index: 1, reason: 'ts_past' }])
    expect(sink.stored('sim-ok-1')?.received_at).toBe(real.toISOString())
    expect(await sink.lastReceivedAt()).toBe(real.getTime())
  })

  it('with the clock paused (the kill switch), the receive time still runs on: nothing is judged against the frozen instant', async () => {
    const store = liveStore()
    const pausedAt = new Date(Date.UTC(2026, 6, 9, 17, 0, 0))
    expect(setSwitch(store, 'clock_paused', true, 'owner', pausedAt).ok).toBe(true)
    const later = new Date(pausedAt.getTime() + 3 * 3_600_000) // three hours on
    expect(controlClock(store, later).getTime()).toBe(pausedAt.getTime()) // the screens do not move ...
    const v = valid(store, later.getTime())
    const sink = new MemorySink()
    const { result } = await send([v.gate({ id: 'pause-ok-1', ts: iso(later.getTime() - 5 * MIN) }), v.gate({ id: 'pause-frozen-1', ts: iso(pausedAt.getTime() - 25 * 3_600_000) })], later, sink, store)
    // ... the door does: an event of "now" is taken, and the received_at is the real moment, not the frozen one
    expect(result.accepted).toBe(1)
    expect(result.errors).toEqual([{ index: 1, reason: 'ts_past' }])
    expect(sink.stored('pause-ok-1')?.received_at).toBe(later.toISOString())
    // an event stamped three hours back, at the instant the clock froze, is still inside the day: taken
    const frozen = await send([v.gate({ id: 'pause-frozen-2', ts: iso(pausedAt.getTime()) })], later, sink, store)
    expect(frozen.result.accepted).toBe(1)
    expect(sink.stored('pause-frozen-2')?.received_at).toBe(later.toISOString())
  })

  it('looking at the past with the time cursor changes nothing that was stored, and does not see what was sent after it', async () => {
    const store = liveStore()
    const sink = new MemorySink()
    const v = valid(store, RECEIVED)
    await send([v.gate({ id: 'cursor-ev-1', ts: iso(RECEIVED - MIN) })], new Date(RECEIVED), sink, store)
    const cursor = new Date(RECEIVED - 30 * MIN)
    const feed = await loadHistoricFeed(store, sink, cursor)
    // the cursor's view has not got the event (it happened after the cursor), and reading it wrote nothing
    expect(feed.minutes.some((r) => r.series === 'gate_in' && r.count > 0)).toBe(false)
    expect(sink.stored('cursor-ev-1')?.received_at).toBe(iso(RECEIVED))
    expect(await sink.lastReceivedAt()).toBe(RECEIVED)
  })
})

describe('the festival day follows the wall clock of Bucharest, in summer and in winter', () => {
  it('dayKeyOf is festivalDayOf: 06:00 in Bucharest, 03:00 UTC in July and 04:00 UTC in December', () => {
    expect(dayKeyOf(Date.UTC(2026, 6, 10, 2, 59))).toBe('2026-07-09')
    expect(dayKeyOf(Date.UTC(2026, 6, 10, 3, 0))).toBe('2026-07-10')
    expect(dayKeyOf(Date.UTC(2026, 11, 13, 3, 59))).toBe('2026-12-12')
    expect(dayKeyOf(Date.UTC(2026, 11, 13, 4, 0))).toBe('2026-12-13')
    expect(dayKeyOf(Date.UTC(2026, 6, 10, 3, 0))).toBe(festivalDayOf(Date.UTC(2026, 6, 10, 3, 0)))
  })
})

describe('the route stamps the receive time from the server clock', () => {
  let sink: MemorySink
  beforeEach(() => {
    sink = setupIngestEnv()
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    setEventSink(null)
  })

  it('received_at is the instant of the request on the server, with the demo clock paused and offset', async () => {
    const store = getTwinStore()
    const t0 = new Date(Date.UTC(2026, 6, 9, 18, 0, 0))
    vi.setSystemTime(t0)
    setSwitch(store, 'clock_paused', true, 'owner', t0)
    try {
      vi.setSystemTime(new Date(t0.getTime() + 2 * 3_600_000)) // two hours of real time pass while the simulated clock stays put
      const real = Date.now()
      const v = valid(store, real)
      const res = await POST(new Request('https://scena.test/api/ingest/events', { method: 'POST', headers: { 'x-scena-producer': 'demo-emitter', authorization: `Bearer ${KEYS['demo-emitter']}`, 'content-type': 'application/json' }, body: JSON.stringify({ events: [v.gate({ id: 'route-rcv-1', ts: iso(real - 2 * MIN), received_at: '1999-01-01T00:00:00Z' })] }) }))
      // a field the sender adds that is not in the contract is refused: received_at is never taken from the request
      expect(((await res.json()) as { errors: { reason: string; field?: string }[] }).errors[0]).toMatchObject({ reason: 'schema' })
      const ok = await POST(new Request('https://scena.test/api/ingest/events', { method: 'POST', headers: { 'x-scena-producer': 'demo-emitter', authorization: `Bearer ${KEYS['demo-emitter']}`, 'content-type': 'application/json' }, body: JSON.stringify({ events: [v.gate({ id: 'route-rcv-2', ts: iso(real - 2 * MIN) })] }) }))
      expect(ok.status).toBe(200)
      expect(sink.stored('route-rcv-2')?.received_at).toBe(iso(real))
    } finally {
      setSwitch(store, 'clock_paused', false, 'owner', new Date(Date.now()))
    }
  })
})
