import type { Store } from '../store'
import type { WorkPoint } from '../structura/types'
import { clockText } from './curves'
import { distanceToRect, pointsOfKind, sectorOf } from './ground'
import { MAIN_STAGE_ID, festivalMinute, programmeActs, programmeDayFor, type ProgrammeAct } from './programme'
import { controlClock } from './state'
import type { IssueKind, Telemetry } from './types'

/** The numbers the programme's issues use, in one place. */
export const PROGRAMME_ISSUES = {
  /** The hour before the first main stage set in which the north entrance is watched. */
  gate_window: 60,
  /** A queue at that gate from which the heads-up becomes an issue to act on, and from which it is as grave as the ordinary threshold says. */
  gate_queue_s2: 150,
  gate_queue_s3: 900,
  /** The main stage's sector is watched this closely in the last two sets of the night (the ordinary thresholds are 0.85 and 0.95). */
  final_sector: { s2: 0.7, s3: 0.9 },
  /** Two stages that end this many minutes apart send their crowds across each other. */
  crossing_gap: 10,
  /** The crossing is watched from a little before the first end to a while after the second. */
  crossing_before: 3,
  crossing_after: 12,
  /** A crossing sector fuller than this is worth more than a heads-up. */
  crossing_fill_s2: 0.7,
} as const

export interface ProgrammeReading {
  kind: IssueKind
  work_point_id: string
  severity: 1 | 2 | 3
  /** The real moment the watch began. */
  since: string
  label: string
}

const MIN = 60_000
const pct = (n: number): number => Math.round(n * 100)

const stageName = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id
const nameOf = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

/** The sector nearest to the point halfway between two stages: where the two crowds meet. */
function meetingSector(store: Store, a: WorkPoint, b: WorkPoint): WorkPoint | null {
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
  let best: WorkPoint | null = null
  let bestD = Infinity
  for (const s of pointsOfKind(store, 'sector')) {
    const d = s.rect ? distanceToRect(mid, s.rect) : Math.hypot(s.x - mid.x, s.z - mid.z)
    if (d < bestD - 1e-9) {
      best = s
      bestD = d
    }
  }
  return best
}

/**
 * What the day's programme says needs watching at `now`, from the same simulated clock as the telemetry. A pure function of the programme,
 * the clock and the telemetry it is given; it writes nothing. The issues go through the same chain, actions and scope as any other.
 *
 * 1. A queue at the north entrance in the hour before the first main stage set.
 * 2. The main stage's sector, in the last two main stage sets of the night, at a lower threshold than usual.
 * 3. Two crowds crossing, when two stages' sets end within ten minutes of each other.
 */
export function programmeReadings(store: Store, now: Date, t: Telemetry, acts: readonly ProgrammeAct[] = programmeActs(store)): ProgrammeReading[] {
  const ctl = controlClock(store, now)
  const u = festivalMinute(ctl)
  const { day } = programmeDayFor(ctl)
  const today = acts.filter((a) => a.day === day)
  const since = (from: number): string => new Date(now.getTime() - (u - from) * MIN).toISOString()
  const out: ProgrammeReading[] = []

  // 1. the first main stage set of the day, and the hour before it
  const main = today.filter((a) => a.stage_id === MAIN_STAGE_ID).sort((x, y) => x.start_min - y.start_min)
  const gate = pointsOfKind(store, 'poarta')[0]
  if (main.length > 0 && gate && t.open) {
    const first = main[0]
    const from = first.start_min - PROGRAMME_ISSUES.gate_window
    if (u >= from && u < first.start_min) {
      const queue = t.gates.find((g) => g.id === gate.id)?.queue ?? 0
      out.push({
        kind: 'coada_inainte_de_scena',
        work_point_id: gate.id,
        severity: queue >= PROGRAMME_ISSUES.gate_queue_s3 ? 3 : queue >= PROGRAMME_ISSUES.gate_queue_s2 ? 2 : 1,
        since: since(from),
        label: `Coadă care se strânge la ${gate.display_name}: primul act de pe ${stageName(store, MAIN_STAGE_ID)} începe la ${first.start}${queue > 0 ? `, acum ${queue} de oameni la poartă` : ''}`,
      })
    }
  }

  // 2. the last two sets of the night on the main stage
  const sector = sectorOf(store, MAIN_STAGE_ID)
  if (main.length >= 2 && sector) {
    const [prev, last] = main.slice(-2)
    if (u >= prev.start_min && u < last.end_min) {
      const fill = t.sectors.find((s) => s.id === sector.id)?.fill ?? 0
      const severity: 1 | 2 | 3 | null = fill >= PROGRAMME_ISSUES.final_sector.s3 ? 3 : fill >= PROGRAMME_ISSUES.final_sector.s2 ? 2 : null
      if (severity !== null) {
        out.push({
          kind: 'sector_final_noapte',
          work_point_id: sector.id,
          severity,
          since: since(prev.start_min),
          label: `${sector.display_name} e plin în proporție de ${pct(fill)}% în ultimele două seturi de pe ${stageName(store, MAIN_STAGE_ID)} (de la ${prev.start})`,
        })
      }
    }
  }

  // 3. two stages that end together
  const seen = new Set<string>()
  for (let i = 0; i < today.length; i++) {
    for (let j = i + 1; j < today.length; j++) {
      const a = today[i]
      const b = today[j]
      if (a.stage_id === b.stage_id || Math.abs(a.end_min - b.end_min) > PROGRAMME_ISSUES.crossing_gap) continue
      const from = Math.min(a.end_min, b.end_min) - PROGRAMME_ISSUES.crossing_before
      const to = Math.max(a.end_min, b.end_min) + PROGRAMME_ISSUES.crossing_after
      if (u < from || u >= to) continue
      const pa = store.workPoints.get(a.stage_id)
      const pb = store.workPoints.get(b.stage_id)
      const meet = pa && pb ? meetingSector(store, pa, pb) : null
      if (!meet || seen.has(meet.id)) continue
      seen.add(meet.id)
      const fill = t.sectors.find((s) => s.id === meet.id)?.fill ?? 0
      out.push({
        kind: 'fluxuri_incrucisate',
        work_point_id: meet.id,
        severity: fill >= PROGRAMME_ISSUES.crossing_fill_s2 ? 2 : 1,
        since: since(from),
        label: `Fluxuri care se încrucișează la ${nameOf(store, meet.id)}: ${stageName(store, a.stage_id)} și ${stageName(store, b.stage_id)} se termină aproape deodată (${clockText(Math.min(a.end_min, b.end_min))} și ${clockText(Math.max(a.end_min, b.end_min))}, sfârșit estimat)`,
      })
    }
  }
  return out
}
