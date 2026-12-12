import { describe, expect, it } from 'vitest'
import { enterFan } from '../../src/domain/frontrow/fans'
import { balanceOf, journalIsConsistent } from '../../src/domain/frontrow/journal'
import { fanByRefCode, payReferral, refCodeOf, referralSummary, registerReferral } from '../../src/domain/frontrow/referrals'
import { decideSubmission, submitProof } from '../../src/domain/frontrow/submissions'
import type { FrontrowState } from '../../src/domain/frontrow/state'
import { codes, countingBytes, fanActor, later, must, NOW, ORG, seed } from './helpers'

const LINK = 'https://www.tiktok.com/@prieten/video/7400000000000000777'

async function newFan(state: FrontrowState, name: string, start: number) {
  const r = must(await enterFan(state, name, countingBytes(start), NOW))
  return { state: r.state, id: r.fan.id }
}

/** `friend` entered through the link of `inviter` and sent a proof to mission `missionId`. */
function invited(state: FrontrowState, friend: string, inviter: string, missionId = 'm-1') {
  const code = refCodeOf(state.fans.find((f) => f.id === inviter)!)
  const reg = must(registerReferral(state, friend, code, NOW)).state
  const sent = must(submitProof(reg, { missionId, link: LINK, way: 'propriu' }, fanActor(friend), later(1)))
  return { state: sent.state, submissionId: sent.submission.id }
}

describe('the personal link', () => {
  it('gives every fan, the seed ones too, a code of seven characters that finds that fan only', () => {
    const s = seed()
    const codesOf = s.fans.map(refCodeOf)
    expect(new Set(codesOf).size).toBe(s.fans.length)
    for (const f of s.fans) {
      expect(refCodeOf(f)).toMatch(/^[A-HJ-NP-Z2-9]{7}$/)
      expect(fanByRefCode(s, refCodeOf(f))?.id).toBe(f.id)
      expect(fanByRefCode(s, refCodeOf(f).toLowerCase())?.id).toBe(f.id)
    }
    expect(fanByRefCode(s, 'AAAAAAA')).toBeUndefined()
    expect(fanByRefCode(s, '')).toBeUndefined()
    expect(refCodeOf(s.fans[0])).toBe(refCodeOf({ ...s.fans[0] }))
  })
})

describe('referral: 200 points to the inviter, once per friend', () => {
  it('pays the inviter when the friend gets a first approved post', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    const { state: sent, submissionId } = invited(state, id, 'f-2')
    expect(balanceOf(sent.journal, 'f-2')).toBe(10) // the seed's two replies in the feed; nothing from the friend before the approval
    expect(referralSummary(sent, 'f-2')).toMatchObject({ friends: 1, paid: 0, points: 0 })
    const done = must(decideSubmission(sent, submissionId, { kind: 'approve' }, ORG, later(2)))
    expect(balanceOf(done.state.journal, 'f-2')).toBe(210)
    expect(done.state.journal.at(-1)).toMatchObject({ fanId: 'f-2', delta: 200, reason: 'referral', ref: id })
    expect(done.state.referrals[0].paidAt).not.toBeNull()
    expect(referralSummary(done.state, 'f-2')).toMatchObject({ friends: 1, paid: 1, points: 200 })
    expect(journalIsConsistent(done.state.journal)).toBe(true)
  })

  it('pays once per friend: a second approved post of the same friend pays nothing', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    const first = invited(state, id, 'f-2', 'm-1')
    let s = must(decideSubmission(first.state, first.submissionId, { kind: 'approve' }, ORG, later(2))).state
    const second = must(submitProof(s, { missionId: 'm-3', link: LINK, way: 'propriu' }, fanActor(id), later(3)))
    s = must(decideSubmission(second.state, second.submission.id, { kind: 'approve' }, ORG, later(4))).state
    expect(s.journal.filter((e) => e.reason === 'referral')).toHaveLength(1)
    expect(balanceOf(s.journal, 'f-2')).toBe(210)
    // approving the same post again changes nothing
    expect(must(decideSubmission(s, first.submissionId, { kind: 'approve' }, ORG, later(5))).alreadyApproved).toBe(true)
    // and the helper itself is idempotent
    expect(payReferral(s, id, later(6))).toBe(s)
  })

  it('pays nothing for a rejected post, and pays when a later post is approved', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    const first = invited(state, id, 'f-2', 'm-1')
    let s = must(decideSubmission(first.state, first.submissionId, { kind: 'reject', reason: 'Nu e public.' }, ORG, later(2))).state
    expect(s.journal.filter((e) => e.reason === 'referral')).toHaveLength(0)
    const again = must(submitProof(s, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(id), later(3)))
    s = must(decideSubmission(again.state, again.submission.id, { kind: 'approve' }, ORG, later(4))).state
    expect(s.journal.filter((e) => e.reason === 'referral').map((e) => e.fanId)).toEqual(['f-2'])
  })

  it('does not let a fan invite themselves', () => {
    const s = seed()
    expect(codes(registerReferral(s, 'f-2', refCodeOf(s.fans[1]), NOW))).toEqual(['ref_self'])
    expect(s.referrals).toHaveLength(0)
  })

  it('counts a friend for one inviter only, the first, and ignores a second link', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    const a = must(registerReferral(state, id, refCodeOf(state.fans[1]), NOW)).state // f-2
    expect(codes(registerReferral(a, id, refCodeOf(state.fans[2]), later(1)))).toEqual(['ref_already'])
    expect(a.referrals).toHaveLength(1)
    const sent = must(submitProof(a, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(id), later(2)))
    const done = must(decideSubmission(sent.state, sent.submission.id, { kind: 'approve' }, ORG, later(3))).state
    expect(done.journal.filter((e) => e.reason === 'referral').map((e) => e.fanId)).toEqual(['f-2'])
    expect(balanceOf(done.journal, 'f-3')).toBe(0) // the second inviter got nothing
  })

  it('refuses an unknown code and a friend who already has an approved post', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    expect(codes(registerReferral(state, id, 'ZZZZZZZ', NOW))).toEqual(['ref_unknown'])
    expect(codes(registerReferral(state, 'f-404', refCodeOf(state.fans[0]), NOW))).toEqual(['fan_missing'])
    // f-1 already has approved posts: not a new fan
    expect(codes(registerReferral(state, 'f-1', refCodeOf(state.fans[1]), NOW))).toEqual(['ref_not_new'])
  })

  it('writes the referral line only to an inviter who exists', async () => {
    const { state, id } = await newFan(seed(), 'Prietenul', 1)
    const s: FrontrowState = { ...state, referrals: [{ id, inviterId: 'f-404', at: NOW.toISOString(), paidAt: null }] }
    const sent = must(submitProof(s, { missionId: 'm-1', link: LINK, way: 'propriu' }, fanActor(id), later(1)))
    const done = must(decideSubmission(sent.state, sent.submission.id, { kind: 'approve' }, ORG, later(2))).state
    expect(done.journal.filter((e) => e.reason === 'referral')).toHaveLength(0)
  })
})

describe('a mission of the retired type "interacțiune" (written before 1 December)', () => {
  const retired = (): FrontrowState => ({ ...seed(), missions: seed().missions.map((m) => (m.id === 'm-2' ? { ...m, type: 'interactiune' as const } : m)) })

  it('takes no new proof: it is retired, not open', async () => {
    const { state, id } = await newFan(retired(), 'Comentator', 1)
    expect(codes(submitProof(state, { missionId: 'm-2', link: 'https://www.instagram.com/p/DEMOcomentator/', way: 'propriu' }, fanActor(id), later(1)))).toEqual(['mission_not_open'])
  })

  it('can still decide a proof sent earlier, and writes no points for it (as before)', async () => {
    const { state, id } = await newFan(retired(), 'Comentator', 1)
    const old = { id: 's-77', missionId: 'm-2', fanId: id, link: 'https://www.instagram.com/p/DEMOcomentator/', host: 'instagram' as const, way: 'propriu' as const, status: 'de_aprobat' as const, rejectReason: null, createdAt: NOW.toISOString(), decidedAt: null, decidedBy: null, views: null, viewsAt: null, viewsSource: null }
    const done = must(decideSubmission({ ...state, submissions: [...state.submissions, old] }, 's-77', { kind: 'approve' }, ORG, later(2)))
    expect(done.submission.status).toBe('aprobata')
    expect(balanceOf(done.state.journal, id)).toBe(0)
    expect(done.state.journal).toHaveLength(state.journal.length)
  })
})
