import type { Access } from '../domain/acces/access'
import type { Store } from '../domain/store'
import { studioSettingsAllowed, studioTeamActor } from '../domain/fanstudio/actor'
import { writeSettings } from '../domain/fanstudio/quota'
import { reviewSubmission } from '../domain/fanstudio/submissions'
import type { Result, StudioSettings, StudioSubmission } from '../domain/fanstudio/types'

const NOT_ALLOWED = { ok: false as const, errors: [{ code: 'NOT_ALLOWED', message: 'Rolul tău nu poate face asta.' }] }

/** The team approves or rejects a fan's clip: the owner, the organiser or the marketing team; the record keeps who. */
export function reviewAs(store: Store, access: Access | null | undefined, id: string, decision: 'aproba' | 'respinge', reason: string | null, now: Date): Result<StudioSubmission> {
  const actor = studioTeamActor(access)
  if (!actor) return NOT_ALLOWED
  return reviewSubmission(store, id, decision, reason, actor.by, now)
}

/** Which templates fans see and the daily limit: the organiser's and the owner's only. */
export function saveSettingsAs(store: Store, access: Access | null | undefined, input: StudioSettings): Result<StudioSettings> {
  if (!studioSettingsAllowed(access)) return NOT_ALLOWED
  return writeSettings(store, input)
}
