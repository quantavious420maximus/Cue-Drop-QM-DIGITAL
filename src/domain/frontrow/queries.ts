import { artistOfPost, feedItems, feedTotals } from './feed'
import { balanceOf, lifetimeOf } from './journal'
import { rankArtist } from './leaderboard'
import { refCodeOf, referralSummary, type ReferralSummary } from './referrals'
import { availableOf, heldOf, requestsOf, type RequestRow } from './rewards'
import { progressToNext, type LevelProgress } from './levels'
import { missionState, type MissionState } from './missions'
import { pointsOfSubmission } from './submissions'
import type { Artist, Fan, FeedPost, FrontrowState, JournalEntry, Mission, Submission } from './state'
import { viewsToPoints } from './views'

export interface MissionRow {
  mission: Mission
  artist: Artist | undefined
  state: MissionState
}

/** The missions a fan sees: approved ones only. Open first (soonest deadline first), then the rest by deadline. */
export function missionRows(state: FrontrowState, now: Date): MissionRow[] {
  return rowsOf(state.missions.filter((m) => m.review === 'aprobata'), state, now)
}

/** Artists' proposals waiting for the organiser, oldest first. */
export function proposalRows(state: FrontrowState, now: Date): MissionRow[] {
  return rowsOf(state.missions.filter((m) => m.review === 'propusa' && m.type !== 'interactiune'), state, now).sort((a, b) => a.mission.createdAt.localeCompare(b.mission.createdAt))
}

function rowsOf(missions: Mission[], state: FrontrowState, now: Date): MissionRow[] {
  const rows = missions.map((mission) => ({ mission, artist: state.artists.find((a) => a.id === mission.artistId), state: missionState(mission, now) }))
  const order = (r: MissionRow) => (r.state === 'open' ? 0 : 1)
  return rows.sort((a, b) => order(a) - order(b) || a.mission.deadline.localeCompare(b.mission.deadline))
}

export interface SubmissionRow {
  submission: Submission
  mission: Mission | undefined
  artist: Artist | undefined
  fan: Fan | undefined
  /** Points this post has brought so far: base plus views. */
  points: number
  /** What the views of this post are worth, with the cap. */
  viewsPoints: number
}

const rowOf = (state: FrontrowState, submission: Submission): SubmissionRow => {
  const mission = state.missions.find((m) => m.id === submission.missionId)
  return {
    submission,
    mission,
    artist: state.artists.find((a) => a.id === mission?.artistId),
    fan: state.fans.find((f) => f.id === submission.fanId),
    points: pointsOfSubmission(state, submission),
    viewsPoints: submission.views === null ? 0 : viewsToPoints(submission.views),
  }
}

/** One line of "where my points come from": the entry and a short text about its source (a mission title, a post of a fan, a reward). */
export interface PointsLine {
  entry: JournalEntry
  /** The artist the points were earned for, when they belong to one. */
  artist: Artist | undefined
  /** Mission title, reward name or the name of the fan whose post was liked; empty when the reason says it all. */
  about: string
  /** An invented friend's or fan's name for referral and engagement lines. */
  who: string
}

export interface FanDashboard {
  fan: Fan
  balance: number
  /** Points promised to requests that wait for an organiser. */
  held: number
  /** The balance less the held points: what can be spent now. */
  available: number
  requests: RequestRow[]
  referral: ReferralSummary
  /** The place in each artist's all-time board, for the artists where the fan has points. */
  ranks: { artist: Artist; rank: number; of: number; points: number }[]
  /** The 20 latest journal lines, newest first. */
  recent: PointsLine[]
  lifetime: number
  progress: LevelProgress
  submissions: SubmissionRow[]
  /** Missions this fan has not sent a proof for yet and that still take proofs. */
  openMissions: MissionRow[]
}

export function fanDashboard(state: FrontrowState, fanId: string, now: Date): FanDashboard | null {
  const fan = state.fans.find((f) => f.id === fanId)
  if (!fan) return null
  const lifetime = lifetimeOf(state.journal, fanId)
  const mine = state.submissions.filter((s) => s.fanId === fanId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const sentTo = new Set(mine.filter((s) => s.status !== 'respinsa').map((s) => s.missionId))
  const ranks = state.artists
    .map((artist) => {
      const all = rankArtist(state, artist.id, { kind: 'total' })
      const me = all.find((r) => r.fanId === fanId)
      return me ? { artist, rank: me.rank, of: all.length, points: me.points } : null
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
  return {
    fan,
    balance: balanceOf(state.journal, fanId),
    held: heldOf(state, fanId),
    available: availableOf(state, fanId),
    requests: requestsOf(state, fanId),
    referral: referralSummary(state, fanId) ?? { code: refCodeOf(fan), friends: 0, paid: 0, points: 0 },
    ranks,
    recent: recentLines(state, fanId, 20),
    lifetime,
    progress: progressToNext(lifetime),
    submissions: mine.map((s) => rowOf(state, s)),
    openMissions: missionRows(state, now).filter((r) => r.state === 'open' && !sentTo.has(r.mission.id)),
  }
}

/** The latest `limit` journal lines of a fan, newest first, each with what it came from. */
export function recentLines(state: FrontrowState, fanId: string, limit: number): PointsLine[] {
  return state.journal
    .filter((e) => e.fanId === fanId)
    .sort((a, b) => b.seq - a.seq)
    .slice(0, limit)
    .map((entry) => {
      let about = ''
      let who = ''
      let artistId: string | undefined
      const missionOf = (submissionId: string | undefined) => state.missions.find((m) => m.id === state.submissions.find((s) => s.id === submissionId)?.missionId)
      if (entry.reason === 'submission_approved' || entry.reason === 'views') {
        const m = missionOf(entry.ref.split('#')[0])
        about = m?.title ?? ''
        artistId = m?.artistId
      } else if (entry.reason === 'like' || entry.reason === 'comment') {
        const post = state.submissions.find((s) => s.id === state.reactions.find((r) => r.id === entry.ref)?.submissionId)
        const m = missionOf(post?.id)
        who = state.fans.find((f) => f.id === post?.fanId)?.name ?? ''
        about = m?.title ?? ''
        artistId = m?.artistId
      } else if (entry.reason === 'feed_reply') {
        const reply = state.replies.find((r) => r.id === entry.ref)
        const item = feedItems(state, {}, null).find((i) => i.id === reply?.postId)
        who = item?.author ?? ''
        about = item?.caption ?? ''
        artistId = artistOfPost(state, reply?.postId ?? '') ?? undefined
      } else if (entry.reason === 'referral') {
        who = state.fans.find((f) => f.id === entry.ref)?.name ?? ''
      } else if (entry.reason === 'bonus') {
        artistId = entry.ref.split(':')[0]
        about = entry.ref.split(':')[1] ?? ''
      } else if (entry.reason === 'reward_spent') {
        about = state.rewards.find((r) => r.id === state.requests.find((q) => q.id === entry.ref)?.rewardId)?.name ?? ''
      }
      return { entry, artist: state.artists.find((a) => a.id === artistId), about, who }
    })
}

/** Waiting submissions, oldest first: the one that waited longest is decided first. */
export function approvalQueue(state: FrontrowState): SubmissionRow[] {
  return state.submissions.filter((s) => s.status === 'de_aprobat').sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((s) => rowOf(state, s))
}

export interface MissionResult {
  mission: Mission
  artist: Artist | undefined
  submissions: number
  approved: number
  pending: number
  rejected: number
  /** The sum of the MODEL views of the approved posts. Not a measurement. */
  modelViews: number
  /** Replies confirmed in the feed to the approved posts of this mission, and the points they gave. */
  feedReplies: number
  feedPoints: number
}

export function missionResults(state: FrontrowState): MissionResult[] {
  return state.missions.filter((m) => m.review === 'aprobata').map((mission) => {
    const subs = state.submissions.filter((s) => s.missionId === mission.id)
    const approved = subs.filter((s) => s.status === 'aprobata')
    const replies = state.replies.filter((r) => subs.some((s) => s.id === r.postId))
    return {
      feedReplies: replies.length,
      feedPoints: replies.reduce((n, r) => n + r.points, 0),
      mission,
      artist: state.artists.find((a) => a.id === mission.artistId),
      submissions: subs.length,
      approved: approved.length,
      pending: subs.filter((s) => s.status === 'de_aprobat').length,
      rejected: subs.filter((s) => s.status === 'respinsa').length,
      modelViews: approved.reduce((n, s) => n + (s.views ?? 0), 0),
    }
  })
}

/** The submission of a fan for a mission that still counts, if any. */
export const activeSubmissionOf = (state: FrontrowState, fanId: string, missionId: string): Submission | undefined =>
  state.submissions.find((s) => s.fanId === fanId && s.missionId === missionId && s.status !== 'respinsa')

export interface ArtistPanel {
  artist: Artist
  /** Every mission of this act, with the ones still waiting for the organiser and the ones declined. */
  missions: MissionRow[]
  /** Approved posts made for this act, newest first. The only posts an artist reads. */
  posts: SubmissionRow[]
  totals: { posts: number; approved: number; /** The sum of MODEL views of the approved posts. Not a measurement. */ modelViews: number; /** Replies confirmed in the feed to this act's posts and to fans' posts made for it. */ feedReplies: number; /** The artist's own posts in the feed. */ feedPosts: number }
  /** The artist's posts in the feed, newest first. */
  feedPosts: FeedPost[]
}

/** What an artist sees: their own act and nothing else. Posts that are waiting or rejected stay with the organiser. */
export function artistPanel(state: FrontrowState, artistId: string, now: Date): ArtistPanel | null {
  const artist = state.artists.find((a) => a.id === artistId)
  if (!artist) return null
  const own = state.missions.filter((m) => m.artistId === artistId)
  const ids = new Set(own.map((m) => m.id))
  const subs = state.submissions.filter((s) => ids.has(s.missionId))
  const approved = subs.filter((s) => s.status === 'aprobata')
  return {
    artist,
    missions: rowsOf(own, state, now),
    posts: approved.sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? '')).map((s) => rowOf(state, s)),
    totals: { posts: subs.length, approved: approved.length, modelViews: approved.reduce((n, s) => n + (s.views ?? 0), 0), feedReplies: feedTotals(state, artistId).replies, feedPosts: feedTotals(state, artistId).posts },
    feedPosts: state.feedPosts.filter((p) => p.artistId === artistId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  }
}

export const artistBySlug = (state: FrontrowState, slug: string): Artist | undefined => state.artists.find((a) => a.slug === slug)
