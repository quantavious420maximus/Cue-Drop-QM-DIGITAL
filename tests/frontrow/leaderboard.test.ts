import { describe, expect, it } from 'vitest'
import { balanceOf, journalIsConsistent } from '../../src/domain/frontrow/journal'
import { bonusLines, board, grantWeeklyBonus, rankArtist } from '../../src/domain/frontrow/leaderboard'
import { weekKeyOf } from '../../src/domain/frontrow/periods'
import { confirmReply, linkAccount } from '../../src/domain/frontrow/feed'
import { artistActor, codes, fanActor, later, must, NOW, ORG, seed } from './helpers'

const WEEK = weekKeyOf(NOW) // 2026-W49

describe('the boards', () => {
  it('ranks the fans of one artist by the points earned for that artist, all-time', () => {
    const r = rankArtist(seed(), 'a-1', { kind: 'total' })
    expect(r.map((x) => [x.rank, x.fanId, x.points])).toEqual([
      [1, 'f-1', 160], // two approved posts (100 and 60)
      [2, 'f-2', 10], // two replies in the feed, 5 points each
      [3, 'f-5', 10],
      [4, 'f-4', 5],
    ])
    // the second artist has no approved post yet
    expect(rankArtist(seed(), 'a-2', { kind: 'total' })).toEqual([])
  })

  it('counts only the week asked for: the approvals of last week are not in this week', () => {
    const s = seed()
    const thisWeek = rankArtist(s, 'a-1', { kind: 'week', key: WEEK })
    expect(thisWeek.map((x) => [x.fanId, x.points])).toEqual([['f-2', 10], ['f-5', 10], ['f-4', 5]])
    expect(rankArtist(s, 'a-1', { kind: 'week', key: '2026-W48' }).map((x) => x.fanId)).toEqual(['f-1'])
  })

  it('breaks a tie by the older fan, always the same way', () => {
    const r = rankArtist(seed(), 'a-1', { kind: 'week', key: WEEK })
    expect(r.filter((x) => x.points === 10).map((x) => x.fanId)).toEqual(['f-2', 'f-5'])
  })

  it('shows the top 20 and the own place of the viewer even below it', () => {
    let s = seed()
    // 25 more fans each reply to s-1 once, from a linked account (simulated)
    const fans = Array.from({ length: 25 }, (_, i) => ({ id: `f-${100 + i}`, name: `Fan ${i}`, codeHash: '', createdAt: NOW.toISOString(), demo: true }))
    s = { ...s, fans: [...s.fans, ...fans] }
    for (const f of fans) {
      s = must(linkAccount(s, { network: 'tiktok', handle: `fan.${f.id.replace('-', '_')}` }, fanActor(f.id), NOW)).state
      s = must(confirmReply(s, 's-1', fanActor(f.id), NOW)).state
    }
    const b = board(s, 'a-1', { kind: 'total' }, 'f-124')
    expect(b.top).toHaveLength(20)
    expect(b.total).toBe(29)
    expect(b.me?.fanId).toBe('f-124')
    expect(b.me!.rank).toBeGreaterThan(20)
    expect(board(s, 'a-1', { kind: 'total' }, 'f-1').me?.rank).toBe(1)
    expect(board(s, 'a-1', { kind: 'total' }, null).me).toBeNull()
    expect(board(s, 'a-1', { kind: 'total' }, 'f-404').me).toBeNull()
  })

  it('never counts spending, referrals or the bonus itself', () => {
    const s = must(grantWeeklyBonus(seed(), 'a-1', WEEK, ORG, NOW)).state
    expect(rankArtist(s, 'a-1', { kind: 'week', key: WEEK })).toEqual(rankArtist(seed(), 'a-1', { kind: 'week', key: WEEK }))
  })
})

describe('the end-of-week bonus', () => {
  it('gives 500, 300 and 150 to places 1 to 3 and writes the place into the journal', () => {
    const out = must(grantWeeklyBonus(seed(), 'a-1', WEEK, ORG, NOW))
    expect(out.alreadyGranted).toBe(false)
    expect(out.lines.map((e) => [e.fanId, e.delta, e.rank, e.reason, e.ref])).toEqual([
      ['f-2', 500, 1, 'bonus', `a-1:${WEEK}:1`],
      ['f-5', 300, 2, 'bonus', `a-1:${WEEK}:2`],
      ['f-4', 150, 3, 'bonus', `a-1:${WEEK}:3`],
    ])
    expect(balanceOf(out.state.journal, 'f-2')).toBe(510)
    expect(journalIsConsistent(out.state.journal)).toBe(true)
  })

  it('is idempotent: asking again for the same artist and week changes nothing', () => {
    const first = must(grantWeeklyBonus(seed(), 'a-1', WEEK, ORG, NOW))
    const again = must(grantWeeklyBonus(first.state, 'a-1', WEEK, ORG, later(5)))
    expect(again.alreadyGranted).toBe(true)
    expect(again.state).toBe(first.state)
    expect(again.state.journal).toHaveLength(first.state.journal.length)
    expect(bonusLines(again.state, 'a-1', WEEK)).toHaveLength(3)
  })

  it('does not pay a second time even when the board changed after the first grant', () => {
    const first = must(grantWeeklyBonus(seed(), 'a-1', WEEK, ORG, NOW))
    // f-4 now replies once more and passes both of the others; the grant of the week was written already
    const linked = must(linkAccount(first.state, { network: 'instagram', handle: 'ilinca.demo' }, fanActor('f-4'), later(1))).state
    const moved = must(confirmReply(linked, 'p-2', fanActor('f-4'), later(1))).state
    const again = must(grantWeeklyBonus(moved, 'a-1', WEEK, ORG, later(2)))
    expect(again.alreadyGranted).toBe(true)
    expect(bonusLines(again.state, 'a-1', WEEK).map((e) => e.fanId)).toEqual(['f-2', 'f-5', 'f-4'])
  })

  it('is one grant per artist and per week: another artist or another week is separate', () => {
    const s = must(grantWeeklyBonus(seed(), 'a-1', WEEK, ORG, NOW)).state
    expect(codes(grantWeeklyBonus(s, 'a-2', WEEK, ORG, NOW))).toEqual(['no_ranking'])
    const last = must(grantWeeklyBonus(s, 'a-1', '2026-W48', ORG, NOW))
    expect(last.alreadyGranted).toBe(false)
    expect(last.lines.map((e) => [e.fanId, e.delta])).toEqual([['f-1', 500]]) // only one fan was ranked that week
  })

  it('is for organisers only', () => {
    for (const actor of [null, fanActor('f-1'), artistActor('a-1')]) expect(codes(grantWeeklyBonus(seed(), 'a-1', WEEK, actor, NOW))).toEqual(['not_allowed'])
  })

  it('refuses a week in the future, a bad week key and an unknown artist', () => {
    expect(codes(grantWeeklyBonus(seed(), 'a-1', '2026-W50', ORG, NOW))).toEqual(['week_invalid'])
    expect(codes(grantWeeklyBonus(seed(), 'a-1', '2027-W01', ORG, NOW))).toEqual(['week_invalid'])
    expect(codes(grantWeeklyBonus(seed(), 'a-1', 'azi', ORG, NOW))).toEqual(['week_invalid'])
    expect(codes(grantWeeklyBonus(seed(), 'a-9', WEEK, ORG, NOW))).toEqual(['artist_missing'])
  })
})
