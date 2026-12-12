import { append } from '../journal'
import { recordDecision } from '../structura/decisions'
import { postIdOf } from '../structura/roles'
import type { Store } from '../store'
import type { Result, Rule } from '../types'
import { ticketing } from '../platform'

/** How many tickets and orders a change to the rule would touch. Empty or absent `applies_to_skus` means all tickets. */
export function previewRuleChange(store: Store, ruleId: string, newValue: string): { tickets_affected: number; orders_affected: number } {
  void newValue
  const rule = store.rules.get(ruleId)
  if (!rule) return { tickets_affected: 0, orders_affected: 0 }
  const skus = rule.applies_to_skus ?? []
  const tickets = ticketing(store).tickets().filter((t) => skus.length === 0 || skus.includes(t.mapping_name))
  return { tickets_affected: tickets.length, orders_affected: new Set(tickets.map((t) => t.order_increment_id)).size }
}

export function changeRule(store: Store, ruleId: string, newValue: string, by: string, now: Date): Result<Rule> {
  const rule = store.rules.get(ruleId)
  if (!rule) return { ok: false, errors: [{ code: 'RULE_NOT_FOUND', message: `Regula ${ruleId} nu există.` }] }
  const value = newValue.trim()
  if (value === '') return { ok: false, errors: [{ code: 'VALUE_REQUIRED', message: 'Noua valoare nu poate fi goală.' }] }
  const original = rule.original_value ?? rule.value
  const changed: Rule = { ...rule, value, confirmed_by: by, ...(value === original ? {} : { original_value: original }) }
  if (value === original) delete changed.original_value
  store.rules.set(ruleId, changed)
  const impact = previewRuleChange(store, ruleId, value)
  append(store, { type: 'rule.changed', actor: by, subject: `rule:${ruleId}`, data: { key: rule.key, from: rule.value, to: value, ...impact }, synthetic: false }, now)
  recordDecision(
    store,
    {
      what: `Regula „${rule.key}”: din ${rule.value} în ${value}`,
      where_work_point_id: 'central',
      proposed_by_post_id: postIdOf(store, 'Director juridic', 'F7'),
      based_on: `${rule.document}: „${rule.source_sentence}”`.slice(0, 400),
      options: [
        { label: `Păstrează ${rule.value}`, consequence: 'Nimic nu se schimbă.' },
        { label: `Schimbă în ${value}`, consequence: `${impact.tickets_affected} bilete și ${impact.orders_affected} comenzi sunt atinse.` },
      ],
      decided_by_post_id: postIdOf(store, 'Director afaceri juridice și instituționale', 'D2'),
      chosen: `Schimbă în ${value}`,
      why: 'Valoarea a fost confirmată de organizator în pagina Juridic.',
      informed_post_ids: [postIdOf(store, 'Guest Services Manager', 'F56')],
      changed: `Regula ${rule.key}: din ${rule.value} în ${value}.`,
      source: 'regula',
      by,
    },
    now,
  )
  return { ok: true, value: changed }
}
