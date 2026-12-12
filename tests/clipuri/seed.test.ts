import { describe, expect, it } from 'vitest'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { leaderboard, participantRows } from '../../src/domain/clipuri/leaderboard'
import { SEED_CAMPAIGN_ID, seedClipuri } from '../../src/domain/clipuri/seed'
import { list } from '../../src/domain/journal'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'

const fresh = (): Store => {
  const s = createSeededStore()
  seedDemoBuyers(s)
  seedClipuri(s)
  return s
}
const NOW = new Date('2026-11-26T13:00:00Z')

describe('date demo pentru Clipuri', () => {
  it('o campanie live, 14 participanți inventați, toți sintetici', () => {
    const s = fresh()
    const c = s.campaigns.get(SEED_CAMPAIGN_ID)!
    expect(c).toMatchObject({ title: 'Beach, Please! 2027 · Clipuri', status: 'live' })
    expect(c.rules).toMatchObject({ hashtags: ['BeachPlease2027', 'ScenaDemo'], min_views_per_clip: 5000, starts_at: '2026-11-15T00:00:00.000Z', ends_at: '2027-07-06T23:59:59.999Z' })
    expect(c.materials.length).toBeGreaterThan(0)
    expect(s.participants.size).toBe(14)
    const fans = [...s.participants.values()].map((p) => s.fans.get(p.fan_id)!)
    expect(fans.every((f) => f.synthetic && f.email.endsWith('@example.test'))).toBe(true)
    expect([...s.accounts.values()].every((a) => a.provider === 'simulated')).toBe(true)
    expect(list(s).filter((e) => e.type.startsWith('clip.') || e.type.startsWith('campaign.') || e.type === 'account.connected').every((e) => e.synthetic)).toBe(true)
  })

  it('cel puțin trei participanți au două sau trei conturi TikTok', () => {
    const s = fresh()
    const perFan = new Map<string, number>()
    for (const a of s.accounts.values()) if (a.platform === 'tiktok') perFan.set(a.fan_id, (perFan.get(a.fan_id) ?? 0) + 1)
    expect([...perFan.values()].filter((n) => n >= 2)).toHaveLength(3)
    expect(Math.max(...perFan.values())).toBeLessThanOrEqual(3)
  })

  it('clipuri de mărimi diferite: unele sub prag, unul fără hashtag, unul semnalat', () => {
    const s = fresh()
    const clips = [...s.clips.values()]
    expect(clips.filter((c) => c.eligibility.reasons.includes('BELOW_MIN_VIEWS')).length).toBeGreaterThanOrEqual(5)
    expect(clips.filter((c) => c.eligibility.ok).length).toBeGreaterThanOrEqual(15)
    expect(clips.filter((c) => c.eligibility.reasons.includes('MISSING_HASHTAG'))).toHaveLength(1)
    const flagged = clips.filter((c) => c.moderation === 'flagged')
    expect(flagged).toHaveLength(1)
    expect(flagged[0].eligibility.reasons).toEqual(['FLAGGED'])
    // three readings per clip that existed at all three moments, always added
    const counts = new Map<string, number>()
    for (const sn of s.snapshots.values()) counts.set(sn.clip_id, (counts.get(sn.clip_id) ?? 0) + 1)
    expect(Math.max(...counts.values())).toBe(3)
    expect(list(s, { type: 'clip.flagged' })).toHaveLength(1)
  })

  it('clasamentul are zece locuri cu premii, iar clipul semnalat nu e în el', () => {
    const s = fresh()
    const top = leaderboard(s, SEED_CAMPAIGN_ID, NOW)
    expect(top).toHaveLength(10)
    expect(top.every((r) => r.prize !== null && r.total_views > 0)).toBe(true)
    expect(top.map((r) => r.total_views)).toEqual([...top.map((r) => r.total_views)].sort((a, b) => b - a))
    const boosted = [...s.clips.values()].find((c) => c.moderation === 'flagged')!
    const owner = s.accounts.get(boosted.account_id)!.fan_id
    const row = participantRows(s, SEED_CAMPAIGN_ID, NOW).find((r) => r.fan_id === owner)!
    expect(row.total_views).toBeLessThan(20000) // the 85 000 jump is not counted
  })

  it('fanul cu codul ANDRU27 este participant și are bilete aduse', () => {
    const s = fresh()
    const row = participantRows(s, SEED_CAMPAIGN_ID, NOW).find((r) => r.fan_id === 'fan:demo')!
    expect(row.code).toBe('ANDRU27')
    expect(row.tickets_brought).toBe(4)
    expect(row.rank).not.toBeNull()
    expect(s.coupons.get('ANDRU27')).toBe('fan:demo')
  })

  it('a doua rulare nu schimbă nimic', () => {
    const s = fresh()
    const snap = () => JSON.stringify({ c: [...s.campaigns.entries()], p: [...s.participants.entries()], a: [...s.accounts.entries()], k: [...s.clips.entries()], n: [...s.snapshots.entries()], j: s.journal.all().length, b: s.benefits.size, f: s.fans.size })
    const before = snap()
    expect(seedClipuri(s)).toBe(false)
    expect(snap()).toBe(before)
  })
})
