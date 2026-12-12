import { createClaude, modelKeyOf } from '../../lib/claude'
import { MODEL, type MessagesClient } from '../juridic/claude-extractor'
import { pickClassifier } from './classifier'
import type { SupportDeps, Writer } from './types'

const SYSTEM = `Rescrii un răspuns de suport pentru un participant la festival, în română, cald și scurt (cel mult patru propoziții).
Păstrezi exact valorile, datele și sursele din răspunsul-ciornă. Nu adaugi niciun număr, nicio dată, nicio sumă și nicio regulă care nu apare în ciornă.
Nu folosești liniuțe lungi. Răspunzi doar cu textul final.`

/** The same instruction for a visitor who reads English: the draft is already English, and the quotes from the Romanian documents stay as they are. */
const SYSTEM_EN = `You rewrite a support answer for a festival attendee, in English, warm and short (at most four sentences).
Keep exactly the values, dates and sources of the draft answer. Quotes from the organisers' documents stay in their original Romanian. Do not add any number, date, amount or rule that is not in the draft.
Do not use long dashes. Reply only with the final text.`

/** One client per feature, made by the one constructor: time limit, bounded retries, the switch and the count are all there. */
function realClient(apiKey: string): MessagesClient {
  return createClaude(apiKey, { feature: 'support' }) as unknown as MessagesClient
}

/** Rephrases the template text. answerQuestion keeps the result only if it adds no number or date. */
export function claudeWriter(client: MessagesClient): Writer {
  return {
    async write({ question, draft, lang }) {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 600,
        system: lang === 'en' ? SYSTEM_EN : SYSTEM,
        messages: [{ role: 'user', content: lang === 'en' ? `The question: ${question}\n\nThe draft:\n${draft}` : `Întrebarea: ${question}\n\nCiorna:\n${draft}` }],
      })
      if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') return ''
      return res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim()
    },
  }
}

/** Claude for the classifier and the writer only when ANTHROPIC_API_KEY is set; otherwise keywords and templates. */
export function pickSupportDeps(env: Record<string, string | undefined> = process.env): SupportDeps {
  const key = modelKeyOf(env)
  const classifier = pickClassifier(env)
  if (!key || key.trim() === '') return { classifier }
  return { classifier, writer: claudeWriter(realClient(key)) }
}

/**
 * The same dependencies, chosen at the moment of each call and not once: the switch „model calls off” takes effect on the next question, and a question
 * made while it is on says so (the trace of the work it runs in is told).
 */
export function lazySupportDeps(env: Record<string, string | undefined> = process.env): SupportDeps {
  return {
    classifier: {
      classify: (question) => pickClassifier(env).classify(question),
    },
    writer: { write: (input) => pickSupportDeps(env).writer?.write(input) ?? Promise.resolve('') },
  }
}
