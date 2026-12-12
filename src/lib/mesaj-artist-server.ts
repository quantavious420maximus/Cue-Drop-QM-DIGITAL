import { allows, ownsTicket, type Access } from '../domain/acces/access'
import { CONSENT_VERSION } from '../domain/mesaj-artist/consent'
import { acceptScript, bridgeQueue, fallbackScript, setScriptSource, type BridgeJob } from '../domain/mesaj-artist/bridge'
import { beginBuyerClip, beginPremade, beginPrepared, beginSample, decide, expireLostStart, giveConsent, jobProgress, jobRefused, jobStarted, mayPlay, mayUploadPortrait, queuedSince, saveTexts, saveVoiceSample, setDestinations, setPortrait, START_LOST_MS, toggleDestination, withdrawConsent, type RemoteState } from '../domain/mesaj-artist/rules'
import { clipOfTicket, destinationsOf, jobOf, profileOf, scriptByOf, voiceOf } from '../domain/mesaj-artist/state'
import { DEFAULT_DAILY_CAP, VOICE_MAX_BYTES, VOICE_MIMES, type ClipJob, type Destination, type GenContext, type JobStatus, type ScriptSource } from '../domain/mesaj-artist/types'
import { jobView, type JobView } from '../domain/mesaj-artist/views'
import { ReadOnlyError } from '../domain/ops/read-only'
import { isOn } from '../domain/ops/switches'
import type { Store, StoreRun } from '../domain/store'
import type { Result } from '../domain/types'
import { dailyCap, heygenSetup, type Heygen, type HeygenEnv, type HeygenFailure, type NotConnected } from './heygen'
import { bridgeConfigured, type BridgeEnv } from './punte'

/**
 * The doors of „Mesajul artistului”: who may do what, and the order in which the store and the video service are touched. Every operation takes
 * who is asking as a value (the server actions and the routes read the session and hand it in), so the rules of access are tested without a browser.
 * A call to the video service never waits inside a store job: the job that checks and reserves ends first, the call follows, a second job records it.
 */
export interface MesajDeps {
  env: HeygenEnv & BridgeEnv
  now(): Date
  /** One short job on the store (`withStore` on a server). */
  run: StoreRun
  heygen: Heygen
}

export type Refused = { ok: false; code: string; /** What fills the sentence of that code on the screen: the missing settings, the cap, what the video service said. */ detail: string }
export type Done<T = object> = ({ ok: true } & T) | Refused

const refused = (code: string, detail = ''): Refused => ({ ok: false, code, detail })
const NOT_AUTHORIZED = refused('NEAUTORIZAT')

/** The most generations a day may use, from the environment. */
export const capOf = (env: HeygenEnv): number => dailyCap(env, DEFAULT_DAILY_CAP)

/** What the rules need to know about this moment and this caller. */
export function contextOf(store: Store, access: Access, env: HeygenEnv & BridgeEnv): GenContext {
  const setup = heygenSetup(env)
  return {
    service: setup.connected ? { connected: true, voice_id: setup.voice_id } : { connected: false, missing: setup.missing },
    cap: capOf(env),
    ai_off: isOn(store, 'ai_off'),
    read_only: isOn(store, 'read_only') && access.kind === 'role',
    bridge: bridgeConfigured(env),
  }
}

/** Who did it, for the record: the role and, for an artist, the act. Never an address. */
export const actorOf = (access: Access): string => (access.kind === 'owner' ? 'owner' : access.claim.role === 'artist' ? `artist:${access.claim.sub}` : access.claim.role)

/** The artist of that very page, or the owner. An organiser is not the artist: looking at the page gives no right to agree in the artist's name. */
export const isArtistOf = (access: Access | null | undefined, slug: string): boolean => !!access && (access.kind === 'owner' || (access.claim.role === 'artist' && access.claim.sub === slug))

/** The organiser or the owner. An artist never approves, their own message least of all. */
export const isOrganiser = (access: Access | null | undefined): boolean => allows(access, 'organizator')

function fromDomain(r: { ok: false; errors: { code: string; message: string }[] }, ctx?: GenContext): Refused {
  const code = r.errors[0].code
  if (code === 'NOT_CONNECTED' && ctx && !ctx.service.connected) return refused(code, ctx.service.missing.join(', '))
  if (code === 'CAP_REACHED' && ctx) return refused(code, String(ctx.cap))
  return refused(code)
}

const fromHeygen = (f: NotConnected | HeygenFailure): Refused => (f.kind === 'not_connected' ? refused('NOT_CONNECTED', f.missing.join(', ')) : refused('HEYGEN_ERROR', `${f.code}${f.message ? `: ${f.message}` : ''}`))

/** Runs a store job; a role session in read-only mode gets the refusal instead of an exception. */
async function guarded<T extends object>(deps: MesajDeps, job: (store: Store) => Done<T>): Promise<Done<T>> {
  try {
    return await deps.run(job)
  } catch (error) {
    if (error instanceof ReadOnlyError) return refused('READ_ONLY')
    throw error
  }
}

const done = <T>(r: Result<T>, ctx?: GenContext): Refused | null => (r.ok ? null : fromDomain(r, ctx))

/** The artist agrees to the text on the screen. */
export async function consentOp(access: Access | null, deps: MesajDeps, slug: string, input: { version: string; lang: string }): Promise<Done> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  return guarded(deps, (store) => done(giveConsent(store, slug, input, actorOf(access), deps.now())) ?? { ok: true })
}

export async function withdrawOp(access: Access | null, deps: MesajDeps, slug: string): Promise<Done> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  return guarded(deps, (store) => done(withdrawConsent(store, slug, actorOf(access), deps.now())) ?? { ok: true })
}

export async function saveTextsOp(access: Access | null, deps: MesajDeps, slug: string, texts: { ro: unknown; en: unknown }): Promise<Done> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  return guarded(deps, (store) => done(saveTexts(store, slug, texts, actorOf(access), deps.now())) ?? { ok: true })
}

/** The largest portrait taken in. The browser sends a JPEG of at most 1280 px, far smaller than this. */
export const PORTRAIT_MAX_BYTES = 3_500_000
const isJpeg = (b: Uint8Array): boolean => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff

/**
 * The artist's portrait goes to the video service and only the id it gives back is kept. Nothing is sent without the recorded consent, and the
 * bytes are never written anywhere here.
 */
export async function uploadPortraitOp(access: Access | null, deps: MesajDeps, slug: string, bytes: Uint8Array): Promise<Done> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  if (bytes.length === 0 || bytes.length > PORTRAIT_MAX_BYTES) return refused('PORTRAIT_TOO_BIG')
  if (!isJpeg(bytes)) return refused('PORTRAIT_NOT_JPEG')
  const before = await guarded(deps, (store): Done => {
    const ctx = contextOf(store, access, deps.env)
    if (ctx.ai_off) return refused('AI_OFF')
    if (ctx.read_only) return refused('READ_ONLY')
    return done(mayUploadPortrait(store, slug)) ?? { ok: true }
  })
  if (!before.ok) return before
  const up = await deps.heygen.uploadPortrait(bytes, 'image/jpeg')
  if (!up.ok) return fromHeygen(up)
  return guarded(deps, (store) => done(setPortrait(store, slug, up.value.asset_id, actorOf(access), deps.now())) ?? { ok: true })
}

/** The kind of recording, without its parameters (`audio/webm;codecs=opus` is `audio/webm`), or '' for anything that is not one of the kinds taken in. */
export const voiceMimeOf = (contentType: string | null): string => {
  const mime = (contentType ?? '').split(';')[0].trim().toLowerCase()
  return (VOICE_MIMES as readonly string[]).includes(mime) ? mime : ''
}

/**
 * The artist's voice sample, recorded on the page: kept in the store as it came, for the organiser to hear. Nothing is sent to the video service (the
 * clips are spoken with the voice prepared ahead), so it needs no key; it needs the recorded consent, like the portrait.
 */
export async function uploadVoiceOp(access: Access | null, deps: MesajDeps, slug: string, input: { bytes: Uint8Array; mime: string; seconds: number }): Promise<Done> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  if (input.bytes.length === 0) return refused('VOICE_EMPTY')
  if (input.bytes.length > VOICE_MAX_BYTES) return refused('VOICE_TOO_BIG')
  if (voiceMimeOf(input.mime) === '') return refused('VOICE_BAD_TYPE')
  const data = Buffer.from(input.bytes).toString('base64')
  return guarded(deps, (store) => done(saveVoiceSample(store, slug, { mime: input.mime, data, bytes: input.bytes.length, seconds: input.seconds }, actorOf(access), deps.now())) ?? { ok: true })
}

/** The recording itself, for who may hear it: the artist of that page, the organiser and the owner. Nobody else learns even whether one exists. */
export async function readVoiceOp(access: Access | null, deps: MesajDeps, slug: string): Promise<{ ok: true; mime: string; bytes: Uint8Array } | Refused> {
  if (!access || !(isArtistOf(access, slug) || isOrganiser(access))) return NOT_AUTHORIZED
  const voice = await deps.run((store) => (profileOf(store, slug)?.consent ? voiceOf(store, slug) : null))
  if (!voice) return refused('NO_VOICE')
  return { ok: true, mime: voice.mime, bytes: new Uint8Array(Buffer.from(voice.data, 'base64')) }
}

/** Where the approved sample goes: the organiser's (or the owner's) choice of the three places. */
export async function destinationsOp(access: Access | null, deps: MesajDeps, slug: string, list: unknown): Promise<Done<{ destinations: Destination[] }>> {
  if (!access || !isOrganiser(access)) return NOT_AUTHORIZED
  return guarded(deps, (store): Done<{ destinations: Destination[] }> => {
    const r = setDestinations(store, slug, list, actorOf(access), deps.now())
    return r.ok ? { ok: true, destinations: destinationsOf(store, r.value) } : fromDomain(r)
  })
}

/** One destination switched on or off: what a press on the pitch remote does. The organiser or the owner only. */
export async function toggleDestinationOp(access: Access | null, deps: MesajDeps, slug: string, which: unknown): Promise<Done<{ destinations: Destination[] }>> {
  if (!access || !isOrganiser(access)) return NOT_AUTHORIZED
  return guarded(deps, (store): Done<{ destinations: Destination[] }> => {
    const r = toggleDestination(store, slug, which, actorOf(access), deps.now())
    return r.ok ? { ok: true, destinations: destinationsOf(store, r.value) } : fromDomain(r)
  })
}

/** The call to the video service for a job that was just reserved, and the record of what it said. */
async function launch(deps: MesajDeps, job: ClipJob): Promise<{ job: ClipJob; refusal: Refused | null }> {
  const made = await deps.heygen.createVideo({ asset_id: job.asset_id, script: job.script, title: `Orbit Nibiru mesaj ${job.id.slice(0, 8)}`, idempotencyKey: job.id })
  const after = await deps.run((store) => (made.ok ? jobStarted(store, job.id, made.value.video_id, deps.now()) : jobRefused(store, job.id, { code: made.kind === 'not_connected' ? 'NOT_CONNECTED' : made.code, message: made.kind === 'not_connected' ? made.missing.join(', ') : made.message }, deps.now())))
  return { job: after ?? job, refusal: made.ok ? null : fromHeygen(made) }
}

/** The artist starts the real generation of the sample. */
export async function startSampleOp(access: Access | null, deps: MesajDeps, slug: string, lang: string): Promise<Done<{ job: JobView }>> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  const begun = await guarded(deps, (store): Done<{ job: ClipJob }> => {
    const ctx = contextOf(store, access, deps.env)
    const r = beginSample(store, slug, lang, ctx, actorOf(access), deps.now())
    return r.ok ? { ok: true, job: r.value } : fromDomain(r, ctx)
  })
  if (!begun.ok) return begun
  const { job, refusal } = await launch(deps, begun.job)
  return refusal ?? { ok: true, job: jobView(job) }
}

/** The organiser approves or rejects. Nobody else may: not the artist, not a buyer, not the team. */
export async function decideOp(access: Access | null, deps: MesajDeps, slug: string, input: { approve: boolean; reason?: unknown }): Promise<Done> {
  if (!access || !isOrganiser(access)) return NOT_AUTHORIZED
  return guarded(deps, (store) => done(decide(store, slug, input, actorOf(access), deps.now())) ?? { ok: true })
}

/** The organiser has the clip of the next demo buyer made ahead. */
export async function prepareOp(access: Access | null, deps: MesajDeps, slug: string, lang: string): Promise<Done<{ job: JobView }>> {
  if (!access || !isOrganiser(access)) return NOT_AUTHORIZED
  const begun = await guarded(deps, (store): Done<{ job: ClipJob; fresh: boolean }> => {
    const ctx = contextOf(store, access, deps.env)
    const r = beginPrepared(store, slug, lang, ctx, actorOf(access), deps.now())
    return r.ok ? { ok: true, ...r.value } : fromDomain(r, ctx)
  })
  if (!begun.ok) return begun
  if (!begun.fresh) return { ok: true, job: jobView(begun.job) }
  const { job, refusal } = await launch(deps, begun.job)
  return refusal ?? { ok: true, job: jobView(job) }
}

/**
 * The clip made ahead from the pitch remote for the demo client's first name. The artist of the page or the owner (the presenter is the artist): the same
 * door as the sample, since it is the artist's own likeness that is used. Nothing is asked of the video service without the consent; the clip is handed
 * to a buyer only once the organiser approved (see `premadeFor`).
 */
export async function premadeOp(access: Access | null, deps: MesajDeps, slug: string, input: { name: unknown; lang: string }): Promise<Done<{ job: JobView }>> {
  if (!access || !isArtistOf(access, slug)) return NOT_AUTHORIZED
  const begun = await guarded(deps, (store): Done<{ job: ClipJob; fresh: boolean }> => {
    const ctx = contextOf(store, access, deps.env)
    const r = beginPremade(store, slug, input, ctx, actorOf(access), deps.now())
    return r.ok ? { ok: true, ...r.value } : fromDomain(r, ctx)
  })
  if (!begun.ok) return begun
  if (!begun.fresh) return { ok: true, job: jobView(begun.job) }
  const { job, refusal } = await launch(deps, begun.job)
  return refusal ?? { ok: true, job: jobView(job) }
}

/**
 * The clip of one ticket: started right after the purchase, or later by the buyer's own page once the artist was approved. Only the buyer of that
 * ticket, the organiser or the owner may ask; a ticket never gets a second clip.
 */
export async function buyerClipOp(access: Access | null, deps: MesajDeps, barcode: string): Promise<Done<{ job: JobView }>> {
  if (!access) return NOT_AUTHORIZED
  const begun = await guarded(deps, (store): Done<{ job: ClipJob; fresh: boolean }> => {
    if (!ownsTicket(store, access, barcode) && !isOrganiser(access)) return NOT_AUTHORIZED
    const ctx = contextOf(store, access, deps.env)
    const r = beginBuyerClip(store, barcode, ctx, actorOf(access), deps.now())
    return r.ok ? { ok: true, ...r.value } : fromDomain(r, ctx)
  })
  if (!begun.ok) return begun
  if (!begun.fresh) return { ok: true, job: jobView(begun.job) }
  const { job, refusal } = await launch(deps, begun.job)
  return refusal ?? { ok: true, job: jobView(job) }
}

/**
 * A clip that waits for the session: once its deadline has passed, the approved text is used and the video service is asked, exactly as on the road
 * without the bridge. The store job decides who does it: of two callers at the same moment one is told the job is fresh and makes the call, the other
 * sees a job that already moved. Before the deadline, and for a job that does not wait, nothing happens. A role session in read-only mode changes nothing.
 */
async function settleScript(access: Access, deps: MesajDeps, job: ClipJob): Promise<ClipJob | null> {
  if (job.status !== 'awaiting_script' || !job.script_deadline || deps.now().getTime() < Date.parse(job.script_deadline)) return job
  let moved: { job: ClipJob | null; fresh: boolean }
  try {
    moved = await deps.run((store) => fallbackScript(store, job.id, contextOf(store, access, deps.env), deps.now()))
  } catch (error) {
    if (error instanceof ReadOnlyError) return job
    throw error
  }
  if (!moved.job || !moved.fresh) return moved.job
  return (await launch(deps, moved.job)).job
}

/**
 * The same for the page of a ticket, before it is drawn: when the clip of that ticket waited for the session past its deadline, the approved text is
 * used now. Only who may see the ticket's clip can cause it. Never throws for a refusal: the page then shows the state as it is.
 */
export async function settleTicketOp(access: Access | null, deps: MesajDeps, barcode: string): Promise<void> {
  if (!access) return
  const job = await deps.run((store) => {
    const found = clipOfTicket(store, barcode)
    return found && found.status === 'awaiting_script' && mayReadJob(store, access, found) ? found : null
  })
  if (job) await settleScript(access, deps, job)
}

/** The organiser (or the owner) chooses who writes the words of the buyers' clips: the approved text, or the assistant in the owner's work session. */
export async function scriptSourceOp(access: Access | null, deps: MesajDeps, value: unknown): Promise<Done> {
  if (!access || !isOrganiser(access)) return NOT_AUTHORIZED
  return guarded(deps, (store) => done(setScriptSource(store, value, actorOf(access), deps.now())) ?? { ok: true })
}

/** Who the bridge is to the rules: not the owner and not a role, so the read-only mode holds for it as for any role. */
const bridgeContext = (store: Store, env: MesajDeps['env']): GenContext => ({ ...contextOf(store, { kind: 'owner' }, env), read_only: isOn(store, 'read_only') })

/** The clips that wait for their words, for the session. The caller has already shown the bridge key. Reads only. */
export async function bridgeQueueOp(deps: MesajDeps): Promise<BridgeJob[]> {
  return deps.run((store) => bridgeQueue(store, deps.now()))
}

export type BridgeSubmit =
  | { ok: true; id: string; status: JobStatus }
  | { ok: false; kind: 'not_found' }
  | { ok: false; kind: 'not_awaiting'; status: JobStatus }
  | { ok: false; kind: 'invalid' | 'late' | 'refused'; code: string }
  /** The script was taken, but the video service refused the clip or could not be reached: the job failed, as it does on the road without the bridge. */
  | { ok: false; kind: 'service'; code: string; detail: string; status: JobStatus }

/**
 * The session's script for one waiting clip. The caller has already shown the bridge key. The store job checks and keeps the script; the call to the
 * video service follows outside it, the same call the road without the bridge makes, and a second store job records what the service said.
 */
export async function bridgeSubmitOp(deps: MesajDeps, id: string, script: unknown): Promise<BridgeSubmit> {
  const taken = await deps.run((store) => acceptScript(store, id, script, bridgeContext(store, deps.env), deps.now()))
  if (!taken.ok) return taken
  const { job, refusal } = await launch(deps, taken.job)
  return refusal ? { ok: false, kind: 'service', code: refusal.code, detail: refusal.detail, status: job.status } : { ok: true, id: job.id, status: job.status }
}

/** What a page learns about a clip when it asks. `withheld`: the clip exists but may not be shown now (the consent was withdrawn or the approval no longer stands). */
export interface ClipStatus {
  status: JobStatus | 'withheld'
  /** Who wrote the words: the approved text, or the assistant in the owner's session. Null while the clip still waits for the session. */
  script_by: ScriptSource | null
  /** A fresh presigned address, for this answer only. Present only for a clip that is ready and may be played. */
  video_url: string | null
  poster_url: string | null
  /** True when the clip is ready but the video service could not give an address right now. */
  unavailable: boolean
  prepared: boolean
  failure: { code: string; message: string } | null
}

/** Who may read the status of a job: the organiser and the owner any; the artist their own sample; a buyer the clip of their own ticket. */
function mayReadJob(store: Store, access: Access, job: ClipJob): boolean {
  if (isOrganiser(access)) return true
  if (access.kind !== 'role') return false
  if (access.claim.role === 'artist') return job.purpose === 'sample' && access.claim.sub === job.artist
  return job.purpose === 'buyer' && job.barcode !== null && ownsTicket(store, access, job.barcode)
}

/**
 * The real status of a clip job. A job in work is asked of the video service and brought up to date; a job that is ready gets a fresh playback
 * address each time (they are signed and expire), and only when it may be played. A buyer is told that a clip failed, not the service's words.
 */
export async function statusOp(access: Access | null, deps: MesajDeps, clipId: string): Promise<Done<{ clip: ClipStatus }>> {
  if (!access) return NOT_AUTHORIZED
  const now = deps.now()
  const save = async (job: (store: Store) => ClipJob | null): Promise<ClipJob | null> => {
    try {
      return await deps.run(job)
    } catch (error) {
      // a role session in read-only mode: the status it saw is still the real one, it just is not saved by this caller
      if (error instanceof ReadOnlyError) return null
      throw error
    }
  }
  const read = await deps.run((store): { job: ClipJob; playable: boolean } | null => {
    const job = jobOf(store, clipId)
    return job && mayReadJob(store, access, job) ? { job, playable: mayPlay(store, job) } : null
  })
  if (!read) return NOT_AUTHORIZED
  let { job, playable } = read
  const buyer = access.kind === 'role' && access.claim.role === 'client'
  const answer = (status: ClipStatus['status'], more: Partial<ClipStatus> = {}): Done<{ clip: ClipStatus }> => ({
    ok: true,
    clip: { status, script_by: scriptByOf(job), video_url: null, poster_url: null, unavailable: false, prepared: job.prepared, failure: job.failure ? { code: job.failure.code, message: buyer ? '' : job.failure.message } : null, ...more },
  })
  if (job.status === 'awaiting_script') {
    // the session had its time: the approved text is used, once, by whoever asks first
    job = (await settleScript(access, deps, job)) ?? job
    if (job.status === 'awaiting_script' || job.status === 'failed') return answer(job.status)
  }
  if (job.status === 'queued') {
    if (now.getTime() - queuedSince(job) >= START_LOST_MS) job = (await save((store) => expireLostStart(store, clipId, now))) ?? job
    return answer(job.status)
  }
  if (job.status === 'failed' || !job.video_id) return answer(job.status)
  // a clip that may not be shown is not asked about: no address is fetched for nobody to see
  if (job.status === 'ready' && !playable) return answer('withheld')
  const remote = await deps.heygen.getVideo(job.video_id)
  if (job.status === 'processing') {
    if (!remote.ok) return answer('processing')
    const state: RemoteState = remote.value.status === 'ready' ? { status: 'ready' } : remote.value.status === 'failed' ? { status: 'failed', failure: remote.value.failure ?? { code: 'failed', message: '' } } : { status: 'processing' }
    if (state.status === 'processing') return answer('processing')
    const saved = await save((store) => jobProgress(store, clipId, state, now))
    job = saved ?? { ...job, status: state.status === 'ready' ? 'ready' : 'failed', failure: state.status === 'failed' ? state.failure : null }
    if (job.status !== 'ready') return answer(job.status)
    playable = await deps.run((store) => mayPlay(store, job))
  }
  if (!playable) return answer('withheld')
  if (!remote.ok || remote.value.status !== 'ready' || !remote.value.video_url) return answer('ready', { unavailable: true })
  return answer('ready', { video_url: remote.value.video_url, poster_url: remote.value.thumbnail_url })
}

export { CONSENT_VERSION }
