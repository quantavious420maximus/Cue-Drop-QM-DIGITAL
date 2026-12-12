import { planForOrder } from '../installment-plans'
import type { Store } from '../store'
import { activeRulesAt } from '../spine/rules'
import type { InstallmentPlan, Rule, Ticket } from '../types'
import { wristbandTransactions } from '../wristband'
import { formatRon, showDate } from './templates'
import type { Fact, Intent } from './types'

/** Rule keys each intent reads. */
export const RULE_KEYS: Record<Intent, string[]> = {
  checkin_deadline: [],
  checkin_fee: ['checkin.fee'],
  personalize_deadline: ['personalize.deadline'],
  refund: ['refund.deadline', 'refund.fee'],
  lost_ticket: [],
  upgrade: [],
  installments: [],
  wristband_balance: ['wristband.deadline'],
  event_cancelled: ['event.cancelled'],
  transfer: ['transfer'],
  age: ['age'],
  no_reply: [],
  other: [],
}

/** Intents that can only be answered from a rule: without one the case goes to a person. */
export const NEEDS_RULE: ReadonlySet<Intent> = new Set<Intent>(['refund', 'age'])

/** Intents a person normally handles: they escalate unless a confirmed rule covers them. */
export const HUMAN_INTENTS: ReadonlySet<Intent> = new Set<Intent>(['event_cancelled', 'transfer', 'no_reply', 'other'])

const LABELS: Record<string, string> = {
  'checkin.fee': 'Taxa de check-in conform regulamentului',
  'personalize.deadline': 'Termenul de personalizare conform regulamentului',
  'refund.deadline': 'Termenul de rambursare',
  'refund.fee': 'Taxa de rambursare',
  'wristband.deadline': 'Termenul de returnare a soldului brățării',
  'event.cancelled': 'Anularea unui eveniment',
  transfer: 'Transferul biletului',
  age: 'Vârsta minimă de acces',
}

const fromTicket = (label: string, value: string, field: string): Fact => ({ label, value, source: { ticket_field: field } })

const fromRule = (r: Rule): Fact => ({
  label: LABELS[r.key] ?? r.key,
  value: r.value,
  source: {
    document: r.document,
    sentence: r.source_sentence,
    // The sentence is the document's, so a value an organiser changed says so instead of passing for the quote.
    ...(r.original_value !== undefined && r.original_value !== r.value ? { note: `valoare schimbată de organizator din ${r.original_value} în ${r.value}` } : {}),
  },
})

/** Confirmed rules valid on the day of `now`, limited to those that apply to this ticket's product. */
export function rulesFor(store: Store, key: string, ticket: Ticket, now: Date): Rule[] {
  return activeRulesAt(store, key, now).filter((r) => !r.applies_to_skus || r.applies_to_skus.length === 0 || r.applies_to_skus.includes(ticket.mapping_name))
}

/** Rules of one key that disagree: two or more confirmed active rules with different values. */
export function conflictingRules(store: Store, key: string, ticket: Ticket, now: Date): Rule[] {
  const rules = rulesFor(store, key, ticket, now)
  return new Set(rules.map((r) => r.value)).size > 1 ? rules : []
}

export function wristbandBalance(store: Store, serial: string): number | null {
  const tx = wristbandTransactions(store, serial)
  if (tx.length === 0) return null
  return tx.reduce((sum, t) => sum + (t.action === 'purchase' ? -t.amount : t.amount), 0)
}

function planFacts(plan: InstallmentPlan | null): Fact[] {
  if (!plan) return [fromTicket('Plata în rate', 'comanda nu este plătită în rate', 'order_increment_id')]
  const next = plan.payments.find((p) => p.status !== 'paid')
  return [
    fromTicket('Rate plătite', `${plan.paid_count} din ${plan.installments_count}`, 'installment_plan'),
    fromTicket('Totalul comenzii', formatRon(plan.total_amount), 'installment_plan'),
    next
      ? fromTicket(next.status === 'overdue' ? 'Rata restantă' : 'Următoarea rată', `${formatRon(next.amount)}, scadentă pe ${showDate(next.due_date)}`, 'installment_plan')
      : fromTicket('Rate rămase', 'niciuna, planul este plătit integral', 'installment_plan'),
  ]
}

/** Facts that come from the ticket, the order, the buyer's plan or the wristband fixture. Never generated. */
export function computedFacts(store: Store, intent: Intent, ticket: Ticket, now: Date): Fact[] {
  switch (intent) {
    case 'checkin_deadline':
      return [
        ticket.checkin_deadline
          ? fromTicket('Termenul de check-in', ticket.checkin_deadline, 'checkin_deadline')
          : fromTicket('Termenul de check-in', 'nu este stabilit pe biletul tău', 'checkin_deadline'),
        fromTicket('Check-in', ticket.checkin_done ? 'făcut' : 'nefăcut', 'checkin_done'),
      ]
    case 'checkin_fee':
      return [fromTicket('Taxa de check-in', formatRon(ticket.checkin_fee_amount), 'checkin_fee_amount')]
    case 'personalize_deadline':
      return [
        ticket.personalize_deadline
          ? fromTicket('Termenul de personalizare', ticket.personalize_deadline, 'personalize_deadline')
          : fromTicket('Termenul de personalizare', 'nu este stabilit pe biletul tău', 'personalize_deadline'),
      ]
    case 'refund':
      return []
    case 'lost_ticket':
      return [fromTicket('Descărcare', ticket.can_download ? 'biletul se poate descărca din această pagină' : 'biletul nu se poate descărca', 'can_download'), fromTicket('Comanda', ticket.order_increment_id, 'order_increment_id')]
    case 'upgrade':
      return ticket.available_upgrades.length === 0
        ? [fromTicket('Upgrade disponibil', 'niciunul pentru acest bilet', 'available_upgrades')]
        : ticket.available_upgrades.map((u) => fromTicket(`Upgrade la ${u.to_product_name}`, formatRon(u.upgrade_price), 'available_upgrades'))
    case 'installments':
      return planFacts(planForOrder(store, ticket.order_increment_id, now))
    case 'wristband_balance': {
      const balance = ticket.wristband_serial ? wristbandBalance(store, ticket.wristband_serial) : null
      return balance === null
        ? [fromTicket('Brățara', 'nu este asociată acestui bilet', 'wristband_serial')]
        : [fromTicket('Soldul brățării (date de test)', formatRon(balance), 'wristband_serial')]
    }
    case 'event_cancelled':
      return [fromTicket('Evenimentul biletului tău', ticket.name, 'name')]
    case 'transfer':
      return [
        ticket.personalize_deadline
          ? fromTicket('Numele de pe bilet se schimbă până la', ticket.personalize_deadline, 'personalize_deadline')
          : fromTicket('Numele de pe bilet', 'termenul nu este stabilit', 'personalize_deadline'),
      ]
    case 'age':
    case 'no_reply':
    case 'other':
      return []
  }
}

export function ruleFacts(rules: Rule[]): Fact[] {
  return rules.map(fromRule)
}
