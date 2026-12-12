import type { Scope } from '../control/scope'
import { isAll } from '../control/scope'
import { issuesAt } from '../control/issues'
import { telemetryTrace } from '../control/telemetry'
import type { Issue, Telemetry } from '../control/types'
import type { Store } from '../store'
import { actAs } from '../mesaje/views'
import { workPointsIn, zonesOf } from '../structura/zones'
import type { Named } from './resolve'
import { dataSourceOf } from '../ingest/config'
import { DEFAULT_LANG, type Lang } from '../../lib/i18n/lang'

/** Everything a tool needs to know about who is asking and when. One per turn. */
export interface QmContext {
  store: Store
  scope: Scope
  now: Date
  /** The session: `owner`, or `<role>:<sub>`. It keys the limits and signs the „Confirmi?”. */
  who: string
  /** The post a decision or a message is written as: the session's own post, or the desk of Event Control for the owner and the organiser. */
  actor_post_id: string | null
  /** How the session is named in the records: „Organizator”, „Șef Crowd management, Ion Popescu”. */
  actor_label: string
  /** The way on foot between two work points. */
  distance(fromId: string, toId: string): number
  /** The real moment. `now` is the instant the screen looks at: the same, unless the time cursor is off „acum”. */
  real_now: Date
  /** The cursor is off „acum”: everything reads at `now`, and nothing may be changed. */
  viewing: boolean
  /** Set once a tool returned text written by people (a message): nothing may be changed after that in the same turn. */
  tainted: boolean
  /** True only in the turn that follows a „Confirmi?” answered with „Da”: only then does a heavy action run. */
  confirmed: boolean
  /** The language the person asked in: what every refusal, question and answer of the turn is said in. Names and data stay as they are. */
  lang: Lang
  /** Set when the screen looked at another moment and QM brought it back to now for an order: the instant it looked at (ISO). The order then waits for one „Da” before it is done. */
  returned: string | null
  /** The order is only described, never done: the preview of one order of several that wait for one common „Da”. */
  preview: boolean
  /** The last sentences of the conversation, oldest first (for questions that go on from the answer before). */
  history: { role: 'user' | 'assistant'; text: string }[]
  /** The source is Live (real events): QM keeps its stricter rules for orders. In the simulation the operator's explicit order wins over „not needed”. */
  live: boolean
  /** Lazily built, shared by the tools of one turn (the day's pass is the costly part). */
  trace(): Telemetry[]
  issues(): Issue[]
}

export function buildContext(input: { store: Store; scope: Scope; now: Date; real_now?: Date; who: string; actor_label: string; distance: QmContext['distance']; lang?: Lang; returned?: string | null; history?: QmContext['history'] }): QmContext {
  let trace: Telemetry[] | null = null
  let issues: Issue[] | null = null
  const t = (): Telemetry[] => (trace ??= telemetryTrace(input.store, input.now))
  return {
    store: input.store,
    scope: input.scope,
    now: input.now,
    real_now: input.real_now ?? input.now,
    viewing: input.real_now !== undefined && input.real_now.getTime() !== input.now.getTime(),
    who: input.who,
    actor_post_id: actAs(input.store, input.scope),
    actor_label: input.actor_label,
    distance: input.distance,
    tainted: false,
    confirmed: false,
    returned: input.returned ?? null,
    preview: false,
    history: input.history ?? [],
    live: dataSourceOf(input.store) === 'live',
    lang: input.lang ?? DEFAULT_LANG,
    trace: t,
    issues: () => (issues ??= issuesAt(input.store, input.now, t())),
  }
}

/** The places a person can name: the work points, and the zones that are not one of them. */
export function namedPlaces(store: Store): Named[] {
  const points: Named[] = [...store.workPoints.values()].map((w) => ({ id: w.id, name: w.display_name, kind: w.kind }))
  const ids = new Set(points.map((p) => p.id))
  const zones: Named[] = zonesOf(store).filter((z) => !ids.has(z.id) && !z.id.endsWith('perimetru')).map((z) => ({ id: z.id, name: z.name, kind: 'zona' }))
  return [...points, ...zones]
}

/** The work points a place stands for: itself, or, for a sector or a zone, every work point inside it. */
export function workPointIdsOf(store: Store, placeId: string): string[] {
  const zone = zonesOf(store).find((z) => z.id === placeId)
  if (zone) return workPointsIn(store, zone).map((w) => w.id)
  return store.workPoints.has(placeId) ? [placeId] : []
}

/** Whether the session may command anything at a place: the whole scope may; a narrower one only at its own places or where one of its issues is open. */
export function mayActAt(ctx: QmContext, placeId: string): boolean {
  if (isAll(ctx.scope)) return true
  const ids = workPointIdsOf(ctx.store, placeId)
  if (ids.some((id) => ctx.scope.work_point_ids.has(id))) return true
  return ctx.issues().some((i) => ids.includes(i.work_point_id) && i.chain && [i.chain.noticed_by, i.chain.first_responder, i.chain.decides, ...i.chain.coordinates_with, ...i.chain.informed].some((p) => p !== null && ctx.scope.post_ids.has(p.id)))
}
