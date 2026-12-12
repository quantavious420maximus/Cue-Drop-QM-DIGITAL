import type { Bani } from '../types'
import { ESCALATION_NOTICE_EN, INTRO_EN, TOPIC_EN, type SupportLang } from './en'
import type { Fact, Intent } from './types'

/** What the screen says when a case went to a person; not part of `Answer.text`. */
export const ESCALATION_NOTICE = 'Am trimis întrebarea ta unui coleg, cu tot contextul.'
export const escalationNotice = (lang: SupportLang): string => (lang === 'en' ? ESCALATION_NOTICE_EN : ESCALATION_NOTICE)

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']

/** `2027-06-12` to `12 iunie 2027`; anything else is returned as it is. */
export function showDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return value
  const month = MONTHS[Number(m[2]) - 1]
  return month ? `${Number(m[3])} ${month} ${m[1]}` : value
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** `2027-06-12` to `12 iunie 2027` or `12 June 2027`; anything else is returned as it is. */
export function showDateIn(lang: 'ro' | 'en', value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m || lang === 'ro') return showDate(value)
  const month = MONTHS_EN[Number(m[2]) - 1]
  return month ? `${Number(m[3])} ${month} ${m[1]}` : value
}

/** Integer bani to `75 RON` or `75,50 RON`. */
export function formatRon(bani: Bani): string {
  const whole = Math.floor(bani / 100)
  const cents = bani % 100
  return cents === 0 ? `${whole} RON` : `${whole},${String(cents).padStart(2, '0')} RON`
}

/** The same amount in the reader's language: `70,85 RON` in Romanian, `70.85 RON` in English. */
export const formatRonIn = (lang: 'ro' | 'en', bani: Bani): string => (lang === 'en' ? formatRon(bani).replace(',', '.') : formatRon(bani))

export const TOPIC: Record<Intent, string> = {
  checkin_deadline: 'termenul de check-in',
  checkin_fee: 'taxa de check-in',
  personalize_deadline: 'termenul de personalizare',
  refund: 'rambursarea',
  lost_ticket: 'biletul pierdut',
  upgrade: 'upgrade-ul',
  installments: 'plata în rate',
  wristband_balance: 'soldul brățării',
  event_cancelled: 'anularea unui eveniment',
  transfer: 'transferul biletului',
  age: 'limita de vârstă',
  no_reply: 'un răspuns care întârzie',
  other: 'întrebarea ta',
}

/** The opening line of an answer, in the buyer's language. */
export const introOf = (lang: SupportLang, intent: Intent, ro: string): string => (lang === 'en' ? INTRO_EN[intent] : ro)

/** One fact as a sentence: label, value, and where it comes from. The facts are given already in the language of the answer. */
export function describe(f: Fact, lang: SupportLang = 'ro'): string {
  if (lang === 'en') {
    const source = 'ticket_field' in f.source ? '(from your ticket)' : `(source: ${f.source.document}, in the original: "${f.source.sentence}"${f.source.note ? `, ${f.source.note}` : ''})`
    return `${f.label}: ${showDateIn('en', f.value)} ${source}.`
  }
  const source =
    'ticket_field' in f.source ? '(din biletul tău)' : `(sursa: ${f.source.document}, „${f.source.sentence}”${f.source.note ? `, ${f.source.note}` : ''})`
  return `${f.label}: ${showDate(f.value)} ${source}.`
}

/** The sentence that says no confirmed rule covers the topic, followed by the closing line of the answer. */
export const noRuleText = (lang: SupportLang, intent: Intent, closing: string): string =>
  lang === 'en' ? `I have no confirmed rule about ${TOPIC_EN[intent]}. ${closing}` : `Nu am o regulă confirmată despre ${TOPIC[intent]}. ${closing}`

/** Text for a question that two official sources answer differently: both values, no choice. */
export function conflictText(intent: Intent, facts: Fact[], lang: SupportLang = 'ro'): string {
  return [
    lang === 'en' ? `The official documents do not say the same thing about ${TOPIC_EN[intent]}, so I am not choosing between them.` : `Documentele oficiale nu spun același lucru despre ${TOPIC[intent]}, așa că nu aleg eu între ele.`,
    ...facts.map((f) => describe(f, lang)),
  ].join(' ')
}

/** Every run of digits in `text`; the writer may not add one that the facts do not have. */
function digitRuns(text: string): Set<string> {
  return new Set(text.match(/\d+/g) ?? [])
}

/** True when each number and date part in `candidate` also appears in the facts. */
export function addsNoNumbers(candidate: string, facts: Fact[]): boolean {
  const allowed = digitRuns(
    facts
      .map((f) => [f.label, f.value, 'ticket_field' in f.source ? f.source.ticket_field : `${f.source.document} ${f.source.sentence} ${f.source.note ?? ''}`].join(' '))
      .join(' '),
  )
  return [...digitRuns(candidate)].every((n) => allowed.has(n))
}
