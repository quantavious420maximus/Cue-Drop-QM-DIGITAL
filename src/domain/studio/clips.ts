import { ALL_SCOPE, scopeOf, type Scope } from '../control/scope'
import { append } from '../journal'
import { ensureLink } from '../bucla/links'
import { getCampaign } from '../clipuri/campaign'
import { assignTask } from '../mesaje/handoffs'
import { cleanText, touchMessaging, writeMessage } from '../mesaje/messages'
import { HANDOFF_STATUS_LABEL, type HandoffStatus } from '../mesaje/types'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import { activeEngine } from './engine'
import { modelReady } from './models'
import { approverPost, type StudioWho } from './roles'
import { cleanReason, fail, nextId } from './util'
import { CLIP_FORMATS, CLIP_STYLES, type Clip, type ClipFormat, type ClipStatus, type ClipStyle, type Result } from './types'

const TRACK_MAX = 80
const TEXT_MAX = 200
/** The longest a publication may be scheduled ahead. */
const SCHEDULE_DAYS = 30
const APPROVAL_HOURS = 24

/** The scope a write is made in: the session's own post, or the whole for the owner (who writes as the desk post). */
const scopeOfWho = (store: Store, who: StudioWho): Scope | null => (who.kind === 'post' && who.post_id ? scopeOf(store, who.post_id) : who.kind === 'owner' || who.kind === 'organizator' ? ALL_SCOPE : null)

/** The work point a decision of Studio is written at: the command building. */
const deskPlace = (store: Store): string => (store.workPoints.has('central') ? 'central' : ([...store.workPoints.values()][0]?.id ?? 'central'))

/** What a clip is now: a scheduled clip whose moment has passed counts as published (simulated; nothing was ever sent anywhere). */
export const clipStatus = (clip: Clip, now: Date): ClipStatus => (clip.status === 'programat' && clip.scheduled_for !== null && Date.parse(clip.scheduled_for) <= now.getTime() ? 'publicat' : clip.status)

/** Moves the handoff of a clip to a final state, as the person who decided, with a line in its thread. Studio has already checked who may. */
function closeHandoff(store: Store, handoffId: string | null, status: Extract<HandoffStatus, 'inchisa' | 'refuzata'>, byPostId: string | null, reason: string | null, now: Date): void {
  const handoff = handoffId ? store.handoffs.get(handoffId) : undefined
  if (!handoff || handoff.status === 'inchisa' || handoff.status === 'refuzata' || !byPostId) return
  store.handoffs.set(handoff.id, { ...handoff, status, refuse_reason: status === 'refuzata' ? reason : handoff.refuse_reason, updated_at: now.toISOString(), history: [...handoff.history, { status, at: now.toISOString(), by_post_id: byPostId, ...(reason ? { reason } : {}) }] })
  const thread = store.threads.get(handoff.thread_id)
  const line = cleanText(`${HANDOFF_STATUS_LABEL[status]}: ${handoff.subject}.${reason ? ` Motiv: ${reason}` : ''}`)
  if (thread && line.ok) writeMessage(store, thread, { from_post_id: byPostId, text: line.value, mentions: [], to_department_id: null, to_post_id: null }, now)
  touchMessaging(store)
  append(store, { type: 'mesaje.handoff_status', actor: byPostId, subject: `handoff:${handoff.id}`, data: { handoff_id: handoff.id, from: handoff.status, to: status }, synthetic: true }, now)
}

/** A creator asks for a clip of an artist whose model is ready. The simulated engine draws it at once: abstract motion and the artist's name as text. */
export function requestClip(store: Store, who: StudioWho, input: { model_id: string; track: string; format: string; style: string; text: string }, now: Date): Result<Clip> {
  if (!who.creator || !who.post_id) return fail('NOT_ENTITLED', 'Clipurile le cere echipa de conținut.')
  const model = store.studioModels.get(input.model_id)
  if (!model || !modelReady(store, model, now)) return fail('MODEL_NOT_READY', 'Modelul acestui artist nu e gata sau a fost retras.')
  const track = cleanReason(input.track, TRACK_MAX)
  if (!track.ok) return fail('TRACK_REQUIRED', 'Scrie piesa.')
  const text = cleanReason(input.text, TEXT_MAX)
  if (!text.ok) return fail('TEXT_REQUIRED', 'Scrie textul clipului (cel mult 200 de caractere).')
  if (!(CLIP_FORMATS as readonly string[]).includes(input.format)) return fail('BAD_FORMAT', 'Formatul e TikTok sau Instagram.')
  if (!(CLIP_STYLES as readonly string[]).includes(input.style)) return fail('BAD_STYLE', 'Stilul nu există.')
  const consent = store.studioConsents.get(model.consent_id)
  if (!consent || consent.withdrawn_at !== null) return fail('CONSENT_WITHDRAWN', 'Artistul a retras acordul.')
  const spec = activeEngine.makeClip({ model, track: track.value, format: input.format as ClipFormat, style: input.style as ClipStyle, text: text.value })
  const clip: Clip = {
    id: nextId(store, 'studio_clip_seq', 'clip'),
    model_id: model.id,
    act: model.act,
    artist_name: model.artist_name,
    track: track.value,
    format: input.format as ClipFormat,
    style: input.style as ClipStyle,
    text: text.value,
    spec,
    status: 'ciorna',
    requested_by_post_id: who.post_id,
    requested_by_label: who.label,
    requested_at: now.toISOString(),
    handoff_id: null,
    sent_at: null,
    decided_by_post_id: null,
    decided_by_label: null,
    decided_at: null,
    decision_id: null,
    reject_reason: null,
    scheduled_for: null,
    scheduled_by_label: null,
    stopped_reason: null,
    consent_id: consent.id,
    consent_version: consent.version,
    campaign_id: null,
    attached_at: null,
  }
  store.studioClips.set(clip.id, clip)
  append(store, { type: 'studio.clip_requested', actor: who.label, subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act, format: clip.format, style: clip.style }, synthetic: true }, now)
  return { ok: true, value: clip }
}

/** Sends a draft (or a rejected clip, again) for approval: a task assigned to the head of Social Media, in a thread where the answer will come back. */
export function sendForApproval(store: Store, who: StudioWho, input: { clip_id: string }, now: Date): Result<Clip> {
  if (!who.creator || !who.post_id) return fail('NOT_ENTITLED', 'Clipul îl trimite echipa de conținut.')
  const clip = store.studioClips.get(input.clip_id)
  if (!clip) return fail('CLIP_NOT_FOUND', 'Clipul nu există.')
  if (clip.status !== 'ciorna' && clip.status !== 'respins') return fail('BAD_STATE', 'Se trimit la aprobare doar ciornele și clipurile respinse.')
  const model = store.studioModels.get(clip.model_id)
  if (!model || !modelReady(store, model, now)) return fail('MODEL_NOT_READY', 'Modelul acestui artist nu mai e disponibil.')
  const head = approverPost(store)
  if (!head) return fail('NO_APPROVER', 'Postul de șef Social Media nu există în structură.')
  const handoff = assignTask(
    store,
    scopeOfWho(store, who),
    {
      from_post_id: who.post_id,
      to_post_id: head.id,
      subject: `Clip de aprobat: ${clip.artist_name} · ${clip.track}`,
      detail: clip.montage ? `Montaj Jackpot, ${clip.format === 'tiktok' ? 'TikTok' : 'Instagram Reels'}, ${clip.spec.seconds} s, șablon ${clip.montage.template}. Text: ${clip.text}. Fișierul video e pe dispozitivul celui care l-a făcut, nu pe server. ${clip.montage.demo_material ? 'Material de demo. ' : ''}Conținut generat automat.` : clip.jackpot ? `Jackpot UGC, ${clip.format === 'tiktok' ? 'TikTok' : 'Instagram Reels'}, ${clip.spec.seconds} s. Hook: ${clip.text}. Creat de ${clip.jackpot.brain === 'claude' ? 'Claude' : 'varianta locală'}. ${clip.jackpot.edit_note} Conținut generat cu AI, machetă de demo.` : `${clip.format === 'tiktok' ? 'TikTok' : 'Instagram'}, stil „${clip.style}”. Text: ${clip.text}. Machetă de demo, conținut generat cu AI.`,
      due: new Date(now.getTime() + APPROVAL_HOURS * 3_600_000).toISOString(),
    },
    now,
  )
  if (!handoff.ok) return handoff
  const next: Clip = { ...clip, status: 'trimis', handoff_id: handoff.value.id, sent_at: now.toISOString(), reject_reason: null, decided_by_post_id: null, decided_by_label: null, decided_at: null, decision_id: null }
  store.studioClips.set(clip.id, next)
  append(store, { type: 'studio.clip_sent', actor: who.label, subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act, handoff_id: handoff.value.id }, synthetic: true }, now)
  return { ok: true, value: next }
}

/**
 * The head of Social Media approves or rejects a clip. Either way it is a recorded decision, with the creator as the proposer. A rejection
 * needs a reason, which goes back to the creator as a message in the clip's thread.
 */
export function decideClip(store: Store, who: StudioWho, input: { clip_id: string; approve: boolean; reason?: string }, now: Date): Result<Clip> {
  if (!who.head || !who.post_id) return fail('NOT_ENTITLED', 'Clipurile le aprobă șeful Social Media.')
  const clip = store.studioClips.get(input.clip_id)
  if (!clip) return fail('CLIP_NOT_FOUND', 'Clipul nu există.')
  if (clip.status !== 'trimis') return fail('BAD_STATE', 'Clipul nu așteaptă o decizie.')
  const model = store.studioModels.get(clip.model_id)
  const consent = store.studioConsents.get(clip.consent_id)
  if (!model || model.withdrawn_at !== null || !consent || consent.withdrawn_at !== null) return fail('CONSENT_WITHDRAWN', 'Artistul a retras acordul.')
  let why = ''
  if (!input.approve) {
    const cleaned = cleanReason(input.reason)
    if (!cleaned.ok) return fail('REASON_REQUIRED', 'O respingere are nevoie de un motiv, care ajunge la cel care a cerut clipul.')
    why = cleaned.value
  }
  const decision = recordDecision(
    store,
    {
      what: `Studio: clipul „${clip.track}” al artistului ${clip.artist_name} (${clip.id})`,
      where_work_point_id: deskPlace(store),
      proposed_by_post_id: clip.requested_by_post_id,
      based_on: `Cerut de ${clip.requested_by_label} la ${clip.requested_at.slice(0, 16).replace('T', ' ')}, pe acordul ${consent.id} (versiunea ${consent.version}). Machetă de demo, conținut generat cu AI.`,
      options: [
        { label: 'Aprobă clipul', consequence: 'Clipul poate fi programat pentru publicare (simulat).' },
        { label: 'Respinge clipul', consequence: 'Clipul se întoarce la cel care l-a cerut, cu motivul.' },
      ],
      decided_by_post_id: who.post_id,
      chosen: input.approve ? 'Aprobă clipul' : 'Respinge clipul',
      why: input.approve ? 'Clip conform, cu eticheta de conținut generat cu AI (demo).' : why,
      changed: input.approve ? 'clipul e aprobat' : 'clipul s-a întors la creator',
      informed_post_ids: [clip.requested_by_post_id],
      source: 'studio',
      by: who.label,
    },
    now,
  )
  closeHandoff(store, clip.handoff_id, input.approve ? 'inchisa' : 'refuzata', who.post_id, input.approve ? null : why, now)
  const next: Clip = { ...clip, status: input.approve ? 'aprobat' : 'respins', decided_by_post_id: who.post_id, decided_by_label: who.label, decided_at: now.toISOString(), decision_id: decision.id, reject_reason: input.approve ? null : why }
  store.studioClips.set(clip.id, next)
  append(store, { type: 'studio.clip_decided', actor: who.label, subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act, approved: input.approve, decision_id: decision.id }, synthetic: true }, now)
  // an approved clip gets its tracked link to the demo shop here, so the link exists from the moment a human said yes (and never before)
  if (input.approve) ensureLink(store, clip.id, null, now)
  return { ok: true, value: next }
}

/**
 * „Programează publicarea”: writes a record and a journal entry, nothing else. No account is reached, no request leaves the app.
 * Only an approved clip, and only while the artist's consent stands.
 */
export function scheduleClip(store: Store, who: StudioWho, input: { clip_id: string; at: string }, now: Date): Result<Clip> {
  if (!who.head || !who.post_id) return fail('NOT_ENTITLED', 'Publicarea o programează șeful Social Media.')
  const clip = store.studioClips.get(input.clip_id)
  if (!clip) return fail('CLIP_NOT_FOUND', 'Clipul nu există.')
  if (clip.status !== 'aprobat') return fail('NOT_APPROVED', 'Se programează doar un clip aprobat.')
  const model = store.studioModels.get(clip.model_id)
  const consent = store.studioConsents.get(clip.consent_id)
  if (!model || model.withdrawn_at !== null || !consent || consent.withdrawn_at !== null) return fail('CONSENT_WITHDRAWN', 'Artistul a retras acordul, deci clipul nu se mai poate programa.')
  const at = Date.parse(input.at)
  if (Number.isNaN(at)) return fail('BAD_DATE', 'Data nu e validă.')
  if (at < now.getTime() - 60_000) return fail('IN_THE_PAST', 'Data trebuie să fie de acum încolo.')
  if (at > now.getTime() + SCHEDULE_DAYS * 86_400_000) return fail('TOO_FAR', `Cel mult ${SCHEDULE_DAYS} de zile înainte.`)
  const next: Clip = { ...clip, status: 'programat', scheduled_for: new Date(at).toISOString(), scheduled_by_label: who.label }
  store.studioClips.set(clip.id, next)
  append(store, { type: 'studio.clip_scheduled', actor: who.label, subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act, scheduled_for: next.scheduled_for }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** An approved clip is attached to a campaign as official source material: the clip keeps the campaign's id, nothing is written to the campaign. */
export function attachToCampaign(store: Store, who: StudioWho, input: { clip_id: string; campaign_id: string }, now: Date): Result<Clip> {
  if (!who.head && !who.organizer) return fail('NOT_ENTITLED', 'Clipul îl leagă de o campanie șeful Social Media sau organizatorul.')
  const clip = store.studioClips.get(input.clip_id)
  if (!clip) return fail('CLIP_NOT_FOUND', 'Clipul nu există.')
  if (clip.status !== 'aprobat' && clip.status !== 'programat') return fail('NOT_APPROVED', 'Se leagă doar un clip aprobat.')
  const model = store.studioModels.get(clip.model_id)
  if (!model || model.withdrawn_at !== null) return fail('CONSENT_WITHDRAWN', 'Artistul a retras acordul.')
  if (!getCampaign(store, input.campaign_id)) return fail('CAMPAIGN_NOT_FOUND', 'Campania nu există.')
  const next: Clip = { ...clip, campaign_id: input.campaign_id, attached_at: now.toISOString() }
  store.studioClips.set(clip.id, next)
  append(store, { type: 'studio.clip_attached', actor: who.label, subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act, campaign_id: input.campaign_id }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The clips that can no longer go on because the consent was withdrawn: not approved, or only scheduled. Returns how many stopped. */
export function stopClipsOfModel(store: Store, modelId: string, reason: string, now: Date): number {
  let stopped = 0
  for (const clip of [...store.studioClips.values()].filter((c) => c.model_id === modelId)) {
    const live = clip.status === 'ciorna' || clip.status === 'trimis' || clip.status === 'respins' || (clip.status === 'programat' && clipStatus(clip, now) !== 'publicat')
    if (!live) continue
    if (clip.status === 'trimis') closeHandoff(store, clip.handoff_id, 'refuzata', store.handoffs.get(clip.handoff_id ?? '')?.to_post_id ?? null, reason, now)
    store.studioClips.set(clip.id, { ...clip, status: 'oprit', stopped_reason: reason })
    stopped++
    append(store, { type: 'studio.clip_stopped', actor: 'studio', subject: `clip:${clip.id}`, data: { clip_id: clip.id, act: clip.act }, synthetic: true }, now)
  }
  return stopped
}
