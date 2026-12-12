import { hashText } from '../studio/engine'
import type { Result } from '../studio/types'
import { loudestSections } from './audio'
import { rng } from './demo-track'
import { TEMPLATE_IDS, TEMPLATES, type Grade, type Motion, type TemplateId } from './montage-templates'

/**
 * The plan of a montage: which picture is on screen at which beat, which text when, which stretch of the song plays. It is a pure function of
 * (analysis, assets, template, seed) and is what the tests pin; the renderer only draws it. Times in the plan start at 0, the first beat of the
 * chosen section of the song. Nothing here holds a picture, a sample or a file.
 */
export const CLIP_MIN = 15
export const CLIP_MAX = 30
export const CLIP_TARGET = 22
export const FPS = 30
/** A shot never carries a name or a hash of the file: only its kind and, for a video, how long it is. */
export interface AssetRef {
  kind: 'image' | 'video'
  /** Seconds of a video; ignored for an image. */
  seconds: number
}

export interface Labels {
  before: string
  after: string
}

export interface PlanAnalysis {
  duration: number
  bpm: number
  beats: number[]
  energy: Float32Array
  frameRate: number
}

export interface PlanInput {
  analysis: PlanAnalysis
  assets: AssetRef[]
  template: TemplateId
  seed: number
  /** The on-screen lines, already checked: the first may be the title. */
  lines: string[]
  labels: Labels
  /** 0 is the loudest section, 1 the next one that does not overlap it, and so on. */
  sectionRank?: number
  /** Start of the stretch of the song, seconds: replaces `sectionRank`, so that a plan can be made again from the facts a clip kept. */
  sectionStart?: number
  targetSeconds?: number
}

export interface Cut {
  start: number
  end: number
  asset: number
  /** Where in a video asset the shot starts, seconds. 0 for an image. */
  inPoint: number
  motion: Motion
  /** A white pulse at the start of the shot. */
  flash: boolean
  grade: Grade
}

export interface TextCue {
  start: number
  end: number
  text: string
  role: 'hook' | 'line' | 'label'
}

export interface MontagePlan {
  version: 1
  template: TemplateId
  seed: number
  fps: number
  bpm: number
  /** False when no pulse was found in the song and the cuts fall on an even grid instead. */
  pulse: boolean
  /** The stretch of the song that plays, in seconds of the song. */
  audio: { start: number; end: number }
  duration: number
  cuts: Cut[]
  texts: TextCue[]
}

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })
const round3 = (x: number): number => Math.round(x * 1000) / 1000

/** How many beats the clip lasts: a whole number of bars (four beats) that keeps it between 15 and 30 seconds, as near the target as it can. */
export function beatsFor(bpm: number, target: number, available: number): number | null {
  const bl = 60 / bpm
  const hi = Math.min(Math.floor(CLIP_MAX / bl), Math.floor(available / bl))
  const lo = Math.ceil(CLIP_MIN / bl)
  const bars: number[] = []
  for (let b = Math.ceil(lo / 4) * 4; b <= hi; b += 4) bars.push(b)
  if (bars.length === 0) {
    // no whole bar fits: any number of beats that keeps the clip legal
    for (let b = lo; b <= hi; b++) bars.push(b)
  }
  if (bars.length === 0) return null
  return bars.reduce((p, c) => (Math.abs(c * bl - target) < Math.abs(p * bl - target) ? c : p))
}

/** The plan, or why there is none (a song too short, no pictures). */
export function planMontage(input: PlanInput): Result<MontagePlan> {
  const { analysis, assets } = input
  if (assets.length === 0) return fail('NO_ASSETS', 'Alege cel puțin o imagine sau un clip scurt.')
  if (!Number.isInteger(input.seed) || input.seed < 0) return fail('BAD_SEED', 'Sămânța trebuie să fie un număr întreg, zero sau mai mare.')
  const template = TEMPLATES[input.template]
  const pulse = analysis.bpm >= 40 && analysis.beats.length >= 8
  const bpm = pulse ? analysis.bpm : 120
  const bl = 60 / bpm
  const target = Math.min(CLIP_MAX, Math.max(CLIP_MIN, input.targetSeconds ?? CLIP_TARGET))
  const B = beatsFor(bpm, target, analysis.duration)
  if (B === null) return fail('TRACK_TOO_SHORT', `Piesa e prea scurtă: clipul are nevoie de cel puțin ${CLIP_MIN} de secunde.`)
  const grid: number[] = pulse ? analysis.beats : Array.from({ length: Math.floor(analysis.duration / bl) }, (_, i) => round3(i * bl))
  const wantLen = B * bl
  let sections = loudestSections(analysis.energy, analysis.duration, wantLen, 3, grid, analysis.frameRate)
  // a song only a little longer than the clip has no second section clear of the first: take the next one, at least two bars on
  if (sections.length < 2) sections = loudestSections(analysis.energy, analysis.duration, wantLen, 3, grid, analysis.frameRate, 8 * bl)
  const section = input.sectionStart !== undefined ? { start: input.sectionStart } : sections[(input.sectionRank ?? 0) % sections.length]
  // the beat the section starts on, and a grid that reaches B beats past it
  let i0 = 0
  for (let i = 0; i < grid.length; i++) if (Math.abs(grid[i] - section.start) < Math.abs(grid[i0] - section.start)) i0 = i
  const beatTime = (k: number): number => (grid[i0 + k] !== undefined ? grid[i0 + k] : grid[i0] + k * bl)
  while (i0 > 0 && beatTime(B) > analysis.duration + 1e-6) i0--
  if (beatTime(B) > analysis.duration + 1e-6) return fail('TRACK_TOO_SHORT', `Piesa e prea scurtă: clipul are nevoie de cel puțin ${CLIP_MIN} de secunde.`)
  const t0 = beatTime(0)
  const at = (k: number): number => round3(beatTime(k) - t0)
  const rand = rng(hashText(`${input.template}:${input.seed}`) ^ input.seed)

  // the order in which the pictures come: a shuffle, redone when it runs out, never the same one twice in a row
  const order = (): number[] => {
    const a = assets.map((_, i) => i)
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  let queue = order()
  let last = -1
  const nextAsset = (): number => {
    if (queue.length === 0) queue = order()
    if (assets.length > 1 && queue[0] === last) queue.push(queue.shift() as number)
    last = queue.shift() as number
    return last
  }

  const cuts: Cut[] = []
  const pat = template.cutBeats
  let k = Math.floor(rand() * pat.length)
  const moveAt = Math.floor(rand() * template.motions.length)
  let pos = 0
  while (pos < B) {
    let n = pat[k % pat.length]
    if (B - pos - n < 2) n = B - pos // no shot of one beat is left dangling at the end
    n = Math.min(n, B - pos)
    const start = at(pos)
    const end = at(pos + n)
    const asset = nextAsset()
    const ref = assets[asset]
    const room = ref.kind === 'video' ? Math.max(0, ref.seconds - (end - start)) : 0
    const split = template.gradeSplit
    const late = split !== null && start >= split * at(B) - 1e-6
    cuts.push({
      start,
      end,
      asset,
      inPoint: round3(Math.floor(rand() * room * 10) / 10),
      motion: template.motions[(moveAt + cuts.length) % template.motions.length],
      flash: template.flash && pos > 0 && pos % 4 === 0,
      grade: late ? template.grades[1] : template.grades[0],
    })
    pos += n
    k++
  }

  // the text: lines spread evenly over the slots, each slot starting on a beat
  const texts: TextCue[] = []
  const per = template.text.beatsPerLine
  const slots = Math.max(1, Math.floor(B / per))
  const lines = input.lines.filter((l) => l.trim() !== '')
  const used = lines.length > slots ? Array.from({ length: slots }, (_, i) => lines[Math.round((i * (lines.length - 1)) / Math.max(1, slots - 1))]) : lines
  used.forEach((text, j) => {
    const slot = used.length === 1 ? 0 : Math.floor((j * slots) / used.length)
    const start = at(slot * per)
    const end = Math.min(at(B), round3(at((slot + 1) * per) - 0.08))
    texts.push({ start, end, text, role: j === 0 && template.text.hook ? 'hook' : 'line' })
  })
  if (template.text.chips) {
    const boundary = cuts.find((c) => c.grade === template.grades[1] && template.grades[1] !== template.grades[0])?.start ?? round3(at(B) / 2)
    texts.push({ start: 0, end: boundary, text: input.labels.before, role: 'label' }, { start: boundary, end: at(B), text: input.labels.after, role: 'label' })
  }
  return { ok: true, value: { version: 1, template: input.template, seed: input.seed, fps: FPS, bpm: round3(bpm), pulse, audio: { start: t0, end: round3(t0 + at(B)) }, duration: at(B), cuts, texts } }
}

/** What makes a plan different from another: the template, the stretch of the song and the order of the pictures. */
export const planSignature = (p: MontagePlan): string => `${p.template}|${p.audio.start}|${p.cuts.map((c) => `${c.asset}@${c.start}`).join(',')}`

/** The seed of the i-th variant: a number of the base seed and the index, the same every time. */
export const variantSeed = (base: number, i: number): number => hashText(`${base}:${i}`) % 2_147_483_647

/**
 * Several clips from the same song and the same pictures: another template, another section of the song (the loudest, then the next), another
 * order, each with its own seed. Two variants are never the same plan; when a draw repeats one, the seed moves on.
 */
export function planVariants(input: Omit<PlanInput, 'template' | 'seed' | 'sectionRank' | 'sectionStart'>, baseSeed: number, count: number): Result<MontagePlan[]> {
  const out: MontagePlan[] = []
  const seen = new Set<string>()
  for (let i = 0; i < count; i++) {
    for (let bump = 0; bump < 8; bump++) {
      const r = planMontage({ ...input, template: TEMPLATE_IDS[i % TEMPLATE_IDS.length], seed: variantSeed(baseSeed, i + bump * 101), sectionRank: i % 2 })
      if (!r.ok) return r
      const sig = planSignature(r.value)
      if (seen.has(sig)) continue
      seen.add(sig)
      out.push(r.value)
      break
    }
  }
  return { ok: true, value: out }
}
