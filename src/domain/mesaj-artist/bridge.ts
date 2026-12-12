import { append } from '../journal'
import type { Store } from '../store'
import { showDateIn } from '../suport/templates'
import type { Result } from '../types'
import { messageArtist } from './artists'
import { eventOfTicket } from './event'
import { isApproved, jobOf, jobs, profileOf, scriptSourceOf, setUsed, usedOn, writeJob, writeSettings } from './state'
import { TEXT_MAX, TEXT_MIN } from './template'
import type { ClipJob, GenContext, JobStatus, MesajLang, ScriptSource } from './types'

/**
 * The session bridge of „Mesajul artistului”. When the organiser chooses it, the words of a buyer's clip are written by the assistant in the owner's
 * work session instead of being the approved text with its placeholders filled. The session only ever supplies text: it reads a short queue (the
 * first name, the language, the date and the approved text of each waiting clip), sends one script per clip, and the app checks that script against
 * fixed limits before a single word reaches the video service. A session that does not answer in time changes nothing for the buyer: the approved
 * text is used.
 */

const fail = (code: string, message: string): Result<never> => ({ ok: false, errors: [{ code, message }] })

const escapeRe = (v: string): string => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** What a script written by the session must say, taken from the ticket: the buyer's first name and the date as it is written in the clip's language. */
export interface ScriptLimits {
  first_name: string
  date_label: string
}

/**
 * Whether a script written by the session may be spoken. It is as long as an approved text may be; it is one line; it says the buyer's first name (as
 * a word of its own) and the date exactly as the ticket has it; it holds no address of any kind, no `@`, and no digit other than those of the date.
 * The language is not checked. The script comes back trimmed and otherwise untouched.
 */
export function validateSessionScript(raw: unknown, limits: ScriptLimits): Result<string> {
  if (typeof raw !== 'string') return fail('SCRIPT_NOT_TEXT', 'Scriptul trebuie să fie un text.')
  const text = raw.trim()
  if (/[\u0000-\u001f\u007f\u0085\u2028\u2029]/.test(text)) return fail('SCRIPT_LINE_BREAK', 'Scriptul este un singur rând, fără treceri la rând nou.')
  if (text.length < TEXT_MIN) return fail('SCRIPT_TOO_SHORT', `Scriptul are cel puțin ${TEXT_MIN} de caractere.`)
  if (text.length > TEXT_MAX) return fail('SCRIPT_TOO_LONG', `Scriptul are cel mult ${TEXT_MAX} de caractere.`)
  const name = limits.first_name.trim()
  if (name === '' || !new RegExp(`(?<![\\p{L}\\p{M}])${escapeRe(name)}(?![\\p{L}\\p{M}])`, 'iu').test(text)) return fail('SCRIPT_NO_NAME', 'Scriptul trebuie să spună prenumele cumpărătorului.')
  const date = limits.date_label.trim()
  const dateRe = new RegExp(escapeRe(date), 'giu')
  if (date === '' || !dateRe.test(text)) return fail('SCRIPT_NO_DATE', 'Scriptul trebuie să spună data, exact cum e pe bilet.')
  if (text.includes('@')) return fail('SCRIPT_AT', 'Scriptul nu poate conține „@”.')
  // an address with its scheme, a `www.`, or two words joined by a dot (`site.ro`): none of them is something an artist says to a fan
  if (/:\/\/|www\./i.test(text) || /[\p{L}\p{Nd}-]+\.\p{L}{2,}/u.test(text)) return fail('SCRIPT_URL', 'Scriptul nu poate conține adrese web.')
  if (/\p{Nd}/u.test(text.replace(dateRe, ' '))) return fail('SCRIPT_DIGITS', 'Scriptul nu poate conține alte cifre decât cele din dată.')
  return { ok: true, value: text }
}

/** Sets who writes the words of the buyers' clips. Choosing what is already chosen changes nothing and writes nothing. */
export function setScriptSource(store: Store, value: unknown, by: string, now: Date): Result<ScriptSource> {
  if (value !== 'template' && value !== 'session') return fail('BAD_SCRIPT_SOURCE', 'Sursa textului este „template” sau „session”.')
  if (scriptSourceOf(store) === value) return { ok: true, value }
  writeSettings(store, { kind: 'settings', script_source: value, by, at: now.toISOString() })
  append(store, { type: 'mesaj.script_source_changed', actor: by, subject: 'mesaj:script', data: { to: value }, synthetic: false }, now)
  return { ok: true, value }
}

const deadlinePassed = (job: ClipJob, now: Date): boolean => !job.script_deadline || now.getTime() >= Date.parse(job.script_deadline)

const dateLabelOf = (store: Store, job: ClipJob): string | null => {
  const event = job.barcode ? eventOfTicket(store, job.barcode) : null
  return event ? showDateIn(job.lang, event.day) : null
}

/** One waiting clip as the session sees it: what it needs to write the words and nothing else about the buyer (no address, no surname, no ticket). */
export interface BridgeJob {
  id: string
  artist: string
  buyer_name: string
  lang: MesajLang
  date_label: string
  /** The artist's approved text with its placeholders filled: what will be spoken if the session sends nothing, and the tone to keep. */
  approved_text: string
  deadline: string
}

/** The clips that wait for their words and whose deadline has not passed, the oldest first. Reads only. */
export function bridgeQueue(store: Store, now: Date): BridgeJob[] {
  const out: BridgeJob[] = []
  for (const job of jobs(store).reverse()) {
    if (job.status !== 'awaiting_script' || job.purpose !== 'buyer' || !job.script_deadline || deadlinePassed(job, now)) continue
    const date_label = dateLabelOf(store, job)
    if (date_label === null || !job.first_name) continue
    out.push({ id: job.id, artist: messageArtist(job.artist)?.name ?? job.artist, buyer_name: job.first_name, lang: job.lang, date_label, approved_text: job.script, deadline: job.script_deadline })
  }
  return out
}

export type Accepted =
  /** The script was taken: the job is queued with it and a call to the video service must follow. */
  | { ok: true; job: ClipJob }
  | { ok: false; kind: 'not_found' }
  /** The job no longer waits (a script was already taken, or the approved text was used): the status it has now. */
  | { ok: false; kind: 'not_awaiting'; status: JobStatus }
  /** The script breaks a limit, the deadline passed, or a switch forbids generating: the job still waits (and will fall back to the approved text). */
  | { ok: false; kind: 'invalid' | 'late' | 'refused'; code: string }

/**
 * The session's script for one waiting clip. In order: the job exists and still waits; its deadline has not passed; the script keeps every limit; the
 * owner's switches, the connection to the video service, the artist's consent and the organiser's approval allow a generation (the day's cap was
 * already counted when the job was made). Only then is the script kept on the job, with who wrote it, and the job queued. A refusal leaves the job as
 * it was. The record of it holds the job's id, never the words.
 */
export function acceptScript(store: Store, id: string, raw: unknown, ctx: GenContext, now: Date): Accepted {
  const job = jobOf(store, id)
  if (!job || job.purpose !== 'buyer') return { ok: false, kind: 'not_found' }
  if (job.status !== 'awaiting_script') return { ok: false, kind: 'not_awaiting', status: job.status }
  if (deadlinePassed(job, now)) return { ok: false, kind: 'late', code: 'DEADLINE_PASSED' }
  const script = validateSessionScript(raw, { first_name: job.first_name ?? '', date_label: dateLabelOf(store, job) ?? '' })
  if (!script.ok) return { ok: false, kind: 'invalid', code: script.errors[0].code }
  const off = blockedBy(store, job, ctx)
  if (off) return { ok: false, kind: 'refused', code: off }
  const next = writeJob(store, { ...job, status: 'queued', script: script.value, script_by: 'session', queued_at: now.toISOString(), voice_id: ctx.service.connected ? ctx.service.voice_id : job.voice_id })
  append(store, { type: 'mesaj.script_received', actor: 'session', subject: `mesaj:${job.artist}`, data: { job: job.id }, synthetic: false }, now)
  return { ok: true, job: next }
}

/** What forbids a generation for this job right now, as a refusal code; null when nothing does. Reads only. */
function blockedBy(store: Store, job: ClipJob, ctx: GenContext): string | null {
  if (ctx.ai_off) return 'AI_OFF'
  if (ctx.read_only) return 'READ_ONLY'
  if (!ctx.service.connected) return 'NOT_CONNECTED'
  if (!profileOf(store, job.artist)?.consent) return 'NO_CONSENT'
  if (!isApproved(store, job.artist)) return 'NOT_APPROVED'
  return null
}

/**
 * A clip that waited for the session past its deadline gets the approved text, once. Whoever asks first (the ticket's page, its status poll) moves the
 * job to `queued` and is told to call the video service (`fresh`); everybody after sees a job that already moved and does nothing. In read-only mode
 * for a role session nothing is touched (nothing it did would be saved). When a generation is no longer allowed (the „model off” switch, the
 * connection, the consent or the approval gone) the job fails with that reason and the day's count goes back down, since nothing was generated.
 */
export function fallbackScript(store: Store, id: string, ctx: GenContext, now: Date): { job: ClipJob | null; fresh: boolean } {
  const job = jobOf(store, id)
  if (!job || job.status !== 'awaiting_script' || !deadlinePassed(job, now) || ctx.read_only) return { job, fresh: false }
  const off = blockedBy(store, job, ctx)
  if (off) {
    const day = job.created_at.slice(0, 10)
    setUsed(store, day, usedOn(store, day) - 1)
    const failed = writeJob(store, { ...job, status: 'failed', script_by: 'template', failed_at: now.toISOString(), failure: { code: off, message: 'Textul nu a sosit din sesiune, iar generarea nu mai este permisă acum.' } })
    append(store, { type: 'mesaj.script_fallback', actor: 'system', subject: `mesaj:${job.artist}`, data: { job: job.id, refused: off }, synthetic: false }, now)
    return { job: failed, fresh: false }
  }
  const next = writeJob(store, { ...job, status: 'queued', script_by: 'template', queued_at: now.toISOString(), voice_id: ctx.service.connected ? ctx.service.voice_id : job.voice_id })
  append(store, { type: 'mesaj.script_fallback', actor: 'system', subject: `mesaj:${job.artist}`, data: { job: job.id }, synthetic: false }, now)
  return { job: next, fresh: true }
}
