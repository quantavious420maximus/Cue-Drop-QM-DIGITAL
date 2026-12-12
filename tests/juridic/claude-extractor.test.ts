import { describe, expect, it } from 'vitest'
import { claudeExtractor, pickExtractor, type MessagesClient } from '../../src/domain/juridic/claude-extractor'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'

const candidate = { key: 'checkin.fee', statement: 'Taxa e 75 RON.', value: '75 RON', valid_from: null, valid_to: null, source_sentence: 'Taxa de check-in este 75 RON.' }

function fake(text: string, stop: string = 'end_turn') {
  const calls: Record<string, unknown>[] = []
  const client: MessagesClient = {
    messages: {
      create: async (p) => {
        calls.push(p as unknown as Record<string, unknown>)
        return { content: [{ type: 'text', text }], stop_reason: stop }
      },
    },
  }
  return { client, calls }
}

describe('claudeExtractor', () => {
  it('trimite modelul și textul, parsează JSON-ul', async () => {
    const { client, calls } = fake(JSON.stringify({ rules: [candidate] }))
    const out = await claudeExtractor('k', client).extract('Textul documentului', 'Doc')
    expect(out).toEqual([candidate])
    expect(calls[0].model).toBe('claude-sonnet-5-5')
    expect(JSON.stringify(calls[0].messages)).toContain('Textul documentului')
  })

  it('acceptă JSON învelit în blocuri de cod', async () => {
    const { client } = fake('```json\n' + JSON.stringify({ rules: [candidate] }) + '\n```')
    expect(await claudeExtractor('k', client).extract('t', 'd')).toHaveLength(1)
  })

  it('răspuns invalid sau refuz dă listă goală', async () => {
    expect(await claudeExtractor('k', fake('nu e json').client).extract('t', 'd')).toEqual([])
    expect(await claudeExtractor('k', fake(JSON.stringify({ rules: [{ key: 1 }] })).client).extract('t', 'd')).toEqual([])
    expect(await claudeExtractor('k', fake('{"rules":[]}', 'refusal').client).extract('t', 'd')).toEqual([])
  })

  it('fără cheie se alege patternExtractor', () => {
    expect(pickExtractor({})).toBe(patternExtractor)
    expect(pickExtractor({ ANTHROPIC_API_KEY: '' })).toBe(patternExtractor)
    expect(pickExtractor({ ANTHROPIC_API_KEY: 'x' })).not.toBe(patternExtractor)
  })
})
