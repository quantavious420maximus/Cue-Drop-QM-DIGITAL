import { Color } from 'three'

/**
 * The light of the scene at an hour of the simulated clock. Full daylight before 19:00, a real sunset from 19:00 to about 21:15 (low orange
 * sun, warm sky, long pink-violet horizon), night after 22:00 until the sun is back around six. Everything here is a pure function of the
 * minute of the day, so it can be tested, and the scene only has to move towards it.
 */
export interface Lighting {
  phase: 'zi' | 'apus' | 'noapte'
  /** 0 in daylight, 1 at night: stage beams and the pools of coloured light follow it. */
  dark: number
  skyTop: string
  skyMid: string
  skyHorizon: string
  /** Colour of the background behind the dome and of the fog. */
  background: string
  fog: string
  fogNear: number
  fogFar: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sun: string
  sunIntensity: number
  /** Where the sun is, as a position for the light (the target is the origin). */
  sunPosition: [number, number, number]
  fill: string
  fillIntensity: number
  /** 0 to 1: how many stars show. */
  stars: number
}

const DAY: Lighting = {
  phase: 'zi',
  dark: 0,
  skyTop: '#5d9fe0',
  skyMid: '#a6d0f0',
  skyHorizon: '#e3f0f8',
  background: '#cfe4f3',
  fog: '#dcebf5',
  fogNear: 270,
  fogFar: 640,
  hemiSky: '#e4f1ff',
  hemiGround: '#cfd4c0',
  hemiIntensity: 1.3,
  sun: '#fff1dc',
  sunIntensity: 2.5,
  sunPosition: [-70, 120, 80],
  fill: '#dbe8ff',
  fillIntensity: 0.35,
  stars: 0,
}

const SUNSET: Lighting = {
  phase: 'apus',
  dark: 0.3,
  skyTop: '#5d6fb8',
  skyMid: '#e19a9a',
  skyHorizon: '#ffc58f',
  background: '#e7b49b',
  fog: '#efc3a4',
  fogNear: 230,
  fogFar: 600,
  hemiSky: '#ffd9bc',
  hemiGround: '#b59d7c',
  hemiIntensity: 1.1,
  sun: '#ffa862',
  sunIntensity: 3.4,
  sunPosition: [-150, 38, 52],
  fill: '#a39be0',
  fillIntensity: 0.4,
  stars: 0.05,
}

/** The blue hour: the moon-lit ground stays readable, the warm lights of the stages, bars and gates carry the evening. */
const NIGHT_LIGHT: Lighting = {
  phase: 'noapte',
  dark: 1,
  skyTop: '#0b1431',
  skyMid: '#16264f',
  skyHorizon: '#2b4478',
  background: '#142249',
  fog: '#1a2b58',
  fogNear: 200,
  fogFar: 520,
  hemiSky: '#6f86c9',
  hemiGround: '#2d3d5e',
  hemiIntensity: 0.3,
  sun: '#a9bbf5',
  sunIntensity: 0.42,
  sunPosition: [70, 100, -60],
  fill: '#566bb8',
  fillIntensity: 0.14,
  stars: 1,
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const c1 = new Color()
const c2 = new Color()
const mixColor = (a: string, b: string, t: number): string => `#${c1.set(a).lerp(c2.set(b), t).getHexString()}`
const mixNum = (a: number, b: number, t: number): number => a + (b - a) * t

/** One light mixed from two, `t` from 0 (all of `a`) to 1 (all of `b`). The phase is the one that has more of the mix. */
export function mixLighting(a: Lighting, b: Lighting, t: number): Lighting {
  return {
    phase: t < 0.5 ? a.phase : b.phase,
    dark: mixNum(a.dark, b.dark, t),
    skyTop: mixColor(a.skyTop, b.skyTop, t),
    skyMid: mixColor(a.skyMid, b.skyMid, t),
    skyHorizon: mixColor(a.skyHorizon, b.skyHorizon, t),
    background: mixColor(a.background, b.background, t),
    fog: mixColor(a.fog, b.fog, t),
    fogNear: mixNum(a.fogNear, b.fogNear, t),
    fogFar: mixNum(a.fogFar, b.fogFar, t),
    hemiSky: mixColor(a.hemiSky, b.hemiSky, t),
    hemiGround: mixColor(a.hemiGround, b.hemiGround, t),
    hemiIntensity: mixNum(a.hemiIntensity, b.hemiIntensity, t),
    sun: mixColor(a.sun, b.sun, t),
    sunIntensity: mixNum(a.sunIntensity, b.sunIntensity, t),
    sunPosition: [mixNum(a.sunPosition[0], b.sunPosition[0], t), mixNum(a.sunPosition[1], b.sunPosition[1], t), mixNum(a.sunPosition[2], b.sunPosition[2], t)],
    fill: mixColor(a.fill, b.fill, t),
    fillIntensity: mixNum(a.fillIntensity, b.fillIntensity, t),
    stars: mixNum(a.stars, b.stars, t),
  }
}

/** The light at a minute of the day (0 to 1439). Day until 19:00, sunset until about 21:15, night from 22:00 to the early morning. */
export function lightingAt(minuteOfDay: number): Lighting {
  const m = ((minuteOfDay % 1440) + 1440) % 1440
  // the small hours: night until the sun comes back, between five and half past six
  if (m < 6 * 60 + 30) return mixLighting(NIGHT_LIGHT, DAY, smooth(5 * 60, 6 * 60 + 30, m))
  if (m < 19 * 60) return DAY
  // sunset comes in over three quarters of an hour from 19:00, stays, and gives way to night between 21:00 and 22:30
  if (m < 21 * 60) return mixLighting(DAY, SUNSET, smooth(19 * 60, 19 * 60 + 45, m))
  return mixLighting(SUNSET, NIGHT_LIGHT, smooth(21 * 60, 22 * 60 + 30, m))
}

/** The minute of the day in the `HH:MM` the control room carries (`'20:21'`), or null when it does not read. */
export function minuteOfClock(clock: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(clock ?? '')
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h < 24 && min < 60 ? h * 60 + min : null
}

/** The light a map without a simulated clock has: the dusk the scene was first made for. */
export const DEFAULT_MINUTE = 20 * 60 + 30
