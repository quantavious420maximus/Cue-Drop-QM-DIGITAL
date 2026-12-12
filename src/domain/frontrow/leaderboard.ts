import { BONUS_POINTS, BOARD_SIZE } from './config'
import { may } from './access'
import { artistOfPost } from './feed'
import { appendPoints } from './journal'
import { bucharestDay, isWeekKey, weekKeyOf } from './periods'
import { fail, ok, type Result } from './result'
import type { Actor, FrontrowState, JournalEntry } from './state'

export type Period = { kind: 'month'; key: string } | { kind: 'total' } | { kind: 'week'; key: string }

export interface Ranked {
  rank: number
  fanId: string
  name: string
  points: number
}

/**
 * The artist a journal line counts for: points of a post (approval, views) and of a reaction to a post (the old like and comment, still read) belong to the artist of its mission,
 * and a reply in the feed to the artist of the post it was made to. Referrals, bonuses, spending and adjustments belong to none.
 */
function artistOfEntry(state: FrontrowState, e: JournalEntry): string | null {
  if (e.reason === 'feed_reply') return artistOfPost(state, state.replies.find((r) => r.id === e.ref)?.postId ?? '')
  let submissionId: string | undefined
  if (e.reason === 'submission_approved' || e.reason === 'views') submissionId = e.ref.split('#')[0]
  else if (e.reason === 'like' || e.reason === 'comment') submissionId = state.reactions.find((r) => r.id === e.ref)?.submissionId
  if (!submissionId) return null
  const sub = state.submissions.find((s) => s.id === submissionId)
  return state.missions.find((m) => m.id === sub?.missionId)?.artistId ?? null
}

/**
 * The full ranking of one artist in a period, best first. Only points earned for that artist count, and the end-of-week bonus does not, so
 * a bonus never raises a place. A tie is broken by the older fan (the smaller id), so the order is always the same.
 */
export function rankArtist(state: FrontrowState, artistId: string | readonly string[], period: Period): Ranked[] {
  const points = new Map<string, number>()
  for (const e of state.journal) {
    const artist = artistOfEntry(state, e)
    if (e.delta <= 0 || !artist || (typeof artistId === 'string' ? artistId !== artist : !artistId.includes(artist))) continue
    if (period.kind === 'month' && bucharestDay(e.at).slice(0, 7) !== period.key) continue
    if (period.kind === 'week' && weekKeyOf(e.at) !== period.key) continue
    points.set(e.fanId, (points.get(e.fanId) ?? 0) + e.delta)
  }
  const idNo = (id: string) => Number(id.slice(2)) || 0
  return [...points.entries()]
    .filter(([, p]) => p > 0)
    .sort((a, b) => b[1] - a[1] || idNo(a[0]) - idNo(b[0]))
    .map(([fanId, p], i) => ({ rank: i + 1, fanId, name: state.fans.find((f) => f.id === fanId)?.name ?? '', points: p }))
}

export interface Board {
  top: Ranked[]
  /** The viewer's own place, even below the top. Null when the viewer has no points here. */
  me: Ranked | null
  total: number
}

export function board(state: FrontrowState, artistId: string, period: Period, viewerFanId: string | null, size: number = BOARD_SIZE): Board {
  const all = rankArtist(state, artistId, period)
  return { top: all.slice(0, size), me: viewerFanId ? (all.find((r) => r.fanId === viewerFanId) ?? null) : null, total: all.length }
}

/** The bonus lines already written for one artist and week. */
export const bonusLines = (state: FrontrowState, artistId: string, week: string): JournalEntry[] => state.journal.filter((e) => e.reason === 'bonus' && e.ref.startsWith(`${artistId}:${week}:`))

export interface Granted {
  state: FrontrowState
  /** True when the bonus of this artist and week was granted before: nothing was added now. */
  alreadyGranted: boolean
  lines: JournalEntry[]
}

/**
 * The end-of-week bonus of one artist (500, 300, 150 for places 1 to 3), granted by an organiser, once per artist per week. Every line goes to
 * the journal with the place the fan held at that moment. Asking again for the same artist and week adds nothing. A week with nobody ranked
 * grants nothing and is refused, so it can still be granted when points arrive. A future week is refused.
 */
export function grantWeeklyBonus(state: FrontrowState, artistId: string, week: string, actor: Actor | null, now: Date): Result<Granted> {
  if (!may(actor, 'bonus.grant')) return fail('not_allowed', 'Your role may not do this.')
  if (!state.artists.some((a) => a.id === artistId)) return fail('artist_missing', 'This artist does not exist.')
  if (!isWeekKey(week) || week > weekKeyOf(now)) return fail('week_invalid', 'Choose the current week or an earlier one.')
  const before = bonusLines(state, artistId, week)
  if (before.length > 0) return ok({ state, alreadyGranted: true, lines: before })
  const ranking = rankArtist(state, artistId, { kind: 'week', key: week }).slice(0, BONUS_POINTS.length)
  if (ranking.length === 0) return fail('no_ranking', 'Nobody has points on this board yet.')
  let journal = state.journal
  for (const row of ranking) {
    const w = appendPoints(journal, { fanId: row.fanId, delta: BONUS_POINTS[row.rank - 1], reason: 'bonus', ref: `${artistId}:${week}:${row.rank}`, rank: row.rank }, now)
    if (!w.ok) return w
    journal = w.value.journal
  }
  return ok({ state: { ...state, journal }, alreadyGranted: false, lines: bonusLines({ ...state, journal }, artistId, week) })
}
