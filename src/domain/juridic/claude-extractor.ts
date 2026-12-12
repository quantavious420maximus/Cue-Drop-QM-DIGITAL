import { createClaude, EXTRACT_TIMEOUT_MS, modelKeyOf } from '../../lib/claude'
import { z } from 'zod'
import { patternExtractor } from './pattern-extractor'
import type { CandidateRule, Extractor } from './types'

export const MODEL = 'claude-sonnet-5-5'

const Candidate = z.object({
  key: z.string().min(1),
  statement: z.string().min(1),
  value: z.string().min(1),
  valid_from: z.string().nullable(),
  valid_to: z.string().nullable(),
  source_sentence: z.string().min(1),
})
const Reply = z.object({ rules: z.array(Candidate) })

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['rules'],
  properties: {
    rules: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'statement', 'value', 'valid_from', 'valid_to', 'source_sentence'],
        properties: {
          key: { type: 'string' },
          statement: { type: 'string' },
          value: { type: 'string' },
          valid_from: { type: ['string', 'null'] },
          valid_to: { type: ['string', 'null'] },
          source_sentence: { type: 'string' },
        },
      },
    },
  },
} as const

const SYSTEM = `Ești un asistent care extrage reguli dintr-un regulament sau contract în limba română.
Pentru fiecare regulă cu o valoare concretă (sumă, termen, vârstă, oră) întoarce un obiect cu:
key (de forma tema.tipul, de exemplu checkin.fee, refund.deadline, age, personalize.deadline, wristband.deadline, installments.fee; tema "other" dacă nu se potrivește),
statement (regula pe scurt), value (valoarea normalizată: "75 RON", "14 zile", "2027-06-12", "16"),
valid_from și valid_to (ISO sau null), source_sentence (propoziția din document, copiată EXACT, cuvânt cu cuvânt).
Nu inventa nimic. Dacă nu ești sigur de o regulă, las-o deoparte. Răspunde doar cu JSON de forma {"rules":[...]}.`

/** The slice of the Anthropic client the extractor uses; tests pass a fake. */
export interface MessagesClient {
  messages: {
    create(params: {
      model: string
      max_tokens: number
      system: string
      messages: { role: 'user'; content: string }[]
      output_config?: { format: { type: 'json_schema'; schema: Record<string, unknown> } }
    }): Promise<{ content: { type: string; text?: string }[]; stop_reason?: string | null }>
  }
}

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'extract', timeoutMs: EXTRACT_TIMEOUT_MS }) as unknown as MessagesClient
}

function parse(raw: string): CandidateRule[] {
  const body = raw.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')
  try {
    const r = Reply.safeParse(JSON.parse(body))
    return r.success ? r.data.rules : []
  } catch {
    return []
  }
}

/** Asks Claude for the same JSON shape as the pattern extractor. Sources are checked later by ingestDocument. */
export function claudeExtractor(apiKey: string, client: MessagesClient = realClient(apiKey)): Extractor {
  return {
    async extract(text, docName) {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 16000,
        system: SYSTEM,
        messages: [{ role: 'user', content: `Document: ${docName}\n\n${text}` }],
        output_config: { format: { type: 'json_schema', schema: SCHEMA as unknown as Record<string, unknown> } },
      })
      if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') return []
      return parse(res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join(''))
    },
  }
}

/** Claude only when ANTHROPIC_API_KEY is set; otherwise the deterministic extractor. */
export function pickExtractor(env: Record<string, string | undefined> = process.env): Extractor {
  const key = modelKeyOf(env)
  if (!key || key.trim() === '') return patternExtractor
  const claude = claudeExtractor(key)
  // A failed or empty Claude call must not block an upload: fall back to the deterministic extractor.
  return {
    async extract(text, docName) {
      try {
        const out = await claude.extract(text, docName)
        if (out.length > 0) return out
      } catch {
        // network or API error: use the patterns
      }
      return patternExtractor.extract(text, docName)
    },
  }
}
