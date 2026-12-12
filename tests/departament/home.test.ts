import { describe, expect, it } from 'vitest'
import { chainPosts } from '../../src/domain/control/scope'
import { issuesAt } from '../../src/domain/control/issues'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { departmentHome } from '../../src/domain/departament/home'
import { createHandoff } from '../../src/domain/mesaje/handoffs'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { peopleScope } from '../../src/domain/oameni/scope'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { OWNER } from '../../src/domain/acces/access'
import { countedStore } from '../control/helpers'
import { withEvent } from '../evenimente/helpers'
import { postOf } from '../mesaje/helpers'
import { NOW, world } from '../oameni/helpers'

const home = (store: Parameters<typeof departmentHome>[0], scope: Parameters<typeof departmentHome>[1], dep: string) => {
  const r = departmentHome(store, scope, dep, NOW)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}

describe('casa departamentului: ce intră în ea', () => {
  const w = world()
  const dep = w.head.department_id as string
  const headScope = scopeOf(w.store, w.head.id)!

  it('oamenii sunt doar ai departamentului, șeful primul, iar cifrele ies din ei', () => {
    const v = home(w.store, headScope, dep)
    const own = [...w.store.posts.values()].filter((p) => p.department_id === dep)
    expect(v.people.posts).toBe(own.length)
    expect(v.people.lines.map((l) => l.post_id).sort()).toEqual(own.map((p) => p.id).sort())
    expect(v.people.lines[0].post_id).toBe(w.head.id)
    expect(v.people.on_post).toBe(v.people.entered + v.people.invited + v.people.no_invite)
    expect(v.people.on_post + v.people.test_holders + v.people.empty).toBe(v.people.posts)
    expect(v.people.lines.filter((l) => l.state === 'gol').length).toBe(v.people.empty)
    expect(v.head).toMatchObject({ post_id: w.head.id, title: w.head.title })
    expect(v.direction).toBeTruthy()
  })

  it('un om adus de organizator apare cu starea lui: pe post, invitat, a intrat; titularul de demo e marcat titular de test', () => {
    const { store, mine } = world()
    const d = store.posts.get(mine.post_id as string)!.department_id as string
    const [a, b, c] = [...store.posts.values()].filter((p) => p.department_id === d && p.level === 'executie')
    const all = peopleScope(store, OWNER, NOW)!
    for (const [name, post] of [['Ana', a], ['Bob', b], ['Cris', c]] as const) {
      const r = addPerson(store, all, { name, email: `${name}@test.ro`, post: post.id }, NOW)
      if (!r.ok) throw new Error('om')
    }
    const people = [...store.oameni.get('state')!.people]
    inviteToPost(store, all, people[1].id, 24, NOW)
    const v = home(store, ALL_SCOPE, d)
    const by = (id: string) => v.people.lines.find((l) => l.post_id === id)!
    expect(by(a.id)).toMatchObject({ state: 'pe_post', holder: 'Ana' })
    expect(by(b.id)).toMatchObject({ state: 'invitat', holder: 'Bob' })
    expect(v.people.no_invite).toBeGreaterThanOrEqual(2)
    expect(v.people.invited).toBe(1)
    const demo = v.people.lines.find((l) => l.state === 'titular_test')
    expect(demo).toBeTruthy()
    expect(demo?.holder).not.toBe('')
  })

  it('cererile primite și trimise sunt doar ale departamentului', () => {
    const { store } = world()
    const crowd = postOf(store, '47')
    const security = postOf(store, '46')
    const r = createHandoff(store, scopeOf(store, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Oameni la poartă', due: '2026-11-27T18:00:00.000Z' }, NOW)
    if (!r.ok) throw new Error('cerere')
    const theirs = home(store, scopeOf(store, security.id)!, 'dep-46')
    expect(theirs.requests?.received.map((x) => x.id)).toContain(r.value.id)
    expect(theirs.requests?.sent.map((x) => x.id)).not.toContain(r.value.id)
    expect(theirs.requests?.to_decide).toBeGreaterThanOrEqual(1)
    expect(theirs.todo[0]).toMatchObject({ kind: 'decide' })
    const mine = home(store, scopeOf(store, crowd.id)!, 'dep-47')
    expect(mine.requests?.sent.map((x) => x.id)).toContain(r.value.id)
    // un post simplu al departamentului primitor îl vede, dar nu are nimic de hotărât
    const plain = home(store, scopeOf(store, postOf(store, '46', 'executie').id)!, 'dep-46')
    expect(plain.requests?.received.map((x) => x.id)).toContain(r.value.id)
    expect(plain.requests?.to_decide).toBe(0)
    expect(plain.todo.some((t) => t.kind === 'decide')).toBe(false)
  })

  it('problemele sunt doar cele în al căror lanț stă un post al departamentului', () => {
    const { store } = world()
    const issues = issuesAt(store, NOW)
    expect(issues.length).toBeGreaterThan(0)
    const issue = issues.find((i) => chainPosts(i).some((p) => p.department_id !== null))!
    const inChain = new Set(chainPosts(issue).map((p) => p.department_id).filter((d): d is string => d !== null))
    const inside = [...inChain][0]
    const outside = [...store.departments.values()].find((d) => d.enabled && !inChain.has(d.id) && [...store.posts.values()].some((p) => p.department_id === d.id))!
    expect(home(store, ALL_SCOPE, inside).problems?.map((p) => p.key)).toContain(issue.key)
    expect(home(store, ALL_SCOPE, outside.id).problems?.map((p) => p.key)).not.toContain(issue.key)
    const line = home(store, ALL_SCOPE, inside).problems?.find((p) => p.key === issue.key)
    expect(line).toMatchObject({ kind: issue.kind, work_point_id: issue.work_point_id, severity: issue.severity })
    expect(home(store, ALL_SCOPE, inside).todo.map((t) => t.kind)).toContain('problems')
  })

  it('bugetul îl vede șeful (și organizatorul), nu un post simplu; stocul apare doar unde departamentul are baruri sau standuri', () => {
    const { store } = world()
    const withBudget = [...store.budgets.values()][0].department_id
    const head = postOf(store, withBudget.replace('dep-', ''))
    const plain = [...store.posts.values()].find((p) => p.department_id === withBudget && p.level === 'executie')!
    expect(home(store, scopeOf(store, head.id)!, withBudget).budget).toMatchObject({ department_id: withBudget })
    expect(home(store, ALL_SCOPE, withBudget).budget).toMatchObject({ department_id: withBudget })
    expect(home(store, scopeOf(store, plain.id)!, withBudget).budget).toBeNull()
    const noBudget = [...store.departments.values()].find((d) => d.enabled && !store.budgets.has(d.id) && [...store.posts.values()].some((p) => p.department_id === d.id))!
    expect(home(store, ALL_SCOPE, noBudget.id).budget).toBeNull()
    const withStock = [...store.departments.values()].filter((d) => d.enabled).map((d) => home(store, ALL_SCOPE, d.id)).filter((v) => v.stock)
    expect(withStock.length).toBeGreaterThan(0)
    for (const v of withStock) expect(v.stock!.places.length).toBeGreaterThan(0)
    expect([...store.departments.values()].filter((d) => d.enabled).map((d) => home(store, ALL_SCOPE, d.id)).some((v) => !v.stock)).toBe(true)
  })

  it('cifrele vin din vederea unică: sursa e a celei din Event Control și ceasul e al camerei de control', () => {
    const v = home(w.store, headScope, dep)
    expect(v.mode).toBe('demo')
    expect(v.data).toMatchObject({ source: 'simulator', no_data: false })
    expect(v.clock).toMatch(/^\d\d:\d\d$/)
    expect(v.people.on_shift).not.toBeNull()
  })

  it('un departament de care sesiunea nu are voie, unul care nu există sau unul oprit nu se deschide', () => {
    const other = w.other[0].department_id as string
    expect(departmentHome(w.store, headScope, other, NOW)).toMatchObject({ ok: false, errors: [{ code: 'DEPARTMENT_NOT_FOUND' }] })
    expect(departmentHome(w.store, headScope, 'nu-exista', NOW)).toMatchObject({ ok: false })
    expect(departmentHome(w.store, null, dep, NOW)).toMatchObject({ ok: false })
  })
})

describe('casa nu scrie nimic', () => {
  it('a o citi de două ori lasă magazia exact cum era', () => {
    const { store, changes, reset } = countedStore()
    reset()
    for (const d of [...store.departments.values()].filter((x) => x.enabled).slice(0, 12)) {
      departmentHome(store, ALL_SCOPE, d.id, NOW)
      departmentHome(store, ALL_SCOPE, d.id, NOW)
    }
    expect(changes()).toBe(0)
  })
})

describe('un eveniment pregătit: oameni și pregătire, restul spune că nu există încă', () => {
  it('are oamenii și posturile lui; cererile, problemele, sarcinile, bugetul și stocul nu se împrumută din demo', () => {
    const { real, view } = withEvent()
    const dep = [...view.departments.values()].find((d) => [...view.posts.values()].some((p) => p.department_id === d.id))!
    const v = home(view, ALL_SCOPE, dep.id)
    expect(v.mode).toBe('event')
    expect(v.requests).toBeNull()
    expect(v.problems).toBeNull()
    expect(v.tasks).toBeNull()
    expect(v.budget).toBeNull()
    expect(v.stock).toBeNull()
    expect(v.data).toBeNull()
    expect(v.people.on_shift).toBeNull()
    expect(v.people.posts).toBeGreaterThan(0)
    // posturile unui eveniment nou sunt goale: fără titulari inventați
    expect(v.people.lines.every((l) => l.state === 'gol')).toBe(true)
    expect(v.people.empty).toBe(v.people.posts)
    expect(v.todo.map((t) => t.kind)).toContain('empty_posts')
    expect(eventStore(real, view.eventId as string)).not.toBeNull()
  })
})
