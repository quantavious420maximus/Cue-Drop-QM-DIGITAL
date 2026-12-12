import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { postSub } from '../../src/domain/acces/token'
import { scopeGuard } from '../../src/domain/control/scope'
import { sendMessageToDepartment } from '../../src/domain/mesaje/messages'
import { MessageText } from '../../src/components/mesaje/message-text'
import { createMesajeResolvers } from '../../src/twin/mesaje-resolvers'
import { ALL_SCOPE, freshStore, NOW, postOf } from './helpers'

const store = freshStore()
const crowd = postOf(store, '47')
const security = postOf(store, '46')
const medical = postOf(store, '49')
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const role = (r: 'client' | 'artist' | 'echipa' | 'organizator'): Access => ({ kind: 'role', claim: { role: r, sub: '-' } })
const run = (access: Access, query: string, variables: Record<string, unknown> = {}) => decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))

const opened = sendMessageToDepartment(store, ALL_SCOPE, { from_post_id: crowd.id, department_id: 'dep-46', text: 'Aveți oameni liberi?' }, NOW)
if (!opened.ok) throw new Error('setup')
const mine = opened.value.thread.id
const foreign = [...store.threads.values()].find((t) => !t.department_ids.includes('dep-49') && !t.post_ids.some((p) => store.posts.get(p)?.department_id === 'dep-49'))!.id

const THREADS = 'query($box: String, $boxId: String) { scena_threads(box: $box, boxId: $boxId) }'
const THREAD = 'query($id: String!) { scena_thread(id: $id) }'
const SEND = 'mutation($from: String!, $text: String!, $thread: String, $to: String) { scena_sendMessage(fromPostId: $from, text: $text, threadId: $thread, toDepartmentId: $to) }'
const READ = 'mutation($id: String!) { scena_markThreadRead(threadId: $id) }'
const HANDOFFS = 'query($d: String!) { scena_handoffs(department: $d) }'
const HANDOFF = 'mutation($from: String!) { scena_createHandoff(fromPostId: $from, toDepartmentId: "dep-46", subject: "x", due: "2026-11-26T18:00:00Z") }'
const ADVANCE = 'mutation($id: String!, $by: String!) { scena_advanceHandoff(id: $id, step: "primeste", byPostId: $by) }'

describe('matricea de acces pentru mesaje', () => {
  it('clientul, artistul și echipa nu le pot apela; organizatorul și proprietarul da', () => {
    for (const r of ['client', 'artist', 'echipa'] as const) {
      expect(run(role(r), THREADS).ok, r).toBe(false)
      expect(run(role(r), SEND, { from: crowd.id, text: 'x', to: 'dep-46' }).ok, r).toBe(false)
    }
    expect(run(role('organizator'), THREADS).ok).toBe(true)
    expect(run({ kind: 'owner' }, THREAD, { id: mine }).ok).toBe(true)
    expect(decideOperation(null, { query: THREADS }, () => false).ok).toBe(false)
  })

  it('un post își citește firul și îl refuză pe al altora, deja în matrice', () => {
    expect(run(asPost(security.id), THREAD, { id: mine }).ok).toBe(true)
    expect(run(asPost(medical.id), THREAD, { id: mine }).ok).toBe(false)
    expect(run(asPost(medical.id), THREAD, { id: foreign }).ok).toBe(false)
    expect(run(asPost(medical.id), READ, { id: mine }).ok).toBe(false)
    expect(run(asPost(security.id), READ, { id: mine }).ok).toBe(true)
    expect(run(asPost(medical.id), THREAD, { id: 'fir-9999' }).ok).toBe(false)
  })

  it('o cutie se deschide doar dacă e a ta; scrierea e doar în numele postului din sesiune', () => {
    expect(run(asPost(medical.id), THREADS, { box: 'department', boxId: 'dep-46' }).ok).toBe(false)
    expect(run(asPost(medical.id), THREADS, { box: 'department', boxId: 'dep-49' }).ok).toBe(true)
    expect(run(asPost(medical.id), THREADS, { box: 'post', boxId: crowd.id }).ok).toBe(false)
    expect(run(asPost(medical.id), THREADS).ok).toBe(true)
    expect(run(asPost(medical.id), SEND, { from: crowd.id, text: 'x', to: 'dep-46' }).ok).toBe(false)
    expect(run(asPost(medical.id), SEND, { from: medical.id, text: 'x', to: 'dep-46' }).ok).toBe(true)
    expect(run(asPost(medical.id), SEND, { from: medical.id, text: 'x', thread: mine }).ok).toBe(false)
    expect(run(asPost(medical.id), HANDOFFS, { d: 'dep-46' }).ok).toBe(false)
    expect(run(asPost(security.id), HANDOFFS, { d: 'dep-46' }).ok).toBe(true)
    expect(run(asPost(medical.id), HANDOFF, { from: crowd.id }).ok).toBe(false)
    expect(run(asPost(medical.id), HANDOFF, { from: medical.id }).ok).toBe(true)
  })

  it('o predare o mută doar un post din departamentul primitor, în numele lui', () => {
    const handoff = [...store.handoffs.values()].find((h) => h.to_department_id === 'dep-46' && h.status === 'trimisa') ?? [...store.handoffs.values()][0]
    expect(run(asPost(handoff.to_department_id ? postOf(store, handoff.to_department_id.slice(4)).id : security.id), ADVANCE, { id: handoff.id, by: postOf(store, (handoff.to_department_id ?? 'dep-46').slice(4)).id }).ok).toBe(true)
    expect(run(asPost(medical.id), ADVANCE, { id: handoff.id, by: medical.id }).ok).toBe(handoff.to_department_id === 'dep-49' || handoff.from_department_id === 'dep-49')
    expect(run(asPost(medical.id), ADVANCE, { id: handoff.id, by: crowd.id }).ok).toBe(false)
  })
})

describe('rezolvatorii taie răspunsul la sesiune, ca matricea', () => {
  const resolvers = createMesajeResolvers(store, () => NOW)
  const ctx = (access: Access) => ({ access })
  type Out = { ok: boolean; threads?: { id: string }[]; messages?: unknown[]; user_errors: { code: string }[] }
  const threads = (access: Access) => resolvers.Query.scena_threads(null, {}, ctx(access)) as Out

  it('un post primește doar firele lui; organizatorul pe toate', () => {
    const ids = (o: Out) => new Set((o.threads ?? []).map((t) => t.id))
    expect(ids(threads(asPost(security.id))).has(mine)).toBe(true)
    expect(ids(threads(asPost(medical.id))).has(mine)).toBe(false)
    expect(ids(threads(role('organizator'))).size).toBe(store.threads.size)
    expect(threads({ kind: 'owner' }).threads!.length).toBe(store.threads.size)
  })

  it('un fir străin dă „nu există”, nu o scurgere', () => {
    const out = resolvers.Query.scena_thread(null, { id: mine }, ctx(asPost(medical.id))) as Out
    expect(out).toMatchObject({ ok: false, user_errors: [{ code: 'THREAD_NOT_FOUND' }] })
    expect(JSON.stringify(out)).not.toContain('Aveți oameni liberi')
  })

  it('o cutie străină e refuzată și în rezolvator', () => {
    const out = resolvers.Query.scena_threads(null, { box: 'department', boxId: 'dep-46' }, ctx(asPost(medical.id))) as Out
    expect(out.ok).toBe(false)
  })

  it('clientul nu primește nimic chiar dacă ar ajunge la rezolvator', () => {
    expect(threads(role('client'))).toMatchObject({ ok: false, threads: [] })
  })
})

describe('afișarea: textul se pune ca text, nu ca HTML', () => {
  const payload = '<script>alert("x")</script> <img src=x onerror=alert(1)> [click](javascript:alert(1)) https://rau.example.test/a?b=1 **gros** `cod`'
  const html = renderToStaticMarkup(createElement(MessageText, { text: payload }))

  it('o etichetă de script rămâne caractere vizibile, scăpate', () => {
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('nu se interpretează markdown și nu se leagă adresele', () => {
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('href=')
    expect(html).not.toContain('<strong')
    expect(html).not.toContain('<code')
    expect(html).toContain('**gros**')
    expect(html).toContain('[click](javascript:alert(1))')
    expect(html).toContain('https://rau.example.test/a?b=1')
  })

  it('rândurile noi se păstrează, tot ca text', () => {
    expect(renderToStaticMarkup(createElement(MessageText, { text: 'unu\ndoi' }))).toContain('unu\ndoi')
  })
})
