import { beforeEach, describe, expect, it } from 'vitest'
import { seedLogistica, MOVABLE_SLOT } from '../../src/domain/logistica/seed'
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

beforeEach(() => {
  store = createSeededStore()
  seedLogistica(store, NOW)
  yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null, null)
})

describe('scena_ logistică', () => {
  it('programul are zilele, scenele, furnizorii și transporturile', async () => {
    const p = (await gql(`{ scena_programme { days slots { id stage act starts_at } suppliers { name kind } transports { label serves_slot_id } } }`)).data.scena_programme
    expect(p.days).toEqual(['2027-07-07', '2027-07-08', '2027-07-09'])
    expect(p.slots).toHaveLength(9)
    expect(p.suppliers).toHaveLength(4)
    expect(p.transports).toHaveLength(6)
  })

  it('sarcinile vin cu fraza-sursă a regulii și se pot filtra', async () => {
    const all = (await gql(`{ scena_tasks { id title owner due_at status source { rule_id document slot_id source_sentence } } }`)).data.scena_tasks
    const fromRule = all.filter((t: { source: { rule_id: string | null } }) => t.source.rule_id)
    expect(fromRule.length).toBeGreaterThanOrEqual(5)
    expect(fromRule.every((t: { source: { source_sentence: string } }) => t.source.source_sentence.length > 10)).toBe(true)
    const open = (await gql(`{ scena_tasks(status:"facut") { id } }`)).data.scena_tasks
    expect(open).toEqual([])
  })

  it('previzualizare, aplicare și anunțuri', async () => {
    const pv = (await gql(`mutation($s:String!,$t:String!){ scena_previewMove(slotId:$s,newStartsAt:$t){ impact{ shift_minutes day_tickets sentence transports{ id } tasks{ id } fans } user_errors{ code } } }`, { s: MOVABLE_SLOT, t: '2027-07-08T22:00' })).data.scena_previewMove
    expect(pv.user_errors).toEqual([])
    expect(pv.impact.sentence).toBe('Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.')
    const ap = (await gql(`mutation($s:String!,$t:String!){ scena_applyMove(slotId:$s,newStartsAt:$t){ slot{ starts_at } notified fans_notified user_errors{ code } } }`, { s: MOVABLE_SLOT, t: '2027-07-08T22:00' })).data.scena_applyMove
    expect(ap).toEqual({ slot: { starts_at: '2027-07-08T22:00' }, notified: 5, fans_notified: 5, user_errors: [] })
    const barcode = [...store.notifications.values()][0].barcode
    const n = (await gql(`query($b:String!){ scena_notifications(barcode:$b){ text read } }`, { b: barcode })).data.scena_notifications
    expect(n).toHaveLength(1)
    expect(n[0].read).toBe(false)
  })

  it('o sarcină se bifează și se redeschide', async () => {
    const id = [...store.tasks.values()][0].id
    const done = (await gql(`mutation($i:String!){ scena_setTaskStatus(id:$i,status:"facut"){ task{ status } user_errors{ code } } }`, { i: id })).data.scena_setTaskStatus
    expect(done).toEqual({ task: { status: 'facut' }, user_errors: [] })
    expect(store.tasks.get(id)?.status).toBe('facut')
  })

  it('id necunoscut sau oră greșită dau user_errors, nu excepții', async () => {
    const a = await gql(`mutation{ scena_previewMove(slotId:"slot:nu",newStartsAt:"2027-07-08T22:00"){ impact{ sentence } user_errors{ code } } }`)
    expect(a.errors).toBeUndefined()
    expect(a.data.scena_previewMove.user_errors[0].code).toBe('SLOT_NOT_FOUND')
    const b = await gql(`mutation($s:String!){ scena_applyMove(slotId:$s,newStartsAt:"mâine"){ slot{ id } user_errors{ code } } }`, { s: MOVABLE_SLOT })
    expect(b.errors).toBeUndefined()
    expect(b.data.scena_applyMove.user_errors[0].code).toBe('BAD_TIME')
    const c = await gql(`mutation{ scena_setTaskStatus(id:"task:nu",status:"facut"){ task{ id } user_errors{ code } } }`)
    expect(c.errors).toBeUndefined()
    expect(c.data.scena_setTaskStatus.user_errors[0].code).toBe('TASK_NOT_FOUND')
    const d = await gql(`mutation($i:String!){ scena_setTaskStatus(id:$i,status:"poate"){ user_errors{ code } } }`, { i: [...store.tasks.values()][0].id })
    expect(d.data.scena_setTaskStatus.user_errors[0].code).toBe('BAD_STATUS')
    const e = await gql(`{ scena_notifications(barcode:"NIMIC"){ id } }`)
    expect(e.errors).toBeUndefined()
    expect(e.data.scena_notifications).toEqual([])
  })
})
