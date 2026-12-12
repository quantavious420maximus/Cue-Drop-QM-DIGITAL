import { unit } from '../control/curves'
import { telemetryAt } from '../control/telemetry'
import type { Telemetry } from '../control/types'
import type { Store } from '../store'
import { currentLayout, decorOf } from '../structura/layouts'
import type { WorkPoint } from '../structura/types'
import { zonesOf } from '../structura/zones'

/**
 * SIMULATED cameras. No picture exists: every observation is worked out, deterministically, from the model that already drives the map
 * (the density of a sector, the queue of a gate, the audience of a stage, the state of a sanitary block) at the instant asked. The same
 * question at the same simulated moment always gives the same answer. Only counts, density and patterns: never a person.
 */

export const CAMERA_TAG_RO = 'cameră simulată'
export const CAMERA_TAG_EN = 'simulated camera'

export interface Camera {
  /** `C-01` and so on, in the order of the registry. */
  id: string
  name: string
  /** The place it covers: a work point id, a zone id, or `alee:<decor id>`. */
  place_id: string
  place_name: string
  kind: string
  /** Where it stands, on the same 0 to 100 square as the map. */
  x: number
  z: number
  /** Degrees, 0 = looking towards the top of the map, clockwise. */
  direction: number
  fov: number
  /** How far it sees, in map units. */
  range: number
  /** What it sees: taken from the map where the map has them, a small demo set where it has none. */
  landmarks: string[]
  simulated: true
}

const LANDMARKS: Record<string, string[]> = {
  poarta: ['bariera de intrare', 'balustrada de coadă', 'gardul'],
  scena: ['barierele din fața scenei', 'turnul de sunet', 'rampa pentru accesibilitate'],
  bar: ['tejgheaua barului', 'balustrada de coadă', 'coșul de gunoi'],
  stand: ['tejgheaua standului', 'balustrada de coadă', 'coșul de gunoi'],
  bloc_sanitar: ['intrarea blocului sanitar', 'coșul de gunoi', 'gardul'],
  punct_info: ['tejgheaua de informații', 'panoul cu harta'],
  magazin: ['casa de marcat', 'intrarea magazinului'],
  sector: ['culoarul principal', 'punctul sanitar', 'stâlpul cu steag'],
  central: ['intrarea clădirii de comandă'],
  zona: ['intrarea în zonă', 'gardul', 'coșul de gunoi'],
  alee: ['marginea aleii', 'coșul de gunoi', 'panoul de orientare'],
}
const LANDMARKS_EN: Record<string, string> = {
  'bariera de intrare': 'the entrance barrier', 'balustrada de coadă': 'the queue rail', gardul: 'the fence', 'barierele din fața scenei': 'the barriers in front of the stage', 'turnul de sunet': 'the sound tower', 'rampa pentru accesibilitate': 'the accessibility ramp', 'tejgheaua barului': 'the bar counter', 'coșul de gunoi': 'the waste bin', 'tejgheaua standului': 'the stand counter', 'intrarea blocului sanitar': 'the entrance of the sanitary block', 'tejgheaua de informații': 'the information desk', 'panoul cu harta': 'the map board', 'casa de marcat': 'the till', 'intrarea magazinului': 'the shop entrance', 'culoarul principal': 'the main walkway', 'punctul sanitar': 'the first-aid point', 'stâlpul cu steag': 'the flag pole', 'intrarea clădirii de comandă': 'the entrance of the command building', 'intrarea în zonă': 'the entrance of the zone', 'marginea aleii': 'the edge of the alley', 'panoul de orientare': 'the orientation board',
}
export const landmarkName = (ro: string, lang: 'ro' | 'en'): string => (lang === 'en' ? (LANDMARKS_EN[ro] ?? ro) : ro)

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/** The cameras: one for each work point, one for each other area, one for each main alley. Built from the map data, in a fixed order, so ids never move. */
export function cameraRegistry(store: Store): Camera[] {
  const out: Omit<Camera, 'id' | 'name'>[] = []
  const points = [...store.workPoints.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const aim = (w: { x: number; z: number }): { x: number; z: number; direction: number } => {
    // stands a few units away, looking back at the place
    const angle = unit(`${w.x}:${w.z}`, 31) * Math.PI * 2
    const x = clamp(w.x + Math.cos(angle) * 4, 1, 99)
    const z = clamp(w.z + Math.sin(angle) * 4, 1, 99)
    const direction = (Math.round((Math.atan2(w.x - x, -(w.z - z)) * 180) / Math.PI) + 360) % 360
    return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, direction }
  }
  for (const w of points as WorkPoint[]) out.push({ place_id: w.id, place_name: w.display_name, kind: w.kind, ...aim(w), fov: w.kind === 'scena' || w.kind === 'sector' ? 100 : 80, range: w.kind === 'sector' ? 22 : 12, landmarks: LANDMARKS[w.kind] ?? LANDMARKS.zona, simulated: true })
  for (const z of zonesOf(store)) {
    if (store.workPoints.has(z.id) || z.id.endsWith('perimetru') || z.polygon.length === 0) continue
    const c = { x: z.polygon.reduce((n, q) => n + q[0], 0) / z.polygon.length, z: z.polygon.reduce((n, q) => n + q[1], 0) / z.polygon.length }
    out.push({ place_id: z.id, place_name: z.name, kind: 'zona', ...aim(c), fov: 100, range: 16, landmarks: LANDMARKS.zona, simulated: true })
  }
  for (const d of decorOf(currentLayout(store)).filter((x) => x.kind === 'alley' && x.path && x.path.length > 1)) {
    const path = d.path as [number, number][]
    const mid = path[Math.floor(path.length / 2)]
    out.push({ place_id: `alee:${d.id}`, place_name: d.label ?? `Aleea ${d.id}`, kind: 'alee', ...aim({ x: mid[0], z: mid[1] }), fov: 70, range: 14, landmarks: LANDMARKS.alee, simulated: true })
  }
  return out.map((c, i) => ({ ...c, id: `C-${String(i + 1).padStart(2, '0')}`, name: `Camera ${String(i + 1).padStart(2, '0')}, ${c.place_name}` }))
}

export const camerasOf = (store: Store, placeId: string): Camera[] => cameraRegistry(store).filter((c) => c.place_id === placeId)

export const PATTERNS = ['sparse', 'stream', 'queue', 'concentric', 'blocked'] as const
export type Pattern = (typeof PATTERNS)[number]

export interface Observation {
  camera: Camera
  at: string
  pattern: Pattern
  /** 0 to 1, the same figure the map shows for the place (sector fill, gate queue against its high threshold, stage audience against its capacity). */
  density: number
  estimate: { value: number; low: number; high: number }
  trend: 'rising' | 'steady' | 'falling'
  /** Where in the view people gather. */
  landmark: string
  /** Above the place's threshold (the same one the problems use: 85% of a sector, a queue of 400 at a gate). */
  above_threshold: boolean
  /** Close to it (70% of the threshold) without being over. */
  near_threshold: boolean
  /** The picture of the density inside the field of view: a small grid of 0 to 1, row by row, drawn from the model. */
  sketch: number[][]
}

const STAGE_CAPACITY: Record<string, number> = { 'scena-1': 34_000, 'scena-2': 14_000, 'scena-3': 26_000, 'scena-4': 6_000, 'scena-5': 3_000, 'scena-6': 3_000 }
const GATE_HIGH = 400
const SECTOR_HIGH = 0.85

/** The sector whose area holds the place, else the nearest one: the crowd around a bar or a block is the crowd of its sector. */
function sectorAround(store: Store, t: Telemetry, x: number, z: number): { fill: number; people: number } {
  let best: { id: string; d: number } | null = null
  for (const s of store.workPoints.values()) {
    if (s.kind !== 'sector') continue
    const inside = s.rect && x >= s.rect.x0 && x <= s.rect.x1 && z >= s.rect.z0 && z <= s.rect.z1
    const d = inside ? -1 : Math.hypot(s.x - x, s.z - z)
    if (!best || d < best.d) best = { id: s.id, d }
  }
  const row = best ? t.sectors.find((r) => r.id === best!.id) : undefined
  return { fill: row?.fill ?? 0, people: row?.people ?? 0 }
}

/** The density figure of a camera's place at one telemetry, and what it is made of. */
function figures(store: Store, cam: Camera, t: Telemetry): { density: number; people: number; queue: number; blocked: boolean } {
  const gate = t.gates.find((g) => g.id === cam.place_id)
  if (gate) return { density: clamp(gate.queue / (GATE_HIGH / SECTOR_HIGH), 0, 1), people: gate.queue, queue: gate.queue, blocked: false }
  const stage = t.stages.find((s) => s.id === cam.place_id)
  if (stage) {
    const cap = STAGE_CAPACITY[stage.id] ?? 10_000
    return { density: clamp(stage.audience / cap, 0, 1), people: stage.audience, queue: 0, blocked: false }
  }
  const sector = t.sectors.find((s) => s.id === cam.place_id)
  if (sector) return { density: sector.fill, people: sector.people, queue: 0, blocked: false }
  const block = t.sanitary.find((b) => b.id === cam.place_id)
  const around = sectorAround(store, t, cam.x, cam.z)
  // a place inside a sector sees a slice of that sector's crowd: the same fill, a small slice of its people
  const slice = Math.round(around.fill * (cam.kind === 'bar' || cam.kind === 'stand' ? 140 : cam.kind === 'bloc_sanitar' ? 110 : 160))
  // a block the model calls crowded is crowded here too: the camera agrees with the state the map shows
  const crowded = block?.status === 'aglomerat'
  return { density: crowded ? Math.max(around.fill, 0.9) : around.fill, people: crowded ? Math.max(slice, 95) : slice, queue: cam.kind === 'bar' || cam.kind === 'stand' ? Math.round(around.fill * 60) : 0, blocked: block?.status === 'indisponibil' }
}

const BUCKET_MS = 5 * 60_000

/** What a camera sees at an instant. Pure and deterministic: nothing here is drawn at random. */
export function observe(store: Store, cam: Camera, at: Date): Observation {
  const t = telemetryAt(store, at)
  const before = telemetryAt(store, new Date(at.getTime() - 5 * 60_000))
  const f = figures(store, cam, t)
  const prev = figures(store, cam, before)
  const trend: Observation['trend'] = f.density - prev.density > 0.03 ? 'rising' : f.density - prev.density < -0.03 ? 'falling' : 'steady'
  const bucket = Math.floor(at.getTime() / BUCKET_MS)
  const pick = unit(`${cam.id}:${bucket}`, 7)
  const marks = cam.landmarks
  let pattern: Pattern
  let landmark = marks[Math.floor(unit(`${cam.id}:lm`, 11) * marks.length)]
  if (f.blocked) {
    pattern = 'blocked'
    landmark = marks[0]
  } else if (cam.kind === 'poarta' || cam.kind === 'bar' || cam.kind === 'stand') {
    pattern = f.queue >= 20 ? 'queue' : f.density > 0.45 ? 'stream' : 'sparse'
    if (pattern === 'queue') landmark = marks.find((m) => m.includes('coadă')) ?? marks[0]
  } else if (cam.kind === 'scena') {
    pattern = f.density > 0.6 ? 'concentric' : f.density > 0.25 ? 'stream' : 'sparse'
    landmark = marks[0]
  } else if (cam.kind === 'alee') {
    pattern = f.density > 0.8 ? 'blocked' : f.density > 0.45 ? 'stream' : 'sparse'
  } else {
    pattern = f.density > 0.7 ? (pick > 0.5 ? 'concentric' : 'blocked') : f.density > 0.4 ? 'stream' : 'sparse'
  }
  const value = Math.max(0, Math.round(f.people))
  const margin = Math.max(1, Math.round(value * 0.15))
  const high = cam.kind === 'poarta' ? f.queue >= GATE_HIGH : f.density >= SECTOR_HIGH
  const nearHigh = !high && f.density >= SECTOR_HIGH * 0.8
  return { camera: cam, at: at.toISOString(), pattern, density: Math.round(f.density * 100) / 100, estimate: { value, low: Math.max(0, value - margin), high: value + margin }, trend, landmark, above_threshold: high || f.blocked, near_threshold: nearHigh, sketch: sketchOf(cam, f.density, pattern, bucket) }
}

/** A 7 by 7 grid of the density inside the view: concentric around the landmark, along a line for a queue or a stream, thin when sparse. A drawing of the model, not a picture. */
function sketchOf(cam: Camera, density: number, pattern: Pattern, bucket: number): number[][] {
  const n = 7
  const cx = 2 + Math.floor(unit(`${cam.id}:cx`, 5) * 3)
  const cz = 2 + Math.floor(unit(`${cam.id}:cz`, 6) * 3)
  const grid: number[][] = []
  for (let r = 0; r < n; r++) {
    const row: number[] = []
    for (let c = 0; c < n; c++) {
      const d = Math.hypot(c - cx, r - cz)
      let v: number
      if (pattern === 'concentric') v = Math.max(0, 1 - d / 4.2)
      else if (pattern === 'queue') v = r === Math.min(n - 1, cz) && c <= cx + 3 ? 1 - c / 10 : 0.08
      else if (pattern === 'blocked') v = Math.abs(c - 3) <= 1 ? 1 : 0.2
      else if (pattern === 'stream') v = Math.abs(r - 3) <= 1 ? 0.7 : 0.15
      else v = 0.1 + 0.1 * unit(`${cam.id}:${bucket}:${r}:${c}`, 3)
      row.push(Math.round(clamp(v * (0.35 + density), 0, 1) * 100) / 100)
    }
    grid.push(grid.length ? row : row)
  }
  return grid
}

export type ProposalKind = 'send_crowd' | 'send_stewards' | 'open_passage' | 'announce' | 'restock' | 'first_aid' | 'nothing'

export interface Proposal {
  kind: ProposalKind
  /** The tool that carries it out, with its input (through the order path, so people are seen moving on the map). Null for „nothing”. */
  tool: string | null
  input: Record<string, unknown>
}

/** The one thing worth proposing for what is seen, chosen from what the app can really do. Null when nothing is wrong: then nothing is proposed. */
export function proposalFor(o: Observation): Proposal | null {
  const place = o.camera.place_id
  const kind = o.camera.kind
  if (!o.above_threshold && !o.near_threshold) return null
  if (!o.above_threshold && o.trend !== 'rising') return null
  if (o.pattern === 'blocked') return { kind: 'send_stewards', tool: 'send_people', input: { place, count: 3, department: 'crowd management', purpose: 'să deblocheze trecerea' } }
  if (kind === 'scena' && o.density >= 0.95) return { kind: 'first_aid', tool: 'send_people', input: { place, count: 2, department: 'medical', purpose: 'prezență medicală la public dens' } }
  if (kind === 'sector' && o.above_threshold) return { kind: 'open_passage', tool: 'passage', input: { place, action: 'open' } }
  if (kind === 'poarta') return { kind: 'send_stewards', tool: 'send_people', input: { place, count: 3, department: 'crowd management', purpose: 'să ordoneze coada' } }
  if (kind === 'bar' || kind === 'stand') return { kind: 'restock', tool: 'send_people', input: { place, count: 2, department: 'baruri', purpose: 'să servească mai repede coada' } }
  return { kind: 'send_crowd', tool: 'send_people', input: { place, count: 4, department: 'crowd management', purpose: 'să degajeze oamenii' } }
}

/** The camera that sees a place best: the registry's own camera of that place. */
export const bestCamera = (store: Store, placeId: string): Camera | null => camerasOf(store, placeId)[0] ?? null
