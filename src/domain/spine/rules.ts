import type { Store } from '../store'
import type { Result, Rule } from '../types'

export type { Rule }

export function addRule(store: Store, r: Omit<Rule, 'id'>): Result<Rule> {
  if (r.source_sentence.trim() === '') {
    return { ok: false, errors: [{ code: 'SOURCE_REQUIRED', message: 'Regula trebuie să cuprindă propoziția din document pe care se sprijină.' }] }
  }
  const rule: Rule = { ...r, id: crypto.randomUUID() }
  store.rules.set(rule.id, rule)
  return { ok: true, value: rule }
}

export function listRules(store: Store): Rule[] {
  return [...store.rules.values()]
}

/** Confirmed rules for `key` whose validity window covers the calendar day of `at` (UTC); `valid_to` is inclusive. */
export function activeRulesAt(store: Store, key: string, at: Date): Rule[] {
  const day = at.toISOString().slice(0, 10)
  return listRules(store).filter(
    (r) =>
      r.key === key &&
      r.confirmed_by !== null &&
      (r.valid_from === null || r.valid_from <= day) &&
      (r.valid_to === null || r.valid_to >= day),
  )
}
