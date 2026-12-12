'use server'

import { currentAccess } from '../../lib/session'
import { readMoneyStore } from '../../lib/money'
import { activeOf } from '../../twin/active'
import { revenueView, simulatedSales } from '../../domain/bani/revenue'
import { moneyScope } from '../../domain/bani/access'
import { scopeForAccess } from '../../domain/control/scope'
import { resolveCursor } from '../../domain/control/cursor'
import { dataSourceOf } from '../../domain/ingest/config'

/** One read when the sales overlay is requested. No sales totals in the generic control poll. */
export async function locationSales(instant: string | null) {
  const access = await currentAccess()
  if (!access || (instant !== null && (typeof instant !== 'string' || instant.length > 40))) return null
  const now = new Date()
  const store = await readMoneyStore(now)
  if (!moneyScope(scopeForAccess(store, access, now)) || (await activeOf(store)).kind !== 'demo') return null
  const cursor = instant ? resolveCursor(store, now, instant) : null
  // The live revenue feed is a current-day aggregate. Never project it into the past.
  if (cursor && cursor.mode !== 'now' && dataSourceOf(store) === 'live') return null
  const places = dataSourceOf(store) === 'live' ? revenueView(store, now).places : [...simulatedSales(store, cursor?.at ?? now).places.values()]
  return places.map(({ id, bani }) => ({ id, bani }))
}
