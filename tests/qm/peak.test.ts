import { expect, it } from 'vitest'
import { startPeakDemo } from '../../src/twin/context'
import { controlState, controlClock } from '../../src/domain/control/state'
import { writeIngest } from '../../src/domain/ingest/config'
import { stockAt } from '../../src/domain/financiar/stock'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, NIGHT, scopeFor, SECRET } from './helpers'

function demo() {
  const store = controlStore()
  startPeakDemo(store,NIGHT)
  const ask = (text:string, scope=ALL_SCOPE) => runTurn({store,scope,text,now:NIGHT,who:'owner',actor_label:'Proprietar',secret:SECRET,distance:alleyDistance(store)})
  return {store,ask}
}

it('opens at peak with actionable issues, keeps the session and leaves live data alone',async()=>{
  const {store,ask}=demo()
  expect(controlClock(store,NIGHT).toISOString()).toContain('T21:45')
  expect((await ask('ce probleme avem')).text).toContain('Intrarea de nord-vest')
  const state=controlState(store)
  startPeakDemo(store,new Date(NIGHT.getTime()+60000))
  expect(controlState(store)).toBe(state)
  const live=controlStore()
  writeIngest(live,{source:'live'})
  startPeakDemo(live,NIGHT)
  expect(controlState(live).evening).toBeUndefined()
})

it('counts water across both SKUs and reports separate units, scoped to permissions',async()=>{
  const {store,ask}=demo()
  const rows=stockAt(store,NIGHT).flatMap(p=>p.rows)
  const water=rows.filter(r=>r.sku.startsWith('apa-')).reduce((n,r)=>n+r.qty,0)
  expect((await ask('câtă apă avem în total?')).text).toContain(water.toLocaleString('ro-RO'))
  const total=(await ask('care este stocul total?')).text
  for(const unit of ['buc','L','kg']) expect(total).toContain(rows.filter(r=>r.unit===unit).reduce((n,r)=>n+r.qty,0).toLocaleString('ro-RO')+' '+unit)
  expect((await ask('care este stocul total?',scopeFor(store,'F60'))).text).not.toEqual(total)
  expect((await ask('ce bar are cel mai mic stoc')).text).toContain('Bar 6')
})

it('answers festival questions from the same clock, including names with punctuation',async()=>{
  const {ask,store}=demo()
  expect((await ask('unde e cea mai mare coadă?')).text).toContain('Intrarea de nord-vest')
  expect((await ask('ce artiști avem?')).text).toMatch(/Stage/)
  expect((await ask('câți bani am făcut?')).text).toContain('21:45')
  expect((await ask('care este bugetul total?')).text).toContain('Total alocat')
  const holder=[...store.posts.values()].find(p=>p.holder)?.holder
  expect((await ask('ce salariu are '+holder+'?')).text).toContain(holder)
  expect((await ask('ce contract are '+holder+'?')).text).toContain('CIM-')
  expect((await ask('unde este '+holder+'?')).text).toContain(holder)
})

it('does not execute a negated dispatch and executes an explicit mobilisation',async()=>{
  const {ask}=demo()
  expect((await ask('QM, nu trimite 2 oameni la poarta 1')).text).toMatch(/Nu am executat/)
  expect((await ask('mobilizează 2 oameni la poarta 1')).text).toContain('Am cerut 2 oameni')
})
