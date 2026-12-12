/** Pure logic of the console's lantern menu: where the flame goes and how bright each row is. */

/** How many rows away the light still reaches. */
export const REACH_ROWS = 2.5
/** Far rows never go below this opacity, so the menu stays legible on a projector: at this floor the text still passes WCAG AA (4.5:1) on the panel. A multiple of 1/40. */
export const BRIGHTNESS_FLOOR = 0.65
/** Brightness moves in steps of 1/STEPS so the page does not repaint for invisible changes. */
export const STEPS = 40

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Opacity of one row: 1 at the flame, falling with distance, never below the floor, in steps of 1/40. */
export function rowBrightness(rowCentreY: number, flameY: number, rowHeight: number, reachRows: number = REACH_ROWS): number {
  const span = rowHeight * reachRows
  const d = span > 0 ? Math.abs(rowCentreY - flameY) / span : 1
  const b = Math.round(clamp(1 - d ** 1.5, 0, 1) * STEPS) / STEPS
  return Math.max(BRIGHTNESS_FLOOR, b)
}

/** The brightness of every row for one flame position. */
export function rowBrightnesses(centres: readonly number[], flameY: number, rowHeight: number, reachRows: number = REACH_ROWS): number[] {
  return centres.map((c) => rowBrightness(c, flameY, rowHeight, reachRows))
}

/** Where the lantern hangs: the row under the pointer wins, then the focused row, then the active one. */
export function lanternTarget(pointer: number | null, focused: number | null, active: number | null): number | null {
  return pointer ?? focused ?? active
}

/** The row of the current page: the longest link that matches the path. The map (`/consola`) matches only itself. */
export function activeIndex(hrefs: readonly string[], pathname: string): number | null {
  let best: number | null = null
  hrefs.forEach((href, i) => {
    const hit = pathname === href || (href !== '/consola' && pathname.startsWith(`${href}/`))
    if (hit && (best === null || href.length > hrefs[best].length)) best = i
  })
  return best
}

/** One step of the flame towards its target: exponential smoothing, frame-rate independent. */
export function flameStep(current: number, target: number, dtMs: number, tauMs = 90): number {
  return current + (target - current) * (1 - Math.exp(-dtMs / tauMs))
}
