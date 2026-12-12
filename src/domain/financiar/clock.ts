import { FESTIVAL_DAYS } from '../control/programme-constants'
import { festivalMinute, instantOf, programmeDayFor } from '../control/programme'
import { controlClock } from '../control/state'
import type { Store } from '../store'
import { addDays, REFERENCE_DAY } from './seed'

/**
 * The instant the accounts are read at. The same simulated instant as the rest of Event Control (`controlClock`: the real moment plus the demo
 * clock's offset), carried onto the accounts' own calendar: the invoices and contracts are dated around `REFERENCE_DAY`, so the first festival
 * day sits on it and each next festival day on the day after. The hour is the simulated hour.
 *
 * Outside the festival days, on the real clock, the programme replays one of the five days in turn (`programmeDayFor`). The accounts do not
 * follow that rotation: they stay on the first day, so the demo looks the same next week as today. Choosing a festival day with the demo
 * clock moves them, because that is a choice somebody made. Pure: it never reads the real calendar date.
 */
export function financeNow(store: Store, now: Date): Date {
  const ctl = controlClock(store, now)
  const { day, replay } = programmeDayFor(ctl)
  const index = replay ? 0 : Math.max(0, (FESTIVAL_DAYS as readonly string[]).indexOf(day))
  return instantOf(addDays(REFERENCE_DAY, index), festivalMinute(ctl))
}
