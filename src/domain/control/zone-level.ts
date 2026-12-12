import type { Store } from '../store'
import { type Zone, ZONE_PREFIX, workPointsIn, zonesOf } from '../structura/zones'
import type { WorkPoint } from '../structura/types'
import { zoneOfPlace, zoneParamOf } from '../structura/zone-geometry'
import { isAll, type Scope } from './scope'

/** The perimeter is the festival itself, not a zone one enters: it is the first level of the drill-in. */
const PERIMETER_ID = `${ZONE_PREFIX}perimetru`

export { zoneParamOf }

/** The zone an address names (`camping`, `zona:camping` or `sector-1`), or null for an unknown name and for the perimeter. */
export function zoneByParam(store: Store, param: string | null | undefined): Zone | null {
  const p = (param ?? '').trim()
  if (p === '') return null
  const zone = zonesOf(store).find((z) => z.id === p || z.id === `${ZONE_PREFIX}${p}`)
  return zone && zone.id !== PERIMETER_ID ? zone : null
}

/** The ids of the work points inside a zone, sorted. */
export const placesOf = (store: Store, zone: Zone): string[] => workPointsIn(store, zone).map((w) => w.id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

/**
 * Whether a session may enter a zone. The owner and the organiser may enter any. A session bound to a post may enter a zone that holds a
 * place of its own scope, and a zone with no place and no staff at all (a car park, the camping), which only has public facts to show.
 */
export function zoneAllowed(store: Store, scope: Scope | null, zone: Zone): boolean {
  if (!scope) return false
  if (isAll(scope)) return true
  const places = workPointsIn(store, zone)
  return places.length === 0 || places.some((w) => scope.work_point_ids.has(w.id))
}

export interface Level {
  zone: Zone | null
  loc: WorkPoint | null
}

/**
 * The level of the drill-in an address asks for, cut to what the session may see: an unknown or forbidden zone falls back to the whole
 * festival, an unknown place to the zone, a place outside the zone to the zone. Never an error.
 */
export function resolveLevel(store: Store, scope: Scope | null, ask: { zona?: string | null; loc?: string | null }): Level {
  const found = zoneByParam(store, ask.zona)
  let zone = found && zoneAllowed(store, scope, found) ? found : null
  const point = ask.loc ? (store.workPoints.get(ask.loc) ?? null) : null
  if (!point) return { zone, loc: null }
  // a place asked for without a zone opens inside the zone it stands in (when the session may enter it): the three levels stay whole
  if (!zone) {
    const home = zoneOfPlace(zonesOf(store), [...store.workPoints.values()], point.id)
    if (home && zoneAllowed(store, scope, home)) zone = home
  }
  if (zone && !placesOf(store, zone).includes(point.id)) return { zone, loc: null }
  return { zone, loc: point }
}
