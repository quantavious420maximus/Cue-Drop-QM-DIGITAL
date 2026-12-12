import { applyLayout } from '../../src/domain/structura/layouts'
import { addProducts, applyCoupon, createCart, setGuestEmail } from '../../src/domain/cart'
import { signalsToday } from '../../src/domain/consola/signals'
import type { Signal } from '../../src/domain/consola/types'
import { placeOrder } from '../../src/domain/orders'
import type { Store } from '../../src/domain/store'
import { answerQuestion } from '../../src/domain/suport/answer'
import { keywordClassifier } from '../../src/domain/suport/classifier'
import type { Answer } from '../../src/domain/suport/types'
import type { Ticket } from '../../src/domain/types'
import { getFan } from '../../src/domain/spine/fans'
import { openTwinStore } from '../../src/twin/context'

export const NOW = new Date('2026-11-26T12:00:00Z')
export const GA = 'BEACHPLEASE_2027_GA'
export const IOANA = 'ioana.vasilescu@example.test'
export const MATEI = 'matei.dragan@example.test'
export const SARA = 'sara.popescu@example.test'
export const FESTIVAL = 'Regulamentul Festivalului Marea Albastră 2027'
export const CAMPANIE = 'Regulamentul campaniei Valul de Vară'

/** The whole app's starting data, the way a fresh start builds it: every feature has its seed in it. */
export const fullStore = (): Store => openTwinStore()
/** The starting data on the generic square layout: for the tests that are about how things work, not about where the places are. */
export function genericStore(): Store {
  const store = openTwinStore()
  applyLayout(store, 'generic', NOW)
  return store
}

export const ticketOf = (store: Store, email: string): Ticket => {
  const t = [...store.tickets.values()].find((x) => x.customer_email === email)
  if (!t) throw new Error(`no ticket for ${email}`)
  return t
}

export const fanId = (store: Store, email: string): string => {
  const f = getFan(store, email)
  if (!f) throw new Error(`no fan ${email}`)
  return f.id
}

export async function ask(store: Store, email: string, question: string, now = NOW): Promise<Answer> {
  const r = await answerQuestion(store, { barcode: ticketOf(store, email).barcode, question }, { classifier: keywordClassifier }, now)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

export const signals = (store: Store, now = NOW): Signal[] => signalsToday(store, now)

/** Signals whose title contains `part`. */
export const signalsLike = (store: Store, part: string, now = NOW): Signal[] => signals(store, now).filter((s) => s.title.includes(part))

/** A one-ticket order through the cart functions, with an optional personal code. */
export function buyWith(store: Store, email: string, code: string | null, at = NOW) {
  const cart = createCart(store, at)
  const steps = [addProducts(store, cart.id, [{ sku: GA, quantity: 1 }], at), setGuestEmail(store, cart.id, email, at), ...(code ? [applyCoupon(store, cart.id, code, at)] : [])]
  for (const s of steps) if (!s.ok) throw new Error(s.errors[0].message)
  const r = placeOrder(store, cart.id, at)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value.order
}

export function ruleOf(store: Store, key: string, document: string) {
  const r = [...store.rules.values()].find((x) => x.key === key && x.document === document)
  if (!r) throw new Error(`no rule ${key} in ${document}`)
  return r
}
