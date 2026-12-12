import { z } from 'zod'
import type { TemplateId } from './montage-templates'

/** Jackpot UGC: song brief to ready-to-post vertical clips. Pure types and schemas; nothing here touches the network or the store. */

export const PLATFORMS = ['tiktok', 'instagram'] as const
export type Platform = (typeof PLATFORMS)[number]
export const PLATFORM_LABEL: Record<Platform, string> = { tiktok: 'TikTok', instagram: 'Instagram Reels' }

export const LANGS = ['ro', 'en'] as const
export type Lang = (typeof LANGS)[number]
export const LANG_LABEL: Record<Lang, string> = { ro: 'Română', en: 'English' }

export const TONES = ['pov', 'reactie', 'trend', 'povestea', 'behind', 'fan'] as const
export type Tone = (typeof TONES)[number]
export const TONE_LABEL: Record<Tone, string> = { pov: 'POV', reactie: 'Reacție', trend: 'Trend / challenge', povestea: 'Povestea piesei', behind: 'Behind the scenes', fan: 'Fan edit' }

/** The five looks of the canvas renderer; a variant stores only the id, never rendered bytes. */
export const STYLE_IDS = ['pulse', 'strips', 'grid', 'orbit', 'paper'] as const
export type StyleId = (typeof STYLE_IDS)[number]
export const STYLE_LABEL: Record<StyleId, string> = { pulse: 'Pulsații', strips: 'Benzi', grid: 'Rețea', orbit: 'Orbite', paper: 'Hârtie' }

export const CAPS = { hook: 60, beat: 80, caption: 150, tag: 30, note: 40, rationale: 160, song: 80, mood: 60, theme: 200 } as const
/** The hook owns the first two seconds; the beats follow. The whole clip is 9 to 20 seconds. */
export const HOOK_SECONDS = 2
export const TOTAL_MIN = 9
export const TOTAL_MAX = 20
export const BEATS_MIN = 3
export const BEATS_MAX = 6
export const COUNT_MIN = 3
export const COUNT_MAX = 6

export const beatSchema = z.object({ text: z.string().min(1).max(CAPS.beat), seconds: z.number().min(1).max(8) })
export const conceptSchema = z.object({
  tone: z.enum(TONES),
  hook: z.string().min(1).max(CAPS.hook),
  beats: z.array(beatSchema).min(BEATS_MIN).max(BEATS_MAX),
  caption: z.string().min(1).max(CAPS.caption),
  /** Without the leading #. */
  hashtags: z.array(z.string().min(2).max(CAPS.tag)).min(3).max(8),
  format_note: z.string().min(1).max(CAPS.note),
  rationale: z.string().min(1).max(CAPS.rationale),
})
export type Concept = z.infer<typeof conceptSchema>
export type Beat = z.infer<typeof beatSchema>

export const conceptSeconds = (c: Pick<Concept, 'beats'>): number => HOOK_SECONDS + c.beats.reduce((s, b) => s + b.seconds, 0)

/** The brief as it is kept on a clip. The song's lyrics and its audio are never asked for or kept: `theme` is one line about what the song is about. */
export interface Brief {
  model_id: string
  song: string
  mood: string
  theme: string
  platform: Platform
  lang: Lang
  count: number
  tones: Tone[]
}

export type Brain = 'claude' | 'local'
export const BRAIN_LABEL: Record<Brain, string> = { claude: 'Claude', local: 'variantă locală' }
export const AI_LABEL = 'conținut generat cu AI'

/** What a Studio clip of kind „jackpot” keeps: the concept as JSON, the style id, the trail. */
export interface JackpotData {
  brief: Omit<Brief, 'model_id' | 'count'>
  brain: Brain
  concept: Concept
  /** What the brain produced, before the creator's edits; null when it was not sent along. */
  original: Concept | null
  style_id: StyleId
  /** Who edited what, in one short line. */
  edit_note: string
  ai_label: string
}

/** The JSON schema the model is asked to fill (limits are in the prompt and enforced by `conceptSchema`; the structured-output grammar takes no min/max). */
export const MODEL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['variants'],
  properties: {
    variants: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tone', 'hook', 'beats', 'caption', 'hashtags', 'format_note', 'rationale'],
        properties: {
          tone: { type: 'string', enum: [...TONES] },
          hook: { type: 'string' },
          beats: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'seconds'], properties: { text: { type: 'string' }, seconds: { type: 'number' } } } },
          caption: { type: 'string' },
          hashtags: { type: 'array', items: { type: 'string' } },
          format_note: { type: 'string' },
          rationale: { type: 'string' },
        },
      },
    },
  },
} as const

/**
 * The storyboard of a montage: the plan as small facts, so that somebody on another device can read what the clip does without the file. Moments in
 * seconds of the clip, the names of the picture files the creator chose and the lines drawn on screen. No picture, no sample, no hash.
 */
export interface Storyboard {
  /** One shot: from `s` to `e`, showing asset number `a` of `assets`. */
  shots: { s: number; e: number; a: number }[]
  assets: { name: string; kind: 'image' | 'video' }[]
  cues: { s: number; e: number; text: string }[]
}

/**
 * What a clip of kind „montage” keeps: the plan's facts and the facts of the file, never the file. The song, the pictures and the video stay in the
 * browser of the person who made them (and, on that device, in its own storage); the store has only this record.
 */
export interface MontageData {
  version: 1
  template: TemplateId
  seed: number
  /** The stretch of the song that plays, in seconds of the song. */
  segment: { start: number; end: number }
  duration: number
  bpm: number
  /** False when no pulse was found and the cuts fall on an even grid. */
  pulse: boolean
  cuts: number
  assets: number
  /** The lines drawn on the picture. */
  texts: string[]
  lang: Lang
  /** Who proposed the text. */
  brain: Brain
  /** `demo`: the sound made in this project. `upload`: a file the person chose, with the declaration that they may use it. */
  track: { source: 'demo' | 'upload'; name: string; rights_declared: boolean }
  /** True when the song and every picture are the project's own demo material. */
  demo_material: boolean
  /** What the browser reported about the file it made. */
  file: { container: 'mp4' | 'webm'; width: number; height: number; fps: number; bytes: number; seconds: number; via: 'webcodecs' | 'mediarecorder' }
  /** Absent on clips sent before the storyboard existed. */
  storyboard?: Storyboard
  ai_label: string
}
