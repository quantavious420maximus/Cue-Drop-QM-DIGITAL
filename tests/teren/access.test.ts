import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OWNER, canView, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { clientSub, postSub } from '../../src/domain/acces/token'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { scopeForAccess, scopeGuard } from '../../src/domain/control/scope'
import type { Store } from '../../src/domain/store'
import { answerRequest, createRequests } from '../../src/domain/teren/dispatch'
import { heartbeat } from '../../src/domain/teren/presence'
import { issueLink, revokeLink } from '../../src/domain/teren/links'
import { terenState } from '../../src/domain/teren/state'
import { sendAnnouncement } from '../../src/domain/teren/announcements'
import { createTwinYoga } from '../../src/twin/yoga'
import { at, controlStore } from '../control/helpers'
import { checkInPost } from '../../src/twin/teren-http'
import { getTwinStore } from '../../src/twin/context'
import { MemorySink } from '../../src/domain/ingest/sink'
import { sha } from '../ingest/helpers'
import { setEventSink } from '../../src/twin/ingest-context'

const NOW = at(22, 14)
let store: Store
let yoga: ReturnType<typeof createTwinYoga>
type Out = { data?: Record<string, any>; errors?: { message: string }[] } // eslint-disable-line @typescript-eslint/no-explicit-any

async function run(access: Access, query: string, variables: Record<string, unknown> = {}): Promise<Out> {
  const body = JSON.stringify({ query, variables })
  const verdict = decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))
  if (!verdict.ok) return { errors: [{ message: `refuzat ${verdict.status}` }] }
  const res = await yoga.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body }), { access })
  return (await res.json()) as Out
}
const post = (id: string, linkId?: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id, linkId) } })
const posts = (n = 3) => [...store.posts.values()].filter((p) => p.level === 'executie' && p.department_id === 'dep-47').slice(0, n)

beforeEach(() => {
  store = controlStore()
  yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null, null)
})

describe('/eu: doar sesiunea unui post, doar pentru postul ei', () => {
  it('alte roluri nu deschid pagina și nu apelează operațiile', async () => {
    const q = 'query { scena_eu }'
    for (const role of ['client', 'artist', 'echipa'] as const) {
      const a: Access = { kind: 'role', claim: { role, sub: role === 'client' ? clientSub('x@y.ro') : '-' } }
      expect((await run(a, q)).errors).toBeDefined()
      expect(canView(store, a, { page: 'eu' }, new Date())).toBe(false)
    }
    expect(canView(store, post(posts()[0].id), { page: 'eu' }, new Date())).toBe(true)
    expect(canView(store, { kind: 'role', claim: { role: 'organizator', sub: '-' } }, { page: 'eu' }, new Date())).toBe(false)
    expect(roleAllowsPath({ role: 'post', sub: postSub(posts()[0].id) }, '/eu')).toBe(true)
    expect(roleAllowsPath({ role: 'client', sub: '-' }, '/eu')).toBe(false)
    // the owner has no post: the phone page answers nothing
    expect((await run(OWNER, q)).data!.scena_eu).toBeNull()
  })

  it('o cerere a altui post nu se poate răspunde, nici „ajuns” (IDOR pe id de cerere)', async () => {
    const [a, b] = posts()
    heartbeat(store, a.id, NOW)
    const [r] = createRequests(store, { people: [{ post_id: a.id, from_work_point_id: a.work_point_id }], to_work_point_id: 'sector-1', by_post_id: null, by_label: 'test' }, NOW)
    const bad = await run(post(b.id), 'mutation($id: String!) { scena_euAnswer(id: $id, answer: "primit") { ok user_errors { code } } }', { id: r.id })
    expect(bad.data!.scena_euAnswer.ok).toBe(false)
    expect(terenState(store).requests.find((x) => x.id === r.id)!.answer).toBeNull()
    const good = await run(post(a.id), 'mutation($id: String!) { scena_euAnswer(id: $id, answer: "primit") { ok } }', { id: r.id })
    expect(good.data!.scena_euAnswer.ok).toBe(true)
    // a post sees only its own request on its page
    const mineB = (await run(post(b.id), 'query { scena_eu }')).data!.scena_eu
    expect(mineB.now.kind).toBe('liber')
    const mineA = (await run(post(a.id), 'query { scena_eu }')).data!.scena_eu
    expect(mineA.now.kind).not.toBe('liber')
  })

  it('un refuz cu motiv: motivul nu ajunge în jurnal, textul e curățat', async () => {
    const [a] = posts()
    heartbeat(store, a.id, NOW)
    const [r] = createRequests(store, { people: [{ post_id: a.id, from_work_point_id: a.work_point_id }], to_work_point_id: 'sector-1', by_post_id: null, by_label: 'test' }, NOW)
    const out = await run(post(a.id), 'mutation($id: String!) { scena_euAnswer(id: $id, answer: "refuzat", reason: "alt", text: "ceva\u0007 privat PRIVAT") { ok } }', { id: r.id })
    expect(out.data!.scena_euAnswer.ok).toBe(true)
    expect(JSON.stringify(store.journal.all())).not.toMatch(/PRIVAT/)
    expect(answerRequest(store, a.id, r.id, { kind: 'primit' }, NOW).ok).toBe(false)
  })

  it('raport: locul din alt departament se refuză; postul vine din sesiune, nu din argument', async () => {
    const [a] = posts()
    const foreign = [...store.workPoints.values()].find((w) => !store.posts.get(a.id) || ![...store.posts.values()].some((p) => p.department_id === a.department_id && p.work_point_id === w.id))!
    const bad = await run(post(a.id), 'mutation($p: String) { scena_euReport(kind: "coada", placeId: $p, severity: 2) { ok user_errors { code } } }', { p: foreign.id })
    expect(bad.data!.scena_euReport.ok).toBe(false)
    const ok = await run(post(a.id), 'mutation { scena_euReport(kind: "incident", severity: 3, note: "<script>x</script>") { ok data } }')
    expect(ok.data!.scena_euReport.ok).toBe(true)
    expect(terenState(store).reports[0].by_post_id).toBe(a.id)
  })

  it('bătaia de inimă: a doua bătaie imediată nu scrie nimic', async () => {
    const [a] = posts()
    const first = await run(post(a.id), 'mutation { scena_euHeartbeat { ok data } }')
    expect(first.data!.scena_euHeartbeat.data.wrote).toBe(true)
    const second = await run(post(a.id), 'mutation { scena_euHeartbeat { ok data } }')
    expect(second.data!.scena_euHeartbeat.data.wrote).toBe(false)
  })

  it('valabilitatea unui link se judecă după ceasul primit, nu după cel al mașinii', () => {
    const [a] = posts()
    const made = issueLink(store, a.id, 'Organizator', new Date(NOW.getTime() + 3_600_000), NOW)
    if (!made.ok) throw new Error('link')
    const access = post(a.id, made.value.link.id)
    const inside = new Date(NOW.getTime() + 30 * 60_000)
    const past = new Date(NOW.getTime() + 61 * 60_000)
    expect(canView(store, access, { page: 'eu' }, inside)).toBe(true)
    expect(canView(store, access, { page: 'eu' }, past)).toBe(false)
    expect(scopeForAccess(store, access, inside)).not.toBeNull()
    expect(scopeForAccess(store, access, past)).toBeNull()
    expect(scopeGuard(store, access, past)).toBeNull()
  })

  it('un link revocat închide sesiunea la următoarea cerere', async () => {
    const [a] = posts()
    const made = issueLink(store, a.id, 'Organizator', new Date(Date.now() + 3_600_000), new Date())
    if (!made.ok) throw new Error('link')
    const access = post(a.id, made.value.link.id)
    expect((await run(access, 'query { scena_eu }')).data!.scena_eu.post.id).toBe(a.id)
    revokeLink(store, made.value.link.id, 'Organizator', NOW)
    expect(canView(store, access, { page: 'eu' }, NOW)).toBe(false)
    expect((await run(access, 'query { scena_eu }')).errors).toBeDefined()
  })
})

describe('anunțuri: doar organizatorul și proprietarul scriu; participanții citesc ce e valabil', () => {
  const send = 'mutation { scena_sendAnnouncement(title: "Apă", text: "Apă la bar 2", severity: "info", minutes: 30) { ok } }'
  it('niciun alt rol nu trimite', async () => {
    expect((await run({ kind: 'role', claim: { role: 'client', sub: clientSub('x@y.ro') } }, send)).errors).toBeDefined()
    expect((await run(post(posts()[0].id), send)).errors).toBeDefined()
    expect((await run({ kind: 'role', claim: { role: 'echipa', sub: '-' } }, send)).errors).toBeDefined()
    expect((await run({ kind: 'role', claim: { role: 'organizator', sub: '-' } }, send)).data!.scena_sendAnnouncement.ok).toBe(true)
    // a different text: the same one again within a minute is refused as a duplicate (UX-003, tests/ux/ux003-announcement.test.ts)
    expect((await run(OWNER, send.replace('Apă la bar 2', 'Apă la bar 3'))).data!.scena_sendAnnouncement.ok).toBe(true)
  })
  it('clientul citește anunțurile valabile, nu și numărătoarea organizatorului', async () => {
    sendAnnouncement(store, { title: 'Apă', text: 'La bar 2', target: 'all', severity: 'urgent', minutes: 15 }, { label: 'Organizator', post_id: null, via: 'ecran' }, NOW)
    const client: Access = { kind: 'role', claim: { role: 'client', sub: clientSub('x@y.ro') } }
    const out = await run(client, 'query { scena_announcements }')
    expect(out.data!.scena_announcements.list).toHaveLength(1)
    expect((await run(client, 'query { scena_announcementRows }')).errors).toBeDefined()
    // with somebody else's ticket the client is refused
    expect((await run(client, 'query { scena_announcements(barcode: "alt-bilet") }')).errors).toBeDefined()
  })
})

describe('pontaj „Sunt la post”: un staff_checkin prin ingestie, cu cheia serverului', () => {
  let sink: MemorySink
  beforeEach(() => {
    vi.stubEnv('SCENA_INGEST_KEYS', JSON.stringify({ teren: sha('cheie-teren-test') }))
    vi.stubEnv('SCENA_TEREN_KEY', 'cheie-teren-test')
    vi.stubEnv('SCENA_PERSIST', '0')
    vi.stubEnv('SCENA_STORE', '')
    sink = new MemorySink()
    setEventSink(sink)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    setEventSink(null)
  })
  it('trimite evenimentul în numele postului, apare în agregate, a doua apăsare în același minut e refuzată', async () => {
    const s = getTwinStore()
    const p = [...s.posts.values()].find((x) => x.level === 'executie')!
    const now = new Date()
    const r = await checkInPost(p.id, now)
    expect(r.ok).toBe(true)
    const rows = await sink.minutes({ fromMs: now.getTime() - 120_000, toMs: now.getTime() + 120_000, series: ['staff_checkin'] })
    expect(rows.reduce((n, x) => n + x.count, 0)).toBe(1)
    expect(rows[0].ref).toBe(p.work_point_id)
    expect(await checkInPost(p.id, new Date(now.getTime() + 5_000))).toMatchObject({ ok: false, errors: [{ code: 'TOO_SOON' }] })
  })
  it('fără cheie în producție pontajul nu merge', async () => {
    vi.stubEnv('SCENA_TEREN_KEY', '')
    const r = await checkInPost('x', new Date(), { NODE_ENV: 'production' })
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'NOT_CONFIGURED' }] })
  })
})
