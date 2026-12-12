import { createClaude, modelKeyOf } from '../../lib/claude'
import { MODEL, type MessagesClient } from '../juridic/claude-extractor'
import type { AsyncOfferWriter } from './offers'

const SYSTEM = `Rescrii motivul unei oferte pentru un participant la festival, în română, cald, într-o singură propoziție.
Păstrezi exact faptele din ciornă. Nu adaugi niciun număr, nicio sumă, niciun loc rămas și niciun oraș care nu apare în fapte.
Nu folosești liniuțe lungi. Răspunzi doar cu textul final.`

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'offers' }) as unknown as MessagesClient
}

/** Claude rephrases the template reason. The caller keeps the text only if it adds no number. */
export function claudeOfferWriter(client: MessagesClient): AsyncOfferWriter {
  return {
    async write({ facts, draft }) {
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

/** Claude only when ANTHROPIC_API_KEY is set; otherwise the templates alone. */
export function pickOfferWriter(env: Record<string, string | undefined> = process.env): AsyncOfferWriter | undefined {
  const key = modelKeyOf(env)
  return key && key.trim() !== '' ? claudeOfferWriter(realClient(key)) : undefined
}
