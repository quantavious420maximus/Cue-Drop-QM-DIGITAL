/**
 * The templates of a montage are data: how many beats a shot lasts, how the camera moves, what the picture does on a cut, when the text comes.
 * The planner reads this table and the renderer reads the plan; no template has code of its own.
 */
export const TEMPLATE_IDS = ['reactie', 'inainte-dupa', 'versul-zilei'] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]

export const MOTIONS = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right'] as const
export type Motion = (typeof MOTIONS)[number]

export const GRADES = ['none', 'warm', 'cool', 'mono'] as const
export type Grade = (typeof GRADES)[number]

export interface MontageTemplate {
  id: TemplateId
  /** Beats per shot, in turn; the pattern repeats. Every shot starts on a beat. */
  cutBeats: readonly number[]
  motions: readonly Motion[]
  /** A white pulse on every cut that falls on the first beat of a bar. */
  flash: boolean
  /** The look before and after `gradeSplit` (a share of the clip, 0 to 1); with `null` the first look stays. */
  grades: readonly [Grade, Grade]
  gradeSplit: number | null
  text: {
    /** Where the lines sit and how big they are. */
    layout: 'bubble' | 'center' | 'quote'
    /** Beats one line stays on screen; lines start on a beat, one after the other. */
    beatsPerLine: number
    /** Whether the first line is a title that owns the first bar. */
    hook: boolean
    /** Whether `labels` (before and after) are drawn as corner chips. */
    chips: boolean
  }
}

export const TEMPLATES: Record<TemplateId, MontageTemplate> = {
  // quick shots, a punch-in on each, a speech-bubble line: the face-in-the-crowd reaction format, without a face
  reactie: { id: 'reactie', cutBeats: [1, 1, 2, 1, 1, 2], motions: ['zoom-in', 'pan-left', 'zoom-in', 'pan-right'], flash: true, grades: ['none', 'none'], gradeSplit: null, text: { layout: 'bubble', beatsPerLine: 4, hook: true, chips: false } },
  // slower shots; the first half in black and white, the second in colour, with a chip for each
  'inainte-dupa': { id: 'inainte-dupa', cutBeats: [4, 2, 2, 4], motions: ['zoom-out', 'pan-right', 'zoom-in', 'pan-left'], flash: false, grades: ['mono', 'warm'], gradeSplit: 0.5, text: { layout: 'center', beatsPerLine: 4, hook: false, chips: true } },
  // one shot a bar, a slow move, big centred lines that arrive word by word
  'versul-zilei': { id: 'versul-zilei', cutBeats: [4, 4, 4, 8], motions: ['zoom-in', 'zoom-out'], flash: false, grades: ['cool', 'cool'], gradeSplit: null, text: { layout: 'quote', beatsPerLine: 4, hook: true, chips: false } },
}

export const isTemplateId = (v: unknown): v is TemplateId => (TEMPLATE_IDS as readonly unknown[]).includes(v)
