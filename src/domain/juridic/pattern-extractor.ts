import type { CandidateRule, Extractor } from './types'

type Kind = 'fee' | 'deadline' | 'age' | 'time'

const P = '(?<![\\p{L}])'
const E = '(?![\\p{L}])'

/** Keyword map, most specific first. Matched on the lower-cased sentence. */
const TOPICS: [RegExp, string][] = [
  [/brăț/u, 'wristband'],
  [/check-?in/u, 'checkin'],
  [/personaliz/u, 'personalize'],
  [/vârst/u, 'age'],
  [new RegExp(`${P}(rate|rată|rata|ratelor|ratei)${E}`, 'u'), 'installments'],
  [/ramburs/u, 'refund'],
  [/taxă|taxa|taxe/u, 'fee'],
]

/** Stable rule key: topic from the keyword map plus the kind of value. */
export function ruleKey(sentence: string, kind: Kind | string): string {
  const s = sentence.toLowerCase()
  const topic = kind === 'age' ? 'age' : (TOPICS.find(([re]) => re.test(s))?.[1] ?? 'other')
  return topic === kind ? topic : `${topic}.${kind}`
}

const MONTHS: Record<string, string> = {
  ianuarie: '01', februarie: '02', martie: '03', aprilie: '04', mai: '05', iunie: '06',
  iulie: '07', august: '08', septembrie: '09', octombrie: '10', noiembrie: '11', decembrie: '12',
}

const pad = (n: string) => n.padStart(2, '0')

function money(s: string): string | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(lei|ron|eur|euro)(?![\p{L}])/iu.exec(s)
  if (!m) return null
  const cur = m[2].toLowerCase()
  return `${m[1].replace(',', '.')} ${cur === 'lei' || cur === 'ron' ? 'RON' : 'EUR'}`
}

function deadline(s: string): string | null {
  const days = /în termen de (?:maximum |cel mult |minimum )?(\d+)\s+(?:de\s+)?zile/iu.exec(s) ?? /cu (?:cel puțin |minimum )?(\d+)\s+(?:de\s+)?zile înainte/iu.exec(s)
  if (days) return `${days[1]} zile`
  const named = /până la (?:data de )?(\d{1,2})\s+(ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie)(?:\s+(\d{4}))?/iu.exec(s)
  if (named) {
    const mm = MONTHS[named[2].toLowerCase()]
    return named[3] ? `${named[3]}-${mm}-${pad(named[1])}` : `${pad(named[1])}.${mm}`
  }
  const num = /până la (?:data de )?(\d{1,2})\.(\d{1,2})\.(\d{4})/iu.exec(s)
  if (num) return `${num[3]}-${pad(num[2])}-${pad(num[1])}`
  return null
}

function age(s: string): string | null {
  const m = /(minim(?:um|ă)?|cel puțin|maxim(?:um|ă)?|cel mult)\s+(?:de\s+)?(\d{1,2})\s+(?:de\s+)?ani/iu.exec(s)
  if (!m) return null
  return /^(maxim|cel mult)/iu.test(m[1]) ? `max ${m[2]}` : m[2]
}

/** „maximum 4 bilete”, „cel mult 6 bilete”: tickets per person. */
function ticketLimit(s: string): string | null {
  const m = /(?:maxim(?:um)?|cel mult)\s+(?:de\s+)?(\d{1,3})\s+(?:de\s+)?bilete/iu.exec(s)
  return m ? String(Number(m[1])) : null
}

function time(s: string): string | null {
  const m = /(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?!\d)/.exec(s)
  return m ? `${pad(m[1])}:${m[2]}` : null
}

/** Lines first, then sentences. Whitespace is collapsed so the sentence is findable in the text. */
function sentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.replace(/\s+/g, ' ').trim().split(/(?<=[.!?;])\s+/))
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Synchronous core: money, deadlines, ages, time windows and the ticket limit. */
export function extractCandidates(text: string): CandidateRule[] {
  const out: CandidateRule[] = []
  for (const sentence of sentences(text)) {
    const found: [Kind, string | null][] = [
      ['fee', money(sentence)],
      ['deadline', deadline(sentence)],
      ['age', age(sentence)],
      ['time', time(sentence)],
    ]
    const limit = ticketLimit(sentence)
    if (limit !== null) out.push({ key: 'tickets.limit', statement: sentence, value: limit, valid_from: null, valid_to: null, source_sentence: sentence })
    for (const [kind, value] of found) {
      if (value === null) continue
      out.push({ key: ruleKey(sentence, kind), statement: sentence, value, valid_from: null, valid_to: null, source_sentence: sentence })
    }
  }
  return out
}

/** Deterministic, no network. */
export const patternExtractor: Extractor = {
  async extract(text: string): Promise<CandidateRule[]> {
    return extractCandidates(text)
  },
}
