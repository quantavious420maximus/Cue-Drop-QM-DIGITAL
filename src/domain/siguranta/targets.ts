import { sectorOf } from '../control/ground'
import type { Store } from '../store'

export const WHOLE_SITE = 'toata-incinta'

export interface EvacuationTarget {
  id: string
  label: string
  group: 'incinta' | 'sector' | 'scena'
}

/** What an evacuation may be asked for: the whole site, a sector, or a stage (which stands for the sector it is in). */
export function evacuationTargets(store: Store): EvacuationTarget[] {
  const sectors = [...store.workPoints.values()].filter((w) => w.kind === 'sector' && w.rect).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const stages = [...store.workPoints.values()].filter((w) => w.kind === 'scena').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  return [
    { id: WHOLE_SITE, label: 'Toată incinta', group: 'incinta' },
    ...sectors.map((s) => ({ id: s.id, label: s.display_name, group: 'sector' as const })),
    ...stages.map((s) => ({ id: s.id, label: `Sectorul scenei ${s.display_name}`, group: 'scena' as const })),
  ]
}

/** The sectors an evacuation target empties: all of them, one sector, or the sector a stage stands in. Empty when the target is unknown. */
export function sectorsOfTarget(store: Store, target: string): { zone: string; sector_ids: string[]; whole_site: boolean } | null {
  const sectors = [...store.workPoints.values()].filter((w) => w.kind === 'sector' && w.rect)
  if (target === WHOLE_SITE) return { zone: 'Toată incinta', sector_ids: sectors.map((s) => s.id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })), whole_site: true }
  const point = store.workPoints.get(target)
  if (!point) return null
  if (point.kind === 'sector' && point.rect) return { zone: point.display_name, sector_ids: [point.id], whole_site: false }
  if (point.kind === 'scena') {
    const s = sectorOf(store, point.id)
    return s?.rect ? { zone: `${s.display_name} (sectorul scenei ${point.display_name})`, sector_ids: [s.id], whole_site: false } : null
  }
  return null
}
