import type { Store } from '../store'
import { maskEmail } from './networks'
import { getRiskRule, ruleSentence } from './rules'
import type { Decision, Reason } from './types'

export interface StoppedCount {
  rule: string
  label: string
  count: number
}

export interface LaunchStats {
  /** Joined the queue and not admitted yet. */
  in_queue: number
  admitted: number
  sold_tickets: number
  /** For each rule: how many tries it held back (a try with two reasons counts for both). */
  stopped: StoppedCount[]
  by_decision: Record<Decision, number>
}

/** Everything is counted from the journal, from `since` on. */
export function launchStats(store: Store, since: Date): LaunchStats {
  let joined = 0
  let admitted = 0
  let sold = 0
  const by_decision: Record<Decision, number> = { trece: 0, verificare: 0, coada_lenta: 0 }
  const stopped = new Map<string, StoppedCount>()
  for (const e of store.journal.all()) {
    if (new Date(e.at) < since) continue
    if (e.type === 'queue.joined') joined++
    else if (e.type === 'queue.admitted') admitted++
    else if (e.type === 'ticket.issued') sold++
    else if (e.type === 'risk.scored') {
      const decision = e.data.decision as Decision
      if (decision in by_decision) by_decision[decision]++
      if (decision === 'trece') continue
      for (const r of (e.data.reasons as Reason[] | undefined) ?? []) {
        const row = stopped.get(r.rule) ?? { rule: r.rule, label: r.label, count: 0 }
        row.count++
        stopped.set(r.rule, row)
      }
    }
  }
  return {
    in_queue: Math.max(0, joined - admitted),
    admitted,
    sold_tickets: sold,
    stopped: [...stopped.values()].sort((a, b) => b.count - a.count || a.rule.localeCompare(b.rule)),
    by_decision,
  }
}

export interface StoppedAttempt {
  cart_id: string
  at: string
  /** Masked: `a***@example.test`. */
  buyer: string
  fan_id: string | null
  score: number
  decision: Exclude<Decision, 'trece'>
  /** Each reason with the rule in plain words. */
  reasons: { rule: string; label: string; points: number; text: string }[]
  /** Where it stands now, in words. */
  status: string
  simulated: boolean
}

/** Tries that were not simply let through, newest first. A human can clear the fan from here. */
export function stoppedAttempts(store: Store, since: Date, limit = 50): StoppedAttempt[] {
  const fanByEmail = new Map([...store.fans.values()].map((f) => [f.email, f.id]))
  return [...store.attempts.values()]
    .filter((r) => r.decision !== 'trece' && new Date(r.scored_at) >= since)
    .sort((a, b) => b.scored_at.localeCompare(a.scored_at) || b.score - a.score)
    .slice(0, Math.max(0, limit))
    .map((r) => {
      const entry = store.queue.get(r.attempt.session_id)
      const status = r.cleared
        ? 'Un om a deblocat contul'
        : r.decision === 'verificare'
          ? r.verified ? 'Verificat cu codul simulat' : 'Așteaptă codul de verificare'
          : entry?.lane === 'slow' && entry.admitted_at !== null ? 'Admis din coada lentă' : 'În coada lentă'
      return {
        cart_id: r.attempt.cart_id,
        at: r.scored_at,
        buyer: maskEmail(r.attempt.email),
        fan_id: fanByEmail.get(r.attempt.email.trim().toLowerCase()) ?? null,
        score: r.score,
        decision: r.decision as 'verificare' | 'coada_lenta',
        reasons: r.reasons.map((x) => {
          const rule = getRiskRule(store, x.rule)
          return { ...x, text: rule ? ruleSentence(rule) : x.label }
        }),
        status,
        simulated: r.simulated,
      }
    })
}
