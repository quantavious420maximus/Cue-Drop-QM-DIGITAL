import type { Store } from '../store'
import { clockText } from './curves'
import { DAY_LABELS, DEMO_GATES, PROGRAMME_SOURCE_LINE, festivalMinute, instantOf, nowPlaying, programmeActs, programmeDayFor, upNext, type ProgrammeAct } from './programme'
import { controlClock, controlState } from './state'
import { DAY } from './telemetry'
import { pointsOfKind } from './ground'

/** One act as the screen draws it. */
export interface ActLite {
  id: string
  artist: string
  /** `HH:MM`. */
  start: string
  end: string
  start_min: number
  end_min: number
  /** Always true: no source gives an end. */
  endEstimated: true
}

export interface StageProgramme {
  id: string
  name: string
  /** False for a stage with no published programme at all („program nepublicat”). */
  published: boolean
  now: ActLite | null
  next: ActLite | null
  /** How many sets the stage has on the programme day: none on a day it is empty, and a finished night is told apart from an empty one. */
  sets_today: number
}

/** What the programme says at the simulated instant, for the labels on the map, the side panel of a stage and the top bar. */
export interface ProgrammeView {
  /** The programme day in play (`YYYY-MM-DD`) and its label. */
  day: string
  day_label: string
  /** True when the real clock falls outside the festival days, so one of them is replayed. */
  replay: boolean
  /** True when no demo day and hour were chosen. */
  real_clock: boolean
  /** The simulated instant as minutes since the midnight that starts the festival day (the countdown reads this plus the time passed since the answer). */
  minute: number
  clock: string
  /** Gate hours are not published: the demo ones, labelled as such. */
  gates: { open: string; close: string; label: string; open_now: boolean }
  stages: StageProgramme[]
  /** The programme of the day for each stage that has one, in running order. */
  acts: Record<string, ActLite[]>
  source: string
}

export const lite = (a: ProgrammeAct): ActLite => ({ id: a.id, artist: a.artist, start: a.start, end: a.end, start_min: a.start_min, end_min: a.end_min, endEstimated: true })

export function programmeView(store: Store, now: Date): ProgrammeView {
  const ctl = controlClock(store, now)
  const { day, replay } = programmeDayFor(ctl)
  const u = festivalMinute(ctl)
  const all = programmeActs(store)
  const published = new Set(all.map((a) => a.stage_id))
  const stages = pointsOfKind(store, 'scena')
  const acts: Record<string, ActLite[]> = {}
  for (const s of stages) if (published.has(s.id)) acts[s.id] = all.filter((a) => a.stage_id === s.id && a.day === day).map(lite)
  // a replayed day is read at the same minute of its own day
  const readAt = instantOf(day, u)
  return {
    day,
    day_label: DAY_LABELS[day] ?? day,
    replay,
    real_clock: controlState(store).clock_offset_min === 0,
    minute: u,
    clock: clockText(u),
    gates: { open: clockText(DEMO_GATES.open), close: clockText(DEMO_GATES.close), label: DEMO_GATES.label, open_now: u >= DAY.open && u < DAY.closed },
    stages: stages.map((s) => {
      const playing = nowPlaying(store, s.id, readAt, all)
      const next = upNext(store, s.id, readAt, all)
      return { id: s.id, name: s.display_name, published: published.has(s.id), now: playing ? lite(playing) : null, next: next ? lite(next) : null, sets_today: acts[s.id]?.length ?? 0 }
    }),
    acts,
    source: PROGRAMME_SOURCE_LINE,
  }
}

const MIN = 60_000

/** The set starts of the last 45 minutes and the next 15, as lines for the ticker: `at` is the real moment they began or will begin. */
export function setStartLines(store: Store, now: Date): { at: string; stage_id: string; title: string; detail: string; key: number }[] {
  const ctl = controlClock(store, now)
  const { day } = programmeDayFor(ctl)
  const u = festivalMinute(ctl)
  const out: { at: string; stage_id: string; title: string; detail: string; key: number }[] = []
  for (const a of programmeActs(store)) {
    if (a.day !== day || a.start_min > u + 15 || a.start_min < u - 45) continue
    const stage = store.workPoints.get(a.stage_id)?.display_name ?? a.stage_id
    const future = a.start_min > u
    out.push({ at: new Date(now.getTime() - (u - a.start_min) * MIN).toISOString(), stage_id: a.stage_id, title: future ? `Începe în curând: ${a.start}` : `Începe ${a.start}`, detail: `${a.artist}, ${stage} (sfârșit estimat ${a.end})`, key: a.start_min })
  }
  return out.sort((x, y) => y.at.localeCompare(x.at))
}
