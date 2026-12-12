import type Anthropic from '@anthropic-ai/sdk'
import type { ClaudeLike } from '../../src/domain/qm/claude'

/** A fake of the Claude client for the tests: it answers from a script and never goes to the network. */
export type Params = Anthropic.MessageCreateParamsNonStreaming
export const msg = (m: { stop_reason: string; content: unknown[] }): Anthropic.Message => m as unknown as Anthropic.Message
export const text = (t: string): Anthropic.Message => msg({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] })
/** One response with several tool calls: `toolUse('send_people', {...}, 'stock_of', {...})`. The ids are `t0`, `t2`, ... */
export function toolUse(...pairs: (string | Record<string, unknown>)[]): Anthropic.Message {
  const content: unknown[] = []
  for (let i = 0; i < pairs.length; i += 2) content.push({ type: 'tool_use', id: `t${i}`, name: pairs[i], input: pairs[i + 1] })
  return msg({ stop_reason: 'tool_use', content })
}
export function script(steps: (Anthropic.Message | ((p: Params) => Anthropic.Message))[]): { client: ClaudeLike; calls: Params[] } {
  const calls: Params[] = []
  const client: ClaudeLike = {
    messages: {
      create: (body) => {
        calls.push(JSON.parse(JSON.stringify(body)) as Params)
        const step = steps[calls.length - 1]
        if (!step) return Promise.reject(new Error('no more steps'))
        return Promise.resolve(typeof step === 'function' ? step(body) : step)
      },
    },
  }
  return { client, calls }
}
