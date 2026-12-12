import { createClaude, modelKeyOf } from '../../lib/claude'
import { z } from 'zod'
import { MODEL, type MessagesClient } from '../juridic/claude-extractor'
import { INTENTS, type Classifier, type Intent } from './types'

/** Lower case, no diacritics, single spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** First match wins, so the order is the priority. Patterns run on normalized text (no diacritics). */
const RULES: [Intent, RegExp][] = [
  ['no_reply', /(am scris|scris pe (mail|e-?mail)|nu mi-?a (raspuns|raspuns)|niciun raspuns|nu am primit (niciun )?raspuns|fara raspuns|asteptat raspuns|no (reply|response)|didn'?t (get|receive) (a |any )?(reply|response)|no answer)/],
  ['event_cancelled', /(anulat|anulare|anuleaza|anuleze|cancel|se amana|amanat|postponed)/],
  ['lost_ticket', /(pierdut|nu (il )?gasesc|nu (il )?mai gasesc|nu (l-?)?am primit biletul|nu a venit biletul|lost (my )?ticket|can'?t find (my )?ticket|biletul nu a ajuns|descarc)/],
  ['transfer', /(transfer|altcuiva|alta persoana|cedez|ceda |redirectionez|schimb (biletul|titularul)|give (it|my ticket) to|someone else)/],
  ['upgrade', /(upgrade|mareste (biletul|categoria)|categorie superioara|bilet (mai )?bun|vip)/],
  ['checkin_fee', /(check-?in).*(taxa|cost|pret|cat |plat|fee|price)|(taxa|cost|pret|cat |plat|fee|price).*(check-?in)/],
  ['checkin_deadline', /(check-?in|checkin|check in)/],
  ['personalize_deadline', /(personaliz|numele de pe bilet|schimb (numele|datele)|name on (the )?ticket|personali[sz])/],
  ['wristband_balance', /(bratar|sold |soldul|wristband|balance|cashless)/],
  ['installments', /(\brate\b|\brata\b|\bratei\b|\bratelor\b|in rate|installment|instalment)/],
  ['refund', /(ramburs|refund|banii inapoi|returnez|inapoi banii|money back|retur)/],
  ['age', /(varst|\bani\b|minor|copil|age limit|how old|\bage\b)/],
]

/** Deterministic, no network: Romanian and English keywords, insensitive to diacritics. */
export const keywordClassifier: Classifier = {
  async classify(question: string): Promise<Intent> {
    const q = normalize(question)
    return RULES.find(([, re]) => re.test(q))?.[0] ?? 'other'
  },
}

const Reply = z.object({ intent: z.enum(INTENTS) })

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['intent'],
  properties: { intent: { type: 'string', enum: [...INTENTS] } },
} as const

const SYSTEM = `Clasifici întrebarea unui participant la festival într-o singură intenție, din lista:
${INTENTS.join(', ')}.
Alege "other" dacă nu se potrivește nimic. Răspunde doar cu JSON de forma {"intent":"..."}.`

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'classify' }) as unknown as MessagesClient
}

/** Asks Claude for one intent. Any failure or unknown label falls back to the keywords: a question is never lost. */
export function claudeClassifier(client: MessagesClient): Classifier {
  return {
    async classify(question: string): Promise<Intent> {
      try {
        const res = await client.messages.create({
          model: MODEL,
          max_tokens: 100,
          system: SYSTEM,
          messages: [{ role: 'user', content: question }],
          output_config: { format: { type: 'json_schema', schema: SCHEMA as unknown as Record<string, unknown> } },
        })
        const raw = res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('')
        const parsed = Reply.safeParse(JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')))
        if (parsed.success) return parsed.data.intent
      } catch {
        // network, API or parse error: use the keywords
      }
      return keywordClassifier.classify(question)
    },
  }
}

/** Claude only when ANTHROPIC_API_KEY is set. */
export function pickClassifier(env: Record<string, string | undefined> = process.env): Classifier {
  const key = modelKeyOf(env)
  if (!key || key.trim() === '') return keywordClassifier
  return claudeClassifier(realClient(key))
}
