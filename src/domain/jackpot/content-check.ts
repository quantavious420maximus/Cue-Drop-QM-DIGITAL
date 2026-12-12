import { BEATS_MAX, BEATS_MIN, CAPS, conceptSchema, conceptSeconds, HOOK_SECONDS, TOTAL_MAX, TOTAL_MIN, type Concept } from './types'
import type { Result } from '../studio/types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** What the people who wrote the brief want kept out of the clips: politics, health claims, weapons and drugs. Matched on the start of a word, without diacritics. */
export const FORBIDDEN_STEMS = ['alegeri', 'votez', 'referendum', 'partid', 'guvern', 'prezident', 'politic', 'election', 'vaccin', 'covid', 'cancer', 'diagnos', 'tratament', 'medicament', 'medicat', 'depresie', 'sinucid', 'suicid', 'drog', 'cocain', 'heroin', 'arme', 'weapon']

/** Control characters, zero-width and bidi marks out; line breaks and tabs become one space. */
const CONTROL = /[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁠-⁩﻿]/g
const URL_LIKE = /https?:|www\.|:\/\/|\b[\w-]+\.(?:com|ro|net|org|io|ly|me|tv|co|app|link|gl|be|to|eu)\b/i
const MENTION = /@[\p{L}\p{N}_.]/u

/** Lower case, no diacritics, one space between words: the form the checks read. */
const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ')

/** The forbidden stem a text contains, or null. */
export function forbiddenIn(text: string): string | null {
  const t = ` ${fold(text)}`
  return FORBIDDEN_STEMS.find((s) => t.includes(` ${s}`)) ?? null
}

/** The text cut at a word, at most `max` characters. */
export function capText(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const at = cut.lastIndexOf(' ')
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[,;:\-\s]+$/, '')
}

/**
 * One text field: control characters stripped, one line, trimmed; then the caps (`cap` cuts at a word for what a model wrote, `strict` refuses
 * what a person typed), a URL, an @mention or a forbidden word refuse it. The artist's name must be spelled exactly as in the app.
 */
export function cleanField(raw: unknown, max: number, opts: { mode?: 'cap' | 'strict'; artist?: string; allowEmpty?: boolean } = {}): Result<string> {
  if (typeof raw !== 'string') return fail('NOT_TEXT', 'Câmpul nu e text.')
  let text = raw.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim()
  if (text === '') return opts.allowEmpty ? { ok: true, value: '' } : fail('EMPTY', 'Un câmp e gol.')
  if (text.length > max) {
    if (opts.mode === 'strict') return fail('TOO_LONG', `Un text are peste ${max} de caractere.`)
    text = capText(text, max)
  }
  if (URL_LIKE.test(text)) return fail('HAS_URL', 'Textul conține un link, care nu e permis.')
  if (MENTION.test(text)) return fail('HAS_MENTION', 'Textul conține o mențiune (@), care nu e permisă.')
  const bad = forbiddenIn(text)
  if (bad) return fail('FORBIDDEN', `Textul conține un cuvânt pe lista interzisă („${bad.trim()}”).`)
  if (opts.artist) {
    const re = new RegExp(opts.artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
    for (const m of text.matchAll(re)) if (m[0] !== opts.artist) return fail('ARTIST_SPELLING', `Numele artistului trebuie scris exact: ${opts.artist}.`)
  }
  return { ok: true, value: text }
}

/** A hashtag without the #: letters, digits and underscore only. */
export function cleanTag(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const tag = raw.replace(CONTROL, '').replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '')
  return tag.length >= 2 && tag.length <= CAPS.tag && !forbiddenIn(tag) ? tag : null
}

/** When the durations are a little off, they are scaled to fit 9 to 20 seconds (the hook's two seconds count); otherwise the concept stays as it is. */
export function fitDurations<T extends { beats: { seconds: number }[] }>(c: T): T {
  const sum = c.beats.reduce((s, b) => s + b.seconds, 0)
  const lo = TOTAL_MIN - HOOK_SECONDS
  const hi = TOTAL_MAX - HOOK_SECONDS
  if (sum >= lo && sum <= hi) return c
  const target = sum < lo ? lo : hi
  const k = target / (sum || 1)
  return { ...c, beats: c.beats.map((b) => ({ ...b, seconds: Math.min(8, Math.max(1, Math.round(b.seconds * k * 2) / 2)) })) }
}

/**
 * A concept, from a model or from a person's edits, checked field by field before anything is stored: caps, control characters, no URL, no
 * @mention, no forbidden word, the artist's name spelled exactly, 3 to 6 beats, 9 to 20 seconds. `mode: 'cap'` is for model output.
 */
export function checkConcept(raw: unknown, opts: { artist: string; mode?: 'cap' | 'strict' }): Result<Concept> {
  if (typeof raw !== 'object' || raw === null) return fail('NOT_OBJECT', 'Varianta nu are forma cerută.')
  const o = raw as Record<string, unknown>
  const cf = (v: unknown, max: number) => cleanField(v, max, { mode: opts.mode, artist: opts.artist })
  const hook = cf(o.hook, CAPS.hook)
  if (!hook.ok) return hook
  const caption = cf(o.caption, CAPS.caption)
  if (!caption.ok) return caption
  const note = cf(o.format_note, CAPS.note)
  if (!note.ok) return note
  const why = cf(o.rationale, CAPS.rationale)
  if (!why.ok) return why
  if (!Array.isArray(o.beats) || o.beats.length < BEATS_MIN || o.beats.length > BEATS_MAX) return fail('BEATS', `O variantă are între ${BEATS_MIN} și ${BEATS_MAX} secvențe.`)
  const beats: { text: string; seconds: number }[] = []
  for (const b of o.beats as Record<string, unknown>[]) {
    const t = cf(b?.text, CAPS.beat)
    if (!t.ok) return t
    const seconds = typeof b?.seconds === 'number' && Number.isFinite(b.seconds) ? Math.round(b.seconds * 2) / 2 : NaN
    if (!(seconds >= 1 && seconds <= 8)) return fail('SECONDS', 'Durata unei secvențe e între 1 și 8 secunde.')
    beats.push({ text: t.value, seconds })
  }
  const tagsIn = Array.isArray(o.hashtags) ? o.hashtags : []
  const tags = [...new Set(tagsIn.map(cleanTag).filter((t): t is string => t !== null))].slice(0, 8)
  if (tags.length < 3) return fail('HASHTAGS', 'Trebuie între 3 și 8 hashtaguri valide.')
  const tone = o.tone
  const candidate = { tone, hook: hook.value, beats, caption: caption.value, hashtags: tags, format_note: note.value, rationale: why.value }
  const parsed = conceptSchema.safeParse(opts.mode === 'cap' ? fitDurations(candidate as Concept) : candidate)
  if (!parsed.success) return fail('SHAPE', 'Varianta nu are forma cerută.')
  const total = conceptSeconds(parsed.data)
  if (total < TOTAL_MIN || total > TOTAL_MAX) return fail('LENGTH', `Clipul trebuie să țină între ${TOTAL_MIN} și ${TOTAL_MAX} secunde (acum ${total}).`)
  return { ok: true, value: parsed.data }
}

/** A short line on what changed between what the brain wrote and what is sent. */
export function diffNote(original: Concept | null, edited: Concept, by: string): string {
  if (!original) return `Trimis de ${by}, fără comparație cu originalul.`
  const changed: string[] = []
  if (original.hook !== edited.hook) changed.push('hook')
  edited.beats.forEach((b, i) => {
    const o = original.beats[i]
    if (!o || o.text !== b.text) changed.push(`secvența ${i + 1}`)
    else if (o.seconds !== b.seconds) changed.push(`durata secvenței ${i + 1}`)
  })
  if (original.beats.length !== edited.beats.length) changed.push('numărul de secvențe')
  if (original.caption !== edited.caption) changed.push('descrierea')
  if (original.hashtags.join(' ') !== edited.hashtags.join(' ')) changed.push('hashtagurile')
  return changed.length === 0 ? `Neschimbat de ${by}.` : `Editat de ${by}: ${changed.join(', ')}.`
}
