import { controlStore } from '../control/helpers'
import type { Store } from '../../src/domain/store'

export const NOW = new Date('2026-11-26T12:00:00Z')

/** A seeded store (structure, programme, accounts), the same one for every test of the folder. Tests that write build their own. */
export const freshStore = (): Store => controlStore()
export { controlStore }
