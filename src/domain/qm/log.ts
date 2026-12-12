import { toCsv, type Cell } from '../bani/csv'
import type { Store } from '../store'

/** How many exchanges are kept. When a new one arrives past this, the oldest is dropped, and the page says so. */
export const LOG_MAX = 500
const KEY = 'log'
const TEXT_MAX = 600

export const OUTCOMES = ['answered', 'acted', 'refused', 'no_data'] as const
export type Outcome = (typeof OUTCOMES)[number]

/** One exchange with QM. `who` is a role or a post title, never a name or an e-mail. */
export interface QmLogEntry {
  id: number
  at: string
  who: string
  question: string
  answer: string
  tools: string[]
  /** One outcome per part of the message (a message with two orders and a question has three). */
  outcomes: Outcome[]
  /** The reason, when a part was refused. */
  reason: string | null
  lang: 'ro' | 'en'
  /** What was said aloud: the answer turned into words (numbers, units and codes expanded). The answer itself stays as it was shown. */
  spoken?: string
  brain: 'claude' | 'local'
  /** Said aloud with the voice of the service, or by the browser, or not at all (filled by the screen later is not possible: kept as asked). */
  proposal?: 'yes' | 'no' | null
  /** The answer held personal data of people (a birth date, a contract, pay, a phone number, an e-mail address): marked „date personale” on the page and in the CSV, with who asked. */
  personal?: boolean
}

export interface QmLog {
  entries: QmLogEntry[]
  /** How many were dropped to stay within the limit. */
  dropped: number
  next: number
}

const EMPTY: QmLog = { entries: [], dropped: 0, next: 1 }
export const readLog = (store: Store): QmLog => store.qmLog.get(KEY) ?? EMPTY

/** Text for the log: e-mail addresses and long digit runs (phones, cards) are masked, the length is cut. */
export function cleanText(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[e-mail]')
    .replace(/\+?\d[\d\s-]{8,}\d/g, '[număr]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TEXT_MAX)
}

export function appendLog(store: Store, e: Omit<QmLogEntry, 'id' | 'at'>, now: Date): QmLogEntry {
  const log = readLog(store)
  const entry: QmLogEntry = { ...e, id: log.next, at: now.toISOString(), question: cleanText(e.question), answer: cleanText(e.answer), spoken: e.spoken ? cleanText(e.spoken) : undefined, reason: e.reason ? cleanText(e.reason) : null, who: cleanText(e.who).slice(0, 80) }
  const all = [...log.entries, entry]
  const cut = Math.max(0, all.length - LOG_MAX)
  store.qmLog.set(KEY, { entries: all.slice(cut), dropped: log.dropped + cut, next: log.next + 1 })
  return entry
}

export const NO_ANSWER = (e: QmLogEntry): boolean => e.outcomes.includes('no_data') || e.outcomes.includes('refused')

/** The mark the log page and the CSV carry for an answer with personal data. */
export const PERSONAL_MARK = 'date personale'

const OUTCOME_WORD: Record<Outcome, string> = { answered: 'răspuns', acted: 'acțiune', refused: 'refuzat', no_data: 'fără date' }
export const outcomeWord = (o: Outcome): string => OUTCOME_WORD[o]

/** The log as the app's CSV (semicolons, a BOM, nothing a spreadsheet would run as a formula). */
export function logCsv(entries: readonly QmLogEntry[]): string {
  const rows: Cell[][] = entries.map((e) => [e.id, e.at, e.who, e.question, e.answer, e.tools.join(', '), e.outcomes.map(outcomeWord).join(', '), e.reason, e.lang, e.brain, e.personal ? PERSONAL_MARK : ''])
  return toCsv(['Nr', 'Moment', 'Cine', 'Întrebare', 'Răspuns', 'Unelte', 'Rezultat', 'Motiv refuz', 'Limbă', 'Creier'], rows)
}
