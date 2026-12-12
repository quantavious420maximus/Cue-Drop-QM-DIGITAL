import { describe, expect, it } from 'vitest'
import { MERGE_WINDOW_MIN } from '../../src/domain/teren/reports'
import { begin, cancel, enqueue, keyOf, MAX_QUEUE, newAction, next, outcomeOf, parse, REPORT_SAFE_RETRY_MS, resend, restore, ripen, serialize, settle, storageKey, type NewAction, type QueuedAction } from '../../src/lib/eu-queue'

const T0 = 5_000_000
const MIN = 60_000
const ACCEPT: NewAction = { kind: 'accept', vars: { id: 'cerere-1' }, place: 'Poarta 1' }
const REPORT: NewAction = { kind: 'report', vars: { kind: 'coada', placeId: 'wp-bar-3', severity: 2, note: 'coadă lungă' }, place: 'Bar 3', detail: 'coada' }
const add = (queue: QueuedAction[], input: NewAction, id: string, now = T0): QueuedAction[] => enqueue(queue, newAction(input, id, now)).queue
const one = (queue: QueuedAction[], id: string): QueuedAction => {
  const a = queue.find((x) => x.id === id)
  if (!a) throw new Error(`no ${id}`)
  return a
}
const NET = { ok: false, error: 'x', network: true }

describe('the queue of the phone page of a post', () => {
  it('keeps an action once: the same request answered twice, or the same report tapped twice, is one action', () => {
    let q = add([], ACCEPT, 'a1')
    expect(q).toHaveLength(1)
    expect(q[0]).toMatchObject({ state: 'waiting', tried_at: null, attempts: 0, key: 'answer:cerere-1' })
    // a refusal of the same request is the same answer slot
    const again = enqueue(q, newAction({ kind: 'refuse', vars: { id: 'cerere-1', reason: 'ocupat', text: '' }, place: 'Poarta 1' }, 'a2', T0))
    expect(again).toMatchObject({ added: false, why: 'duplicate' })
    q = add(q, REPORT, 'r1')
    expect(enqueue(q, newAction(REPORT, 'r2', T0 + 1000))).toMatchObject({ added: false, why: 'duplicate' })
    // another kind, or another place, is another report
    expect(enqueue(q, newAction({ ...REPORT, vars: { ...REPORT.vars, kind: 'stoc' } }, 'r3', T0)).added).toBe(true)
    expect(keyOf({ kind: 'arrive', vars: { id: 'cerere-1' } })).toBe('arrive:cerere-1')
  })

  it('is small on purpose', () => {
    let q: QueuedAction[] = []
    for (let i = 0; i < MAX_QUEUE; i++) q = add(q, { ...REPORT, vars: { ...REPORT.vars, placeId: `wp-${i}` } }, `r${i}`)
    expect(q).toHaveLength(MAX_QUEUE)
    expect(enqueue(q, newAction(ACCEPT, 'a1', T0))).toMatchObject({ added: false, why: 'full' })
  })

  it('sends in order, one at a time, and an action leaves only on the answer of the server', () => {
    let q = add(add([], ACCEPT, 'a1'), { kind: 'arrive', vars: { id: 'cerere-1' }, place: 'Poarta 1' }, 'a2')
    expect(next(q)?.id).toBe('a1')
    q = begin(q, 'a1', T0 + 10)
    expect(one(q, 'a1')).toMatchObject({ state: 'sending', attempts: 1, sending_at: T0 + 10 })
    // while it is out, the next one in line is the arrival, but the answer is still listed
    expect(q).toHaveLength(2)
    q = settle(q, 'a1', { type: 'delivered' }, T0 + 200)
    expect(q.map((a) => a.id)).toEqual(['a2'])
    expect(next(q)?.id).toBe('a2')
  })

  it('a network failure keeps the action waiting and remembers whether the request left the phone', () => {
    let q = add([], ACCEPT, 'a1')
    // the phone knew it was offline: nothing left
    q = settle(begin(q, 'a1', T0 + 10), 'a1', { type: 'network', left: false }, T0 + 20)
    expect(one(q, 'a1')).toMatchObject({ state: 'waiting', tried_at: null, sending_at: null, attempts: 1 })
    // the request left and no answer came back: it may have arrived
    q = settle(begin(q, 'a1', T0 + 5000), 'a1', { type: 'network', left: true }, T0 + 15_000)
    expect(one(q, 'a1')).toMatchObject({ state: 'waiting', tried_at: T0 + 5000, attempts: 2 })
    // a later failure does not move the first time it may have arrived
    q = settle(begin(q, 'a1', T0 + 30_000), 'a1', { type: 'network', left: true }, T0 + 40_000)
    expect(one(q, 'a1').tried_at).toBe(T0 + 5000)
  })

  it('can be cancelled while it waits, not while its request is out', () => {
    let q = add(add([], ACCEPT, 'a1'), REPORT, 'r1')
    q = begin(q, 'a1', T0)
    expect(cancel(q, 'a1').map((a) => a.id)).toEqual(['a1', 'r1'])
    expect(cancel(q, 'r1').map((a) => a.id)).toEqual(['a1'])
    q = settle(q, 'a1', { type: 'network', left: true }, T0 + 1000)
    expect(cancel(q, 'a1').map((a) => a.id)).toEqual(['r1'])
  })

  it('an answer or an arrival may always be sent again: the server takes it once and says so', () => {
    let q = add([], ACCEPT, 'a1')
    q = settle(begin(q, 'a1', T0), 'a1', { type: 'network', left: true }, T0 + 10_000)
    // an hour later it still just waits
    q = ripen(q, T0 + 60 * MIN)
    expect(one(q, 'a1').state).toBe('waiting')
    const a = one(q, 'a1')
    // the first attempt had arrived: the repeat is refused as already answered, which is not a refusal of the action
    expect(outcomeOf(a, { ok: false, error: 'Ai răspuns deja.', code: 'ALREADY_ANSWERED' })).toEqual({ type: 'already' })
    expect(settle(begin(q, 'a1', T0 + 61 * MIN), 'a1', { type: 'already' }, T0 + 61 * MIN)).toEqual([])
    // a first attempt that is refused as already answered is a refusal: nothing of ours could have arrived
    const fresh = newAction(ACCEPT, 'a9', T0)
    expect(outcomeOf(fresh, { ok: false, error: 'Ai răspuns deja.', code: 'ALREADY_ANSWERED' })).toEqual({ type: 'refused', error: 'Ai răspuns deja.' })
    // an arrival counts as already there only when the page's own read says the post has arrived
    const arrive = { ...newAction({ kind: 'arrive', vars: { id: 'cerere-1' }, place: 'Poarta 1' }, 'a3', T0), tried_at: T0 }
    expect(outcomeOf(arrive, { ok: false, error: 'Ai ajuns deja.', code: 'NOT_WALKING' }, true)).toEqual({ type: 'already' })
    expect(outcomeOf(arrive, { ok: false, error: 'Cererea nu e pe drum.', code: 'NOT_WALKING' }, false)).toEqual({ type: 'refused', error: 'Cererea nu e pe drum.' })
  })

  it('the safe window of a report is inside the window in which the server folds a repeat into the first', () => {
    expect(REPORT_SAFE_RETRY_MS).toBeLessThan(MERGE_WINDOW_MIN * MIN)
    expect(MERGE_WINDOW_MIN * MIN - REPORT_SAFE_RETRY_MS).toBeGreaterThanOrEqual(MIN)
  })

  it('a report that may have arrived is sent again by itself only inside the safe window; after it a person decides', () => {
    let q = add([], REPORT, 'r1')
    q = settle(begin(q, 'r1', T0), 'r1', { type: 'network', left: true }, T0 + 10_000)
    expect(one(q, 'r1')).toMatchObject({ state: 'waiting', tried_at: T0 })
    expect(next(ripen(q, T0 + REPORT_SAFE_RETRY_MS - 1))?.id).toBe('r1')
    const late = ripen(q, T0 + REPORT_SAFE_RETRY_MS)
    expect(one(late, 'r1').state).toBe('check')
    expect(next(late)).toBeNull()
    // an attempt that ends past the window stops too
    const slow = settle(begin(q, 'r1', T0 + REPORT_SAFE_RETRY_MS - 1000), 'r1', { type: 'network', left: true }, T0 + REPORT_SAFE_RETRY_MS + 5000)
    expect(one(slow, 'r1').state).toBe('check')
    // the person may drop it
    expect(cancel(late, 'r1')).toEqual([])
    // or send it again knowingly: it waits like a new one, with a new safe window
    const again = resend(late, 'r1')
    expect(one(again, 'r1')).toMatchObject({ state: 'waiting', tried_at: null })
    expect(next(ripen(again, T0 + 60 * MIN))?.id).toBe('r1')
  })

  it('a report that certainly never left the phone is sent whenever the signal is back', () => {
    let q = add([], REPORT, 'r1')
    q = settle(begin(q, 'r1', T0), 'r1', { type: 'network', left: false }, T0 + 5)
    expect(next(ripen(q, T0 + 3 * 60 * MIN))?.id).toBe('r1')
  })

  it('a repeat of a report that the server folded into the first is delivered, and marked as a repeat', () => {
    const tried = { ...newAction(REPORT, 'r1', T0), tried_at: T0 + 100 }
    expect(outcomeOf(tried, { ok: true, error: null, data: { merged: true, id: 'raport-1' } })).toEqual({ type: 'delivered', data: { merged: true, id: 'raport-1' }, repeat: true })
    expect(outcomeOf(newAction(REPORT, 'r2', T0), { ok: true, error: null, data: { merged: false, id: 'raport-2' } })).toMatchObject({ type: 'delivered', repeat: false })
    expect(outcomeOf(tried, NET)).toEqual({ type: 'network', left: true })
    expect(outcomeOf(tried, { ...NET, left: false })).toEqual({ type: 'network', left: false })
  })

  it('a refusal of the server stays listed with its words until the person takes it out; it is never sent again', () => {
    let q = add([], ACCEPT, 'a1')
    q = settle(begin(q, 'a1', T0), 'a1', { type: 'refused', error: 'Cererea a expirat fără răspuns.' }, T0 + 100)
    expect(one(q, 'a1')).toMatchObject({ state: 'failed', error: 'Cererea a expirat fără răspuns.' })
    expect(next(ripen(q, T0 + MIN))).toBeNull()
    expect(cancel(q, 'a1')).toEqual([])
  })

  it('a page that went away with a request out comes back with that action marked as possibly arrived', () => {
    let q = add(add([], ACCEPT, 'a1'), REPORT, 'r1')
    q = begin(begin(q, 'a1', T0 + 100), 'r1', T0 + 200)
    const soon = restore(parse(serialize(q)), T0 + MIN)
    expect(one(soon, 'a1')).toMatchObject({ state: 'waiting', tried_at: T0 + 100, sending_at: null })
    expect(one(soon, 'r1')).toMatchObject({ state: 'waiting', tried_at: T0 + 200 })
    const late = restore(parse(serialize(q)), T0 + 30 * MIN)
    expect(one(late, 'a1').state).toBe('waiting')
    expect(one(late, 'r1').state).toBe('check')
  })

  it('storage is never trusted: anything that is not a queue of this version reads as empty, and a bad row is dropped', () => {
    const q = add(add([], ACCEPT, 'a1'), REPORT, 'r1')
    expect(parse(serialize(q))).toEqual(q)
    expect(parse(null)).toEqual([])
    expect(parse('')).toEqual([])
    expect(parse('not json')).toEqual([])
    expect(parse('[]')).toEqual([])
    expect(parse(JSON.stringify({ v: 99, items: q }))).toEqual([])
    const bad = [{ ...q[0], state: 'done' }, { ...q[0], id: 'x', key: 'answer:alta-cerere' }, { ...q[1], vars: { kind: { evil: true } } }, null, 'x', q[1], { ...q[1], id: 'r1-copy' }]
    expect(parse(JSON.stringify({ v: 1, items: bad })).map((a) => a.id)).toEqual(['r1'])
  })

  it('each post has its own queue on a phone', () => {
    expect(storageKey('post-F2')).not.toBe(storageKey('post-F3'))
    expect(storageKey('post-F2')).toContain('post-F2')
  })
})
