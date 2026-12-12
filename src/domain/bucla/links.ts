import { append } from '../journal'
import { participantKey } from '../clipuri/campaign'
import type { Store } from '../store'
import type { StudioWho } from '../studio/roles'
import type { Clip, ClipStored } from '../studio/types'
import type { Result } from '../types'
import type { ClipLink } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** Letters and digits without the ones that look alike (no l, o, 0, 1, i): ten of them, read aloud or typed without a doubt. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
export const CODE_LENGTH = 10
const CODE_SHAPE = new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`)

export const looksLikeCode = (code: unknown): code is string => typeof code === 'string' && CODE_SHAPE.test(code)

/** The stored statuses in which a clip has been approved and not taken back (`publicat` is only a reading of `programat`). The same set as `downloadable`; a test keeps the two together. */
export const isApprovedStatus = (status: ClipStored | string): boolean => status === 'aprobat' || status === 'programat'

/**
 * Whether a clip's tracked link counts: a human approved it, it was not stopped, and the artist's consent behind it stands. The artist's
 * consent is read from the model and from the consent itself, so a withdrawal ends the link even where Studio still shows the clip as approved.
 */
export function clipIsLive(store: Store, clip: Clip | undefined): clip is Clip {
  if (!clip || !isApprovedStatus(clip.status)) return false
  const model = store.studioModels.get(clip.model_id)
  const consent = store.studioConsents.get(clip.consent_id)
  return !!model && model.withdrawn_at === null && !!consent && consent.withdrawn_at === null
}

function freshCode(store: Store): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
    const code = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
    if (!store.buclaLinks.has(code)) return code
  }
}

/** The link of a clip: its own (`fanId` null) or a participant's. Reads only. */
export function linkOfClip(store: Store, clipId: string, fanId: string | null = null): ClipLink | null {
  for (const l of store.buclaLinks.values()) if (l.clip_id === clipId && l.fan_id === fanId) return l
  return null
}

/**
 * Makes the link of an approved clip, or returns the one it already has. A participant's own link needs a clip attached to a campaign the participant
 * joined, so a link with a person's name behind it is never made for somebody who is not in the campaign.
 */
export function ensureLink(store: Store, clipId: string, fanId: string | null, now: Date): Result<ClipLink> {
  const clip = store.studioClips.get(clipId)
  if (!clip) return fail('CLIP_NOT_FOUND', 'Clipul nu există.')
  if (!clipIsLive(store, clip)) return fail('NOT_APPROVED', 'Doar un clip aprobat are link urmărit.')
  if (fanId !== null && !(clip.campaign_id && store.participants.has(participantKey(clip.campaign_id, fanId)))) {
    return fail('NOT_IN_CAMPAIGN', 'Linkul personal există doar pentru un clip legat de campania în care ești înscris.')
  }
  const existing = linkOfClip(store, clipId, fanId)
  if (existing) return { ok: true, value: existing }
  const link: ClipLink = { code: freshCode(store), clip_id: clipId, fan_id: fanId, created_at: now.toISOString() }
  store.buclaLinks.set(link.code, link)
  append(store, { type: 'bucla.link_created', actor: null, subject: `clip:${clipId}`, data: { clip_id: clipId, personal: fanId !== null }, synthetic: true }, now)
  return { ok: true, value: link }
}

/** The link and the clip behind a code, only while the clip counts. Anything else (a wrong code, an unapproved clip, a withdrawn one) is null. */
export function resolveLink(store: Store, code: unknown): { link: ClipLink; clip: Clip } | null {
  if (!looksLikeCode(code)) return null
  const link = store.buclaLinks.get(code)
  const clip = link ? store.studioClips.get(link.clip_id) : undefined
  return link && clipIsLive(store, clip) ? { link, clip } : null
}

/** Approved clips that still have no link of their own: the ones a human approved before tracked links existed. Reads only. */
export function clipsWithoutLink(store: Store): string[] {
  return [...store.studioClips.values()].filter((c) => clipIsLive(store, c) && !linkOfClip(store, c.id)).map((c) => c.id)
}

/**
 * The organiser's action „create the missing links”: gives every approved clip that has none its own link (the same `ensureLink` an approval uses, so
 * each link is journalled once, when it is made) and adds one line saying how many. Run again it finds nothing and writes nothing. Only the head of
 * Social Media or the organiser; a read never does this.
 */
export function createMissingLinks(store: Store, who: StudioWho, now: Date): Result<{ created: number }> {
  if (!who.head && !who.organizer) return fail('NOT_ENTITLED', 'Linkurile lipsă le face șeful Social Media sau organizatorul.')
  let created = 0
  for (const id of clipsWithoutLink(store)) if (ensureLink(store, id, null, now).ok) created++
  if (created > 0) append(store, { type: 'bucla.links_backfilled', actor: who.label, subject: 'bucla', data: { created }, synthetic: true }, now)
  return { ok: true, value: { created } }
}
