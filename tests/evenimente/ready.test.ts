import { describe, expect, it } from 'vitest'
import { inviteAllWaiting } from '../../src/domain/evenimente/invite-all'
import { readiness, readinessCsv } from '../../src/domain/evenimente/ready'
import { sampleCsv } from '../../src/domain/evenimente/sample'
import { addPerson, commitImport } from '../../src/domain/oameni/import'
import { acceptInvitation, inviteToPost, LINK_ROOM } from '../../src/domain/oameni/invitations'
import { postSub } from '../../src/domain/acces/token'
import { claimLive, issueLink, linkRoom, EVENT_LINK_ROOM } from '../../src/domain/teren/links'
import { terenState } from '../../src/domain/teren/state'
import { revokePerson } from '../../src/domain/oameni/people'
import { oameniState, patchOameni } from '../../src/domain/oameni/state'
import { headOf as head } from '../../src/domain/structura/builder/model'
import { NOW, scopeOf, withEvent } from './helpers'


describe('„Gata de lucru”: lista a ceea ce lipsește', () => {
  it('un eveniment fără structură nu e gata și nu are nimic de numărat', () => {
    const { view } = withEvent(null)
    const r = readiness(view, NOW)
    expect(r).toMatchObject({ posts_total: 0, posts_empty: 0, people_total: 0, ready: false })
  })
  it('la început toate posturile sunt goale și fiecare departament activ e fără șef', () => {
    const { view } = withEvent('conferinta')
    const r = readiness(view, NOW)
    expect(r.posts_total).toBe(view.posts.size)
    expect(r.posts_empty).toBe(view.posts.size)
    expect(r.people_total).toBe(0)
    expect(r.not_entered).toEqual([])
    expect(r.departments_without_head.length).toBe([...view.departments.values()].filter((d) => d.enabled).length)
    expect(r.departments_without_head.every((d) => d.head_post_id !== null)).toBe(true)
    expect(r.ready).toBe(false)
    expect(r.by_department.reduce((n, d) => n + d.empty, 0)).toBeLessThanOrEqual(r.posts_empty)
  })
  it('lista de posturi goale e tăiată la plafon, dar numărul e întreg', () => {
    const { view } = withEvent('festival-20k')
    const r = readiness(view, NOW, 10)
    expect(r.empty_posts).toHaveLength(10)
    expect(r.posts_empty).toBe(view.posts.size)
  })
  it('un șef pus pe post scoate departamentul din lista „fără șef” și postul din cele goale', () => {
    const { view } = withEvent()
    const dep = [...view.departments.values()][0]
    const headPost = head(view.posts, dep.id)!
    const before = readiness(view, NOW)
    addPerson(view, scopeOf(view), { name: 'Șefa Test', post: headPost.id }, NOW)
    const after = readiness(view, NOW)
    expect(after.departments_without_head.map((d) => d.department_id)).not.toContain(dep.id)
    expect(after.departments_without_head.length).toBe(before.departments_without_head.length - 1)
    expect(after.posts_empty).toBe(before.posts_empty - 1)
  })
  it('cine nu a intrat încă: fără post, pe post fără invitație, invitat; apoi intră', () => {
    const { view } = withEvent()
    const [a, b, c] = [...view.posts.values()].filter((p) => p.level === 'executie')
    const scope = scopeOf(view)
    addPerson(view, scope, { name: 'Fără Post' }, NOW)
    const pe = addPerson(view, scope, { name: 'Pe Post', post: a.id }, NOW)
    const inv = addPerson(view, scope, { name: 'Invitat', post: b.id }, NOW)
    const act = addPerson(view, scope, { name: 'Activ', post: c.id }, NOW)
    if (!pe.ok || !inv.ok || !act.ok) throw new Error('oameni')
    const i1 = inviteToPost(view, scope, inv.value.id, 24, NOW)
    const i2 = inviteToPost(view, scope, act.value.id, 24, NOW)
    if (!i1.ok || !i2.ok) throw new Error('invitații')
    let r = readiness(view, NOW)
    expect(Object.fromEntries(r.not_entered.map((w) => [w.name, w.state]))).toEqual({ 'Fără Post': 'fara_post', 'Pe Post': 'pe_post', Invitat: 'invitat', Activ: 'invitat' })
    expect(r.people_active).toBe(0)
    acceptInvitation(view, i2.value.link.id, NOW)
    r = readiness(view, NOW)
    expect(r.not_entered.map((w) => w.name).sort()).toEqual(['Fără Post', 'Invitat', 'Pe Post'])
    expect(r.people_active).toBe(1)
  })
  it('o invitație expirată pune omul înapoi „pe post”; un om revocat nu mai e în listă', () => {
    const { view } = withEvent()
    const scope = scopeOf(view)
    const post = [...view.posts.values()].find((p) => p.level === 'executie')!
    const p = addPerson(view, scope, { name: 'Ana', post: post.id }, NOW)
    if (!p.ok) throw new Error('om')
    inviteToPost(view, scope, p.value.id, 1, NOW)
    const late = new Date(NOW.getTime() + 2 * 3_600_000)
    expect(readiness(view, late).not_entered[0].state).toBe('pe_post')
    revokePerson(view, scope, p.value.id, late)
    const r = readiness(view, late)
    expect(r.not_entered).toEqual([])
    expect(r.people_total).toBe(0)
  })
  it('șefii tuturor departamentelor, intrați, fac evenimentul „gata de lucru”, chiar dacă mai sunt posturi goale', () => {
    const { view } = withEvent('conferinta')
    const scope = scopeOf(view)
    const imported = commitImport(view, scope, sampleCsv(view), NOW)
    expect(imported.ok && imported.value.skipped).toBe(1)
    let r = readiness(view, NOW)
    expect(r.departments_without_head).toEqual([])
    expect(r.ready).toBe(false) // they are on their posts, but nobody has entered yet
    const sent = inviteAllWaiting(view, scope, 24, NOW)
    expect(sent.refused).toBe(0)
    expect(sent.sent).toBe(r.people_total)
    for (const i of oameniState(view).invitations) acceptInvitation(view, i.link_id, NOW)
    r = readiness(view, NOW)
    expect(r).toMatchObject({ not_entered: [], departments_without_head: [], ready: true, complete: false })
    expect(r.posts_empty).toBeGreaterThan(0)
  })
  it('„complet” cere și ca nicio funcție să nu mai fie goală', () => {
    const { view } = withEvent('conferinta')
    const scope = scopeOf(view)
    const rows = [...view.posts.values()].map((p, i) => `Om ${i + 1},om${i + 1}@exemplu.test,${p.id}`)
    expect(commitImport(view, scope, `nume,e-mail,cod post\n${rows.join('\n')}`, NOW).ok).toBe(true)
    // every person came in: the invitations are written as taken up (the invitations of the whole event are tested above)
    const state = oameniState(view)
    patchOameni(view, {
      invitations: state.people.map((p, i) => ({ id: `inv-${i}`, person_id: p.id, post_id: p.post_id as string, link_id: `ev1-link-${i}`, issued_by: 'organizator', issued_at: NOW.toISOString(), expires_at: new Date(NOW.getTime() + 3_600_000).toISOString(), accepted_at: NOW.toISOString(), revoked_at: null, revoked_by: null, revoke_reason: null })),
    })
    expect(readiness(view, NOW)).toMatchObject({ posts_empty: 0, ready: true, complete: true })
  })
  it('cel mai mare șablon încape într-un eveniment: toți cei 959 de oameni primesc invitație, fiecare cu linkul lui viu', () => {
    const { view, real, event } = withEvent('festival-100k')
    const scope = scopeOf(view)
    const posts = [...view.posts.values()]
    expect(posts.length).toBeLessThanOrEqual(EVENT_LINK_ROOM)
    for (let from = 0; from < posts.length; from += 400) {
      const rows = posts.slice(from, from + 400).map((p, i) => `Om ${from + i + 1},om${from + i + 1}@exemplu.test,${p.id}`)
      expect(commitImport(view, scope, `nume,e-mail,cod post\n${rows.join('\n')}`, NOW).ok).toBe(true)
    }
    const sent = inviteAllWaiting(view, scope, 24, NOW)
    expect(sent).toMatchObject({ sent: posts.length, refused: 0, reasons: {} })
    const live = terenState(view).links.filter((l) => Date.parse(l.expires_at) > NOW.getTime())
    expect(live).toHaveLength(posts.length)
    // every person's link opens: none was dropped from the list to make room
    const state = oameniState(view)
    for (const inv of state.invitations) expect(claimLive(view, { role: 'post', sub: postSub(inv.post_id, inv.link_id) }, NOW), inv.link_id).toBe(true)
    // the weight of the event in the one-row store, said in the report: a full event (1.9 MB measured) stays under two and a half megabytes
    expect(JSON.stringify(real.evenimente.get(event.id)).length + JSON.stringify(real.journal.all().filter((e) => e.subject.startsWith(`${event.id}:`))).length).toBeLessThan(2_500_000)
  })
  it('peste limita unui eveniment, invitațiile în plus sunt refuzate cu motiv, nu pierdute pe tăcute; demoul păstrează 200', () => {
    const { view } = withEvent('festival-100k')
    const scope = scopeOf(view)
    const posts = [...view.posts.values()]
    for (let i = 0; i < EVENT_LINK_ROOM; i++) issueLink(view, posts[i % posts.length].id, 'organizator', new Date(NOW.getTime() + 3_600_000), NOW)
    const rows = [`Om,om@exemplu.test,${posts[0].id}`]
    commitImport(view, scope, `nume,e-mail,cod post\n${rows.join('\n')}`, NOW)
    expect(inviteAllWaiting(view, scope, 24, NOW)).toMatchObject({ sent: 0, refused: 1, reasons: { TOO_MANY_LINKS: 1 } })
    expect(terenState(view).links).toHaveLength(EVENT_LINK_ROOM)
    expect(linkRoom(view)).toBe(EVENT_LINK_ROOM)
    expect(linkRoom(withEvent('conferinta').real)).toBe(LINK_ROOM)
    expect(LINK_ROOM).toBe(200)
  })
  it('exportul are toate rândurile, nu doar ce arată pagina', () => {
    const { view } = withEvent('festival-20k')
    const file = readinessCsv(view, NOW)
    const lines = file.body.split('\r\n').filter(Boolean)
    const r = readiness(view, NOW, 0)
    expect(lines.length - 1).toBe(r.posts_empty + r.departments_without_head.length + r.not_entered.length)
    expect(file.filename).toBe('scena-gata-de-lucru.csv')
  })
})

describe('invitațiile în bloc', () => {
  it('invită doar pe cei de pe post fără invitație, o singură dată', () => {
    const { view } = withEvent()
    const scope = scopeOf(view)
    const posts = [...view.posts.values()].filter((p) => p.level === 'executie')
    addPerson(view, scope, { name: 'Unu', post: posts[0].id }, NOW)
    addPerson(view, scope, { name: 'Doi', post: posts[1].id }, NOW)
    addPerson(view, scope, { name: 'Fără post' }, NOW)
    expect(inviteAllWaiting(view, scope, 24, NOW)).toMatchObject({ sent: 2, refused: 0 })
    expect(inviteAllWaiting(view, scope, 24, NOW)).toMatchObject({ sent: 0, refused: 0 })
    expect(oameniState(view).invitations).toHaveLength(2)
  })
})

describe('exemplul pentru pasul cu oamenii', () => {
  it('are șefii primelor departamente și un rând greșit, iar previzualizarea le arată pe amândouă', () => {
    const { view } = withEvent('festival-20k')
    const csv = sampleCsv(view)
    expect(csv.split('\n').length).toBeGreaterThan(5)
    const r = commitImport(view, scopeOf(view), csv, NOW)
    expect(r.ok && r.value.skipped).toBe(1)
    expect(r.ok && r.value.added).toBeGreaterThan(3)
  })
  it('fără structură nu are ce arăta', () => {
    expect(sampleCsv(withEvent(null).view)).toBe('')
  })
})
