import type { Store } from '../store'
import type { StudioSettings, StudioSubmission } from './types'

/** The seam between the studio's functions and the one store: `sub:<id>`, `quota:<fanId>:<day>`, `settings`. */
export const subKey = (id: string) => `sub:${id}`
export const quotaKey = (fanId: string, day: string) => `quota:${fanId}:${day}`
export const SETTINGS_KEY = 'settings'

export function allSubmissions(store: Store): StudioSubmission[] {
  const out: StudioSubmission[] = []
  for (const r of store.fanStudio.values()) if (r.kind === 'sub') out.push(r.value)
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
}

export const putSubmission = (store: Store, s: StudioSubmission): void => void store.fanStudio.set(subKey(s.id), { kind: 'sub', value: s })

export function storedSettings(store: Store): StudioSettings | null {
  const r = store.fanStudio.get(SETTINGS_KEY)
  return r?.kind === 'settings' ? r.value : null
}
