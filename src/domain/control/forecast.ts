import { clamp, clamp01 } from './curves'
import { attraction, type Act } from './telemetry'
import type { Telemetry } from './types'

/**
 * The forecast: what the sectors, the gates and the bars will look like in 15, 30 and 60 minutes. A pure function of two things only:
 * the view's history so far (the telemetry of the last minutes, in the order it arrived) and the programme. It never reads the simulation's
 * own future, so in the simulation it has exactly the inputs a live deployment would have, and its error against what then happens is honest.
 *
 * HOW IT WORKS (the same lines are in the README)
 *  - trend: a straight line through the last 20 minutes of the series, followed with a fading push (it dies out over about 15 minutes),
 *    because crowds do not keep growing at a constant pace;
 *  - programme: a sector's fill moves with how strongly the stages around it will draw (`attraction`, from the running order, weighted by
 *    how near each stage is), as a ratio against now, on top of the inside count's own trend;
 *  - the two are blended by how much the programme is about to change that sector (a set starting or ending near it): quiet programme, the
 *    trend; a set about to start or end, the programme. The `basis` field says which one carried the number (`mixed` in between);
 *  - the band is wider with the horizon, with how noisy the last minutes were and with how much the two methods disagree.
 * Gates (a queue) follow their trend; a bar's stock follows its own trend, scaled by how the crowd of the sectors that serve it will change.
 */

export const HORIZONS = [15, 30, 60] as const
export type Horizon = (typeof HORIZONS)[number]
export type Basis = 'programme' | 'trend' | 'mixed'

export interface ForecastPoint {
  /** Minutes ahead. */
  h: Horizon
  value: number
  low: number
  high: number
}

export interface PlaceForecast {
  id: string
  basis: Basis
  /** The value now, so the line can start at the real number. */
  now: number
  points: ForecastPoint[]
}

export interface Forecast {
  /** The instant of the newest step of the history (ISO). */
  made_at: string
  /** Always true: a forecast is an estimate, in the simulation and in Live. */
  estimate: true
  sectors: PlaceForecast[]
  gates: PlaceForecast[]
  bars: PlaceForecast[]
}

/** What the forecast needs to know about the ground: static facts of the map, never numbers of the day. */
export interface ForecastGround {
  /** For each sector id, how strongly each stage reaches it (0 to 1). */
  sector_stage: Record<string, Record<string, number>>
  /** For each bar or stand id, how much each sector feeds it. */
  bar_sector: Record<string, Record<string, number>>
}

export interface ForecastInput {
  /** The view's history, oldest first, the newest being the moment forecast from. At least two steps give a trend; fewer give a flat line. */
  history: readonly Telemetry[]
  /** The acts of the programme day, in minutes since the day's midnight (as `actsOfDay` gives them). */
  acts: readonly Act[]
  /** The minute of the festival day at the newest step. */
  minute: number
  ground: ForecastGround
}

const TREND_MINUTES = 20
const FADE = 15
/** What a stage's pull is compared to, so a sector with no act near it does not divide by nothing. */
const BASELINE = 0.15

const minutesOf = (a: string, b: string): number => (Date.parse(b) - Date.parse(a)) / 60_000

interface Fit {
  last: number
  slope: number
  /** Standard deviation of what the line does not explain. */
  sigma: number
}

/** A least squares line through the last `TREND_MINUTES` of a series sampled at the steps of the history. */
function fit(times: readonly number[], values: readonly number[]): Fit {
  const end = times[times.length - 1]
  const idx = times.map((t, i) => (t >= end - TREND_MINUTES - 1e-9 ? i : -1)).filter((i) => i >= 0)
  const last = values[values.length - 1]
  if (idx.length < 3) return { last, slope: 0, sigma: 0 }
  const xs = idx.map((i) => times[i] - end)
  const ys = idx.map((i) => values[i])
  const n = xs.length
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxx = 0
  let sxy = 0
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2
    sxy += (xs[i] - mx) * (ys[i] - my)
  }
  const slope = sxx > 1e-9 ? sxy / sxx : 0
  const resid = ys.map((y, i) => y - (my + slope * (xs[i] - mx)))
  return { last, slope, sigma: Math.sqrt(resid.reduce((a, r) => a + r * r, 0) / n) }
}

/** The value a fading push reaches `h` minutes on. */
const faded = (last: number, slope: number, h: number): number => last + slope * FADE * (1 - Math.exp(-h / FADE))

const basisOf = (wp: number): Basis => (wp < 0.15 ? 'trend' : wp > 0.6 ? 'programme' : 'mixed')

/** How strongly the stages around a sector draw at a minute of the day. */
function pull(acts: readonly Act[], weights: Record<string, number>, u: number): number {
  return Object.entries(weights).reduce((n, [stage, w]) => n + w * attraction(acts, stage, u), 0)
}

export function forecast(input: ForecastInput): Forecast {
  const { history, acts, minute, ground } = input
  const times = history.map((t) => minutesOf(history[0].at, t.at))
  const newest = history[history.length - 1]
  const inside = fit(times, history.map((t) => t.totals.inside))
  const insideNow = Math.max(1, inside.last)
  /** How the whole crowd inside changes by `h` (arrivals and departures), as a ratio. */
  const insideRatio = (h: Horizon): number => clamp(faded(inside.last, inside.slope, h) / insideNow, 0.6, 1.5)

  // how strongly the stages draw each sector, now and at each horizon, as a share of what draws all sectors together: people go where the pull is
  const draw = (u: number): Map<string, number> => new Map(newest.sectors.map((s) => [s.id, pull(acts, ground.sector_stage[s.id] ?? {}, u) + BASELINE]))
  const drawNow = draw(minute)
  const sumNow = [...drawNow.values()].reduce((a, b) => a + b, 0)
  const drawThen = new Map(HORIZONS.map((h) => [h, draw(minute + h)]))
  const shareRatio = (id: string, h: Horizon): number => {
    const then = drawThen.get(h) as Map<string, number>
    const sumThen = [...then.values()].reduce((a, b) => a + b, 0)
    return ((then.get(id) ?? 1) / sumThen) / ((drawNow.get(id) ?? 1) / sumNow)
  }

  const sectors: PlaceForecast[] = newest.sectors.map((s) => {
    const f = fit(times, history.map((t) => t.sectors.find((x) => x.id === s.id)?.fill ?? 0))
    const points = HORIZONS.map((h): ForecastPoint => {
      const trend = clamp01(faded(f.last, f.slope, h))
      const ratio = shareRatio(s.id, h)
      const prog = clamp01(f.last * ratio * insideRatio(h))
      const wp = clamp(Math.abs(ratio - 1) / 0.5, 0, 1) * 0.85
      const value = clamp01((1 - wp) * trend + wp * prog)
      const half = 0.025 + 0.015 * (h / 15) + 1.5 * f.sigma + 0.25 * Math.abs(prog - trend)
      return { h, value, low: clamp01(value - half), high: clamp01(value + half) }
    })
    const wpMax = Math.max(...HORIZONS.map((h) => clamp(Math.abs(shareRatio(s.id, h) - 1) / 0.5, 0, 1) * 0.85))
    return { id: s.id, basis: basisOf(wpMax), now: s.fill, points }
  })

  const gates: PlaceForecast[] = newest.gates.map((g) => {
    const f = fit(times, history.map((t) => t.gates.find((x) => x.id === g.id)?.queue ?? 0))
    const points = HORIZONS.map((h): ForecastPoint => {
      const value = Math.max(0, faded(f.last, f.slope, h))
      const half = 30 + 0.2 * Math.abs(f.last) * Math.sqrt(h / 15) + 2 * f.sigma
      return { h, value, low: Math.max(0, value - half), high: value + half }
    })
    return { id: g.id, basis: 'trend', now: g.queue, points }
  })

  const fillOf = (sectorId: string, h: Horizon): number => sectors.find((s) => s.id === sectorId)?.points.find((p) => p.h === h)?.value ?? 0
  const capacity = new Map(newest.sectors.map((s) => [s.id, s.capacity]))
  const bars: PlaceForecast[] = [...newest.bars, ...newest.stands].map((b) => {
    const all = [...history.map((t) => t.bars.find((x) => x.id === b.id) ?? t.stands.find((x) => x.id === b.id))]
    const f = fit(times, all.map((x) => x?.stock ?? 0))
    const feeds = ground.bar_sector[b.id] ?? {}
    const crowdNow = Object.entries(feeds).reduce((n, [id, w]) => n + w * (newest.sectors.find((s) => s.id === id)?.people ?? 0), 0)
    let spread = 0
    const points = HORIZONS.map((h): ForecastPoint => {
      const crowdThen = Object.entries(feeds).reduce((n, [id, w]) => n + w * fillOf(id, h) * (capacity.get(id) ?? 0), 0)
      const scale = crowdNow > 1 ? clamp(crowdThen / crowdNow, 0.2, 2.5) : 1
      spread = Math.max(spread, Math.abs(scale - 1))
      // the pace of use scales with the crowd it serves; the mean over the stretch is half way between now and then
      const pace = f.slope * (1 + (scale - 1) / 2)
      const value = clamp01(f.last + pace * h)
      const half = 0.02 + 0.3 * Math.abs(f.slope * h) + 2 * f.sigma
      return { h, value, low: clamp01(value - half), high: clamp01(value + half) }
    })
    return { id: b.id, basis: spread > 0.15 ? 'mixed' : 'trend', now: b.stock, points }
  })

  return { made_at: newest.at, estimate: true, sectors, gates, bars }
}

/** The value of a place's forecast at any minute from now to the last horizon, by a straight line between the points (now is the first). */
export function valueAt(p: PlaceForecast, minutes: number): number {
  const pts: [number, number][] = [[0, p.now], ...p.points.map((x): [number, number] => [x.h, x.value])]
  if (minutes <= 0) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    if (minutes <= pts[i][0]) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      return y0 + ((y1 - y0) * (minutes - x0)) / (x1 - x0)
    }
  }
  return pts[pts.length - 1][1]
}

/** The first minute (0 to 60) at which the forecast value reaches `limit` (rising) or falls under it, or null when it does not within the hour. */
export function crossing(p: PlaceForecast, limit: number, direction: 'above' | 'below'): { minutes: number; point: ForecastPoint } | null {
  const hit = (v: number): boolean => (direction === 'above' ? v >= limit : v < limit)
  if (hit(p.now)) return null
  for (let m = 1; m <= 60; m++) {
    if (hit(valueAt(p, m))) {
      const point = p.points.find((x) => x.h >= m) ?? p.points[p.points.length - 1]
      return { minutes: m, point }
    }
  }
  return null
}

/** One forecast against what happened: the mean absolute error of the central values. Pure, for the readout and the tests. */
export interface Accuracy {
  /** The instant it was made (ISO) and the instant it was about (ISO). */
  made_at: string
  about_at: string
  /** Minutes between them. */
  minutes: number
  rows: { id: string; forecast: number; low: number; high: number; actual: number; inside_band: boolean; basis: Basis }[]
  /** Mean absolute error over the rows, in points of fill (0 to 1). */
  mae: number
}

/** What the forecast made `minutes` ago (one of the horizons) said about each sector against what the sector is now. */
export function accuracyOf(made: Forecast, actual: Telemetry, minutes: Horizon, ids: readonly string[]): Accuracy {
  const rows = made.sectors
    .filter((s) => ids.includes(s.id))
    .map((s) => {
      const p = s.points.find((x) => x.h === minutes) as ForecastPoint
      const a = actual.sectors.find((x) => x.id === s.id)?.fill ?? 0
      return { id: s.id, forecast: p.value, low: p.low, high: p.high, actual: a, inside_band: a >= p.low && a <= p.high, basis: s.basis }
    })
  const mae = rows.length === 0 ? 0 : rows.reduce((n, r) => n + Math.abs(r.forecast - r.actual), 0) / rows.length
  return { made_at: made.made_at, about_at: actual.at, minutes, rows, mae }
}
