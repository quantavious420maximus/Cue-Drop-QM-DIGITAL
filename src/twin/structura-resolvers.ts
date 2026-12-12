import { allows, NOT_AUTHORIZED } from '../domain/acces/access'
import type { Task } from '../domain/logistica/types'
import type { Store } from '../domain/store'
import { decide, decisionsOf, proposeDecision, successorOf, supersede } from '../domain/structura/decisions'
import { departmentView } from '../domain/structura/department-view'
import { moveWorkPoint, renameWorkPoint, setDepartmentEnabled } from '../domain/structura/edit'
import { mapData } from '../domain/structura/map-data'
import { postView } from '../domain/structura/post-view'
import { search } from '../domain/structura/search'
import { tree } from '../domain/structura/tree'
import type { Decision, DecisionOption, Result } from '../domain/structura/types'
import { workPointView } from '../domain/structura/workpoint-view'
import { scopeAllows, scopeForAccess } from '../domain/control/scope'
import { accessOf, type TwinContext } from './live-resolvers'

/** Who acts in the demo; there is no login. */
const BY = 'organizator:demo'
const refused = [NOT_AUTHORIZED]

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

function mapTask(store: Store, t: Task) {
  const rule = t.source.rule_id ? store.rules.get(t.source.rule_id) : undefined
  return { ...t, source: { rule_id: t.source.rule_id ?? null, document: t.source.document ?? null, slot_id: t.source.slot_id ?? null, source_sentence: rule?.source_sentence ?? null } }
}

/** What the structure needs of the organiser: the decider and the proposer are posts, so anyone may be named; the rules decide. */
export function createStructuraResolvers(store: Store, now: () => Date) {
  const allowed = (ctx?: TwinContext) => allows(accessOf(ctx), 'organizator')
  const decisionOut = (d: Decision) => ({ ...d, superseded_by_id: successorOf(store, d.id)?.id ?? null })
  const decisionPayload = (r: Result<Decision>) => ({ decision: r.ok ? decisionOut(r.value) : null, user_errors: errorsOf(r) })
  const options = (list: { label: string; consequence: string }[] | null | undefined): DecisionOption[] | undefined => (list ? list.map((o) => ({ label: o.label, consequence: o.consequence })) : undefined)

  return {
    Query: {
      scena_map: (_: unknown, a: { department_id?: string | null }, ctx?: TwinContext) => (allowed(ctx) ? mapData(store, now(), { department_id: a.department_id ?? null }) : null),
      scena_structure: (_: unknown, __: unknown, ctx?: TwinContext) => (allowed(ctx) ? tree(store) : []),
      scena_department: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        if (!allowed(ctx) && !scopeAllows(scopeForAccess(store, accessOf(ctx), now()), 'department', a.id)) return null
        const r = departmentView(store, a.id, now())
        return r.ok ? { ...r.value, tasks: r.value.tasks.map((t) => mapTask(store, t)), decisions: r.value.decisions.map(decisionOut) } : null
      },
      scena_post: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        if (!allowed(ctx) && !scopeAllows(scopeForAccess(store, accessOf(ctx), now()), 'post', a.id)) return null
        const r = postView(store, a.id)
        return r.ok ? { ...r.value, decisions: r.value.decisions.map(decisionOut) } : null
      },
      scena_workPoint: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return null
        const v = workPointView(store, a.id, now())
        if (!v) return null
        return {
          ...v,
          tasks: v.tasks.map((t) => mapTask(store, t)),
          signals: v.signals.map((s) => ({ id: s.id, title: s.title, detail: s.detail, severity: s.severity, href: s.href })),
          decisions: v.decisions.map(decisionOut),
        }
      },
      scena_decisions: (_: unknown, a: { department_id?: string | null; work_point_id?: string | null; post_id?: string | null; limit?: number | null }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return []
        const limit = typeof a.limit === 'number' && Number.isFinite(a.limit) ? Math.min(Math.max(Math.trunc(a.limit), 0), 500) : undefined
        return decisionsOf(store, { department_id: a.department_id ?? undefined, work_point_id: a.work_point_id ?? undefined, post_id: a.post_id ?? undefined, limit }).map(decisionOut)
      },
      scena_search: (_: unknown, a: { text: string }, ctx?: TwinContext) => (allowed(ctx) ? search(store, a.text) : { text: '', posts: [], departments: [], truncated: false }),
    },
    Mutation: {
      scena_renameWorkPoint: (_: unknown, a: { id: string; name: string }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return { work_point: null, user_errors: refused }
        const r = renameWorkPoint(store, a.id, a.name, BY, now())
        return { work_point: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_moveWorkPoint: (_: unknown, a: { id: string; x: number; z: number }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return { work_point: null, user_errors: refused }
        const r = moveWorkPoint(store, a.id, a.x, a.z, BY, now())
        return { work_point: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_setDepartmentEnabled: (_: unknown, a: { id: string; enabled: boolean }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return { department: null, user_errors: refused }
        const r = setDepartmentEnabled(store, a.id, a.enabled, BY, now())
        return { department: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_proposeDecision: (
        _: unknown,
        a: { what: string; where_work_point_id: string; proposed_by_post_id: string; based_on?: string | null; options: { label: string; consequence: string }[]; informed_post_ids?: string[] | null; tasks?: string[] | null; procedure_id?: string | null },
        ctx?: TwinContext,
      ) => {
        if (!allowed(ctx)) return { decision: null, user_errors: refused }
        return decisionPayload(
          proposeDecision(
            store,
            { what: a.what, where_work_point_id: a.where_work_point_id, proposed_by_post_id: a.proposed_by_post_id, based_on: a.based_on ?? '', options: options(a.options) ?? [], informed_post_ids: a.informed_post_ids ?? [], tasks: a.tasks ?? [], procedure_id: a.procedure_id ?? null },
            now(),
          ),
        )
      },
      scena_decide: (_: unknown, a: { id: string; decided_by_post_id: string; chosen: string; why: string; changed?: string | null; tasks?: string[] | null; informed_post_ids?: string[] | null }, ctx?: TwinContext) => {
        if (!allowed(ctx)) return { decision: null, user_errors: refused }
        return decisionPayload(decide(store, a.id, { decided_by_post_id: a.decided_by_post_id, chosen: a.chosen, why: a.why, changed: a.changed ?? '', tasks: a.tasks ?? [], informed_post_ids: a.informed_post_ids ?? [] }, now()))
      },
      scena_supersede: (
        _: unknown,
        a: { id: string; proposed_by_post_id: string; decided_by_post_id: string; chosen: string; why: string; what?: string | null; based_on?: string | null; options?: { label: string; consequence: string }[] | null; changed?: string | null; tasks?: string[] | null; informed_post_ids?: string[] | null },
        ctx?: TwinContext,
      ) => {
        if (!allowed(ctx)) return { previous: null, next: null, user_errors: refused }
        const r = supersede(
          store,
          a.id,
          { proposed_by_post_id: a.proposed_by_post_id, decided_by_post_id: a.decided_by_post_id, chosen: a.chosen, why: a.why, what: a.what ?? undefined, based_on: a.based_on ?? undefined, options: options(a.options), changed: a.changed ?? '', tasks: a.tasks ?? [], informed_post_ids: a.informed_post_ids ?? [] },
          now(),
        )
        return r.ok ? { previous: decisionOut(r.value.previous), next: decisionOut(r.value.next), user_errors: [] } : { previous: null, next: null, user_errors: r.errors }
      },
    },
  }
}
