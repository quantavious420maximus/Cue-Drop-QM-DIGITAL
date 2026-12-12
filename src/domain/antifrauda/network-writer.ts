import { createClaude, modelKeyOf } from '../../lib/claude'
import { MODEL, type MessagesClient } from '../juridic/claude-extractor'
import type { AccountNetwork } from './networks'

export interface NetworkSummarizer {
  summarize(input: { facts: string[]; draft: string }): Promise<string>
}

const SYSTEM = `Rezumi în română, în două propoziții cel mult, o grupare de comenzi pe care sistemul a găsit-o după reguli.
Spui doar ce arată faptele, calm. Nu acuzi pe nimeni, nu folosești cuvintele „fraudă”, „hoț” sau „bot”, nu spui că cineva a greșit.
Spui că un om hotărăște ce urmează. Nu dai niciun scor și nu propui blocarea cuiva.
Nu adaugi niciun număr care nu apare în fapte. Nu folosești liniuțe lungi. Răspunzi doar cu textul final.`

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'network' }) as unknown as MessagesClient
}

export function claudeNetworkSummarizer(client: MessagesClient): NetworkSummarizer {
  return {
    async summarize({ facts, draft }) {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 300,
        system: SYSTEM,
        messages: [{ role: 'user', content: `Fapte: ${facts.join(' | ')}\n\nCiorna:\n${draft}` }],
      })
      if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') return ''
      return res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim()
    },
  }
}

/** Claude only when ANTHROPIC_API_KEY is set; otherwise the deterministic sentence alone. */
export function pickNetworkSummarizer(env: Record<string, string | undefined> = process.env): NetworkSummarizer | undefined {
  const key = modelKeyOf(env)
  return key && key.trim() !== '' ? claudeNetworkSummarizer(realClient(key)) : undefined
}

/** The facts the summary may use: the counts and the masked hints, as short sentences. */
export function networkFacts(n: AccountNetwork): string[] {
  return [
    `${n.members.length} cumpărători`,
    `${n.attempts} încercări`,
    `${n.orders} comenzi`,
    `${n.tickets} bilete`,
    ...n.links.map((l) => `legătură ${l.type}: ${l.value_hint}`),
    n.explanation,
  ]
}

/** Every number in the text, as the digits it is written with. */
export function numbersIn(text: string): string[] {
  return text.match(/\d+/g) ?? []
}

/**
 * The sentence shown for a network. The deterministic one by default; Claude's rewrite only when every number in it
 * appears in the facts, and it is not empty. Any failure falls back to the deterministic sentence.
 */
export async function summarizeNetwork(n: AccountNetwork, summarizer?: NetworkSummarizer): Promise<string> {
  if (!summarizer) return n.explanation
  const facts = networkFacts(n)
  const allowed = new Set(facts.flatMap(numbersIn))
  const written = await summarizer.summarize({ facts, draft: n.explanation }).catch(() => '')
  const text = written.trim()
  if (text === '' || !numbersIn(text).every((x) => allowed.has(x))) return n.explanation
  return text
}
