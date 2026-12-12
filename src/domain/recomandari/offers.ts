import { append } from '../journal'
import { detectConflicts } from '../juridic/conflicts'
import { getFan, RISK_HOLD } from '../spine/fans'
import type { Store, StoreRun } from '../store'
import type { Bani, FanProfile, Ticket } from '../types'
import { ordersOf, planGaps, ticketsOf } from './gaps'
import { candidateItems, sameCity, type Item } from './items'
import { getPriorities } from './priorities'
import { factStrings, numbersInFacts, reasonText, type ReasonFacts } from './reasons'
import type { Gap, Offer } from './types'
import { ticketing } from '../platform'

export type { Offer }

export const MAX_OFFERS = 3
/** A fan at or above this score gets no offers at all. */
export const RISK_LIMIT = RISK_HOLD

/** The rule key that governs each gap. Only accommodation is bound by one (the age limit). */
export const GOVERNING_KEY: Partial<Record<Gap, string>> = { cazare: 'age' }

/** Rephrases the reason. Its text is kept only if every number in it is in the facts. */
export interface OfferWriter {
  write(input: { gap: Gap; facts: string[]; draft: string }): string
}
export interface AsyncOfferWriter {
  write(input: { gap: Gap; facts: string[]; draft: string }): Promise<string>
}

interface Candidate {
  offer: Offer
  facts: ReasonFacts
}

/** True when two or more confirmed rules of `key`, valid on the day of `now`, say different things. */
export function keyInConflict(store: Store, key: string, now: Date): boolean {
  const day = now.toISOString().slice(0, 10)
  return detectConflicts(store).some((c) => {
    if (c.key !== key) return false
    const live = c.rules.filter((r) => r.confirmed && (r.valid_from === null || r.valid_from <= day) && (r.valid_to === null || r.valid_to >= day))
    return new Set(live.map((r) => r.value)).size > 1
  })
}

/** Gaps that get no offers right now because the rule that governs them says two things, with the key and the values. */
export function blockedGaps(store: Store, now: Date): { gap: Gap; key: string; values: string[] }[] {
  const day = now.toISOString().slice(0, 10)
  const out: { gap: Gap; key: string; values: string[] }[] = []
  for (const [gap, key] of Object.entries(GOVERNING_KEY) as [Gap, string][]) {
    for (const c of detectConflicts(store).filter((x) => x.key === key)) {
      const live = c.rules.filter((r) => r.confirmed && (r.valid_from === null || r.valid_from <= day) && (r.valid_to === null || r.valid_to >= day))
      const values = [...new Set(live.map((r) => r.value))]
      if (values.length > 1) out.push({ gap, key, values })
    }
  }
  return out
}

export const offerId = (fanId: string, gap: Gap, itemKey: string) => `${fanId}|${gap}|${itemKey}`

/** Tickets in the fan's largest order, and those tickets. */
function largestOrder(store: Store, fan: FanProfile): { group: number; tickets: Ticket[] } {
  const byOrder = new Map<string, Ticket[]>()
  for (const t of ticketsOf(store, fan)) byOrder.set(t.order_increment_id, [...(byOrder.get(t.order_increment_id) ?? []), t])
  const known = new Set(ordersOf(store, fan).map((o) => o.order_number))
  let best: Ticket[] = []
  for (const [orderNumber, tickets] of byOrder) if (known.has(orderNumber) && tickets.length > best.length) best = tickets
  return { group: best.length, tickets: best }
}

/** The cheapest upgrade the group's tickets share, as an item; null when none can be bought. */
function upgradeItem(store: Store, tickets: Ticket[]): { item: Item; units: number } | null {
  const upgradable = tickets.filter((t) => t.available_upgrades.length > 0)
  if (upgradable.length === 0) return null
  const options = upgradable.flatMap((t) => t.available_upgrades).sort((a, b) => a.upgrade_price - b.upgrade_price)
  const target = options.find((u) => (ticketing(store).product(u.to_mapping)?.stock ?? 0) >= upgradable.length)
  if (!target) return null
  return {
    units: upgradable.length,
    item: {
      key: `upgrade:${target.to_mapping}`,
      gap: 'upgrade',
      benefit_id: null,
      sku: null,
      title: `Upgrade la ${target.to_product_name}`,
      unit_price: target.upgrade_price,
      stock: null,
      stock_kind: null,
      per_unit: 1,
      city: null,
    },
  }
}

/** The best allowed item for each gap the fan still has, with the offer it would become. Writes nothing. */
function candidatesFor(store: Store, fan: FanProfile, now: Date): Candidate[] {
  if (fan.risk_score >= RISK_LIMIT) return []
  const { group, tickets } = largestOrder(store, fan)
  if (group === 0) return []
  const priorities = new Map(getPriorities(store).map((p) => [p.gap, p]))
  const items = candidateItems(store)
  const out: Candidate[] = []

  for (const gap of planGaps(store, fan.id)) {
    if (!priorities.get(gap)?.active) continue
    const key = GOVERNING_KEY[gap]
    if (key && keyInConflict(store, key, now)) continue

    const pool: { item: Item; units: number }[] =
      gap === 'upgrade'
        ? [upgradeItem(store, tickets)].filter((x): x is { item: Item; units: number } => x !== null)
        : items.filter((i) => i.gap === gap).map((item) => ({ item, units: Math.ceil(group / item.per_unit) }))

    const eligible = pool
      .filter(({ item, units }) => {
        if (store.offers.get(offerId(fan.id, gap, item.key))?.status === 'declined') return false
        if (item.stock !== null && (item.stock <= 0 || item.stock < units)) return false
        if (gap === 'transport' && !sameCity(fan.city, item.city)) return false
        return true
      })
      .sort((a, b) => (a.item.unit_price ?? Infinity) * a.units - (b.item.unit_price ?? Infinity) * b.units)
    const pick = eligible[0]
    if (!pick) continue

    const { item, units } = pick
    const upgradeTarget = gap === 'upgrade' ? item.title.replace(/^Upgrade la /, '') : undefined
    const facts: ReasonFacts = {
      gap,
      city: fan.city,
      group,
      title: item.title,
      places_left: item.stock !== null && item.stock_kind !== 'synthetic' ? item.stock : null,
      ...(upgradeTarget ? { upgrade_to: upgradeTarget, upgrade_price: item.unit_price ?? 0 } : {}),
    }
    const existing = store.offers.get(offerId(fan.id, gap, item.key))
    out.push({
      facts,
      offer: {
        id: offerId(fan.id, gap, item.key),
        fan_id: fan.id,
        gap,
        benefit_id: item.benefit_id,
        sku: item.sku,
        title: item.title,
        quantity: units,
        unit_price: item.unit_price,
        reason: reasonText(facts),
        status: 'shown',
        created_at: existing?.created_at ?? now.toISOString(),
        decided_at: null,
      },
    })
  }

  const weight = (c: Candidate) => priorities.get(c.offer.gap)?.weight ?? 0
  const total = (c: Candidate): Bani => (c.offer.unit_price ?? Number.MAX_SAFE_INTEGER) * c.offer.quantity
  return out.sort((a, b) => weight(b) - weight(a) || total(a) - total(b)).slice(0, MAX_OFFERS)
}

/** Stores the offer; `offer.shown` is written once, the first time a fan is shown it. */
function persist(store: Store, offer: Offer, now: Date): Offer {
  const had = store.offers.get(offer.id)
  if (had && had.status !== 'shown') return had
  store.offers.set(offer.id, offer)
  if (!had) {
    append(store, { type: 'offer.shown', actor: null, subject: `offer:${offer.id}`, data: { gap: offer.gap, fan_id: offer.fan_id, benefit_id: offer.benefit_id, sku: offer.sku, quantity: offer.quantity }, synthetic: true }, now)
  }
  return offer
}

const dashes = (t: string) => t.match(/[\u2014\u2013]/g)?.length ?? 0

/** A rewrite is kept only when it adds no number and no dash: a catalogue name may carry its own dash, nothing else may. */
const accepted = (text: string, c: Candidate) => {
  const facts = factStrings(c.facts)
  return text.trim() !== '' && numbersInFacts(text, facts) && dashes(text) <= dashes(facts.join(' '))
}

/**
 * At most three offers for what the fan's plan is missing, ordered by the organiser's weights, then by price for the group.
 * Nothing for a fan without a ticket, with a risk score of 60 or more, or for an item that is out of stock, already declined or ruled out.
 */
export function offersFor(store: Store, fanId: string, now: Date, deps: { writer?: OfferWriter } = {}): Offer[] {
  const fan = getFan(store, fanId)
  if (!fan) return []
  return candidatesFor(store, fan, now).map((c) => {
    let reason = c.offer.reason
    if (deps.writer) {
      try {
        const written = deps.writer.write({ gap: c.offer.gap, facts: factStrings(c.facts), draft: reason })
        if (accepted(written, c)) reason = written.trim()
      } catch {
        // keep the template text
      }
    }
    return persist(store, { ...c.offer, reason }, now)
  })
}

/**
 * Same as `offersFor`, with a writer that answers later (Claude), and the store taken only for the short reads and writes around it: the candidates are
 * worked out in one job, the writer is waited on with no store held, and the offers are stored in a second job.
 */
export async function offersForVia(run: StoreRun, fanId: string, now: Date, deps: { writer?: AsyncOfferWriter } = {}): Promise<Offer[]> {
  const found = await run((store) => {
    const fan = getFan(store, fanId)
    return fan ? candidatesFor(store, fan, now) : null
  })
  if (!found) return []
  const written: { c: Candidate; reason: string }[] = []
  for (const c of found) {
    let reason = c.offer.reason
    if (deps.writer) {
      const text = await deps.writer.write({ gap: c.offer.gap, facts: factStrings(c.facts), draft: reason }).catch(() => '')
      if (accepted(text, c)) reason = text.trim()
    }
    written.push({ c, reason })
  }
  return run((store) => written.map(({ c, reason }) => persist(store, { ...c.offer, reason }, now)))
}

/** The same on a store the caller holds (a page that reads, the tests). */
export function offersForAsync(store: Store, fanId: string, now: Date, deps: { writer?: AsyncOfferWriter } = {}): Promise<Offer[]> {
  return offersForVia((job) => Promise.resolve(job(store)), fanId, now, deps)
}
