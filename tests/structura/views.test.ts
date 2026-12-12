import { describe, expect, it } from 'vitest'
import { reportFromArtist } from '../../src/domain/incident/report'
import { departmentView } from '../../src/domain/structura/department-view'
import { peopleOnGround } from '../../src/domain/structura/duty'
import { mapData } from '../../src/domain/structura/map-data'
import { postView } from '../../src/domain/structura/post-view'
import { search } from '../../src/domain/structura/search'
import { setDepartmentEnabled } from '../../src/domain/structura/edit'
import { tree } from '../../src/domain/structura/tree'
import { workPointView } from '../../src/domain/structura/workpoint-view'
import { genericStore as fullStore, NOW } from '../integration/helpers'

const NOON = new Date('2026-11-26T12:30:00Z')
const NIGHT = new Date('2026-11-26T02:30:00Z')

describe('arborele', () => {
  it('12 direcții cu cele 84 de departamente și numerele lor, fără posturile', () => {
    const t = tree(fullStore())
    expect(t).toHaveLength(12)
    expect(t.map((d) => d.nr)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(t.flatMap((d) => d.departments)).toHaveLength(84)
    expect(t.flatMap((d) => d.departments).reduce((n, d) => n + d.subdepartments, 0)).toBe(168)
    expect(t.flatMap((d) => d.departments).reduce((n, d) => n + d.posts, 0) + 11).toBe(959)
    expect(t[0]).toMatchObject({ name: 'Conducere și coordonare', head_title: 'Director general' })
    expect(Object.keys(t[0].departments[0])).not.toContain('posts_list')
  })
})

describe('un post', () => {
  it('lanțul de comandă urcă până la directorul general, de la cel mai apropiat', () => {
    const s = fullStore()
    const r = postView(s, '30b.5.1.1')
    if (!r.ok) throw new Error('post')
    expect(r.value.post.title).toBe('Operator cue sheets')
    expect(r.value.chain.map((p) => p.id)).toEqual(['30b.5', 'F30', 'D5', 'DG'])
    expect(r.value.chain.at(-1)?.title).toBe('Director general')
    expect(r.value.reports).toEqual([])
    expect(r.value.work_point?.display_name).toBe('Scenă 5')
    expect(r.value.department?.code).toBe('30')
    expect(r.value.subdepartment?.name).toBe('Comenzi spectacol')
    expect(r.value.escalation).toMatchObject({ situation: 'comandă neconfirmată' })
    expect(r.value.escalation.to).toContain('Event Control')
  })

  it('subordonații directi sunt ai lui și numai ai lui', () => {
    const s = fullStore()
    const r = postView(s, 'F30')
    if (!r.ok) throw new Error('post')
    expect(r.value.reports.length).toBeGreaterThan(5)
    expect(r.value.reports.every((p) => p.boss_id === 'F30')).toBe(true)
    expect(r.value.chain.map((p) => p.id)).toEqual(['D5', 'DG'])
    const dg = postView(s, 'DG')
    if (!dg.ok) throw new Error('post')
    expect(dg.value.chain).toEqual([])
    expect(dg.value.reports.map((p) => p.id)).toContain('D2')
  })

  it('un id necunoscut dă eroare, nu excepție', () => {
    expect(postView(fullStore(), 'nu-exista')).toMatchObject({ ok: false, errors: [{ code: 'POST_NOT_FOUND' }] })
  })
})

describe('un departament', () => {
  it('șef, subdepartamente cu echipele lor, fiecare post cu titular, înlocuitor, angajator, tură și punct', () => {
    const s = fullStore()
    const r = departmentView(s, 'dep-63', NOON)
    if (!r.ok) throw new Error('departament')
    const v = r.value
    expect(v.department).toMatchObject({ code: '63', name: 'Curățenie' })
    expect(v.direction?.name).toBe('Baruri, alimentație și mediu')
    expect(v.head?.post).toMatchObject({ id: 'F63', title: 'Manager curățenie' })
    expect(v.subdepartments.map((x) => x.sub.name)).toEqual(['Zone publice', 'Spații interioare'])
    expect(v.subdepartments[0].lead?.post.title).toBe('Șef echipă curățenie public')
    expect(v.posts).toHaveLength(24)
    expect(v.subdepartments.reduce((n, x) => n + x.posts.length, 0)).toBe(23)
    const row = v.posts.find((x) => x.post.id === '63a.1.1.1')!
    expect(row.work_point.display_name).toBe('Sector 1')
    expect(row.post).toMatchObject({ employer: 'Curat Demo Cinci SRL', synthetic: true })
    expect(v.on_duty.length).toBeGreaterThan(0)
    expect(v.on_duty.every((x) => x.post.shift === 'A' || x.post.shift === 'birou')).toBe(true)
  })

  it('un departament oprit nu mai are pagină; unul necunoscut dă eroare', () => {
    const s = fullStore()
    setDepartmentEnabled(s, 'dep-63', false, 'test', NOW)
    expect(departmentView(s, 'dep-63', NOON)).toMatchObject({ ok: false, errors: [{ code: 'DEPARTMENT_DISABLED' }] })
    expect(departmentView(s, 'nu-exista', NOON)).toMatchObject({ ok: false, errors: [{ code: 'DEPARTMENT_NOT_FOUND' }] })
  })

  it('sarcinile deschise ale departamentului sunt cele pe numele lui', () => {
    const s = fullStore()
    const r = departmentView(s, 'dep-23', NOON)
    expect(r.ok && r.value.tasks.length).toBeGreaterThanOrEqual(1)
  })
})

describe('un punct de lucru', () => {
  it('o scenă are 39 de posturi, din departamentele de scenă, plus cine e de tură', () => {
    const s = fullStore()
    const v = workPointView(s, 'scena-2', NOON)!
    expect(v.posts_total).toBe(39)
    expect(v.groups.flatMap((g) => g.posts)).toHaveLength(39)
    expect(v.groups.map((g) => g.department?.code)).toEqual(['23', '29', '30', '31', '32', '33', '35', '47'])
    expect(v.groups.find((g) => g.department?.code === '29')?.posts).toHaveLength(6)
    expect(v.on_duty.length).toBeGreaterThan(0)
    expect(v.on_duty.every((p) => p.shift === 'A')).toBe(true)
    expect(v.programme).not.toBeNull()
    expect(v.programme?.slots.every((x) => x.stage === 'Scenă 2')).toBe(true)
    expect(workPointView(s, 'scena-2', NIGHT)!.on_duty.every((p) => p.shift === 'C')).toBe(true)
  })

  it('programul scenei: acum cântă, urmează', () => {
    const s = fullStore()
    const v = workPointView(s, 'scena-1', new Date('2027-07-08T21:45:00Z'))!
    expect(v.programme?.current?.act).toBe('Trupa Nisipul Cântă')
    expect(v.programme?.today.length).toBeGreaterThan(1)
    expect(workPointView(s, 'scena-1', new Date('2027-07-07T10:00:00Z'))!.programme?.next?.act).toBe('Formația Ceasul Verde')
  })

  it('ultimele evenimente ale unui punct sunt cele mai noi după moment, fără cele din viitorul clipei', () => {
    const s = fullStore()
    reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'tehnic' }, new Date(NOW.getTime() + 3_600_000))
    reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'tehnic' }, NOW)
    const events = workPointView(s, 'scena-1', NOW)!.events
    expect(events.length).toBeGreaterThan(0)
    const times = events.map((e) => Date.parse(e.at))
    expect(times.every((t) => t <= NOW.getTime())).toBe(true)
    for (let i = 1; i < times.length; i++) expect(times[i - 1]).toBeGreaterThanOrEqual(times[i])
    expect(events[0].type).toBe('artist.reported')
  })

  it('un punct fără program nu are program; un bar are cinci posturi; Central are posturile lui', () => {
    const s = fullStore()
    expect(workPointView(s, 'bar-3', NOON)!.programme).toBeNull()
    expect(workPointView(s, 'bar-3', NOON)!.posts_total).toBe(5)
    expect(workPointView(s, 'central', NOON)!.posts_total).toBe(530)
  })

  it('semnalele și sarcinile punctului se văd în insignă, fără dubluri; anunțul artistului ridică insigna scenei lui', () => {
    const s = fullStore()
    const before = workPointView(s, 'scena-1', NOW)!.badge
    reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'tehnic' }, NOW)
    const after = workPointView(s, 'scena-1', NOW)!
    expect(after.badge.signals).toBe(before.signals + 1)
    expect(after.signals.some((x) => x.title.includes('nu mai poate ajunge'))).toBe(true)
    expect(after.badge.total).toBe(after.badge.signals + after.badge.tasks)
    expect(after.events[0]?.type).toBe('artist.reported')
    expect(workPointView(s, 'scena-2', NOW)!.badge.signals).toBe(0)
  })

  it('un id necunoscut dă null; un departament oprit dispare din posturile punctului', () => {
    const s = fullStore()
    expect(workPointView(s, 'nu-exista', NOON)).toBeNull()
    setDepartmentEnabled(s, 'dep-29', false, 'test', NOW)
    const v = workPointView(s, 'scena-2', NOON)!
    expect(v.posts_total).toBe(33)
    expect(v.groups.some((g) => g.department?.code === '29')).toBe(false)
  })
})

describe('oamenii de pe teren', () => {
  it('nu întoarce niciodată un post de la Central', () => {
    const s = fullStore()
    for (const hour of [3, 8, 12, 16, 20, 23]) {
      const now = new Date(`2026-11-26T${String(hour).padStart(2, '0')}:10:00Z`)
      const ground = peopleOnGround(s, now)
      expect(ground.length, `ora ${hour}`).toBeGreaterThan(100)
      expect(ground.every((g) => g.work_point_id !== 'central' && g.post.work_point_id === g.work_point_id)).toBe(true)
    }
  })

  it('filtrează după departament', () => {
    const s = fullStore()
    const only = peopleOnGround(s, NOON, { department_id: 'dep-63' })
    expect(only.length).toBeGreaterThan(0)
    expect(only.every((g) => g.post.department_id === 'dep-63')).toBe(true)
    expect(peopleOnGround(s, NOON).length).toBeGreaterThan(only.length)
    expect(peopleOnGround(s, NOON, { department_id: 'nu-exista' })).toEqual([])
  })

  it('curățenia are oameni în fiecare dintre cele patru sectoare', () => {
    const s = fullStore()
    for (const hour of [3, 8, 12, 16, 20]) {
      const now = new Date(`2026-11-26T${String(hour).padStart(2, '0')}:10:00Z`)
      const points = new Set(peopleOnGround(s, now, { department_id: 'dep-63' }).map((g) => g.work_point_id))
      for (const sector of ['sector-1', 'sector-2', 'sector-3', 'sector-4']) expect(points.has(sector), `${sector} la ${hour}`).toBe(true)
    }
  })
})

describe('datele hărții', () => {
  it('48 de puncte cu pozițiile lor și insigne, oamenii de tură ca un rând fiecare, nimic de la Central', () => {
    const s = fullStore()
    const m = mapData(s, NOON)
    expect(m.work_points).toHaveLength(48)
    expect(m.work_points.find((w) => w.id === 'central')).toMatchObject({ on_duty: 0, posts: 530, x: 90, z: 90 })
    expect(m.people.every((p) => p.work_point_id !== 'central' && p.lit)).toBe(true)
    expect(m.people).toHaveLength(peopleOnGround(s, NOON).length)
    expect(m.central_posts).toBe(530)
    expect(m.department_id).toBeNull()
    expect(m.by_work_point).toEqual([])
    expect(m.departments.every((d) => d.on_ground > 0)).toBe(true)
    expect(JSON.stringify(m).length).toBeLessThan(80_000)
  })

  it('cu un departament ales, doar oamenii lui sunt aprinși și se listează pe sectoare', () => {
    const s = fullStore()
    const m = mapData(s, NOON, { department_id: 'dep-63' })
    expect(m.department_id).toBe('dep-63')
    expect(m.people.filter((p) => p.lit).every((p) => p.department_id === 'dep-63')).toBe(true)
    expect(m.people.some((p) => !p.lit)).toBe(true)
    expect(m.by_work_point.map((r) => r.display_name).sort()).toEqual(['Sector 1', 'Sector 2', 'Sector 3', 'Sector 4'])
    expect(m.by_work_point.reduce((n, r) => n + r.count, 0)).toBe(m.people.filter((p) => p.lit).length)
    expect(mapData(s, NOON, { department_id: 'nu-exista' }).department_id).toBeNull()
  })
})

describe('căutarea', () => {
  it('găsește după nume de titular, fără diacritice și fără litere mari', () => {
    const s = fullStore()
    const holder = s.posts.get('30b.5.1.1')!.holder
    const r = search(s, holder.toUpperCase())
    expect(r.posts.map((p) => p.id)).toContain('30b.5.1.1')
    const plain = holder.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    expect(search(s, plain).posts.map((p) => p.id)).toContain('30b.5.1.1')
  })

  it('găsește după titlul postului și după departament', () => {
    const s = fullStore()
    expect(search(s, 'cue sheets').posts.length).toBeGreaterThan(3)
    expect(search(s, 'cue sheets').posts.every((p) => p.title.toLowerCase().includes('cue sheets'))).toBe(true)
    expect(search(s, 'curatenie').departments.map((d) => d.id)).toEqual(['dep-63'])
    expect(search(s, '63').departments.map((d) => d.id)).toContain('dep-63')
  })

  it('un text prea scurt sau fără nimic nu găsește nimic, iar lista are limită', () => {
    const s = fullStore()
    expect(search(s, 'a')).toMatchObject({ posts: [], departments: [] })
    expect(search(s, '   ')).toMatchObject({ posts: [], departments: [] })
    expect(search(s, 'xqzxqzxqz')).toMatchObject({ posts: [], departments: [] })
    const many = search(s, 'agent')
    expect(many.posts.length).toBeLessThanOrEqual(40)
    expect(many.truncated).toBe(true)
  })
})
