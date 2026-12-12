import { connectAccount, participantKey, registerClip } from '../clipuri/campaign'
import { parseClipUrl } from '../clipuri/url'
import { append } from '../journal'
import type { Store } from '../store'
import { allSubmissions, putSubmission, subKey } from './store'
import { TEMPLATES } from './templates'
import { isTemplateId, MIMES, type Mime, type Result, type StudioSubmission, type SubmissionStatus, type TemplateId } from './types'
import { MAX_BYTES, MAX_SECONDS } from './limits'

export { MAX_BYTES, MAX_SECONDS }
/** Uploaded files are removed this long after their campaign ends. */
export const KEEP_DAYS_AFTER_END = 30

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })
const ok = <T>(value: T): Result<T> => ({ ok: true, value })

/** The participant id of a Frontrow fan in the clipping campaigns. */
export const memberFanId = (frontrowFanId: string): string => `fr:${frontrowFanId}`

export interface NewResult {
  fanId: string
  campaignId: string
  templateId: TemplateId
  blobKey: string
  bytes: number
  seconds: number
  mime: Mime
  requestId: string
}

const safe = (s: string) => s.replace(/[^\w-]/g, '_')

/** The storage key of one submission, made by the server only: `<campaign>/<fan>/<request>.<mp4|webm>`. The client never chooses it. */
export const blobKeyFor = (campaignId: string, fanId: string, requestId: string, mime: Mime): string =>
  `${safe(campaignId)}/${safe(fanId)}/${safe(requestId)}.${mime === 'video/webm' ? 'webm' : 'mp4'}`

/** The checks a file must pass before it may even be uploaded; the same ones run again when the submission is recorded. */
export function checkFile(input: Pick<NewResult, 'bytes' | 'seconds' | 'mime'>): Err | null {
  if (!MIMES.includes(input.mime)) return { code: 'BAD_TYPE', message: 'Clipul trebuie să fie MP4 sau WebM.' }
  if (!Number.isFinite(input.bytes) || input.bytes <= 0) return { code: 'EMPTY', message: 'Clipul a ieșit gol. Fă-l din nou.' }
  if (input.bytes > MAX_BYTES) return { code: 'TOO_BIG', message: 'Clipul trece de 40 MB. Fă-l mai scurt.' }
  if (!Number.isFinite(input.seconds) || input.seconds <= 0 || input.seconds > MAX_SECONDS) return { code: 'TOO_LONG', message: 'Clipul trece de 60 de secunde.' }
  return null
}

/** Whether a fan may send to a campaign: the campaign is live and the fan joined it. */
export function checkCampaign(store: Store, fanId: string, campaignId: string): Err | null {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign || campaign.status !== 'live') return { code: 'CAMPAIGN_NOT_LIVE', message: 'Campania nu primește clipuri acum.' }
  if (!store.participants.has(participantKey(campaignId, memberFanId(fanId)))) return { code: 'NOT_PARTICIPANT', message: 'Înscrie-te mai întâi în campanie.' }
  return null
}

export const getSubmission = (store: Store, id: string): StudioSubmission | null => {
  const r = store.fanStudio.get(subKey(id))
  return r?.kind === 'sub' ? r.value : null
}

export function submissionsOf(store: Store, filter: { fanId?: string; status?: SubmissionStatus } = {}): StudioSubmission[] {
  return allSubmissions(store).filter((s) => (filter.fanId === undefined || s.fanId === filter.fanId) && (filter.status === undefined || s.status === filter.status))
}

export function submitResult(store: Store, input: NewResult, now: Date): Result<StudioSubmission> {
  const same = allSubmissions(store).find((s) => s.fanId === input.fanId && s.requestId === input.requestId)
  if (same) return ok(same)
  if (!isTemplateId(input.templateId) || TEMPLATES[input.templateId].audience !== 'fan') return fail({ code: 'TEMPLATE_NOT_ALLOWED', message: 'Șablonul acesta nu e pentru fani.' })
  const file = checkFile(input)
  if (file) return fail(file)
  const campaign = checkCampaign(store, input.fanId, input.campaignId)
  if (campaign) return fail(campaign)
  if (!/^[\w-]{1,64}$/.test(input.requestId) || input.blobKey !== blobKeyFor(input.campaignId, input.fanId, input.requestId, input.mime)) return fail({ code: 'BAD_INPUT', message: 'Trimiterea nu e validă.' })
  const n = allSubmissions(store).length + 1
  const sub: StudioSubmission = {
    id: `st-${n}-${input.requestId.slice(0, 12)}`,
    fanId: input.fanId,
    campaignId: input.campaignId,
    templateId: input.templateId,
    blobKey: input.blobKey,
    bytes: input.bytes,
    seconds: input.seconds,
    mime: input.mime,
    aiLabel: TEMPLATES[input.templateId].ai,
    status: 'asteapta',
    createdAt: now.toISOString(),
    requestId: input.requestId,
  }
  putSubmission(store, sub)
  append(store, { type: 'studio.submitted', actor: input.fanId, subject: sub.id, data: { campaign: sub.campaignId, template: sub.templateId }, synthetic: true }, now)
  return ok(sub)
}

export function reviewSubmission(store: Store, id: string, decision: 'aproba' | 'respinge', reason: string | null, by: string, now: Date): Result<StudioSubmission> {
  const sub = getSubmission(store, id)
  if (!sub) return fail({ code: 'NOT_FOUND', message: 'Clipul nu există.' })
  if (sub.status !== 'asteapta') return fail({ code: 'NOT_WAITING', message: 'Clipul a fost deja verificat.' })
  const why = (reason ?? '').trim()
  if (decision === 'respinge' && why === '') return fail({ code: 'REASON_REQUIRED', message: 'Scrie de ce respingi clipul, ca fanul să știe ce să schimbe.' })
  const next: StudioSubmission = { ...sub, status: decision === 'aproba' ? 'aprobat' : 'respins', reviewedBy: by, reviewedAt: now.toISOString(), ...(decision === 'respinge' ? { reason: why.slice(0, 300) } : {}) }
  putSubmission(store, next)
  append(store, { type: decision === 'aproba' ? 'studio.approved' : 'studio.rejected', actor: by, subject: id, data: {}, synthetic: true }, now)
  return ok(next)
}

/** After approval the fan posts the clip and pastes the link: it becomes a campaign clip (the existing flow takes it from there). */
export function attachPost(store: Store, id: string, fanId: string, url: string, handle: string, now: Date): Result<StudioSubmission> {
  const sub = getSubmission(store, id)
  if (!sub) return fail({ code: 'NOT_FOUND', message: 'Clipul nu există.' })
  if (sub.fanId !== fanId) return fail({ code: 'NOT_YOURS', message: 'Clipul acesta nu e al tău.' })
  if (sub.status === 'postat') return ok(sub)
  if (sub.status !== 'aprobat') return fail({ code: 'NOT_APPROVED', message: 'Poți posta clipul doar după ce echipa l-a aprobat.' })
  const parsed = parseClipUrl(url)
  if (!parsed) return fail({ code: 'BAD_URL', message: 'Linkul nu pare să fie al unui clip de pe YouTube, TikTok sau Instagram.' })
  const account = connectAccount(store, sub.campaignId, { fan_id: memberFanId(fanId), platform: parsed.platform, handle }, now)
  if (!account.ok) return account
  const clip = registerClip(store, { campaign_id: sub.campaignId, account_id: account.value.id, url }, now)
  if (!clip.ok) return clip
  const next: StudioSubmission = { ...sub, status: 'postat', postUrl: url.trim(), clipId: clip.value.id }
  putSubmission(store, next)
  return ok(next)
}

/** The fan downloads the file only once it is approved; the team always may. */
export function mayDownload(sub: Pick<StudioSubmission, 'fanId' | 'status'>, fanId: string | null, team: boolean): boolean {
  if (team) return true
  return fanId !== null && sub.fanId === fanId && (sub.status === 'aprobat' || sub.status === 'postat')
}

/** Files whose campaign ended more than `KEEP_DAYS_AFTER_END` days ago. */
export function expiredKeys(store: Store, now: Date): string[] {
  const out: string[] = []
  for (const s of allSubmissions(store)) {
    if (s.fileRemoved) continue
    const end = store.campaigns.get(s.campaignId)?.rules.ends_at
    if (!end) continue
    const ends = new Date(/^\d{4}-\d{2}-\d{2}$/.test(end) ? `${end}T23:59:59Z` : end).getTime()
    if (Number.isNaN(ends)) continue
    if (now.getTime() > ends + KEEP_DAYS_AFTER_END * 86_400_000) out.push(s.blobKey)
  }
  return out
}

/** Notes that the file of these keys is gone. */
export function markRemoved(store: Store, keys: readonly string[]): void {
  const gone = new Set(keys)
  for (const s of allSubmissions(store)) if (gone.has(s.blobKey) && !s.fileRemoved) putSubmission(store, { ...s, fileRemoved: true })
}
