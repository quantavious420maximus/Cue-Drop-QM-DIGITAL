import { describe, expect, it } from 'vitest'
import { COLLECTION_NAMES } from '../../src/domain/store'
import { freshStore, previewReset, resetDemoData } from '../../src/domain/reset'
import { addFeedPost, confirmReply, linkAccount } from '../../src/domain/frontrow/feed'
import { journalIsConsistent } from '../../src/domain/frontrow/journal'
import { grantWeeklyBonus } from '../../src/domain/frontrow/leaderboard'
import { fanDashboard } from '../../src/domain/frontrow/queries'
import { decideRequest, requestReward, stockLeft } from '../../src/domain/frontrow/rewards'
import { seedFrontrow } from '../../src/domain/frontrow/seed'
import { mutateState, readState, writeState } from '../../src/domain/frontrow/store'
import { weekKeyOf } from '../../src/domain/frontrow/periods'
import { withFrontrow } from '../../src/lib/frontrow/runtime'
import { fanActor, later, must, NOW, ORG } from './helpers'

describe('the new records live in the one collection', () => {
  it('seeds posts of the artists, simulated links, replies, rewards and the extra fan, and reads back what was written', () => {
    const store = freshStore(NOW)
    const s = readState(store)
    expect(s.rewards.map((r) => r.id)).toEqual(['w-1', 'w-2', 'w-3', 'w-4'])
    expect(s.reactions).toEqual([]) // the old in-app reactions are history: a fresh seed has none
    expect(s.feedPosts.map((p) => p.id)).toEqual(['p-1', 'p-2', 'p-3', 'p-4'])
    expect(s.socialLinks.every((l) => l.simulated)).toBe(true)
    expect(s.replies.length).toBeGreaterThanOrEqual(5)
    expect(s.requests).toEqual([])
    expect(s.referrals).toEqual([])
    expect(journalIsConsistent(s.journal)).toBe(true)
    expect(s.fans.some((f) => f.id === 'f-5')).toBe(true)
  })

  it('stores feed posts, links, replies, requests, referrals and bonuses under their own keys and only writes what changed', () => {
    const store = freshStore(NOW)
    const prev = readState(store)
    const post = must(addFeedPost(prev, { artistId: 'a-2', url: 'https://youtu.be/DEMOnou', caption: 'nou' }, ORG, later(1)))
    const linked = must(linkAccount(post.state, { network: 'instagram', handle: 'mihnea.demo' }, fanActor('f-2'), later(1)))
    const a = must(confirmReply(linked.state, 's-4', fanActor('f-2'), later(1)))
    const b = must(requestReward(a.state, 'w-2', fanActor('f-5'), later(1)))
    writeState(store, prev, b.state)
    const next = readState(store)
    expect(store.frontrow.get(`feedpost:${post.post.id}`)?.kind).toBe('feedpost')
    expect(store.frontrow.get(`sociallink:${linked.link.id}`)?.kind).toBe('sociallink')
    expect(store.frontrow.get(`reply:${a.reply.id}`)?.kind).toBe('reply')
    expect(store.frontrow.get(`request:${b.request.id}`)?.kind).toBe('request')
    expect(next.replies).toHaveLength(prev.replies.length + 1)
    expect(next.feedPosts).toHaveLength(prev.feedPosts.length + 1)
    expect(next.requests).toHaveLength(1)
    writeState(store, prev, prev)
    expect(store.frontrow.size).toBe(freshStore(NOW).frontrow.size + 5) // the post, the link, the reply, its journal line and the request
  })

  it('gives rewards to a store that was seeded before the shop existed, and leaves the rest alone', () => {
    const store = freshStore(NOW)
    for (const [key] of [...store.frontrow.entries()]) if (key.startsWith('reward:')) store.frontrow.delete(key)
    expect(readState(store).rewards).toEqual([])
    seedFrontrow(store, NOW)
    expect(readState(store).rewards.map((r) => r.id)).toEqual(['w-1', 'w-2', 'w-3', 'w-4'])
    const size = store.frontrow.size
    seedFrontrow(store, later(1))
    expect(store.frontrow.size).toBe(size)
  })

  it('is erased by the reset: new reactions, requests, bonuses and referrals all go, the starting rows come back', () => {
    const store = freshStore(NOW)
    const start = new Map(store.frontrow.entries())
    const prev = readState(store)
    let s = must(addFeedPost(prev, { artistId: 'a-1', url: 'https://youtu.be/DEMOdupareset', caption: 'după reset nu mai sunt' }, ORG, NOW)).state
    s = must(linkAccount(s, { network: 'instagram', handle: 'mihnea.demo' }, fanActor('f-2'), NOW)).state
    s = must(confirmReply(s, 's-4', fanActor('f-2'), NOW)).state
    s = must(requestReward(s, 'w-2', fanActor('f-5'), NOW)).state
    s = must(requestReward(s, 'w-1', fanActor('f-1'), NOW)).state
    s = must(grantWeeklyBonus(s, 'a-1', weekKeyOf(NOW), ORG, NOW)).state
    s = { ...s, referrals: [{ id: 'f-3', inviterId: 'f-2', at: NOW.toISOString(), paidAt: null }] }
    writeState(store, prev, s)
    expect(store.frontrow.size).toBeGreaterThan(start.size + 5)
    const row = previewReset(store, NOW).rows.find((r) => r.group === 'frontrow')
    expect(row?.erased).toBeGreaterThanOrEqual(8)
    resetDemoData(store, NOW)
    expect(store.frontrow.size).toBe(start.size)
    expect([...store.frontrow.entries()].map(([k]) => k).sort()).toEqual([...start.keys()].sort())
    const back = readState(store)
    expect(back.requests).toEqual([])
    expect(back.referrals).toEqual([])
    expect(back.feedPosts.map((p) => p.caption)).not.toContain('după reset nu mai sunt')
    expect(back.replies.some((r) => r.postId === 's-4')).toBe(false)
    expect(COLLECTION_NAMES).toContain('frontrow')
  })

  it('builds the panel of a fan: held points, requests, link, ranks and the 20 latest lines with their reasons', () => {
    const store = freshStore(NOW)
    const prev = readState(store)
    const asked = must(requestReward(prev, 'w-2', fanActor('f-5'), NOW)).state
    const d = fanDashboard(asked, 'f-5', NOW)!
    expect(d.balance).toBe(1210)
    expect(d.held).toBe(720)
    expect(d.available).toBe(490)
    expect(d.requests).toHaveLength(1)
    expect(d.referral).toMatchObject({ friends: 0, paid: 0 })
    expect(d.referral.code).toMatch(/^[A-Z2-9]{7}$/)
    expect(d.ranks.map((r) => [r.artist.id, r.rank])).toEqual([['a-1', 3]])
    expect(d.recent.map((l) => l.entry.reason)).toEqual(['feed_reply', 'feed_reply', 'adjustment'])
    const c = fanDashboard(asked, 'f-1', NOW)!
    expect(c.ranks[0]).toMatchObject({ rank: 1, points: 160 })
    expect(c.recent).toHaveLength(2)
    expect(c.recent.map((l) => l.about.slice(0, 12)).sort()).toEqual(['Fă un TikTok', 'Fă un reel c'])
    // a reply line says whose post it was and which text we hold about it
    const reply = d.recent[0]
    expect(reply.who).not.toBe('')
    expect(reply.about).not.toBe('')
  })

  it('shows at most 20 lines, newest first', () => {
    let s = readState(freshStore(NOW))
    for (let i = 0; i < 24; i++) s = must(addFeedPost(s, { artistId: 'a-1', url: `https://youtu.be/DEMOlinii${i}`, caption: `c${i}` }, ORG, later(i * 0.01))).state
    s = must(linkAccount(s, { network: 'youtube', handle: 'mihnea.demo' }, fanActor('f-2'), NOW)).state
    for (let i = 0; i < 24; i++) s = must(confirmReply(s, `p-${5 + i}`, fanActor('f-2'), later(i * 0.01))).state
    const lines = fanDashboard(s, 'f-2', NOW)!.recent
    expect(lines.length).toBeLessThanOrEqual(20)
    expect(lines.map((l) => l.entry.seq)).toEqual([...lines.map((l) => l.entry.seq)].sort((x, y) => y - x))
  })
})

describe('concurrent writes through the serialised queue', () => {
  it('lets only one of two simultaneous requests take the last unit and the points', async () => {
    // the process-wide store of the tests; two fans of the seed, each rich enough, ask for the last meet and greet at the same time
    await withFrontrow((store) => {
      const prev = readState(store)
      const rich = { ...prev, rewards: prev.rewards.map((r) => (r.id === 'w-3' ? { ...r, stock: 1 } : r)) }
      writeState(store, prev, rich)
    })
    const grant = (fan: string) => withFrontrow((store) => mutateState(store, (s) => {
      const poor = s.journal.find((e) => e.fanId === fan && e.delta >= 1000)
      return poor ? { ok: true as const, value: { state: s } } : { ok: true as const, value: { state: { ...s, journal: [...s.journal, { id: `j-x${fan}`, seq: s.journal.length + 1, at: NOW.toISOString(), fanId: fan, delta: 2000, reason: 'adjustment' as const, ref: `t-${fan}` }] } } }
    }))
    await grant('f-2')
    await grant('f-3')
    const ask = (fan: string) => withFrontrow((store) => mutateState(store, async (s) => { const r = requestReward(s, 'w-3', fanActor(fan), new Date()); return r.ok ? r : r }))
    const results = await Promise.all([ask('f-2'), ask('f-3'), ask('f-4')])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.filter((r) => !r.ok).flatMap((r) => (r.ok ? [] : r.errors.map((e) => e.code)))).toEqual(['out_of_stock', 'out_of_stock'])
    await withFrontrow((store) => {
      const s = readState(store)
      expect(stockLeft(s, 'w-3')).toBe(0)
      expect(s.requests.filter((r) => r.rewardId === 'w-3')).toHaveLength(1)
      const q = s.requests.find((r) => r.rewardId === 'w-3')!
      expect(decideRequest(s, q.id, { kind: 'refuse', reason: 'pentru test' }, ORG, new Date()).ok).toBe(true)
    })
  })
})
