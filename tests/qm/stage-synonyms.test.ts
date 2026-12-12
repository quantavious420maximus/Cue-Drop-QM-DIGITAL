import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { namedPlaces } from '../../src/domain/qm/context'
import { findPlace, planFor } from '../../src/domain/qm/engine'
import { modelTurn, SYSTEM_PROMPT, type ClaudeLike } from '../../src/domain/qm/claude'
import { resolvePlace } from '../../src/domain/qm/resolve'
import { runTool, TOOL_SPECS } from '../../src/domain/qm/tools'
import { ALL_SCOPE, controlStore, ctxFor, NIGHT } from './helpers'

const store = controlStore()
const places = namedPlaces(store)

const SAID: [string, string][] = [
  ['scena mare', 'scena-1'],
  ['scena principală', 'scena-1'],
  ['main stage', 'scena-1'],
  ['scena 1', 'scena-1'],
  ['essence', 'scena-2'],
  ['arena', 'scena-3'],
  ['nibiru arena', 'scena-3'],
  ['stand-up', 'scena-4'],
  ['comedy', 'scena-4'],
]

describe('F1 · sinonimele scenelor', () => {
  it.each(SAID)('resolverul: „%s” este %s', (said, id) => {
    expect(resolvePlace(said, places).chosen?.id).toBe(id)
  })
  it('„zona Essence” rămâne sectorul, nu scena', () => {
    expect(resolvePlace('zona essence', places).chosen?.id).toBe('sector-4')
    expect(findPlace('cât de plin e zona essence', places)?.resolution.chosen?.id).toBe('sector-4')
  })
  it('unealta now_playing primește sinonimele așa cum le spune omul', () => {
    for (const [said, id] of SAID) {
      const r = runTool(ctxFor(store, ALL_SCOPE, NIGHT), 'now_playing', { stage: said })
      expect(r.ok, said).toBe(true)
      expect(r.focus?.id, said).toBe(id)
    }
  })
  it('motorul local: „cine cântă acum la scena principală / la arena” ajunge la scena bună', () => {
    const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
    for (const [q, id] of [['cine cântă acum la scena principală', 'scena-1'], ['cine cântă acum la arena', 'scena-3'], ['ce cântă la comedy', 'scena-4']]) {
      const step = planFor(q, ctx).steps[0]
      expect(step.tool).toBe('now_playing')
      expect(step.input.stage, q).toBe(id)
    }
  })
  it('calea modelului: descrierile uneltelor și promptul poartă sinonimele, iar un apel cu „scena mare” răspunde', async () => {
    const desc = TOOL_SPECS.find((t) => t.name === 'now_playing')!.description
    expect(desc).toMatch(/scena mare/)
    expect(SYSTEM_PROMPT).toMatch(/scena principală/)
    expect(TOOL_SPECS.find((t) => t.name === 'reduce_volume')!.description).toMatch(/main stage/)
    let call = 0
    const msg = (content: Anthropic.ContentBlock[], stop: 'tool_use' | 'end_turn') => ({ content, stop_reason: stop }) as unknown as Anthropic.Message
    const client: ClaudeLike = {
      messages: {
        create: async () => (++call === 1 ? msg([{ type: 'tool_use', id: 't1', name: 'now_playing', input: { stage: 'scena mare' } } as Anthropic.ContentBlock], 'tool_use') : msg([{ type: 'text', text: 'Gata.' } as Anthropic.ContentBlock], 'end_turn')),
      },
    }
    const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
    const turn = await modelTurn(client, async (use) => runTool(ctx, use.name, use.input), [], 'Cine cântă acum la scena mare?')
    expect(turn.results[0].result.ok).toBe(true)
    expect(turn.results[0].result.focus?.id).toBe('scena-1')
  })
})
