import { append } from '../journal'
import type { Store } from '../store'
import { computeEligibility, snapshotIndex } from './rules'
import type { Clip, Result } from './types'

/** A moderator's decision on a clip: `clear` puts a flagged clip back in the ranking, `remove` takes it out for good. */
export function reviewClip(store: Store, clipId: string, decision: 'clear' | 'remove', by: string, now: Date): Result<Clip> {
  const clip = store.clips.get(clipId)
  if (!clip) return { ok: false, errors: [{ code: 'CLIP_NOT_FOUND', message: 'Clipul nu există.' }] }
  if (decision !== 'clear' && decision !== 'remove') return { ok: false, errors: [{ code: 'BAD_DECISION', message: 'Decizia trebuie să fie „clear” sau „remove”.' }] }
  if (decision === 'clear' && clip.moderation !== 'flagged') return { ok: false, errors: [{ code: 'NOT_FLAGGED', message: 'Clipul nu e semnalat, nu e nimic de păstrat.' }] }
  const campaign = store.campaigns.get(clip.campaign_id)
  const moderated: Clip = { ...clip, moderation: decision === 'clear' ? 'cleared' : 'removed' }
  const next: Clip = campaign
    ? { ...moderated, eligibility: computeEligibility(campaign, moderated, store.accounts.get(clip.account_id), snapshotIndex(store).get(clip.id) ?? []) }
    : moderated
  store.clips.set(next.id, next)
  append(store, { type: 'clip.reviewed', actor: by, subject: next.id, data: { decision }, synthetic: true }, now)
  return { ok: true, value: next }
}
