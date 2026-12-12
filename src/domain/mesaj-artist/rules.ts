import { peekDemoBuyer } from '../acces/demo-client'
import { append } from '../journal'
import { ticketing } from '../platform'
import { getFan } from '../spine/fans'
import type { Store } from '../store'
import { showDateIn } from '../suport/templates'
import type { Result } from '../types'
import { isSelectableArtist } from './artists'
import { CONSENT_TEXT, CONSENT_VERSION } from './consent'
import { eventOfDemoTicket, eventOfTicket, type EventInfo } from './event'
import { clipOfTicket, dayOf, destinationsOf, dropVoice, isApproved, isForBuyers, jobOf, jobs, pickOf, profileOf, scriptSourceOf, setUsed, stateOf, usedOn, writeCartPick, writeJob, writePick, writeProfile, writeVoice } from './state'
import { cleanText, fillText, firstNameOf, SAMPLE_NAME, validateText } from './template'
import { DESTINATIONS, isDestination, SCRIPT_WAIT_MS, VOICE_MAX_BYTES, VOICE_MAX_SECONDS, VOICE_MIMES, type CartPickRecord, type ClipJob, type Destination, type GenContext, type JobFailure, type MesajLang, type PickRecord, type ProfileRecord, type VoiceSampleRecord } from './types'

const fail = (code: string, message: string): Result<never> => ({ ok: false, errors: [{ code, message }] })

const isLang = (v: unknown): v is MesajLang => v === 'ro' || v === 'en'

/** A queued job whose start never came back (the server stopped in between) is given up after this long, so a ticket is not left waiting for ever. */
export const START_LOST_MS = 2 * 60_000

/** The profile of an artist who may take part, or the refusal. */
function selectable(store: Store, slug: string): Result<ProfileRecord> {
  const profile = isSelectableArtist(slug) ? profileOf(store, slug) : null
  return profile ? { ok: true, value: profile } : fail('ARTIST_NOT_AVAILABLE', 'Artistul acesta nu poate fi ales: așteaptă acordul lui.')
}

/**
 * The artist agrees, to the exact text that was on the screen (its version and its language). Who pressed and when are kept with the text itself.
 * Agreeing again while a consent stands changes nothing.
 */
export function giveConsent(store: Store, slug: string, input: { version: string; lang: unknown }, by: string, now: Date): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  if (input.version !== CONSENT_VERSION || !isLang(input.lang)) return fail('CONSENT_STALE', 'Textul acordului s-a schimbat. Citește-l din nou și bifează iar.')
  if (found.value.consent) return found
  const profile = writeProfile(store, { ...found.value, consent: { by, at: now.toISOString(), version: CONSENT_VERSION, text: CONSENT_TEXT[input.lang] } }, now)
  append(store, { type: 'mesaj.consent_given', actor: by, subject: `mesaj:${slug}`, data: { version: CONSENT_VERSION }, synthetic: false }, now)
  return { ok: true, value: profile }
}

/**
 * The artist takes the consent back. The reference to the portrait, the sample and the organiser's decision go with it, and from this moment no clip
 * of this artist is made or shown (the jobs stay in the list as a record of what was generated, but nothing plays them).
 */
export function withdrawConsent(store: Store, slug: string, by: string, now: Date): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  if (!found.value.consent) return fail('NO_CONSENT', 'Nu există un acord de retras.')
  const profile = writeProfile(store, { ...found.value, consent: null, portrait: null, voice_id: null, sample_id: null, decision: null }, now)
  // the recording made on the page goes with the consent: it is a person's voice
  dropVoice(store, slug)
  append(store, { type: 'mesaj.consent_withdrawn', actor: by, subject: `mesaj:${slug}`, data: {}, synthetic: false }, now)
  return { ok: true, value: profile }
}

/**
 * The artist's text in both languages. A text that changed is a text nobody approved: the sample made from the old one and the organiser's
 * decision are dropped, so the approval is always of the words that will be spoken.
 */
export function saveTexts(store: Store, slug: string, input: { ro: unknown; en: unknown }, by: string, now: Date): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const ro = validateText(input.ro)
  if (!ro.ok) return ro
  const en = validateText(input.en)
  if (!en.ok) return en
  const same = ro.value === found.value.texts.ro && en.value === found.value.texts.en
  if (same) return found
  const profile = writeProfile(store, { ...found.value, texts: { ro: ro.value, en: en.value }, sample_id: null, decision: null }, now)
  append(store, { type: 'mesaj.text_changed', actor: by, subject: `mesaj:${slug}`, data: {}, synthetic: false }, now)
  return { ok: true, value: profile }
}

/** Whether a portrait may be sent to the video service for this artist: only with a recorded consent. Reads only. */
export function mayUploadPortrait(store: Store, slug: string): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  if (!found.value.consent) return fail('NO_CONSENT', 'Fără acordul bifat nu se trimite niciun portret.')
  return found
}

/** Keeps the id the video service gave the portrait. A new portrait needs a new sample and a new approval. */
export function setPortrait(store: Store, slug: string, assetId: string, by: string, now: Date): Result<ProfileRecord> {
  const may = mayUploadPortrait(store, slug)
  if (!may.ok) return may
  if (assetId.trim() === '') return fail('NO_PORTRAIT', 'Serviciul video nu a dat un identificator pentru portret.')
  const profile = writeProfile(store, { ...may.value, portrait: { asset_id: assetId.trim(), uploaded_at: now.toISOString(), by }, sample_id: null, decision: null }, now)
  append(store, { type: 'mesaj.material_sent', actor: by, subject: `mesaj:${slug}`, data: { what: 'portrait' }, synthetic: false }, now)
  return { ok: true, value: profile }
}

/**
 * The few seconds of voice the artist recorded on the page are kept as the artist's own sample, for the organiser to hear. Only with a recorded consent,
 * only a short recording of a kind the browser's recorder makes. It changes nothing about the clips: they are spoken with the voice prepared ahead, so the
 * sample made from the text and the organiser's decision stay as they are. A new recording replaces the one before.
 */
export function saveVoiceSample(store: Store, slug: string, input: { mime: unknown; data: unknown; bytes: unknown; seconds: unknown }, by: string, now: Date): Result<VoiceSampleRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  if (!found.value.consent) return fail('NO_CONSENT', 'Fără acordul bifat nu se păstrează nicio înregistrare.')
  const mime = typeof input.mime === 'string' ? input.mime.split(';')[0].trim().toLowerCase() : ''
  if (!(VOICE_MIMES as readonly string[]).includes(mime)) return fail('VOICE_BAD_TYPE', 'Înregistrarea nu e într-un format audio cunoscut.')
  const bytes = typeof input.bytes === 'number' ? input.bytes : 0
  if (typeof input.data !== 'string' || input.data === '' || bytes <= 0) return fail('VOICE_EMPTY', 'Înregistrarea e goală. Înregistrează din nou.')
  if (bytes > VOICE_MAX_BYTES) return fail('VOICE_TOO_BIG', 'Înregistrarea e prea mare. Ajung câteva secunde.')
  const seconds = typeof input.seconds === 'number' && Number.isFinite(input.seconds) ? Math.min(VOICE_MAX_SECONDS, Math.max(1, Math.round(input.seconds))) : 1
  const voice = writeVoice(store, { kind: 'voice', slug, mime, data: input.data, bytes, seconds, recorded_at: now.toISOString(), by })
  append(store, { type: 'mesaj.material_sent', actor: by, subject: `mesaj:${slug}`, data: { what: 'voice', seconds }, synthetic: false }, now)
  return { ok: true, value: voice }
}

/**
 * The checks every generation passes before a single credit is spent, in the order a person can fix them: the owner's switches, the connection to
 * the video service, the day's cap. Reads only.
 */
export function gateOf(store: Store, ctx: GenContext, now: Date): Result<{ voice_id: string }> {
  if (ctx.ai_off) return fail('AI_OFF', 'Comutatorul „model oprit” e pus: nu se generează nimic până când proprietarul îl scoate.')
  if (ctx.read_only) return fail('READ_ONLY', 'Orbit Nibiru este în modul doar-citire: nu se generează nimic până când proprietarul îl scoate.')
  if (!ctx.service.connected) return fail('NOT_CONNECTED', `HeyGen nu este legat. Lipsește: ${ctx.service.missing.join(', ')}.`)
  if (usedOn(store, dayOf(now)) >= ctx.cap) return fail('CAP_REACHED', `Limita zilnică de generări (${ctx.cap}) a fost atinsă. Mâine se poate din nou.`)
  return { ok: true, value: { voice_id: ctx.service.voice_id } }
}

const count = (store: Store, now: Date, by: number): void => setUsed(store, dayOf(now), usedOn(store, dayOf(now)) + by)

function newJob(input: Pick<ClipJob, 'purpose' | 'artist' | 'lang' | 'script' | 'voice_id' | 'asset_id' | 'requested_by' | 'barcode' | 'buyer_email' | 'first_name' | 'prepared'>, now: Date): ClipJob {
  return { kind: 'clip', id: crypto.randomUUID(), status: 'queued', video_id: null, created_at: now.toISOString(), started_at: null, ready_at: null, failed_at: null, failure: null, script_deadline: null, script_by: 'template', queued_at: null, ...input }
}

/** Since when a job stands queued: the moment it was made, or the moment its script arrived. */
export const queuedSince = (job: ClipJob): number => Date.parse(job.queued_at ?? job.created_at)

const scriptFor = (text: string, lang: MesajLang, name: string, event: EventInfo): string => fillText(text, { nume: name, eveniment: event.name, data: showDateIn(lang, event.day) })

/** The words a sample would speak, for the preview on the artist's page. Null when the demo ticket (and so the event and the date) is not in the store. */
export function sampleScript(store: Store, text: string, lang: MesajLang): string | null {
  const event = eventOfDemoTicket(store)
  return event ? scriptFor(text, lang, SAMPLE_NAME, event) : null
}

/**
 * The first half of the sample: every rule is checked, the day's count goes up by one and a queued job is written. The call to the video service
 * comes after, outside the store; `jobStarted` or `jobRefused` then records what it said. Nothing is asked of the service without a recorded consent.
 */
export function beginSample(store: Store, slug: string, lang: unknown, ctx: GenContext, by: string, now: Date): Result<ClipJob> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const profile = found.value
  if (!isLang(lang)) return fail('BAD_LANG', 'Limba trebuie să fie ro sau en.')
  if (!profile.consent) return fail('NO_CONSENT', 'Fără acordul bifat nu se generează nimic.')
  if (!profile.portrait) return fail('NO_PORTRAIT', 'Încarcă mai întâi portretul.')
  const running = jobOf(store, profile.sample_id)
  if (running && (running.status === 'queued' || running.status === 'processing')) return fail('SAMPLE_RUNNING', 'Proba se generează deja. Așteaptă să se termine.')
  const gate = gateOf(store, ctx, now)
  if (!gate.ok) return gate
  const script = sampleScript(store, profile.texts[lang], lang)
  if (script === null) return fail('NO_EVENT', 'Biletul de o zi nu există, deci nu se știu evenimentul și data. Cere să se pornească de la zero.')
  const job = writeJob(store, newJob({ purpose: 'sample', artist: slug, lang, script, voice_id: gate.value.voice_id, asset_id: profile.portrait.asset_id, requested_by: by, barcode: null, buyer_email: null, first_name: SAMPLE_NAME, prepared: false }, now))
  count(store, now, 1)
  writeProfile(store, { ...profile, sample_id: job.id, voice_id: gate.value.voice_id, decision: null }, now)
  append(store, { type: 'mesaj.generation_asked', actor: by, subject: `mesaj:${slug}`, data: { job: job.id, purpose: 'sample' }, synthetic: false }, now)
  return { ok: true, value: job }
}

/** The video service took the job: its id is kept and the job is in work. */
export function jobStarted(store: Store, id: string, videoId: string, now: Date): ClipJob | null {
  const job = jobOf(store, id)
  if (!job || job.status !== 'queued') return job
  return writeJob(store, { ...job, status: 'processing', video_id: videoId, started_at: now.toISOString() })
}

/**
 * The video service refused the job before it started (or could not be reached): the job fails with what it said and the day's count goes back
 * down, since nothing was generated.
 */
export function jobRefused(store: Store, id: string, failure: JobFailure, now: Date): ClipJob | null {
  const job = jobOf(store, id)
  if (!job || job.status !== 'queued') return job
  const day = job.created_at.slice(0, 10)
  setUsed(store, day, usedOn(store, day) - 1)
  return writeJob(store, { ...job, status: 'failed', failed_at: now.toISOString(), failure })
}

/** What the video service says about a video, reduced to what the app tells apart. Anything that is neither done nor failed is still in work. */
export type RemoteState = { status: 'processing' } | { status: 'ready' } | { status: 'failed'; failure: JobFailure }

/** Brings a job in work up to date with what the video service said. A job that is ready or failed never moves again. */
export function jobProgress(store: Store, id: string, remote: RemoteState, now: Date): ClipJob | null {
  const job = jobOf(store, id)
  if (!job || job.status !== 'processing') return job
  if (remote.status === 'ready') {
    // said once, when the video service itself said the video is done: the organiser's screens learn it by themselves
    append(store, { type: job.purpose === 'sample' ? 'mesaj.sample_ready' : 'mesaj.clip_ready', actor: 'system', subject: `mesaj:${job.artist}`, data: { job: job.id, ...(job.barcode ? { barcode: job.barcode } : {}), ...(job.prepared ? { prepared: true } : {}) }, synthetic: false }, now)
    return writeJob(store, { ...job, status: 'ready', ready_at: now.toISOString() })
  }
  if (remote.status === 'failed') return writeJob(store, { ...job, status: 'failed', failed_at: now.toISOString(), failure: remote.failure })
  return job
}

/** Gives up a queued job whose start was lost. The count stays: nobody can tell whether the service took it. */
export function expireLostStart(store: Store, id: string, now: Date): ClipJob | null {
  const job = jobOf(store, id)
  if (!job || job.status !== 'queued' || now.getTime() - queuedSince(job) < START_LOST_MS) return job
  return writeJob(store, { ...job, status: 'failed', failed_at: now.toISOString(), failure: { code: 'START_LOST', message: 'Cererea de generare nu a ajuns la capăt.' } })
}

/**
 * The organiser's decision. It can only be taken on what the organiser can see and hear: a recorded consent and a sample that is ready. A rejection
 * needs its reason. The text is never touched here: approving approves the words as the artist wrote them.
 */
export function decide(store: Store, slug: string, input: { approve: boolean; reason?: unknown }, by: string, now: Date): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const profile = found.value
  if (!profile.consent) return fail('NO_CONSENT', 'Artistul nu și-a dat acordul: nu e nimic de aprobat.')
  const sample = jobOf(store, profile.sample_id)
  if (!sample || sample.status !== 'ready') return fail('NO_SAMPLE', 'Nu există o probă gata pentru textul și portretul de acum.')
  const reason = typeof input.reason === 'string' ? input.reason.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
  if (!input.approve && reason === '') return fail('REASON_REQUIRED', 'Scrie motivul respingerii, ca artistul să știe ce să schimbe.')
  // „Aprobă” alone means what it always meant: the thank-you messages for buyers (a decision with no list reads as that). The other places are chosen after, with `setDestinations`
  const decision = { status: input.approve ? ('approved' as const) : ('rejected' as const), by, at: now.toISOString(), reason: input.approve ? null : reason }
  const next = writeProfile(store, { ...profile, decision }, now)
  append(store, { type: input.approve ? 'mesaj.approved' : 'mesaj.rejected', actor: by, subject: `mesaj:${slug}`, data: input.approve ? {} : { reason }, synthetic: false }, now)
  return { ok: true, value: next }
}

/** The destinations in words, for the record. */
const DESTINATION_LABEL: Record<Destination, string> = { thanks: 'mesajele de mulțumire pentru cumpărători', content: 'echipa de conținut', promo: 'promovare' }

/**
 * Where the approved sample goes: any of the three places, chosen by the organiser after the approval. Only an approved message has destinations. The
 * choice is kept with the decision and written in the journal; nothing is published anywhere by it. Without the thank-you messages no buyer's clip is
 * generated from then on (the ones already made stay as they are).
 */
export function setDestinations(store: Store, slug: string, input: unknown, by: string, now: Date): Result<ProfileRecord> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const profile = found.value
  if (stateOf(store, profile) !== 'approved' || !profile.decision) return fail('NOT_APPROVED', 'Aprobă mai întâi mesajul artistului.')
  if (!Array.isArray(input) || !input.every(isDestination)) return fail('BAD_DESTINATION', 'Destinația nu există.')
  const next = DESTINATIONS.filter((d) => input.includes(d))
  const before = destinationsOf(store, profile)
  if (next.length === before.length && next.every((d, i) => d === before[i])) return found
  const saved = writeProfile(store, { ...profile, decision: { ...profile.decision, destinations: next } }, now)
  append(store, { type: 'mesaj.destinations', actor: by, subject: `mesaj:${slug}`, data: { to: next, label: next.length === 0 ? 'Proba aprobată nu merge nicăieri.' : `Proba aprobată merge la: ${next.map((d) => DESTINATION_LABEL[d]).join(', ')}. Nu se publică nicăieri.` }, synthetic: false }, now)
  return { ok: true, value: saved }
}

/** One destination switched on or off (what a press on the phone does). */
export function toggleDestination(store: Store, slug: string, which: unknown, by: string, now: Date): Result<ProfileRecord> {
  const profile = isSelectableArtist(slug) ? profileOf(store, slug) : null
  if (!profile || !isDestination(which)) return fail('BAD_DESTINATION', 'Destinația nu există.')
  const now_ = destinationsOf(store, profile)
  return setDestinations(store, slug, now_.includes(which) ? now_.filter((d) => d !== which) : [...now_, which], by, now)
}

/**
 * The artist a buyer chose, kept with the ticket. The choice is required and must be an artist who can be chosen; whether a clip is made is another
 * question (`beginBuyerClip`), so a choice of an artist not yet approved is still remembered.
 */
export function recordPick(store: Store, input: { barcode: string; artist: unknown; lang: unknown; /** The first name the buyer typed (the shop asks for it); without it, the first word of the buyer's name in the store. */ first_name?: string }, now: Date): Result<PickRecord> {
  const artist = typeof input.artist === 'string' ? input.artist : ''
  if (artist === '') return fail('ARTIST_REQUIRED', 'Alege artistul tău preferat.')
  if (!isSelectableArtist(artist)) return fail('ARTIST_NOT_AVAILABLE', 'Artistul acesta nu poate fi ales: așteaptă acordul lui.')
  const ticket = ticketing(store).ticket(input.barcode)
  if (!ticket) return fail('NO_TICKET', 'Biletul nu există.')
  const existing = pickOf(store, input.barcode)
  if (existing) return { ok: true, value: existing }
  const firstName = firstNameOf(input.first_name ?? getFan(store, ticket.customer_email)?.display_name ?? '')
  const pick = writePick(store, { kind: 'pick', barcode: ticket.barcode, artist, email: ticket.customer_email, first_name: firstName, lang: isLang(input.lang) ? input.lang : 'ro', at: now.toISOString() })
  // for the record and so the organiser's page reads its list again; who the buyer is stays out of it
  append(store, { type: 'mesaj.picked', actor: 'client', subject: `mesaj:${artist}`, data: { barcode: ticket.barcode }, synthetic: false }, now)
  return { ok: true, value: pick }
}

/** Whether the choice itself is acceptable, before anything is bought. Reads only. */
export function validatePick(artist: unknown): Result<string> {
  if (typeof artist !== 'string' || artist === '') return fail('ARTIST_REQUIRED', 'Alege artistul tău preferat.')
  if (!isSelectableArtist(artist)) return fail('ARTIST_NOT_AVAILABLE', 'Artistul acesta nu poate fi ales: așteaptă acordul lui.')
  return { ok: true, value: artist }
}

export type Begun = { job: ClipJob; /** True when a call to the video service must follow; false when the ticket already has its clip, or when the clip first waits for its words from the session. */ fresh: boolean }

/**
 * The first half of a buyer's clip. One clip for one ticket: a ticket that has one (in work, ready, or prepared ahead for this very buyer) gets that
 * one and nothing new is asked. Otherwise every rule is checked (the consent stands, the organiser approved, the switches, the connection, the cap),
 * the count goes up and a queued job is written with the approved text filled with the buyer's first name, the event and the date of the ticket.
 * When the organiser chose the session as the writer and the bridge has its key, the job is written `awaiting_script` instead, with a deadline, and the
 * video service is not asked yet: the words come from the session (`acceptScript`) or, past the deadline, the approved text is used (`fallbackScript`).
 * The day's count goes up here in both cases, so the cap holds however the words arrive.
 */
export function beginBuyerClip(store: Store, barcode: string, ctx: GenContext, by: string, now: Date): Result<Begun> {
  const pick = pickOf(store, barcode)
  if (!pick) return fail('NO_PICK', 'Biletul acesta nu are un artist ales.')
  for (const row of store.mesajArtist.values()) {
    if (row.kind === 'artist-demo' && row.barcode === barcode) return fail('NOT_FOR_BUYERS', 'Mesajul este deja gestionat în Artiști.')
  }
  const existing = clipOfTicket(store, barcode)
  if (existing && existing.status !== 'failed') return { ok: true, value: { job: existing, fresh: false } }
  const profile = profileOf(store, pick.artist)
  if (!profile?.consent) return fail('NO_CONSENT', 'Artistul nu și-a dat acordul: nu se generează nimic.')
  if (!isApproved(store, pick.artist) || !profile.portrait) return fail('NOT_APPROVED', 'Organizatorul nu a aprobat încă mesajul artistului.')
  if (!isForBuyers(store, pick.artist)) return fail('NOT_FOR_BUYERS', 'Organizatorul nu a ales mesajele de mulțumire pentru cumpărători ca destinație.')
  const prepared = jobs(store).find((j) => j.purpose === 'buyer' && j.prepared && j.barcode === null && j.artist === pick.artist && j.buyer_email === pick.email && j.status !== 'failed')
  if (prepared) return { ok: true, value: { job: writeJob(store, { ...prepared, barcode }), fresh: false } }
  // the clip made ahead from the pitch remote for this very first name: handed to this ticket, once, with no new call and no use of the cap
  const premade = premadeFor(store, pick)
  if (premade) {
    const job = writeJob(store, { ...premade, barcode, buyer_email: pick.email })
    append(store, { type: 'mesaj.premade_attached', actor: by, subject: `mesaj:${pick.artist}`, data: { job: job.id, barcode, status: job.status }, synthetic: false }, now)
    return { ok: true, value: { job, fresh: false } }
  }
  if (existing) return fail('ALREADY_FAILED', 'Generarea mesajului pentru acest bilet nu a reușit.')
  if (pick.first_name === '') return fail('NO_NAME', 'Cumpărătorul nu are un prenume care să poată fi rostit.')
  const event = eventOfTicket(store, barcode)
  if (!event) return fail('NO_EVENT', 'Biletul nu are o zi, deci nu se știu evenimentul și data.')
  const gate = gateOf(store, ctx, now)
  if (!gate.ok) return gate
  const made = newJob({ purpose: 'buyer', artist: pick.artist, lang: pick.lang, script: scriptFor(profile.texts[pick.lang], pick.lang, pick.first_name, event), voice_id: gate.value.voice_id, asset_id: profile.portrait.asset_id, requested_by: by, barcode, buyer_email: pick.email, first_name: pick.first_name, prepared: false }, now)
  const waits = ctx.bridge && scriptSourceOf(store) === 'session'
  const job = writeJob(store, waits ? { ...made, status: 'awaiting_script', script_by: null, script_deadline: new Date(now.getTime() + SCRIPT_WAIT_MS).toISOString() } : made)
  count(store, now, 1)
  append(store, { type: 'mesaj.generation_asked', actor: by, subject: `mesaj:${pick.artist}`, data: { job: job.id, purpose: 'buyer', ...(waits ? { script: 'session' } : {}) }, synthetic: false }, now)
  return { ok: true, value: { job, fresh: !waits } }
}

/**
 * The first half of the clip prepared ahead for the next demo buyer. That buyer's name follows from a counter of the store, so it is known before
 * the purchase; the clip is made for that name and waits for that very buyer (it is tied by the address the buyer will get). If somebody else buys in
 * between, the counter moves on and this clip simply stays unused: it is never shown to a buyer with another name.
 */
export function beginPrepared(store: Store, slug: string, lang: unknown, ctx: GenContext, by: string, now: Date): Result<Begun> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const profile = found.value
  if (!isLang(lang)) return fail('BAD_LANG', 'Limba trebuie să fie ro sau en.')
  if (!profile.consent) return fail('NO_CONSENT', 'Artistul nu și-a dat acordul: nu se generează nimic.')
  if (!isApproved(store, slug) || !profile.portrait) return fail('NOT_APPROVED', 'Aprobă mai întâi mesajul artistului.')
  if (!isForBuyers(store, slug)) return fail('NOT_FOR_BUYERS', 'Bifează întâi „Mesajele de mulțumire pentru cumpărători” ca destinație.')
  const buyer = peekDemoBuyer(store)
  const waiting = jobs(store).find((j) => j.purpose === 'buyer' && j.prepared && j.barcode === null && j.artist === slug && j.buyer_email === buyer.email && j.status !== 'failed')
  if (waiting) return { ok: true, value: { job: waiting, fresh: false } }
  const event = eventOfDemoTicket(store)
  if (!event) return fail('NO_EVENT', 'Biletul de o zi nu există, deci nu se știu evenimentul și data.')
  const firstName = firstNameOf(buyer.name)
  const gate = gateOf(store, ctx, now)
  if (!gate.ok) return gate
  const job = writeJob(store, newJob({ purpose: 'buyer', artist: slug, lang, script: scriptFor(profile.texts[lang], lang, firstName, event), voice_id: gate.value.voice_id, asset_id: profile.portrait.asset_id, requested_by: by, barcode: null, buyer_email: buyer.email, first_name: firstName, prepared: true }, now))
  count(store, now, 1)
  append(store, { type: 'mesaj.generation_asked', actor: by, subject: `mesaj:${slug}`, data: { job: job.id, purpose: 'prepared' }, synthetic: false }, now)
  return { ok: true, value: { job, fresh: true } }
}

/** A first name as a purchase is matched by: its first word, without diacritics, in lower case. „Ștefania”, „stefania” and „ȘTEFANIA ” are one name. */
export const nameKey = (name: unknown): string => firstNameOf(cleanText(name)).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** True for a clip made ahead from the pitch remote for the demo client's first name. */
export const isPremade = (job: ClipJob): boolean => job.purpose === 'buyer' && job.prepared && typeof job.premade_name === 'string' && job.premade_name !== ''

/**
 * The clip made ahead for the demo client of the pitch, whose first name is known before the presentation (the remote keeps it). It is a buyer's clip
 * with no ticket yet: the approved text in the language of the remote, filled with that name and the date of the demo day, spoken by the artist's
 * prepared voice from the portrait that is on the profile now. It may be made before the organiser approves (like the sample), never without the consent;
 * it is handed to a buyer only by `premadeFor`, which wants the approval. One clip waits per name, portrait, text and language: asked again, the one that
 * waits (or is in work) is given back and nothing new is generated. The day's count goes up by one, as for every generation.
 */
export function beginPremade(store: Store, slug: string, input: { name: unknown; lang: unknown }, ctx: GenContext, by: string, now: Date): Result<Begun> {
  const found = selectable(store, slug)
  if (!found.ok) return found
  const profile = found.value
  const lang = input.lang
  if (!isLang(lang)) return fail('BAD_LANG', 'Limba trebuie să fie ro sau en.')
  if (!profile.consent) return fail('NO_CONSENT', 'Fără acordul bifat nu se generează nimic.')
  if (!profile.portrait) return fail('NO_PORTRAIT', 'Încarcă mai întâi portretul.')
  const firstName = firstNameOf(cleanText(input.name))
  const key = nameKey(firstName)
  if (key === '') return fail('NO_NAME', 'Clientul demo nu are un prenume care să poată fi rostit.')
  const text = profile.texts[lang]
  const waiting = jobs(store).find((j) => isPremade(j) && j.barcode === null && j.artist === slug && j.premade_name === key && j.lang === lang && j.asset_id === profile.portrait?.asset_id && j.premade_text === text && j.status !== 'failed')
  if (waiting) return { ok: true, value: { job: waiting, fresh: false } }
  const event = eventOfDemoTicket(store)
  if (!event) return fail('NO_EVENT', 'Biletul de o zi nu există, deci nu se știu evenimentul și data.')
  const gate = gateOf(store, ctx, now)
  if (!gate.ok) return gate
  const job = writeJob(store, { ...newJob({ purpose: 'buyer', artist: slug, lang, script: scriptFor(text, lang, firstName, event), voice_id: gate.value.voice_id, asset_id: profile.portrait.asset_id, requested_by: by, barcode: null, buyer_email: null, first_name: firstName, prepared: true }, now), premade_name: key, premade_text: text })
  count(store, now, 1)
  append(store, { type: 'mesaj.generation_asked', actor: by, subject: `mesaj:${slug}`, data: { job: job.id, purpose: 'premade' }, synthetic: false }, now)
  return { ok: true, value: { job, fresh: true } }
}

/**
 * The rule that decides whether a purchase gets the clip made ahead. All of it must hold: the buyer's first name is the demo client's (diacritics and case
 * do not matter), the artist is the one the clip is of, the artist's consent stands and the organiser approved the message for buyers, the clip has no
 * ticket yet (a clip is handed out once: a second purchase with the same name gets a clip of its own), it was made from the portrait and the text that are
 * on the profile now and in the buyer's language, and it did not fail. A clip that is ready comes first; one still in work is handed out too, since a new
 * generation would only arrive later and spend another credit (the ticket then shows its real status). Null otherwise, and the purchase goes on the usual road.
 */
export function premadeFor(store: Store, pick: Pick<PickRecord, 'artist' | 'first_name' | 'lang'>): ClipJob | null {
  const profile = profileOf(store, pick.artist)
  const key = nameKey(pick.first_name)
  const portrait = profile?.portrait ?? null
  if (!profile?.consent || !portrait || key === '' || !isForBuyers(store, pick.artist)) return null
  const fits = jobs(store).filter((j) => isPremade(j) && j.barcode === null && j.artist === pick.artist && j.premade_name === key && j.lang === pick.lang && j.asset_id === portrait.asset_id && j.premade_text === profile.texts[pick.lang] && (j.status === 'ready' || j.status === 'processing' || j.status === 'queued'))
  return fits.find((j) => j.status === 'ready') ?? fits[0] ?? null
}

/** The newest clip made ahead for one first name of one artist, handed out or not. What the pitch remote shows. */
export const premadeOf = (store: Store, slug: string, name: unknown): ClipJob | null => {
  const key = nameKey(name)
  return key === '' ? null : (jobs(store).find((j) => isPremade(j) && j.artist === slug && j.premade_name === key) ?? null)
}

/** The checkout's two answers (the first name and the favourite artist), checked and kept with the cart. The artist is required, as on the demo purchase. */
export function saveCartPick(store: Store, cartId: string, input: { artist: unknown; first_name: unknown }, now: Date): Result<CartPickRecord> {
  const firstName = firstNameOf(cleanText(input.first_name))
  const artist = validatePick(input.artist)
  if (firstName === '') return fail('NAME_REQUIRED', 'Scrie prenumele.')
  if (!artist.ok) return artist
  return { ok: true, value: writeCartPick(store, { kind: 'cart_pick', cart_id: cartId, artist: artist.value, first_name: firstName, at: now.toISOString() }) }
}

/**
 * Whether a clip may be played now, whoever asks: the job is ready and its artist's consent still stands and is still approved. A playback address
 * is only ever asked of the video service after this says yes.
 */
export function mayPlay(store: Store, job: ClipJob): boolean {
  if (job.status !== 'ready' || !job.video_id) return false
  const profile = profileOf(store, job.artist)
  if (!profile?.consent) return false
  // the sample plays for the artist and the organiser before any approval; a buyer's clip only while the approval stands
  return job.purpose === 'sample' ? profile.sample_id === job.id : stateOf(store, profile) === 'approved'
}
