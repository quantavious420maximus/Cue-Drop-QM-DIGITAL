import { issueCountText } from '../../src/domain/control/issue-groups'
import { describe, expect, it } from 'vitest'
import { orgNode, rootOf } from '../../src/domain/control/explorer'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { takeAction } from '../../src/domain/control/take'
import { controlView } from '../../src/domain/control/view'
import { mapData } from '../../src/domain/structura/map-data'
import { at, controlStore, countedStore, setControl } from './helpers'

const NOW = at(23, 45)
const hot = () => {
  const s = controlStore()
  setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.3 }] })
  return s
}
const store = hot()

describe('controlView', () => {
  it('pentru toată organizația: numerele, problemele cu lanț și acțiuni, contoarele', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null)
    expect(v.counters.entered.label).toBe('Intrați')
    expect(v.counters.inside.label).toBe('În incintă')
    expect(v.counters.third.label).toBe('Cea mai aglomerată zonă')
    expect(v.counters.issues.label).toBe('Probleme deschise')
    expect(v.counters.on_duty.label).toBe('Oameni de tură')
    expect(v.counters.issues.value).toBe(issueCountText(v.issues))
    const crowd = v.issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
    expect(crowd.place).toBe('Zona Beach, Please! Stage')
    expect(crowd.actions.length).toBeGreaterThan(0)
    expect(crowd.act_as).toBe(crowd.chain.decides?.post_id)
    expect(crowd.chain.noticed_by?.on_duty).toBe(true)
    expect(v.sectors).toHaveLength(4)
    expect(v.muted).toEqual([])
    expect(JSON.stringify(v).length).toBeLessThan(44_000)
  })

  it('un șef de departament vede problemele lui, cu acțiuni numai dacă are voie să hotărască', () => {
    const f47 = controlView(store, NOW, scopeOf(store, 'F47')!, 'F47')
    const crowd = f47.issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
    expect(crowd).toBeDefined()
    expect(crowd.actions.length).toBeGreaterThan(0)
    expect(crowd.act_as).toBe('F47')
    // un executant vede aceeași problemă (apare în lanț), dar nu poate hotărî
    const noticer = crowd.chain.noticed_by!.post_id
    const steward = controlView(store, NOW, scopeOf(store, noticer)!, noticer)
    const same = steward.issues.find((i) => i.key === crowd.key)
    expect(same).toBeDefined()
    expect(same!.actions).toEqual([])
  })

  it('un departament străin nu vede problema, ci cel mult o linie estompată fără detalii', () => {
    const bars = controlView(store, NOW, scopeOf(store, 'F60')!, 'F60')
    expect(bars.issues.some((i) => i.key === 'sector_aglomerat:sector-1')).toBe(false)
    expect(bars.counters.third.label).toBe('Cel mai mic stoc')
    const cleaning = controlView(store, NOW, scopeOf(store, 'F63')!, 'F63')
    expect(cleaning.issues.some((i) => i.key === 'sector_aglomerat:sector-1')).toBe(false)
    expect(cleaning.muted.map((m) => m.text)).toContain('Există o problemă aici. Se ocupă: Crowd management')
    const text = JSON.stringify(cleaning.muted)
    expect(text).not.toMatch(/Steward|holder|chain/)
  })

  it('oamenii de tură din contor sunt doar cei din domeniu; harta aprinde doar oamenii din domeniu', () => {
    const f47 = scopeOf(store, 'F47')!
    const v = controlView(store, NOW, f47, 'F47')
    const all = controlView(store, NOW, ALL_SCOPE, null)
    expect(Number(v.counters.on_duty.value)).toBeGreaterThan(0)
    expect(Number(v.counters.on_duty.value)).toBeLessThan(Number(all.counters.on_duty.value))
    const map = mapData(store, NOW, { post_ids: f47.post_ids })
    expect(map.people.filter((p) => p.lit).every((p) => store.posts.get(p.post_id)?.department_id === 'dep-47')).toBe(true)
    expect(map.people.some((p) => !p.lit)).toBe(true)
  })

  it('după o acțiune: card în progres („pe drum”), oamenii în mers, apoi în cronologie; la rezolvare cardul devine „rezolvat”', () => {
    const s = hot()
    const issue = controlView(s, NOW, ALL_SCOPE, null).issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
    for (const a of ['trimite_echipa', 'deschide_trecere', 'anunt', 'volum_redus']) takeAction(s, issue.key, a, issue.act_as as string, NOW)
    const during = new Date(NOW.getTime() + 5_000)
    const v = controlView(s, during, ALL_SCOPE, null)
    const card = v.issues.find((i) => i.key === issue.key)!
    expect(card.progress?.stage).toBe('pe_drum')
    expect(card.progress?.arrives_at).not.toBeNull()
    expect(v.placements.some((p) => p.moving_from !== null)).toBe(true)
    // the map walks people sent for an issue of the highest severity faster: the view says which
    const walking = v.placements.filter((p) => p.moving_from !== null)
    expect(walking.every((p) => p.urgent === (issue.severity === 3))).toBe(true)
    expect(v.levers.length).toBeGreaterThan(0)
    expect(v.timeline[0].title).toMatch(/^Acțiune: /)
    expect(v.timeline[0].decision_id).toMatch(/^decizie-/)
    const mid = controlView(s, new Date(NOW.getTime() + 120_000), ALL_SCOPE, null)
    expect(['se_degajeaza', 'rezolvat']).toContain(mid.issues.find((i) => i.key === issue.key)?.progress?.stage)
    const late = controlView(s, new Date(NOW.getTime() + 600_000), ALL_SCOPE, null)
    const done = late.issues.find((i) => i.key === issue.key)
    expect(done?.progress?.stage).toBe('rezolvat')
    expect(done?.progress?.label).toBe('Zona s-a degajat')
  })

  it('citirea nu scrie', () => {
    const c = countedStore()
    setControl(c.store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
    c.reset()
    controlView(c.store, NOW, ALL_SCOPE, null)
    controlView(c.store, NOW, scopeOf(c.store, 'F47')!, 'F47')
    orgNode(c.store, 'department', 'dep-47', NOW, ALL_SCOPE)
    expect(c.changes()).toBe(0)
  })
})

describe('datele pentru OrgExplorer', () => {
  const root = orgNode(store, 'root', '', NOW, ALL_SCOPE)!

  it('rădăcina are cele 12 direcții, cu câți oameni sunt de tură', () => {
    expect(root.children).toHaveLength(12)
    expect(root.children.every((c) => c.kind === 'direction')).toBe(true)
    expect(root.posts).toBe(959)
    expect(root.children.reduce((n, c) => n + c.posts, 0)).toBe(959)
    expect(root.breadcrumb.map((c) => c.kind)).toEqual(['root'])
  })

  it('direcție, departament, subdepartament: fiecare nivel se deschide sub cel de dinainte, cu firul de ariadnă', () => {
    const dir = orgNode(store, 'direction', 'dir-7', NOW, ALL_SCOPE)!
    expect(dir.children.map((c) => c.id)).toContain('dep-47')
    expect(dir.breadcrumb.map((c) => c.kind)).toEqual(['root', 'direction'])
    const dep = orgNode(store, 'department', 'dep-47', NOW, ALL_SCOPE)!
    expect(dep.lead?.title).toBe('Crowd Safety Manager')
    expect(dep.children.map((c) => c.id)).toEqual(['sub-47a', 'sub-47b'])
    expect(dep.breadcrumb.map((c) => c.kind)).toEqual(['root', 'direction', 'department'])
    const sub = orgNode(store, 'subdepartment', 'sub-47a', NOW, ALL_SCOPE)!
    expect(sub.breadcrumb.map((c) => c.kind)).toEqual(['root', 'direction', 'department', 'subdepartment'])
    // four team leads (one for each sector): each a team that opens
    expect(sub.children.map((c) => c.kind)).toEqual(['team', 'team', 'team', 'team'])
    expect(sub.children[0].id).toBe('47a.1')
    const team = orgNode(store, 'team', '47a.1', NOW, ALL_SCOPE)!
    expect(team.lead).toMatchObject({ post_id: '47a.1', holder: expect.any(String), substitute: expect.any(String), employer: expect.any(String) })
    expect(team.people.map((p) => p.post_id).sort()).toEqual(['47a.1.1.1', '47a.1.1.2', '47a.1.2.1'])
    expect(team.breadcrumb.at(-1)).toMatchObject({ kind: 'team', id: '47a.1' })
  })

  it('un subdepartament cu un singur șef arată șeful cu titular, înlocuitor și angajator, apoi membrii', () => {
    const sub = orgNode(store, 'subdepartment', 'sub-5a', NOW, ALL_SCOPE)!
    expect(sub.children).toEqual([])
    expect(sub.lead).toMatchObject({ title: 'Șef dispecerat', holder: expect.any(String), substitute: expect.any(String), employer: expect.any(String) })
    expect(sub.people.map((p) => p.title)).toEqual(expect.arrayContaining(['Dispecer radio', 'Operator incidente']))
    for (const p of sub.people) expect(p.work_point).toBeTruthy()
  })

  it('cei de tură acum sunt primii, marcați, iar restul vin după ei', () => {
    const team = orgNode(store, 'subdepartment', 'sub-47a', NOW, ALL_SCOPE)!
    const flags = team.people.map((p) => p.on_shift)
    expect(flags).toContain(true)
    expect(flags).toContain(false)
    expect(flags.indexOf(false)).toBeGreaterThan(flags.lastIndexOf(true))
    expect(team.on_shift).toBe(team.children.reduce((n, c) => n + c.on_shift, 0) + (team.lead?.on_shift ? 1 : 0))
  })

  it('un punct de lucru grupează posturile de acolo pe departamente, iar un post arată lanțul până la directorul general', () => {
    const w = orgNode(store, 'workpoint', 'sector-1', NOW, ALL_SCOPE)!
    expect(new Set(w.people.map((p) => p.department)).size).toBeGreaterThan(1)
    const depts = w.people.map((p) => p.department)
    expect(depts).toEqual([...depts].sort((a, b) => a.localeCompare(b, 'ro')))
    const post = orgNode(store, 'post', '47a.1.1.1', NOW, ALL_SCOPE)!
    expect(post.chain.map((p) => p.post_id)).toEqual(['47a.1', 'F47', expect.any(String), 'DG'])
    expect(post.escalation?.to).toBeTruthy()
  })

  it('id necunoscut, fel necunoscut sau domeniu străin: nimic', () => {
    expect(orgNode(store, 'department', 'nu-exista', NOW, ALL_SCOPE)).toBeNull()
    expect(orgNode(store, 'ceva', 'x', NOW, ALL_SCOPE)).toBeNull()
    const f47 = scopeOf(store, 'F47')!
    expect(orgNode(store, 'department', 'dep-60', NOW, f47)).toBeNull()
    expect(orgNode(store, 'post', '60a.1', NOW, f47)).toBeNull()
    expect(orgNode(store, 'root', '', NOW, f47)).toBeNull()
    expect(orgNode(store, 'department', 'dep-47', NOW, f47)).not.toBeNull()
  })

  it('un domeniu începe de la rădăcina lui și nu vede mai sus', () => {
    const f47 = scopeOf(store, 'F47')!
    expect(rootOf(store, f47)).toEqual({ kind: 'department', id: 'dep-47' })
    const dep = orgNode(store, 'department', 'dep-47', NOW, f47)!
    expect(dep.breadcrumb.map((c) => c.kind)).toEqual(['department'])
    const lead = scopeOf(store, '47a.1')!
    expect(rootOf(store, lead)).toEqual({ kind: 'subdepartment', id: 'sub-47a' })
    const sub = orgNode(store, 'subdepartment', 'sub-47a', NOW, lead)!
    expect(sub.children.map((c) => c.id)).toEqual(['47a.1', '47a.2', '47a.3', '47a.4'].filter((id) => lead.post_ids.has(id)))
    const steward = scopeOf(store, '47a.1.1.1')!
    expect(rootOf(store, steward)).toEqual({ kind: 'workpoint', id: 'sector-1' })
    const place = orgNode(store, 'workpoint', 'sector-1', NOW, steward)!
    expect(place.people.every((p) => steward.post_ids.has(p.post_id))).toBe(true)
    expect(rootOf(store, ALL_SCOPE)).toEqual({ kind: 'root', id: '' })
  })
})
