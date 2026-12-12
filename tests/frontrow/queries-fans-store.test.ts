import { describe, expect, it } from 'vitest'
import { freshStore, previewReset, resetDemoData } from '../../src/domain/reset'
import { DICT } from '../../src/lib/i18n'
import { enterFan } from '../../src/domain/frontrow/fans'
import { journalIsConsistent, rebuildBalances } from '../../src/domain/frontrow/journal'
import { approvalQueue, artistBySlug, artistPanel, fanDashboard, missionResults, missionRows, proposalRows } from '../../src/domain/frontrow/queries'
import { seedFrontrow } from '../../src/domain/frontrow/seed'
import { decideSubmission } from '../../src/domain/frontrow/submissions'
import { readState, writeState } from '../../src/domain/frontrow/store'
import { countingBytes, later, must, NOW, ORG, seed } from './helpers'

describe('demo seed', () => {
  it('has two invented artists, three open missions plus one proposal, a few fans, all marked demo', () => {
    const s = seed()
    expect(s.artists).toHaveLength(2)
    expect(s.missions.filter((m) => m.review === 'aprobata')).toHaveLength(3)
    expect(s.missions.filter((m) => m.review === 'propusa')).toHaveLength(1)
    expect(s.fans.length).toBeGreaterThanOrEqual(3)
    expect([...s.artists, ...s.fans, ...s.missions].every((x) => x.demo)).toBe(true)
  })
  it('has a journal that matches its approved submissions and is consistent', () => {
    const s = seed()
    expect(journalIsConsistent(s.journal)).toBe(true)
    expect(Object.fromEntries(rebuildBalances(s.journal))).toEqual({ 'f-1': 160, 'f-2': 10, 'f-4': 5, 'f-5': 1210 })
    expect(s.missions.every((m) => m.deadline > NOW.toISOString())).toBe(true)
  })
  it('contains no em dash', () => {
    expect(JSON.stringify(seed())).not.toContain(String.fromCharCode(0x2014))
  })
})

describe('views of the data', () => {
  it('builds the dashboard of a fan from the journal', () => {
    const d = fanDashboard(seed(), 'f-1', NOW)!
    expect(d.balance).toBe(160)
    expect(d.lifetime).toBe(160)
    expect(d.progress).toMatchObject({ level: 'fan', next: 'superfan', pointsToNext: 840 })
    expect(d.submissions.map((r) => r.submission.id)).toEqual(['s-4', 's-1'])
    expect(d.submissions.find((r) => r.submission.id === 's-1')?.points).toBe(100)
    expect(d.openMissions.map((r) => r.mission.id)).toEqual(['m-3'])
    expect(fanDashboard(seed(), 'nobody', NOW)).toBeNull()
  })
  it('hides proposals from fans and lists them for the organiser', () => {
    expect(missionRows(seed(), NOW).map((r) => r.mission.id)).not.toContain('m-4')
    expect(proposalRows(seed(), NOW).map((r) => r.mission.id)).toEqual(['m-4'])
    expect(missionResults(seed()).map((r) => r.mission.id)).not.toContain('m-4')
  })
  it('lists open missions first, and marks the expired ones', () => {
    const rows = missionRows(seed(), later(24 * 13))
    expect(rows.map((r) => `${r.mission.id}:${r.state}`)).toEqual(['m-3:open', 'm-2:expired', 'm-1:expired'])
  })
  it('queues the waiting submissions, oldest first', () => {
    expect(approvalQueue(seed()).map((r) => r.submission.id)).toEqual(['s-2', 's-3'])
  })
  it('counts the results of each mission', () => {
    const r = missionResults(seed()).find((x) => x.mission.id === 'm-1')!
    expect(r).toMatchObject({ submissions: 3, approved: 1, pending: 2, rejected: 0 })
    expect(r.modelViews).toBeGreaterThan(0)
  })
})

describe('the store of Scena', () => {
  it('seeds into the one collection, reads back the state it was built from, and the reset brings it back', async () => {
    const store = freshStore(NOW)
    expect(store.frontrow.size).toBe(45)
    const state = readState(store)
    expect(state.artists).toHaveLength(2)
    expect(state.missions).toHaveLength(4)
    expect(state.submissions).toHaveLength(5)
    expect(journalIsConsistent(state.journal)).toBe(true)
    expect(Object.fromEntries(rebuildBalances(state.journal))).toEqual({ 'f-1': 160, 'f-2': 10, 'f-4': 5, 'f-5': 1210 })
    const prev = readState(store)
    writeState(store, prev, must(await enterFan(prev, 'Trecător', countingBytes(2), NOW)).state)
    expect(readState(store).fans).toHaveLength(6)
    resetDemoData(store, NOW)
    expect(readState(store).fans.map((f) => f.name)).toEqual(['Corina D.', 'Mihnea T.', 'Sasha P.', 'Ilinca R.', 'Radu M.'])
  })

  it('writes only what changed, and never removes a record', async () => {
    const store = freshStore(NOW)
    const before = new Map(store.frontrow.entries())
    const prev = readState(store)
    const out = must(await enterFan(prev, 'Nou', countingBytes(1), NOW))
    writeState(store, prev, out.state)
    expect(store.frontrow.size).toBe(before.size + 1)
    for (const [key, row] of before) expect(store.frontrow.get(key)).toBe(row)
    expect(readState(store).fans.map((f) => f.name)).toEqual(['Corina D.', 'Mihnea T.', 'Sasha P.', 'Ilinca R.', 'Radu M.', 'Nou'])
    writeState(store, prev, prev)
    expect(store.frontrow.size).toBe(before.size + 1)
  })

  it('keeps the points journal in order and the entry attempts with the meta row', () => {
    const store = freshStore(NOW)
    const prev = readState(store)
    const next = must(decideSubmission(prev, 's-2', { kind: 'approve' }, ORG, NOW))
    writeState(store, prev, { ...next.state, entryAttempts: { start: 5, count: 2 } })
    const state = readState(store)
    expect(state.journal.map((e) => e.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(state.entryAttempts).toEqual({ start: 5, count: 2 })
    expect(readState(freshStore(NOW)).entryAttempts).toEqual({ start: 0, count: 0 })
  })

  it('is in the list of what „Pornește de la zero” erases, under its own group, and the reset restores the starting rows', async () => {
    const store = freshStore(NOW)
    expect(previewReset(store, NOW).rows.find((r) => r.group === 'frontrow')).toBeUndefined()
    const prev = readState(store)
    const joined = must(await enterFan(prev, 'Pentru listă', countingBytes(4), NOW))
    writeState(store, prev, must(decideSubmission(joined.state, 's-2', { kind: 'approve' }, ORG, NOW)).state)
    const row = previewReset(store, NOW).rows.find((r) => r.group === 'frontrow')
    // the new fan, the journal line and the new meta are erased; the approved submission and its points are changed (counted as erased and restored)
    expect(row?.erased).toBeGreaterThanOrEqual(3)
    expect(row?.restored).toBeGreaterThanOrEqual(1)
    expect(previewReset(store, NOW).rows.find((r) => r.group === 'other')).toBeUndefined()
  })

  it('seeding twice does not duplicate and does not touch what is there', () => {
    const store = freshStore(NOW)
    const size = store.frontrow.size
    seedFrontrow(store, new Date(NOW.getTime() + 86_400_000))
    expect(store.frontrow.size).toBe(size)
  })
})

describe('the artist panel', () => {
  it('finds an artist by the slug of their address', () => {
    expect(artistBySlug(seed(), 'sera-voinic')?.id).toBe('a-1')
    expect(artistBySlug(seed(), 'nobody')).toBeUndefined()
  })
  it('shows only the artist\'s own missions, approved posts and totals', () => {
    const p = artistPanel(seed(), 'a-1', NOW)!
    expect(p.missions.map((r) => r.mission.id).sort()).toEqual(['m-1', 'm-2'])
    expect(p.posts.map((r) => r.submission.id).sort()).toEqual(['s-1', 's-4'])
    expect(p.posts.every((r) => r.submission.status === 'aprobata')).toBe(true)
    expect(p.totals).toMatchObject({ posts: 4, approved: 2 })
    expect(p.totals.modelViews).toBeGreaterThan(0)
  })
  it('keeps one artist away from the other\'s posts, and shows their own proposals with a state', () => {
    const p = artistPanel(seed(), 'a-2', NOW)!
    expect(p.posts).toHaveLength(0)
    expect(p.missions.map((r) => `${r.mission.id}:${r.state}`).sort()).toEqual(['m-3:open', 'm-4:proposed'])
    expect(p.totals).toEqual({ posts: 1, approved: 0, modelViews: 0, feedReplies: 0, feedPosts: 2 })
    expect(p.feedPosts.map((x) => x.id)).toEqual(['p-4', 'p-3'])
    expect(artistPanel(seed(), 'a-404', NOW)).toBeNull()
  })
})

describe('dictionary', () => {
  const EM = String.fromCharCode(0x2014)
  it('has the same keys in both languages, none empty, and no em dash', () => {
    expect(Object.keys(DICT.en).sort()).toEqual(Object.keys(DICT.ro).sort())
    for (const lang of ['ro', 'en'] as const) {
      for (const [key, text] of Object.entries(DICT[lang])) {
        expect(text.length, `${lang} ${key}`).toBeGreaterThan(0)
        expect(text.includes(EM), `${lang} ${key}`).toBe(false)
      }
    }
  })
})
