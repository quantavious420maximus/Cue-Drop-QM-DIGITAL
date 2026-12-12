import { describe, expect, it } from 'vitest'
import { linkIdOf, postIdOf, postSub } from '../../src/domain/acces/token'
import { issuesAt } from '../../src/domain/control/issues'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { announcementRows, announcementsFor, noteShown, sendAnnouncement } from '../../src/domain/teren/announcements'
import { claimLive, issueLink, linkRows, revokeLink } from '../../src/domain/teren/links'
import { euView } from '../../src/domain/teren/eu'
import { fileReport, reportablePlaces } from '../../src/domain/teren/reports'
import { terenState } from '../../src/domain/teren/state'
import { at, controlStore } from '../control/helpers'
import { decisionsOf } from '../../src/domain/structura/decisions'
import { threadList } from '../../src/domain/mesaje/views'

const NOW = at(22, 14)
const min = (n: number) => new Date(NOW.getTime() + n * 60_000)

function aPost(store: ReturnType<typeof controlStore>) {
  return [...store.posts.values()].filter((p) => p.level === 'executie' && p.department_id === 'dep-47').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
}

describe('raport din teren', () => {
  it('devine o problemă observată de postul care a raportat, cu lanțul obișnuit', () => {
    const store = controlStore()
    const p = aPost(store)
    const r = fileReport(store, p.id, { kind: 'coada', severity: 2, note: 'Coadă lungă la <b>bar</b>' }, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const issue = issuesAt(store, NOW).find((i) => i.kind === 'raport_coada')!
    expect(issue.chain.noticed_by?.id).toBe(p.id)
    expect(issue.chain.decides).not.toBeNull()
    expect(issue.severity).toBe(2)
    expect(issue.report?.note).toBe('Coadă lungă la <b>bar</b>') // data, escaped on render
  })
  it('același tip la același loc în 5 minute: +1 confirmare, nu o problemă nouă', () => {
    const store = controlStore()
    const [a, b] = [...store.posts.values()].filter((p) => p.work_point_id === aPost(store).work_point_id && p.level === 'executie')
    expect(fileReport(store, a.id, { kind: 'stoc', severity: 1 }, NOW).ok).toBe(true)
    const second = fileReport(store, b.id, { kind: 'stoc', severity: 3 }, min(3))
    if (!second.ok) throw new Error(second.errors[0].message)
    expect(second.value.merged).toBe(true)
    expect(second.value.report.confirmations).toBe(1)
    expect(terenState(store).reports).toHaveLength(1)
    expect(issuesAt(store, min(4)).filter((i) => i.kind === 'raport_stoc')).toHaveLength(1)
    // after five quiet minutes it is a new report
    expect(fileReport(store, a.id, { kind: 'stoc', severity: 1 }, min(10)).ok && terenState(store).reports).toHaveLength(2)
  })
  it('„Am nevoie de ajutor” e mereu gravitatea 3 și anunță șeful și biroul Event Control', () => {
    const store = controlStore()
    const p = aPost(store)
    const before = threadList(store, ALL_SCOPE).ok ? 0 : 0
    void before
    const threads = store.threads.size
    const r = fileReport(store, p.id, { kind: 'ajutor', severity: 1 }, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.report.severity).toBe(3)
    expect(store.threads.size).toBeGreaterThan(threads)
  })
  it('nota: cel mult 280, text simplu; nu ajunge în jurnal', () => {
    const store = controlStore()
    const p = aPost(store)
    expect(fileReport(store, p.id, { kind: 'incident', severity: 2, note: 'x'.repeat(281) }, NOW)).toMatchObject({ ok: false })
    expect(fileReport(store, p.id, { kind: 'incident', severity: 2, note: 'x'.repeat(280) }, NOW).ok).toBe(true)
    const sec = fileReport(store, aPost(store).id, { kind: 'coada', severity: 1, note: 'NOTA-SECRETA' }, NOW)
    expect(sec.ok).toBe(true)
    expect(JSON.stringify(store.journal.all())).not.toContain('NOTA-SECRETA')
  })
  it('locul trebuie să fie din departamentul postului (IDOR) și gravitatea una din trei', () => {
    const store = controlStore()
    const p = aPost(store)
    const mine = reportablePlaces(store, p.id)
    const foreign = [...store.workPoints.values()].find((w) => !mine.includes(w.id))!
    expect(fileReport(store, p.id, { kind: 'coada', place_id: foreign.id, severity: 1 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NEAUTORIZAT' }] })
    expect(fileReport(store, p.id, { kind: 'coada', severity: 7 }, NOW)).toMatchObject({ ok: false })
    expect(fileReport(store, p.id, { kind: 'inventat', severity: 1 }, NOW)).toMatchObject({ ok: false })
  })
  it('limită pe post: nu mai mult de 5 rapoarte în 10 minute', () => {
    const store = controlStore()
    const p = aPost(store)
    const places = reportablePlaces(store, p.id)
    const kinds = ['coada', 'stoc', 'incident'] as const
    let refused = 0
    for (let i = 0; i < 8; i++) {
      const r = fileReport(store, p.id, { kind: kinds[i % 3], place_id: places[i % places.length], severity: 1 }, new Date(NOW.getTime() + i * 1000))
      if (!r.ok && r.errors[0].code === 'RATE_LIMITED') refused++
    }
    expect(refused).toBeGreaterThan(0)
  })
})

describe('anunțuri către participanți', () => {
  const base = { title: 'Apă gratis', text: 'La barul 2 se dă apă.', target: 'all', severity: 'info', minutes: 30 }
  it('se înregistrează ca decizie, cu cine l-a trimis; valabil 30 de minute', () => {
    const store = controlStore()
    const r = sendAnnouncement(store, base, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.decision_id).not.toBeNull()
    expect(decisionsOf(store).some((d) => d.id === r.value.decision_id && (d.why ?? '').includes('Organizator'))).toBe(true)
    expect(announcementsFor(store, null, min(29)).list).toHaveLength(1)
    expect(announcementsFor(store, null, min(31)).list).toHaveLength(0)
  })
  it('validează titlul (60), textul (240), gravitatea și valabilitatea', () => {
    const store = controlStore()
    const by = { label: 'Organizator', post_id: null, via: 'ecran' as const }
    expect(sendAnnouncement(store, { ...base, title: 'x'.repeat(61) }, by, NOW).ok).toBe(false)
    expect(sendAnnouncement(store, { ...base, text: 'x'.repeat(241) }, by, NOW).ok).toBe(false)
    expect(sendAnnouncement(store, { ...base, severity: 'grav' }, by, NOW).ok).toBe(false)
    expect(sendAnnouncement(store, { ...base, minutes: 20 }, by, NOW).ok).toBe(false)
    expect(sendAnnouncement(store, { ...base, target: 'nicăieri' }, by, NOW).ok).toBe(false)
    expect(sendAnnouncement(store, { ...base, title: 'x'.repeat(60), text: 'x'.repeat(240), target: 'sector-1', minutes: 60, severity: 'urgent' }, by, NOW).ok).toBe(true)
  })
  it('un anunț pe zonă apare în listă pentru oricine, ca „vizat” doar pentru cei din zonă cu locația pornită', () => {
    const store = controlStore()
    sendAnnouncement(store, { ...base, target: 'sector-1' }, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW)
    const anon = announcementsFor(store, null, min(1))
    expect(anon.list).toHaveLength(1)
    expect(anon.list[0].targeted).toBe(false)
    expect(anon.banner).toHaveLength(0)
    const all = sendAnnouncement(store, base, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW)
    expect(all.ok).toBe(true)
    expect(announcementsFor(store, null, min(1)).banner).toHaveLength(1)
  })
  it('organizatorul vede doar numărul de sesiuni, nu cine', () => {
    const store = controlStore()
    const r = sendAnnouncement(store, base, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW)
    if (!r.ok) throw new Error('x')
    expect(noteShown(store, r.value.id, min(1))).toBe(true)
    expect(noteShown(store, r.value.id, min(2))).toBe(true)
    expect(noteShown(store, r.value.id, min(40))).toBe(false)
    const row = announcementRows(store, min(3))[0]
    expect(row.shown).toBe(2)
    expect(Object.keys(row)).not.toContain('sessions')
  })
})

describe('linkuri de post: emitere, listă, revocare', () => {
  it('o sesiune venită printr-un link se oprește la revocare și la expirare', () => {
    const store = controlStore()
    const p = aPost(store)
    const made = issueLink(store, p.id, 'Organizator', min(60), NOW)
    if (!made.ok) throw new Error(made.errors[0].message)
    const claim = { role: 'post' as const, sub: made.value.sub }
    expect(postIdOf(claim)).toBe(p.id)
    expect(linkIdOf(claim)).toBe(made.value.link.id)
    expect(claimLive(store, claim, min(10))).toBe(true)
    expect(claimLive(store, claim, min(61))).toBe(false)
    expect(scopeOf(store, p.id)).not.toBeNull()
    expect(linkRows(store, () => true, min(10))[0].active).toBe(true)
    expect(revokeLink(store, made.value.link.id, 'Organizator', min(11)).ok).toBe(true)
    expect(claimLive(store, claim, min(12))).toBe(false)
    expect(linkRows(store, () => true, min(12))[0].active).toBe(false)
    // a code of a post without a link is not on the list and is not affected
    expect(claimLive(store, { role: 'post', sub: postSub(p.id) }, min(12))).toBe(true)
    // a link id that was never issued opens nothing
    expect(claimLive(store, { role: 'post', sub: postSub(p.id, 'link-9999') }, min(1))).toBe(false)
  })
  it('refuză un post inexistent și o expirare nefirească', () => {
    const store = controlStore()
    expect(issueLink(store, 'nu-exista', 'x', min(60), NOW).ok).toBe(false)
    expect(issueLink(store, aPost(store).id, 'x', min(0), NOW).ok).toBe(false)
    expect(issueLink(store, aPost(store).id, 'x', min(60 * 72), NOW).ok).toBe(false)
  })
})

describe('pagina de telefon: un post vede doar ale lui', () => {
  it('euView nu cunoaște alt post și nu scrie nimic', () => {
    const store = controlStore()
    const p = aPost(store)
    const v = euView(store, p.id, NOW)!
    expect(v.post.id).toBe(p.id)
    expect(v.now.kind).toBe('liber')
    expect(v.can_checkin).toBe(true)
    expect(euView(store, 'nu-exista', NOW)).toBeNull()
    expect(v.report.places.every((x) => reportablePlaces(store, p.id).includes(x.id))).toBe(true)
  })
})
