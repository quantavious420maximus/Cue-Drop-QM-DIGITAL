import { append } from '../journal'
import type { Store } from '../store'
import { LAYOUT } from './layout'
import type { Result, WorkPoint } from './types'

export const LAYOUT_IDS = ['beach-please-2026', 'generic'] as const
export type LayoutId = (typeof LAYOUT_IDS)[number]
export const isLayoutId = (v: unknown): v is LayoutId => typeof v === 'string' && (LAYOUT_IDS as readonly string[]).includes(v)

/** The layout a store starts with, and an older store is upgraded to. */
export const DEFAULT_LAYOUT: LayoutId = 'beach-please-2026'

/** `structura_layout_seed`: the version of the default layout this store was last brought to. A store below the current one is upgraded by the seed. */
export const LAYOUT_SEED_KEY = 'structura_layout_seed'
export const LAYOUT_SEED_VERSION = 2
/** `structura_layout`: which preset the work points are on now (1 generic, 2 Beach, Please! 2026). */
export const LAYOUT_KEY = 'structura_layout'
const CODE: Record<LayoutId, number> = { generic: 1, 'beach-please-2026': 2 }

type Rect = NonNullable<WorkPoint['rect']>
interface Placed {
  x: number
  z: number
  name?: string
  rect?: Rect
  facing?: WorkPoint['facing']
  size?: WorkPoint['size']
}

const rect = (x0: number, z0: number, x1: number, z1: number): Rect => ({ x0, z0, x1, z1 })

/**
 * The ground as the festival's own 2026 map draws it, estimated by eye from the organisers' public map (so an organiser may drag and rename).
 * Keys are the names in the document, which never change. The sector point stands inside its zone; the third one sits a little off the
 * middle of its zone so it does not land on a food stand.
 */
const BEACH: Record<string, Placed> = {
  'Scenă 1': { x: 24, z: 79, name: 'Beach, Please! Stage', facing: 'n', size: 'mare' },
  'Scenă 2': { x: 88, z: 18, name: 'Essence Stage', facing: 'sw', size: 'medie' },
  'Scenă 3': { x: 55, z: 81, name: 'Nibiru Arena', facing: 'n', size: 'mare' },
  'Scenă 4': { x: 74, z: 60, name: 'The Fool Stand-up Comedy', facing: 'w', size: 'acoperita' },
  'Scenă 5': { x: 59, z: 33, name: 'Eclipse Music Spot', facing: 's', size: 'platforma' },
  'Scenă 6': { x: 30, z: 40, name: 'The Bus', facing: 's', size: 'platforma' },
  'Poartă 1': { x: 2, z: 1, name: 'Intrarea de nord-vest' },
  'Poartă 2': { x: 7, z: 5, name: 'Fast Lane nord-vest' },
  'Poartă 3': { x: 96, z: 93, name: 'Intrarea de sud-est' },
  'Poartă 4': { x: 91, z: 90, name: 'Fast Lane sud-est' },
  'Bar 1': { x: 14, z: 55, name: 'Bar VIP' },
  'Bar 2': { x: 36, z: 40 },
  'Bar 3': { x: 48, z: 72 },
  'Bar 4': { x: 64, z: 77 },
  'Bar 5': { x: 39, z: 13 },
  'Bar 6': { x: 72, z: 15 },
  'Bar 7': { x: 89, z: 39 },
  'Bar 8': { x: 47, z: 44, name: 'Coffee / Bar' },
  'Magazin 1': { x: 27, z: 29, name: 'Fashion Street 1' },
  'Magazin 2': { x: 32, z: 29, name: 'Fashion Street 2' },
  'Magazin 3': { x: 58, z: 75, name: 'Nibiru Merch Store' },
  'Punct info 1': { x: 93, z: 53, name: 'Info' },
  'Punct info 2': { x: 92, z: 97, name: 'Check-in și bilete' },
  'Punct info 3': { x: 50, z: 62, name: 'Info sud' },
  'Punct info 4': { x: 70, z: 52, name: 'Info est' },
  'Bloc sanitar 1': { x: 5, z: 20 },
  'Bloc sanitar 2': { x: 73, z: 12 },
  'Bloc sanitar 3': { x: 4, z: 56 },
  'Bloc sanitar 4': { x: 66, z: 72 },
  'Bloc sanitar 5': { x: 30, z: 50 },
  'Bloc sanitar 6': { x: 86, z: 40 },
  'Bloc sanitar 7': { x: 48, z: 90 },
  'Bloc sanitar 8': { x: 90, z: 70 },
  'Sector 1': { x: 24, z: 68, name: 'Zona Beach, Please! Stage', rect: rect(4, 55, 40, 92) },
  'Sector 2': { x: 54, z: 72, name: 'Zona Nibiru Arena', rect: rect(40, 58, 68, 92) },
  'Sector 3': { x: 54, z: 36, name: 'Centru și Food Corner', rect: rect(34, 10, 72, 56) },
  'Sector 4': { x: 82, z: 32, name: 'Zona Essence și est', rect: rect(72, 8, 96, 58) },
  Central: { x: 18, z: 8, name: 'Comandă' },
}
// the food area: two rows of five in the middle block (x 52 to 70, z 22 to 39 on the sheet)
;[52, 56, 60, 64, 68].forEach((x, i) => {
  BEACH[`Stand ${i + 1}`] = { x, z: 24, name: `Food Corner ${i + 1}` }
  BEACH[`Stand ${i + 6}`] = { x, z: 29, name: `Food Corner ${i + 6}` }
})

export interface LayoutPreset {
  id: LayoutId
  label: string
  /** A second line under the label, for the screen. Display text only: it changes nothing in the data. */
  subtitle: string
  /** Where each work point stands (by its name in the document), or null for the generic preset: the squares of `layout.ts`. */
  points: Record<string, Placed> | null
}

export const LAYOUTS: Record<LayoutId, LayoutPreset> = {
  'beach-please-2026': { id: 'beach-please-2026', label: 'Beach, Please! · NIBIRU, Costinești', subtitle: 'așezare după harta publică 2026 · ediția următoare: 7–11 iulie 2027', points: BEACH },
  generic: { id: 'generic', label: 'Teren generic', subtitle: 'pătrat de test, fără decor', points: null },
}

/** One work point as a preset places it: the position, the display name and the shape of a sector or the facing and size of a stage. */
export function placed(point: WorkPoint, preset: LayoutPreset): WorkPoint {
  const base = LAYOUT.get(point.name)
  const spot = preset.points?.[point.name]
  const { rect: _r, facing: _f, size: _s, ...bare } = point
  void _r
  void _f
  void _s
  if (!spot) return base ? { ...bare, x: base.x, z: base.z, display_name: point.name } : point // a place made in the builder is on no preset: it stays as it was drawn
  return { ...bare, x: spot.x, z: spot.z, display_name: spot.name ?? point.name, ...(spot.rect ? { rect: spot.rect } : {}), ...(spot.facing ? { facing: spot.facing } : {}), ...(spot.size ? { size: spot.size } : {}) }
}

/** The work points of the structure on a preset, as data (no store): used by the seed, which builds a store from nothing. */
export const placeAll = (points: WorkPoint[], id: LayoutId = DEFAULT_LAYOUT): WorkPoint[] => points.map((p) => placed(p, LAYOUTS[id]))

/** The layout the work points are on now: the preset the last `applyLayout` or seed set. */
export const currentLayout = (store: Store): LayoutId => (store.counters.get(LAYOUT_KEY) === CODE.generic ? 'generic' : 'beach-please-2026')

/**
 * Puts the work points on a preset: positions, display names (the stage of the acts and the starting point of the transports follow the
 * new names, as they do for a rename), the zones of the sectors. Idempotent. What an organiser dragged or renamed before is replaced; what
 * they do after stays. Writes one journal event, and nothing at all when the store is already on the preset.
 */
export function applyLayout(store: Store, id: string, now: Date): Result<{ changed: number }> {
  if (!isLayoutId(id)) return { ok: false, errors: [{ code: 'LAYOUT_NOT_FOUND', message: `Dispunerea ${id} nu există.` }] }
  const preset = LAYOUTS[id]
  let changed = 0
  for (const point of [...store.workPoints.values()]) {
    const next = placed(point, preset)
    if (JSON.stringify(next) === JSON.stringify(point)) continue
    store.workPoints.set(point.id, next)
    changed++
    if (next.display_name !== point.display_name) {
      for (const s of [...store.slots.values()]) if (s.work_point_id === point.id) store.slots.set(s.id, { ...s, stage: next.display_name })
      for (const t of [...store.transports.values()]) if (t.from === point.display_name) store.transports.set(t.id, { ...t, from: next.display_name })
    }
  }
  const code = CODE[id]
  if (store.counters.get(LAYOUT_KEY) !== code) store.counters.set(LAYOUT_KEY, code)
  if (changed > 0) append(store, { type: 'layout.applied', actor: 'organizator:demo', subject: 'layout', data: { layout: id, changed }, synthetic: true }, now)
  return { ok: true, value: { changed } }
}

/**
 * Called by the seed after the structure is there: a store whose layout seed is older than the current one is put on the default preset
 * (a fresh store was built on it already). The version is written so this happens once and an organiser's later changes stay.
 */
export function upgradeLayout(store: Store, now: Date, fresh: boolean): void {
  if ((store.counters.get(LAYOUT_SEED_KEY) ?? 0) >= LAYOUT_SEED_VERSION) return
  if (!fresh) applyLayout(store, DEFAULT_LAYOUT, now)
  else store.counters.set(LAYOUT_KEY, CODE[DEFAULT_LAYOUT])
  store.counters.set(LAYOUT_SEED_KEY, LAYOUT_SEED_VERSION)
}

/** What is drawn around and inside the ground and is not a work point. Only decor: not clickable, no staff. */
export const DECOR_KINDS = ['sea', 'beach', 'boat', 'road', 'railway', 'station', 'crossing', 'parking', 'dropoff', 'heliport', 'bus_stop', 'camping', 'alley', 'roundabout', 'tent', 'booth', 'amusement', 'hype', 'ferris', 'tower', 'dome', 'court', 'hospital', 'vip', 'shop', 'medical', 'topup', 'atm', 'cable', 'town'] as const
export type DecorKind = (typeof DECOR_KINDS)[number]

export interface DecorItem {
  id: string
  kind: DecorKind
  label: string | null
  /** The middle of the thing (for a line, one point of it), in the layout square; may lie outside it. */
  x: number
  z: number
  /** An area's width and height, in layout units. */
  w?: number
  h?: number
  /** A line (road, railway, alley, cable): its points, as `[x, z]`. */
  path?: [number, number][]
  /** A line's width, or a roundabout's radius. */
  r?: number
  /** Rows of cars or tents in an area. */
  rows?: number
}

const area = (id: string, kind: DecorKind, label: string | null, x0: number, z0: number, x1: number, z1: number, rows?: number): DecorItem => ({ id, kind, label, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0, ...(rows ? { rows } : {}) })
const line = (id: string, kind: DecorKind, label: string | null, r: number, ...path: [number, number][]): DecorItem => ({ id, kind, label, x: path[0][0], z: path[0][1], path, r })
const dot = (id: string, kind: DecorKind, label: string | null, x: number, z: number, r?: number): DecorItem => ({ id, kind, label, x, z, ...(r ? { r } : {}) })

/**
 * The surroundings and the inner details of the 2026 ground, read off the organisers' public map and written down in
 * `research/53-bp-2026-harta-teren.md` (about two units of error). Drawn with our own shapes and colours, never with the map image.
 */
export const BEACH_DECOR: readonly DecorItem[] = [
  // outside the perimeter
  area('sea', 'sea', 'Marea Neagră', 104, -30, 150, 110),
  area('beach', 'beach', 'Plaja', 100, -30, 104, 110),
  dot('boat-1', 'boat', null, 107, 85),
  dot('boat-2', 'boat', null, 111, 88),
  line('dn39', 'road', 'DN 39', 5, [-74.5, -30], [-74.5, 110]),
  line('acces', 'road', null, 2.2, [-72, 8], [-5, 8], [2, 3]),
  { ...line('cale-ferata', 'railway', 'Calea ferată Costinești–Constanța', 3.5, [-3.7, -30], [-3.7, 110]) },
  dot('trecere', 'crossing', null, -4, 7),
  area('gara', 'station', 'Gara Costinești', -12, 96, -6, 104),
  area('parcare-mare', 'parking', 'Parcare', -70, -26, -12, -13, 3),
  area('parcare-mica', 'parking', 'Parcare mică', -70, -8, -52, 4, 2),
  dot('heliport', 'heliport', 'Heliport', -38, -4, 4),
  area('autobuze', 'bus_stop', 'Stația de autocare', -24, -9, -14, -1),
  area('drop-off', 'dropoff', 'Drop-off', -28, 2, -22, 6),
  area('camping', 'camping', 'Camping', 7, -26, 50, -5, 6),
  line('emil-costinescu', 'road', 'Str. Emil Costinescu', 1.6, [99, 47], [99, 70]),
  line('henri-coanda', 'road', 'Str. Henri Coandă', 2.4, [60, 103], [90, 103]),
  dot('costinesti', 'town', 'Costinești', 75, 109),
  // the two entrances
  area('corturi-nv', 'tent', 'Control', 10.5, 3, 13.5, 10),
  area('corturi-se', 'tent', 'Control', 84, 83, 88, 87),
  area('bilete', 'booth', 'Bilete', 90, 95, 95, 99),
  // paths and roundabouts inside
  line('promenada-nord', 'alley', null, 2.4, [25, 14], [72, 14]),
  // on foot: from the station along the east side of the railway to the north-west entrance, and from the street in the south to the south-east one
  line('pe-jos-gara', 'alley', null, 1.6, [-8, 100], [-1.2, 97], [-1.2, 12], [2, 1]),
  line('pe-jos-henri', 'alley', null, 1.6, [88, 103], [93, 99], [96, 93]),
  line('aleea-vest', 'alley', null, 2.4, [2, 1], [14, 20], [21, 34], [24, 57]),
  line('aleea-mediana', 'alley', null, 2.2, [10, 39], [45, 39]),
  line('aleea-sud', 'alley', null, 2.4, [45, 62], [86, 62]),
  line('promenada-est', 'alley', null, 2.4, [86, 30], [86, 70], [96, 93]),
  line('diagonala-1', 'alley', null, 2, [24, 57], [45, 62]),
  line('diagonala-2', 'alley', null, 2, [24, 57], [36, 45]),
  dot('sens-1', 'roundabout', null, 21, 34, 3),
  dot('sens-2', 'roundabout', null, 24, 57, 3),
  dot('sens-3', 'roundabout', null, 47, 38, 3),
  dot('sens-4', 'roundabout', null, 64, 52, 3),
  // experiences, sport, music
  area('amusement', 'amusement', 'Amusement Park', 22, 3, 35, 13),
  area('hype', 'hype', 'Hype Play', 69, 67, 82, 91),
  dot('dinner', 'dome', 'Dinner in the Sky', 16, 30, 2),
  dot('ferris', 'ferris', 'Roata', 26, 32),
  dot('lidl-tower', 'tower', 'Lidl Tower', 45, 52),
  line('cablu-turn', 'cable', null, 0.3, [45, 52], [34, 37]),
  line('cablu-ne', 'cable', null, 0.3, [79, 15], [94, 53]),
  dot('nibiru-teatru', 'dome', 'Nibiru Space Theatre', 70, 44, 6),
  dot('dom-1', 'dome', null, 54, 48, 3),
  dot('dom-2', 'dome', null, 62, 47, 3),
  dot('dom-se', 'dome', null, 87, 90, 4),
  area('baschet', 'court', 'Baschet', 39, 25, 43, 29),
  area('padel', 'court', 'Padel', 45, 26, 49, 30),
  area('roller', 'court', 'Roller Rink', 9, 37, 15, 43),
  dot('mitroi', 'dome', 'Domeniile Mitroi', 38, 13, 2),
  // services
  area('spital', 'hospital', 'Spital de campanie', 2.5, 31, 9, 42),
  area('vip-vest', 'vip', 'Zona VIP', 3.5, 45, 13, 70),
  dot('vip-nibiru-1', 'vip', 'VIP', 46, 78, 2),
  dot('vip-nibiru-2', 'vip', 'VIP', 64, 76, 2),
  area('lidl', 'shop', 'Magazin Lidl', 94, 25, 101, 33),
  dot('medical-1', 'medical', 'Medical', 82, 12),
  dot('medical-2', 'medical', 'Medical', 93, 72),
  dot('medical-3', 'medical', 'Medical', 93, 86),
  dot('medical-4', 'medical', 'Medical', 47, 58),
  dot('topup-1', 'topup', 'Top-up', 16, 4),
  dot('topup-2', 'topup', 'Top-up', 73, 17),
  dot('topup-3', 'topup', 'Top-up', 48, 59),
  dot('topup-4', 'topup', 'Top-up', 88, 67),
  dot('topup-5', 'topup', 'Top-up', 92, 36),
  dot('atm-1', 'atm', 'ATM', 25, 12),
  dot('atm-2', 'atm', 'ATM', 89, 75),
]

/** The decor a layout has: only the 2026 ground has any. */
export const decorOf = (id: LayoutId): readonly DecorItem[] => (id === 'beach-please-2026' ? BEACH_DECOR : [])
