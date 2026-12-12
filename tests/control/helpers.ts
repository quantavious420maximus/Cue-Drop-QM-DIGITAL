import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { EMPTY, writeControl, controlState } from '../../src/domain/control/state'
import type { ControlState } from '../../src/domain/control/types'
import { buildStore } from '../../src/domain/store'
import type { Store } from '../../src/domain/store'

/** A store with the starting data, seeded the way the app does it. */
export function controlStore(): Store {
  const store = createSeededStore(undefined, new Date('2026-11-26T12:00:00Z'))
  seedEverything(store, new Date('2026-11-26T12:00:00Z'))
  return store
}

/** The same, but counting every change made to it: a poll must leave the count at zero. */
export function countedStore(): { store: Store; changes: () => number; reset: () => void } {
  let n = 0
  const built = buildStore(() => {
    n++
  })
  createSeededStore(built.store, new Date('2026-11-26T12:00:00Z'))
  seedEverything(built.store, new Date('2026-11-26T12:00:00Z'))
  return { store: built.store, changes: () => n, reset: () => void (n = 0) }
}

/** A moment of the festival day Thursday 9 July 2026 (UTC fields are the wall clock; main stage, Essence and Nibiru all play), `h` may pass 24 for the small hours of the night after. */
export const at = (h: number, m = 0, day = 9): Date => new Date(Date.UTC(2026, 6, day, 0, 0) + (h * 60 + m) * 60_000)

export function setControl(store: Store, patch: Partial<ControlState>): void {
  writeControl(store, { ...controlState(store), ...patch })
}

export { EMPTY }
