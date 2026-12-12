import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { clientSub, postSub } from '../../src/domain/acces/token'
import { scopeGuard } from '../../src/domain/control/scope'
import type { Store } from '../../src/domain/store'
import { activeEvacuation } from '../../src/domain/siguranta/state'
import { createTwinYoga } from '../../src/twin/yoga'
import { at, controlStore, countedStore } from '../control/helpers'

const NOW = at(22, 14)
let store: Store
let yoga: ReturnType<typeof createTwinYoga>
type Out = { data?: Record<string, any>; errors?: { message: string }[] } // eslint-disable-line @typescript-eslint/no-explicit-any

async function run(access: Access, query: string, variables: Record<string, unknown> = {}): Promise<Out> {
  const verdict = decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))
  if (!verdict.ok) return { errors: [{ message: `refuzat ${verdict.status}` }] }
  const res = await yoga.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) }), { access })
  return (await res.json()) as Out
}
const post = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const ASK = 'mutation($t: String!, $r: String!) { scena_evacuationAsk(target: $t, reason: $r) { ok data user_errors { code message } } }'
const CONFIRM = 'mutation($k: String!) { scena_evacuationConfirm(token: $k) { ok data user_errors { code message } } }'
const END_ASK = 'mutation { scena_evacuationEndAsk { ok data user_errors { code message } } }'
const END_CONFIRM = 'mutation($k: String!) { scena_evacuationEndConfirm(token: $k) { ok data user_errors { code message } } }'
const PLAN = 'query($t: String!) { scena_evacuationPlan(target: $t) { ok data user_errors { code message } } }'
const THRESH = 'mutation { scena_setDensityThresholds(atentie: 1.6, actiune: 1.8, oprire: 2.0) { ok user_errors { code message } } }'

const saved = { ...process.env }
beforeEach(() => {
  process.env.SCENA_PASSWORD = 'parola-de-test'
  process.env.SCENA_SESSION_SECRET = 'o-cheie-de-test-destul-de-lunga'
  store = controlStore()
  yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null, null)
})
afterEach(() => {
  process.env = { ...saved }
})

describe('evacuarea prin GraphQL', () => {
  it('organizatorul: cere, confirmă, vede evacuarea în control, oprește în doi pași', async () => {
    const ask = await run(org, ASK, { t: 'scena-1', r: 'aglomeratie' })
    expect(ask.data!.scena_evacuationAsk.ok).toBe(true)
    expect(activeEvacuation(store)).toBeNull()
    const token = ask.data!.scena_evacuationAsk.data.token as string
    const ok = await run(org, CONFIRM, { k: token })
    expect(ok.data!.scena_evacuationConfirm.ok).toBe(true)
    expect(activeEvacuation(store)).not.toBeNull()
    const view = await run(org, 'query { scena_control }')
    expect(view.data!.scena_control.safety.evacuation.zone).toBeTruthy()
    expect(view.data!.scena_control.safety.can_evacuate).toBe(true)
    const endAsk = await run(org, END_ASK)
    expect(endAsk.data!.scena_evacuationEndAsk.ok).toBe(true)
    expect(activeEvacuation(store)).not.toBeNull()
    expect((await run(org, END_CONFIRM, { k: endAsk.data!.scena_evacuationEndAsk.data.token })).data!.scena_evacuationEndConfirm.ok).toBe(true)
    expect(activeEvacuation(store)).toBeNull()
  })

  it('un post de teren, un client, un artist și echipa nu pot nici planifica, nici porni, nici opri, nici schimba pragurile', async () => {
    const field = [...store.posts.values()].find((p) => p.level === 'executie' && p.department_id === 'dep-47')!
    const others: Access[] = [post(field.id), post('F14'), post('F49'), { kind: 'role', claim: { role: 'client', sub: clientSub('x@y.ro') } }, { kind: 'role', claim: { role: 'artist', sub: 'x' } }, { kind: 'role', claim: { role: 'echipa', sub: '-' } }]
    for (const who of others) {
      expect((await run(who, ASK, { t: 'scena-1', r: 'incendiu' })).errors).toBeDefined()
      expect((await run(who, PLAN, { t: 'scena-1' })).errors).toBeDefined()
      expect((await run(who, END_ASK)).errors).toBeDefined()
      expect((await run(who, CONFIRM, { k: 'x' })).errors).toBeDefined()
      expect((await run(who, THRESH)).errors).toBeDefined()
    }
    expect(activeEvacuation(store)).toBeNull()
  })

  it('șeful crowd management poate, iar tokenul lui nu merge cu altă sesiune', async () => {
    const head = post('F47')
    const plan = await run(head, PLAN, { t: 'sector-2' })
    expect(plan.data!.scena_evacuationPlan.ok).toBe(true)
    const ask = await run(head, ASK, { t: 'sector-2', r: 'securitate' })
    const token = ask.data!.scena_evacuationAsk.data.token as string
    expect((await run(org, CONFIRM, { k: token })).data!.scena_evacuationConfirm.ok).toBe(false)
    expect((await run(OWNER, CONFIRM, { k: token })).data!.scena_evacuationConfirm.ok).toBe(false)
    expect((await run(head, CONFIRM, { k: token })).data!.scena_evacuationConfirm.ok).toBe(true)
    expect(store.decisions.get(activeEvacuation(store)!.decision_id!)?.decided_by_post_id).toBe('F47')
    const th = await run(head, THRESH)
    expect(th.data!.scena_setDensityThresholds.ok).toBe(true)
  })

  it('interogarea de control, cu evacuarea în ea, nu scrie nimic', async () => {
    const c = countedStore()
    const y = createTwinYoga(c.store, () => NOW, undefined, undefined, undefined, null, null)
    await run(org, ASK, { t: 'scena-1', r: 'aglomeratie' }) // pe alt store: nu contează
    c.reset()
    const res = await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'query { scena_control }' }) }), { access: org })
    expect(((await res.json()) as Out).data!.scena_control.safety).toBeTruthy()
    expect(c.changes()).toBe(0)
  })

  it('jurnalul de incident: omul trimis apare cu răspunsul lui, cu CSV și fără date din afara scopului', async () => {
    const ask = await run(org, ASK, { t: 'sector-1', r: 'exercitiu' })
    await run(org, CONFIRM, { k: ask.data!.scena_evacuationAsk.data.token })
    const rows = await run(org, 'query { scena_incidentRows }')
    const row = (rows.data!.scena_incidentRows as { key: string; title: string }[]).find((r) => r.key.startsWith('evacuare:'))!
    expect(row.title).toMatch(/^EXERCIȚIU/)
    const log = await run(org, 'query($k: String!) { scena_incidentLog(key: $k) }', { k: row.key })
    const entries = log.data!.scena_incidentLog.entries as { kind: string; mode: string | null; text: string }[]
    expect(entries.some((e) => e.kind === 'trimis')).toBe(true)
    expect(entries.some((e) => e.kind === 'confirmat' && e.mode === 'simulat')).toBe(true)
    expect(log.data!.scena_incidentLog.exercise).toBe(true)
    // un post al altui departament nu deschide jurnalul evacuării
    const other = await run(post('F14'), 'query($k: String!) { scena_incidentLog(key: $k) }', { k: row.key })
    expect(other.data!.scena_incidentLog).toBeNull()
  })
})
