import { describe, expect, it } from 'vitest'
import { balanceOf, journalIsConsistent } from '../../src/domain/frontrow/journal'
import { closeMission } from '../../src/domain/frontrow/missions'
import { enterFan } from '../../src/domain/frontrow/fans'
import { decideSubmission, submitProof, syncViews } from '../../src/domain/frontrow/submissions'
import { viewsToPoints } from '../../src/domain/frontrow/views'
import type { FrontrowState } from '../../src/domain/frontrow/state'
import { artistActor, codes, countingBytes, fanActor, ORG, later, must, NOW, seed } from './helpers'

const LINK = 'https://www.tiktok.com/@ana/video/1'

async function withNewFan(): Promise<{ state: FrontrowState; fanId: string }> {
  const { state, fan } = must(await enterFan(seed(), 'Ana Nouă', countingBytes(), NOW))
  return { state, fanId: fan.id }
}

describe('submitting a proof', () => {
  it('puts a valid link in the queue as "de aprobat", labelled with its network', async () => {
    const { state, fanId } = await withNewFan()
    const r = must(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW))
    expect(r.submission).toMatchObject({ status: 'de_aprobat', host: 'tiktok', way: 'propriu', fanId, views: null, rejectReason: null })
    expect(r.state.submissions).toHaveLength(seed().submissions.length + 1)
  })

  it('allows only one active submission per fan per mission', async () => {
    const { state, fanId } = await withNewFan()
    const once = must(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW)).state
    expect(codes(submitProof(once, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW))).toEqual(['already_submitted'])
    // a different mission is fine
    expect(submitProof(once, { missionId: 'm-3', link: LINK, way: 'propriu' }, fanActor(fanId), NOW).ok).toBe(true)
    // an approved one still blocks
    const s = once.submissions.at(-1)!
    const approved = must(decideSubmission(once, s.id, { kind: 'approve' }, ORG, NOW)).state
    expect(codes(submitProof(approved, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW))).toEqual(['already_submitted'])
  })

  it('frees the place after a rejection', () => {
    // f-4 was rejected on m-3 in the seed
    const r = submitProof(seed(), { missionId: 'm-3', link: 'https://www.tiktok.com/@ilinca/video/9', way: 'propriu' }, fanActor('f-4'), NOW)
    expect(r.ok).toBe(true)
  })

  it('does not take another fan\'s place', async () => {
    const { state, fanId } = await withNewFan()
    // f-1 already has m-1; the new fan does not
    expect(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW).ok).toBe(true)
  })

  it('refuses a bad link, with the code of the problem', async () => {
    const { state, fanId } = await withNewFan()
    expect(codes(submitProof(state, { missionId: 'm-1', link: 'javascript:alert(1)', way: 'propriu' }, fanActor(fanId), NOW))).toEqual(['link_scheme'])
    expect(codes(submitProof(state, { missionId: 'm-1', link: 'hello', way: 'propriu' }, fanActor(fanId), NOW))).toEqual(['link_invalid'])
  })

  it('does not take proofs after the deadline or after the label closed the mission', async () => {
    const { state, fanId } = await withNewFan()
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), later(24 * 13)))).toEqual(['mission_not_open'])
    const closed = must(closeMission(state, 'm-1', ORG, NOW)).state
    expect(codes(submitProof(closed, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(fanId), NOW))).toEqual(['mission_not_open'])
  })

  it('is honest about the ways that are not built yet, and about ways the mission does not allow', async () => {
    const { state, fanId } = await withNewFan()
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'ai' }, fanActor(fanId), NOW))).toEqual(['way_not_ready'])
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'clipuri' }, fanActor(fanId), NOW))).toEqual(['way_not_ready'])
    // m-2 only allows "propriu"
    expect(codes(submitProof(state, { missionId: 'm-2', link: LINK, way: 'ai' }, fanActor(fanId), NOW))).toEqual(['way_not_allowed'])
  })

  it('is for fans who exist, and for fans only', async () => {
    const { state } = await withNewFan()
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, null, NOW))).toEqual(['not_allowed'])
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, ORG, NOW))).toEqual(['not_allowed'])
    expect(codes(submitProof(state, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor('f-404'), NOW))).toEqual(['fan_missing'])
    expect(codes(submitProof(state, { missionId: 'm-99', link: LINK, way: 'propriu' }, fanActor('f-1'), NOW))).toEqual(['mission_missing'])
  })
})

describe('deciding a submission', () => {
  it('approval writes the base points of the mission to the journal, once', () => {
    const state = seed()
    const before = balanceOf(state.journal, 'f-2')
    const first = must(decideSubmission(state, 's-2', { kind: 'approve' }, ORG, NOW))
    expect(first.alreadyApproved).toBe(false)
    expect(first.submission).toMatchObject({ status: 'aprobata', decidedBy: 'organizator', viewsSource: 'model' })
    expect(balanceOf(first.state.journal, 'f-2')).toBe(before + 100)
    const entry = first.state.journal.at(-1)!
    expect(entry).toMatchObject({ fanId: 'f-2', delta: 100, reason: 'submission_approved', ref: 's-2' })
  })

  it('is idempotent: approving again adds nothing', () => {
    const first = must(decideSubmission(seed(), 's-2', { kind: 'approve' }, ORG, NOW))
    const second = must(decideSubmission(first.state, 's-2', { kind: 'approve' }, ORG, later(3)))
    expect(second.alreadyApproved).toBe(true)
    expect(second.state.journal).toHaveLength(first.state.journal.length)
    expect(second.state.journal).toEqual(first.state.journal)
    expect(second.submission.decidedAt).toBe(NOW.toISOString())
    expect(journalIsConsistent(second.state.journal)).toBe(true)
  })

  it('lets the organiser decide, but not a member, an artist or nobody', () => {
    expect(must(decideSubmission(seed(), 's-2', { kind: 'approve' }, ORG, NOW)).submission.decidedBy).toBe('organizator')
    expect(codes(decideSubmission(seed(), 's-2', { kind: 'approve' }, artistActor('a-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(decideSubmission(seed(), 's-2', { kind: 'approve' }, fanActor('f-2'), NOW))).toEqual(['not_allowed'])
    expect(codes(decideSubmission(seed(), 's-2', { kind: 'approve' }, null, NOW))).toEqual(['not_allowed'])
  })

  it('rejects with a reason the fan can read, and gives no points', () => {
    const state = seed()
    const r = must(decideSubmission(state, 's-3', { kind: 'reject', reason: '  Clipul nu folosește piesa.  ' }, ORG, NOW))
    expect(r.submission).toMatchObject({ status: 'respinsa', rejectReason: 'Clipul nu folosește piesa.' })
    expect(r.state.journal).toEqual(state.journal)
  })

  it('does not reject without a reason', () => {
    expect(codes(decideSubmission(seed(), 's-3', { kind: 'reject', reason: '  ' }, ORG, NOW))).toEqual(['reject_reason'])
    expect(codes(decideSubmission(seed(), 's-3', { kind: 'reject', reason: 'x'.repeat(300) }, ORG, NOW))).toEqual(['reject_reason_long'])
  })

  it('does not undo a decision', () => {
    const state = seed()
    expect(codes(decideSubmission(state, 's-1', { kind: 'reject', reason: 'Prea târziu' }, ORG, NOW))).toEqual(['already_decided'])
    expect(codes(decideSubmission(state, 's-5', { kind: 'approve' }, ORG, NOW))).toEqual(['already_decided'])
    expect(codes(decideSubmission(state, 's-5', { kind: 'reject', reason: 'Din nou' }, ORG, NOW))).toEqual(['already_decided'])
    expect(codes(decideSubmission(state, 's-99', { kind: 'approve' }, ORG, NOW))).toEqual(['submission_missing'])
  })

  it('may approve a waiting submission after its mission closed', () => {
    const closed = must(closeMission(seed(), 'm-1', ORG, NOW)).state
    expect(decideSubmission(closed, 's-2', { kind: 'approve' }, ORG, later(5)).ok).toBe(true)
  })
})

describe('views and their points', () => {
  it('adds the points the views have earned, once, and never past the cap', () => {
    const state = seed()
    const t1 = later(24 * 3)
    const a = must(syncViews(state, ORG, t1))
    expect(a.pointsAdded).toBeGreaterThan(0)
    const again = must(syncViews(a.state, ORG, t1))
    expect(again.pointsAdded).toBe(0)
    expect(again.state.journal).toEqual(a.state.journal)
    const farFuture = must(syncViews(a.state, ORG, later(24 * 400)))
    const s1 = farFuture.state.submissions.find((s) => s.id === 's-1')!
    const viewPoints = farFuture.state.journal.filter((e) => e.reason === 'views' && e.ref.startsWith('s-1#')).reduce((n, e) => n + e.delta, 0)
    expect(viewPoints).toBe(viewsToPoints(s1.views ?? 0))
    expect(viewPoints).toBeLessThanOrEqual(200)
    expect(journalIsConsistent(farFuture.state.journal)).toBe(true)
  })

  it('moves the lifetime points but leaves rejected and waiting posts alone', () => {
    const state = seed()
    const out = must(syncViews(state, ORG, later(24 * 30)))
    expect(out.state.submissions.find((s) => s.id === 's-2')?.views).toBeNull()
    expect(out.state.submissions.find((s) => s.id === 's-5')?.views).toBeNull()
    // the points of f-2 are two replies in the feed, not the views of a waiting post
    expect(out.state.journal.filter((e) => e.fanId === 'f-2').map((e) => e.reason)).toEqual(['feed_reply', 'feed_reply'])
  })

  it('is for staff only', () => {
    expect(codes(syncViews(seed(), fanActor('f-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(syncViews(seed(), null, NOW))).toEqual(['not_allowed'])
  })
})
