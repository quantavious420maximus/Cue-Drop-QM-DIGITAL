import { append } from '../journal'
import type { Store, StoreRun } from '../store'
import type { Result, SupportCase, Ticket } from '../types'
import { computedFacts, conflictingRules, HUMAN_INTENTS, NEEDS_RULE, RULE_KEYS, ruleFacts, rulesFor, wristbandBalance } from './facts'
import { ERRORS_EN, factIn, type SupportLang } from './en'
import { addsNoNumbers, conflictText, describe, introOf, noRuleText } from './templates'
import type { Answer, EscalationReason, Fact, Intent, SupportDeps } from './types'
import { ticketing } from '../platform'

export type { Answer }

const MAX_QUESTION = 500

const INTRO: Record<Intent, string> = {
  checkin_deadline: 'Iată ce știm despre check-in pentru biletul tău.',
  checkin_fee: 'Iată ce știm despre taxa de check-in.',
  personalize_deadline: 'Iată ce știm despre personalizarea biletului.',
  refund: 'Iată ce spune regulamentul despre rambursare.',
  lost_ticket: 'Biletul nu se pierde: îl poți descărca din nou chiar de aici.',
  upgrade: 'Iată ce upgrade-uri are biletul tău.',
  installments: 'Iată starea plății în rate.',
  wristband_balance: 'Iată ce știm despre brățara ta.',
  event_cancelled: 'Anularea unui eveniment nu e acoperită de o regulă confirmată.',
  transfer: 'Transferul biletului nu e acoperit de o regulă confirmată.',
  age: 'Iată ce spune regulamentul despre vârstă.',
  no_reply: 'Ne pare rău că răspunsul întârzie.',
  other: 'Nu pot răspunde la asta doar din bilet și din reguli.',
}

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

function openCase(store: Store, input: { barcode: string; question: string; intent: Intent; facts: Fact[]; reason: EscalationReason }, now: Date): SupportCase {
  // The same question on the same ticket and intent, still open: reuse it (double click, retry).
  const same = [...store.cases.values()].find((c) => c.status === 'open' && c.barcode === input.barcode && c.intent === input.intent && c.question === input.question)
  if (same) return same
  const created: SupportCase = {
    id: crypto.randomUUID(),
    barcode: input.barcode,
    question: input.question,
    intent: input.intent,
    facts: input.facts,
    status: 'open',
    reason: input.reason,
    created_at: now.toISOString(),
    closed_at: null,
  }
  store.cases.set(created.id, created)
  append(store, { type: 'support.escalated', actor: null, subject: `case:${created.id}`, data: { intent: input.intent, reason: input.reason, barcode: input.barcode }, synthetic: true }, now)
  return created
}

/** What the rules say before the writer has touched it. */
interface Draft {
  intent: Intent
  facts: Fact[]
  text: string
  reason: EscalationReason | null
}

/** The facts, the draft text and whether a person has to look at it. Reads the store and writes nothing. */
function draftAnswer(store: Store, ticket: Ticket, intent: Intent, lang: SupportLang, now: Date): Draft {
  const keys = RULE_KEYS[intent]
  const conflicts = keys.flatMap((k) => conflictingRules(store, k, ticket, now))
  if (conflicts.length > 0) {
    const facts = ruleFacts(conflicts)
    return { intent, facts, text: conflictText(intent, facts.map((f) => factIn(lang, f)), lang), reason: 'conflict' }
  }
  const fromRules = ruleFacts(keys.flatMap((k) => rulesFor(store, k, ticket, now)))
  const facts = [...computedFacts(store, intent, ticket, now), ...fromRules]
  const cannotAnswer =
    (NEEDS_RULE.has(intent) && fromRules.length === 0) ||
    (HUMAN_INTENTS.has(intent) && fromRules.length === 0) ||
    (intent === 'wristband_balance' && (!ticket.wristband_serial || wristbandBalance(store, ticket.wristband_serial) === null)) ||
    (intent === 'lost_ticket' && !ticket.can_download)
  const reason: EscalationReason | null = cannotAnswer ? (NEEDS_RULE.has(intent) ? 'no_rule' : 'needs_human') : null
  let text = [introOf(lang, intent, INTRO[intent]), ...facts.map((f) => describe(factIn(lang, f), lang))].join(' ')
  if (NEEDS_RULE.has(intent) && fromRules.length === 0) text = noRuleText(lang, intent, introOf(lang, 'other', INTRO.other))
  return { intent, facts, text, reason }
}

/** Writes the journal lines and, when a person has to look, the case; returns the answer. The only part that writes. */
function recordAnswer(store: Store, ticket: Ticket, question: string, draft: Draft, text: string, lang: SupportLang, now: Date): Answer {
  append(store, { type: 'support.asked', actor: ticket.customer_email, subject: `ticket:${ticket.barcode}`, data: { question }, synthetic: true }, now)
  const escalated = draft.reason !== null
  const caseId = draft.reason ? openCase(store, { barcode: ticket.barcode, question, intent: draft.intent, facts: draft.facts, reason: draft.reason }, now).id : null
  append(store, { type: 'support.answered', actor: null, subject: `ticket:${ticket.barcode}`, data: { intent: draft.intent, escalated, reason: draft.reason, case_id: caseId }, synthetic: true }, now)
  return { intent: draft.intent, facts: draft.facts.map((f) => factIn(lang, f)), text, escalated, escalation_reason: draft.reason, case_id: caseId }
}

/**
 * The answer is computed from the ticket, the buyer's plan, the wristband fixture and confirmed rules.
 * The classifier only picks the intent and the writer may only rephrase: neither supplies a value.
 *
 * The store is touched in short jobs through `run`, and the classifier and the writer (which may be a model) are waited on between them, with no job
 * running: a slow model never holds the store, and a job run a second time after a version conflict never asks the model again.
 */
export async function answerQuestionVia(
  run: StoreRun,
  input: { barcode: string; question: string; lang?: SupportLang },
  deps: SupportDeps,
  now: Date,
): Promise<Result<Answer>> {
  const lang: SupportLang = input.lang ?? 'ro'
  const en = lang === 'en'
  const question = input.question.trim()
  const checked = await run((store): Result<null> => {
    if (!ticketing(store).ticket(input.barcode)) return fail('TICKET_NOT_FOUND', en ? ERRORS_EN.ticket : 'Nu am găsit biletul cu acest cod.')
    if (question === '') return fail('QUESTION_EMPTY', en ? ERRORS_EN.empty : 'Scrie o întrebare.')
    if (question.length > MAX_QUESTION) return fail('QUESTION_TOO_LONG', en ? ERRORS_EN.tooLong(MAX_QUESTION) : `Întrebarea poate avea cel mult ${MAX_QUESTION} de caractere.`)
    return { ok: true, value: null }
  })
  if (!checked.ok) return checked
  const intent = await deps.classifier.classify(question).catch((): Intent => 'other')

  // Claude may rephrase, but only when it adds no number or date that the facts do not have.
  if (!deps.writer) {
    return run((store): Result<Answer> => {
      const ticket = ticketing(store).ticket(input.barcode)
      if (!ticket) return fail('TICKET_NOT_FOUND', en ? ERRORS_EN.ticket : 'Nu am găsit biletul cu acest cod.')
      const draft = draftAnswer(store, ticket, intent, lang, now)
      return { ok: true, value: recordAnswer(store, ticket, question, draft, draft.text, lang, now) }
    })
  }
  const writer = deps.writer
  const drafted = await run((store): Draft | null => {
    const ticket = ticketing(store).ticket(input.barcode)
    return ticket ? draftAnswer(store, ticket, intent, lang, now) : null
  })
  if (!drafted) return fail('TICKET_NOT_FOUND', en ? ERRORS_EN.ticket : 'Nu am găsit biletul cu acest cod.')
  let text = drafted.text
  if (drafted.reason !== 'conflict') {
    const written = await writer.write({ question, intent, facts: drafted.facts.map((f) => factIn(lang, f)), draft: text, lang }).catch(() => '')
    if (written.trim() !== '' && addsNoNumbers(written, drafted.facts)) text = written.trim()
  }
  return run((store): Result<Answer> => {
    const ticket = ticketing(store).ticket(input.barcode)
    if (!ticket) return fail('TICKET_NOT_FOUND', en ? ERRORS_EN.ticket : 'Nu am găsit biletul cu acest cod.')
    return { ok: true, value: recordAnswer(store, ticket, question, drafted, text, lang, now) }
  })
}

/** The same answer, on a store the caller already holds (the tests, a script). Nothing is waited on between the jobs, which here are plain calls. */
export function answerQuestion(store: Store, input: { barcode: string; question: string; lang?: SupportLang }, deps: SupportDeps, now: Date): Promise<Result<Answer>> {
  return answerQuestionVia((job) => Promise.resolve(job(store)), input, deps, now)
}
