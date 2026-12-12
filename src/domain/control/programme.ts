import type { Store } from '../store'
import { PROGRAMME_2026 } from './programme-data'
import { clockText } from './curves'
import { DAY_FROM, DAY_LABELS, DAY_TO, DEMO_GATES, FESTIVAL_DAYS, PROGRAMME_SOURCE_LINE, UNPUBLISHED } from './programme-constants'

export { DAY_FROM, DAY_LABELS, DAY_TO, DEMO_GATES, FESTIVAL_DAYS, PROGRAMME_SOURCE_LINE, UNPUBLISHED }

/**
 * The real programme of Beach, Please! 2026 (8 to 12 July), read from the press (euronews.ro), the only source that has stages and start times.
 * Nobody published end times or gate hours, so every end here is derived and flagged `endEstimated`.
 *
 * Decision (the owner's): the stage names of the press are mapped to our seeded stages like this.
 *   „Main Stage”    -> Scenă 1, „Beach, Please! Stage” (`scena-1`)
 *   „Essence Stage” -> Scenă 2 (`scena-2`)
 *   „Nibiru Arena”  -> Scenă 3 (`scena-3`)
 * Scenă 4 to 6 have no published programme and show „program nepublicat”.
 */
export const STAGE_OF_LABEL: Readonly<Record<string, string>> = { 'Main Stage': 'scena-1', 'Essence Stage': 'scena-2', 'Nibiru Arena': 'scena-3' }

/** The stage whose running order is the one popularity signal (position in it, never an invented number). */
export const MAIN_STAGE_ID = 'scena-1'

/** The last set of a stage's night is given this long, since nothing says when it ends. */
export const LAST_SET_MINUTES = 60

export const PROGRAMME_SEED_KEY = 'control_programme_seed'
export const PROGRAMME_SEED_VERSION = 1


export interface ProgrammeSet {
  id: string
  /** The festival day the press lists the set under (`YYYY-MM-DD`). A set at 01:20 belongs to the evening before it. */
  day: string
  /** The stage as the press writes it. */
  stage_label: string
  /** The work point of our stage, by the mapping above. */
  stage_id: string
  artist: string
  /** `HH:MM` as listed. */
  start: string
  source: string
}

export interface ProgrammeAct extends ProgrammeSet {
  /** Minutes since the midnight that starts `day` (so 01:20 is 1520). */
  start_min: number
  end_min: number
  /** `HH:MM` of the derived end. */
  end: string
  /** Always true: no source gives an end. */
  endEstimated: true
  /** Position in the stage's running order that day, from 0, and how many sets that stage has that day. */
  position: number
  of: number
}

const HOUR = 3_600_000
const MIN = 60_000

/** The festival day an instant falls in (UTC fields are the wall clock, as everywhere in the app): the day changes at 06:00. */
export const festivalDayOf = (at: Date): string => new Date(at.getTime() - 6 * HOUR).toISOString().slice(0, 10)

const dayStart = (day: string): number => Date.parse(`${day}T00:00:00Z`)

/** Minutes of an instant since the midnight that starts its festival day (360 to 1800). */
export const festivalMinute = (at: Date): number => (at.getTime() - dayStart(festivalDayOf(at))) / MIN

/** The instant that is `minute` of festival day `day` (`minute` 1530 is 01:30 of the next calendar date). */
export const instantOf = (day: string, minute: number): Date => new Date(dayStart(day) + minute * MIN)

/** `HH:MM` as minutes of a festival day: before noon means after midnight. */
export function startMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h < 12 ? h + 24 : h) * 60 + m
}

/** Brings a store's programme to the current version. A store at that version is left exactly as it is; an older or empty one gets the whole list. */
export function seedProgramme(store: Store): void {
  if ((store.counters.get(PROGRAMME_SEED_KEY) ?? 0) >= PROGRAMME_SEED_VERSION) return
  for (const [key] of [...store.programme.entries()]) store.programme.delete(key)
  for (const s of PROGRAMME_2026) store.programme.set(s.id, { ...s, stage_id: STAGE_OF_LABEL[s.stage_label] })
  store.counters.set(PROGRAMME_SEED_KEY, PROGRAMME_SEED_VERSION)
}

/**
 * The sets with their derived ends: a set ends when the next one of the same stage that festival day starts, the last one of the night
 * lasts `LAST_SET_MINUTES`. Sorted by day, stage and start.
 */
export function withEnds(sets: readonly ProgrammeSet[]): ProgrammeAct[] {
  const groups = new Map<string, ProgrammeSet[]>()
  for (const s of sets) groups.set(`${s.day}|${s.stage_id}`, [...(groups.get(`${s.day}|${s.stage_id}`) ?? []), s])
  const out: ProgrammeAct[] = []
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => startMinutes(a.start) - startMinutes(b.start))
    sorted.forEach((s, i) => {
      const start_min = startMinutes(s.start)
      const end_min = i + 1 < sorted.length ? startMinutes(sorted[i + 1].start) : start_min + LAST_SET_MINUTES
      out.push({ ...s, start_min, end_min, end: clockText(end_min), endEstimated: true, position: i, of: sorted.length })
    })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.stage_id.localeCompare(b.stage_id) || a.start_min - b.start_min)
}

/** Every act of the store's programme, with its derived end. */
export const programmeActs = (store: Store): ProgrammeAct[] => withEnds([...store.programme.values()])

/** Whether a stage has any published act on any day. Stages 4 to 6 have none. */
export const stageHasProgramme = (store: Store, stageId: string): boolean => [...store.programme.values()].some((s) => s.stage_id === stageId)

/** The acts of one stage on one festival day, in running order (empty when the stage has none that day). */
export const dayProgramme = (store: Store, stageId: string, day: string): ProgrammeAct[] => programmeActs(store).filter((a) => a.stage_id === stageId && a.day === day)

const OF_DAY = (acts: readonly ProgrammeAct[], stageId: string, day: string): ProgrammeAct[] => acts.filter((a) => a.stage_id === stageId && a.day === day)

/** The act on a stage at an instant, or null (nobody on stage, or a stage with no programme). `at` is read against its festival day. */
export function nowPlaying(store: Store, stageId: string, at: Date, acts: readonly ProgrammeAct[] = programmeActs(store)): ProgrammeAct | null {
  const m = festivalMinute(at)
  return OF_DAY(acts, stageId, festivalDayOf(at)).find((a) => a.start_min <= m && m < a.end_min) ?? null
}

/** The next act on a stage that day after the instant, or null when there is none left. */
export function upNext(store: Store, stageId: string, at: Date, acts: readonly ProgrammeAct[] = programmeActs(store)): ProgrammeAct | null {
  const m = festivalMinute(at)
  return OF_DAY(acts, stageId, festivalDayOf(at)).find((a) => a.start_min > m) ?? null
}

/**
 * The programme day the demo plays at an instant: the festival day itself during the five days, and otherwise (the real clock, outside
 * July) one of the five in turn, a new one each day, so the screen is alive at any hour.
 */
export function programmeDayFor(at: Date): { day: string; replay: boolean } {
  const day = festivalDayOf(at)
  if ((FESTIVAL_DAYS as readonly string[]).includes(day)) return { day, replay: false }
  const n = Math.floor(dayStart(day) / (24 * HOUR))
  return { day: FESTIVAL_DAYS[((n % FESTIVAL_DAYS.length) + FESTIVAL_DAYS.length) % FESTIVAL_DAYS.length], replay: true }
}

/** The instant of an instant inside the programme day it plays: the same minute of that day (for the real clock outside July). */
export function playedInstant(at: Date): Date {
  const { day } = programmeDayFor(at)
  return instantOf(day, festivalMinute(at))
}

/** The popularity of a set, from its place in the running order of the main stage only: later sets weigh more. Other stages weigh the same. */
export function setWeight(act: Pick<ProgrammeAct, 'stage_id' | 'position' | 'of'>): number {
  if (act.stage_id !== MAIN_STAGE_ID || act.of < 2) return 0.7
  return 0.45 + 0.55 * (act.position / (act.of - 1))
}

/** The shape of the demo clock's choices: a festival day and a minute of it. */
export interface ClockChoice {
  day: string
  /** Minutes since the midnight of `day`, from `DAY_FROM` to `DAY_TO`. */
  minute: number
}

/** `HH:MM` for a minute of a festival day, past midnight wrapped. */
export const hourText = (minute: number): string => clockText(minute)
