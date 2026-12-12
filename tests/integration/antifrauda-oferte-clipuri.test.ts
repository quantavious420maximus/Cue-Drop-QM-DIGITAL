import { describe, expect, it } from 'vitest'
import { clearRisk, recordAttempt } from '../../src/domain/antifrauda/attempts'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { leaderboard, participantRows } from '../../src/domain/clipuri/leaderboard'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { offersFor } from '../../src/domain/recomandari/offers'
import { isHeld } from '../../src/domain/spine/fans'
import { fanId, fullStore, IOANA, NOW, signals } from './helpers'

const rowOf = (store: ReturnType<typeof fullStore>, fan: string) => participantRows(store, SEED_CAMPAIGN_ID, NOW).find((r) => r.fan_id === fan)
const stopped = (store: ReturnType<typeof fullStore>) => signals(store).filter((s) => s.id === 'antifrauda:lansare-oprite')

describe('legătura 2: un cont suspect nu primește oferte și iese din clasament', () => {
  it('marcarea îi ia ofertele și locul, iar deblocarea de către un om le aduce înapoi', () => {
    const store = fullStore()
    const ioana = fanId(store, IOANA)
    startLaunch(store, {}, 'test', new Date(NOW.getTime() - 3_600_000))

    // before: a ticket holder with offers and a place on the board
    expect(offersFor(store, ioana, NOW).length).toBeGreaterThan(0)
    const rankBefore = rowOf(store, ioana)?.rank
    expect(rankBefore).toBe(6)
    expect(leaderboard(store, SEED_CAMPAIGN_ID, NOW, 50).some((r) => r.fan_id === ioana)).toBe(true)
    expect(stopped(store)).toEqual([])

    // the launch scores a try of hers as risky: bought in under a second, ten tickets
    const record = recordAttempt(
      store,
      { session_id: 's-ioana', device_id: 'dev-ioana', card_fingerprint: null, email: IOANA, name: 'Ioana Vasilescu', cart_id: 'cart-ioana', started_at: NOW.toISOString(), submitted_at: NOW.toISOString(), quantity: 10, coupon_code: null },
      NOW,
    )
    expect(record.decision).toBe('coada_lenta')
    expect(isHeld(store.fans.get(ioana))).toBe(true)

    // after: no offers, no rank, still listed as a participant, and the organiser sees one stopped try
    expect(offersFor(store, ioana, NOW)).toEqual([])
    expect(rowOf(store, ioana)).toMatchObject({ rank: null, held: true })
    expect(leaderboard(store, SEED_CAMPAIGN_ID, NOW, 50).some((r) => r.fan_id === ioana)).toBe(false)
    expect(stopped(store)).toHaveLength(1)
    // the ones below her moved up
    expect(rowOf(store, fanId(store, 'oana.cristea@example.test'))?.rank).toBe(6)

    // a human clears her: both come back and the signal goes away
    expect(clearRisk(store, ioana, 'organizator:test', NOW).ok).toBe(true)
    expect(offersFor(store, ioana, NOW).length).toBeGreaterThan(0)
    expect(rowOf(store, ioana)).toMatchObject({ rank: rankBefore, held: false })
    expect(stopped(store)).toEqual([])
  })
})
