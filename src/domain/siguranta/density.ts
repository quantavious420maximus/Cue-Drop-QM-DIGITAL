import type { SectorTelemetry, Telemetry } from '../control/types'
import type { Store } from '../store'
import type { Result } from '../structura/types'
import { append } from '../journal'
import { M2_PER_UNIT2, USABLE_SHARE } from './constants'
import { patchSiguranta, sigurantaState } from './state'
import { STEPS, type DensityThresholds, type Step } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** The defaults, persons per m² of usable area. Demo values (the real ones are the safety officer's): about 84, 89 and 96 percent (a calm evening sits at 70 to 80 percent, so it raises nothing) of the simulated sector capacity. */
export const DEFAULT_THRESHOLDS: Readonly<Record<Step, number>> = { atentie: 1.8, actiune: 1.9, oprire: 2.05 }

/** The bounds the organiser may move each step within, and the least gap between two steps. A density of 4 persons per m² is the figure crowd guides treat as the limit of safe standing, so no step goes above it. */
export const BOUNDS: Readonly<Record<Step, { min: number; max: number }>> = {
  atentie: { min: 0.5, max: 3 },
  actiune: { min: 0.75, max: 3.5 },
  oprire: { min: 1, max: 4 },
}
export const MIN_GAP = 0.1

export const STEP_LABEL: Record<Step, string> = { atentie: 'Atenție', actiune: 'Acțiune', oprire: 'Oprire intrări' }

/** What each step means in practice: the procedure text and the action it recommends. Demo texts, to be replaced by the event's own procedure. */
export const STEP_PROCEDURE: Record<Step, { procedure: string; recommended: string }> = {
  atentie: {
    procedure: 'Crowd management urmărește sectorul din minut în minut și pregătește oamenii cei mai apropiați. Nu se schimbă nimic pentru public.',
    recommended: 'Pune echipa cea mai apropiată în așteptare lângă sector și verifică culoarele de ieșire.',
  },
  actiune: {
    procedure: 'Se reduce intrarea publicului în sector: echipa se mută la marginea lui, se face un anunț pe ecrane și de la scenă, se deschide un culoar de scurgere.',
    recommended: 'Trimite echipa la sector, anunță publicul să nu mai înainteze și deschide un culoar.',
  },
  oprire: {
    procedure: 'Se opresc intrările în sector și, dacă densitatea nu scade, responsabilul de siguranță hotărăște dacă se oprește programul sau se evacuează o parte din sector.',
    recommended: 'Oprește intrările în sector, cere confirmarea responsabilului de siguranță și pregătește planul „Evacuare” pentru zonă.',
  },
}

export const effectiveThresholds = (store: Store): Record<Step, number> => {
  const t = sigurantaState(store).thresholds
  return t ? { atentie: t.atentie, actiune: t.actiune, oprire: t.oprire } : { ...DEFAULT_THRESHOLDS }
}

/** Checks a set of thresholds: each inside its bounds and the steps in order with a gap. */
export function checkThresholds(v: Record<Step, number>): Result<Record<Step, number>> {
  for (const s of STEPS) {
    const n = v[s]
    if (typeof n !== 'number' || !Number.isFinite(n)) return fail('BAD_THRESHOLD', `Pragul „${STEP_LABEL[s]}” trebuie să fie un număr.`)
    const b = BOUNDS[s]
    if (n < b.min || n > b.max) return fail('THRESHOLD_OUT_OF_BOUNDS', `Pragul „${STEP_LABEL[s]}” poate fi între ${String(b.min).replace('.', ',')} și ${String(b.max).replace('.', ',')} persoane pe m².`)
  }
  if (v.actiune < v.atentie + MIN_GAP - 1e-9 || v.oprire < v.actiune + MIN_GAP - 1e-9) return fail('THRESHOLDS_NOT_IN_ORDER', 'Treptele trebuie să crească: atenție, apoi acțiune, apoi oprire intrări, cu cel puțin 0,1 între ele.')
  return { ok: true, value: { atentie: round2(v.atentie), actiune: round2(v.actiune), oprire: round2(v.oprire) } }
}

const round2 = (n: number): number => Math.round(n * 100) / 100

/** The organiser sets the thresholds; the old ones are in the journal. */
export function setThresholds(store: Store, v: Record<Step, number>, by: string, now: Date): Result<DensityThresholds> {
  const checked = checkThresholds(v)
  if (!checked.ok) return checked
  const before = effectiveThresholds(store)
  const next: DensityThresholds = { ...checked.value, edited_by: by, edited_at: now.toISOString() }
  patchSiguranta(store, { thresholds: next })
  append(store, { type: 'siguranta.thresholds', actor: null, subject: 'siguranta:praguri', data: { by, before, after: checked.value, label: 'Praguri de densitate schimbate' }, synthetic: true }, now)
  return { ok: true, value: next }
}

export function resetThresholds(store: Store, by: string, now: Date): void {
  patchSiguranta(store, { thresholds: null })
  append(store, { type: 'siguranta.thresholds', actor: null, subject: 'siguranta:praguri', data: { by, after: DEFAULT_THRESHOLDS, label: 'Praguri de densitate puse înapoi pe valorile de pornire' }, synthetic: true }, now)
}

/** The area of a sector in m², from its zone on the layout: an estimate, always (the map is not to scale), with the usable part where people can stand. */
export function sectorArea(store: Store, sectorId: string): { m2: number; usable_m2: number; estimated: true } | null {
  const r = store.workPoints.get(sectorId)?.rect
  if (!r) return null
  const m2 = (r.x1 - r.x0) * (r.z1 - r.z0) * M2_PER_UNIT2
  return { m2: Math.round(m2), usable_m2: Math.round(m2 * USABLE_SHARE), estimated: true }
}

export const densityOf = (people: number, usableM2: number): number => (usableM2 > 0 ? people / usableM2 : 0)

/** The step a density has reached: 0 none, 1 atenție, 2 acțiune, 3 oprire intrări. */
export function stepOf(density: number, th: Record<Step, number>): 0 | 1 | 2 | 3 {
  return density >= th.oprire ? 3 : density >= th.actiune ? 2 : density >= th.atentie ? 1 : 0
}

export interface DensityRow {
  id: string
  name: string
  people: number
  area_m2: number
  usable_m2: number
  /** The area comes from the layout and the scale is an estimate. */
  area_estimated: true
  density: number
  step: 0 | 1 | 2 | 3
  step_label: string | null
  procedure: string | null
  recommended: string | null
}

export function densityRow(store: Store, s: Pick<SectorTelemetry, 'id' | 'people'>, th = effectiveThresholds(store)): DensityRow | null {
  const area = sectorArea(store, s.id)
  if (!area) return null
  const density = densityOf(s.people, area.usable_m2)
  const step = stepOf(density, th)
  const key = STEPS[step - 1]
  return {
    id: s.id,
    name: store.workPoints.get(s.id)?.display_name ?? s.id,
    people: s.people,
    area_m2: area.m2,
    usable_m2: area.usable_m2,
    area_estimated: true,
    density: Math.round(density * 100) / 100,
    step,
    step_label: key ? STEP_LABEL[key] : null,
    procedure: key ? STEP_PROCEDURE[key].procedure : null,
    recommended: key ? STEP_PROCEDURE[key].recommended : null,
  }
}

export const densityRows = (store: Store, t: Pick<Telemetry, 'sectors'>): DensityRow[] => t.sectors.map((s) => densityRow(store, s)).filter((r): r is DensityRow => r !== null)

/** The fill (0 to 1 of the sector's capacity) at which a step is reached: for the forecast, which speaks in fill. Null when the sector has no zone. */
export function fillAtStep(store: Store, sector: Pick<SectorTelemetry, 'id' | 'capacity'>, step: Step, th = effectiveThresholds(store)): number | null {
  const area = sectorArea(store, sector.id)
  return area && sector.capacity > 0 ? (th[step] * area.usable_m2) / sector.capacity : null
}

/** The density a fill stands for. */
export function densityAtFill(store: Store, sector: Pick<SectorTelemetry, 'id' | 'capacity'>, fill: number): number | null {
  const area = sectorArea(store, sector.id)
  return area ? densityOf(fill * sector.capacity, area.usable_m2) : null
}

const comma = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',')
export const densityText = (n: number): string => `${comma(n)} persoane pe m²`

/** The severity (0 to 3) a sector's density gives at one moment: the step it has reached. Same scale as an issue's. */
export function densitySeverity(store: Store, t: Pick<Telemetry, 'sectors'>, sectorId: string): 0 | 1 | 2 | 3 {
  const s = t.sectors.find((x) => x.id === sectorId)
  return s ? (densityRow(store, s)?.step ?? 0) : 0
}
