/**
 * Beat and energy analysis of a song, as pure functions over sample arrays. The browser decodes the file (Web Audio) and hands the samples here;
 * nothing in this file touches the network, the DOM or the store. Same samples, same analysis.
 *
 * Method, deliberately small: two bands (what is under about 200 Hz and what is above it) get a loudness per frame; the onset envelope is the
 * rise of that loudness (half-wave rectified, on a log scale, each band normalised); the tempo is the lag at which the envelope repeats; the beat
 * grid is the tempo and phase that put the most onset energy on the beats; the loudest section is the window with the highest mean loudness.
 */

export const BPM_MIN = 70
export const BPM_MAX = 180
/** Frames per second of the envelopes. */
export const FRAME_RATE = 100

export interface Analysis {
  duration: number
  frameRate: number
  /** Onset strength per frame, 0 to about 1. */
  onset: Float32Array
  /** Smoothed loudness per frame, 0 to 1 of the loudest frame. */
  energy: Float32Array
  bpm: number
  /** 0 to 1: how much more regular than chance the onsets are. Low for a track with no clear pulse. */
  confidence: number
  /** The time of the first beat, in seconds. */
  phase: number
  beats: number[]
}

export interface Section {
  start: number
  end: number
  /** Mean loudness of the section, 0 to 1. */
  energy: number
}

/** Stereo or more down to one channel. */
export function toMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0]
  const n = Math.min(...channels.map((c) => c.length))
  const out = new Float32Array(n)
  for (const c of channels) for (let i = 0; i < n; i++) out[i] += c[i] / channels.length
  return out
}

/** Loudness per frame, in two bands: the low band is a one-pole low pass at about 200 Hz, the high band is what the low pass leaves. */
function bandLoudness(samples: Float32Array, sampleRate: number): { low: Float32Array; high: Float32Array; frames: number } {
  const hop = Math.max(1, Math.round(sampleRate / FRAME_RATE))
  const frames = Math.floor(samples.length / hop)
  const low = new Float32Array(frames)
  const high = new Float32Array(frames)
  const a = 1 - Math.exp((-2 * Math.PI * 200) / sampleRate)
  let lp = 0
  for (let f = 0; f < frames; f++) {
    let sl = 0
    let sh = 0
    const base = f * hop
    for (let i = 0; i < hop; i++) {
      const x = samples[base + i]
      lp += a * (x - lp)
      sl += lp * lp
      const h = x - lp
      sh += h * h
    }
    low[f] = Math.sqrt(sl / hop)
    high[f] = Math.sqrt(sh / hop)
  }
  return { low, high, frames }
}

const maxOf = (a: Float32Array): number => {
  let m = 0
  for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]
  return m
}

/** The rise of a loudness curve on a log scale, half-wave rectified, divided by its own peak. */
function flux(loud: Float32Array): Float32Array {
  const peak = maxOf(loud)
  const out = new Float32Array(loud.length)
  if (peak <= 1e-9) return out
  const C = 40 // log compression: quiet details count, but a pulse still stands out
  let prev = 0
  let top = 0
  for (let i = 0; i < loud.length; i++) {
    const v = Math.log1p((C * loud[i]) / peak)
    out[i] = Math.max(0, v - prev)
    prev = v
    if (out[i] > top) top = out[i]
  }
  if (top > 0) for (let i = 0; i < out.length; i++) out[i] /= top
  return out
}

/** A moving average of `width` frames, centred. */
function smooth(a: Float32Array, width: number): Float32Array {
  const out = new Float32Array(a.length)
  const half = Math.max(0, Math.floor(width / 2))
  let sum = 0
  let count = 0
  for (let i = 0; i < Math.min(a.length, half); i++) {
    sum += a[i]
    count++
  }
  for (let i = 0; i < a.length; i++) {
    const add = i + half
    if (add < a.length) {
      sum += a[add]
      count++
    }
    const drop = i - half - 1
    if (drop >= 0) {
      sum -= a[drop]
      count--
    }
    out[i] = sum / Math.max(1, count)
  }
  return out
}

/** The onset envelope and the loudness of a signal. */
export function envelopes(samples: Float32Array, sampleRate: number): { onset: Float32Array; energy: Float32Array } {
  const { low, high, frames } = bandLoudness(samples, sampleRate)
  const fl = flux(low)
  const fh = flux(high)
  const onset = new Float32Array(frames)
  let top = 0
  for (let i = 0; i < frames; i++) {
    onset[i] = fl[i] + fh[i]
    if (onset[i] > top) top = onset[i]
  }
  if (top > 0) for (let i = 0; i < frames; i++) onset[i] /= top
  const mix = new Float32Array(frames)
  for (let i = 0; i < frames; i++) mix[i] = Math.sqrt(low[i] * low[i] + high[i] * high[i])
  const sm = smooth(mix, Math.round(FRAME_RATE * 0.4))
  const peak = maxOf(sm)
  if (peak > 0) for (let i = 0; i < frames; i++) sm[i] /= peak
  return { onset, energy: sm }
}

const sampleAt = (a: Float32Array, x: number): number => {
  if (x < 0 || x > a.length - 1) return 0
  const i = Math.floor(x)
  const f = x - i
  return a[i] * (1 - f) + (a[Math.min(a.length - 1, i + 1)] ?? 0) * f
}

/** The autocorrelation of the envelope (mean removed) at a lag in frames, fractional lags interpolated. */
function acfAt(env: Float32Array, mean: number, lag: number): number {
  let s = 0
  let n = 0
  for (let i = 0; i + lag < env.length; i++) {
    s += (env[i] - mean) * (sampleAt(env, i + lag) - mean)
    n++
  }
  return n > 0 ? s / n : 0
}

/**
 * The tempo. A coarse pass reads the autocorrelation of the onset envelope between BPM_MIN and BPM_MAX (a pulse also repeats at twice and four
 * times its period, so those lags add to the score, which keeps the answer from falling to half or double speed), then a fine pass tries tempi
 * around the winner and keeps the one under which the onsets fall most on the beats.
 */
export function estimateTempo(onset: Float32Array, frameRate = FRAME_RATE): { bpm: number; confidence: number } {
  if (onset.length < frameRate * 4) return { bpm: 0, confidence: 0 }
  let mean = 0
  for (let i = 0; i < onset.length; i++) mean += onset[i]
  mean /= onset.length
  const zero = acfAt(onset, mean, 0)
  if (zero <= 1e-9) return { bpm: 0, confidence: 0 }
  const lagOf = (bpm: number): number => (60 / bpm) * frameRate
  let best = { bpm: 0, score: -Infinity }
  let total = 0
  let count = 0
  for (let bpm = BPM_MIN; bpm <= BPM_MAX; bpm += 0.5) {
    const l = lagOf(bpm)
    const score = acfAt(onset, mean, l) + 0.5 * acfAt(onset, mean, 2 * l) + 0.25 * acfAt(onset, mean, 4 * l)
    total += Math.max(0, score)
    count++
    if (score > best.score) best = { bpm, score }
  }
  if (best.bpm === 0) return { bpm: 0, confidence: 0 }
  // fine pass: tempo and phase that put the most onset energy on the beats
  let fine = { bpm: best.bpm, score: -Infinity }
  for (let bpm = best.bpm - 1.5; bpm <= best.bpm + 1.5 + 1e-9; bpm += 0.05) {
    const g = bestPhase(onset, frameRate, bpm)
    if (g.score > fine.score) fine = { bpm, score: g.score }
  }
  const mean0 = total / Math.max(1, count)
  const confidence = Math.max(0, Math.min(1, (best.score - mean0) / zero))
  return { bpm: Math.round(fine.bpm * 10) / 10, confidence }
}

/** The phase (in frames, from the start) at which a grid of this tempo catches the most onset energy, and that energy. */
function bestPhase(onset: Float32Array, frameRate: number, bpm: number): { phase: number; score: number } {
  const period = (60 / bpm) * frameRate
  let best = { phase: 0, score: -Infinity }
  const steps = Math.max(1, Math.round(period))
  for (let p = 0; p < steps; p++) {
    let s = 0
    for (let t = p; t < onset.length; t += period) s += sampleAt(onset, t) + 0.5 * (sampleAt(onset, t - 1) + sampleAt(onset, t + 1))
    // a perfectly regular grid, normalised by the number of beats, so a longer grid does not win by size
    const beats = Math.max(1, Math.floor((onset.length - p) / period))
    const score = s / beats
    if (score > best.score) best = { phase: p, score }
  }
  return best
}

/** The beat times (seconds) of a tempo, starting at the phase that suits the envelope best, up to `duration`. */
export function beatGrid(onset: Float32Array, bpm: number, duration: number, frameRate = FRAME_RATE): { phase: number; beats: number[] } {
  if (bpm <= 0) return { phase: 0, beats: [] }
  const { phase } = bestPhase(onset, frameRate, bpm)
  // the onset envelope marks the frame in which the rise ends; the beat itself is a hair earlier
  const start = Math.max(0, phase / frameRate)
  const step = 60 / bpm
  const beats: number[] = []
  for (let t = start; t < duration - 1e-6; t += step) beats.push(Math.round(t * 1000) / 1000)
  return { phase: start, beats }
}

/** Every number the montage needs from a song. */
export function analyse(samples: Float32Array, sampleRate: number): Analysis {
  const duration = samples.length / sampleRate
  const { onset, energy } = envelopes(samples, sampleRate)
  const { bpm, confidence } = estimateTempo(onset)
  const { phase, beats } = beatGrid(onset, bpm, duration)
  return { duration, frameRate: FRAME_RATE, onset, energy, bpm, confidence, phase, beats }
}

/** The mean loudness of a stretch of the song, 0 to 1. */
export function meanEnergy(energy: Float32Array, from: number, to: number, frameRate = FRAME_RATE): number {
  const a = Math.max(0, Math.floor(from * frameRate))
  const b = Math.min(energy.length, Math.ceil(to * frameRate))
  if (b <= a) return 0
  let s = 0
  for (let i = a; i < b; i++) s += energy[i]
  return s / (b - a)
}

/**
 * The most energetic sections of the song, best first, none overlapping the ones before it. Each is `length` seconds long and starts on a beat
 * when a grid is given. A song shorter than `length` gives one section, the whole of it. With `separation` (seconds) the sections may overlap, but
 * their starts are at least that far apart: for a song only a little longer than the clip, where no two sections are free of each other.
 */
export function loudestSections(energy: Float32Array, duration: number, length: number, count: number, beats: number[] = [], frameRate = FRAME_RATE, separation?: number): Section[] {
  if (duration <= length + 1e-6) return [{ start: 0, end: duration, energy: meanEnergy(energy, 0, duration, frameRate) }]
  const win = Math.round(length * frameRate)
  const last = Math.max(0, energy.length - win)
  // prefix sums for the mean of any window
  const prefix = new Float64Array(energy.length + 1)
  for (let i = 0; i < energy.length; i++) prefix[i + 1] = prefix[i] + energy[i]
  const mean = (i: number): number => (prefix[Math.min(energy.length, i + win)] - prefix[i]) / win
  const out: Section[] = []
  const taken: [number, number][] = []
  for (let k = 0; k < count; k++) {
    let best = -1
    let bestScore = -Infinity
    for (let i = 0; i <= last; i++) {
      const lo = i / frameRate
      const hi = lo + length
      if (taken.some(([a, b]) => (separation === undefined ? lo < b - 1e-6 && hi > a + 1e-6 : Math.abs(lo - a) < separation - 1e-6))) continue
      const m = mean(i)
      if (m > bestScore) {
        bestScore = m
        best = i
      }
    }
    if (best < 0) break
    let start = best / frameRate
    if (beats.length > 0) {
      // snap to the nearest beat that keeps the window inside the song
      const fits = beats.filter((b) => b + length <= duration + 1e-6)
      if (fits.length > 0) start = fits.reduce((p, c) => (Math.abs(c - start) < Math.abs(p - start) ? c : p))
    }
    taken.push([start, start + length])
    out.push({ start, end: start + length, energy: meanEnergy(energy, start, start + length, frameRate) })
  }
  return out
}

/** The single most energetic section: the chorus, as far as loudness can tell. */
export const loudestSection = (energy: Float32Array, duration: number, length: number, beats: number[] = [], frameRate = FRAME_RATE): Section => loudestSections(energy, duration, length, 1, beats, frameRate)[0]

/**
 * The stretch of a song a clip plays, as two channels of exactly `seconds` seconds: a mono song is doubled, anything past the end of the song is
 * silence, the first few milliseconds fade in (no click at the cut) and the last `fadeOut` seconds fade out.
 */
export function cutSegment(channels: Float32Array[], sampleRate: number, start: number, seconds: number, fadeOut = 0.5, fadeIn = 0.012): [Float32Array, Float32Array] {
  const n = Math.round(seconds * sampleRate)
  const from = Math.round(start * sampleRate)
  const fi = Math.max(1, Math.round(fadeIn * sampleRate))
  const fo = Math.max(1, Math.round(fadeOut * sampleRate))
  const out: Float32Array[] = [new Float32Array(n), new Float32Array(n)]
  for (let c = 0; c < 2; c++) {
    const src = channels[Math.min(c, channels.length - 1)]
    for (let i = 0; i < n; i++) {
      const v = from + i < src.length ? src[from + i] : 0
      const g = Math.min(1, (i + 1) / fi, (n - i) / fo)
      out[c][i] = v * g
    }
  }
  return [out[0], out[1]]
}
