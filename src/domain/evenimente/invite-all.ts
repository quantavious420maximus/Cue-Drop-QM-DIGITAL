import { inviteToPost } from '../oameni/invitations'
import { statusOf } from '../oameni/people'
import { allowsPerson, type PeopleScope } from '../oameni/scope'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import type { AccreditationType } from '../acreditari/types'

export interface InviteAllReport {
  sent: number
  refused: number
  /** How many people each reason refused (the code of the people domain). */
  reasons: Record<string, number>
}

/**
 * Invites every person who stands on a post and has no invitation in course (each through `inviteToPost`, so the same checks and the same limits).
 * Nothing is sent anywhere: each invitation is a signed link the organiser copies or shows as a QR code. The people already invited, active or
 * without a post are left as they are.
 */
export function inviteAllWaiting(store: Store, scope: PeopleScope, hours: number, now: Date, type: AccreditationType = 'staff'): InviteAllReport {
  const state = oameniState(store)
  const waiting = state.people.filter((p) => allowsPerson(store, scope, p) && statusOf(state, p, now) === 'pe_post')
  const report: InviteAllReport = { sent: 0, refused: 0, reasons: {} }
  for (const p of waiting) {
    const r = inviteToPost(store, scope, p.id, hours, now, { type })
    if (r.ok) report.sent++
    else {
      report.refused++
      const code = r.errors[0]?.code ?? 'UNKNOWN'
      report.reasons[code] = (report.reasons[code] ?? 0) + 1
    }
  }
  return report
}
