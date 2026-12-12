import { peekDemoBuyer } from '../acces/demo-client'
import type { Store } from '../store'
import { showDateIn } from '../suport/templates'
import { MESSAGE_ARTISTS, messageArtist } from './artists'
import { eventOfDemoTicket } from './event'
import { clipOfTicket, dayOf, destinationsOf, isForBuyers, jobOf, jobs, pickOf, picks, profileOf, scriptByOf, scriptSourceOf, stateOf, usedOn, voiceOf } from './state'
import { isPremade, premadeOf } from './rules'
import { firstNameOf, SAMPLE_NAME, type Placeholder } from './template'
import type { ClipJob, Decision, Destination, JobFailure, JobStatus, MesajLang, ProfileState, ScriptSource } from './types'

/** A clip job as a page may know it: no id of the video service, no reference to the portrait. */
export interface JobView {
  id: string
  purpose: ClipJob['purpose']
  status: JobStatus
  lang: MesajLang
  script: string
  first_name: string | null
  barcode: string | null
  prepared: boolean
  created_at: string
  ready_at: string | null
  failure: JobFailure | null
  /** Who wrote `script`; null while the job still waits for the session (`script` is then the approved text, which is used if the session sends nothing). */
  script_by: ScriptSource | null
  /** True for the clip made ahead from the pitch remote for the demo client's first name. */
  premade: boolean
}

export const jobView = (j: ClipJob): JobView => ({ id: j.id, purpose: j.purpose, status: j.status, lang: j.lang, script: j.script, first_name: j.first_name, barcode: j.barcode, prepared: j.prepared, created_at: j.created_at, ready_at: j.ready_at, failure: j.failure, script_by: scriptByOf(j), premade: isPremade(j) })

/** The values the preview fills the placeholders with, in each language: the sample name and the event and date of the demo ticket, read from the store. */
export type PreviewValues = Record<MesajLang, Record<Placeholder, string>> | null

export function previewValues(store: Store): PreviewValues {
  const event = eventOfDemoTicket(store)
  if (!event) return null
  return { ro: { nume: SAMPLE_NAME, eveniment: event.name, data: showDateIn('ro', event.day) }, en: { nume: SAMPLE_NAME, eveniment: event.name, data: showDateIn('en', event.day) } }
}

/** What a page knows about the voice sample: never the recording itself. */
export interface VoiceView {
  recorded_at: string
  seconds: number
}

const voiceView = (store: Store, slug: string): VoiceView | null => {
  const v = voiceOf(store, slug)
  return v ? { recorded_at: v.recorded_at, seconds: v.seconds } : null
}

/** Everything the artist's card shows. Null for a name that may not take part. */
export interface ArtistCardView {
  slug: string
  name: string
  state: ProfileState
  consent: { at: string; version: string } | null
  portrait: { uploaded_at: string } | null
  /** The voice sample recorded on the page: when and how long. The recording itself is asked for from its route. */
  voice: VoiceView | null
  texts: Record<MesajLang, string>
  sample: JobView | null
  decision: Decision | null
  preview: PreviewValues
  usage: { used: number; cap: number }
}

export function artistCardView(store: Store, slug: string, cap: number, now: Date): ArtistCardView | null {
  const artist = messageArtist(slug)
  const profile = artist?.status === 'demo' ? profileOf(store, slug) : null
  if (!profile) return null
  const sample = jobOf(store, profile.sample_id)
  return {
    slug,
    name: profile.name,
    state: stateOf(store, profile),
    consent: profile.consent ? { at: profile.consent.at, version: profile.consent.version } : null,
    portrait: profile.portrait ? { uploaded_at: profile.portrait.uploaded_at } : null,
    voice: profile.consent ? voiceView(store, slug) : null,
    texts: profile.texts,
    sample: sample ? jobView(sample) : null,
    decision: profile.decision,
    preview: previewValues(store),
    usage: { used: usedOn(store, dayOf(now)), cap },
  }
}

export interface OrganiserArtistRow {
  slug: string
  name: string
  /** False for a name that waits for its artist's consent: nothing can be done about it here. */
  selectable: boolean
  state: ProfileState | 'awaiting_consent'
  consent: { by: string; at: string; version: string; text: string } | null
  texts: Record<MesajLang, string> | null
  sample: JobView | null
  decision: Decision | null
  /** What the artist sent: when the portrait arrived, and the voice sample recorded on the page. Null for what did not arrive. */
  portrait_at: string | null
  voice: VoiceView | null
  /** Where the approved sample goes; empty while it is not approved. */
  destinations: Destination[]
}

export interface OrganiserView {
  artists: OrganiserArtistRow[]
  /** The buyers' clips, the newest first. */
  clips: (JobView & { artist_name: string })[]
  /** Tickets whose buyer chose an artist and that have no clip yet. */
  waiting: { barcode: string; first_name: string; artist_name: string; at: string }[]
  usage: { used: number; cap: number; day: string }
  /** The next demo buyer, known ahead because the name follows from a counter; and the clip already prepared for them, if any. */
  next_buyer: { first_name: string; prepared: JobView | null }
  /** Who writes the words of the buyers' clips, as the organiser chose. */
  script_source: ScriptSource
}

export function organiserView(store: Store, cap: number, now: Date): OrganiserView {
  const artists = MESSAGE_ARTISTS.map((a): OrganiserArtistRow => {
    const profile = a.status === 'demo' ? profileOf(store, a.slug) : null
    if (!profile) return { slug: a.slug, name: a.name, selectable: false, state: 'awaiting_consent', consent: null, texts: null, sample: null, decision: null, portrait_at: null, voice: null, destinations: [] }
    const sample = jobOf(store, profile.sample_id)
    return { slug: a.slug, name: a.name, selectable: true, state: stateOf(store, profile), consent: profile.consent, texts: profile.texts, sample: sample ? jobView(sample) : null, decision: profile.decision, portrait_at: profile.portrait?.uploaded_at ?? null, voice: profile.consent ? voiceView(store, a.slug) : null, destinations: destinationsOf(store, profile) }
  })
  const all = jobs(store)
  const nameOf = (slug: string): string => messageArtist(slug)?.name ?? slug
  const buyer = peekDemoBuyer(store)
  const prepared = all.find((j) => j.purpose === 'buyer' && j.prepared && j.barcode === null && j.buyer_email === buyer.email && j.status !== 'failed') ?? null
  return {
    artists,
    clips: all.filter((j) => j.purpose === 'buyer').map((j) => ({ ...jobView(j), artist_name: nameOf(j.artist) })),
    waiting: picks(store).filter((p) => !clipOfTicket(store, p.barcode)).map((p) => ({ barcode: p.barcode, first_name: p.first_name, artist_name: nameOf(p.artist), at: p.at })),
    usage: { used: usedOn(store, dayOf(now)), cap, day: dayOf(now) },
    next_buyer: { first_name: firstNameOf(buyer.name), prepared: prepared ? jobView(prepared) : null },
    script_source: scriptSourceOf(store),
  }
}

/**
 * What the ticket page says about the message. `none`: the buyer chose no artist (a ticket bought before the feature, or in the shop). `awaiting`: the
 * artist is not approved yet, so nothing was generated; `can_start` turns true once the approval is there. `withdrawn`: the artist took the consent
 * back. `clip`: the job, with its real status.
 */
export type TicketMessage =
  | { kind: 'none' }
  | { kind: 'awaiting'; artist_name: string; can_start: boolean }
  | { kind: 'withdrawn'; artist_name: string }
  | { kind: 'clip'; artist_name: string; job: JobView }

export function ticketMessage(store: Store, barcode: string): TicketMessage {
  const pick = pickOf(store, barcode)
  if (!pick) return { kind: 'none' }
  const artist_name = messageArtist(pick.artist)?.name ?? pick.artist
  const job = clipOfTicket(store, barcode)
  const consent = profileOf(store, pick.artist)?.consent ?? null
  if (job) return consent ? { kind: 'clip', artist_name, job: jobView(job) } : { kind: 'withdrawn', artist_name }
  return { kind: 'awaiting', artist_name, can_start: isForBuyers(store, pick.artist) }
}

/**
 * What the pitch remote shows about the artist's message at steps 12, 13 and 17, for the owner's phone: where the demo artist stands, what arrived, where
 * the approved sample goes, and the newest ticket whose buyer chose an artist (first name only, never an address).
 */
export interface PitchMessageFacts {
  artist: { slug: string; name: string; state: ProfileState; portrait: boolean; voice: boolean; sample_ready: boolean; destinations: Destination[]; /** The sample's job and its stored status, so the phone can ask for its real status. Null when there is none. */ sample: { id: string; status: JobStatus } | null }
  purchase: { barcode: string; first_name: string; artist_name: string; at: string; clip: JobStatus | null; /** True when the ticket got the clip made ahead on the remote. */ premade: boolean } | null
  /** The first name of the demo client the remote keeps, and the clip made ahead for it (its real status; the reason when it failed; whether a ticket got it). */
  demo: { name: string; clip: { id: string; status: JobStatus; failure: JobFailure | null; attached: boolean } | null }
}

export function pitchMessageFacts(store: Store, slug: string, since: string, demoName = ''): PitchMessageFacts | null {
  const profile = messageArtist(slug)?.status === 'demo' ? profileOf(store, slug) : null
  if (!profile) return null
  const sample = jobOf(store, profile.sample_id)
  // the newest purchase of this run of the pitch; before the pitch started, the newest there is
  const all = picks(store)
  const pick = (since !== '' ? all.find((p) => p.at >= since) : all[0]) ?? null
  const clip = pick ? clipOfTicket(store, pick.barcode) : null
  const premade = premadeOf(store, slug, demoName)
  return {
    artist: { slug, name: profile.name, state: stateOf(store, profile), portrait: profile.portrait !== null, voice: profile.consent !== null && voiceOf(store, slug) !== null, sample_ready: sample?.status === 'ready', destinations: destinationsOf(store, profile), sample: sample ? { id: sample.id, status: sample.status } : null },
    purchase: pick ? { barcode: pick.barcode, first_name: pick.first_name, artist_name: messageArtist(pick.artist)?.name ?? pick.artist, at: pick.at, clip: clip?.status ?? null, premade: clip ? isPremade(clip) : false } : null,
    demo: { name: demoName, clip: premade ? { id: premade.id, status: premade.status, failure: premade.failure, attached: premade.barcode !== null } : null },
  }
}
