import { describe, expect, it } from 'vitest'
import { decideRequestInStore } from '../../src/domain/frontrow/accreditation'
import { appendPoints } from '../../src/domain/frontrow/journal'
import { requestReward } from '../../src/domain/frontrow/rewards'
import { mutateState } from '../../src/domain/frontrow/store'
import { OUTBOX_TYPES, outboxCounts, outboxIntents, recordIntent } from '../../src/domain/platform/outbox'
import { freshStore, GROUPS, previewReset, resetDemo } from '../../src/domain/reset'
import { COLLECTION_NAMES } from '../../src/domain/store'
import { world } from '../acreditari/helpers'
import { fanActor, must, ORG } from '../frontrow/helpers'

const T = new Date('2026-12-01T10:00:00.000Z')

async function asked(rewardId: string) {
  const { store } = world()
  await mutateState(store, (s) => ({ ok: true as const, value: { state: { ...s, journal: must(appendPoints(s.journal, { fanId: 'f-5', delta: 3000, reason: 'adjustment', ref: `top-${rewardId}-${s.journal.length}` }, T)).journal } } }))
  const made = await mutateState(store, (s) => requestReward(s, rewardId, fanActor('f-5'), T))
  return { store, requestId: must(made).request.id }
}
const approve = (store: ReturnType<typeof world>['store'], id: string, now = T) => decideRequestInStore(store, id, { kind: 'approve' }, ORG, now)

describe('outbox: ce ar cere Scena platformei', () => {
  it('aprobarea unui bilet la festival scrie o singură intenție grant_ticket, fără persoană, netrimisă', async () => {
    const { store, requestId } = await asked('w-2')
    expect(outboxIntents(store)).toEqual([])
    must(await approve(store, requestId))
    const [intent, ...rest] = outboxIntents(store)
    expect(rest).toEqual([])
    expect(intent).toEqual({ id: `grant_ticket:${requestId}`, type: 'grant_ticket', ref: requestId, detail: 'w-2', created_at: T.toISOString(), delivery: 'not_sent' })
    // it names the decision, not the fan
    expect(JSON.stringify(intent)).not.toMatch(/f-5|@/)
  })

  it('o a doua apăsare pe aceeași aprobare nu scrie nimic nou și nu schimbă ora', async () => {
    const { store, requestId } = await asked('w-2')
    must(await approve(store, requestId, T))
    must(await approve(store, requestId, new Date(T.getTime() + 3_600_000)))
    expect(store.outbox.size).toBe(1)
    expect(outboxIntents(store)[0].created_at).toBe(T.toISOString())
  })

  it('merch, meet and greet, backstage, o cerere în așteptare și un refuz nu scriu nimic', async () => {
    for (const reward of ['w-1', 'w-3', 'w-4']) {
      const { store, requestId } = await asked(reward)
      must(await approve(store, requestId))
      expect(store.outbox.size, reward).toBe(0)
    }
    const waiting = await asked('w-2')
    expect(waiting.store.outbox.size).toBe(0)
    must(await decideRequestInStore(waiting.store, waiting.requestId, { kind: 'refuse', reason: 'Nu acum' }, ORG, T))
    expect(waiting.store.outbox.size).toBe(0)
  })

  it('recordIntent scrie o dată pe decizie, iar numărătoarea are mereu cele trei tipuri', () => {
    const { store } = world()
    expect(outboxCounts(store)).toEqual({ grant_ticket: 0, issue_coupon: 0, open_refund_case: 0 })
    const a = recordIntent(store, { type: 'issue_coupon', ref: 'x-1', detail: 'c' }, T)
    const b = recordIntent(store, { type: 'issue_coupon', ref: 'x-1', detail: 'altceva' }, new Date(T.getTime() + 1000))
    expect(a.created).toBe(true)
    expect(b.created).toBe(false)
    expect(b.intent).toEqual(a.intent)
    recordIntent(store, { type: 'open_refund_case', ref: 'x-1', detail: 'd' }, T)
    expect(outboxCounts(store)).toEqual({ grant_ticket: 0, issue_coupon: 1, open_refund_case: 1 })
    expect([...OUTBOX_TYPES]).toEqual(['grant_ticket', 'issue_coupon', 'open_refund_case'])
  })

  it('cele mai noi primele, la egalitate după id', () => {
    const { store } = world()
    recordIntent(store, { type: 'grant_ticket', ref: 'q-2', detail: 'w-2' }, T)
    recordIntent(store, { type: 'grant_ticket', ref: 'q-1', detail: 'w-2' }, T)
    recordIntent(store, { type: 'grant_ticket', ref: 'q-0', detail: 'w-2' }, new Date(T.getTime() + 5000))
    expect(outboxIntents(store).map((i) => i.ref)).toEqual(['q-0', 'q-1', 'q-2'])
  })

  it('reset: colecția e în lista celor care se curăță (grupul Frontrow) și o pornire de la zero o golește', async () => {
    expect(COLLECTION_NAMES).toContain('outbox')
    expect(GROUPS.frontrow).toContain('outbox')
    const { store, requestId } = await asked('w-2')
    must(await approve(store, requestId))
    expect(store.outbox.size).toBe(1)
    const preview = previewReset(store, T)
    expect(preview.rows.find((r) => r.group === 'other')).toBeUndefined()
    expect(preview.rows.find((r) => r.group === 'frontrow')?.erased).toBeGreaterThan(0)
    expect(resetDemo(store, 'test', preview.digest, T).ok).toBe(true)
    expect(store.outbox.size).toBe(0)
    expect(freshStore(T).outbox.size).toBe(0)
  })
})
