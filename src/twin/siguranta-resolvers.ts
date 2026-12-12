import { NOT_AUTHORIZED } from '../domain/acces/access'
import { postIdOf } from '../domain/acces/token'
import { scopeForAccess } from '../domain/control/scope'
import type { Store } from '../domain/store'
import { mayEvacuate } from '../domain/siguranta/access'
import { resetThresholds, setThresholds } from '../domain/siguranta/density'
import { askEnd, askStart, confirmEnd, confirmStart, type Actor } from '../domain/siguranta/evacuation'
import { incidentCsv, incidentLog, incidentRows } from '../domain/siguranta/incident-log'
import { computePlan } from '../domain/siguranta/plan'
import { roleSecret } from '../lib/gate'
import { accessOf, type TwinContext } from './live-resolvers'

const refused = [NOT_AUTHORIZED]
const bad = { ok: false, data: null, user_errors: refused }
const done = (r: { ok: true; value: unknown } | { ok: false; errors: { code: string; message: string }[] }) => (r.ok ? { ok: true, data: r.value, user_errors: [] } : { ok: false, data: null, user_errors: r.errors })
const NO_SECRET = { ok: false, data: null, user_errors: [{ code: 'NECONFIGURAT', message: 'Site-ul nu este configurat.' }] }

/**
 * Safety over GraphQL: the plan of an evacuation (a read that changes nothing), the two-step start and end, the density thresholds, and the
 * incident journal. Starting and ending are the owner's, the organiser's and a safety head's only: the matrix (`EVACUATE_OPS`) and the domain
 * (`mayEvacuate`) both say so. The poll never calls a mutation.
 */
export function createSigurantaResolvers(store: Store, now: () => Date, secretOf: () => string | null = () => roleSecret(process.env)) {
  const actorOf = (ctx?: TwinContext): Actor | null => {
    const access = accessOf(ctx)
    if (!access) return null
    if (access.kind === 'owner') return { access, label: 'Proprietar', post_id: null }
    if (access.claim.role === 'organizator') return { access, label: 'Organizator', post_id: null }
    const id = postIdOf(access.claim)
    const post = id ? store.posts.get(id) : undefined
    return post ? { access, label: `${post.title}, ${post.holder}`, post_id: post.id } : { access, label: 'Sesiune necunoscută', post_id: null }
  }
  const mayHere = (ctx?: TwinContext): boolean => mayEvacuate(store, accessOf(ctx), now())
  return {
    Query: {
      scena_evacuationPlan: (_: unknown, a: { target: string }, ctx?: TwinContext) => (mayHere(ctx) ? done(computePlan(store, a.target, now())) : bad),
      scena_incidentRows: (_: unknown, __: unknown, ctx?: TwinContext) => {
        const scope = scopeForAccess(store, accessOf(ctx), now())
        return scope ? incidentRows(store, now(), scope) : null
      },
      scena_incidentLog: (_: unknown, a: { key: string }, ctx?: TwinContext) => {
        const scope = scopeForAccess(store, accessOf(ctx), now())
        if (!scope) return null
        const r = incidentLog(store, now(), scope, a.key)
        return r.ok ? { ...r.value, csv_name: incidentCsv(r.value).filename } : null
      },
    },
    Mutation: {
      scena_evacuationAsk: async (_: unknown, a: { target: string; reason: string; reasonText?: string | null }, ctx?: TwinContext) => {
        const actor = actorOf(ctx)
        const secret = secretOf()
        if (!actor) return bad
        if (!secret) return NO_SECRET
        return done(await askStart(store, { target: a.target, reason: a.reason, reason_text: a.reasonText ?? '' }, actor, secret, now()))
      },
      scena_evacuationConfirm: async (_: unknown, a: { token: string }, ctx?: TwinContext) => {
        const actor = actorOf(ctx)
        const secret = secretOf()
        if (!actor) return bad
        if (!secret) return NO_SECRET
        const r = await confirmStart(store, a.token, actor, secret, now())
        return r.ok ? { ok: true, data: { id: r.value.id, zone: r.value.zone, exercise: r.value.exercise }, user_errors: [] } : { ok: false, data: null, user_errors: r.errors }
      },
      scena_evacuationEndAsk: async (_: unknown, __: unknown, ctx?: TwinContext) => {
        const actor = actorOf(ctx)
        const secret = secretOf()
        if (!actor) return bad
        if (!secret) return NO_SECRET
        return done(await askEnd(store, actor, secret, now()))
      },
      scena_evacuationEndConfirm: async (_: unknown, a: { token: string }, ctx?: TwinContext) => {
        const actor = actorOf(ctx)
        const secret = secretOf()
        if (!actor) return bad
        if (!secret) return NO_SECRET
        const r = await confirmEnd(store, a.token, actor, secret, now())
        return r.ok ? { ok: true, data: { id: r.value.id }, user_errors: [] } : { ok: false, data: null, user_errors: r.errors }
      },
      scena_setDensityThresholds: (_: unknown, a: { atentie?: number | null; actiune?: number | null; oprire?: number | null; reset?: boolean | null }, ctx?: TwinContext) => {
        const actor = actorOf(ctx)
        if (!actor || !mayHere(ctx)) return bad
        if (a.reset) {
          resetThresholds(store, actor.label, now())
          return { ok: true, data: { reset: true }, user_errors: [] }
        }
        const r = setThresholds(store, { atentie: Number(a.atentie), actiune: Number(a.actiune), oprire: Number(a.oprire) }, actor.label, now())
        return r.ok ? { ok: true, data: r.value, user_errors: [] } : { ok: false, data: null, user_errors: r.errors }
      },
    },
  }
}
