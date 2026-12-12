import { describe, expect, it } from 'vitest'
import { issuesAt } from '../../src/domain/control/issues'
import { deployedPosts, travelMs } from '../../src/domain/control/deployments'
import { controlState } from '../../src/domain/control/state'
import { mayDecide, settleControl, takeAction } from '../../src/domain/control/take'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { liveSince } from '../../src/domain/live/since'
import { decisionsOf } from '../../src/domain/structura/decisions'
import { peopleOnGround } from '../../src/domain/structura/duty'
import { listTasks } from '../../src/domain/logistica/program'
import { advanceScenarios } from '../../src/domain/scenarii/engine'
import { at, controlStore, countedStore, setControl } from './helpers'

const KEY = 'sector_aglomerat:sector-1'
const NOW = at(22, 14)
const START = at(22, 0).toISOString()

function hotStore(counted = false) {
  const c = countedStore()
  const store = counted ? c.store : controlStore()
  setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: START, strength: 0.2 }] })
  return { store, c }
}
const issueOf = (store: ReturnType<typeof controlStore>, now = NOW) => issuesAt(store, now).find((i) => i.key === KEY)!

describe('takeAction', () => {
  it('scrie o decizie, modificatorul, sarcinile și jurnalul, o singură dată', () => {
    const { store } = hotStore()
    const issue = issueOf(store)
    expect(issue.severity).toBeGreaterThanOrEqual(2)
    const decider = issue.chain.decides!.id
    const before = decisionsOf(store).length
    const taskCount = listTasks(store).length
    const r = takeAction(store, KEY, 'trimite_echipa', decider, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(decisionsOf(store).length).toBe(before + 1)
    expect(r.value.decision.decided_by_post_id).toBe(decider)
    expect(r.value.decision.proposed_by_post_id).toBe(issue.chain.noticed_by!.id)
    expect(r.value.decision.chosen).toBe(issue.suggested_actions[0].label)
    expect(r.value.decision.where_work_point_id).toBe('sector-1')

    const sent = issue.suggested_actions[0].people
    const state = controlState(store)
    expect(state.deployments.flatMap((d) => d.post_ids).sort()).toEqual(sent.map((p) => p.post_id).sort())
    expect(state.deployments.every((d) => d.to_work_point_id === 'sector-1')).toBe(true)
    expect(state.handled).toHaveLength(1)
    expect(state.handled[0]).toMatchObject({ key: KEY, resolved_at: null, decision_id: r.value.decision.id })

    const tasks = listTasks(store)
    expect(tasks.length).toBe(taskCount + sent.length)
    const mine = tasks.filter((t) => r.value.task_ids.includes(t.id))
    expect(mine).toHaveLength(sent.length)
    expect(mine.every((t) => t.work_point_id === 'sector-1' && t.status === 'de_facut')).toBe(true)

    const types = store.journal.all().map((e) => e.type)
    expect(types).toContain('control.issue_opened')
    const taken = store.journal.all().find((e) => e.type === 'control.action_taken')!
    expect(taken.data.work_point_ids).toEqual(expect.arrayContaining(['sector-1', ...sent.map((p) => p.from_work_point_id)]))
    // a second action on the same issue does not open it again
    takeAction(store, KEY, 'anunt', decider, at(22, 15))
    expect(store.journal.all().filter((e) => e.type === 'control.issue_opened')).toHaveLength(1)
    expect(controlState(store).handled).toHaveLength(1)
  })

  it('un post care nu e deasupra celui care a observat e refuzat (NOT_ENTITLED) și nu se scrie nimic', () => {
    const { store, c } = hotStore(true)
    const issue = issueOf(store)
    const outsider = [...store.posts.values()].find((p) => p.title === 'Bar Operations Director')!
    expect(mayDecide(store, issue, outsider.id)).toBe(false)
    c.reset()
    const r = takeAction(store, KEY, 'anunt', outsider.id, NOW)
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(c.changes()).toBe(0)
    expect(decisionsOf(store)).toHaveLength(0)
    expect(takeAction(store, KEY, 'anunt', issue.chain.noticed_by!.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SELF_APPROVAL' }] })
    expect(takeAction(store, KEY, 'anunt', 'nu-exista', NOW)).toMatchObject({ ok: false })
  })

  it('refuză o acțiune necunoscută, o problemă care nu există și o acțiune care nu se potrivește', () => {
    const { store } = hotStore()
    const by = issueOf(store).chain.decides!.id
    expect(takeAction(store, KEY, 'zboara', by, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ACTION_UNKNOWN' }] })
    expect(takeAction(store, 'sector_aglomerat:sector-9', 'anunt', by, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ISSUE_NOT_FOUND' }] })
    expect(takeAction(store, KEY, 'reaprovizionare', by, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ACTION_NOT_AVAILABLE' }] })
  })

  it('problema se rezolvă după efect, iar jurnalul și sarcinile o arată la următoarea scriere', () => {
    const { store } = hotStore()
    const by = issueOf(store).chain.decides!.id
    const r = takeAction(store, KEY, 'trimite_echipa', by, NOW)
    expect(r.ok).toBe(true)
    // nu e rezolvată în clipa acțiunii: efectul vine în următoarele minute
    expect(issuesAt(store, NOW).some((i) => i.key === KEY)).toBe(true)
    expect(settleControl(store, NOW)).toBe(0)
    const later = at(22, 24)
    expect(telemetryAt(store, later).sectors.find((s) => s.id === 'sector-1')!.fill).toBeLessThan(0.85)
    expect(issuesAt(store, later).some((i) => i.key === KEY)).toBe(false)
    expect(settleControl(store, later)).toBe(1)
    expect(settleControl(store, later)).toBe(0)
    expect(store.journal.all().filter((e) => e.type === 'control.issue_resolved')).toHaveLength(1)
    expect(controlState(store).handled[0].resolved_at).toBe(later.toISOString())
    expect(r.ok && r.value.task_ids.every((id) => store.tasks.get(id)?.status === 'facut')).toBe(true)
  })

  it('o reaprovizionare ridică stocul și rezolvă problema de stoc', () => {
    const store = controlStore()
    const t = [at(22, 40), at(23, 0), at(23, 40)].find((n) => issuesAt(store, n).some((i) => i.kind === 'stoc_scazut'))
    expect(t).toBeDefined()
    const issue = issuesAt(store, t!).find((i) => i.kind === 'stoc_scazut')!
    const r = takeAction(store, issue.key, 'reaprovizionare', issue.chain.decides!.id, t!)
    if (!r.ok) throw new Error(r.errors[0].message)
    const later = new Date(t!.getTime() + 8 * 60_000)
    expect(issuesAt(store, later).some((i) => i.key === issue.key)).toBe(false)
  })

  it('un culoar deschis rezolvă coada de la poartă', () => {
    const store = controlStore()
    const when = at(18, 40)
    const issue = issuesAt(store, when).find((i) => i.kind === 'coada_poarta')!
    expect(issue).toBeDefined()
    const r = takeAction(store, issue.key, 'deschide_culoar', issue.chain.decides!.id, when)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(controlState(store).levers[0]).toMatchObject({ kind: 'deschide_culoar', work_point_id: issue.work_point_id })
  })
})

describe('oamenii trimiși', () => {
  it('apar la destinație cu moving_from cât merg, stau acolo, apoi se întorc', () => {
    const { store } = hotStore()
    const by = issueOf(store).chain.decides!.id
    const r = takeAction(store, KEY, 'trimite_echipa', by, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const sent = r.value.issue.suggested_actions[0].people
    const first = sent[0]
    const way = travelMs(store, first.from_work_point_id, 'sector-1')
    expect(way).toBeGreaterThan(5_000)
    const find = (now: Date) => peopleOnGround(store, now).find((p) => p.post.id === first.post_id)
    // nobody here has `/eu` open, so each answers by the clock (a simulated answer) and walks from that moment
    const left = Date.parse(controlState(store).deployments.find((d) => d.post_ids.includes(first.post_id))!.started_at)
    expect(left - NOW.getTime()).toBeGreaterThanOrEqual(2000)
    expect(left - NOW.getTime()).toBeLessThanOrEqual(4000)

    const walking = find(new Date(left + way / 2))
    expect(walking).toMatchObject({ work_point_id: 'sector-1', moving_from: first.from_work_point_id })
    expect(walking?.arrives_at).toBe(new Date(left + way).toISOString())
    const there = find(new Date(left + way + 1000))
    expect(there?.work_point_id).toBe('sector-1')
    expect(there?.moving_from).toBeUndefined()
    const until = Date.parse(controlState(store).deployments[0].until)
    const back = find(new Date(until + 1000))
    expect(back).toMatchObject({ work_point_id: first.from_work_point_id, moving_from: 'sector-1' })
    const home = find(new Date(until + way + 1000))
    expect(home?.work_point_id).toBe(first.from_work_point_id)
    expect(home?.moving_from).toBeUndefined()
    expect(deployedPosts(store, new Date(until + 300_000)).size).toBe(0)
  })

  it('ceasul demo mută turele, nu drumul: real_now citește drumul', () => {
    const { store } = hotStore()
    const by = issueOf(store).chain.decides!.id
    const r = takeAction(store, KEY, 'trimite_echipa', by, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const id = r.value.issue.suggested_actions[0].people[0].post_id
    const later = new Date(NOW.getTime() + 60_000)
    expect(peopleOnGround(store, later, { real_now: later }).find((p) => p.post.id === id)?.work_point_id).toBe('sector-1')
  })
})

describe('niciun apel de poll nu scrie', () => {
  it('telemetria, problemele, oamenii și interogarea live lasă stocarea curată', async () => {
    const { store, c } = hotStore(true)
    const by = issueOf(store).chain.decides!.id
    takeAction(store, KEY, 'trimite_echipa', by, NOW)
    c.reset()
    const t = at(22, 18)
    telemetryAt(store, t)
    issuesAt(store, t)
    peopleOnGround(store, t)
    liveSince(store, 0, 'organizator')
    await advanceScenarios(store, t)
    expect(c.changes()).toBe(0)
  })
})

describe('evenimentele live ale acțiunii', () => {
  it('poartă punctele de lucru atinse și apar pentru organizator', () => {
    const { store } = hotStore()
    const issue = issueOf(store)
    const r = takeAction(store, KEY, 'trimite_echipa', issue.chain.decides!.id, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const live = liveSince(store, 0, 'organizator')
    const taken = live.events.find((e) => e.type === 'control.action_taken')!
    expect(taken.title).toMatch(/^Acțiune: /)
    expect(taken.work_point_id).toBe('sector-1')
    expect(taken.work_point_ids).toEqual(expect.arrayContaining(['sector-1', ...issue.suggested_actions[0].people.map((p) => p.from_work_point_id)]))
    expect(live.events.some((e) => e.type === 'control.issue_opened')).toBe(true)
    expect(liveSince(store, 0, 'client').events.some((e) => e.type.startsWith('control.'))).toBe(false)
  })
})
