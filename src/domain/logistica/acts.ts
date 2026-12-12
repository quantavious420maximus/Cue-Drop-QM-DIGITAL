import type { Store } from '../store'
import { listSlots } from './program'
import type { Slot } from './types'

/** `Trupa Nisipul Cântă` as `trupa-nisipul-canta`: the id an act has in a link. */
export function actSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Every slot of the act, in time order. A cancelled one is still the act's. */
export function slotsOfAct(store: Store, slug: string): Slot[] {
  return listSlots(store).filter((s) => actSlug(s.act) === slug)
}

/** The acts of the programme, once each, in the order of their first slot. */
export function actsOf(store: Store): { slug: string; name: string }[] {
  const seen = new Map<string, string>()
  for (const s of listSlots(store)) if (!seen.has(actSlug(s.act))) seen.set(actSlug(s.act), s.act)
  return [...seen].map(([slug, name]) => ({ slug, name }))
}
