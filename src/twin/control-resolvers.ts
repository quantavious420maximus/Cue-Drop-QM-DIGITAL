import { GraphQLScalarType } from 'graphql'
import { allows, NOT_AUTHORIZED } from '../domain/acces/access'
import { postIdOf } from '../domain/acces/token'
import { orgNode, rootOf } from '../domain/control/explorer'
import { parseCursor, resolveCursor } from '../domain/control/cursor'
import { dayView, issueReplay } from '../domain/control/day'
import { acceptForecast } from '../domain/control/forecast-take'
import { alertFor } from '../domain/control/predictive'
import { issuesAt } from '../domain/control/issues'
import { isAll, issueAllowed, isNodeKind, scopeAllows, scopeForAccess } from '../domain/control/scope'
import { anchorClock, setControlClock, setDemoClock, settleControl, takeAction } from '../domain/control/take'
import { telemetryTrace } from '../domain/control/telemetry'
import { controlView } from '../domain/control/view'
import { zoneView } from '../domain/control/zone'
import { dataSourceOf, isDataSource, writeIngest } from '../domain/ingest/config'
import { liveFeedOf, loadHistoricFeed, setLiveFeed } from '../domain/ingest/feed'
import { staffStrip } from '../domain/porti/staff'
import type { Store } from '../domain/store'
import { accessOf, type TwinContext } from './live-resolvers'
import { getEventSink } from './ingest-context'

/** The compact answers of Event Control are plain JSON: the types live in the domain, the wire does not repeat them. */
export const JSON_SCALAR = new GraphQLScalarType({ name: 'scena_JSON', serialize: (v) => v, parseValue: (v) => v })

const refused = [NOT_AUTHORIZED]

/**
 * Event Control over GraphQL. Every answer is cut to the session's scope here as well as in the matrix (`decideOperation`): both use the
 * same predicates (`scopeAllows`, `issueAllowed`), so a scoped session that gets past one still meets the other.
 */
export function createControlResolvers(store: Store, now: () => Date) {
  const scopeOf = (ctx?: TwinContext) => scopeForAccess(store, accessOf(ctx), now())
  const sessionPost = (ctx?: TwinContext): string | null => {
    const a = accessOf(ctx)
    return a?.kind === 'role' ? postIdOf(a.claim) : null
  }
  return {
    Query: {
      // `at` is the time cursor: the view of that instant, a pure read. With the live source a past instant is read from the stored aggregates
      // (the feed is taken for that instant, used for this one view and put back); a future one does not exist there and is cut to „acum”.
      scena_control: async (_: unknown, a: { focus?: string | null; zone?: string | null; at?: string | null }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return null
        if (a.focus && !scopeAllows(scope, 'workpoint', a.focus)) return null
        const t = now()
        const cursor = a.at ? resolveCursor(store, t, a.at) : null
        if (cursor && cursor.mode !== 'now' && dataSourceOf(store) === 'live') {
          const feed = await loadHistoricFeed(store, getEventSink(), cursor.at)
          const present = liveFeedOf(store)
          setLiveFeed(store, feed)
          try {
            return controlView(store, t, scope, sessionPost(ctx), a.zone ?? null, cursor)
          } finally {
            setLiveFeed(store, present)
          }
        }
        const view = controlView(store, t, scope, sessionPost(ctx), a.zone ?? null, cursor)
        // the accredited staff: the present only, and the organiser's only (a post session sees no strip)
        return isAll(scope) && (!cursor || cursor.mode === 'now') ? { ...view, staff: await staffStrip(store, getEventSink(), t) } : view
      },
      // The festival day in one read, for the timeline: frames of the numbers (simulation), the programme's sets and the day's issues.
      scena_controlDay: (_: unknown, _a: unknown, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        return scope ? dayView(store, now(), scope) : null
      },
      scena_issueReplay: (_: unknown, a: { key: string }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return null
        const r = issueReplay(store, now(), scope, a.key)
        return r.ok ? r.value : null
      },
      scena_orgNode: (_: unknown, a: { kind: string; id?: string | null; zone?: string | null }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return null
        if (a.kind === 'start') {
          const r = rootOf(store, scope)
          return orgNode(store, r.kind, r.id, now(), scope, a.zone ?? null)
        }
        if (a.kind === 'root') return orgNode(store, 'root', '', now(), scope, a.zone ?? null)
        if (!isNodeKind(a.kind)) return null
        return orgNode(store, a.kind, a.id ?? '', now(), scope, a.zone ?? null)
      },
      scena_zone: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        return scope ? zoneView(store, a.id, now(), scope) : null
      },
    },
    Mutation: {
      scena_takeControlAction: (_: unknown, a: { issueKey: string; action: string; byPostId?: string | null }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        const t = now()
        if (!scope || !issueAllowed(store, scope, a.issueKey, t)) return { ok: false, decision_id: null, task_ids: [], user_errors: refused }
        let by = a.byPostId ?? null
        if (!isAll(scope)) {
          // a session bound to a post acts as that post, and only as it
          if (by !== scope.post_id) return { ok: false, decision_id: null, task_ids: [], user_errors: refused }
        } else if (by === null) {
          by = issuesAt(store, t, telemetryTrace(store, t)).find((i) => i.key === a.issueKey)?.chain.decides?.id ?? null
        }
        if (isAll(scope)) settleControl(store, t)
        const r = takeAction(store, a.issueKey, a.action, by ?? '', t, scope)
        return r.ok ? { ok: true, decision_id: r.value.decision.id, task_ids: r.value.task_ids, user_errors: [] } : { ok: false, decision_id: null, task_ids: [], user_errors: r.errors }
      },
      scena_acceptForecast: (_: unknown, a: { alertKey: string; byPostId?: string | null }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return { ok: false, decision_id: null, task_ids: [], user_errors: refused }
        const t = now()
        let by = a.byPostId ?? null
        if (!isAll(scope)) {
          if (by !== scope.post_id) return { ok: false, decision_id: null, task_ids: [], user_errors: refused }
        } else if (by === null) {
          by = alertFor(store, t, scope, null, telemetryTrace(store, t), a.alertKey)?.issue.chain.decides?.id ?? null
        }
        if (isAll(scope)) settleControl(store, t)
        const r = acceptForecast(store, a.alertKey, by ?? '', t, scope, sessionPost(ctx))
        return r.ok ? { ok: true, decision_id: r.value.decision_id, task_ids: r.value.task_ids, user_errors: [] } : { ok: false, decision_id: null, task_ids: [], user_errors: r.errors }
      },
      scena_settleControl: (_: unknown, a: { issueKey?: string | null }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        if (!scope) return { settled: 0, user_errors: refused }
        if (!isAll(scope) && !a.issueKey) return { settled: 0, user_errors: refused }
        const t = now()
        if (a.issueKey && !issueAllowed(store, scope, a.issueKey, t)) return { settled: 0, user_errors: refused }
        return { settled: settleControl(store, t, a.issueKey ? { key: a.issueKey, scope } : null), user_errors: [] }
      },
      scena_setDemoClock: (_: unknown, a: { day?: string | null; minute?: number | null }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'organizator')) return { ok: false, offset_minutes: null, user_errors: refused }
        const choice = a.day ? { day: a.day, minute: a.minute ?? Number.NaN } : null
        const r = setDemoClock(store, choice, now())
        return r.ok ? { ok: true, offset_minutes: r.value.clock_offset_min, user_errors: [] } : { ok: false, offset_minutes: null, user_errors: r.errors }
      },
      scena_setDataSource: (_: unknown, a: { source: string }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'organizator')) return { ok: false, source: null, user_errors: refused }
        if (!isDataSource(a.source)) return { ok: false, source: null, user_errors: [{ code: 'BAD_SOURCE', message: 'Sursa poate fi „simulator” sau „live”.' }] }
        return { ok: true, source: writeIngest(store, { source: a.source }).source, user_errors: [] }
      },
      scena_setControlClock: (_: unknown, a: { minutes: number }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'organizator')) return { ok: false, offset_minutes: null, user_errors: refused }
        const r = setControlClock(store, a.minutes, now())
        return r.ok ? { ok: true, offset_minutes: r.value.clock_offset_min, user_errors: [] } : { ok: false, offset_minutes: null, user_errors: r.errors }
      },
      scena_anchorControlClock: (_: unknown, a: { at: string }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'organizator')) return { ok: false, offset_minutes: null, user_errors: refused }
        const t = now()
        const when = parseCursor(a.at, t)
        if (!when) return { ok: false, offset_minutes: null, user_errors: [{ code: 'BAD_AT', message: 'Momentul nu poate fi citit.' }] }
        const r = anchorClock(store, when, t)
        return r.ok ? { ok: true, offset_minutes: r.value.clock_offset_min, user_errors: [] } : { ok: false, offset_minutes: null, user_errors: r.errors }
      },
    },
  }
}
