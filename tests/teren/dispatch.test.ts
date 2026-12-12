import { describe, expect, it } from 'vitest'
import { deployedPosts } from '../../src/domain/control/deployments'
import { issuesAt } from '../../src/domain/control/issues'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlState } from '../../src/domain/control/state'
import { takeAction } from '../../src/domain/control/take'
import { answerRequest, arriveRequest, createRequests, dispatchRows, proposalFor, proposalsAll, requestState, sendProposal, settleRequests } from '../../src/domain/teren/dispatch'
import { heartbeat, presenceLive } from '../../src/domain/teren/presence'
import { terenState } from '../../src/domain/teren/state'
import { at, controlStore, setControl } from '../control/helpers'

const NOW = at(22, 14)
const KEY = 'sector_aglomerat:sector-1'

function hot() {
  const store = controlStore()
  setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength: 0.2 }] })
  return store
}
const sec = (n: number) => new Date(NOW.getTime() + n * 1000)

function sendOne(store: ReturnType<typeof hot>, live: boolean) {
  const issue = issuesAt(store, NOW).find((i) => i.key === KEY)!
  const person = issue.suggested_actions[0].people[0]
  if (live) heartbeat(store, person.post_id, NOW)
  const r = takeAction(store, KEY, 'trimite_echipa', issue.chain.decides!.id, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return { person, issue, requests: terenState(store).requests }
}

describe('prezența: o sesiune /eu deschisă', () => {
  it('scrie doar când bătaia păstrată are 90 s sau postul nu era activ, și rămâne activ între scrieri', () => {
    const store = controlStore()
    expect(heartbeat(store, 'p1', NOW)).toBe(true)
    // the page beats every 30 s: nothing is written, the post stays live
    expect(heartbeat(store, 'p1', sec(30))).toBe(false)
    expect(heartbeat(store, 'p1', sec(60))).toBe(false)
    expect(terenState(store).presence.p1.beat).toBe(NOW.toISOString())
    expect(presenceLive(store, 'p1', sec(60))).toBe(true)
    expect(heartbeat(store, 'p1', sec(90))).toBe(true)
    expect(terenState(store).presence.p1.beat).toBe(sec(90).toISOString())
    // a page that closes stops being live once the window is over
    expect(presenceLive(store, 'p1', sec(90 + 149))).toBe(true)
    expect(presenceLive(store, 'p1', sec(90 + 151))).toBe(false)
    expect(presenceLive(store, 'altul', NOW)).toBe(false)
    // back after a long silence: written at once, the change of state
    expect(heartbeat(store, 'p1', sec(90 + 400))).toBe(true)
  })

  it('40 de bătăi la 30 s scriu de trei ori mai rar și postul rămâne activ', () => {
    const store = controlStore()
    let writes = 0
    for (let i = 0; i < 40; i++) {
      if (heartbeat(store, 'p1', sec(i * 30))) writes++
      expect(presenceLive(store, 'p1', sec(i * 30))).toBe(true)
    }
    expect(writes).toBe(Math.ceil(40 / 3))
  })
})

describe('trimiterea ca cerere cu ciclu de viață', () => {
  it('fără sesiune deschisă: răspuns simulat după 2 până la 4 s, apoi pe drum, apoi ajuns', () => {
    const store = hot()
    const { requests } = sendOne(store, false)
    const r = requests[0]
    expect(r.mode).toBe('simulat')
    const wait = Date.parse(r.expires_at) - NOW.getTime()
    expect(wait).toBeGreaterThanOrEqual(2000)
    expect(wait).toBeLessThanOrEqual(4000)
    expect(requestState(store, r, NOW)).toBe('cerut')
    expect(requestState(store, r, new Date(Date.parse(r.expires_at) + 1000))).toBe('primit')
    expect(requestState(store, r, new Date(Date.parse(r.expires_at) + 6000))).toBe('pe_drum')
    expect(requestState(store, r, new Date(Date.parse(r.expires_at) + 600_000))).toBe('ajuns')
    expect(dispatchRows(store, ALL_SCOPE, NOW)[0].simulated).toBe(true)
  })

  it('cu sesiune deschisă: cerere reală, figura nu pleacă până la „Am primit”', () => {
    const store = hot()
    const { person, requests } = sendOne(store, true)
    const r = requests.find((x) => x.post_id === person.post_id)!
    expect(r.mode).toBe('real')
    expect(controlState(store).deployments.some((d) => d.post_ids.includes(person.post_id))).toBe(false)
    expect(deployedPosts(store, sec(20)).has(person.post_id)).toBe(false)
    const ok = answerRequest(store, person.post_id, r.id, { kind: 'primit' }, sec(20))
    expect(ok.ok).toBe(true)
    const after = terenState(store).requests.find((x) => x.id === r.id)!
    expect(requestState(store, after, sec(20))).toBe('primit')
    expect(deployedPosts(store, sec(30)).get(person.post_id)?.moving_from).toBeTruthy()
    expect(requestState(store, after, sec(30))).toBe('pe_drum')
    const arrived = arriveRequest(store, person.post_id, sec(31))
    expect(arrived.ok).toBe(true)
    expect(requestState(store, terenState(store).requests.find((x) => x.id === r.id)!, sec(32))).toBe('ajuns')
  })

  it('refuz cu motiv: starea „refuzat”, motivul nu ajunge în jurnal, se propune următorul om', () => {
    const store = hot()
    const { person, requests } = sendOne(store, true)
    const r = requests.find((x) => x.post_id === person.post_id)!
    const refused = answerRequest(store, person.post_id, r.id, { kind: 'refuzat', reason: 'pauza', text: 'sunt la masa SECRETA' }, sec(5))
    expect(refused.ok).toBe(true)
    const row = dispatchRows(store, ALL_SCOPE, sec(6)).find((x) => x.id === r.id)!
    expect(row.state).toBe('refuzat')
    expect(row.reason).toBe('Sunt în pauză')
    expect(row.proposal).not.toBeNull()
    expect(row.proposal!.post_id).not.toBe(person.post_id)
    expect(JSON.stringify(store.journal.all())).not.toMatch(/SECRETA|pauza/)
    // proposed, never sent by itself
    expect(terenState(store).requests.filter((x) => x.chain_id === r.chain_id)).toHaveLength(1)
    const sent = sendProposal(store, r.id, ALL_SCOPE, null, 'Organizator', sec(7))
    expect(sent.ok).toBe(true)
    expect(terenState(store).requests.filter((x) => x.chain_id === r.chain_id)).toHaveLength(2)
    expect(dispatchRows(store, ALL_SCOPE, sec(8)).find((x) => x.id === r.id)!.proposal).toBeNull()
  })

  it('60 s fără răspuns: „fără răspuns”, apoi propunerea; a doua ratare anunță șeful de departament', () => {
    const store = hot()
    const { person, requests } = sendOne(store, true)
    const r = requests.find((x) => x.post_id === person.post_id)!
    expect(requestState(store, r, sec(59))).toBe('cerut')
    expect(requestState(store, r, sec(61))).toBe('fara_raspuns')
    expect(answerRequest(store, person.post_id, r.id, { kind: 'primit' }, sec(61)).ok).toBe(false)
    expect(settleRequests(store, sec(62))).toBe(1)
    expect(settleRequests(store, sec(63))).toBe(0)
    const prop = proposalFor(store, terenState(store).requests.find((x) => x.id === r.id)!, sec(63))!
    heartbeat(store, prop.post_id, sec(60))
    const next = sendProposal(store, r.id, ALL_SCOPE, null, 'Organizator', sec(64))
    if (!next.ok) throw new Error(next.errors[0].message)
    const second = next.value
    expect(second.mode).toBe('real')
    const threads = store.threads.size
    expect(answerRequest(store, second.post_id, second.id, { kind: 'refuzat', reason: 'alt' }, sec(70)).ok).toBe(true)
    expect(terenState(store).requests.some((x) => x.escalated)).toBe(true)
    expect(store.threads.size).toBeGreaterThan(threads)
  })

  it('un post vede și răspunde doar la cererea lui', () => {
    const store = hot()
    const { person, requests } = sendOne(store, true)
    const r = requests.find((x) => x.post_id === person.post_id)!
    const other = [...store.posts.values()].map((p) => p.id).find((id) => id !== person.post_id)!
    expect(answerRequest(store, other, r.id, { kind: 'primit' }, sec(3)).ok).toBe(false)
    expect(arriveRequest(store, other, sec(3), r.id).ok).toBe(false)
  })

  it('o cerere deja răspunsă nu mai primește un al doilea răspuns', () => {
    const store = hot()
    const { person, requests } = sendOne(store, true)
    const r = requests.find((x) => x.post_id === person.post_id)!
    expect(answerRequest(store, person.post_id, r.id, { kind: 'primit' }, sec(3)).ok).toBe(true)
    expect(answerRequest(store, person.post_id, r.id, { kind: 'refuzat', reason: 'alt' }, sec(4)).ok).toBe(false)
  })

  it('createRequests direct: motiv necunoscut refuzat', () => {
    const store = controlStore()
    const id = [...store.posts.values()].map((p) => p.id)[0]
    heartbeat(store, id, NOW)
    const [r] = createRequests(store, { people: [{ post_id: id, from_work_point_id: store.posts.get(id)!.work_point_id }], to_work_point_id: 'sector-1', by_post_id: null, by_label: 'test' }, NOW)
    expect(answerRequest(store, id, r.id, { kind: 'refuzat', reason: 'inventat' }, sec(1)).ok).toBe(false)
  })
})

describe('două lanțuri ratate nu propun aceeași persoană', () => {
  it('fiecare propunere deschisă ia alt om liber, în ordinea cererilor', () => {
    const store = hot()
    const issue = issuesAt(store, NOW).find((i) => i.key === KEY)!
    const people = issue.suggested_actions[0].people
    expect(people.length).toBeGreaterThanOrEqual(2)
    for (const person of people.slice(0, 2)) heartbeat(store, person.post_id, NOW)
    const [a, b] = people.slice(0, 2).map((person) => createRequests(store, { people: [{ post_id: person.post_id, from_work_point_id: person.from_work_point_id }], to_work_point_id: issue.work_point_id, by_post_id: null, by_label: 'Organizator' }, NOW)[0])
    expect(a.chain_id).not.toBe(b.chain_id)
    settleRequests(store, sec(61))
    const all = proposalsAll(store, sec(62))
    const first = all.get(a.id)
    const second = all.get(b.id)
    expect(first && second).toBeTruthy()
    expect(first!.post_id).not.toBe(second!.post_id)
    const rows = dispatchRows(store, ALL_SCOPE, sec(62))
    const proposed = rows.map((r) => r.proposal?.post_id).filter((x): x is string => !!x)
    expect(new Set(proposed).size).toBe(proposed.length)
    expect(proposed.length).toBeGreaterThan(0)
  })
})

describe('un singur om liber, cel mai aproape de două cereri ratate', () => {
  it('prima propunere îl ia, a doua nu îl mai propune (nici cu propunerea trimisă între timp)', () => {
    const store = hot()
    const issue = issuesAt(store, NOW).find((i) => i.key === KEY)!
    const people = issue.suggested_actions[0].people
    expect(people.length).toBeGreaterThanOrEqual(2)
    const [pa, pb] = people
    heartbeat(store, pa.post_id, NOW)
    heartbeat(store, pb.post_id, NOW)
    // two chains to the same place: both asked people miss, so both wait for the next nearest free person of the same department
    const ask = (p: typeof pa) => createRequests(store, { people: [{ post_id: p.post_id, from_work_point_id: p.from_work_point_id }], to_work_point_id: issue.work_point_id, by_post_id: null, by_label: 'Organizator' }, NOW)[0]
    const a = ask(pa)
    const b = ask(pb)
    settleRequests(store, sec(61))
    const alone = (id: string) => proposalFor(store, terenState(store).requests.find((x) => x.id === id)!, sec(62))
    const first = alone(a.id)
    const second = alone(b.id)
    expect(first).not.toBeNull()
    // the same person was the nearest for both: the second one must have been given somebody else, or nobody
    expect(second === null || second.post_id !== first!.post_id).toBe(true)
    // taking the first proposal does not hand the same person to the second
    const sent = sendProposal(store, a.id, ALL_SCOPE, null, 'Organizator', sec(62))
    expect(sent.ok).toBe(true)
    const after = proposalFor(store, terenState(store).requests.find((x) => x.id === b.id)!, sec(63))
    expect(after === null || after.post_id !== first!.post_id).toBe(true)
  })
})
