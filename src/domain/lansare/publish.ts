import { append } from '../journal'
import type { Store } from '../store'
import type { Benefit, Product, Result, Rule } from '../types'
import { scopeOf } from './prepare'
import { launchReadiness, limitOf, rulesOfDraft } from './readiness'
import type { LaunchDraft } from './types'
import { ticketing } from '../platform'

type Err = { code: string; message: string }

const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export interface Published {
  draft: LaunchDraft
  products: Product[]
  benefits: Benefit[]
  limit_rule: Rule
}

/**
 * Puts the prepared products and benefits in the catalogue under the new store code, and keeps the ticket limit as a confirmed rule.
 * Refused with NOT_READY, one error per open checklist item, until a person has confirmed every rule, settled every contradiction
 * and corrected every line. The default shop is not touched.
 */
export function publishLaunch(store: Store, draftId: string, by: string, now: Date): Result<Published> {
  const draft = store.drafts.get(draftId)
  if (!draft) return { ok: false, errors: [{ code: 'DRAFT_NOT_FOUND', message: `Pregătirea ${draftId} nu există.` }] }
  if (draft.status === 'publicat') return { ok: false, errors: [{ code: 'ALREADY_PUBLISHED', message: `Magazinul „${draft.store_code}” a fost deja publicat.` }] }
  const readiness = launchReadiness(store, draftId)
  if (!readiness.ok) return readiness
  if (!readiness.value.ready) {
    const errors: Err[] = readiness.value.open.map((c) => ({ code: 'NOT_READY', message: `${c.label}: ${c.detail}` }))
    return { ok: false, errors }
  }
  const clash = draft.products.find((p) => ticketing(store).hasProduct(p.sku))
  if (clash) return { ok: false, errors: [{ code: 'SKU_EXISTS', message: `Produsul ${clash.sku} există deja în catalog.` }] }

  const maxId = Math.max(0, ...ticketing(store).products().map((p) => p.product_id))
  const maxOrder = Math.max(0, ...ticketing(store).products().map((p) => p.sort_order))
  const products: Product[] = draft.products.map((p, i) => ({
    product_id: maxId + i + 1,
    sku: p.sku,
    name: p.name,
    sort_order: maxOrder + i + 1,
    ticket_group: 'tickets',
    price: p.price,
    fee_type: 'fixed',
    fee_amount: p.fee_amount,
    stock: p.stock,
    stock_synthetic: true,
    nr_of_days: p.nr_of_days,
    special_from_date: null,
    special_to_date: null,
    access_right_date_start: p.starts_on,
    access_right_date_end: addDays(p.starts_on, p.nr_of_days - 1),
    installments_enabled: p.installments_max_count !== null,
    installments_max_count: p.installments_max_count,
    installments_last_payment_date: p.installments_max_count !== null ? addDays(p.starts_on, -1) : null,
    source: `Lansare într-o zi · ${draft.organizer} (inventat)`,
    read_at: now.toISOString(),
    store_code: draft.store_code,
  }))
  for (const p of products) store.products.set(p.sku, p)

  const benefitIds = new Set<string>()
  const benefits: Benefit[] = draft.benefits.map((b) => {
    const base = `benefit:${draft.store_code}:${ascii(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'produs'}`
    let id = base
    for (let n = 2; benefitIds.has(id) || store.benefits.has(id); n++) id = `${base}-${n}`
    benefitIds.add(id)
    return { id, name: b.name, kind: b.kind, stock: b.stock, value: b.value, conditions: null, example: true, store_code: draft.store_code }
  })
  for (const b of benefits) store.benefits.set(b.id, b)

  // The limit stays as a confirmed rule of its own: the one the regulation gave, or the standard one when it gave none.
  const rules = rulesOfDraft(store, draft)
  const limit = limitOf(rules)
  let limitRule = rules.find((r) => r.key === 'tickets.limit' && r.confirmed_by !== null && Number.parseInt(r.value, 10) === limit.value)
  if (!limitRule) {
    limitRule = {
      id: crypto.randomUUID(),
      key: 'tickets.limit',
      statement: `Limita standard din Orbit Nibiru: ${limit.value} bilete pe persoană.`,
      value: String(limit.value),
      valid_from: null,
      valid_to: null,
      document: 'Valoare implicită din Orbit Nibiru',
      source_sentence: `Regulamentul nu fixează o limită de bilete, așa că se aplică limita standard de ${limit.value} bilete pe persoană.`,
      confirmed_by: by,
      applies_to_skus: scopeOf(draft.store_code, draft.products.map((p) => p.sku)),
    }
    store.rules.set(limitRule.id, limitRule)
  }

  const published: LaunchDraft = {
    ...draft,
    status: 'publicat',
    published_at: now.toISOString(),
    ticket_limit: limit.value,
    ticket_limit_source: limit.source,
    rule_ids: [...new Set([...draft.rule_ids, limitRule.id])],
  }
  store.drafts.set(published.id, published)
  append(store, { type: 'launch.published', actor: by, subject: published.id, data: { store_code: draft.store_code, products: products.length, benefits: benefits.length, ticket_limit: limit.value }, synthetic: true }, now)
  return { ok: true, value: { draft: published, products, benefits, limit_rule: limitRule } }
}
