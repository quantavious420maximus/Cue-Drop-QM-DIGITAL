import { describe, expect, it } from 'vitest'
import { controlView } from '../../src/domain/control/view'
import { sendMessageToDepartment } from '../../src/domain/mesaje/messages'
import { markAllRead, markThreadRead, unreadFor } from '../../src/domain/mesaje/seen'
import { messagingView, threadDetail, threadList } from '../../src/domain/mesaje/views'
import { countedStore } from '../control/helpers'
import { ALL_SCOPE, NOW, postOf, scopeFor } from './helpers'

describe('necitite: derivate din „ultima citire” a sesiunii, scrisă doar la deschidere', () => {
  it('interogarea periodică nu scrie nimic: vederea de control, lista de fire, firul, contorul', () => {
    const { store, changes, reset } = countedStore()
    const crowd = postOf(store, '47')
    reset()
    for (let i = 0; i < 5; i++) {
      controlView(store, new Date(NOW.getTime() + i * 3000), ALL_SCOPE, null)
      controlView(store, NOW, scopeFor(store, crowd.id), crowd.id)
      messagingView(store, ALL_SCOPE)
      threadList(store, scopeFor(store, crowd.id))
      const first = [...store.threads.values()].find((t) => t.post_ids.includes(crowd.id) || t.department_ids.includes('dep-47'))!
      threadDetail(store, scopeFor(store, crowd.id), first.id)
      unreadFor(store, scopeFor(store, crowd.id))
    }
    expect(changes()).toBe(0)
  })

  it('vederea de control poartă contorul și predările, tăiate la sesiune', () => {
    const { store } = countedStore()
    const crowd = postOf(store, '47')
    const security = postOf(store, '46')
    const all = controlView(store, NOW, ALL_SCOPE, null).messaging
    expect(all.threads).toBe(store.threads.size)
    expect(all.unread).toBe(store.messages.size)
    const mine = controlView(store, NOW, scopeFor(store, crowd.id), crowd.id).messaging
    expect(mine.threads).toBeLessThan(all.threads)
    expect(mine.unread).toBeGreaterThan(0)
    expect(mine.handoffs.every((h) => h.from.department === 'Crowd management' || h.to === 'Crowd management' || h.to_post?.department === 'Crowd management')).toBe(true)
    expect(mine.act_as?.post_id).toBe(crowd.id)
    expect(controlView(store, NOW, scopeFor(store, security.id), security.id).messaging.handoffs.length).toBeGreaterThan(0)
  })

  it('mesajele proprii nu se numără ca necitite, ale altora da; citirea e doar a celui care a deschis', () => {
    const { store, changes, reset } = countedStore()
    const crowd = postOf(store, '47')
    const security = postOf(store, '46')
    const sent = sendMessageToDepartment(store, scopeFor(store, crowd.id), { from_post_id: crowd.id, department_id: 'dep-46', text: 'Aveți oameni?' }, NOW)
    if (!sent.ok) throw new Error('setup')
    const id = sent.value.thread.id
    const unreadOf = (postId: string) => threadList(store, scopeFor(store, postId)).ok && (threadList(store, scopeFor(store, postId)) as { ok: true; value: { id: string; unread: number }[] }).value.find((t) => t.id === id)!.unread
    expect(unreadOf(crowd.id)).toBe(0)
    expect(unreadOf(security.id)).toBe(1)
    reset()
    expect(markThreadRead(store, scopeFor(store, security.id), id).ok).toBe(true)
    // it wrote one record, of that reader only
    expect([...store.msgSeen.values()].map((r) => r.key)).toContain(`post:${security.id}`)
    expect(changes()).toBeGreaterThan(0)
    expect(unreadOf(security.id)).toBe(0)
    // a new reply is unread again for the other side, not for the reader who just opened
    const reply = sendMessageToDepartment(store, scopeFor(store, security.id), { from_post_id: security.id, department_id: 'dep-47', text: 'Da' }, NOW)
    expect(reply.ok).toBe(true)
    expect(unreadFor(store, scopeFor(store, crowd.id))).toBeGreaterThan(0)
  })

  it('o a doua deschidere a aceluiași fir nu scrie nimic; „toate citite” scrie o dată', () => {
    const { store, changes, reset } = countedStore()
    const security = postOf(store, '46')
    const scope = scopeFor(store, security.id)
    const first = [...store.threads.values()].find((t) => t.department_ids.includes('dep-46'))!
    expect(markThreadRead(store, scope, first.id).ok).toBe(true)
    reset()
    expect(markThreadRead(store, scope, first.id).ok).toBe(true)
    expect(changes()).toBe(0)
    expect(unreadFor(store, scope)).toBeGreaterThan(0)
    expect(markAllRead(store, scope).ok).toBe(true)
    expect(unreadFor(store, scope)).toBe(0)
    reset()
    expect(markAllRead(store, scope).ok).toBe(true)
    expect(changes()).toBe(0)
  })

  it('nu se poate marca citit un fir care nu e al tău', () => {
    const { store } = countedStore()
    const medical = postOf(store, '49')
    const foreign = [...store.threads.values()].find((t) => !t.department_ids.includes('dep-49') && !t.post_ids.some((p) => store.posts.get(p)?.department_id === 'dep-49'))!
    expect(markThreadRead(store, scopeFor(store, medical.id), foreign.id)).toMatchObject({ ok: false, errors: [{ code: 'THREAD_NOT_FOUND' }] })
    expect(store.msgSeen.size).toBe(0)
  })

  it('o cutie a organizatorului are citirea ei, separată de a sesiunii lui', () => {
    const { store } = countedStore()
    const box = { kind: 'department' as const, id: 'dep-46' }
    const t = [...store.threads.values()].find((x) => x.department_ids.includes('dep-46'))!
    expect(markThreadRead(store, ALL_SCOPE, t.id, box).ok).toBe(true)
    expect(unreadFor(store, ALL_SCOPE, box)).toBeLessThan(store.messages.size)
    expect(unreadFor(store, ALL_SCOPE)).toBe(store.messages.size)
  })
})
