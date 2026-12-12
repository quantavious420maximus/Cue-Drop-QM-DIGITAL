import type { Level } from './config'

/** The three areas of the app. The organiser also holds the moderator's permissions: approving posts and requests. */
export type Role = 'membru' | 'artist' | 'organizator'
/**
 * `interactiune` was retired on 1 December (spec section 8): light interaction lives in the feed, missions are for effort. The value stays in the type so that a
 * store written before keeps loading; nothing can create or propose it any more, and an old one reads as `retired` (see `missionState`).
 */
export type MissionType = 'creare' | 'interactiune' | 'invitatie'
export type Way = 'propriu' | 'ai' | 'clipuri'
export type SubmissionStatus = 'de_aprobat' | 'aprobata' | 'respinsa'
export type ProofHost = 'tiktok' | 'instagram' | 'youtube' | 'altul'

/** The types a person can create or propose. The retired `interactiune` is not one of them. */
export const MISSION_TYPES: readonly MissionType[] = ['creare', 'invitatie']
export const WAYS: readonly Way[] = ['propriu', 'ai', 'clipuri']

export interface Artist {
  id: string
  /** The address of the artist's own area: /artist/<slug>. */
  slug: string
  name: string
  /** Seed data is invented and says so. */
  demo: boolean
}

export interface Fan {
  following?: string[]
  id: string
  name: string
  /** SHA-256 of the entry code, in hex. The code itself is shown to the fan once and never kept; with it the fan comes back. Empty for demo fans, who cannot sign in. */
  codeHash: string
  createdAt: string
  demo: boolean
}

export interface Mission {
  id: string
  artistId: string
  title: string
  description: string
  song: string
  /** ISO instant; from this moment on the mission no longer takes proofs. */
  deadline: string
  basePoints: number
  type: MissionType
  /** The ways a fan may choose; always `['propriu']` for the two types that are not creation. */
  ways: Way[]
  createdAt: string
  /** Set when the organiser closes the mission by hand. */
  closedAt: string | null
  /**
   * `propusa`: an artist proposed it and the organiser has not decided; it is not shown to fans and takes no proofs.
   * `aprobata`: open to fans (until closed or expired). `refuzata`: the organiser declined the proposal.
   */
  review: 'propusa' | 'aprobata' | 'refuzata'
  proposedBy: 'organizator' | 'artist'
  demo: boolean
}

export interface Submission {
  id: string
  missionId: string
  fanId: string
  link: string
  host: ProofHost
  way: Way
  status: SubmissionStatus
  rejectReason: string | null
  createdAt: string
  decidedAt: string | null
  /** Who decided: the role and, for staff, nothing more (no names are kept). */
  decidedBy: Role | null
  /** The number of views the demo model gives this post at `viewsAt`. Always a model in this version. */
  views: number | null
  viewsAt: string | null
  viewsSource: 'model' | null
}

/** `like` and `comment` are history: they were written by the old feed and are still read; nothing writes them now. `feed_reply` is the one reason the new feed writes. */
export type JournalReason = 'submission_approved' | 'views' | 'adjustment' | 'like' | 'comment' | 'feed_reply' | 'bonus' | 'referral' | 'reward_spent'

/** One line of the points journal. Only ever added; the balance is the sum of `delta`. */
export interface JournalEntry {
  id: string
  seq: number
  at: string
  fanId: string
  delta: number
  reason: JournalReason
  /** What the points came from: the id of the submission, for example. Together with `reason` it is unique. */
  ref: string
  /** For a bonus: the place the fan held on the board at the moment it was granted. */
  rank?: number
}

export type ReactionKind = 'like' | 'save' | 'comment'

/** A like or comment on an approved fan post, or a historical save. `points` is what it earned. */
export interface Reaction {
  id: string
  submissionId: string
  fanId: string
  kind: ReactionKind
  /** Plain text, only for a comment. */
  text: string | null
  at: string
  points: number
  /** True when the daily cap cut the points of this action (to less than its value, down to 0). */
  capped: boolean
}

/** The networks the feed links to. Nothing is embedded or fetched from them. */
export type Network = 'tiktok' | 'instagram' | 'youtube'
export const NETWORKS: readonly Network[] = ['tiktok', 'instagram', 'youtube']

/** A post of an artist on a network, added by the organiser: a link, the artist and the text we hold about it. */
export interface FeedPost {
  id: string
  artistId: string
  network: Network
  /** An https address on one of the networks (see `parseFeedLink`). */
  url: string
  caption: string
  createdAt: string
  demo: boolean
}

/**
 * The tie of a fan to an account on one network (one per fan and network). In this demo it is SIMULATED: only the shape of the handle is checked, no network is called,
 * nothing real is linked and no figure is read. The field `simulated` is there so a real link can replace it later without changing what was written.
 */
export interface SocialLink {
  /** `<fanId>:<network>`. */
  id: string
  fanId: string
  network: Network
  /** Without the leading @. */
  handle: string
  at: string
  simulated: true
}

/**
 * A fan's reply to a post of the feed, confirmed by the fan ("Am răspuns"). The check is SIMULATED in this demo. `postId` is a `FeedPost` id or the id of a fan's approved
 * submission. `points` is what the reply earned (0 past the daily cap).
 */
export interface FeedReply {
  id: string
  postId: string
  fanId: string
  at: string
  points: number
  /** True when the daily cap took the points. */
  capped: boolean
  simulated: true
}

export type RewardKind = 'merch' | 'bilet' | 'meet' | 'backstage'

export interface Reward {
  id: string
  kind: RewardKind
  name: string
  description: string
  cost: number
  /** Units in all; what is left is worked out from the requests. */
  stock: number
  minLevel: Level | null
  /** `auto`: given at once when stock and balance allow. `cerere`: points are held and an organiser decides. */
  mode: 'auto' | 'cerere'
  /** A ticket, a meet and greet or an access: once approved it becomes a demo accreditation in Scena (see `FRONTROW_ACCESS`). Nothing real is issued. */
  accreditation: boolean
  /** Set by the organiser: only a fan whose profile is tied to a client account that holds a ticket may take it. Absent means off. */
  ticketOnly?: boolean
  demo: boolean
}

export type RequestStatus = 'in_asteptare' | 'aprobata' | 'refuzata'

export interface RewardRequest {
  id: string
  rewardId: string
  fanId: string
  /** The price at the moment of the request. */
  cost: number
  status: RequestStatus
  /** True for a reward given at once (merch). */
  auto: boolean
  createdAt: string
  decidedAt: string | null
  /** The reason of a refusal, written for the fan. */
  reason: string | null
}

/** A friend who came in through a personal link. The id is the friend's id, so a friend can have one inviter only: the first. */
export interface Referral {
  id: string
  inviterId: string
  at: string
  /** Set when the first approved post of the friend paid the inviter. */
  paidAt: string | null
}

/**
 * The tie between one Frontrow profile and one client account (the buyer's e-mail, lower case). One to one: a fan appears once and an e-mail appears once.
 * Kept apart from the fan so that no view that shows a fan can carry the e-mail with it. Never shown in public; the fan's own panel shows it masked.
 */
export interface Binding {
  fanId: string
  email: string
  at: string
}

/** A window of failed entry attempts, in milliseconds since 1970. */
export interface AttemptWindow {
  start: number
  count: number
}

export interface FrontrowState {
  version: 1
  /** Failed attempts to come back with a code, counted for the whole app. Written only on a failure. */
  entryAttempts: AttemptWindow
  seededAt: string
  artists: Artist[]
  fans: Fan[]
  missions: Mission[]
  submissions: Submission[]
  journal: JournalEntry[]
  /** History of the old feed. */
  reactions: Reaction[]
  /** Absent in a store written before 1 December: read as empty. */
  feedPosts: FeedPost[]
  socialLinks: SocialLink[]
  replies: FeedReply[]
  rewards: Reward[]
  requests: RewardRequest[]
  referrals: Referral[]
  /** The ties between fans and client accounts. */
  bindings: Binding[]
}

/**
 * One row of the single `frontrow` collection of Scena's store. The key says what the row is (`artist:a-1`, `fan:f-3`, `mission:m-2`,
 * `submission:s-4`, `journal:j-7`) and the one `meta` row keeps what belongs to the whole feature. `store.ts` turns the rows into a
 * `FrontrowState` and back; nothing else reads them.
 */
export type FrontrowRecord =
  | { kind: 'artist'; value: Artist }
  | { kind: 'fan'; value: Fan }
  | { kind: 'mission'; value: Mission }
  | { kind: 'submission'; value: Submission }
  | { kind: 'journal'; value: JournalEntry }
  | { kind: 'reaction'; value: Reaction }
  | { kind: 'feedpost'; value: FeedPost }
  | { kind: 'sociallink'; value: SocialLink }
  | { kind: 'reply'; value: FeedReply }
  | { kind: 'reward'; value: Reward }
  | { kind: 'request'; value: RewardRequest }
  | { kind: 'referral'; value: Referral }
  | { kind: 'binding'; value: Binding }
  | { kind: 'meta'; value: { seededAt: string; entryAttempts: AttemptWindow } }

export interface Actor {
  role: Role
  /** For a member: the id of the fan. */
  fanId?: string
  /** For an artist: the id of their act. An artist sees only this one. */
  artistId?: string
}

export const emptyState = (now: Date): FrontrowState => ({ version: 1, entryAttempts: { start: 0, count: 0 }, seededAt: now.toISOString(), artists: [], fans: [], missions: [], submissions: [], journal: [], reactions: [], feedPosts: [], socialLinks: [], replies: [], rewards: [], requests: [], referrals: [], bindings: [] })

export const isState = (v: unknown): v is FrontrowState => {
  if (typeof v !== 'object' || v === null) return false
  const s = v as Record<string, unknown>
  return s.version === 1 && typeof s.entryAttempts === 'object' && s.entryAttempts !== null && ['artists', 'fans', 'missions', 'submissions', 'journal', 'reactions', 'rewards', 'requests', 'referrals'].every((k) => Array.isArray(s[k]))
}

export type { Level }
