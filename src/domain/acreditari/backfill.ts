import { append } from '../journal'
import { liveInvitation } from '../oameni/people'
import type { PeopleScope } from '../oameni/scope'
import { oameniState, patchOameni } from '../oameni/state'
import type { Store } from '../store'
import type { Result } from '../types'
import { makeAccreditation } from './issue'
import { accreditationsOf } from './lookup'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/**
 * The people who were invited before accreditations existed: a person still on their post, with an invitation that was not stopped, and no accreditation
 * made for that invitation. Reading only.
 */
export function missingAccreditations(store: Store): { person_id: string; post_id: string; invitation_id: string }[] {
  const state = oameniState(store)
  const have = new Set(accreditationsOf(state).map((a) => a.invitation_id))
  const out: { person_id: string; post_id: string; invitation_id: string }[] = []
  for (const person of state.people) {
    if (person.revoked_at !== null || person.post_id === null) continue
    const inv = liveInvitation(state, person.id)
    if (inv && inv.post_id === person.post_id && !have.has(inv.id)) out.push({ person_id: person.id, post_id: inv.post_id, invitation_id: inv.id })
  }
  return out
}

/**
 * „Emite acreditările lipsă”: one `staff` accreditation, by the rule of that kind as it stands now, for every invitation that has none. Only the owner
 * and the organiser (`scope.all`). Once done there is nothing left to issue, so a second run issues nothing and writes nothing; each badge is told in the journal when
 * it is made, and the run once, with how many.
 */
export function issueMissingAccreditations(store: Store, scope: PeopleScope | null, now: Date): Result<{ issued: number; skipped: number }> {
  if (!scope || !scope.all) return fail('NOT_ALLOWED', 'Doar organizatorul și proprietarul emit acreditările lipsă.')
  const missing = missingAccreditations(store)
  if (missing.length === 0) return { ok: true, value: { issued: 0, skipped: 0 } }
  const made = []
  let skipped = 0
  let state = oameniState(store)
  for (const m of missing) {
    const a = makeAccreditation(store, state, { person_id: m.person_id, post_id: m.post_id, invitation_id: m.invitation_id, type: 'staff', by: scope.by }, now)
    if (!a) {
      skipped++
      continue
    }
    made.push(a)
    state = { ...state, accreditations: [...accreditationsOf(state), a] }
  }
  if (made.length > 0) {
    patchOameni(store, { accreditations: accreditationsOf(state) })
    append(store, { type: 'acreditari.backfilled', actor: null, subject: 'acreditari', data: { issued: made.length, skipped, by: scope.by }, synthetic: true }, now)
  }
  return { ok: true, value: { issued: made.length, skipped } }
}
