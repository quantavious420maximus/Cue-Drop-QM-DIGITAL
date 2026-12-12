import { simRunOf } from '../control/state'
import { dataSourceOf } from '../ingest/config'
import { append } from '../journal'
import type { Store } from '../store'
import { namesDecider } from './procedure-casts'
import { chainOf } from './post-view'
import type { Decision, DecisionOption, Post, Result } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

const SEQ = 'decision_seq'
const DEFAULT_LIMIT = 200

const clean = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '')
const cleanList = (v: unknown): string[] => (Array.isArray(v) ? v.map(clean).filter((x) => x !== '') : [])

/** What every decision carries about the moment it is written: where Event Control's numbers come from, and the simulation run that is on, if one is. */
function stamp(store: Store): Pick<Decision, 'data_source' | 'sim_run'> {
  const run = simRunOf(store)
  return { data_source: dataSourceOf(store), ...(run !== undefined ? { sim_run: run } : {}) }
}

/** The words a decision's basis says about the numbers it was taken on, by the source at this moment. Romanian, as every record of the register. */
export const sourceWords = (store: Store): string => (dataSourceOf(store) === 'live' ? 'date live' : 'date simulate')

function nextId(store: Store): string {
  const n = (store.counters.get(SEQ) ?? store.decisions.size) + 1
  store.counters.set(SEQ, n)
  return `decizie-${String(n).padStart(4, '0')}`
}

export interface ProposeInput {
  what: string
  where_work_point_id: string
  proposed_by_post_id: string
  based_on: string
  options: DecisionOption[]
  informed_post_ids?: string[]
  tasks?: string[]
  /** The live procedure it follows, when it follows one. */
  procedure_id?: string | null
}

export interface DecideInput {
  decided_by_post_id: string
  chosen: string
  why: string
  /** What changed because of the decision. */
  changed?: string
  tasks?: string[]
  informed_post_ids?: string[]
}

const cleanOptions = (options: unknown): DecisionOption[] =>
  Array.isArray(options)
    ? options.map((o) => ({ label: clean((o as DecisionOption)?.label), consequence: clean((o as DecisionOption)?.consequence) })).filter((o) => o.label !== '')
    : []

/** Whether the posts named in a list exist. */
const unknownPost = (store: Store, ids: string[]): string | null => ids.find((id) => !store.posts.has(id)) ?? null

/** Lower-case title without diacritics, to find a post's title in the words of a procedure. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/**
 * Whether `decider` may decide what `decision` is about: the decider is above the proposer in the chain of command,
 * or the live procedure the decision follows names the decider (by the title of the post).
 */
export function isEntitled(store: Store, decision: Pick<Decision, 'proposed_by_post_id' | 'procedure_id' | 'where_work_point_id'>, decider: Post): boolean {
  const proposer = store.posts.get(decision.proposed_by_post_id)
  if (proposer && chainOf(store, proposer).some((p) => p.id === decider.id)) return true
  const procedure = decision.procedure_id ? store.procedures.get(decision.procedure_id) : undefined
  if (!procedure || !decision.procedure_id) return false
  return namesDecider(store, decision.procedure_id, decision.where_work_point_id, decider) || plain(procedure.decides).includes(plain(decider.title))
}

/** A proposal: somebody notices that something has to be decided and writes down what, where, on what basis and the options. Nobody has decided yet. */
export function proposeDecision(store: Store, input: ProposeInput, now: Date): Result<Decision> {
  const what = clean(input.what)
  if (what === '') return fail('WHAT_REQUIRED', 'Scrie ce trebuie hotărât.')
  if (!store.workPoints.has(input.where_work_point_id)) return fail('WORK_POINT_NOT_FOUND', `Punctul de lucru ${input.where_work_point_id} nu există.`)
  if (!store.posts.has(input.proposed_by_post_id)) return fail('POST_NOT_FOUND', `Postul ${input.proposed_by_post_id} nu există.`)
  const options = cleanOptions(input.options)
  if (options.length === 0) return fail('OPTIONS_REQUIRED', 'Scrie cel puțin o variantă.')
  const informed = cleanList(input.informed_post_ids)
  const missing = unknownPost(store, informed)
  if (missing) return fail('POST_NOT_FOUND', `Postul ${missing} nu există.`)
  if (input.procedure_id && !store.procedures.has(input.procedure_id)) return fail('PROCEDURE_NOT_FOUND', `Procedura ${input.procedure_id} nu există.`)
  const decision: Decision = {
    id: nextId(store),
    what,
    where_work_point_id: input.where_work_point_id,
    proposed_by_post_id: input.proposed_by_post_id,
    based_on: clean(input.based_on),
    options,
    decided_by_post_id: null,
    chosen: null,
    why: null,
    informed_post_ids: informed,
    tasks: cleanList(input.tasks),
    changed: '',
    created_at: now.toISOString(),
    decided_at: null,
    supersedes_id: null,
    procedure_id: input.procedure_id ?? null,
    ...stamp(store),
  }
  store.decisions.set(decision.id, decision)
  append(store, { type: 'decision.proposed', actor: input.proposed_by_post_id, subject: `decision:${decision.id}`, data: { decision_id: decision.id, work_point_id: decision.where_work_point_id, what, post_id: input.proposed_by_post_id, procedure_id: decision.procedure_id }, synthetic: true }, now)
  return { ok: true, value: decision }
}

/** Tells more posts about an open proposal, before it is decided. A decision that was taken is not touched. */
export function informPosts(store: Store, id: string, postIds: string[], now: Date): Result<Decision> {
  const decision = store.decisions.get(id)
  if (!decision) return fail('DECISION_NOT_FOUND', `Decizia ${id} nu există.`)
  if (decision.decided_at !== null) return fail('ALREADY_DECIDED', 'Decizia a fost luată: nu se mai schimbă.')
  const ids = [...new Set(cleanList(postIds))]
  const missing = unknownPost(store, ids)
  if (missing) return fail('POST_NOT_FOUND', `Postul ${missing} nu există.`)
  const added = ids.filter((p) => !decision.informed_post_ids.includes(p))
  if (added.length === 0) return { ok: true, value: decision }
  const next: Decision = { ...decision, informed_post_ids: [...decision.informed_post_ids, ...added] }
  store.decisions.set(id, next)
  append(store, { type: 'decision.informed', actor: decision.proposed_by_post_id, subject: `decision:${id}`, data: { decision_id: id, work_point_id: decision.where_work_point_id, what: decision.what, informed: added.length }, synthetic: true }, now)
  return { ok: true, value: next }
}

export function checkDecider(store: Store, decision: Pick<Decision, 'proposed_by_post_id' | 'procedure_id' | 'where_work_point_id'>, deciderId: string): Result<Post> {
  const decider = store.posts.get(deciderId)
  if (!decider) return fail('POST_NOT_FOUND', `Postul ${deciderId} nu există.`)
  if (deciderId === decision.proposed_by_post_id) return fail('SELF_APPROVAL', 'Cine propune nu poate și hotărî. Hotărăște un post de deasupra lui în lanțul de comandă sau cel numit de procedură.')
  if (!isEntitled(store, decision, decider)) return fail('NOT_ENTITLED', `„${decider.title}” nu e în lanțul de comandă al celui care a propus și nu e numit de procedură, deci nu poate hotărî aici.`)
  return { ok: true, value: decider }
}

/**
 * The decision is taken: who, what they chose among the options, why. Refused when the decider is the proposer (`SELF_APPROVAL`)
 * and when the decider is neither above the proposer in the chain of command nor named by the live procedure (`NOT_ENTITLED`).
 */
export function decide(store: Store, id: string, input: DecideInput, now: Date): Result<Decision> {
  const decision = store.decisions.get(id)
  if (!decision) return fail('DECISION_NOT_FOUND', `Decizia ${id} nu există.`)
  if (decision.decided_at !== null) return fail('ALREADY_DECIDED', 'Decizia a fost luată: nu se mai schimbă. O poți înlocui cu una nouă.')
  const decider = checkDecider(store, decision, input.decided_by_post_id)
  if (!decider.ok) return decider
  const chosen = clean(input.chosen)
  if (!decision.options.some((o) => o.label === chosen)) return fail('CHOSEN_NOT_AN_OPTION', 'Alege una dintre variantele propuse.')
  const why = clean(input.why)
  if (why === '') return fail('WHY_REQUIRED', 'Scrie de ce.')
  const informed = [...new Set([...decision.informed_post_ids, ...cleanList(input.informed_post_ids)])]
  const missing = unknownPost(store, informed)
  if (missing) return fail('POST_NOT_FOUND', `Postul ${missing} nu există.`)
  const next: Decision = {
    ...decision,
    decided_by_post_id: decider.value.id,
    chosen,
    why,
    informed_post_ids: informed,
    tasks: [...decision.tasks, ...cleanList(input.tasks)],
    changed: clean(input.changed),
    decided_at: now.toISOString(),
    // the source at the moment it is taken; the run it was proposed in stays
    data_source: dataSourceOf(store),
  }
  store.decisions.set(id, next)
  append(store, { type: 'decision.taken', actor: decider.value.id, subject: `decision:${id}`, data: { decision_id: id, work_point_id: next.where_work_point_id, what: next.what, chosen, post_id: decider.value.id, procedure_id: next.procedure_id }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The decision that replaced this one, or null. */
export const successorOf = (store: Store, id: string): Decision | null => {
  for (const d of store.decisions.values()) if (d.supersedes_id === id) return d
  return null
}

export interface SupersedeInput {
  proposed_by_post_id: string
  decided_by_post_id: string
  chosen: string
  why: string
  /** What the new decision is about, its basis and options: those of the old one unless given. */
  what?: string
  based_on?: string
  options?: DecisionOption[]
  changed?: string
  tasks?: string[]
  informed_post_ids?: string[]
}

/**
 * Replaces a decision that was taken with a new one. The old record stays exactly as it was; the new one says which it replaces.
 * The same rules apply to who decides as for any decision.
 */
export function supersede(store: Store, id: string, input: SupersedeInput, now: Date): Result<{ previous: Decision; next: Decision }> {
  const previous = store.decisions.get(id)
  if (!previous) return fail('DECISION_NOT_FOUND', `Decizia ${id} nu există.`)
  if (previous.decided_at === null) return fail('NOT_DECIDED', 'Decizia nu a fost luată încă, deci nu are ce înlocui. Hotărăște-o.')
  if (successorOf(store, id)) return fail('ALREADY_SUPERSEDED', 'Decizia a fost deja înlocuită. Înlocuiește-o pe cea mai nouă.')
  if (!store.posts.has(input.proposed_by_post_id)) return fail('POST_NOT_FOUND', `Postul ${input.proposed_by_post_id} nu există.`)
  const decider = checkDecider(store, { proposed_by_post_id: input.proposed_by_post_id, procedure_id: previous.procedure_id, where_work_point_id: previous.where_work_point_id }, input.decided_by_post_id)
  if (!decider.ok) return decider
  const options = input.options === undefined ? previous.options : cleanOptions(input.options)
  if (options.length === 0) return fail('OPTIONS_REQUIRED', 'Scrie cel puțin o variantă.')
  const chosen = clean(input.chosen)
  if (!options.some((o) => o.label === chosen)) return fail('CHOSEN_NOT_AN_OPTION', 'Alege una dintre variantele propuse.')
  const why = clean(input.why)
  if (why === '') return fail('WHY_REQUIRED', 'Scrie de ce.')
  const informed = cleanList(input.informed_post_ids)
  const missing = unknownPost(store, informed)
  if (missing) return fail('POST_NOT_FOUND', `Postul ${missing} nu există.`)
  const next: Decision = {
    id: nextId(store),
    what: clean(input.what) || previous.what,
    where_work_point_id: previous.where_work_point_id,
    proposed_by_post_id: input.proposed_by_post_id,
    based_on: clean(input.based_on) || `Înlocuiește ${previous.id}`,
    options,
    decided_by_post_id: decider.value.id,
    chosen,
    why,
    informed_post_ids: informed,
    tasks: cleanList(input.tasks),
    changed: clean(input.changed),
    created_at: now.toISOString(),
    decided_at: now.toISOString(),
    supersedes_id: previous.id,
    procedure_id: previous.procedure_id,
    ...stamp(store),
  }
  store.decisions.set(next.id, next)
  append(store, { type: 'decision.superseded', actor: decider.value.id, subject: `decision:${next.id}`, data: { decision_id: next.id, supersedes_id: previous.id, work_point_id: next.where_work_point_id, what: next.what, chosen, post_id: decider.value.id }, synthetic: true }, now)
  return { ok: true, value: { previous, next } }
}

export interface RecordInput {
  what: string
  where_work_point_id: string
  proposed_by_post_id: string
  based_on: string
  options: DecisionOption[]
  decided_by_post_id: string
  chosen: string
  why: string
  informed_post_ids?: string[]
  tasks?: string[]
  changed: string
  /** What wrote it: `incident`, `regula`. Goes into the journal. */
  source: string
  /** The person at the console who took it, for the journal. */
  by: string
}

/**
 * Writes a decision somebody already took through a screen of its own (an incident, a rule change), so it lands in the same log
 * as every other decision. The screen checked who may act, so no rule about who decides is applied again; nothing is refused and
 * nothing is thrown, because the decision it records has already happened.
 */
export function recordDecision(store: Store, input: RecordInput, now: Date): Decision {
  const decision: Decision = {
    id: nextId(store),
    what: clean(input.what),
    where_work_point_id: input.where_work_point_id,
    proposed_by_post_id: input.proposed_by_post_id,
    based_on: clean(input.based_on),
    options: cleanOptions(input.options),
    decided_by_post_id: input.decided_by_post_id,
    chosen: clean(input.chosen),
    why: clean(input.why),
    informed_post_ids: cleanList(input.informed_post_ids),
    tasks: cleanList(input.tasks),
    changed: clean(input.changed),
    created_at: now.toISOString(),
    decided_at: now.toISOString(),
    supersedes_id: null,
    procedure_id: null,
    ...stamp(store),
    ...(input.source ? { origin: input.source } : {}),
  }
  store.decisions.set(decision.id, decision)
  append(store, { type: 'decision.taken', actor: input.by, subject: `decision:${decision.id}`, data: { decision_id: decision.id, work_point_id: decision.where_work_point_id, what: decision.what, chosen: decision.chosen, post_id: decision.decided_by_post_id, source: input.source }, synthetic: true }, now)
  return decision
}

export interface DecisionFilter {
  department_id?: string
  work_point_id?: string
  post_id?: string
  limit?: number
}

/**
 * The decisions, newest first. `work_point_id` keeps the ones taken there; `post_id` the ones the post proposed, took or was told about;
 * `department_id` the ones a post of that department proposed or took.
 */
export function decisionsOf(store: Store, filter: DecisionFilter = {}): Decision[] {
  const inDepartment = (postId: string | null): boolean => postId !== null && store.posts.get(postId)?.department_id === filter.department_id
  const out = [...store.decisions.values()]
    .filter((d) => filter.work_point_id === undefined || d.where_work_point_id === filter.work_point_id)
    .filter((d) => filter.post_id === undefined || d.proposed_by_post_id === filter.post_id || d.decided_by_post_id === filter.post_id || d.informed_post_ids.includes(filter.post_id))
    .filter((d) => filter.department_id === undefined || inDepartment(d.proposed_by_post_id) || inDepartment(d.decided_by_post_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
  return out.slice(0, Math.max(0, filter.limit ?? DEFAULT_LIMIT))
}
