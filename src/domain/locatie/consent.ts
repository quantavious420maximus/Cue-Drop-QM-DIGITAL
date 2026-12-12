import { append } from '../journal'
import type { Store } from '../store'
import { hash } from '../control/curves'
import type { Result } from '../types'

/** What a participant may agree to, each on its own: the location itself, and offers made from it. Neither is part of the terms of the ticket. */
export const CONSENT_KINDS = ['locatie', 'oferte'] as const
export type ConsentKind = (typeof CONSENT_KINDS)[number]
export const isConsentKind = (v: unknown): v is ConsentKind => typeof v === 'string' && (CONSENT_KINDS as readonly string[]).includes(v)

/** One agreement: when it was given and when it was taken back. `on` is the only thing the rest of the app reads. */
export interface Consent {
  on: boolean
  /** ISO of the last time it was given, null if never. */
  given_at: string | null
  /** ISO of the last time it was withdrawn, null if never. */
  withdrawn_at: string | null
}

/**
 * What the store keeps about one participant's location, keyed by the buyer's address. It holds the two agreements, the code friends use
 * and the codes this person added. It never holds a position: positions are computed from the simulation at the moment they are shown.
 */
export interface LocationRecord {
  email: string
  /** Six characters the participant gives to friends. */
  code: string
  locatie: Consent
  oferte: Consent
  /** The codes this participant added; a friend sees them only if the friend added this participant's code too and has the location on. */
  friends: string[]
  /** Demo switch: pretend to have walked out through the fence. */
  demo_outside: boolean
  updated_at: string
}

const NONE: Consent = Object.freeze({ on: false, given_at: null, withdrawn_at: null }) as Consent

export const keyOf = (email: string): string => email.trim().toLowerCase()

/** The text a participant reads before choosing. A demo text: it says so, and it has not been checked by a lawyer. */
export const DEMO_NOTE = 'text de demo, neverificat juridic'

export const CONSENT_TEXT: Record<ConsentKind, { title: string; body: string[]; yes: string; no: string }> = {
  locatie: {
    title: 'Locația mea în festival',
    body: [
      'Dacă accepți, aflăm unde ești doar cât ești în perimetrul festivalului: festivalul propriu-zis, campingul, cele două parcări, stația de autocare și zona de lăsare a pasagerilor. Nu colectăm nimic după gard.',
      'La ce folosește: harta mea, cât de aglomerate sunt barurile, toaletele și punctele de top-up, și prietenii care au acceptat și ei.',
      'Organizatorii văd zone și numere de oameni, nu persoane. O zonă cu mai puțin de 20 de oameni nu li se arată.',
      'Dacă alegi Nu, brățara, încărcarea ei și biletele merg la fel. Poți schimba alegerea oricând, aici.',
    ],
    yes: 'Da, pornesc locația',
    no: 'Nu, mulțumesc',
  },
  oferte: {
    title: 'Oferte pe baza locației',
    body: [
      'Acesta este un acord separat de cel pentru locație. Dacă accepți, îți putem arăta oferte și sugestii de lângă tine, de exemplu un bar fără coadă.',
      'Merge doar cât ai și locația pornită. Dacă alegi Nu, nu pierzi nimic din restul funcțiilor. Poți retrage acordul oricând.',
    ],
    yes: 'Da, vreau oferte',
    no: 'Nu, mulțumesc',
  },
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** A code nobody else has: six characters from the address and a counter until one is free. */
function freshCode(store: Store, email: string): string {
  const taken = new Set([...store.locatie.values()].map((r) => r.code))
  for (let salt = 0; ; salt++) {
    let h = hash(email, 7919 + salt)
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += ALPHABET[h % ALPHABET.length]
      h = Math.imul(h ^ (h >>> 11), 2654435761) >>> 0
    }
    if (!taken.has(code) && !DEMO_FRIEND_CODES.includes(code)) return code
  }
}

/** The codes of the three simulated friends, so a real code can never be the same as one of them. */
export const DEMO_FRIEND_CODES: readonly string[] = ['DEMOAN', 'DEMOTU', 'DEMOIR']

export const recordOf = (store: Store, email: string): LocationRecord | null => store.locatie.get(keyOf(email)) ?? null

/** The record of a participant, made (and its code with it) the first time they open the page. Writes only when it makes one. */
export function ensureRecord(store: Store, email: string, now: Date): LocationRecord {
  const key = keyOf(email)
  const found = store.locatie.get(key)
  if (found) return found
  const record: LocationRecord = { email: key, code: freshCode(store, key), locatie: NONE, oferte: NONE, friends: [], demo_outside: false, updated_at: now.toISOString() }
  store.locatie.set(key, record)
  return record
}

/** The agreement a participant has now, `false` for everything when there is no record. */
export const hasConsent = (store: Store, email: string, kind: ConsentKind): boolean => {
  const r = recordOf(store, email)
  return !!r && r[kind].on
}

/** Whether offers may be made from the location: both agreements, each separately given. */
export const mayOffer = (store: Store, email: string): boolean => hasConsent(store, email, 'locatie') && hasConsent(store, email, 'oferte')

/**
 * Gives or withdraws one agreement. Both choices are equal and either may be taken back at once. Writes the record and one line in the
 * journal under the participant's code (never the address, never a position). Withdrawing the location also withdraws the offers that depend on it.
 */
export function setConsent(store: Store, email: string, kind: string, on: boolean, now: Date): Result<LocationRecord> {
  if (!isConsentKind(kind)) return { ok: false, errors: [{ code: 'ACORD_NECUNOSCUT', message: 'Acordul acesta nu există.' }] }
  const record = ensureRecord(store, email, now)
  const at = now.toISOString()
  let next: LocationRecord = record
  const change = (k: ConsentKind, value: boolean): void => {
    const cur = next[k]
    if (cur.on === value) return
    next = { ...next, [k]: value ? { on: true, given_at: at, withdrawn_at: cur.withdrawn_at } : { on: false, given_at: cur.given_at, withdrawn_at: at }, updated_at: at }
    append(store, { type: value ? 'locatie.acord_dat' : 'locatie.acord_retras', actor: `participant:${record.code}`, subject: `locatie:${record.code}`, data: { kind: k }, synthetic: true }, now)
  }
  change(kind, on)
  if (kind === 'locatie' && !on) change('oferte', false)
  if (next !== record) store.locatie.set(record.email, next)
  return { ok: true, value: next }
}

/** Turns the demo switch „am ieșit pe poartă” on or off. Not a consent: it only changes where the simulation puts this participant. */
export function setDemoOutside(store: Store, email: string, outside: boolean, now: Date): LocationRecord {
  const record = ensureRecord(store, email, now)
  if (record.demo_outside === outside) return record
  const next = { ...record, demo_outside: outside, updated_at: now.toISOString() }
  store.locatie.set(record.email, next)
  return next
}
