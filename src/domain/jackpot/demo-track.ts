/**
 * The demo sound: a short track made of arithmetic, in this project, owned by nobody. Four bars of pad and hats, four of kick and bass, eight of
 * the full chorus, then a bar of tail. Same arguments, same samples. It is what the montage uses when nobody uploads a song, and it is always
 * labelled „material de demo”.
 */
export const DEMO_BPM = 120
export const DEMO_SAMPLE_RATE = 44100
export const DEMO_BARS = 17

/** A small seeded generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAU = Math.PI * 2
const NOTES = [57, 60, 64, 62] // A3, C4, E4, D4: the root of each bar
const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12)

export interface DemoOptions {
  sampleRate?: number
  bpm?: number
  bars?: number
}

/** The demo track as one channel. A bar is four beats; the loudest section is bars 9 to 16 (the chorus). */
export function synthDemoTrack(opts: DemoOptions = {}): Float32Array {
  const sr = opts.sampleRate ?? DEMO_SAMPLE_RATE
  const bpm = opts.bpm ?? DEMO_BPM
  const bars = opts.bars ?? DEMO_BARS
  const beat = 60 / bpm
  const total = Math.round(bars * 4 * beat * sr)
  const out = new Float32Array(total)
  const noise = rng(7)
  const add = (at: number, len: number, voice: (t: number, i: number) => number, gain: number): void => {
    const a = Math.round(at * sr)
    const n = Math.round(len * sr)
    for (let i = 0; i < n && a + i < total; i++) out[a + i] += gain * voice(i / sr, i)
  }
  for (let bar = 0; bar < bars; bar++) {
    const part = bar < 4 ? 'intro' : bar < 8 ? 'verse' : bar < 16 ? 'chorus' : 'tail'
    const root = NOTES[bar % 4]
    const t0 = bar * 4 * beat
    // pad: two soft sines, the whole bar
    add(t0, 4 * beat, (t) => (Math.sin(TAU * hz(root) * t) + 0.6 * Math.sin(TAU * hz(root + 7) * t)) * Math.min(1, t * 8) * Math.min(1, (4 * beat - t) * 8), part === 'intro' ? 0.1 : part === 'tail' ? 0.08 : 0.07)
    for (let b = 0; b < 4; b++) {
      const tb = t0 + b * beat
      if (part === 'verse' || part === 'chorus') {
        // kick on every beat: a sine that falls from 150 to 45 Hz
        add(tb, 0.22, (t) => Math.sin(TAU * (45 * t + 105 * (1 - Math.exp(-30 * t)) / 30)) * Math.exp(-14 * t), part === 'chorus' ? 0.95 : 0.7)
        // bass on the off beat
        add(tb + beat / 2, beat / 2 - 0.02, (t) => Math.sin(TAU * hz(root - 24) * t) * Math.exp(-3 * t), part === 'chorus' ? 0.5 : 0.35)
      }
      if (part === 'chorus' && (b === 1 || b === 3)) add(tb, 0.18, (t) => (noise() * 2 - 1) * Math.exp(-22 * t) + 0.4 * Math.sin(TAU * 190 * t) * Math.exp(-18 * t), 0.5) // snare
      // hats on the eighths (a short noise burst)
      for (let h = 0; h < 2; h++) {
        if (part === 'tail') break
        add(tb + (h * beat) / 2, 0.04, () => (noise() * 2 - 1) * 0.5, part === 'intro' ? 0.12 : part === 'verse' ? 0.16 : 0.22)
      }
      if (part === 'chorus') {
        // arpeggio: the chord notes in turn, a bright saw-ish tone
        const note = root + [0, 4, 7, 12][b]
        add(tb, beat * 0.9, (t) => (Math.sin(TAU * hz(note + 12) * t) + 0.5 * Math.sin(TAU * hz(note + 24) * t) + 0.25 * Math.sin(TAU * hz(note + 31) * t)) * Math.exp(-2.2 * t), 0.2)
      }
    }
  }
  // keep it out of clipping and fade the very end
  let peak = 0
  for (let i = 0; i < total; i++) if (Math.abs(out[i]) > peak) peak = Math.abs(out[i])
  const k = peak > 0 ? 0.89 / peak : 1
  const fade = Math.round(0.3 * sr)
  for (let i = 0; i < total; i++) out[i] = out[i] * k * (i > total - fade ? (total - i) / fade : 1)
  return out
}
