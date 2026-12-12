import type { ParticipantView } from '../domain/locatie/participant'
import type { OrganizerLocation } from '../domain/locatie/organizer'

/** How often the participant's page and the organiser's heatmap ask again (one small read; nothing is written by it). */
export const LOCATION_POLL_MS = 5000

const ME_QUERY = 'query ScenaLocMe($barcode: String!) { scena_locMe(barcode: $barcode) }'
const OVERVIEW_QUERY = 'query ScenaLocOverview($cells: Boolean) { scena_locOverview(cells: $cells) }'
const CONSENT = 'mutation ScenaLocConsent($barcode: String!, $kind: String!, $on: Boolean!) { scena_locSetConsent(barcode: $barcode, kind: $kind, on: $on) { ok user_errors { code message } } }'
const ADD = 'mutation ScenaLocAdd($barcode: String!, $code: String!) { scena_locAddFriend(barcode: $barcode, code: $code) { ok message user_errors { code message } } }'
const REMOVE = 'mutation ScenaLocRemove($barcode: String!, $code: String!) { scena_locRemoveFriend(barcode: $barcode, code: $code) { ok user_errors { code message } } }'
const OUTSIDE = 'mutation ScenaLocOutside($barcode: String!, $outside: Boolean!) { scena_locSimOutside(barcode: $barcode, outside: $outside) { ok user_errors { code message } } }'

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch('/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), cache: 'no-store' })
    if (!res.ok) return null
    const body = (await res.json()) as { data?: T; errors?: unknown[] }
    return body.errors && body.errors.length > 0 ? null : (body.data ?? null)
  } catch {
    return null
  }
}

export interface LocAnswer {
  ok: boolean
  message: string | null
  errors: string[]
}

type Payload = { ok: boolean; message?: string | null; user_errors: { message: string }[] }
const answer = (p: Payload | undefined): LocAnswer => (p ? { ok: p.ok, message: p.message ?? null, errors: p.user_errors.map((e) => e.message) } : { ok: false, message: null, errors: ['Nu s-a putut trimite. Încearcă din nou.'] })

export const isParticipantView = (v: unknown): v is ParticipantView => {
  const x = v as Partial<ParticipantView> | null
  return !!x && typeof x.at === 'string' && Array.isArray(x.consents) && typeof x.ground === 'object' && x.ground !== null && typeof x.me === 'object' && x.me !== null
}

export const fetchMe = async (barcode: string): Promise<ParticipantView | null> => {
  const v = (await gql<{ scena_locMe: unknown }>(ME_QUERY, { barcode }))?.scena_locMe
  return isParticipantView(v) ? v : null
}

export const isOverview = (v: unknown): v is OrganizerLocation => {
  const x = v as Partial<OrganizerLocation> | null
  return !!x && typeof x.at === 'string' && Array.isArray(x.cells) && typeof x.totals === 'object' && x.totals !== null
}

export const fetchOverview = async (cells: boolean): Promise<OrganizerLocation | null> => {
  const v = (await gql<{ scena_locOverview: unknown }>(OVERVIEW_QUERY, { cells }))?.scena_locOverview
  return isOverview(v) ? v : null
}

export const setConsentTo = async (barcode: string, kind: string, on: boolean): Promise<LocAnswer> => answer((await gql<{ scena_locSetConsent: Payload }>(CONSENT, { barcode, kind, on }))?.scena_locSetConsent)
export const addFriendCode = async (barcode: string, code: string): Promise<LocAnswer> => answer((await gql<{ scena_locAddFriend: Payload }>(ADD, { barcode, code }))?.scena_locAddFriend)
export const removeFriendCode = async (barcode: string, code: string): Promise<LocAnswer> => answer((await gql<{ scena_locRemoveFriend: Payload }>(REMOVE, { barcode, code }))?.scena_locRemoveFriend)
export const simulateOutside = async (barcode: string, outside: boolean): Promise<LocAnswer> => answer((await gql<{ scena_locSimOutside: Payload }>(OUTSIDE, { barcode, outside }))?.scena_locSimOutside)
