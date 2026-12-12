/**
 * „Mesajul artistului”: a short video in which an artist greets the buyer of a ticket by first name. The video is made by an outside service from
 * the artist's own portrait and voice, so nothing here happens without the artist's recorded consent and the organiser's approval of the exact text.
 * The store keeps references only: the id the service gave the portrait, the id of each video. Never the image, never a playback address (those
 * are signed and expire, so one is asked for again each time a clip is shown).
 */

export type MesajLang = 'ro' | 'en'

/** What the artist agreed to: who pressed, when, and the exact text that was on the screen (with its version). */
export interface ConsentRecord {
  by: string
  at: string
  version: string
  text: string
}

/**
 * Where an approved sample goes. `thanks`: the personalised thank-you messages for ticket buyers (what makes a buyer's clip be generated at all).
 * `content` and `promo`: the organiser's content team and promotion; these two only record the choice and list the approved sample for those teams.
 * Nothing is published anywhere by any of them.
 */
export const DESTINATIONS = ['thanks', 'content', 'promo'] as const
export type Destination = (typeof DESTINATIONS)[number]
export const isDestination = (v: unknown): v is Destination => (DESTINATIONS as readonly unknown[]).includes(v)
/** What „Aprobă” alone means, as it always did: the thank-you messages for buyers. */
export const DEFAULT_DESTINATIONS: readonly Destination[] = ['thanks']

/** The organiser's decision on the text and the sample of one artist. A rejection always carries its reason. */
export interface Decision {
  status: 'approved' | 'rejected'
  by: string
  at: string
  reason: string | null
  /** Where the approved sample goes. Absent (a decision kept before the choice existed, or one nobody changed) reads as the thank-you messages alone. */
  destinations?: Destination[]
}

/**
 * The few seconds of voice the artist recorded on the page, kept as the artist's own sample for the organiser to hear. It is NOT what the clips are
 * spoken with: those use the voice prepared ahead with the artist's consent (`voice_id`). Kept only while the consent stands.
 */
export interface VoiceSampleRecord {
  kind: 'voice'
  slug: string
  /** `audio/webm`, `audio/mp4` or `audio/ogg`: what the browser's recorder made. */
  mime: string
  /** The recording, base64. A few seconds, at most `VOICE_MAX_BYTES`. */
  data: string
  bytes: number
  seconds: number
  recorded_at: string
  by: string
}

/** The longest voice sample taken in, and the largest. The page stops the recorder by itself at the first. */
export const VOICE_MAX_SECONDS = 10
export const VOICE_MAX_BYTES = 400_000
export const VOICE_MIMES = ['audio/webm', 'audio/mp4', 'audio/ogg'] as const

/** The portrait as the video service knows it. The picture itself is not kept here. */
export interface Portrait {
  asset_id: string
  uploaded_at: string
  by: string
}

export interface ProfileRecord {
  kind: 'profile'
  slug: string
  name: string
  consent: ConsentRecord | null
  portrait: Portrait | null
  /** The voice the last sample was made with (an id of the video service), so the organiser approves a voice together with the text. */
  voice_id: string | null
  /** The text in each language, with the placeholders still in it. */
  texts: Record<MesajLang, string>
  /** The clip job of the sample the organiser looks at, or null when there is none for the text and portrait as they are now. */
  sample_id: string | null
  decision: Decision | null
  updated_at: string
}

/**
 * `awaiting_script`: a buyer's clip whose words are being written by the assistant in the owner's work session (the session bridge). Nothing was asked of
 * the video service yet; the job moves to `queued` when the script arrives or when its deadline passes and the approved text is used instead.
 */
export type JobStatus = 'awaiting_script' | 'queued' | 'processing' | 'ready' | 'failed'

/** Who writes the words of a buyer's clip: the approved text with its placeholders filled, or the assistant in the owner's work session, within fixed limits. */
export type ScriptSource = 'template' | 'session'

export interface JobFailure {
  code: string
  message: string
}

/** One generation asked of the video service: the sample of an artist, or the clip of one buyer. */
export interface ClipJob {
  kind: 'clip'
  id: string
  purpose: 'sample' | 'buyer'
  artist: string
  lang: MesajLang
  /** The words that are spoken: the approved text with its placeholders filled, nothing else. */
  script: string
  voice_id: string
  asset_id: string
  status: JobStatus
  /** The id the video service gave, once it took the job. A playback address is asked for from it each time. */
  video_id: string | null
  requested_by: string
  created_at: string
  started_at: string | null
  ready_at: string | null
  failed_at: string | null
  failure: JobFailure | null
  /** Buyer clips: the ticket it belongs to (null for a clip prepared ahead, until that buyer buys). */
  barcode: string | null
  buyer_email: string | null
  first_name: string | null
  /** True when the organiser had it made before the purchase. */
  prepared: boolean
  /** Until when the session may send the words of a job that is `awaiting_script`; after it the approved text is used. Null (or absent, on a job kept before the bridge existed) for every other job. */
  script_deadline?: string | null
  /** Who wrote `script`: the approved text filled in, or the session. Null while the job still waits for the session. Absent on a job kept before the bridge existed, which is the approved text. */
  script_by?: ScriptSource | null
  /** When the job became `queued` after waiting for its script; a lost start is counted from here. Absent on a job that was queued the moment it was made. */
  queued_at?: string | null
  /**
   * A clip made ahead from the pitch remote for the demo client whose first name is known before the presentation: that name folded (no diacritics,
   * lower case), which is what a purchase is matched by. Absent or null for every other job.
   */
  premade_name?: string | null
  /** The text (with its placeholders) the pre-made clip was filled from: a text changed since is a text the clip does not speak, so it is not handed out. */
  premade_text?: string | null
}

/** The artist a buyer chose at the purchase. Kept so the message can follow once the artist is approved. */
export interface PickRecord {
  kind: 'pick'
  barcode: string
  artist: string
  email: string
  first_name: string
  lang: MesajLang
  at: string
}

/** How many generations were asked of the video service on one day (UTC). */
export interface UsageRecord {
  kind: 'usage'
  day: string
  count: number
}

/** The organiser's choice of who writes the words of the buyers' clips. Absent from the store until somebody chooses: it then reads as `template`. */
export interface SettingsRecord {
  kind: 'settings'
  script_source: ScriptSource
  by: string
  at: string
}

/**
 * The buyer's two answers in the shop's checkout (the first name and the favourite artist), kept with the cart until it is paid: then they become the
 * pick of the order's ticket. Never the address: the cart has that already.
 */
export interface CartPickRecord {
  kind: 'cart_pick'
  cart_id: string
  artist: string
  first_name: string
  at: string
}

export interface ArtistDemo {
  kind: 'artist-demo'
  firstName?: string
  barcode?: string
  automatic?: boolean
  day?: string | null
  lang?: 'ro' | 'en'
  id: string
  created: number
  phase: 'upload' | 'avatar' | 'consent' | 'voice' | 'video' | 'save' | 'ready' | 'failed'
  lease: number
  avatar?: string
  audio?: string
  video?: string
  duration?: number
  error?: string
  retries?: number
}

export type MesajRecord = ArtistDemo | ProfileRecord | ClipJob | PickRecord | UsageRecord | SettingsRecord | VoiceSampleRecord | CartPickRecord

/** Where one artist stands, worked out from the record (never stored). */
export type ProfileState = 'no_consent' | 'no_portrait' | 'no_sample' | 'sample_running' | 'sample_failed' | 'awaiting_approval' | 'approved' | 'rejected'

/** What the door (an action, a route) knows about the moment and hands to the rules. */
export interface GenContext {
  /** The video service: connected with a voice, or what is missing. */
  service: { connected: true; voice_id: string } | { connected: false; missing: string[] }
  /** The most generations one day may use. */
  cap: number
  /** The owner's switch „model off” is on. */
  ai_off: boolean
  /** The stage is read-only and the caller is not the owner: nothing it does would be saved. */
  read_only: boolean
  /** The session bridge has its key (`SCENA_BRIDGE_KEY`): without it nobody could send a script, so the approved text is used whatever the switch says. */
  bridge: boolean
}

export const DEFAULT_DAILY_CAP = 30

/** How long the session has to send the words of one buyer's clip. After it the approved text is used, so a ticket never waits on a session that is closed or a Mac that sleeps. */
export const SCRIPT_WAIT_MS = 40_000
