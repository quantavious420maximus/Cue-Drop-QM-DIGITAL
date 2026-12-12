import { describe, expect, it } from 'vitest'
import { orgNode } from '../../src/domain/control/explorer'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { setDepartmentEnabled } from '../../src/domain/structura/edit'
import { teamTree } from '../../src/domain/structura/team-tree'
import { countForm, findInTree, initials, pathTo, TEAM_PAGE, viewOf, type TeamTree } from '../../src/domain/structura/team-tree-view'
import { genericStore as fullStore } from '../integration/helpers'

const NOON = new Date('2026-11-26T12:30:00Z')
const NIGHT = new Date('2026-11-26T02:30:00Z')

const peopleOf = (t: TeamTree): string[] => [
  ...new Set([
    ...(t.head ? [t.head.id] : []),
    ...t.directions.flatMap((d) => [...(d.head ? [d.head.id] : []), ...d.departments.flatMap((x) => [...(x.head ? [x.head.id] : []), ...x.subs.flatMap((s) => s.people.map((p) => p.id))])]),
  ]),
]

describe('arborele echipei: numerele', () => {
  const s = fullStore()
  const t = teamTree(s, ALL_SCOPE, NOON)

  it('toată organizația: 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de oameni', () => {
    expect(t.whole).toBe(true)
    expect(t.directions).toHaveLength(12)
    expect(t.directions.map((d) => d.nr)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(t.departments).toBe(84)
    expect(t.subs).toBe(168)
    expect(t.people).toBe(959)
    expect(t.people).toBe(s.posts.size)
    // every post is in the tree exactly once
    expect(peopleOf(t).sort()).toEqual([...s.posts.values()].map((p) => p.id).sort())
  })

  it('numărul unui nod e suma celor de sub el, iar directorul general e numărat o singură dată', () => {
    for (const d of t.directions) {
      const below = d.departments.reduce((n, x) => n + x.people, 0)
      expect(d.people).toBe(below + (d.nr === 1 ? 0 : 1))
      for (const x of d.departments) expect(x.people).toBe((x.head ? 1 : 0) + x.subs.reduce((n, sub) => n + sub.people.length, 0))
    }
    expect(t.head).toMatchObject({ id: 'DG', title: 'Director general' })
    expect(t.directions[0].head?.id).toBe('DG')
    expect(t.directions[0].departments[0].head?.id).toBe('DG')
    expect(t.directions[4].head).toMatchObject({ id: 'D5', title: 'Director producție tehnică' })
  })

  it('o echipă: șefii de echipă primii, fiecare om cu postul, locul și tura lui, fără nimic personal', () => {
    const sub = t.directions.flatMap((d) => d.departments).flatMap((d) => d.subs).find((x) => x.id === 'sub-46a')!
    expect(sub.name).toBe(s.subdepartments.get('sub-46a')!.name)
    expect(sub.people[0]).toMatchObject({ id: '46a.1', lead: true, title: 'Șef dispozitiv pază' })
    expect(sub.lead?.id).toBe('46a.1')
    expect(sub.people.slice(1).every((p) => !p.lead)).toBe(true)
    expect(sub.people.map((p) => p.id)).toEqual([...s.posts.values()].filter((p) => p.subdepartment_id === 'sub-46a').map((p) => p.id))
    // only these six fields: no birth date, no pay, no employer, no contract
    for (const p of sub.people) expect(Object.keys(p).sort()).toEqual(['id', 'lead', 'name', 'on', 'place', 'title'])
    expect(sub.people[0].place).toBe(s.workPoints.get(s.posts.get('46a.1')!.work_point_id)!.display_name)
    expect(sub.people[0].name).toBe(s.posts.get('46a.1')!.holder)
  })

  it('de tură acum: același răspuns ca exploratorul din Event Control, la prânz și noaptea', () => {
    for (const now of [NOON, NIGHT]) {
      const tree = teamTree(s, ALL_SCOPE, now)
      for (const id of ['sub-46a', 'sub-30b']) {
        const sub = tree.directions.flatMap((d) => d.departments).flatMap((d) => d.subs).find((x) => x.id === id)!
        const node = orgNode(s, 'subdepartment', id, now, ALL_SCOPE)!
        expect(sub.on).toBe(node.on_shift)
        expect(sub.people.length).toBe(node.posts)
      }
    }
    const office = teamTree(s, ALL_SCOPE, NIGHT)
    expect(office.head?.on).toBe(false)
    expect(t.head?.on).toBe(true)
  })

  it('un departament oprit nu e în arbore', () => {
    const off = fullStore()
    setDepartmentEnabled(off, 'dep-46', false, 'organizator:demo', NOON)
    const tree = teamTree(off, ALL_SCOPE, NOON)
    expect(tree.departments).toBe(83)
    expect(pathTo(tree, 'dep-46')).toBeNull()
    expect(peopleOf(tree)).not.toContain('F46')
    expect(findInTree(tree, 'Șef dispozitiv pază').hits).toEqual([])
  })
})

describe('arborele echipei: cine ce vede', () => {
  const s = fullStore()

  it('fără sesiune cu drept: nimic', () => {
    expect(teamTree(s, null, NOON)).toEqual({ whole: false, head: null, directions: [], people: 0, departments: 0, subs: 0 })
  })

  it('șeful unui departament vede doar ramura lui: departamentul, cele două echipe și oamenii lor', () => {
    const scope = scopeOf(s, 'F46')!
    const t = teamTree(s, scope, NOON)
    expect(t.whole).toBe(false)
    expect(t.head).toBeNull()
    expect(t.directions).toHaveLength(1)
    expect(t.directions[0].id).toBe('dir-7')
    // the director of the direction is above the head: not named
    expect(t.directions[0].head).toBeNull()
    expect(t.directions[0].departments.map((d) => d.id)).toEqual(['dep-46'])
    expect(t.directions[0].departments[0].head?.id).toBe('F46')
    expect(t.directions[0].departments[0].subs.map((x) => x.id)).toEqual(['sub-46a', 'sub-46b'])
    const mine = [...s.posts.values()].filter((p) => p.department_id === 'dep-46').map((p) => p.id)
    expect(peopleOf(t).sort()).toEqual(mine.sort())
    expect(t.people).toBe(mine.length)
    expect(t.departments).toBe(1)
    // exactly the posts of the scope, never one more
    expect(peopleOf(t).every((id) => scope.post_ids.has(id))).toBe(true)
  })

  it('căutarea unui șef de departament nu găsește pe nimeni din afara ramurii', () => {
    const t = teamTree(s, scopeOf(s, 'F46')!, NOON)
    const outsider = s.posts.get('30b.5.1.1')!
    expect(findInTree(t, outsider.holder).hits).toEqual([])
    expect(findInTree(t, outsider.title).hits).toEqual([])
    expect(findInTree(t, 'Director general').hits).toEqual([])
    expect(pathTo(t, 'dep-30')).toBeNull()
    expect(pathTo(t, 'sub-30b')).toBeNull()
    expect(findInTree(t, 'Agent control').hits.map((h) => h.id)).toEqual(['46a.1.1.1'])
  })

  it('directorul unei direcții vede direcția întreagă; șeful de echipă doar echipa; un post de execuție doar echipa de sub același șef', () => {
    const director = teamTree(s, scopeOf(s, 'D7')!, NOON)
    expect(director.directions.map((d) => d.id)).toEqual(['dir-7'])
    expect(director.directions[0].head?.id).toBe('D7')
    expect(director.departments).toBe(7)
    expect(director.people).toBe([...s.posts.values()].filter((p) => p.direction_id === 'dir-7').length)

    const lead = teamTree(s, scopeOf(s, '46a.1')!, NOON)
    expect(lead.directions[0].departments[0].head).toBeNull()
    expect(lead.directions[0].departments[0].subs.map((x) => x.id)).toEqual(['sub-46a'])
    expect(peopleOf(lead).sort()).toEqual([...s.posts.values()].filter((p) => p.subdepartment_id === 'sub-46a').map((p) => p.id).sort())

    const scope = scopeOf(s, '46a.1.1.1')!
    const post = teamTree(s, scope, NOON)
    expect(peopleOf(post).sort()).toEqual([...scope.post_ids].sort())
  })

  it('directorul general vede tot', () => {
    expect(teamTree(s, scopeOf(s, 'DG')!, NOON).people).toBe(959)
  })
})

describe('arborele echipei: drumul și căutarea', () => {
  const s = fullStore()
  const t = teamTree(s, ALL_SCOPE, NOON)

  it('drumul până la o direcție, un departament, o echipă; nimic pentru un id necunoscut', () => {
    expect(pathTo(t, 'dir-5')).toEqual({ direction: 'dir-5' })
    expect(pathTo(t, 'dep-30')).toEqual({ direction: 'dir-5', department: 'dep-30' })
    expect(pathTo(t, 'sub-30b')).toEqual({ direction: 'dir-5', department: 'dep-30', sub: 'sub-30b' })
    expect(pathTo(t, 'nu-exista')).toBeNull()
    expect(pathTo(t, '')).toBeNull()
  })

  it('un om după nume, fără diacritice: drumul duce la echipa lui', () => {
    const post = s.posts.get('30b.5.1.1')!
    const r = findInTree(t, post.holder.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase())
    expect(r.hits.map((h) => h.id)).toContain(post.id)
    const hit = r.hits.find((h) => h.id === post.id)!
    expect(hit).toMatchObject({ kind: 'person', label: post.holder, path: { direction: 'dir-5', department: 'dep-30', sub: 'sub-30b' } })
    expect(hit.detail).toBe('Operator cue sheets · Comenzi spectacol')
  })

  it('un rol: toți cei cu titlul acela, cu „mai sunt” când trec de limită', () => {
    const r = findInTree(t, 'operator cue sheets')
    expect(r.hits.length).toBeGreaterThan(0)
    expect(r.hits.every((h) => h.kind === 'person' && h.detail.startsWith('Operator cue sheets'))).toBe(true)
    const many = findInTree(t, 'agent')
    expect(many.hits).toHaveLength(6)
    expect(many.more).toBe(true)
    expect(findInTree(t, 'agent', 3).hits).toHaveLength(3)
  })

  it('un departament după nume sau după număr e primul, înaintea oamenilor', () => {
    const byName = findInTree(t, 'producție executivă')
    expect(byName.hits[0]).toMatchObject({ kind: 'department', id: 'dep-02', path: { direction: 'dir-1', department: 'dep-02' }, detail: 'Conducere și coordonare' })
    expect(findInTree(t, '02 prod').hits[0]?.id).toBe('dep-02')
    const several = findInTree(t, 'securitate').hits.filter((h) => h.kind === 'department').map((h) => h.id)
    expect(several).toEqual([...several].sort())
  })

  it('o echipă și o direcție după nume; șeful unui departament duce la departament', () => {
    expect(findInTree(t, 'comenzi spectacol').hits[0]).toMatchObject({ kind: 'sub', id: 'sub-30b', detail: s.departments.get('dep-30')!.name })
    expect(findInTree(t, 'siguranță și medical').hits[0]).toMatchObject({ kind: 'direction', id: 'dir-7' })
    const head = findInTree(t, 'Manager securitate').hits.find((h) => h.id === 'F46')!
    expect(head.path).toEqual({ direction: 'dir-7', department: 'dep-46' })
    // the general director is one person, found once
    expect(findInTree(t, 'Director general').hits.filter((h) => h.id === 'DG')).toHaveLength(1)
  })

  it('mai puțin de două litere nu caută nimic', () => {
    expect(findInTree(t, '')).toEqual({ text: '', hits: [], more: false })
    expect(findInTree(t, ' a ').hits).toEqual([])
    expect(findInTree(t, 'zzzzqqq').hits).toEqual([])
  })
})

describe('arborele echipei: mărunte', () => {
  it('inițialele: prima literă a prenumelui și a numelui', () => {
    expect(initials('Ilinca Pufulescu')).toBe('IP')
    expect(initials('  șerban   de la   țărmuri ')).toBe('ȘȚ')
    expect(initials('Cher')).toBe('C')
    expect(initials('')).toBe('')
  })

  it('forma numărului în română: 1 om, 7 oameni, 20 de oameni, 105 oameni, 959 de oameni', () => {
    expect([0, 1, 2, 7, 19, 20, 84, 100, 101, 105, 119, 120, 168, 959].map(countForm)).toEqual(['few', 'one', 'few', 'few', 'few', 'many', 'many', 'many', 'few', 'few', 'few', 'many', 'many', 'many'])
  })

  it('vederea din adresă: doar „arbore” deschide arborele', () => {
    expect(viewOf('arbore')).toBe('arbore')
    expect(viewOf('lista')).toBe('lista')
    expect(viewOf(undefined)).toBe('arbore')
    expect(viewOf(['lista'])).toBe('arbore')
    expect(viewOf('LISTA')).toBe('arbore')
    expect(TEAM_PAGE).toBe(24)
  })
})
