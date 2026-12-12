import { accreditationsOf, accreditationState } from '../acreditari/lookup'
import { dayKeyOf } from '../ingest/events'
import type { EventSink } from '../ingest/sink'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'

/**
 * The accredited staff, as Event Control shows them: apart from the public. The counts come from the events the gate sent as staff scans
 * (series `staff_in` and `staff_out`, which no public figure reads) and the number of badges that stand from the list of accreditations.
 */
export interface StaffStrip {
  entered: number
  left: number
  inside: number
  active: number
}

/** The strip for today, or null when the events cannot be read (a screen never shows a zero it did not read). A read only. */
const recent = new WeakMap<EventSink, { at: number; day: string; entered: number; left: number }>()
/** A database sink is read at most once a second, however many screens poll; the memory sink is read every time. */
const SHARE_MS = 1000

export async function staffStrip(store: Store, sink: EventSink, now: Date): Promise<StaffStrip | null> {
  try {
    const day = dayKeyOf(now.getTime())
    const hit = sink.kind === 'supabase' ? recent.get(sink) : undefined
    let entered: number
    let left: number
    if (hit && hit.day === day && Math.abs(now.getTime() - hit.at) < SHARE_MS) {
      entered = hit.entered
      left = hit.left
    } else {
      const rows = await sink.days([day], ['staff_in', 'staff_out'])
      const sum = (series: string): number => rows.filter((r) => r.series === series).reduce((n, r) => n + r.count, 0)
      entered = sum('staff_in')
      left = sum('staff_out')
      if (sink.kind === 'supabase') recent.set(sink, { at: now.getTime(), day, entered, left })
    }
    const active = accreditationsOf(oameniState(store)).filter((a) => !a.frontrow && accreditationState(a, now) === 'activa').length
    return { entered, left, inside: Math.max(0, entered - left), active }
  } catch {
    return null
  }
}
