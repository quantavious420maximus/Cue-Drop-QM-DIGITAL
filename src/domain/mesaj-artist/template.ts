import type { Result } from '../types'
import type { MesajLang } from './types'

export const PLACEHOLDERS = ['nume', 'eveniment', 'data'] as const
export type Placeholder = (typeof PLACEHOLDERS)[number]

/** About eight seconds of speech fit in this many characters; a longer text costs more and is refused. */
export const TEXT_MAX = 280
export const TEXT_MIN = 20

export const DEFAULT_TEXTS: Record<MesajLang, string> = {
  ro: 'Salut, {nume}! Sunt Andru. Mulțumesc că ți-ai luat bilet. Te aștept pe {data}. Ne vedem acolo!',
  en: 'Hi {nume}! This is Andru. Thank you for getting your ticket. I will be waiting for you on {data}. See you there!',
}

/** The name the preview and the sample use: an invented first name, said to be one on the screen. */
export const SAMPLE_NAME = 'Maria'

const SLOT = /\{([^{}]*)\}/g

const fail = (code: string, message: string): Result<never> => ({ ok: false, errors: [{ code, message }] })

/** The text as it is kept: trimmed, spaces folded. */
export const cleanText = (raw: unknown): string => (typeof raw === 'string' ? raw : '').replace(/\s+/g, ' ').trim()

/**
 * A text is valid when it is short enough to be spoken in a few seconds, says the buyer's name, and has no placeholder other than the three known
 * ones (a typo like `{name}` would be read out loud as written).
 */
export function validateText(raw: unknown): Result<string> {
  const text = cleanText(raw)
  if (text.length < TEXT_MIN) return fail('TEXT_TOO_SHORT', `Textul are cel puțin ${TEXT_MIN} de caractere.`)
  if (text.length > TEXT_MAX) return fail('TEXT_TOO_LONG', `Textul are cel mult ${TEXT_MAX} de caractere.`)
  const used = [...text.matchAll(SLOT)].map((m) => m[1])
  const unknown = used.find((u) => !(PLACEHOLDERS as readonly string[]).includes(u))
  if (unknown !== undefined) return fail('TEXT_BAD_PLACEHOLDER', `Loc de completat necunoscut: {${unknown}}. Sunt permise doar {nume}, {eveniment} și {data}.`)
  if (text.replace(SLOT, '').includes('{') || text.replace(SLOT, '').includes('}')) return fail('TEXT_BAD_PLACEHOLDER', 'O acoladă nu se închide. Sunt permise doar {nume}, {eveniment} și {data}.')
  if (!used.includes('nume')) return fail('TEXT_NO_NAME', 'Textul trebuie să spună numele cumpărătorului: pune {nume}.')
  return { ok: true, value: text }
}

/**
 * The spoken words: the approved text with its three placeholders filled and nothing else touched. A value never brings a placeholder of its own
 * (braces are dropped from it), so what a buyer is called cannot change the text.
 */
export function fillText(text: string, values: Record<Placeholder, string>): string {
  const safe = (v: string): string => v.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
  return text.replace(SLOT, (whole, key: string) => ((PLACEHOLDERS as readonly string[]).includes(key) ? safe(values[key as Placeholder]) : whole))
}

/** The first name out of a display name: its first word, letters, apostrophes and hyphens only, at most 40 characters. Empty when nothing is left. */
export function firstNameOf(displayName: string): string {
  const first = displayName.trim().split(/\s+/)[0] ?? ''
  return first.replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, 40)
}
