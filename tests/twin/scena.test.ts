import { beforeEach, describe, expect, it } from 'vitest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>

async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

beforeEach(() => {
  store = createSeededStore()
  yoga = createTwinYoga(store, () => new Date('2026-12-01T10:00:00Z'), patternExtractor)
})

describe('scena_ GraphQL', () => {
  it('seed: două documente, reguli confirmate, patru contradicții', async () => {
    const d = (await gql(`{ scena_documents { name dataset rule_count } }`)).data.scena_documents
    expect(d).toHaveLength(2)
    expect(d.every((x: { dataset: string }) => x.dataset === 'inventat')).toBe(true)
    expect((await gql(`{ scena_rules(status:"pending"){ id } }`)).data.scena_rules).toHaveLength(0)
    expect((await gql(`{ scena_rules(status:"confirmed"){ id } }`)).data.scena_rules.length).toBeGreaterThan(15)
    const c = (await gql(`{ scena_conflicts { key rules { value document source_sentence } } }`)).data.scena_conflicts
    expect(c).toHaveLength(4)
  })

  it('id necunoscut întoarce user_errors, nu aruncă', async () => {
    for (const q of [
      `mutation { scena_confirmRule(id:"nope"){ rule{ id } user_errors{ code } } }`,
      `mutation { scena_rejectRule(id:"nope"){ rule{ id } user_errors{ code } } }`,
      `mutation { scena_changeRule(id:"nope", newValue:"1"){ rule{ id } user_errors{ code } } }`,
      `mutation { scena_previewRuleChange(id:"nope", newValue:"1"){ tickets_affected user_errors{ code } } }`,
    ]) {
      const r = await gql(q)
      expect(r.errors).toBeUndefined()
      const payload = Object.values(r.data)[0] as { user_errors: { code: string }[] }
      expect(payload.user_errors[0].code).toBe('RULE_NOT_FOUND')
    }
    const bad = await gql(`mutation { scena_uploadDocument(name:"x", text:"y", dataset:"altceva"){ user_errors{ code } } }`)
    expect(bad.errors).toBeUndefined()
    expect(bad.data.scena_uploadDocument.user_errors[0].code).toBe('INVALID_DATASET')
    const empty = await gql(`mutation { scena_uploadDocument(name:"", text:"", dataset:"real"){ user_errors{ code } } }`)
    expect(empty.data.scena_uploadDocument.user_errors[0].code).toBe('DOCUMENT_EMPTY')
  })

  it('încărcare, confirmare, previzualizare și schimbare', async () => {
    const up = await gql(
      `mutation($t:String!){ scena_uploadDocument(name:"Test", text:$t, dataset:"real"){ document{ id } accepted{ id status key } rejected{ reason } user_errors{ code } } }`,
      { t: 'Taxa de upgrade este de 99 RON pe bilet.' },
    )
    const accepted = up.data.scena_uploadDocument.accepted
    expect(accepted).toHaveLength(1)
    expect(accepted[0].status).toBe('pending')
    const id = accepted[0].id
    const ok = await gql(`mutation($i:String!){ scena_confirmRule(id:$i){ rule{ status confirmed_by } user_errors{ code } } }`, { i: id })
    expect(ok.data.scena_confirmRule.rule).toEqual({ status: 'confirmed', confirmed_by: 'jurist:demo' })
    const pv = await gql(`mutation($i:String!){ scena_previewRuleChange(id:$i, newValue:"120 RON"){ tickets_affected orders_affected user_errors{ code } } }`, { i: id })
    expect(pv.data.scena_previewRuleChange).toEqual({ tickets_affected: 0, orders_affected: 0, user_errors: [] })
    const ch = await gql(`mutation($i:String!){ scena_changeRule(id:$i, newValue:"120 RON"){ rule{ value } user_errors{ code } } }`, { i: id })
    expect(ch.data.scena_changeRule.rule.value).toBe('120 RON')
  })

  it('conflictele vin doar din setul inventat', async () => {
    const t = 'Taxa de check-in este de 10 RON pe bilet.'
    await gql(`mutation($t:String!){ scena_uploadDocument(name:"Real", text:$t, dataset:"real"){ user_errors{ code } } }`, { t })
    const c = (await gql(`{ scena_conflicts { key rules { document } } }`)).data.scena_conflicts
    expect(c).toHaveLength(4)
    expect(JSON.stringify(c)).not.toContain('Real')
  })
})
