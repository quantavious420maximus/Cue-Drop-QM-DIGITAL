import type { Actor, Role } from './state'

/** Everything a person can try to do. One function decides, so the matrix lives in one place and has one test. */
export type Action =
  | 'mission.view'
  | 'submission.create'
  | 'dashboard.view'
  | 'queue.view'
  | 'submission.decide'
  | 'results.view'
  | 'views.sync'
  | 'mission.create'
  | 'mission.close'
  | 'mission.review'
  | 'mission.propose'
  | 'artist.view'
  | 'feed.view'
  | 'feed.reply'
  | 'feed.link'
  | 'feedpost.create'
  | 'board.view'
  | 'bonus.grant'
  | 'shop.view'
  | 'reward.request'
  | 'reward.decide'

/**
 * `membru` is the fan, `artist` an act, `organizator` the label's team (who also moderate: they approve and reject posts).
 * An artist may ask for an area (`artist.view`) but `mayViewArtist` then limits it to their own act.
 */
const MATRIX: Record<Action, readonly Role[]> = {
  'mission.view': ['membru', 'artist', 'organizator'],
  'submission.create': ['membru'],
  'dashboard.view': ['membru'],
  'queue.view': ['organizator'],
  'submission.decide': ['organizator'],
  'results.view': ['organizator'],
  'views.sync': ['organizator'],
  'mission.create': ['organizator'],
  'mission.close': ['organizator'],
  'mission.review': ['organizator'],
  'mission.propose': ['artist'],
  'artist.view': ['artist', 'organizator'],
  'feed.view': ['membru', 'artist', 'organizator'],
  'feed.reply': ['membru'],
  'feed.link': ['membru'],
  'feedpost.create': ['organizator'],
  'board.view': ['membru', 'artist', 'organizator'],
  'bonus.grant': ['organizator'],
  'shop.view': ['membru', 'artist', 'organizator'],
  'reward.request': ['membru'],
  'reward.decide': ['organizator'],
}

/** Missions are public to read, so someone who has not entered yet (`null`) may see them, the feed, the boards and the shop, and nothing else. */
const PUBLIC_ACTIONS: readonly Action[] = ['mission.view', 'feed.view', 'board.view', 'shop.view']

export function may(actor: Actor | null, action: Action): boolean {
  if (!actor) return PUBLIC_ACTIONS.includes(action)
  return MATRIX[action].includes(actor.role)
}

/** A member sees only their own submissions; the organiser sees all of them. An artist reads posts through their own panel, not here. */
export function maySeeSubmissionOf(actor: Actor | null, ownerFanId: string): boolean {
  if (!actor) return false
  if (actor.role === 'organizator') return true
  return actor.role === 'membru' && actor.fanId === ownerFanId
}

/** The area of one act: the organiser sees every one, an artist only their own. */
export function mayViewArtist(actor: Actor | null, artistId: string): boolean {
  if (!may(actor, 'artist.view') || !actor) return false
  return actor.role === 'organizator' || actor.artistId === artistId
}
