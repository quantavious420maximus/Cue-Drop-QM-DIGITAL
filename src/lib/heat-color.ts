/**
 * The colour of a crowd cell, by its share (0 to 1) of the busiest cell shown: a cool violet-blue for the quiet ones, magenta in the middle,
 * yellow for the busiest. Chosen to stand out from the green lawn and the sand of the ground, which a blue to red scale does not.
 */
const STOPS: readonly (readonly [number, number, number])[] = [
  [64, 92, 255],
  [255, 46, 160],
  [255, 214, 0],
]

export function heatRgb(k: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, Number.isFinite(k) ? k : 0)) * (STOPS.length - 1)
  const i = Math.min(STOPS.length - 2, Math.floor(t))
  const f = t - i
  const a = STOPS[i]
  const b = STOPS[i + 1]
  return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)]
}

export const heatCss = (k: number): string => {
  const [r, g, b] = heatRgb(k)
  return `rgb(${r} ${g} ${b})`
}
