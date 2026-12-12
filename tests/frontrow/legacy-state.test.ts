import { describe, expect, it } from 'vitest'
import { freshStore } from '../../src/domain/reset'
import { frontrowCsv, FRONTROW_TABLES } from '../../src/domain/frontrow/export'
import { confirmReply, feedItems, linkAccount } from '../../src/domain/frontrow/feed'
import { journalIsConsistent } from '../../src/domain/frontrow/journal'
import { rankArtist } from '../../src/domain/frontrow/leaderboard'
import { createMission, missionState, reviewMission } from '../../src/domain/frontrow/missions'
import { artistPanel, fanDashboard, missionResults, missionRows, proposalRows, recentLines } from '../../src/domain/frontrow/queries'
import { seedFrontrow } from '../../src/domain/frontrow/seed'
import { isState, type FrontrowRecord, type FrontrowState, type JournalEntry, type Mission, type Reaction, type Submission } from '../../src/domain/frontrow/state'
import { readState, writeState } from '../../src/domain/frontrow/store'
import { submitProof } from '../../src/domain/frontrow/submissions'
import { codes, fanActor, later, must, NOW, ORG } from './helpers'

/**
 * The Frontrow state as the production store holds it before 1 December: no feed posts, no linked accounts, no replies; one `interactiune` mission with an approved post;
 * and likes and comments from the old in-app feed, with their journal lines. Written as the rows of the collection, the way the real store keeps them.
 */
const T = NOW.getTime()
const iso = (h: number) => new Date(T - h * 3_600_000).toISOString()

const oldMission: Mission = { id: 'm-2', artistId: 'a-1', title: 'Apreciază și comentează ultima postare a artistei', description: 'Apreciaz-o și comentează.', song: 'Lumini de neon', deadline: new Date(T + 9 * 86_400_000).toISOString(), basePoints: 20, type: 'interactiune', ways: ['propriu'], createdAt: iso(140), closedAt: null, review: 'aprobata', proposedBy: 'organizator', demo: true }
const creation: Mission = { ...oldMission, id: 'm-1', title: 'Fă un TikTok', type: 'creare', basePoints: 100, ways: ['propriu', 'ai', 'clipuri'] }
const sub = (id: string, missionId: string, fanId: string): Submission => ({ id, missionId, fanId, link: 'https://www.instagram.com/p/DEMOvechi/', host: 'instagram', way: 'propriu', status: 'aprobata', rejectReason: null, createdAt: iso(70), decidedAt: iso(60), decidedBy: 'organizator', views: 1000, viewsAt: iso(1), viewsSource: 'model' })
const reaction = (id: string, submissionId: string, fanId: string, kind: Reaction['kind'], points: number, text: string | null = null): Reaction => ({ id, submissionId, fanId, kind, text, at: iso(30), points, capped: false })
const line = (seq: number, fanId: string, delta: number, reason: JournalEntry['reason'], ref: string): JournalEntry => ({ id: `j-${seq}`, seq, at: iso(60 - seq), fanId, delta, reason, ref })

function oldRows(): [string, FrontrowRecord][] {
  return [
    ['meta', { kind: 'meta', value: { seededAt: iso(200), entryAttempts: { start: 0, count: 0 } } }],
    ['artist:a-1', { kind: 'artist', value: { id: 'a-1', slug: 'sera-voinic', name: 'Sera Voinic', demo: true } }],
    ['artist:a-2', { kind: 'artist', value: { id: 'a-2', slug: 'matei-zorila', name: 'Matei Zorilă', demo: true } }],
    ['fan:f-1', { kind: 'fan', value: { id: 'f-1', name: 'Corina D.', codeHash: '', createdAt: iso(150), demo: true } }],
    ['fan:f-2', { kind: 'fan', value: { id: 'f-2', name: 'Mihnea T.', codeHash: '', createdAt: iso(140), demo: true } }],
    ['mission:m-1', { kind: 'mission', value: creation }],
    ['mission:m-2', { kind: 'mission', value: oldMission }],
    ['mission:m-5', { kind: 'mission', value: { ...oldMission, id: 'm-5', title: 'O propunere veche de interacțiune', review: 'propusa', proposedBy: 'artist' } }],
    ['submission:s-1', { kind: 'submission', value: sub('s-1', 'm-1', 'f-1') }],
    ['submission:s-4', { kind: 'submission', value: sub('s-4', 'm-2', 'f-1') }],
    ['reaction:r-1', { kind: 'reaction', value: reaction('r-1', 's-1', 'f-2', 'like', 1) }],
    ['reaction:r-2', { kind: 'reaction', value: reaction('r-2', 's-1', 'f-2', 'comment', 3, 'Piesa asta merge perfect.') }],
    ['reaction:r-3', { kind: 'reaction', value: reaction('r-3', 's-1', 'f-2', 'save', 0) }],
    ['journal:j-1', { kind: 'journal', value: line(1, 'f-1', 100, 'submission_approved', 's-1') }],
    ['journal:j-2', { kind: 'journal', value: line(2, 'f-2', 1, 'like', 'r-1') }],
    ['journal:j-3', { kind: 'journal', value: line(3, 'f-2', 3, 'comment', 'r-2') }],
  ]
}

/** A store that holds the old rows and nothing else. */
function oldStore() {
  const store = freshStore(NOW)
  for (const [key] of [...store.frontrow.entries()]) store.frontrow.delete(key)
  for (const [key, row] of oldRows()) store.frontrow.set(key, row)
  return store
}
const keysOf = (store: ReturnType<typeof oldStore>): string[] => [...store.frontrow.entries()].map(([k]) => k)

const legacyState = (): FrontrowState => readState(oldStore())

describe('a store written before 1 December keeps loading', () => {
  it('reads without throwing: the new parts are empty, the old ones are all there', () => {
    const s = legacyState()
    expect(s).toMatchObject({ feedPosts: [], socialLinks: [], replies: [] })
    expect(s.missions.map((m) => m.id).sort()).toEqual(['m-1', 'm-2', 'm-5'])
    expect(s.reactions.map((r) => r.kind)).toEqual(['like', 'comment', 'save'])
    expect(s.journal.map((e) => e.reason)).toEqual(['submission_approved', 'like', 'comment'])
    expect(journalIsConsistent(s.journal)).toBe(true)
  })

  it('is still a state by the shape check: the arrays it had are there, the new ones are not required', () => {
    const { feedPosts, socialLinks, replies, ...old } = legacyState()
    void feedPosts
    void socialLinks
    void replies
    expect(isState(old)).toBe(true)
  })

  it('seeding a store that already holds Frontrow leaves it as it was (no old row is rewritten, none is added)', () => {
    const store = oldStore()
    const before = new Map(store.frontrow.entries())
    seedFrontrow(store, later(5))
    // the shop gets its rewards, the tie to the demo buyers and the four invented posts of the artists, as for any older store; no mission, submission, reaction or journal line changes
    for (const [key, row] of before) expect(store.frontrow.get(key)).toBe(row)
    const added = keysOf(store).filter((k) => !before.has(k))
    expect(added.every((k) => /^(reward|binding|feedpost):/.test(k))).toBe(true)
    expect(added.filter((k) => k.startsWith('feedpost:')).sort()).toEqual(['feedpost:p-1', 'feedpost:p-2', 'feedpost:p-3', 'feedpost:p-4'])
    seedFrontrow(store, later(6))
    expect(keysOf(store).length).toBe(before.size + added.length) // a second time adds nothing
  })

  it('shows the old interacțiune missions as retired, not offered, and takes no proof for them', () => {
    const s = legacyState()
    expect(missionState(s.missions.find((m) => m.id === 'm-2')!, NOW)).toBe('retired')
    const rows = missionRows(s, NOW)
    expect(rows.find((r) => r.mission.id === 'm-2')?.state).toBe('retired')
    expect(rows.find((r) => r.mission.id === 'm-1')?.state).toBe('open')
    expect(rows.map((r) => r.mission.id)).toEqual(['m-1', 'm-2']) // open first; the retired one after
    expect(fanDashboard(s, 'f-2', NOW)!.openMissions.map((r) => r.mission.id)).toEqual(['m-1'])
    expect(codes(submitProof(s, { missionId: 'm-2', link: 'https://www.instagram.com/p/DEMOnou/', way: 'propriu' }, fanActor('f-2'), NOW))).toEqual(['mission_not_open'])
    // an old proposal of that type is not in the queue and cannot be opened
    expect(proposalRows(s, NOW)).toEqual([])
    expect(codes(reviewMission(s, 'm-5', 'approve', ORG, NOW))).toEqual(['mission_retired'])
    expect(must(reviewMission(s, 'm-5', 'decline', ORG, NOW)).mission.review).toBe('refuzata')
    // and nobody can make a new one
    expect(codes(createMission(s, { artistId: 'a-1', title: 'Apreciază', description: '', song: '', deadline: later(48).toISOString(), basePoints: 10, type: 'interactiune' }, ORG, NOW))).toEqual(['mission_type'])
  })

  it('keeps the old like and comment points readable in the fan panel, and in the boards', () => {
    const s = legacyState()
    const d = fanDashboard(s, 'f-2', NOW)!
    expect(d.balance).toBe(4)
    expect(d.recent.map((l) => [l.entry.reason, l.entry.delta])).toEqual([['comment', 3], ['like', 1]])
    // the line still says whose post it was and for which mission
    expect(d.recent.every((l) => l.who === 'Corina D.' && l.about === 'Fă un TikTok')).toBe(true)
    expect(recentLines(s, 'f-2', 5)).toHaveLength(2)
    expect(rankArtist(s, 'a-1', { kind: 'total' }).map((r) => [r.fanId, r.points])).toEqual([['f-1', 100], ['f-2', 4]])
  })

  it('keeps the old points in the organiser totals and the files, and the old columns where they were', () => {
    const s = legacyState()
    const results = missionResults(s)
    expect(results.map((r) => r.mission.id)).toEqual(['m-1', 'm-2'])
    expect(results.find((r) => r.mission.id === 'm-1')).toMatchObject({ submissions: 1, approved: 1, feedReplies: 0, feedPoints: 0 })
    for (const table of FRONTROW_TABLES) {
      const body = frontrowCsv(s, table, NOW).body
      const head = body.slice(1).split('\r\n')[0].split(';')
      expect(head.slice(0, 3)).toEqual(table === 'pe-misiune' ? ['Misiune', 'Artist', 'Tip'] : ['Artist', 'Misiuni aprobate', 'Postări'])
      expect(head.indexOf('Nota')).toBeGreaterThan(0)
      expect(head.indexOf('Nota')).toBeLessThan(head.length - 1) // the new columns come after it
    }
    const perMission = frontrowCsv(s, 'pe-misiune', NOW).body
    expect(perMission).toContain('interacțiune')
    expect(perMission).toContain('scoasă')
    // the points of m-1 are the approval and the old like and comment (100 + 1 + 3), as before
    const row = perMission.split('\r\n').find((r) => r.startsWith('Fă un TikTok'))!.split(';')
    const head = perMission.slice(1).split('\r\n')[0].split(';')
    expect(row[head.indexOf('Puncte date')]).toBe('104')
    expect(artistPanel(s, 'a-1', NOW)!.totals).toMatchObject({ feedReplies: 0, feedPosts: 0 })
  })

  it('lets the new feed work on top of it: an old post is a card, a reply writes one new journal line and the old rows stay as they were', () => {
    const s = legacyState()
    // the old interacțiune post is not a card; the creation post is
    expect(feedItems(s, {}, null).map((i) => i.id)).toEqual(['s-1'])
    const linked = must(linkAccount(s, { network: 'instagram', handle: 'mihnea.demo' }, fanActor('f-2'), NOW))
    const r = must(confirmReply(linked.state, 's-1', fanActor('f-2'), later(1)))
    expect(r.state.journal.slice(0, 3)).toEqual(s.journal)
    expect(r.state.journal).toHaveLength(4)
    expect(r.state.journal[3]).toMatchObject({ seq: 4, reason: 'feed_reply', delta: 5 })
    expect(r.state.reactions).toBe(s.reactions)
    // written back to the store, only the new rows are added
    const store = oldStore()
    const prev = readState(store)
    writeState(store, prev, r.state)
    const keys = keysOf(store)
    expect(keys).toContain(`reply:${r.reply.id}`)
    expect(keys).toContain('journal:j-4')
    expect(keys.filter((k) => k.startsWith('reaction:'))).toHaveLength(3)
    expect(readState(store).journal.map((e) => e.reason)).toEqual(['submission_approved', 'like', 'comment', 'feed_reply'])
  })
})
