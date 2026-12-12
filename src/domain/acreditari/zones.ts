import type { Store } from '../store'
import { zonesOf } from '../structura/zones'
import { zoneOfPlace, zoneParamOf } from '../structura/zone-geometry'
import { ruleFor } from './rules'
import type { AccreditationType } from './types'

/** The zones of the ground a badge can name, as short names (`perimetru`, `sector-1`, `vip-vest`), with the name the screen shows. */
export function zoneChoices(store: Store): { id: string; name: string }[] {
  return zonesOf(store).map((z) => ({ id: zoneParamOf(z), name: z.name }))
}

export const zoneNameOf = (store: Store, id: string): string => zoneChoices(store).find((z) => z.id === id)?.name ?? id

/** Whether a short name is a zone of this ground. */
export const knownZone = (store: Store, id: string): boolean => zoneChoices(store).some((z) => z.id === id)

/** The zones a new badge opens: what the rule of its kind lists, plus the zone of the post's own place when the rule asks for it. Only zones that exist on this ground. */
export function defaultZones(store: Store, type: AccreditationType, postId: string): string[] {
  const rule = ruleFor(store, type)
  const post = store.posts.get(postId)
  const zones = zonesOf(store)
  const own = rule.own_zone && post ? zoneOfPlace(zones, [...store.workPoints.values()], post.work_point_id) : null
  const wanted = [...rule.zones, ...(own ? [zoneParamOf(own)] : [])]
  const have = new Set(zones.map(zoneParamOf))
  return [...new Set(wanted)].filter((z) => have.has(z))
}
