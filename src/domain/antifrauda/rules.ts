import { append } from '../journal'
import type { Store } from '../store'
import type { Result, RiskRule, RuleId, Thresholds } from './types'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

export const RULE_IDS: RuleId[] = ['too_fast', 'shared_device', 'shared_card', 'similar_email', 'over_limit', 'own_code']

/** The rules the launch starts with. An organiser can change points and numbers; nothing else. */
export const DEFAULT_RULES: RiskRule[] = [
  { id: 'too_fast', label: 'Cumpărare prea rapidă', points: 35, params: { seconds: 8 } },
  { id: 'shared_device', label: 'Mai multe coșuri de pe același dispozitiv', points: 30, params: { max_carts: 3, window_minutes: 10 } },
  { id: 'shared_card', label: 'Același card pe mai multe adrese de e-mail', points: 30, params: { max_emails: 2 } },
  { id: 'similar_email', label: 'Adrese de e-mail asemănătoare', points: 25, params: { max_buyers: 2 } },
  { id: 'over_limit', label: 'Peste limita de bilete pe persoană', points: 40, params: { default_limit: 6 } },
  { id: 'own_code', label: 'Codul propriu folosit de cumpărător', points: 20, params: {} },
]

export const DEFAULT_THRESHOLDS: Thresholds = { verificare: 40, coada_lenta: 70 }

/** The rules in force: the stored version of each, or the default. */
export function getRiskRules(store: Store): RiskRule[] {
  return DEFAULT_RULES.map((d) => store.riskRules.get(d.id) ?? d)
}

export function getRiskRule(store: Store, id: string): RiskRule | null {
  return getRiskRules(store).find((r) => r.id === id) ?? null
}

export function getThresholds(store: Store): Thresholds {
  return store.riskConfig.get('thresholds') ?? DEFAULT_THRESHOLDS
}

/** The rule in plain Romanian, with its numbers, for the console and for people who ask why. */
export function ruleSentence(rule: RiskRule): string {
  const p = rule.params
  switch (rule.id) {
    case 'too_fast':
      return `Coșul a fost trimis în mai puțin de ${p.seconds} secunde de la creare.`
    case 'shared_device':
      return `Mai mult de ${p.max_carts} coșuri de pe același dispozitiv în ${p.window_minutes} minute.`
    case 'shared_card':
      return `Aceeași amprentă de card pe comenzi cu mai mult de ${p.max_emails} adrese de e-mail diferite.`
    case 'similar_email':
      return `Adrese de e-mail care diferă doar prin puncte, partea după „+” sau cifre la final, folosite de mai mult de ${p.max_buyers} cumpărători.`
    case 'over_limit':
      return 'Biletele persoanei, cele din comenzi plus cele din coș, trec de limită. Limita e regula confirmată „tickets.limit”, iar fără ea este de ' + p.default_limit + '.'
    case 'own_code':
      return 'Codul personal al cumpărătorului e aplicat pe comanda lui.'
  }
}

const int = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n)

/** Changes the points of a rule and/or its numbers. A rule that is not changed keeps its default. */
export function setRiskRule(
  store: Store,
  id: string,
  patch: { points?: number; params?: Record<string, number> },
  by: string,
  now: Date,
): Result<RiskRule> {
  const current = getRiskRule(store, id)
  if (!current) return fail({ code: 'RULE_NOT_FOUND', message: `Regula ${id} nu există.` })
  if (patch.points !== undefined && (!int(patch.points) || patch.points < 0 || patch.points > 100)) {
    return fail({ code: 'BAD_POINTS', message: 'Punctele trebuie să fie un număr întreg între 0 și 100.' })
  }
  const params = { ...current.params }
  for (const [k, v] of Object.entries(patch.params ?? {})) {
    if (!(k in current.params)) return fail({ code: 'BAD_PARAM', message: `Regula „${current.label}” nu are parametrul „${k}”.` })
    if (!int(v) || v < 1 || v > 10_000) return fail({ code: 'BAD_PARAM', message: `Valoarea „${k}” trebuie să fie un număr întreg între 1 și 10000.` })
    params[k] = v
  }
  const next: RiskRule = { ...current, points: patch.points ?? current.points, params }
  store.riskRules.set(id, next)
  append(
    store,
    { type: 'risk.rules_changed', actor: by, subject: `risk-rule:${id}`, data: { rule: id, before: { points: current.points, params: current.params }, after: { points: next.points, params: next.params } }, synthetic: true },
    now,
  )
  return { ok: true, value: next }
}

/** Both thresholds are scores from 1 to 100, and the slow queue starts above the extra step. */
export function setThresholds(store: Store, t: Thresholds, by: string, now: Date): Result<Thresholds> {
  if (!int(t.verificare) || !int(t.coada_lenta) || t.verificare < 1 || t.coada_lenta > 100 || t.verificare >= t.coada_lenta) {
    return fail({ code: 'BAD_THRESHOLDS', message: 'Pragurile sunt numere întregi între 1 și 100, iar coada lentă începe mai sus decât verificarea.' })
  }
  const before = getThresholds(store)
  store.riskConfig.set('thresholds', { verificare: t.verificare, coada_lenta: t.coada_lenta })
  append(store, { type: 'risk.rules_changed', actor: by, subject: 'risk-thresholds', data: { before, after: t }, synthetic: true }, now)
  return { ok: true, value: getThresholds(store) }
}
