import { unit } from '../control/curves'

/** One person who could be sent: a post on shift, with where it stands now. */
export interface Sendable {
  post_id: string
  department_id: string | null
  title: string
  level: string
  /** The work point the person stands at now. */
  at_work_point_id: string
}

export interface PickInput {
  /** The posts on shift, already cut to what the session may command. */
  people: readonly Sendable[]
  /** Posts that are away from their place already (sent earlier, on the way, or there). */
  busy: ReadonlySet<string>
  target_id: string
  /** How many are wanted. */
  count: number
  /** Only this department, when it is given. */
  department_id?: string | null
  /** Only these exact titles, when given (from `matchTitles`). */
  titles?: readonly string[] | null
  /** The distance on foot, along the alleys, between two work points. */
  distance(fromId: string, toId: string): number
}

export interface PickResult {
  chosen: Sendable[]
  /** How many fewer than wanted there were. */
  short: number
}

/**
 * The nearest free people of the asked department or role: on shift, not already sent, not already at the destination, execution posts
 * before leads, then nearest by the way along the alleys, then by id so the same question always gives the same answer.
 */
export function pickNearestFree(input: PickInput): PickResult {
  const want = Math.max(0, Math.floor(input.count))
  const titles = input.titles ? new Set(input.titles) : null
  const pool = input.people
    .filter((p) => !input.busy.has(p.post_id) && p.at_work_point_id !== input.target_id)
    .filter((p) => (input.department_id ? p.department_id === input.department_id : true))
    .filter((p) => (titles ? titles.has(p.title) : true))
    .map((p) => ({ p, d: input.distance(p.at_work_point_id, input.target_id), lead: p.level === 'executie' ? 0 : 1 }))
    .filter((x) => Number.isFinite(x.d))
    .sort((a, b) => a.lead - b.lead || a.d - b.d || a.p.post_id.localeCompare(b.p.post_id, 'en', { numeric: true }))
  const chosen = pool.slice(0, want).map((x) => x.p)
  return { chosen, short: want - chosen.length }
}

/** Seconds a sent person takes to answer, 2 to 4, the same for the same person every time (the answer is simulated, so it must not jump around). */
export const answerDelaySeconds = (postId: string): number => 2 + Math.round(unit(postId, 77) * 20) / 10

/** The longest wait until the last person has answered and set off, in seconds. */
export const slowestAnswer = (postIds: readonly string[]): number => Math.max(0, ...postIds.map(answerDelaySeconds))
