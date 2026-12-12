import { scopeForAccess } from '../domain/control/scope'
import { advanceHandoff, assignTask, createHandoff, isHandoffStep, listOpenHandoffs } from '../domain/mesaje/handoffs'
import { sendMessage } from '../domain/mesaje/messages'
import { markAllRead, markThreadRead } from '../domain/mesaje/seen'
import { handoffRow, messageTargets, threadDetail, threadList } from '../domain/mesaje/views'
import { isObjectKind, type ObjectRef } from '../domain/mesaje/types'
import type { Box } from '../domain/mesaje/access'
import type { Store } from '../domain/store'
import { accessOf, type TwinContext } from './live-resolvers'

const objectOf = (kind?: string | null, id?: string | null): ObjectRef | null => (kind && id && isObjectKind(kind) ? { kind, id } : null)
const boxOf = (kind?: string | null, id?: string | null): Box | null => ((kind === 'department' || kind === 'post') && id ? { kind, id } : null)
const done = <T>(r: { ok: true; value: T } | { ok: false; errors: { code: string; message: string }[] }, shape: (v: T) => Record<string, unknown>) => (r.ok ? { ok: true, ...shape(r.value), user_errors: [] } : { ok: false, user_errors: r.errors })

/**
 * Messages and handoffs over GraphQL. Every answer is cut to the session with the same predicates the domain uses (`threadVisible`, `mayUseBox`,
 * `issueAllowed`), and the matrix checks the ids again before a post session gets here. Reads write nothing; the one „last seen” is written by
 * `scena_markThreadRead` and `scena_markAllRead`, which the screen calls when somebody opens a thread.
 */
export function createMesajeResolvers(store: Store, now: () => Date) {
  const scopeOf = (ctx?: TwinContext) => scopeForAccess(store, accessOf(ctx), now())
  return {
    Query: {
      scena_threads: (_: unknown, a: { box?: string | null; boxId?: string | null }, ctx?: TwinContext) => {
        const r = threadList(store, scopeOf(ctx), boxOf(a.box, a.boxId))
        return r.ok ? { ok: true, threads: r.value, user_errors: [] } : { ok: false, threads: [], user_errors: r.errors }
      },
      scena_thread: (_: unknown, a: { id: string; box?: string | null; boxId?: string | null }, ctx?: TwinContext) => {
        const r = threadDetail(store, scopeOf(ctx), a.id, boxOf(a.box, a.boxId))
        return r.ok ? { ok: true, ...r.value, user_errors: [] } : { ok: false, user_errors: r.errors }
      },
      scena_messageTargets: (_: unknown, __: unknown, ctx?: TwinContext) => (scopeOf(ctx) ? messageTargets(store) : []),
      scena_handoffs: (_: unknown, a: { department: string }, ctx?: TwinContext) => {
        const scope = scopeOf(ctx)
        return scope ? listOpenHandoffs(store, scope, a.department).map((o) => handoffRow(store, scope, o)) : []
      },
    },
    Mutation: {
      scena_sendMessage: (_: unknown, a: { fromPostId: string; text: string; threadId?: string | null; toDepartmentId?: string | null; toPostId?: string | null; objectKind?: string | null; objectId?: string | null; subject?: string | null; mentions?: string[] | null }, ctx?: TwinContext) =>
        done(sendMessage(store, scopeOf(ctx), { from_post_id: a.fromPostId, text: a.text, thread_id: a.threadId, to_department_id: a.toDepartmentId, to_post_id: a.toPostId, object: objectOf(a.objectKind, a.objectId), subject: a.subject, mentions: a.mentions ?? [] }, now()), (v) => ({ thread_id: v.thread.id, message_id: v.message.id })),
      scena_markThreadRead: (_: unknown, a: { threadId: string; box?: string | null; boxId?: string | null }, ctx?: TwinContext) => done(markThreadRead(store, scopeOf(ctx), a.threadId, boxOf(a.box, a.boxId)), (v) => v),
      scena_markAllRead: (_: unknown, a: { box?: string | null; boxId?: string | null }, ctx?: TwinContext) => done(markAllRead(store, scopeOf(ctx), boxOf(a.box, a.boxId)), (v) => v),
      scena_createHandoff: (_: unknown, a: { fromPostId: string; toDepartmentId: string; subject: string; detail?: string | null; due: string; objectKind?: string | null; objectId?: string | null }, ctx?: TwinContext) =>
        done(createHandoff(store, scopeOf(ctx), { from_post_id: a.fromPostId, to_department_id: a.toDepartmentId, subject: a.subject, detail: a.detail ?? '', due: a.due, object: objectOf(a.objectKind, a.objectId) }, now()), (v) => ({ handoff_id: v.id, thread_id: v.thread_id })),
      scena_assignTask: (_: unknown, a: { fromPostId: string; toPostId: string; subject: string; detail?: string | null; due: string; objectKind?: string | null; objectId?: string | null }, ctx?: TwinContext) =>
        done(assignTask(store, scopeOf(ctx), { from_post_id: a.fromPostId, to_post_id: a.toPostId, subject: a.subject, detail: a.detail ?? '', due: a.due, object: objectOf(a.objectKind, a.objectId) }, now()), (v) => ({ handoff_id: v.id, thread_id: v.thread_id })),
      scena_advanceHandoff: (_: unknown, a: { id: string; step: string; byPostId: string; reason?: string | null }, ctx?: TwinContext) => {
        if (!isHandoffStep(a.step)) return { ok: false, user_errors: [{ code: 'BAD_STEP', message: 'Pasul nu există.' }] }
        return done(advanceHandoff(store, scopeOf(ctx), a.id, a.step, a.byPostId, now(), a.reason ?? undefined), (v) => ({ status: v.status }))
      },
    },
  }
}
