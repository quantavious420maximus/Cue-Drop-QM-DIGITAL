import type { Fact, Intent } from './types'

/** The two languages of the assistant's answers. */
export type SupportLang = 'ro' | 'en'

/**
 * The English side of the ticket assistant: the opening line per intent, the topic names, and the labels and values of the facts. The facts are
 * computed once, in Romanian, and kept that way in the case a person reads; only what the buyer sees is put into English, here. A rule's own
 * sentence and the name of its document are the organisers' Romanian text, quoted as they are.
 */
export const INTRO_EN: Record<Intent, string> = {
  checkin_deadline: 'Here is what we know about the check-in for your ticket.',
  checkin_fee: 'Here is what we know about the check-in fee.',
  personalize_deadline: 'Here is what we know about personalising your ticket.',
  refund: 'Here is what the rules say about refunds.',
  lost_ticket: 'A ticket is never lost: you can download it again right from here.',
  upgrade: 'Here are the upgrades your ticket has.',
  installments: 'Here is the state of the instalment payment.',
  wristband_balance: 'Here is what we know about your wristband.',
  event_cancelled: 'A cancelled event is not covered by a confirmed rule.',
  transfer: 'Transferring a ticket is not covered by a confirmed rule.',
  age: 'Here is what the rules say about age.',
  no_reply: 'We are sorry the reply is late.',
  other: 'I cannot answer this from the ticket and the rules alone.',
}

export const TOPIC_EN: Record<Intent, string> = {
  checkin_deadline: 'the check-in deadline',
  checkin_fee: 'the check-in fee',
  personalize_deadline: 'the personalisation deadline',
  refund: 'refunds',
  lost_ticket: 'a lost ticket',
  upgrade: 'the upgrade',
  installments: 'the instalment payment',
  wristband_balance: 'the wristband balance',
  event_cancelled: 'a cancelled event',
  transfer: 'transferring the ticket',
  age: 'the age limit',
  no_reply: 'a reply that is late',
  other: 'your question',
}

export const ESCALATION_NOTICE_EN = 'We have sent your question to a colleague, with all the context.'
export const ERRORS_EN = {
  ticket: 'We could not find a ticket with this code.',
  empty: 'Write a question.',
  tooLong: (max: number) => `The question can have at most ${max} characters.`,
} as const

const LABELS: Readonly<Record<string, string>> = {
  'Taxa de check-in conform regulamentului': 'Check-in fee according to the rules',
  'Termenul de personalizare conform regulamentului': 'Personalisation deadline according to the rules',
  'Termenul de rambursare': 'Refund deadline',
  'Taxa de rambursare': 'Refund fee',
  'Termenul de returnare a soldului brățării': 'Deadline to return the wristband balance',
  'Anularea unui eveniment': 'Cancelling an event',
  'Transferul biletului': 'Transferring the ticket',
  'Vârsta minimă de acces': 'Minimum age for entry',
  'Plata în rate': 'Instalment payment',
  'Rate plătite': 'Instalments paid',
  'Totalul comenzii': 'Order total',
  'Rata restantă': 'Overdue instalment',
  'Următoarea rată': 'Next instalment',
  'Rate rămase': 'Instalments left',
  'Termenul de check-in': 'Check-in deadline',
  'Check-in': 'Check-in',
  'Taxa de check-in': 'Check-in fee',
  'Termenul de personalizare': 'Personalisation deadline',
  Descărcare: 'Download',
  Comanda: 'Order',
  'Upgrade disponibil': 'Upgrade available',
  Brățara: 'Wristband',
  'Soldul brățării (date de test)': 'Wristband balance (test data)',
  'Evenimentul biletului tău': 'The event of your ticket',
  'Numele de pe bilet se schimbă până la': 'The name on the ticket can be changed until',
  'Numele de pe bilet': 'Name on the ticket',
}

const VALUES: Readonly<Record<string, string>> = {
  'comanda nu este plătită în rate': 'the order is not paid in instalments',
  'niciuna, planul este plătit integral': 'none, the plan is paid in full',
  'nu este stabilit pe biletul tău': 'not set on your ticket',
  făcut: 'done',
  nefăcut: 'not done',
  'biletul se poate descărca din această pagină': 'the ticket can be downloaded from this page',
  'biletul nu se poate descărca': 'the ticket cannot be downloaded',
  'niciunul pentru acest bilet': 'none for this ticket',
  'nu este asociată acestui bilet': 'not linked to this ticket',
  'termenul nu este stabilit': 'the deadline is not set',
}

const MONTHS_RO = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** `75,50 RON` to `75.50 RON`, `12 iunie 2027` to `12 June 2027`, `14 zile` to `14 days`: the shapes the facts and the rules' values take. */
function valueEn(v: string): string {
  if (VALUES[v] !== undefined) return VALUES[v]
  let out = v
  out = out.replace(/(\d+),(\d{2}) RON/g, '$1.$2 RON')
  out = out.replace(/(\d{1,2}) (ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie) (\d{4})/g, (_m, d: string, mo: string, y: string) => `${d} ${MONTHS_EN[MONTHS_RO.indexOf(mo)]} ${y}`)
  out = out.replace(/^(\d+) din (\d+)$/, '$1 of $2')
  out = out.replace(/, scadentă pe /, ', due on ')
  out = out.replace(/\b(\d+) zile\b/, '$1 days').replace(/\b(\d+) ani\b/, '$1 years')
  return out
}

const labelEn = (l: string): string => LABELS[l] ?? l.replace(/^Upgrade la /, 'Upgrade to ')

/** A fact as the English reader sees it. The rule's source sentence stays as the document wrote it. */
export function factEn(f: Fact): Fact {
  const note = 'note' in f.source && f.source.note ? f.source.note.replace(/^valoare schimbată de organizator din (.+) în (.+)$/, (_m, a: string, b: string) => `value changed by the organiser from ${valueEn(a)} to ${valueEn(b)}`) : undefined
  const source = 'ticket_field' in f.source ? f.source : { ...f.source, ...(note ? { note } : {}) }
  return { label: labelEn(f.label), value: valueEn(f.value), source }
}

export const factIn = (lang: SupportLang, f: Fact): Fact => (lang === 'en' ? factEn(f) : f)
