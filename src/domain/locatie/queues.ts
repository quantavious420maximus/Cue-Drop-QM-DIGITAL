import { clamp, clamp01 } from '../control/curves'
import { pointsOfKind, weightsOver } from '../control/ground'
import type { Telemetry } from '../control/types'
import type { Store } from '../store'
import { BEACH_DECOR, currentLayout } from '../structura/layouts'
import type { WorkPoint } from '../structura/types'

export type QueueKind = 'bar' | 'toalete' | 'topup'

export const QUEUE_LABEL: Record<QueueKind, string> = { bar: 'Bar', toalete: 'Toaletă', topup: 'Top-up' }

/**
 * How a queue is worked out. It never looks at where a person is: it takes the people near the place (the sectors' people, spread over the
 * places by distance, as the telemetry does) and, from them, the payments (or visits) per minute. `rate` is the share of the people nearby
 * who pay or visit in one minute, `service` how many one place can serve in a minute.
 */
export const QUEUE_MODEL: Record<QueueKind, { rate: number; service: number }> = {
  bar: { rate: 0.0055, service: 30 },
  toalete: { rate: 0.003, service: 20 },
  topup: { rate: 0.0012, service: 8 },
}

export interface PlaceQueue {
  id: string
  kind: QueueKind
  name: string
  x: number
  z: number
  /** People near the place now, from the telemetry's sectors. */
  nearby: number
  /** What the place takes per minute: payments at a bar and at a top-up, visits at a toilet. */
  per_minute: number
  /** 0 to 1: how full the place is (how close the arrivals are to what it can serve). */
  fullness: number
  /** People in the queue, by Little's law from the arrivals and the wait. */
  queue: number
  /** Minutes a person who joins now waits, rounded. */
  wait_min: number
  /** A toilet block that is out of order, or one that is crowded; `null` for the rest. */
  status: 'ok' | 'aglomerat' | 'indisponibil'
}

/**
 * The queue at one place from the arrivals per minute and what the place can serve. Under what the place can serve the wait is short and
 * grows slowly; past it the wait grows fast, up to twenty minutes. Little's law gives the people in the queue (arrivals times wait).
 */
export function queueOf(kind: QueueKind, nearby: number): { per_minute: number; fullness: number; queue: number; wait_min: number } {
  const m = QUEUE_MODEL[kind]
  const per_minute = nearby * m.rate
  const rho = per_minute / m.service
  const wait = clamp(0.4 * (1 + 7 * rho * rho), 0, 20)
  return { per_minute: Math.round(per_minute * 10) / 10, fullness: clamp01(rho / 1.5), queue: Math.round(Math.min(per_minute * wait, nearby * 0.2)), wait_min: Math.round(wait) }
}

const asPoint = (id: string, label: string, x: number, z: number): WorkPoint => ({ id, kind: 'punct_info', name: label, display_name: label, x, z })

/**
 * The queues of the bars, the toilet blocks and the top-up points, from the telemetry of the same moment. The top-up points are on the
 * 2026 ground only (they are drawn on it, not work points of the structure).
 */
export function queuesAt(store: Store, telemetry: Telemetry): PlaceQueue[] {
  const sectors = pointsOfKind(store, 'sector')
  const people = sectors.map((s) => telemetry.sectors.find((t) => t.id === s.id)?.people ?? 0)
  const nearbyOf = (targets: WorkPoint[]): number[] => {
    const weights = sectors.map((s) => weightsOver(s, targets))
    return targets.map((_, j) => people.reduce((n, p, i) => n + p * weights[i][j], 0))
  }
  const out: PlaceQueue[] = []
  const bars = pointsOfKind(store, 'bar')
  nearbyOf(bars).forEach((n, j) => out.push({ id: bars[j].id, kind: 'bar', name: bars[j].display_name, x: bars[j].x, z: bars[j].z, nearby: Math.round(n), status: 'ok', ...queueOf('bar', n) }))
  const blocks = pointsOfKind(store, 'bloc_sanitar')
  nearbyOf(blocks).forEach((n, j) => {
    const state = telemetry.sanitary.find((s) => s.id === blocks[j].id)?.status ?? 'ok'
    out.push({ id: blocks[j].id, kind: 'toalete', name: blocks[j].display_name, x: blocks[j].x, z: blocks[j].z, nearby: Math.round(n), ...queueOf('toalete', n), status: state })
  })
  if (currentLayout(store) === 'beach-please-2026') {
    const tops = BEACH_DECOR.filter((d) => d.kind === 'topup').map((d, i) => asPoint(d.id, `Top-up ${i + 1}`, d.x, d.z))
    nearbyOf(tops).forEach((n, j) => out.push({ id: tops[j].id, kind: 'topup', name: tops[j].display_name, x: tops[j].x, z: tops[j].z, nearby: Math.round(n), status: 'ok', ...queueOf('topup', n) }))
  }
  return out
}
