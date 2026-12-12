'use server'

import type { DrillKind } from '../../domain/control/drill-scenarios'
import { simulateIncident } from '../../domain/control/drill'
import { refuseUnless } from '../../lib/session'
import { activeOf } from '../../twin/active'
import { withStore } from '../../twin/request'

export async function addDrill(kind: DrillKind) {
  if (await refuseUnless('organizator')) return 'blocked'
  return withStore(async (store) => {
    if ((await activeOf(store)).kind !== 'demo') return 'blocked'
    return simulateIncident(store, kind, new Date())
  })
}
