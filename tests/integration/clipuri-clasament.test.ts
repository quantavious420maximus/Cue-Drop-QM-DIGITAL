import { describe, expect, it } from 'vitest'
import { participantRows } from '../../src/domain/clipuri/leaderboard'
import { reviewClip } from '../../src/domain/clipuri/review'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { applyReadings } from '../../src/domain/clipuri/sync'
import type { Clip } from '../../src/domain/clipuri/types'
import { buyWith, fanId, fullStore, signals } from './helpers'

const LATER = new Date('2026-11-27T12:00:00Z')
const MIRUNA = 'miruna.lazar@example.test'

const rowOf = (store: ReturnType<typeof fullStore>, fan: string, now = LATER) => participantRows(store, SEED_CAMPAIGN_ID, now).find((r) => r.fan_id === fan)
const moderation = (store: ReturnType<typeof fullStore>) => signals(store, LATER).filter((s) => s.id === `clipuri:moderare:${SEED_CAMPAIGN_ID}`)

/** A new reading of one clip: the same post, with `views` views and the normal share of likes. */
function read(store: ReturnType<typeof fullStore>, clip: Clip, views: number, likes: number, at: Date) {
  const account = store.accounts.get(clip.account_id)
  if (!account) throw new Error('no account')
  return applyReadings(
    store,
    SEED_CAMPAIGN_ID,
    [{ account_id: account.id, remote: [{ external_id: clip.external_id, url: clip.url, caption: clip.caption, published_at: clip.published_at ?? '', view_count: views, like_count: likes, comment_count: Math.round(likes / 10), owner_external_id: account.external_id }] }],
    at,
  )
}

/** One of her clips that has not reached the minimum yet. */
function belowMinimum(store: ReturnType<typeof fullStore>): Clip {
  const id = fanId(store, MIRUNA)
  const accounts = new Set([...store.accounts.values()].filter((a) => a.fan_id === id).map((a) => a.id))
  const clip = [...store.clips.values()].find((c) => accounts.has(c.account_id) && c.eligibility.reasons.includes('BELOW_MIN_VIEWS'))
  if (!clip) throw new Error('no clip below the minimum')
  return clip
}

describe('legătura 4: un clip peste prag urcă participantul, iar biletul vândut cu codul lui apare ca „adus”', () => {
  it('o creștere normală de views îl urcă în clasament, iar un bilet cumpărat cu codul lui se vede în rândul lui', () => {
    const store = fullStore()
    const miruna = fanId(store, MIRUNA)
    const before = rowOf(store, miruna)
    expect(before).toMatchObject({ rank: 12, total_views: 18211, tickets_brought: 0 })

    const clip = belowMinimum(store)
    expect(clip.eligibility.ok).toBe(false)
    expect(read(store, clip, 20_000, 1_000, LATER).flagged).toBe(0)
    expect(store.clips.get(clip.id)?.eligibility).toEqual({ ok: true, reasons: [] })
    const after = rowOf(store, miruna)
    expect(after?.rank).toBe(10)
    expect(after?.total_views).toBe(38_211)
    // an ordinary rise does not ask a moderator for anything
    expect(moderation(store)).toHaveLength(1) // the seeded clip with an invented jump, nobody else's

    // somebody buys with her personal code
    const code = [...store.participants.values()].find((p) => p.fan_id === miruna)?.code
    if (!code) throw new Error('no code')
    buyWith(store, 'cumparator.nou@example.test', code, LATER)
    expect(rowOf(store, miruna)?.tickets_brought).toBe(1)
    // and a ticket bought without it does not count for anyone
    buyWith(store, 'alt.cumparator@example.test', null, LATER)
    expect(rowOf(store, miruna)?.tickets_brought).toBe(1)
  })

  it('o săritură de views fără reacții ține clipul la moderare, cu semnal, până îl eliberează un om', () => {
    const store = fullStore()
    const miruna = fanId(store, MIRUNA)
    const clip = belowMinimum(store)
    const seeded = moderation(store)[0].title

    // views grow tenfold with almost no likes: held for a person
    expect(read(store, clip, 400_000, 20, LATER).flagged).toBe(1)
    expect(rowOf(store, miruna)).toMatchObject({ rank: 12, total_views: 18_211 })
    expect(moderation(store)[0].title).not.toBe(seeded)
    expect(moderation(store)[0].title).toBe('2 clipuri așteaptă moderarea')

    // the person looks, and clears it: it passes the minimum, she moves up, the signal drops back
    expect(reviewClip(store, clip.id, 'clear', 'moderator:test', LATER).ok).toBe(true)
    expect(rowOf(store, miruna)).toMatchObject({ rank: 1, total_views: 418_211 })
    expect(moderation(store)[0].title).toBe(seeded)
  })
})
