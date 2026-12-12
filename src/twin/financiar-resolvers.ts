import { financeNow } from '../domain/financiar/clock'
import { scopeForAccess } from '../domain/control/scope'
import { finViewOf } from '../domain/financiar/access'
import { finPanel } from '../domain/financiar/panel'
import { budgetRows, contractRows, firmRows, invoiceRows } from '../domain/financiar/views'
import type { Store } from '../domain/store'
import { accessOf, type TwinContext } from './live-resolvers'

/**
 * The accounts over GraphQL. Every answer is cut to the session's scope with the same predicate the pages use (`finViewOf`): a department
 * gets its own contracts, invoices and budget, Financiar and the organiser everything, a session at a place only the stock of its place.
 */
export function createFinanciarResolvers(store: Store, now: () => Date) {
  const scopeOf = (ctx?: TwinContext) => scopeForAccess(store, accessOf(ctx), now())
  return {
    Query: {
      scena_finPanel: (_: unknown, a: { id: string; level?: string | null }, ctx?: TwinContext) => finPanel(store, a.id, a.level === 'zone' ? 'zone' : 'place', now(), scopeOf(ctx)),
      scena_finance: (_: unknown, a: { kind: string }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return null
        const view = finViewOf(scope)
        switch (a.kind) {
          case 'firms':
            return firmRows(store, view)
          case 'contracts':
            return contractRows(store, view)
          case 'invoices':
            return invoiceRows(store, view, financeNow(store, now()))
          case 'budgets':
            return budgetRows(store, view)
          default:
            return null
        }
      },
    },
  }
}
