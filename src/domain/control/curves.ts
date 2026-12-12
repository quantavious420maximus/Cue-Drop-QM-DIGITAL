/** The small mathematics of the simulated day. Everything here is a pure function of its arguments. */

export const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))
export const clamp01 = (n: number): number => clamp(n, 0, 1)

/** 0 below `a`, 1 above `b`, smooth in between. */
export function smoothstep(a: number, b: number, x: number): number {
  if (b <= a) return x >= b ? 1 : 0
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** A 32-bit hash of a text and a number (FNV-1a with a final mix). */
export function hash(text: string, seed = 0): number {
  let h = (2166136261 ^ seed) >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  h ^= h >>> 15
  h = Math.imul(h, 2246822519) >>> 0
  h ^= h >>> 13
  return h >>> 0
}

/** A number in [0, 1) that depends only on its arguments. */
export const unit = (text: string, seed = 0): number => hash(text, seed) / 4294967296

/** A smooth wobble in [-1, 1] that depends on a key and on the minute: two slow sines with phases taken from the key. */
export function wobble(key: string, seed: number, minute: number): number {
  const p1 = unit(key, seed) * Math.PI * 2
  const p2 = unit(key, seed + 7) * Math.PI * 2
  return (Math.sin(minute / 9 + p1) * 0.6 + Math.sin(minute / 23 + p2) * 0.4)
}

/** The normal distribution's cumulative function (Abramowitz and Stegun 7.1.26). */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * x)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return 0.5 * (1 + sign * y)
}

/** Distance between two points of the ground layout. */
export const distance = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z)

/** Minutes since midnight of the wall-clock time written in a date (the programme's convention: UTC fields are the wall clock). */
export const minuteOfDay = (d: Date): number => d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60_000

/** `HH:MM` of a local `YYYY-MM-DDTHH:MM` as minutes since midnight, or null. */
export function localMinutes(local: string): number | null {
  const m = /T(\d{2}):(\d{2})/.exec(local)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** `1230` as `20:30`, past 24 hours wrapped. */
export function clockText(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
