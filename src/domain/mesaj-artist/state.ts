import type { Store } from '../store'
import { messageArtist } from './artists'
import { DEFAULT_TEXTS } from './template'
import { DEFAULT_DESTINATIONS, DESTINATIONS, type CartPickRecord, type ClipJob, type Destination, type PickRecord, type ProfileRecord, type ProfileState, type ScriptSource, type SettingsRecord, type UsageRecord, type VoiceSampleRecord } from './types'

const profileKey = (slug: string): string => `profile:${slug}`
const clipKey = (id: string): string => `clip:${id}`
const pickKey = (barcode: string): string => `pick:${barcode}`
const usageKey = (day: string): string => `usage:${day}`
const voiceKey = (slug: string): string => `voice:${slug}`
const cartPickKey = (cartId: string): string => `cartpick:${cartId}`
const SETTINGS_KEY = 'settings'

/** The day (UTC) an instant falls on: what the daily cap counts by. */
export const dayOf = (now: Date): string => now.toISOString().slice(0, 10)

/**
 * The profile of an artist. Reading never writes: an artist nobody touched reads as the empty profile (no consent, no portrait, the default text),
 * so a fresh start and a reset need no seed. Null for a name that is not in the list.
 */
export function profileOf(store: Store, slug: string): ProfileRecord | null {
  const artist = messageArtist(slug)
  if (!artist) return null
  const stored = store.mesajArtist.get(profileKey(slug))
  if (stored?.kind === 'profile') return stored
  return { kind: 'profile', slug, name: artist.name, consent: null, portrait: null, voice_id: null, texts: { ...DEFAULT_TEXTS }, sample_id: null, decision: null, updated_at: '' }
}

export function writeProfile(store: Store, profile: ProfileRecord, now: Date): ProfileRecord {
  const next = { ...profile, updated_at: now.toISOString() }
  store.mesajArtist.set(profileKey(profile.slug), next)
  return next
}

export function jobOf(store: Store, id: string | null | undefined): ClipJob | null {
  const r = id ? store.mesajArtist.get(clipKey(id)) : undefined
  return r?.kind === 'clip' ? r : null
}

export const writeJob = (store: Store, job: ClipJob): ClipJob => {
  store.mesajArtist.set(clipKey(job.id), job)
  return job
}

/** Every clip job, the newest first. */
export function jobs(store: Store): ClipJob[] {
  const out: ClipJob[] = []
  for (const r of store.mesajArtist.values()) if (r.kind === 'clip') out.push(r)
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function pickOf(store: Store, barcode: string): PickRecord | null {
  const r = store.mesajArtist.get(pickKey(barcode))
  return r?.kind === 'pick' ? r : null
}

export const writePick = (store: Store, pick: PickRecord): PickRecord => {
  store.mesajArtist.set(pickKey(pick.barcode), pick)
  return pick
}

export function picks(store: Store): PickRecord[] {
  const out: PickRecord[] = []
  for (const r of store.mesajArtist.values()) if (r.kind === 'pick') out.push(r)
  return out.sort((a, b) => b.at.localeCompare(a.at))
}

/** How many generations the day has used. */
export function usedOn(store: Store, day: string): number {
  const r = store.mesajArtist.get(usageKey(day))
  return r?.kind === 'usage' ? r.count : 0
}

export function setUsed(store: Store, day: string, count: number): void {
  const record: UsageRecord = { kind: 'usage', day, count: Math.max(0, count) }
  store.mesajArtist.set(usageKey(day), record)
}

/** The clip of one ticket: the newest job tied to its barcode. */
export const clipOfTicket = (store: Store, barcode: string): ClipJob | null => jobs(store).find((j) => j.purpose === 'buyer' && j.barcode === barcode) ?? null

/** Where an artist stands. The sample counts only while it is the one the profile points to. */
export function stateOf(store: Store, profile: ProfileRecord): ProfileState {
  if (!profile.consent) return 'no_consent'
  if (!profile.portrait) return 'no_portrait'
  const sample = jobOf(store, profile.sample_id)
  if (!sample) return 'no_sample'
  if (sample.status === 'queued' || sample.status === 'processing') return 'sample_running'
  if (sample.status === 'failed') return 'sample_failed'
  if (profile.decision?.status === 'approved') return 'approved'
  if (profile.decision?.status === 'rejected') return 'rejected'
  return 'awaiting_approval'
}

/** True when a buyer's clip of this artist may be made and shown: the consent stands and the organiser approved the text and the sample. */
export const isApproved = (store: Store, slug: string): boolean => {
  const profile = profileOf(store, slug)
  return !!profile && stateOf(store, profile) === 'approved'
}

/** Who writes the words of the buyers' clips. Reading never writes: a store nobody chose in (a fresh start, a reset) reads as the approved text. */
export function scriptSourceOf(store: Store): ScriptSource {
  const r = store.mesajArtist.get(SETTINGS_KEY)
  return r?.kind === 'settings' && r.script_source === 'session' ? 'session' : 'template'
}

export const writeSettings = (store: Store, settings: SettingsRecord): SettingsRecord => {
  store.mesajArtist.set(SETTINGS_KEY, settings)
  return settings
}

/** Who wrote the words of a job: a job kept before the bridge existed is the approved text. Null while it still waits for the session. */
export const scriptByOf = (job: ClipJob): ScriptSource | null => (job.status === 'awaiting_script' ? null : (job.script_by ?? 'template'))

/** The voice sample the artist recorded on the page, or null. */
export function voiceOf(store: Store, slug: string): VoiceSampleRecord | null {
  const r = store.mesajArtist.get(voiceKey(slug))
  return r?.kind === 'voice' ? r : null
}

export const writeVoice = (store: Store, voice: VoiceSampleRecord): VoiceSampleRecord => {
  store.mesajArtist.set(voiceKey(voice.slug), voice)
  return voice
}

export const dropVoice = (store: Store, slug: string): void => void store.mesajArtist.delete(voiceKey(slug))

/** Where the approved sample of an artist goes, in the fixed order of the list. Nothing while it is not approved; the thank-you messages alone when nobody chose. */
export function destinationsOf(store: Store, profile: ProfileRecord): Destination[] {
  if (stateOf(store, profile) !== 'approved') return []
  const chosen = profile.decision?.destinations ?? DEFAULT_DESTINATIONS
  return DESTINATIONS.filter((d) => chosen.includes(d))
}

/** True when a buyer's clip of this artist may be generated: approved, and the thank-you messages are one of the places the organiser sent the sample to. */
export const isForBuyers = (store: Store, slug: string): boolean => {
  const profile = profileOf(store, slug)
  return !!profile && destinationsOf(store, profile).includes('thanks')
}

/** What the buyer answered in the shop's checkout for one cart, or null. */
export function cartPickOf(store: Store, cartId: string): CartPickRecord | null {
  const r = store.mesajArtist.get(cartPickKey(cartId))
  return r?.kind === 'cart_pick' ? r : null
}

export const writeCartPick = (store: Store, pick: CartPickRecord): CartPickRecord => {
  store.mesajArtist.set(cartPickKey(pick.cart_id), pick)
  return pick
}
