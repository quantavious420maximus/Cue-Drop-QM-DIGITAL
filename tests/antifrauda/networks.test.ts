import { describe, expect, it } from 'vitest'
import { recordAttempt } from '../../src/domain/antifrauda/attempts'
import { accountNetworks, explain, maskEmail, maskOpaque } from '../../src/domain/antifrauda/networks'
import { networkFacts, numbersIn, pickNetworkSummarizer, summarizeNetwork, type NetworkSummarizer } from '../../src/domain/antifrauda/network-writer'
import { attempt, buy, NOW, setup } from './helpers'

function ring(store: ReturnType<typeof setup>, emails: string[], over: (i: number) => object = () => ({})) {
  emails.forEach((email, i) => recordAttempt(store, attempt({ email, ...over(i) }), NOW))
}

describe('rețelele de conturi', () => {
  it('trei cumpărători pe același dispozitiv fac o rețea', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'dev-comun-123456' }))
    const nets = accountNetworks(store)
    expect(nets).toHaveLength(1)
    expect(nets[0].members).toHaveLength(3)
    expect(nets[0].links).toEqual([{ type: 'device', value_hint: 'dev…56' }])
    expect(nets[0].attempts).toBe(3)
  })

  it('doi cumpărători legați nu sunt rețea; trei sunt', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test'], () => ({ device_id: 'd' }))
    expect(accountNetworks(store)).toEqual([])
    ring(store, ['c@example.test'], () => ({ device_id: 'd' }))
    expect(accountNetworks(store)).toHaveLength(1)
  })

  it('legăturile se înlănțuie: A-B pe dispozitiv, B-C pe card, C-D pe familia de e-mail', () => {
    const store = setup()
    recordAttempt(store, attempt({ email: 'a@example.test', device_id: 'x1' }), NOW)
    recordAttempt(store, attempt({ email: 'b@example.test', device_id: 'x1', card_fingerprint: 'fp-aaaa1111' }), NOW)
    recordAttempt(store, attempt({ email: 'tom1@example.test', card_fingerprint: 'fp-aaaa1111' }), NOW)
    recordAttempt(store, attempt({ email: 'tom.2@example.test' }), NOW)
    const [net] = accountNetworks(store)
    expect(net.members).toHaveLength(4)
    expect(net.links.map((l) => l.type).sort()).toEqual(['card', 'device', 'email'])
  })

  it('grupuri separate rămân separate; cele mari primele', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'g1' }))
    ring(store, ['p@example.test', 'q@example.test', 'r@example.test', 's@example.test'], () => ({ device_id: 'g2' }))
    ring(store, ['x@example.test', 'y@example.test'], () => ({ device_id: 'g3' }))
    expect(accountNetworks(store).map((n) => n.members.length)).toEqual([4, 3])
  })

  it('familia de e-mail leagă și fără dispozitiv comun, iar numărătoarea comenzilor și biletelor vine din magazin', () => {
    const store = setup()
    buy(store, 'dan.m1@example.test', 2)
    ring(store, ['dan.m2@example.test', 'danm3@example.test'])
    const [net] = accountNetworks(store)
    expect(net.members).toHaveLength(3)
    expect(net.links).toEqual([{ type: 'email', value_hint: 'd***@example.test' }])
    expect(net.orders).toBe(1)
    expect(net.tickets).toBe(2)
  })

  it('valorile sunt mascate: nicio legătură nu arată valoarea întreagă', () => {
    const store = setup()
    ring(store, ['sofia.mare1@example.test', 'sofia.mare2@example.test', 'sofia.mare3@example.test'], () => ({ device_id: 'dispozitiv-secret-77', card_fingerprint: 'fp-0123456789abcdef' }))
    const [net] = accountNetworks(store)
    const text = JSON.stringify(net)
    for (const secret of ['dispozitiv-secret-77', 'fp-0123456789abcdef', 'sofia.mare1@example.test', 'sofiamare@example.test']) expect(text).not.toContain(secret)
    expect(net.links.map((l) => l.type)).toEqual(['card', 'device', 'email'])
    expect(net.members.every((m) => m.label.includes('***'))).toBe(true)
    expect(maskEmail('Ana.Pop@Example.test')).toBe('a***@example.test')
    expect(maskOpaque('fp-0123456789abcdef')).toBe('fp-…ef')
    expect(maskOpaque('abc')).toBe('a…')
  })

  it('membrii poartă fan_id când fanul există', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'd' }))
    const [net] = accountNetworks(store)
    expect(net.members.every((m) => 'fan_id' in m && m.fan_id.startsWith('fan:'))).toBe(true)
  })

  it('explicația e deterministă, în română, doar cu numere', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'dev-comun-123456', card_fingerprint: 'fp-99999999' }))
    const [net] = accountNetworks(store)
    expect(net.explanation).toBe('Rețea de 3 cumpărători legați prin un dispozitiv comun și un card comun. 3 încercări de cumpărare, 0 comenzi plasate și 0 bilete.')
    expect(accountNetworks(store)[0].explanation).toBe(net.explanation)
    expect(net.id).toBe(accountNetworks(store)[0].id)
    expect(explain(5, [{ type: 'device', value_hint: 'a' }, { type: 'device', value_hint: 'b' }, { type: 'email', value_hint: 'c' }], 1, 20, 1)).toBe(
      'Rețea de 5 cumpărători legați prin 2 dispozitive comune și o familie de adrese de e-mail asemănătoare. 1 încercare de cumpărare, 20 de comenzi plasate și 1 bilet.',
    )
  })

  it('nu folosește liniuțe lungi', () => {
    const store = setup()
    ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'd' }))
    expect(accountNetworks(store)[0].explanation).not.toMatch(/[—–]/)
  })
})

describe('rezumatul Claude, doar cu numere din fapte', () => {
  const store = setup()
  ring(store, ['a@example.test', 'b@example.test', 'c@example.test'], () => ({ device_id: 'dev-comun-123456' }))
  const [net] = accountNetworks(store)
  const writer = (text: string | Error): NetworkSummarizer => ({
    summarize: async () => {
      if (text instanceof Error) throw text
      return text
    },
  })

  it('fără scriitor, rămâne propoziția calculată', async () => {
    expect(await summarizeNetwork(net)).toBe(net.explanation)
  })

  it('un rezumat cu numere din fapte e primit', async () => {
    const ok = 'Trei cumpărători folosesc același dispozitiv, în 3 încercări. Un om hotărăște ce urmează.'
    expect(await summarizeNetwork(net, writer(ok))).toBe(ok)
  })

  it('un număr inventat îl respinge', async () => {
    expect(await summarizeNetwork(net, writer('Sunt 12 conturi legate între ele.'))).toBe(net.explanation)
  })

  it('un text gol sau o eroare cad pe propoziția calculată', async () => {
    expect(await summarizeNetwork(net, writer(''))).toBe(net.explanation)
    expect(await summarizeNetwork(net, writer(new Error('rețea căzută')))).toBe(net.explanation)
  })

  it('faptele conțin doar numere din rețea; fără cheie nu se alege niciun scriitor', () => {
    expect(networkFacts(net).flatMap(numbersIn).every((n) => ['3', '0', '56'].includes(n))).toBe(true)
    expect(pickNetworkSummarizer({})).toBeUndefined()
    expect(pickNetworkSummarizer({ ANTHROPIC_API_KEY: '  ' })).toBeUndefined()
  })
})
