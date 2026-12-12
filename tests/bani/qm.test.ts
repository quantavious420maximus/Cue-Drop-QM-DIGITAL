import { describe, expect, it } from 'vitest'
import { postSub } from '../../src/domain/acces/token'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { planFor } from '../../src/domain/qm/engine'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { say } from '../../src/domain/qm/speak'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, ctxFor, NIGHT, postOf, scopeFor, SECRET } from '../qm/helpers'

const store = controlStore()
const owner = (): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store) })

describe('QM răspunde despre bani din aceleași funcții', () => {
  const cases: [string, string][] = [
    ['cât am încasat azi?', 'revenue_today'],
    ['cât s-a încasat până acum', 'revenue_today'],
    ['care e cel mai bun bar?', 'best_place'],
    ['care e cel mai bun stand', 'best_place'],
    ['ce produs se termină primul?', 'first_to_run_out'],
  ]
  it.each(cases)('„%s” alege unealta %s', (q, tool) => {
    expect(planFor(q, ctxFor(store, ALL_SCOPE, NIGHT)).steps[0]?.tool).toBe(tool)
  })

  it.each(cases)('„%s”: răspunsul are cifre doar din rezultatul uneltei', (q) => {
    const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
    const plan = planFor(q, ctx)
    const results = plan.steps.map((s) => runTool(ctx, s.tool, s.input))
    expect(results.every((r) => r.ok)).toBe(true)
    const said = results.map((r, i) => say(plan.steps[i].tool, r)).join(' ')
    expect(said.length).toBeGreaterThan(20)
    expect(ungroundedNumbers(said, results.map((r) => r.data)), said).toEqual([])
    expect(said).not.toMatch(/[—–]/)
  })

  it('în simulare spune că datele sunt simulate', async () => {
    const r = await runTurn({ ...owner(), text: 'cât am încasat azi?' })
    expect(r.text).toMatch(/lei/)
    expect(r.text).toMatch(/simulate/)
    expect(r.brain).toBe('local')
  })

  it('un post de teren nu primește cifre de bani, nici prin întrebare, nici prin unealtă', async () => {
    const field = postOf(store, '47', 'executie')
    const p = store.posts.get(field.id)!
    const input = { store, scope: scopeFor(store, field.id), now: NIGHT, who: `post:${postSub(field.id)}`, actor_label: `${p.title}, ${p.holder}`, secret: SECRET, distance: alleyDistance(store) }
    for (const q of ['cât am încasat azi?', 'care e cel mai bun bar?']) {
      const r = await runTurn({ ...input, text: q })
      expect(r.text, q).toMatch(/doar pentru organizator/)
      expect(r.text).not.toMatch(/\d/)
    }
  })

  it('„ce produs se termină primul” respectă partea postului', () => {
    const field = postOf(store, '47', 'executie')
    const all = runTool(ctxFor(store, ALL_SCOPE, NIGHT), 'first_to_run_out', {})
    const mine = runTool(ctxFor(store, scopeFor(store, field.id), NIGHT), 'first_to_run_out', {})
    expect(all.ok && !all.data.none).toBe(true)
    expect(mine.ok && mine.data.none).toBe(true)
  })
})
