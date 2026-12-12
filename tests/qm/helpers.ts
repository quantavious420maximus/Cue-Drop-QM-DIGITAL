import { buildContext, type QmContext } from '../../src/domain/qm/context'
import { alleyDistance } from '../../src/domain/qm/alleys'
import type { Scope } from '../../src/domain/control/scope'
import { controlState } from '../../src/domain/control/state'
import type { Store } from '../../src/domain/store'
import { at, controlStore } from '../control/helpers'
import { ALL_SCOPE, postOf, scopeFor } from '../mesaje/helpers'

export { ALL_SCOPE, at, controlStore, postOf, scopeFor }

export const SECRET = 'secret-de-test-cu-peste-16-caractere'
/** A moment with two crossing-flow issues at the sector in front of the main stage. */
export const NIGHT = at(22, 30)
/** A moment with a low stock at bar 6. */
export const LATE = at(23, 40)

export function ctxFor(store: Store, scope: Scope, now: Date, who = 'owner', label = 'Proprietar'): QmContext {
  return buildContext({ store, scope, now, who, actor_label: label, distance: alleyDistance(store) })
}

/** What the control state holds that a QM action could change. */
export const stateKey = (store: Store): string => {
  const s = controlState(store)
  return JSON.stringify({ d: s.deployments, l: s.levers, r: s.stock_refills, h: s.handled })
}
