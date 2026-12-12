import type { Store } from '../store'
import { requestClip, sendForApproval } from '../studio/clips'
import type { StudioWho } from '../studio/roles'
import { readyModels } from '../studio/models'
import type { Clip, Result } from '../studio/types'
import { checkConcept, cleanField, diffNote } from './content-check'
import { AI_LABEL, CAPS, conceptSeconds, COUNT_MAX, LANGS, PLATFORMS, STYLE_IDS, TONES, type Brain, type Concept, type JackpotData, type Lang, type Platform, type StyleId, type Tone } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** The brief as a person typed it: checked and cleaned here, before the model sees it and before anything is stored. */
export interface BriefInput {
  model_id: string
  song: unknown
  mood: unknown
  theme: unknown
  platform: unknown
  lang: unknown
  count: unknown
  tones: unknown
}

export interface CleanBrief {
  model_id: string
  artist: string
  song: string
  mood: string
  theme: string
  platform: Platform
  lang: Lang
  count: number
  tones: Tone[]
}

/** An artist the creators may work with: the model is ready and the consent stands. */
export function usableModel(store: Store, modelId: string, now: Date): { id: string; artist: string } | null {
  const model = readyModels(store, now).find((m) => m.id === modelId)
  const consent = model ? store.studioConsents.get(model.consent_id) : undefined
  return model && consent && consent.withdrawn_at === null ? { id: model.id, artist: model.artist_name } : null
}

export function cleanBrief(store: Store, input: BriefInput, now: Date): Result<CleanBrief> {
  const model = usableModel(store, String(input.model_id ?? ''), now)
  if (!model) return fail('MODEL_NOT_READY', 'Artistul nu are modelul gata sau a retras acordul.')
  const opts = { mode: 'strict' as const, artist: model.artist }
  const song = cleanField(input.song, CAPS.song, opts)
  if (!song.ok) return fail(song.errors[0].code, `Piesa: ${song.errors[0].message}`)
  const mood = cleanField(input.mood, CAPS.mood, opts)
  if (!mood.ok) return fail(mood.errors[0].code, `Mood / gen: ${mood.errors[0].message}`)
  const theme = cleanField(input.theme, CAPS.theme, { ...opts, allowEmpty: true })
  if (!theme.ok) return fail(theme.errors[0].code, `Tema: ${theme.errors[0].message} (cel mult ${CAPS.theme} de caractere, fără versuri)`)
  if (!(PLATFORMS as readonly unknown[]).includes(input.platform)) return fail('BAD_PLATFORM', 'Platforma e TikTok sau Instagram Reels.')
  if (!(LANGS as readonly unknown[]).includes(input.lang)) return fail('BAD_LANG', 'Limba e română sau engleză.')
  const count = Number(input.count)
  if (!Number.isInteger(count) || count < 3 || count > COUNT_MAX) return fail('BAD_COUNT', 'Numărul de variante e între 3 și 6.')
  const tones = Array.isArray(input.tones) ? [...new Set(input.tones.filter((t): t is Tone => (TONES as readonly unknown[]).includes(t)))] : []
  if (tones.length === 0) return fail('NO_TONE', 'Alege cel puțin un ton.')
  return { ok: true, value: { model_id: model.id, artist: model.artist, song: song.value, mood: mood.value, theme: theme.value, platform: input.platform as Platform, lang: input.lang as Lang, count, tones } }
}

export interface SendInput {
  model_id: string
  brief: Omit<BriefInput, 'model_id' | 'count'> & { count?: unknown }
  brain: unknown
  variants: { concept: unknown; original?: unknown; style_id: unknown }[]
}

/**
 * The creator sends the variants it selected: each becomes a Studio clip of kind „jackpot” (the concept as JSON and the style id, never rendered bytes)
 * and goes to the head of Social Media through the same assignment, message and decision mechanics as any other clip. Every text is checked again here.
 */
export function sendJackpotBatch(store: Store, who: StudioWho, input: SendInput, now: Date): Result<Clip[]> {
  if (!who.creator || !who.post_id) return fail('NOT_ENTITLED', 'Clipurile le trimite echipa de conținut.')
  if (!Array.isArray(input.variants) || input.variants.length < 1 || input.variants.length > COUNT_MAX) return fail('NO_VARIANTS', `Alege între 1 și ${COUNT_MAX} variante.`)
  const brief = cleanBrief(store, { ...input.brief, model_id: input.model_id, count: input.brief.count ?? 3 }, now)
  if (!brief.ok) return brief
  const brain: Brain = input.brain === 'claude' ? 'claude' : 'local'
  const prepared: { concept: Concept; original: Concept | null; style: StyleId }[] = []
  for (const [i, v] of input.variants.entries()) {
    const concept = checkConcept(v.concept, { artist: brief.value.artist, mode: 'strict' })
    if (!concept.ok) return fail(concept.errors[0].code, `Varianta ${i + 1}: ${concept.errors[0].message}`)
    if (!(STYLE_IDS as readonly unknown[]).includes(v.style_id)) return fail('BAD_STYLE', `Varianta ${i + 1}: stilul vizual nu există.`)
    const original = v.original ? checkConcept(v.original, { artist: brief.value.artist, mode: 'cap' }) : null
    prepared.push({ concept: concept.value, original: original?.ok ? original.value : null, style: v.style_id as StyleId })
  }
  const clips: Clip[] = []
  for (const p of prepared) {
    const made = requestClip(store, who, { model_id: brief.value.model_id, track: brief.value.song, format: brief.value.platform, style: 'ugc', text: p.concept.hook }, now)
    if (!made.ok) return made
    const jackpot: JackpotData = {
      brief: { song: brief.value.song, mood: brief.value.mood, theme: brief.value.theme, platform: brief.value.platform, lang: brief.value.lang, tones: brief.value.tones },
      brain,
      concept: p.concept,
      original: p.original,
      style_id: p.style,
      edit_note: diffNote(p.original, p.concept, who.label),
      ai_label: AI_LABEL,
    }
    const spec = { ...made.value.spec, aspect: '9:16' as const, seconds: conceptSeconds(p.concept), caption: p.concept.caption }
    const draft: Clip = { ...made.value, kind: 'jackpot', jackpot, spec }
    store.studioClips.set(draft.id, draft)
    const sent = sendForApproval(store, who, { clip_id: draft.id }, now)
    if (!sent.ok) return sent
    clips.push(sent.value)
  }
  return { ok: true, value: clips }
}
