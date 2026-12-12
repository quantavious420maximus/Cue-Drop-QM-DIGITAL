import { beforeEach, describe, expect, it } from 'vitest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { loadLaunchExample } from '../../src/domain/lansare/example'
import { listProducts } from '../../src/domain/catalog'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

const NOW = new Date('2026-11-26T12:00:00Z')
let store: Store
let yoga: ReturnType<typeof createTwinYoga>

async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

const DRAFT = `id store_code status ready ticket_limit ticket_limit_source products{ sku name price stock } benefits{ name kind value } ticket_errors{ line message } product_errors{ line } conflicts{ key rules{ id value } } pending_rules{ id } checklist{ key done detail }`
const PREPARE = `mutation($o:String!,$e:String!,$c:String!,$r:String!,$b:String!,$p:String){ scena_prepareLaunch(organizer:$o,event:$e,storeCode:$c,regulament:$r,bilete:$b,produse:$p){ draft{ ${DRAFT} } user_errors{ code message } } }`
const PUBLISH = `mutation($i:String!){ scena_publishLaunch(id:$i){ draft{ ${DRAFT} } user_errors{ code message } } }`

const vars = () => {
  const x = loadLaunchExample()
  return { o: x.organizer, e: x.event, c: x.store_code, r: x.regulament, b: x.bilete, p: x.produse }
}

beforeEach(() => {
  store = createSeededStore()
  yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
})

describe('scena_ lansare', () => {
  it('pregătirea întoarce produsele, erorile pe linie, contradicția și lista de verificare', async () => {
    const r = (await gql(PREPARE, vars())).data.scena_prepareLaunch
    expect(r.user_errors).toEqual([])
    expect(r.draft).toMatchObject({ id: 'launch:dealul-verde', status: 'pregatit', ready: false, ticket_limit: 5, ticket_limit_source: 'regulament' })
    expect(r.draft.products).toHaveLength(3)
    expect(r.draft.products[0]).toMatchObject({ name: 'Acces general · 3 zile', price: 289, stock: 400 })
    expect(r.draft.ticket_errors).toHaveLength(1)
    expect(r.draft.conflicts).toHaveLength(1)
    expect(r.draft.pending_rules.length).toBeGreaterThan(5)
    expect(r.draft.checklist.map((c: { key: string }) => c.key)).toEqual(['rules', 'conflicts', 'lines', 'products'])
    expect(listProducts(store, 'dealul-verde')).toEqual([]) // nimic publicat
  })

  it('lista de pregătiri și o pregătire după id', async () => {
    await gql(PREPARE, vars())
    const all = (await gql(`{ scena_launchDrafts{ id status } }`)).data.scena_launchDrafts
    expect(all).toEqual([{ id: 'launch:dealul-verde', status: 'pregatit' }])
    const one = (await gql(`query($i:String!){ scena_launchDraft(id:$i){ organizer event } }`, { i: 'launch:dealul-verde' })).data.scena_launchDraft
    expect(one.event).toBe('Festivalul Dealul Verde 2027')
  })

  it('publicarea e refuzată cu NOT_READY, apoi reușește după ce omul a rezolvat totul', async () => {
    const draft = (await gql(PREPARE, { ...vars(), b: vars().b.replace('foarte scump', '499') })).data.scena_prepareLaunch.draft
    const refused = (await gql(PUBLISH, { i: draft.id })).data.scena_publishLaunch
    expect(refused.user_errors.length).toBeGreaterThanOrEqual(2)
    expect(refused.user_errors.every((e: { code: string }) => e.code === 'NOT_READY')).toBe(true)
    expect(refused.draft.status).toBe('pregatit')

    await gql(`mutation($i:String!){ scena_rejectRule(id:$i){ user_errors{ code } } }`, { i: draft.conflicts[0].rules[0].id })
    for (const rule of draft.pending_rules) await gql(`mutation($i:String!){ scena_confirmRule(id:$i){ user_errors{ code } } }`, { i: rule.id })
    const live = (await gql(`query($i:String!){ scena_launchDraft(id:$i){ ready conflicts{ key } pending_rules{ id } } }`, { i: draft.id })).data.scena_launchDraft
    expect(live.conflicts).toEqual([])
    const done = (await gql(PUBLISH, { i: draft.id })).data.scena_publishLaunch
    expect(done.user_errors).toEqual([])
    expect(done.draft.status).toBe('publicat')
    expect(listProducts(store, 'dealul-verde')).toHaveLength(4)
  })

  it('id necunoscut, câmpuri goale sau cod luat dau user_errors, nu excepții', async () => {
    const a = await gql(`{ scena_launchDraft(id:"launch:nu"){ id } }`)
    expect(a.errors).toBeUndefined()
    expect(a.data.scena_launchDraft).toBeNull()
    const b = await gql(PUBLISH, { i: 'launch:nu' })
    expect(b.errors).toBeUndefined()
    expect(b.data.scena_publishLaunch).toEqual({ draft: null, user_errors: [{ code: 'DRAFT_NOT_FOUND', message: 'Pregătirea launch:nu nu există.' }] })
    const c = await gql(PREPARE, { o: '', e: '', c: 'bp', r: '', b: '', p: null })
    expect(c.errors).toBeUndefined()
    expect(c.data.scena_prepareLaunch.draft).toBeNull()
    expect(c.data.scena_prepareLaunch.user_errors.map((e: { code: string }) => e.code)).toContain('STORE_CODE_TAKEN')
  })
})
