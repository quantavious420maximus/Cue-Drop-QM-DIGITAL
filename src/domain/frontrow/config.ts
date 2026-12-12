/**
 * Every number the label may want to change, in one place. Starting values come from the spec (section 3.3 and 3.4);
 * none is final. The tranche 1 rules read them through these objects, never as loose constants.
 */
import { ACCREDITATION_HOURS } from '../acreditari/types'
import type { RewardKind } from './state'

export type Level = 'fan' | 'superfan' | 'crew'

export interface PointsConfig {
  /** Points for every full 1,000 views of one approved post. */
  viewsPerThousand: number
  /** The most a single post can earn from views. [Q.M. decision: the spec says "with a cap per post" and names no figure.] */
  viewsCapPerPost: number
}

export interface LevelConfig {
  /** Lifetime points needed to reach the level. */
  superfanAt: number
  crewAt: number
}

export const POINTS: PointsConfig = { viewsPerThousand: 10, viewsCapPerPost: 200 }
export const LEVELS: LevelConfig = { superfanAt: 1000, crewAt: 5000 }

/** The ways of doing a creation mission that work in this tranche. The AI and the automatic clips come with the next one. */
export const LIVE_WAYS = ['propriu'] as const

export const MISSION_LIMITS = { titleMax: 80, descriptionMax: 500, songMax: 80, pointsMax: 1000 }
export const LINK_MAX = 500
export const NAME_LIMITS = { min: 2, max: 40 }

/**
 * The feed (spec section 8, 1 December): one value, 5 points for a reply to a post, once per fan per post, and at most `dailyPosts` rewarded posts per fan per calendar day
 * in Bucharest (so 50 points a day). Past the limit the action still works and gives 0 points. Like and repost give nothing and are not checked.
 * The handle limits are only the shape of a name (the link to an account is simulated in the demo).
 */
export const FEED = { reactionPoints: 2, replyPoints: 5, dailyPosts: 10, captionMax: 140, handleMin: 2, handleMax: 30 } as const

/** The most points the feed can give one fan in one day. */
export const FEED_DAILY_POINTS = FEED.replyPoints * FEED.dailyPosts

/** Points the inviter gets when a friend who came in through the personal link has a first approved post. Once per friend. */
export const REFERRAL_POINTS = 200

/** The end-of-week bonus for places 1, 2 and 3 of one artist's weekly board, granted by an organiser only. */
export const BONUS_POINTS: readonly number[] = [500, 300, 150]

/** How many fans a board shows. */
export const BOARD_SIZE = 20

export const REWARD_LIMITS = { reasonMin: 3, reasonMax: 280 }

/**
 * What an approved reward opens in Scena, as a demo badge of the kind `fan`. Only a ticket, a meet and greet and a backstage access make one; merch does not.
 * The zones are names that already exist on the ground: the festival itself for a ticket; the festival and the VIP west zone (the one zone the artist badge
 * adds to the perimeter) for a meet and greet and for backstage. Scena has no zone of its own for meeting an artist, so that one differs only in time:
 * a window of six hours instead of the festival's three days. A zone the ground does not have is left out (the festival itself is always there).
 */
export const FRONTROW_ACCESS = {
  bilet: { zones: ['perimetru'], hours: ACCREDITATION_HOURS },
  meet: { zones: ['perimetru', 'vip-vest'], hours: 6 },
  backstage: { zones: ['perimetru', 'vip-vest'], hours: ACCREDITATION_HOURS },
} as const satisfies Partial<Record<RewardKind, { zones: readonly string[]; hours: number }>>

export type AccessKind = keyof typeof FRONTROW_ACCESS
export const accessKindOf = (kind: RewardKind): AccessKind | null => (kind in FRONTROW_ACCESS ? (kind as AccessKind) : null)

