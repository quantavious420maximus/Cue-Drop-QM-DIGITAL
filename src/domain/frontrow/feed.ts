import { FEED, FEED_DAILY_POINTS } from './config'
import { may } from './access'
import { appendPoints } from './journal'
import { nextId } from './missions'
import { bucharestDay } from './periods'
import { parseFeedLink } from './proof'
import { fail, failAll, ok, type Result } from './result'
import { NETWORKS, type Actor, type Artist, type FeedPost, type FeedReply, type Fan, type FrontrowState, type Network, type SocialLink } from './state'

const NOT_ALLOWED = fail('not_allowed', 'Your role may not do this.')

/** One card of the feed: a link to a post on a network, and the text we hold about it. Nothing is embedded or fetched from the network. */
export interface FeedItem {
  /** A `FeedPost` id (`p-1`) or the id of a fan's approved submission (`s-4`). */
  id: string
  source: 'artist' | 'fan'
  artist: Artist | undefined
  /** The artist's name for an artist's post, the fan's name for a fan's post. */
  author: string
  fan: Fan | undefined
  network: Network
  url: string
  /** The text we hold: the organiser's caption, or the title of the mission the fan's post was made for. */
  caption: string
  at: string
  demo: boolean
  /** The viewer's own post: it takes no reply for points. */
  isOwn: boolean
  /** The viewer already confirmed a reply to this post. */
  replied: boolean
}

export interface FeedFilter {
  artistId?: string
}

/**
 * The feed: the posts of the artists (added by the organiser) and the approved posts of the fans that are on one of the three networks, newest first. A fan post of the retired
 * "interacțiune" type is not in it (it was a reaction to the artist's post, not a post of its own).
 */
export function feedItems(state: FrontrowState, filter: FeedFilter, viewerFanId: string | null): FeedItem[] {
  const repliedTo = new Set(viewerFanId ? state.replies.filter((r) => r.fanId === viewerFanId).map((r) => r.postId) : [])
  const items: FeedItem[] = []
  for (const p of state.feedPosts) {
    items.push({
      id: p.id,
      source: 'artist',
      artist: state.artists.find((a) => a.id === p.artistId),
      author: state.artists.find((a) => a.id === p.artistId)?.name ?? '',
      fan: undefined,
      network: p.network,
      url: p.url,
      caption: p.caption,
      at: p.createdAt,
      demo: p.demo,
      isOwn: false,
      replied: repliedTo.has(p.id),
    })
  }
  for (const s of state.submissions) {
    if (s.status !== 'aprobata') continue
    const mission = state.missions.find((m) => m.id === s.missionId)
    if (!mission || mission.type === 'interactiune') continue
    const network = s.host === 'altul' ? null : s.host
    if (!network) continue
    const fan = state.fans.find((f) => f.id === s.fanId)
    items.push({
      id: s.id,
      source: 'fan',
      artist: state.artists.find((a) => a.id === mission.artistId),
      author: fan?.name ?? '',
      fan,
      network,
      url: s.link,
      caption: mission.title,
      at: s.decidedAt ?? s.createdAt,
      demo: !!fan?.demo,
      isOwn: !!viewerFanId && s.fanId === viewerFanId,
      replied: repliedTo.has(s.id),
    })
  }
  return items.filter((i) => !filter.artistId || i.artist?.id === filter.artistId).sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id))
}

/** How many posts a fan has been rewarded for on one Bucharest day. */
export const rewardedToday = (state: FrontrowState, fanId: string, now: Date): number => {
  const day = bucharestDay(now)
  return state.replies.filter((r) => r.fanId === fanId && r.points > 0 && bucharestDay(r.at) === day).length
}

/** Rewarded posts the fan can still earn today. */
export const rewardsLeft = (state: FrontrowState, fanId: string, now: Date): number => Math.max(0, FEED.dailyPosts - rewardedToday(state, fanId, now))

// ---- the simulated link to an account ----

/**
 * The shape of a handle on each network, and nothing more: letters, digits, dots and underscores (YouTube also hyphens), 2 to 30 characters, with no address, no space and no
 * leading or trailing dot. No network is asked whether the account exists.
 */
const HANDLE_SHAPE: Record<Network, RegExp> = {
  tiktok: /^[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])$/,
  instagram: /^[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])$/,
  youtube: /^[A-Za-z0-9_](?:[A-Za-z0-9._-]{0,28}[A-Za-z0-9_])$/,
}

/** The handle as it is kept (trimmed, without a leading @), or null when its shape is wrong. */
export function cleanHandle(network: Network, raw: string): string | null {
  const h = raw.trim().replace(/^@/, '')
  return HANDLE_SHAPE[network].test(h) ? h : null
}

export const isNetwork = (v: unknown): v is Network => typeof v === 'string' && (NETWORKS as readonly string[]).includes(v)

export const linkOf = (state: FrontrowState, fanId: string, network: Network): SocialLink | undefined => state.socialLinks.find((l) => l.fanId === fanId && l.network === network)

/** "Leagă contul": SIMULATED. Writes the tie of the fan to a handle on a network (a second one for the same network replaces the first). Nothing leaves the app. */
export function linkAccount(state: FrontrowState, input: { network: string; handle: string }, actor: Actor | null, now: Date): Result<{ state: FrontrowState; link: SocialLink }> {
  if (!may(actor, 'feed.link') || !actor?.fanId) return NOT_ALLOWED
  const fanId = actor.fanId
  if (!state.fans.some((f) => f.id === fanId)) return fail('fan_missing', 'Enter first.')
  if (!isNetwork(input.network)) return fail('network_invalid', 'Choose TikTok, Instagram or YouTube.')
  const handle = cleanHandle(input.network, input.handle)
  if (!handle) return fail('handle_invalid', 'A handle has 2 to 30 letters, digits, dots or underscores.')
  const link: SocialLink = { id: `${fanId}:${input.network}`, fanId, network: input.network, handle, at: now.toISOString(), simulated: true }
  return ok({ state: { ...state, socialLinks: [...state.socialLinks.filter((l) => l.id !== link.id), link] }, link })
}

// ---- replies ----

export interface Replied {
  state: FrontrowState
  reply: FeedReply
  /** What a reply is worth on its own. */
  worth: number
  /** What it gave after the daily limit: `worth` or 0. */
  given: number
}

/**
 * "Am răspuns": the fan says they replied to a post on the network, and the check is SIMULATED in this demo. It needs a linked account on the post's network. A post pays once per
 * fan; the points follow the daily limit of rewarded posts, and past it the action still works and gives 0. A fan's own post gives nothing, so it is refused. The one journal line is
 * `feed_reply`, referenced by the reply.
 */
export function confirmReply(state: FrontrowState, postId: string, actor: Actor | null, now: Date): Result<Replied> {
  if (!may(actor, 'feed.reply') || !actor?.fanId) return NOT_ALLOWED
  const fanId = actor.fanId
  if (!state.fans.some((f) => f.id === fanId)) return fail('fan_missing', 'Enter first.')
  const post = feedItems(state, {}, fanId).find((i) => i.id === postId)
  if (!post) return fail('post_missing', 'This post is not in the feed.')
  if (post.isOwn) return fail('own_post', 'You cannot reply to your own post for points.')
  if (!linkOf(state, fanId, post.network)) return fail('link_missing', 'Link your account on this network first.')
  if (post.replied) return fail('already_replied', 'You already confirmed a reply to this post.')
  const worth = FEED.replyPoints
  const given = feedPointsToday(state, fanId, now) + worth <= FEED_DAILY_POINTS ? worth : 0
  const id = nextId('rp', state.replies.map((r) => r.id))
  const reply: FeedReply = { id, postId: post.id, fanId, at: now.toISOString(), points: given, capped: given < worth, simulated: true }
  let journal = state.journal
  if (given > 0) {
    const w = appendPoints(journal, { fanId, delta: given, reason: 'feed_reply', ref: id }, now)
    if (!w.ok) return w
    journal = w.value.journal
  }
  return ok({ state: { ...state, journal, replies: [...state.replies, reply] }, reply, worth, given })
}

// ---- the organiser's posts ----

export interface NewFeedPost {
  artistId: string
  url: string
  caption: string
}

/** The organiser adds a post of an artist to the feed: a link on one of the networks (https only) and a short caption. The same link is not added twice. */
export function addFeedPost(state: FrontrowState, input: NewFeedPost, actor: Actor | null, now: Date, demo = false): Result<{ state: FrontrowState; post: FeedPost }> {
  if (!may(actor, 'feedpost.create')) return NOT_ALLOWED
  const errors: { code: string; message: string }[] = []
  if (!state.artists.some((a) => a.id === input.artistId)) errors.push({ code: 'mission_artist', message: 'Choose an artist.' })
  const link = parseFeedLink(input.url)
  if (!link.ok) errors.push(...link.errors)
  const caption = input.caption.replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').replace(/\s+/g, ' ').trim()
  if ([...caption].length > FEED.captionMax) errors.push({ code: 'caption_long', message: 'The caption has 140 characters at most.' })
  if (errors.length || !link.ok) return failAll(errors)
  if (state.feedPosts.some((p) => p.url === link.value.url)) return fail('post_duplicate', 'This link is already in the feed.')
  const post: FeedPost = { id: nextId('p', state.feedPosts.map((p) => p.id)), artistId: input.artistId, network: link.value.network, url: link.value.url, caption, createdAt: now.toISOString(), demo }
  return ok({ state: { ...state, feedPosts: [...state.feedPosts, post] }, post })
}

// ---- what the screens and the totals read ----

/** The replies a fan confirmed, newest first. */
export const repliesOf = (state: FrontrowState, fanId: string): FeedReply[] => state.replies.filter((r) => r.fanId === fanId).sort((a, b) => b.at.localeCompare(a.at))

/** The artist a feed post (an artist's post or a fan's approved post) counts for, or null when the post does not exist. */
export function artistOfPost(state: FrontrowState, postId: string): string | null {
  const fp = state.feedPosts.find((p) => p.id === postId)
  if (fp) return fp.artistId
  const sub = state.submissions.find((s) => s.id === postId)
  return state.missions.find((m) => m.id === sub?.missionId)?.artistId ?? null
}

/** Feed totals for the organiser and the artist: replies counted, the points they gave. Per artist, or for all when `artistId` is absent. */
export function feedTotals(state: FrontrowState, artistId?: string): { posts: number; replies: number; points: number } {
  const replies = state.replies.filter((r) => !artistId || artistOfPost(state, r.postId) === artistId)
  return { posts: state.feedPosts.filter((p) => !artistId || p.artistId === artistId).length, replies: replies.length, points: replies.reduce((n, r) => n + r.points, 0) }
}


export function feedPointsToday(state: FrontrowState, fanId: string, now: Date) {
  const day = bucharestDay(now)
  return [...state.replies, ...state.reactions].reduce((sum, r) =>
    r.fanId === fanId && r.points > 0 && bucharestDay(r.at) === day ? sum + r.points : sum, 0)
}

export function reactToFan(state: FrontrowState, submissionId: string, kind: string, message: string, actor: Actor | null, now: Date): Result<{ state: FrontrowState; given: number }> {
  if (!may(actor, 'feed.reply') || !actor?.fanId || !state.fans.some(f => f.id === actor.fanId)) return NOT_ALLOWED
  const fanId = actor.fanId
  const post = feedItems(state, {}, fanId).find(i => i.source === 'fan' && i.id === submissionId)
  if (!post) return fail('post_missing', 'Post missing.')
  if (post.isOwn) return fail('own_post', 'Own post.')
  if (kind !== 'like' && kind !== 'comment') return NOT_ALLOWED
  if (state.reactions.some(r => r.submissionId === submissionId && r.fanId === fanId && r.kind === kind))
    return fail('already_replied', 'Already reacted.')
  const text = kind === 'comment' ? message.trim() : null
  if (text !== null && (!text || text.length > FEED.captionMax)) return fail('caption_invalid', 'Invalid comment.')
  const id = nextId('r', state.reactions.map(r => r.id))
  const points = feedPointsToday(state, fanId, now) + FEED.reactionPoints <= FEED_DAILY_POINTS ? FEED.reactionPoints : 0
  let journal = state.journal
  if (points) {
    const w = appendPoints(journal, { fanId, delta: points, reason: kind, ref: id }, now)
    if (!w.ok) return w
    journal = w.value.journal
  }
  const reactions = state.reactions.concat({ id, submissionId, fanId, kind, text, at: now.toISOString(), points, capped: !points })
  return ok({ state: { ...state, journal, reactions }, given: points })
}
