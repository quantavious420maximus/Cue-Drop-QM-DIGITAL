import { describe, expect, it } from 'vitest'
import type { MessagesClient } from '../../src/domain/juridic/claude-extractor'
import { keywordClassifier } from '../../src/domain/suport/classifier'
import { claudeWriter, pickSupportDeps } from '../../src/domain/suport/writer'

describe('scriitorul Claude', () => {
  it('trimite întrebarea și ciorna și întoarce textul modelului', async () => {
    let sent = ''
    const client: MessagesClient = {
      messages: {
        create: async (p) => {
          sent = p.messages[0].content
          return { content: [{ type: 'text', text: ' Ai 14 zile. ' }], stop_reason: 'end_turn' }
        },
      },
    }
    const out = await claudeWriter(client).write({ question: 'Q?', intent: 'refund', facts: [], draft: 'Ciorna 14 zile' })
    expect(out).toBe('Ai 14 zile.')
    expect(sent).toContain('Q?')
    expect(sent).toContain('Ciorna 14 zile')
  })

  it('o refuzare sau o tăiere dă text gol', async () => {
    const client: MessagesClient = { messages: { create: async () => ({ content: [{ type: 'text', text: 'parțial' }], stop_reason: 'max_tokens' }) } }
    expect(await claudeWriter(client).write({ question: 'Q', intent: 'other', facts: [], draft: 'd' })).toBe('')
  })

  it('fără ANTHROPIC_API_KEY nu există scriitor', () => {
    const d = pickSupportDeps({})
    expect(d.writer).toBeUndefined()
    expect(d.classifier).toBe(keywordClassifier)
    expect(pickSupportDeps({ ANTHROPIC_API_KEY: 'cheie-de-test' }).writer).toBeDefined()
  })
})
