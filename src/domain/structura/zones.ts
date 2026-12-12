import type { Store } from '../store'
import { BEACH_DECOR, currentLayout, type DecorItem } from './layouts'
import type { WorkPoint } from './types'
import { inPolygon } from './zone-geometry'

/** A named area of the ground with an outline: what can be hovered and selected on the map besides the work points. */
export interface Zone {
  /** For a sector, the id of its work point (it opens the same panel); for the rest `zona:` and a name. */
  id: string
  name: string
  /** What kind of area it is, in words: „Sector”, „Parcare”, „Camping”... */
  type: string
  /** The outline, as `[x, z]` points in the layout square (a zone outside the perimeter has points beyond it). */
  polygon: [number, number][]
  /** Inside the festival perimeter. */
  inside: boolean
  /** Facts the organisers made public, as plain labelled text with their source. Never a number the telemetry uses, never a live count. */
  public_facts: PublicFact[]
}

export interface PublicFact {
  label: string
  value: string
  source: string
}

const NOT_PUBLISHED: PublicFact = { label: 'Capacitate', value: 'nepublicată', source: 'organizatorii nu au anunțat-o' }

const PARKING_GUIDE: PublicFact = { label: 'Ce spune ghidul', value: 'parcare păzită, zone de parcare și zone de lăsare a pasagerilor (drop-off)', source: 'ghidul organizatorilor' }

/** What the organisers said in public about some of the zones. Nothing else is shown as a figure for them. */
export const PUBLIC_FACTS: Record<string, PublicFact[]> = {
  perimetru: [
    { label: 'Suprafață', value: 'aprox. 21 hectare', source: 'presă, 2026 (anunțat public)' },
    { label: 'Public anunțat pe zi', value: 'aprox. 150.000 (anunțat de organizatori)', source: 'TVR Info și Rador, iulie 2026; o altă sursă spune 30.000 până la 80.000' },
  ],
  camping: [
    { label: 'Operator', value: 'LUN.R CAMP', source: 'pagina publică de camping a organizatorilor' },
    { label: 'Distanța până la festival', value: 'la 200 m de punctul de acces în festival', source: 'pagina publică de camping a organizatorilor' },
    { label: 'Parcelă pentru cort propriu', value: '3×3 m', source: 'pagina publică de camping a organizatorilor' },
    { label: 'Loc pentru campervan', value: '4×8 m, cel mult 4 pasageri', source: 'pagina publică de camping a organizatorilor' },
    { label: 'Tipuri de cazare', value: 'cort pre-montat (2 pers.), glamping (2 sau 4 pers.), Squad Cabin (4), container (2 sau 4), Premium Studio (2), Tiny House (2 până la 4), container extensibil (4 până la 6)', source: 'pagina publică de camping a organizatorilor' },
    NOT_PUBLISHED,
  ],
  'parcare-mare': [PARKING_GUIDE, NOT_PUBLISHED],
  'parcare-mica': [PARKING_GUIDE, NOT_PUBLISHED],
  'drop-off': [PARKING_GUIDE, NOT_PUBLISHED],
  heliport: [NOT_PUBLISHED],
  autobuze: [{ label: 'Autobuze shuttle', value: 'peste 100 de autobuze', source: 'site-ul oficial' }, NOT_PUBLISHED],
}

export const ZONE_PREFIX = 'zona:'
export const isZoneId = (id: string): boolean => id.startsWith(ZONE_PREFIX)

const box = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** The outline of a decor item that is an area (a rectangle around its middle), or a small octagon for a round one. */
function outlineOf(d: DecorItem): [number, number][] {
  if (d.w && d.h) return box(d.x - d.w / 2, d.z - d.h / 2, d.x + d.w / 2, d.z + d.h / 2)
  const r = d.r ?? 4
  return Array.from({ length: 8 }, (_, i): [number, number] => [d.x + r * Math.cos((i / 8) * Math.PI * 2), d.z + r * Math.sin((i / 8) * Math.PI * 2)])
}

/** The zones of the 2026 ground that come from the decor, with the name and the type they are shown with. */
const FROM_DECOR: { id: string; decor: string; name?: string; type: string }[] = [
  { id: 'vip-vest', decor: 'vip-vest', name: 'Zona VIP vest', type: 'Zonă VIP' },
  { id: 'hype-play', decor: 'hype', name: 'Hype Play', type: 'Zonă de joacă' },
  { id: 'amusement', decor: 'amusement', name: 'Amusement Park', type: 'Parc de distracții' },
  { id: 'spital', decor: 'spital', name: 'Spital de campanie', type: 'Spital de campanie' },
  { id: 'camping', decor: 'camping', name: 'Camping', type: 'Camping' },
  { id: 'parcare-mare', decor: 'parcare-mare', name: 'Parcare mare', type: 'Parcare' },
  { id: 'parcare-mica', decor: 'parcare-mica', name: 'Parcare mică', type: 'Parcare' },
  { id: 'autobuze', decor: 'autobuze', name: 'Stația de autocare', type: 'Stație de autocare' },
  { id: 'drop-off', decor: 'drop-off', name: 'Drop-off', type: 'Drop-off' },
  { id: 'heliport', decor: 'heliport', name: 'Heliport', type: 'Heliport' },
]

/** Where the Food Corner areas stand on the sheet: the north row and the middle block. */
const FOOD: { id: string; name: string; polygon: [number, number][] }[] = [
  { id: 'food-nord', name: 'Food Corner nord', polygon: box(42, 9.5, 71, 15) },
  { id: 'food-centru', name: 'Food Corner centru', polygon: box(50, 21, 71, 32) },
]

/** The perimeter of the festival, as the map draws it. */
export const PERIMETER: [number, number][] = box(0, 0, 100, 100)

/**
 * The zones of the layout a store is on: the perimeter, the four crowd sectors (from the zones the sectors have), the Food Corner areas and,
 * on the 2026 ground, the zones the decor describes. A store on the generic layout has the perimeter and the sectors it has a zone for.
 */
export function zonesOf(store: Store): Zone[] {
  const out: Zone[] = [{ id: `${ZONE_PREFIX}perimetru`, name: 'Perimetrul festivalului', type: 'Perimetru', polygon: PERIMETER, inside: true, public_facts: PUBLIC_FACTS.perimetru }]
  for (const w of [...store.workPoints.values()].filter((p) => p.kind === 'sector' && p.rect).sort((a, b) => a.id.localeCompare(b.id))) {
    const r = w.rect as NonNullable<WorkPoint['rect']>
    out.push({ id: w.id, name: w.display_name, type: 'Sector', polygon: box(r.x0, r.z0, r.x1, r.z1), inside: true, public_facts: [] })
  }
  if (currentLayout(store) !== 'beach-please-2026') return out
  for (const f of FOOD) out.push({ id: `${ZONE_PREFIX}${f.id}`, name: f.name, type: 'Zonă de mâncare', polygon: f.polygon, inside: true, public_facts: [] })
  const byId = new Map(BEACH_DECOR.map((d) => [d.id, d]))
  for (const z of FROM_DECOR) {
    const d = byId.get(z.decor)
    if (!d) continue
    const polygon = outlineOf(d)
    out.push({ id: `${ZONE_PREFIX}${z.id}`, name: z.name ?? d.label ?? z.id, type: z.type, polygon, inside: polygon.every(([x, zz]) => x >= 0 && x <= 100 && zz >= 0 && zz <= 100), public_facts: PUBLIC_FACTS[z.id] ?? [] })
  }
  return out
}

export { inPolygon }

/** The work points that stand inside a zone: for the perimeter all of them, for a sector its own and the ones inside its zone. */
export function workPointsIn(store: Store, zone: Zone): WorkPoint[] {
  const all = [...store.workPoints.values()]
  if (zone.id === `${ZONE_PREFIX}perimetru`) return all
  const own = store.workPoints.get(zone.id)
  return [...(own ? [own] : []), ...all.filter((w) => w.kind !== 'sector' && inPolygon(w.x, w.z, zone.polygon))]
}

export interface FenceSegment {
  x0: number
  z0: number
  x1: number
  z1: number
  /** `main` along the perimeter, `light` around the smaller areas. */
  tone: 'main' | 'light'
}

/** The entrances, where the perimeter fence has an opening. */
export const ENTRANCES: [number, number][] = [[2, 1], [96, 93]]
const OPENING = 5

const along = (a: [number, number], b: [number, number], tone: FenceSegment['tone'], gaps: [number, number][]): FenceSegment[] => {
  // cut the edge into short pieces and leave out the pieces that fall in an opening
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(len / 3))
  const out: FenceSegment[] = []
  for (let i = 0; i < n; i++) {
    const t0 = i / n
    const t1 = (i + 1) / n
    const p0: [number, number] = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0]
    const p1: [number, number] = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]
    const mid: [number, number] = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]
    if (gaps.some((g) => Math.hypot(g[0] - mid[0], g[1] - mid[1]) < OPENING)) continue
    out.push({ x0: p0[0], z0: p0[1], x1: p1[0], z1: p1[1], tone })
  }
  return out
}

const ring = (polygon: readonly [number, number][], tone: FenceSegment['tone'], gaps: [number, number][]): FenceSegment[] => polygon.flatMap((p, i) => along(p, polygon[(i + 1) % polygon.length], tone, gaps))

/** Half a stage's width, in layout units, for the fence behind it (the four stages of the programme). */
const STAGE_HALF: Record<NonNullable<WorkPoint['size']>, number> = { mare: 9, medie: 6, acoperita: 5, platforma: 3 }
/** The side behind a stage: the opposite of the side it faces, as a step in the layout (x, z). */
const BEHIND: Record<NonNullable<WorkPoint['facing']>, [number, number]> = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0], sw: [0.57, -0.82] }

/**
 * The fences of the 2026 ground: the perimeter with an opening at each of the two entrances, lighter ones around VIP west, the field hospital,
 * the camping and both car parks, and one behind each of the four stages of the programme (the backstage side). Empty on another layout.
 */
export function fencesOf(store: Store): FenceSegment[] {
  if (currentLayout(store) !== 'beach-please-2026') return []
  const zones = new Map(zonesOf(store).map((z) => [z.id, z]))
  const out = ring(PERIMETER, 'main', ENTRANCES)
  for (const id of ['vip-vest', 'spital', 'camping', 'parcare-mare', 'parcare-mica']) {
    const z = zones.get(`${ZONE_PREFIX}${id}`)
    if (z) out.push(...ring(z.polygon, 'light', []))
  }
  for (const id of ['scena-1', 'scena-2', 'scena-3', 'scena-4']) {
    const s = store.workPoints.get(id)
    if (!s || !s.facing || !s.size) continue
    const [bx, bz] = BEHIND[s.facing]
    const half = STAGE_HALF[s.size]
    const cx = s.x + bx * (half * 0.6 + 2)
    const cz = s.z + bz * (half * 0.6 + 2)
    // along the stage's width: perpendicular to where it faces
    const px = -bz
    const pz = bx
    out.push(...along([cx - px * half, cz - pz * half], [cx + px * half, cz + pz * half], 'light', []))
  }
  return out
}
