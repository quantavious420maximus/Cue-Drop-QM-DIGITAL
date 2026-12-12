import { describe, expect, it } from 'vitest'
import { postSub } from '../../src/domain/acces/token'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, NIGHT, scopeFor, SECRET } from './helpers'

const store = controlStore()
const owner = (extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), ...extra })
const asPost = (postId: string): Omit<TurnInput, 'text'> => {
  const p = store.posts.get(postId)!
  return { store, scope: scopeFor(store, postId), now: NIGHT, who: `post:${postSub(postId)}`, actor_label: `${p.title}, ${p.holder}`, secret: SECRET, distance: alleyDistance(store) }
}
const ask = async (text: string, extra: Partial<TurnInput> = {}) => (await runTurn({ ...owner(extra), text })).text

describe('QM știe ce ține aplicația: răspunsuri cu nume, cifre și „demo”', () => {
  it('salariile: din ciorna de salarizare, spuse ca demo', async () => {
    const t = await ask('Cu cât sunt plătiți?')
    expect(t).toMatch(/pe oră/)
    expect(t).toMatch(/demo/i)
  })
  it('un rol fără acces la bani nu primește salariile, dar i se spune ce poate vedea', async () => {
    const r = await runTurn({ ...asPost('F60'), text: 'cu cât sunt plătiți oamenii' })
    expect(r.text).toMatch(/doar organizatorul și proprietarul/)
    expect(r.text).not.toMatch(/lei/)
  })
  it('numele oamenilor de la un loc', async () => {
    const t = await ask('cum se numesc oamenii de la poarta 2')
    expect(t).toMatch(/persoane|persoană/)
    expect(t).toMatch(/Nume de demo/)
  })
  it('stocul: spune ce livrare există sau că nu e nicio livrare, cu loc', async () => {
    const t = await ask('au fost reaprovizionate stocurile la bar 6?')
    expect(t).toMatch(/livrare|cerere/)
  })
  it('firmele și contractele semnate', async () => {
    expect(await ask('ce firme avem')).toMatch(/firme/)
    const t = await ask('ce contracte avem semnate')
    expect(t).toMatch(/contracte/)
    expect(t).toMatch(/semnate/)
  })
  it('întrebarea care continuă: „și cine e șeful lor?”', async () => {
    const history = [{ role: 'user' as const, text: 'cine lucrează la securitate' }, { role: 'assistant' as const, text: 'Sunt persoane.' }]
    const t = await ask('și cine e șeful lor?', { history })
    expect(t).toMatch(/Șefii/)
  })
  it('„care dintre ele expiră luna asta?” merge pe contractele întrebate înainte', async () => {
    const history = [{ role: 'user' as const, text: 'ce contracte avem' }, { role: 'assistant' as const, text: 'Contracte.' }]
    const t = await ask('care dintre ele expiră luna asta?', { history })
    expect(t).toMatch(/contract/i)
  })
  it('când nu are datele, spune exact ce nu are', async () => {
    const t = await ask('cine este Zorilă Inexistent din echipă')
    expect(t).toMatch(/Nu găsesc/)
  })
  it('în engleză', async () => {
    const t = await ask('how much are the guards paid?', { lang: 'en' })
    expect(t).toMatch(/an hour|Demo|demo/)
    expect(await ask('which firms do we have', { lang: 'en' })).toMatch(/firms/)
  })
  it('cine se ocupă de lumini la scena Beach, Please', async () => {
    const t = await ask('cine se ocupă de lumini la scena Beach, Please')
    expect(t).toMatch(/Lumini/)
    expect(t).toMatch(/șef/)
  })
})

describe('data semnării unui contract', () => {
  it('nu e un câmp al contractului din depozit, ci o dată de demo calculată din contract: QM o spune cu numărul și semnatarii, nu mai spune că nu o ține', async () => {
    const contracts = [...store.contracts.values()]
    expect(contracts.length).toBeGreaterThan(0)
    const keys = new Set(contracts.flatMap((c) => Object.keys(c)))
    expect([...keys].filter((k) => /sign|semn/i.test(k))).toEqual([])
    const t = await ask('ce contracte avem semnate')
    expect(t).not.toMatch(/nu se ține separat/)
    expect(t).toMatch(/CTR-2026-001/)
    expect(t).toMatch(/semnat 2 aprilie 2026/)
  })
})
