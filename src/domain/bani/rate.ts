import { unit } from '../control/curves'
import { SERVICE, type Ground } from '../control/telemetry'
import type { Telemetry } from '../control/types'
import { LIVE } from '../ingest/live-trace'
import type { Bani } from '../types'

/**
 * How many payments a minute a bar or a stand takes, from the people the simulation puts around it and the queue it works out. The one
 * rule: the demo emitter turns it into events, and the simulated revenue is computed from it, so the two never disagree.
 */
export function paymentsPerMinute(g: Ground, sample: Telemetry, kind: 'bar' | 'stand', index: number): number {
  const table = SERVICE[kind]
  const weights = kind === 'bar' ? g.sectorToBar : g.sectorToStand
  const place = (kind === 'bar' ? g.bars : g.stands)[index]
  const served = sample.sectors.reduce((n, s, i) => n + s.people * (weights[i]?.[index] ?? 0), 0)
  const queue = (kind === 'bar' ? sample.bars : sample.stands).find((x) => x.id === place?.id)?.queue ?? 0
  const free = kind === 'bar' ? LIVE.bar : LIVE.stand
  const freePeople = table.queue_free / table.queue_per_person
  return Math.min(free.free, (served / freePeople) * free.free) + queue / free.queue
}

/** What one payment at a place is worth, in bani (a demo value, 15 to 40 lei, fixed per place). */
export const basketOf = (placeId: string, seed: number): Bani => 1500 + Math.floor(unit(placeId, seed) * 2500)
