import type { Lang } from '../../lib/i18n/lang'
import { speechEnglish } from './speech-en'

/**
 * What goes to the voice. The answer is read whole: nothing is cut to a length, a refusal or a question is read like any answer, and a long
 * answer is split into sentences that are played one after the other. Before it is read, numbers, hours, codes and abbreviations are
 * written the way the voice says them naturally.
 */

/** The longest piece sent to the voice service in one call (its own limit is 400 characters per request in this app). */
export const SPEECH_PIECE_MAX = 340

const LETTER_NAMES_RO: Record<string, string> = { A: 'a', B: 'be', C: 'ce', D: 'de', E: 'e', F: 'ef', G: 'ge', H: 'ha', I: 'i', J: 'jei', K: 'ca', L: 'el', M: 'em', N: 'en', O: 'o', P: 'pe', Q: 'ku', R: 'er', S: 'es', T: 'te', U: 'u', V: 've', W: 'dublu ve', X: 'icși', Y: 'igrec', Z: 'zet' }

/** Words in capitals that are ordinary words, not codes (they are read as they are). */
const WORDS = new Set(['QM', 'VIP', 'LED', 'DEMO', 'WC', 'ISU', 'PDF', 'CSV', 'TVA'])

/** Spoken form of a text: hours as „20 și 40”, percent as a word, thousands without dots, codes spelled letter by letter and digit by digit. */
export function speechText(text: string, lang: Lang): string {
  return lang === 'en' ? speechEnglish(text) : speechRomanian(text)
}

/** The Romanian one: the same job in Romanian words (hours as „20 și 40”, percent as „la sută”, codes spelled with the Romanian names of the letters). */
export function speechRomanian(text: string): string {
  const lang = 'ro' as Lang
  let out = text.replace(/[„”“"]/g, '').replace(/\s+/g, ' ').trim()
  // an hour: 20:40 → „20 și 40” (the hour on the hour is just the hour)
  out = out.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_m, h: string, m: string) => (m === '00' ? `${Number(h)}` : `${Number(h)} ${lang === 'en' ? '' : 'și '}${m}`.replace(/\s+/g, ' ').trim()))
  // 1.200.000 → 1200000 (the voice reads the whole number, not the dots)
  out = out.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, (m) => m.replace(/\./g, ''))
  out = out.replace(/(\d)\s?%/g, lang === 'en' ? '$1 percent' : '$1 la sută')
  // a code with letters and digits (ACR-0042, DEMO-0007, C-07): letters named, digits one by one
  out = out.replace(/\b([A-Z]{1,6})-(\d{1,6})\b/g, (_m, l: string, d: string) => `${spell(l, lang)} ${d.split('').join(' ')}`)
  // an abbreviation in capitals (ACR, CUI): spelled
  out = out.replace(/\b([A-Z]{2,5})\b/g, (m) => (WORDS.has(m) ? m : spell(m, lang)))
  return out
}

function spell(letters: string, lang: Lang): string {
  return letters.split('').map((c) => (lang === 'ro' ? (LETTER_NAMES_RO[c] ?? c) : c)).join(' ')
}

/** The text cut into pieces of at most `max` characters, at the end of a sentence when it can be, else at a comma or a space. Nothing is dropped. */
export function splitForSpeech(text: string, max = SPEECH_PIECE_MAX): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean === '') return []
  const sentences = clean.match(/[\s\S]+?[.!?]+(?=\s|$)\s*|[\s\S]+$/g) ?? [clean]
  const pieces: string[] = []
  const push = (s: string): void => {
    let rest = s.trim()
    while (rest.length > max) {
      const cut = rest.slice(0, max)
      const at = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf(': '))
      const space = cut.lastIndexOf(' ')
      const idx = at > max / 3 ? at + 1 : space > 0 ? space : max
      pieces.push(rest.slice(0, idx).trim())
      rest = rest.slice(idx).trim()
    }
    if (rest) pieces.push(rest)
  }
  let current = ''
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= max) current = `${current} ${s}`.trim()
    else {
      if (current) pieces.push(current)
      current = ''
      if (s.trim().length > max) push(s)
      else current = s.trim()
    }
  }
  if (current) pieces.push(current)
  return pieces
}
