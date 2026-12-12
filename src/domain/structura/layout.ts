import type { WorkPointKind } from './types'

export interface LayoutEntry {
  kind: WorkPointKind
  x: number
  z: number
}

const list = (kind: WorkPointKind, name: string, points: [number, number][]): [string, LayoutEntry][] =>
  points.map(([x, z], i) => [`${name} ${i + 1}`, { kind, x, z }])

/**
 * Where each work point stands on our own ground layout, in a square from 0 to 100 (x to the right, z towards the bottom of a top view).
 * These numbers are shared with the 3D map that comes next, so they do not change without changing it too.
 */
export const LAYOUT: ReadonlyMap<string, LayoutEntry> = new Map<string, LayoutEntry>([
  ...list('scena', 'Scenă', [[50, 12], [20, 24], [80, 24], [16, 56], [84, 56], [50, 46]]),
  ...list('sector', 'Sector', [[28, 30], [72, 30], [28, 68], [72, 68]]),
  ...list('poarta', 'Poartă', [[50, 97], [22, 95], [78, 95], [97, 40]]),
  ...list('bar', 'Bar', [[37, 27], [63, 27], [30, 43], [70, 43], [36, 60], [64, 60], [12, 40], [88, 40]]),
  ...list('stand', 'Stand', [[42, 76], [46, 76], [50, 76], [54, 76], [58, 76], [42, 80], [46, 80], [50, 80], [54, 80], [58, 80]]),
  ...list('bloc_sanitar', 'Bloc sanitar', [[6, 32], [94, 30], [6, 70], [94, 70], [34, 8], [66, 8], [36, 90], [64, 90]]),
  ...list('magazin', 'Magazin', [[44, 66], [50, 66], [56, 66]]),
  ...list('punct_info', 'Punct info', [[50, 90], [26, 86], [74, 86], [50, 56]]),
  ['Central', { kind: 'central', x: 90, z: 90 }],
])

export const CENTRAL_ID = 'central'

/** The id of a work point from its name in the document: `Bloc sanitar 3` is `bloc-sanitar-3`. */
export const workPointId = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
