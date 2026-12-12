import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { roleAllowsPath, roleHome } from '../../src/domain/acces/paths'
import { entryCodes, postEntryCode } from '../../src/domain/acces/qr'
import { postIdOf, postSub, signEntryToken, signRoleSession, verifyEntryToken, verifyRoleSession } from '../../src/domain/acces/token'
import { issuesAt } from '../../src/domain/control/issues'
import { ALL_SCOPE, scopeAllows, scopeForAccess, scopeGuard, scopeIssues, scopeOf, issueInScope } from '../../src/domain/control/scope'
import { at, controlStore, setControl } from './helpers'
import { settleControl, takeAction } from '../../src/domain/control/take'

const store = controlStore()
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const decide = (access: Access, query: string, variables: Record<string, unknown> = {}) => decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))

describe('scopeOf', () => {
  it('directorul general vede tot', () => {
    const s = scopeOf(store, 'DG')!
    expect(s.kind).toBe('all')
    expect(scopeAllows(s, 'department', 'dep-60')).toBe(true)
    expect(scopeAllows(s, 'workpoint', 'bar-3')).toBe(true)
  })

  it('un director de direcție vede direcția lui, cu toate departamentele', () => {
    const d7 = [...store.posts.values()].find((p) => p.level === 'director_directie' && p.direction_id === 'dir-7')!
    const s = scopeOf(store, d7.id)!
    expect(s.kind).toBe('direction')
    for (const dep of ['dep-45', 'dep-47', 'dep-49']) expect(scopeAllows(s, 'department', dep), dep).toBe(true)
    expect(scopeAllows(s, 'department', 'dep-60')).toBe(false)
    expect(scopeAllows(s, 'direction', 'dir-7')).toBe(true)
    expect(scopeAllows(s, 'direction', 'dir-9')).toBe(false)
    expect(scopeAllows(s, 'post', 'F47')).toBe(true)
    expect(scopeAllows(s, 'post', 'F60')).toBe(false)
  })

  it('un șef de departament vede departamentul lui și punctele lui de lucru', () => {
    const s = scopeOf(store, 'F47')!
    expect(s.kind).toBe('department')
    expect(scopeAllows(s, 'department', 'dep-47')).toBe(true)
    expect(scopeAllows(s, 'department', 'dep-60')).toBe(false)
    expect(scopeAllows(s, 'post', '47a.1.1.1')).toBe(true)
    expect(scopeAllows(s, 'post', '60a.1.1.1')).toBe(false)
    for (const w of ['sector-1', 'sector-4', 'scena-1']) expect(scopeAllows(s, 'workpoint', w)).toBe(true)
    expect(scopeAllows(s, 'workpoint', 'bar-1')).toBe(false)
  })

  it('un șef de echipă vede subdepartamentul și punctele lui, nu tot departamentul', () => {
    const s = scopeOf(store, '47a.1')!
    expect(s.kind).toBe('team')
    expect(scopeAllows(s, 'subdepartment', 'sub-47a')).toBe(true)
    expect(scopeAllows(s, 'subdepartment', 'sub-47b')).toBe(false)
    expect(scopeAllows(s, 'department', 'dep-47')).toBe(false)
    expect(scopeAllows(s, 'workpoint', 'sector-3')).toBe(true)
    expect(scopeAllows(s, 'workpoint', 'scena-1')).toBe(false)
    expect(scopeAllows(s, 'post', '47a.3.2.1')).toBe(true)
    expect(scopeAllows(s, 'post', '47b.1')).toBe(false)
  })

  it('un executant vede punctul lui de lucru și echipa lui', () => {
    const s = scopeOf(store, '47a.1.1.1')!
    expect(s.kind).toBe('post')
    expect([...s.work_point_ids]).toEqual(['sector-1'])
    for (const id of ['47a.1.1.1', '47a.1', '47a.1.1.2', '47a.1.2.1']) expect(scopeAllows(s, 'post', id), id).toBe(true)
    expect(scopeAllows(s, 'post', '47a.2.1.1')).toBe(false)
    expect(scopeAllows(s, 'department', 'dep-47')).toBe(false)
    expect(scopeAllows(s, 'workpoint', 'sector-2')).toBe(false)
  })

  it('postul necunoscut nu are domeniu, proprietarul și organizatorul văd tot', () => {
    expect(scopeOf(store, 'nu-exista')).toBeNull()
    expect(scopeForAccess(store, OWNER, new Date())).toBe(ALL_SCOPE)
    expect(scopeForAccess(store, org, new Date())).toBe(ALL_SCOPE)
    expect(scopeForAccess(store, asPost('F47'), new Date())?.kind).toBe('department')
    expect(scopeForAccess(store, asPost('nu-exista'), new Date())).toBeNull()
    expect(scopeForAccess(store, { kind: 'role', claim: { role: 'client', sub: '-' } }, new Date())).toBeNull()
    expect(scopeForAccess(store, null, new Date())).toBeNull()
  })
})

describe('sesiunea legată de un post', () => {
  it('un post cu puncte în id trece prin jeton și înapoi', async () => {
    const secret = 'un-secret-destul-de-lung'
    const token = await signEntryToken(secret, { role: 'post', sub: postSub('47a.1.1.1') }, 3, 2_000_000_000)
    const claim = await verifyEntryToken(secret, token, 1_900_000_000)
    expect(claim?.role).toBe('post')
    expect(postIdOf(claim!)).toBe('47a.1.1.1')
    const cookie = await signRoleSession(secret, claim!, 2_000_000_000)
    expect(postIdOf((await verifyRoleSession(secret, cookie, 1_900_000_000))!)).toBe('47a.1.1.1')
    expect(postIdOf({ role: 'client', sub: postSub('F47') })).toBeNull()
    expect(postIdOf({ role: 'post', sub: '-' })).toBeNull()
  })

  it('duce la /control și deschide numai /control', () => {
    const claim = { role: 'post' as const, sub: postSub('F47') }
    expect(roleHome(claim)).toBe('/control')
    expect(roleAllowsPath(claim, '/control')).toBe(true)
    expect(roleAllowsPath(claim, '/consola/structura')).toBe(false)
    expect(roleAllowsPath(claim, '/qr')).toBe(false)
    expect(roleAllowsPath(claim, '/regie')).toBe(false)
    expect(roleAllowsPath(claim, '/api/graphql')).toBe(true)
    expect(roleAllowsPath({ role: 'post', sub: '-' }, '/control')).toBe(false)
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, '/control')).toBe(true)
  })

  it('/control o deschid organizatorul, proprietarul și un post real, nimeni altcineva', () => {
    const page = { page: 'control' } as const
    expect(canView(store, OWNER, page, new Date())).toBe(true)
    expect(canView(store, org, page, new Date())).toBe(true)
    expect(canView(store, asPost('F47'), page, new Date())).toBe(true)
    expect(canView(store, asPost('nu-exista'), page, new Date())).toBe(false)
    expect(canView(store, { kind: 'role', claim: { role: 'post', sub: '-' } }, page, new Date())).toBe(false)
    for (const role of ['client', 'artist', 'echipa'] as const) expect(canView(store, { kind: 'role', claim: { role, sub: '-' } }, page, new Date())).toBe(false)
    expect(canView(store, null, page, new Date())).toBe(false)
    // un post nu deschide celelalte pagini ale consolei
    expect(canView(store, asPost('F47'), { page: 'harta' }, new Date())).toBe(false)
    expect(canView(store, asPost('F47'), { page: 'qr' }, new Date())).toBe(false)
  })

  it('cele patru coduri generale rămân patru, iar codul unui post are rolul post', async () => {
    const now = new Date('2026-11-26T12:00:00Z')
    expect((await entryCodes('un-secret-destul-de-lung', 0, now, 'x')).map((c) => c.role)).toEqual(['client', 'artist', 'organizator', 'echipa'])
    const code = await postEntryCode('un-secret-destul-de-lung', 0, now, 'F47')
    const claim = await verifyEntryToken('un-secret-destul-de-lung', code.token, Math.floor(now.getTime() / 1000))
    expect(postIdOf(claim!)).toBe('F47')
  })
})

describe('filtrarea problemelor', () => {
  const hot = controlStore()
  setControl(hot, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength: 0.2 }] })
  const issues = issuesAt(hot, at(22, 14))
  const crowd = issues.find((i) => i.key === 'sector_aglomerat:sector-1')!

  it('șeful de crowd management vede problema, cel de la baruri nu, curățenia o vede doar ca linie estompată', () => {
    expect(issueInScope(scopeOf(hot, 'F47')!, crowd)).toBe(true)
    expect(issueInScope(scopeOf(hot, 'F60')!, crowd)).toBe(false)
    const bars = scopeIssues(hot, scopeOf(hot, 'F60')!, issues)
    expect(bars.visible.some((i) => i.key === crowd.key)).toBe(false)
    expect(bars.muted.some((m) => m.key === crowd.key)).toBe(false)

    const cleaning = scopeIssues(hot, scopeOf(hot, 'F63')!, issues)
    expect(cleaning.visible.some((i) => i.key === crowd.key)).toBe(false)
    const line = cleaning.muted.find((m) => m.key === crowd.key)
    expect(line?.text).toBe('Există o problemă aici. Se ocupă: Crowd management')
    expect(Object.keys(line!).sort()).toEqual(['handled_by', 'key', 'text', 'work_point_id'])
  })

  it('toată organizația și proprietarul văd tot, fără linii estompate', () => {
    expect(scopeIssues(hot, ALL_SCOPE, issues)).toEqual({ visible: issues, muted: [] })
  })

  it('un executant din sector vede problema în care apare lanțul lui', () => {
    const s = scopeOf(hot, crowd.chain.noticed_by!.id)!
    expect(issueInScope(s, crowd)).toBe(true)
  })
})

const NOW = at(23, 45)
const busy = controlStore()
setControl(busy, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
const busyIssues = issuesAt(busy, NOW)
const CROWD = 'sector_aglomerat:sector-1'
const STOCK = busyIssues.find((i) => i.kind === 'stoc_scazut')?.key ?? ''
const decideAt = (access: Access, query: string) => decideOperation(access, { query, variables: {} }, () => false, scopeGuard(busy, access, NOW))
const act = (key: string, by: string) => `mutation { scena_takeControlAction(issueKey: "${key}", action: "anunt", byPostId: "${by}") { ok } }`
const settle = (key: string) => `mutation { scena_settleControl(issueKey: "${key}") { settled } }`

describe('mutațiile de control verifică problema, nu doar postul', () => {
  it('există o problemă de aglomerare și una de stoc la ora aleasă', () => {
    expect(busyIssues.some((i) => i.key === CROWD)).toBe(true)
    expect(STOCK).toMatch(/^stoc_scazut:/)
  })

  it('șeful de crowd management acționează și închide la aglomerare, nu la stocul unui bar', () => {
    const f47 = asPost('F47')
    expect(decideAt(f47, act(CROWD, 'F47')).ok).toBe(true)
    expect(decideAt(f47, settle(CROWD)).ok).toBe(true)
    expect(decideAt(f47, act(STOCK, 'F47')).ok).toBe(false)
    expect(decideAt(f47, settle(STOCK)).ok).toBe(false)
  })

  it('șeful barurilor nu acționează pe un sector aglomerat, dar pe stocul lui da', () => {
    const f60 = asPost('F60')
    expect(decideAt(f60, act(CROWD, 'F60')).ok).toBe(false)
    expect(decideAt(f60, settle(CROWD)).ok).toBe(false)
    const own = busyIssues.find((i) => i.kind === 'stoc_scazut' && i.key === STOCK && scopeIssues(busy, scopeOf(busy, 'F60')!, [i]).visible.length === 1)
    if (own) expect(decideAt(f60, act(own.key, 'F60')).ok).toBe(true)
  })

  it('o cheie necunoscută e refuzată unei sesiuni cu domeniu, dar proprietarul și directorul general trec', () => {
    expect(decideAt(asPost('F47'), act('nu:exista', 'F47')).ok).toBe(false)
    expect(decideAt(asPost('F47'), settle('nu:exista')).ok).toBe(false)
    expect(decideAt(asPost('F47'), 'mutation { scena_settleControl { settled } }').ok).toBe(false)
    expect(decideAt(OWNER, act(STOCK, 'F60')).ok).toBe(true)
    expect(decideAt(asPost('DG'), act(STOCK, 'DG')).ok).toBe(true)
    expect(decideAt(asPost('DG'), settle(STOCK)).ok).toBe(true)
    expect(decideAt(org, settle('nu:exista')).ok).toBe(true)
  })
})

describe('matricea GraphQL pentru un post', () => {
  const f47 = asPost('F47')
  it('operațiile din setul lui trec, restul nu', () => {
    expect(decide(f47, '{ scena_control { at } }').ok).toBe(true)
    expect(decide(f47, '{ scena_live(since: 0, role: "post") { seq } }').ok).toBe(true)
    expect(decide(f47, '{ scena_live(since: 0, role: "organizator") { seq } }').ok).toBe(false)
    for (const q of ['{ scena_map { at } }', '{ scena_structure { id } }', '{ scena_decisions { id } }', '{ scena_search(text: "a") { text } }', '{ scena_supportCases { id } }', '{ scena_wall { done } }', 'mutation { scena_startScenario(id: "a", mode: "automat") { run { status } } }', 'mutation { scena_setControlClock(minutes: 0) { ok } }'])
      expect(decide(f47, q).ok, q).toBe(false)
  })

  it('cere detaliul altui departament: refuzat; al lui: permis', () => {
    expect(decide(f47, '{ scena_department(id: "dep-47") { department { id } } }').ok).toBe(true)
    expect(decide(f47, '{ scena_department(id: "dep-60") { department { id } } }').ok).toBe(false)
    expect(decide(f47, 'query($i: String!) { scena_department(id: $i) { department { id } } }', { i: 'dep-60' }).ok).toBe(false)
    expect(decide(f47, '{ x: scena_post(id: "60a.1") { post { id } } }').ok).toBe(false)
    expect(decide(f47, '{ scena_post(id: "47a.1") { post { id } } }').ok).toBe(true)
    expect(decide(f47, '{ scena_orgNode(kind: "department", id: "dep-60") }').ok).toBe(false)
    expect(decide(f47, '{ scena_orgNode(kind: "department", id: "dep-47") }').ok).toBe(true)
    expect(decide(f47, '{ scena_orgNode(kind: "post", id: "47a.1.1.1") }').ok).toBe(true)
    expect(decide(f47, '{ scena_orgNode(kind: "ceva", id: "dep-47") }').ok).toBe(false)
    expect(decide(f47, '{ scena_control(focus: "bar-1") { at } }').ok).toBe(false)
    expect(decide(f47, '{ scena_control(focus: "sector-1") { at } }').ok).toBe(true)
  })

  it('acționează numai ca el însuși', () => {
    expect(decideAt(f47, `mutation { scena_takeControlAction(issueKey: "${CROWD}", action: "anunt", byPostId: "F47") { ok } }`).ok).toBe(true)
    expect(decideAt(f47, `mutation { scena_takeControlAction(issueKey: "${CROWD}", action: "anunt", byPostId: "DG") { ok } }`).ok).toBe(false)
    expect(decideAt(f47, `mutation { scena_takeControlAction(issueKey: "${CROWD}", action: "anunt") { ok } }`).ok).toBe(false)
  })

  it('un executant nu deschide departamentul, nici cu id-ul lui', () => {
    const steward = asPost('47a.1.1.1')
    expect(decide(steward, '{ scena_department(id: "dep-47") { department { id } } }').ok).toBe(false)
    expect(decide(steward, '{ scena_post(id: "47a.1") { post { id } } }').ok).toBe(true)
  })

  it('o sesiune cu un post care nu există nu poate nimic în afară de ce nu arată date', () => {
    const ghost = asPost('nu-exista')
    expect(decide(ghost, '{ scena_department(id: "dep-47") { department { id } } }').ok).toBe(false)
    expect(decide(ghost, '{ scena_orgNode(kind: "post", id: "F47") }').ok).toBe(false)
  })

  it('organizatorul și proprietarul nu sunt atinși de matrice', () => {
    expect(decide(org, '{ scena_department(id: "dep-60") { department { id } } }').ok).toBe(true)
    expect(decide(OWNER, '{ scena_wall { done } }').ok).toBe(true)
  })
})

describe('același predicat în funcțiile de domeniu', () => {
  it('takeAction și settleControl refuză din interior o problemă din afara domeniului', () => {
    const s = controlStore()
    setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
    const f60 = scopeOf(s, 'F60')!
    expect(takeAction(s, CROWD, 'anunt', 'F60', NOW, f60)).toMatchObject({ ok: false, errors: [{ code: 'NEAUTORIZAT' }] })
    expect(takeAction(s, 'nu:exista', 'anunt', 'F47', NOW, scopeOf(s, 'F47')!)).toMatchObject({ ok: false })
    const by = issuesAt(s, NOW).find((i) => i.key === CROWD)!.chain.decides!.id
    expect(takeAction(s, CROWD, 'anunt', by, NOW, scopeOf(s, by)!).ok).toBe(true)
    expect(settleControl(s, NOW, { key: CROWD, scope: f60 })).toBe(0)
  })
})
