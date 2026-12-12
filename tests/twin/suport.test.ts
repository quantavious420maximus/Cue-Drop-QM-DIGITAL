import { beforeEach, describe, expect, it } from 'vitest'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { keywordClassifier } from '../../src/domain/suport/classifier'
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

const ASK = `mutation($b:String!,$q:String!){ scena_ask(barcode:$b, question:$q){ answer{ intent text escalated escalation_reason case_id facts{ label value source_document source_sentence ticket_field } } user_errors{ code message } } }`

beforeEach(() => {
  store = createSeededStore()
  seedDemoBuyers(store)
  yoga = createTwinYoga(store, () => new Date('2026-11-26T12:00:00Z'), undefined, { classifier: keywordClassifier })
})

describe('scena_ suport', () => {
  it('întreabă, vede cazul, îl închide și numără întrebările', async () => {
    const barcode = [...store.tickets.values()][0].barcode
    const a = (await gql(ASK, { b: barcode, q: 'Ce fac dacă rambursarea durează mai mult?' })).data.scena_ask
    expect(a.user_errors).toEqual([])
    expect(a.answer.intent).toBe('refund')
    expect(a.answer.escalation_reason).toBe('conflict')
    expect(a.answer.facts.map((f: { value: string }) => f.value).sort()).toEqual(['14 zile', '30 zile'])
    expect(a.answer.facts[0].source_document).toEqual(expect.any(String))
    expect(a.answer.facts[0].ticket_field).toBeNull()

    const open = (await gql(`{ scena_supportCases(status:"open"){ id barcode intent reason status facts{ value } } }`)).data.scena_supportCases
    expect(open).toHaveLength(1)
    expect(open[0].id).toBe(a.answer.case_id)

    const counts = (await gql(`{ scena_intentCounts{ intent count } }`)).data.scena_intentCounts
    expect(counts).toEqual([{ intent: 'refund', count: 1 }])
    expect((await gql(`{ scena_intentCounts(since:"2026-11-27T00:00:00Z"){ intent } }`)).data.scena_intentCounts).toEqual([])
    expect((await gql(`{ scena_intentCounts(since:"nu e dată"){ intent } }`)).errors).toBeUndefined()

    const closed = (await gql(`mutation($i:String!){ scena_closeCase(id:$i){ support_case{ status closed_at } user_errors{ code } } }`, { i: a.answer.case_id })).data.scena_closeCase
    expect(closed.support_case.status).toBe('closed')
    expect((await gql(`{ scena_supportCases(status:"open"){ id } }`)).data.scena_supportCases).toEqual([])
    expect((await gql(`{ scena_supportCases(status:"closed"){ id } }`)).data.scena_supportCases).toHaveLength(1)
  })

  it('o întrebare cu fapte din bilet are ticket_field, nu sursă de document', async () => {
    const barcode = [...store.tickets.values()][0].barcode
    const a = (await gql(ASK, { b: barcode, q: 'Cât costă check-in-ul?' })).data.scena_ask
    expect(a.answer.escalated).toBe(true) // the seed has two different check-in fees
    const b = (await gql(ASK, { b: barcode, q: 'Până când pot face check-in?' })).data.scena_ask
    expect(b.answer.facts[0].ticket_field).toBe('checkin_deadline')
    expect(b.answer.facts[0].source_document).toBeNull()
  })

  it('id-uri necunoscute dau user_errors, nu excepții', async () => {
    for (const q of [
      `mutation { scena_ask(barcode:"nu-exista", question:"Care este limita de vârstă?"){ answer{ text } user_errors{ code } } }`,
      `mutation { scena_ask(barcode:"", question:""){ answer{ text } user_errors{ code } } }`,
      `mutation { scena_closeCase(id:"nu-exista"){ support_case{ id } user_errors{ code } } }`,
    ]) {
      const r = await gql(q)
      expect(r.errors).toBeUndefined()
      const payload = Object.values(r.data)[0] as { user_errors: { code: string }[] }
      expect(payload.user_errors.length).toBeGreaterThan(0)
    }
    const barcode = [...store.tickets.values()][0].barcode
    const empty = (await gql(ASK, { b: barcode, q: '   ' })).data.scena_ask
    expect(empty.user_errors[0].code).toBe('QUESTION_EMPTY')
    expect((await gql(`{ scena_supportCases(status:"altceva"){ id } }`)).data.scena_supportCases).toEqual([])
  })
})
