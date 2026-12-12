import type { MapData } from './map-data'
import type { WorkPointKind } from './types'

/** The definite form of the kind's own word, when a display name still starts with it: „Sector 1” is „Sectorul 1”. */
const DEFINITE: Record<WorkPointKind, [string, string] | null> = {
  central: null,
  scena: ['Scenă', 'Scena'],
  sector: ['Sector', 'Sectorul'],
  poarta: ['Poartă', 'Poarta'],
  bar: ['Bar', 'Barul'],
  stand: ['Stand', 'Standul'],
  bloc_sanitar: ['Bloc sanitar', 'Blocul sanitar'],
  magazin: ['Magazin', 'Magazinul'],
  punct_info: ['Punct info', 'Punctul info'],
}

/** „în Sectorul 1”: the work point as it goes after „în” or „la”. A name the organiser chose is left as it is. */
export function inPlace(displayName: string, kind: WorkPointKind): string {
  const pair = DEFINITE[kind]
  if (pair && displayName.startsWith(`${pair[0]} `)) return `${pair[1]}${displayName.slice(pair[0].length)}`
  return displayName
}

/** The line at the side of the map for the department that is picked: „Curățenie: 4 în Sectorul 1, 3 în Sectorul 2”. Null when none is picked. */
export function departmentLine(data: MapData): string | null {
  if (!data.department_id) return null
  const name = data.department_name ?? data.department_id
  if (data.by_work_point.length === 0) return `${name}: nimeni pe teren acum.`
  const kind = new Map(data.work_points.map((w) => [w.id, w.kind]))
  const parts = data.by_work_point.map((r) => `${r.count} ${inPlace(r.display_name, kind.get(r.work_point_id) ?? 'central')}`.replace(/^(\d+) /, '$1 în '))
  return `${name}: ${parts.join(', ')}.`
}

/** The colour of a department's people on the map: the same department is the same colour everywhere. */
export const departmentHue = (code: string): number => (Number(code) * 47) % 360
