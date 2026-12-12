import { describe, expect, it } from 'vitest'
import { runTool } from '../../src/domain/qm/tools'
import { say } from '../../src/domain/qm/speak'
import { controlStore, ctxFor, NIGHT, scopeFor } from './helpers'

const store = controlStore()
const posts = [...store.posts.values()]
const light = posts.filter((p) => p.department_id === 'dep-32')
const field = posts.find((p) => p.level === 'executie' && p.department_id === 'dep-60')!
const head = posts.find((p) => p.level === 'sef_departament' && p.department_id === 'dep-60')!

/** Everything a session could learn from one answer: the sentence and the data handed to the model. */
const learned = (postId: string, tool: string, input: Record<string, unknown>): string => {
  const ctx = ctxFor(store, scopeFor(store, postId), NIGHT, `post:${postId}`, 'x')
  const r = runTool(ctx, tool, input)
  return `${say(tool, r)} ${JSON.stringify(r)}`
}

const CASES: [string, Record<string, unknown>][] = [
  ['who_handles', { topic: 'lumini la scena', place: 'scena-1' }],
  ['who_handles', { topic: 'lumini' }],
  ['people_find', { name: light[1].holder }],
  ['people_find', { department: 'lumini', ask: 'boss' }],
  ['pay_info', {}],
  ['pay_info', { name: light[1].holder }],
  ['structure_info', { department: 'lumini' }],
  ['contracts_info', {}],
  ['firms_info', {}],
  ['invoices_info', {}],
  ['budgets_info', {}],
  ['restock_info', {}],
  ['decisions_info', {}],
  ['logistics_info', { what: 'transports' }],
  ['area_info', { area: 'sales' }],
  ['area_info', { area: 'support' }],
]

describe('un rol mic nu află nimic din afara părții lui, prin nicio unealtă de citire', () => {
  for (const who of [head, field]) {
    describe(`${who.title} (${who.level})`, () => {
      it.each(CASES)('%s %j: niciun nume, tarif sau contract din afară', (tool, input) => {
        const said = learned(who.id, tool, input)
        for (const p of light) expect(said, `${p.holder}`).not.toContain(p.holder)
        if (tool === 'pay_info') expect(said).not.toMatch(/lei/)
        expect(said).not.toMatch(/ctr-\d/)
      })
    })
  }
  it('rutarea: „cine se ocupă de lumini la scena mare” dă departamentul și numărul, nu numele celor din afara părții', () => {
    const said = learned(head.id, 'who_handles', { topic: 'lumini' })
    expect(said).toMatch(/Lumini/)
    for (const p of light) expect(said).not.toContain(p.holder)
  })
})
