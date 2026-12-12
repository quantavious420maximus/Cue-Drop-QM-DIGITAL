import { LIVE_WAYS, POINTS, type PointsConfig } from './config'
import { may } from './access'
import { appendPoints, earnedFrom } from './journal'
import { submissionPoints, missionState, nextId } from './missions'
import { payReferral } from './referrals'
import { parseProofLink } from './proof'
import { fail, ok, type Result } from './result'
import type { Actor, FrontrowState, Submission, Way } from './state'
import { modelViews, viewsToPoints } from './views'

const NOT_ALLOWED = fail('not_allowed', 'Your role may not do this.')

/** A submission that still counts against the one-per-mission rule: waiting or approved. A rejected one frees the place. */
export const isActive = (s: Pick<Submission, 'status'>): boolean => s.status !== 'respinsa'

export interface NewSubmission {
  missionId: string
  link: string
  way: Way
}

export function submitProof(state: FrontrowState, input: NewSubmission, actor: Actor | null, now: Date): Result<{ state: FrontrowState; submission: Submission }> {
  if (!may(actor, 'submission.create') || !actor?.fanId) return NOT_ALLOWED
  const fanId = actor.fanId
  if (!state.fans.some((f) => f.id === fanId)) return fail('fan_missing', 'Enter first.')
  const mission = state.missions.find((m) => m.id === input.missionId)
  if (!mission) return fail('mission_missing', 'This mission does not exist.')
  if (missionState(mission, now) !== 'open') return fail('mission_not_open', 'This mission no longer takes proofs.')
  if (!mission.ways.includes(input.way)) return fail('way_not_allowed', 'This way is not allowed for this mission.')
  if (!(LIVE_WAYS as readonly Way[]).includes(input.way)) return fail('way_not_ready', 'This way comes in the next tranche.')
  if (state.submissions.some((s) => s.missionId === mission.id && s.fanId === fanId && isActive(s))) return fail('already_submitted', 'You already sent a proof for this mission.')
  const proof = parseProofLink(input.link)
  if (!proof.ok) return proof
  const submission: Submission = {
    id: nextId('s', state.submissions.map((s) => s.id)),
    missionId: mission.id,
    fanId,
    link: proof.value.url,
    host: proof.value.host,
    way: input.way,
    status: 'de_aprobat',
    rejectReason: null,
    createdAt: now.toISOString(),
    decidedAt: null,
    decidedBy: null,
    views: null,
    viewsAt: null,
    viewsSource: null,
  }
  return ok({ state: { ...state, submissions: [...state.submissions, submission] }, submission })
}

export type Decision = { kind: 'approve' } | { kind: 'reject'; reason: string }

export interface Decided {
  state: FrontrowState
  submission: Submission
  /** True when approving found the submission already approved: the journal is untouched. */
  alreadyApproved: boolean
}

/**
 * Approval by the label or a moderator. It writes the base points of the mission to the journal once (none for an interaction with an outside post): approving again returns the
 * same result and adds nothing. A rejection needs a reason the fan can read.
 */
export function decideSubmission(state: FrontrowState, submissionId: string, decision: Decision, actor: Actor | null, now: Date): Result<Decided> {
  if (!may(actor, 'submission.decide') || !actor) return NOT_ALLOWED
  const sub = state.submissions.find((s) => s.id === submissionId)
  if (!sub) return fail('submission_missing', 'This submission does not exist.')
  const mission = state.missions.find((m) => m.id === sub.missionId)
  if (!mission) return fail('mission_missing', 'This mission does not exist.')

  if (decision.kind === 'approve') {
    if (sub.status === 'aprobata') return ok({ state, submission: sub, alreadyApproved: true })
    if (sub.status === 'respinsa') return fail('already_decided', 'This submission was already rejected.')
    // an interaction with an artist post on an outside network gives no automatic points (see `approvalPoints`)
    const base = submissionPoints(mission, sub.createdAt)
    let journal = state.journal
    if (base > 0) {
      const written = appendPoints(journal, { fanId: sub.fanId, delta: base, reason: 'submission_approved', ref: sub.id }, now)
      if (!written.ok) return written
      journal = written.value.journal
    }
    const approved: Submission = {
      ...sub,
      status: 'aprobata',
      decidedAt: now.toISOString(),
      decidedBy: actor.role,
      rejectReason: null,
      views: modelViews(sub.id, now, now),
      viewsAt: now.toISOString(),
      viewsSource: 'model',
    }
    const approvedState: FrontrowState = { ...state, journal, submissions: state.submissions.map((s) => (s.id === sub.id ? approved : s)) }
    // the first approved post of a friend who came in through a personal link pays the inviter, once
    return ok({ state: payReferral(approvedState, sub.fanId, now), submission: approved, alreadyApproved: false })
  }

  const reason = decision.reason.trim()
  if (sub.status !== 'de_aprobat') return fail('already_decided', sub.status === 'aprobata' ? 'This submission was already approved.' : 'This submission was already rejected.')
  if (reason.length < 3) return fail('reject_reason', 'Write the reason, so the fan can read it.')
  if (reason.length > 280) return fail('reject_reason_long', 'The reason is too long.')
  const rejected: Submission = { ...sub, status: 'respinsa', rejectReason: reason, decidedAt: now.toISOString(), decidedBy: actor.role }
  return ok({ state: { ...state, submissions: state.submissions.map((s) => (s.id === sub.id ? rejected : s)) }, submission: rejected, alreadyApproved: false })
}

/**
 * Brings the (model) views of every approved post to `now` and writes the points they have earned since: the difference between what the
 * views are worth in total (with the cap) and what the journal already holds for that post. Running it twice in a row adds nothing.
 */
export function syncViews(state: FrontrowState, actor: Actor | null, now: Date, cfg: PointsConfig = POINTS): Result<{ state: FrontrowState; pointsAdded: number }> {
  if (!may(actor, 'views.sync')) return NOT_ALLOWED
  let journal = state.journal
  let added = 0
  const submissions = state.submissions.map((s) => {
    if (s.status !== 'aprobata' || !s.decidedAt) return s
    const views = Math.max(s.views ?? 0, modelViews(s.id, s.decidedAt, now))
    // a post of an interaction mission on an outside network earns nothing automatically, views included
    const total = state.missions.find((m) => m.id === s.missionId)?.type === 'interactiune' ? 0 : viewsToPoints(views, cfg)
    const already = journal.filter((e) => e.fanId === s.fanId && e.reason === 'views' && e.ref.startsWith(`${s.id}#`)).reduce((n, e) => n + e.delta, 0)
    const delta = total - already
    if (delta > 0) {
      const w = appendPoints(journal, { fanId: s.fanId, delta, reason: 'views', ref: `${s.id}#${total}` }, now)
      if (w.ok && !w.value.duplicate) {
        journal = w.value.journal
        added += delta
      }
    }
    return { ...s, views, viewsAt: now.toISOString(), viewsSource: 'model' as const }
  })
  return ok({ state: { ...state, journal, submissions }, pointsAdded: added })
}

/** Points one submission has brought: its base points and its view points. */
export const pointsOfSubmission = (state: FrontrowState, s: Submission): number => earnedFrom(state.journal, s.fanId, s.id)
