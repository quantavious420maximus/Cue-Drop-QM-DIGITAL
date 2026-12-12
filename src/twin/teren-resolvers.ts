import { NOT_AUTHORIZED, ownsTicket } from '../domain/acces/access'
import { postIdOf } from '../domain/acces/token'
import { buyerOf } from '../domain/acces/token'
import { isAll, scopeForAccess } from '../domain/control/scope'
import type { Store } from '../domain/store'
import { announcementRows, announcementsFor, mayAnnounce, noteShown, sendAnnouncementOnce, targetChoices } from '../domain/teren/announcements'
import { answerRequest, arriveRequest, sendProposal, settleRequests } from '../domain/teren/dispatch'
import { euView } from '../domain/teren/eu'
import { heartbeat } from '../domain/teren/presence'
import { linkScope } from '../domain/teren/link-access'
import { claimLive, issueLink, linkRows, noteSeen, revokeLink, shiftEnd } from '../domain/teren/links'
import { fileReport } from '../domain/teren/reports'
import { accessOf, type TwinContext } from './live-resolvers'
import { ticketing } from '../domain/platform'

const refused = [NOT_AUTHORIZED]
const bad = { ok: false, data: null, user_errors: refused }
const done = (r: { ok: true; value: unknown } | { ok: false; errors: { code: string; message: string }[] }) => (r.ok ? { ok: true, data: r.value, user_errors: [] } : { ok: false, data: null, user_errors: r.errors })

/**
 * The people on the ground over GraphQL: the phone page of a post, the requests sent to people, announcements to participants and the links of
 * the QR codes of posts. The post and the place of the phone page always come from the session, never from an argument: an id of a task, a
 * request or a thread of another post finds nothing. Reads write nothing.
 */
export function createTerenResolvers(store: Store, now: () => Date) {
  /** The post of a session bound to a post whose link is still good; null for anybody else. */
  const myPost = (ctx?: TwinContext): { id: string; claim: NonNullable<ReturnType<typeof accessOf>> & { kind: 'role' } } | null => {
    const a = accessOf(ctx)
    if (!a || a.kind !== 'role' || a.claim.role !== 'post') return null
    const id = postIdOf(a.claim)
    return id && store.posts.has(id) && claimLive(store, a.claim, now()) ? { id, claim: a } : null
  }
  const label = (ctx?: TwinContext): { post: string | null; text: string } => {
    const a = accessOf(ctx)
    if (a?.kind === 'owner') return { post: null, text: 'Proprietar' }
    if (a?.kind === 'role' && a.claim.role === 'organizator') return { post: null, text: 'Organizator' }
    const p = a?.kind === 'role' ? postIdOf(a.claim) : null
    const post = p ? store.posts.get(p) : null
    return { post: p, text: post ? `${post.title}, ${post.holder}` : 'Event Control' }
  }
  const operator = (ctx?: TwinContext): boolean => mayAnnounce(accessOf(ctx))
  return {
    Query: {
      scena_eu: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const me = myPost(ctx)
        return me ? euView(store, me.id, now()) : null
      },
      scena_announcements: (_: unknown, a: { barcode?: string | null }, ctx?: TwinContext) => {
        const access = accessOf(ctx)
        // the zone a participant is in is theirs alone: only their own session (or the password) may ask with their ticket
        let email: string | null = null
        if (a.barcode && ownsTicket(store, access, a.barcode)) email = ticketing(store).ticket(a.barcode)?.customer_email ?? null
        else if (access?.kind === 'role' && access.claim.role === 'client') email = buyerOf(access.claim)
        return announcementsFor(store, email, now())
      },
      scena_announcementRows: (_: unknown, __: unknown, ctx?: TwinContext) => (operator(ctx) ? { rows: announcementRows(store, now()), targets: targetChoices(store) } : null),
      scena_entryLinks: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const ls = linkScope(store, accessOf(ctx), now())
        return ls ? linkRows(store, ls.allowed, now()) : null
      },
    },
    Mutation: {
      scena_euHeartbeat: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const me = myPost(ctx)
        if (!me) return bad
        const t = now()
        const wrote = heartbeat(store, me.id, t)
        if (wrote) noteSeen(store, me.claim.claim, t)
        return { ok: true, data: { wrote }, user_errors: [] }
      },
      scena_euAnswer: (_: unknown, a: { id: string; answer: string; reason?: string | null; text?: string | null }, ctx?: TwinContext) => {
        const me = myPost(ctx)
        if (!me) return bad
        if (a.answer === 'primit') return done(answerRequest(store, me.id, a.id, { kind: 'primit' }, now()))
        if (a.answer === 'refuzat') return done(answerRequest(store, me.id, a.id, { kind: 'refuzat', reason: a.reason ?? '', text: a.text ?? '' }, now()))
        return { ok: false, data: null, user_errors: [{ code: 'BAD_ANSWER', message: 'Răspunsul poate fi „primit” sau „refuzat”.' }] }
      },
      scena_euArrive: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const me = myPost(ctx)
        return me ? done(arriveRequest(store, me.id, now())) : bad
      },
      scena_euReport: (_: unknown, a: { kind: string; placeId?: string | null; severity?: number | null; note?: string | null }, ctx?: TwinContext) => {
        const me = myPost(ctx)
        if (!me) return bad
        const r = fileReport(store, me.id, { kind: a.kind, place_id: a.placeId, severity: a.severity ?? 0, note: a.note }, now())
        return r.ok ? { ok: true, data: { merged: r.value.merged, id: r.value.report.id }, user_errors: [] } : { ok: false, data: null, user_errors: r.errors }
      },
      scena_dispatchProposal: (_: unknown, a: { requestId: string }, ctx?: TwinContext) => {
        const scope = scopeForAccess(store, accessOf(ctx), now())
        if (!scope) return bad
        const l = label(ctx)
        return done(sendProposal(store, a.requestId, scope, isAll(scope) ? null : scope.post_id, l.text, now()))
      },
      scena_settleDispatch: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const scope = scopeForAccess(store, accessOf(ctx), now())
        return scope ? { ok: true, data: { settled: settleRequests(store, now()) }, user_errors: [] } : bad
      },
      scena_sendAnnouncement: (_: unknown, a: { title: string; text: string; target?: string | null; severity: string; minutes: number }, ctx?: TwinContext) => {
        if (!operator(ctx)) return bad
        const l = label(ctx)
        return done(sendAnnouncementOnce(store, { title: a.title, text: a.text, target: a.target ?? 'all', severity: a.severity, minutes: a.minutes }, { label: l.text, post_id: null, via: 'ecran' }, now()))
      },
      scena_announcementShown: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        const access = accessOf(ctx)
        if (!access || (access.kind === 'role' && access.claim.role !== 'client')) return bad
        return { ok: true, data: { counted: noteShown(store, a.id, now()) }, user_errors: [] }
      },
      scena_issueLink: (_: unknown, a: { postId: string; expiresAt?: string | null }, ctx?: TwinContext) => {
        const ls = linkScope(store, accessOf(ctx), now())
        if (!ls || !ls.allowed(a.postId)) return bad
        const t = now()
        const end = a.expiresAt ? new Date(a.expiresAt) : shiftEnd(store, a.postId, t)
        const r = issueLink(store, a.postId, label(ctx).text, end, t)
        return r.ok ? { ok: true, data: { id: r.value.link.id, expires_at: r.value.link.expires_at }, user_errors: [] } : { ok: false, data: null, user_errors: r.errors }
      },
      scena_revokeLink: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        const ls = linkScope(store, accessOf(ctx), now())
        const link = ls ? linkRows(store, ls.allowed, now()).find((l) => l.id === a.id) : undefined
        if (!ls || !link) return bad
        return done(revokeLink(store, a.id, label(ctx).text, now()))
      },
    },
  }
}
