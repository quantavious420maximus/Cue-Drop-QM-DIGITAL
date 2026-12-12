import { beforeEach, describe, expect, it } from 'vitest'
import type { Store } from '../../src/domain/store'
import { createTwinYoga } from '../../src/twin/yoga'
import { freshStore, NOW, postOf } from './helpers'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>
type Out = { data?: Record<string, any>; errors?: { message: string }[] } // eslint-disable-line @typescript-eslint/no-explicit-any
async function run(query: string, variables: Record<string, unknown> = {}): Promise<Out> {
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
  return (await res.json()) as Out
}

beforeEach(() => {
  store = freshStore()
  yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null, null)
})

describe('mesaje prin GraphQL', () => {
  it('trimite, citește, predă și mută predarea, cap-coadă', async () => {
    const crowd = postOf(store, '47')
    const security = postOf(store, '46')
    const sent = await run('mutation($f: String!) { scena_sendMessage(fromPostId: $f, text: "Salut <b>echipă</b>", toDepartmentId: "dep-46", objectKind: "loc", objectId: "sector-1", mentions: []) }', { f: crowd.id })
    expect(sent.errors).toBeUndefined()
    expect(sent.data!.scena_sendMessage).toMatchObject({ ok: true, user_errors: [] })
    const threadId = sent.data!.scena_sendMessage.thread_id as string
    const detail = (await run('query($id: String!) { scena_thread(id: $id) }', { id: threadId })).data!.scena_thread
    expect(detail.messages[0].text).toBe('Salut <b>echipă</b>')
    expect(detail.thread).toMatchObject({ subject: expect.stringMatching(/^Loc: /), unread: 1 })
    // reading did not mark it read; the explicit read does
    expect((await run('query($id: String!) { scena_thread(id: $id) }', { id: threadId })).data!.scena_thread.thread.unread).toBe(1)
    expect((await run('mutation($id: String!) { scena_markThreadRead(threadId: $id) }', { id: threadId })).data!.scena_markThreadRead.ok).toBe(true)
    expect((await run('query($id: String!) { scena_thread(id: $id) }', { id: threadId })).data!.scena_thread.thread.unread).toBe(0)

    const h = (await run('mutation($f: String!) { scena_createHandoff(fromPostId: $f, toDepartmentId: "dep-46", subject: "Doi agenți", detail: "ora 22", due: "2026-11-26T18:00:00Z", objectKind: "loc", objectId: "sector-1") }', { f: crowd.id })).data!.scena_createHandoff
    expect(h.ok).toBe(true)
    const bad = (await run('mutation($id: String!, $by: String!) { scena_advanceHandoff(id: $id, step: "primeste", byPostId: $by) }', { id: h.handoff_id, by: crowd.id })).data!.scena_advanceHandoff
    expect(bad).toMatchObject({ ok: false, user_errors: [{ code: 'NOT_ENTITLED' }] })
    const good = (await run('mutation($id: String!, $by: String!) { scena_advanceHandoff(id: $id, step: "primeste", byPostId: $by) }', { id: h.handoff_id, by: security.id })).data!.scena_advanceHandoff
    expect(good).toMatchObject({ ok: true, status: 'primita' })
    const open = (await run('query { scena_handoffs(department: "dep-46") }')).data!.scena_handoffs
    expect(open.find((r: { id: string }) => r.id === h.handoff_id)).toMatchObject({ status: 'primita', direction: 'incoming' })
  })

  it('lista de destinatari e toate departamentele; un text de peste 2000 de caractere se refuză', async () => {
    expect((await run('query { scena_messageTargets }')).data!.scena_messageTargets).toHaveLength(84)
    const crowd = postOf(store, '47')
    const r = (await run('mutation($f: String!, $t: String!) { scena_sendMessage(fromPostId: $f, text: $t, toDepartmentId: "dep-46") }', { f: crowd.id, t: 'a'.repeat(2001) })).data!.scena_sendMessage
    expect(r).toMatchObject({ ok: false, user_errors: [{ code: 'TEXT_TOO_LONG' }] })
  })
})
