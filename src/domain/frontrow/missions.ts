import { MISSION_LIMITS } from './config'
import { bucharestDay } from './periods'
import { endOfDayBucharest } from './time'
import { may } from './access'
import { fail, failAll, ok, type Result } from './result'
import { MISSION_TYPES, WAYS, type Actor, type FrontrowState, type Mission, type MissionType, type Way } from './state'

export type MissionState = 'open' | 'closed' | 'expired' | 'proposed' | 'declined' | 'retired'

/** A proposal is not open until the organiser approves it. Closed by hand beats expired; expired is when `now` has reached the deadline. */
export function missionState(m: Pick<Mission, 'closedAt' | 'deadline' | 'review'> & Partial<Pick<Mission, 'type'>>, now: Date): MissionState {
  if (m.review === 'refuzata') return 'declined'
  // the type "interacțiune" was taken out on 1 December: a mission of that type written earlier stays in the store as history, is never offered and takes no proof
  if (m.type === 'interactiune') return 'retired'
  if (m.review === 'propusa') return 'proposed'
  if (m.closedAt !== null) return 'closed'
  return now.getTime() >= new Date(m.deadline).getTime() ? 'expired' : 'open'
}

// The first 18:00 in Bucharest after the demo campaign was created.
export function launchTime(createdAt: string): Date {
  const localSix = (at: Date) => new Date(endOfDayBucharest(bucharestDay(at))!.getTime() - 359 * 60000)
  const first = localSix(new Date(createdAt))
  return +first > Date.parse(createdAt) ? first : localSix(new Date(+first + 86400000))
}

export function submissionPoints(m: Mission, submittedAt: string): number {
  const base = approvalPoints(m)
  if (m.id !== 'fr-m-5') return base
  const elapsed = Date.parse(submittedAt) - +launchTime(m.createdAt)
  return elapsed >= 0 && elapsed < 3600000 ? base : Math.round(base / 2)
}

/** True for a mission of the retired type (see `missionState`). */
export const isRetired = (m: Pick<Mission, 'type'>): boolean => m.type === 'interactiune'

/**
 * What approving a post of this mission writes to the journal. An interaction with an artist post on an outside network is shown and marked
 * "to confirm with the network's rules" and gives no automatic points; the interaction points of the demo come only from our own feed.
 */
export const approvalPoints = (m: Pick<Mission, 'type' | 'basePoints'>): number => (m.type === 'interactiune' ? 0 : m.basePoints)

export interface NewMission {
  artistId: string
  title: string
  description: string
  song: string
  /** ISO instant. */
  deadline: string
  basePoints: number
  type: MissionType
  ways?: Way[]
}

const NOT_ALLOWED = fail('not_allowed', 'Your role may not do this.')

/** Next id for a collection: counts up from what exists, so ids never repeat. */
export const nextId = (prefix: string, ids: readonly string[]): string => {
  const used = ids.map((id) => Number(id.slice(prefix.length + 1))).filter((n) => Number.isInteger(n))
  return `${prefix}-${(used.length ? Math.max(...used) : 0) + 1}`
}

function build(state: FrontrowState, input: NewMission, review: Mission['review'], proposedBy: Mission['proposedBy'], now: Date): Result<{ state: FrontrowState; mission: Mission }> {
  const errors: { code: string; message: string }[] = []
  const title = input.title.trim()
  const description = input.description.trim()
  const song = input.song.trim()
  if (title.length < 3 || title.length > MISSION_LIMITS.titleMax) errors.push({ code: 'mission_title', message: 'The title needs 3 to 80 characters.' })
  if (description.length > MISSION_LIMITS.descriptionMax) errors.push({ code: 'mission_description', message: 'The description is too long.' })
  if (song.length > MISSION_LIMITS.songMax) errors.push({ code: 'mission_song', message: 'The song name is too long.' })
  if (!state.artists.some((a) => a.id === input.artistId)) errors.push({ code: 'mission_artist', message: 'Choose an artist.' })
  if (!MISSION_TYPES.includes(input.type)) errors.push({ code: 'mission_type', message: 'Choose a mission type.' })
  const deadline = new Date(input.deadline)
  if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= now.getTime()) errors.push({ code: 'mission_deadline', message: 'The deadline must be in the future.' })
  if (!Number.isInteger(input.basePoints) || input.basePoints < 1 || input.basePoints > MISSION_LIMITS.pointsMax) errors.push({ code: 'mission_points', message: 'Base points: a whole number from 1 to 1000.' })
  // only creation has a choice of ways; the other two types are done one way
  let ways: Way[] = ['propriu']
  if (input.type === 'creare') {
    ways = WAYS.filter((w) => (input.ways ?? []).includes(w))
    if (ways.length === 0) errors.push({ code: 'mission_ways', message: 'Allow at least one way.' })
  }
  if (errors.length) return failAll(errors)
  const mission: Mission = {
    id: nextId('m', state.missions.map((m) => m.id)),
    artistId: input.artistId,
    title,
    description,
    song,
    deadline: deadline.toISOString(),
    basePoints: input.basePoints,
    type: input.type,
    ways,
    createdAt: now.toISOString(),
    closedAt: null,
    review,
    proposedBy,
    demo: false,
  }
  return ok({ state: { ...state, missions: [...state.missions, mission] }, mission })
}

export function createMission(state: FrontrowState, input: NewMission, actor: Actor | null, now: Date): Result<{ state: FrontrowState; mission: Mission }> {
  if (!may(actor, 'mission.create')) return NOT_ALLOWED
  return build(state, input, 'aprobata', 'organizator', now)
}

/** An artist proposes a mission for their own act only (the act in `input` is replaced by the artist's own). It waits for the organiser. */
export function proposeMission(state: FrontrowState, input: Omit<NewMission, 'artistId'>, actor: Actor | null, now: Date): Result<{ state: FrontrowState; mission: Mission }> {
  if (!may(actor, 'mission.propose') || !actor?.artistId) return NOT_ALLOWED
  return build(state, { ...input, artistId: actor.artistId }, 'propusa', 'artist', now)
}

/** The organiser opens a proposal or declines it. Opening needs a deadline still in the future; a decided proposal stays decided. */
export function reviewMission(state: FrontrowState, missionId: string, decision: 'approve' | 'decline', actor: Actor | null, now: Date): Result<{ state: FrontrowState; mission: Mission }> {
  if (!may(actor, 'mission.review')) return NOT_ALLOWED
  const found = state.missions.find((m) => m.id === missionId)
  if (!found) return fail('mission_missing', 'This mission does not exist.')
  if (found.review !== 'propusa') return fail('already_decided', 'This proposal was already decided.')
  if (isRetired(found) && decision === 'approve') return fail('mission_retired', 'This type of mission was taken out.')
  if (decision === 'approve' && new Date(found.deadline).getTime() <= now.getTime()) return fail('mission_deadline', 'The deadline must be in the future.')
  const mission: Mission = { ...found, review: decision === 'approve' ? 'aprobata' : 'refuzata' }
  return ok({ state: { ...state, missions: state.missions.map((m) => (m.id === missionId ? mission : m)) }, mission })
}

/** Closing twice changes nothing: the first closing time stays. */
export function closeMission(state: FrontrowState, missionId: string, actor: Actor | null, now: Date): Result<{ state: FrontrowState; mission: Mission }> {
  if (!may(actor, 'mission.close')) return NOT_ALLOWED
  const found = state.missions.find((m) => m.id === missionId)
  if (!found) return fail('mission_missing', 'This mission does not exist.')
  const mission: Mission = found.closedAt === null ? { ...found, closedAt: now.toISOString() } : found
  return ok({ state: { ...state, missions: state.missions.map((m) => (m.id === missionId ? mission : m)) }, mission })
}
