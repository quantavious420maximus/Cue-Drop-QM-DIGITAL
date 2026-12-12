import { cache } from 'react'
import { readState } from '../../domain/frontrow/store'
import { readStore } from '../../twin/request'
import { currentFanIn } from './session'

// Share one snapshot inside a single server render. Actions always read fresh state under the store lock.
export const frontrowView = cache(async () => {
  const store = await readStore()
  const state = readState(store)
  return { store, state, member: await currentFanIn(state) }
})
