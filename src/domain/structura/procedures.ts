import { append } from '../journal'
import type { Store } from '../store'
import { decide, informPosts, proposeDecision } from './decisions'
import { resolveCast } from './procedure-casts'
import type { Decision, LiveProcedure, Post, Result } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1)

function cast(store: Store, procedureId: string) {
  const procedure = store.procedures.get(procedureId)
  if (!procedure) return fail<{ procedure: LiveProcedure; played: NonNullable<ReturnType<typeof resolveCast>> }>('PROCEDURE_NOT_FOUND', `Procedura ${procedureId} nu există.`)
  const played = resolveCast(store, procedureId)
  if (!played) return fail<{ procedure: LiveProcedure; played: NonNullable<ReturnType<typeof resolveCast>> }>('CAST_INCOMPLETE', `Posturile procedurii „${procedure.situation}” nu sunt toate în structură.`)
  return { ok: true as const, value: { procedure, played } }
}

const where = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

/** The posts that play the procedure, or why they cannot. */
export const procedureCast = cast

/** 1. A post notices the situation: it is written in the journal, about the work point where it happens. */
export function noticeSituation(store: Store, procedureId: string, now: Date): Result<Post> {
  const c = cast(store, procedureId)
  if (!c.ok) return c
  const { procedure, played } = c.value
  const point = played.cast.work_point_id
  append(store, {
    type: 'procedure.noticed',
    actor: played.notices.id,
    subject: `procedure:${procedureId}`,
    data: { procedure_id: procedureId, work_point_id: point, post_id: played.notices.id, title: `${played.notices.title} observă: ${lower(procedure.situation)}`, detail: `${played.notices.holder} (date de test), la ${where(store, point)}.` },
    synthetic: true,
  }, now)
  return { ok: true, value: played.notices }
}

/** 2. The first responder acts: writes the proposal, with the options of the procedure. */
export function actFirst(store: Store, procedureId: string, now: Date): Result<Decision> {
  const c = cast(store, procedureId)
  if (!c.ok) return c
  const { procedure, played } = c.value
  return proposeDecision(
    store,
    {
      what: procedure.situation,
      where_work_point_id: played.cast.work_point_id,
      proposed_by_post_id: played.first_responder.id,
      based_on: `Procedura live „${procedure.situation}”: a observat ${played.notices.title} (${played.notices.id}).`,
      options: played.cast.options,
      tasks: played.cast.tasks,
      procedure_id: procedureId,
    },
    now,
  )
}

/** 3. The posts of coordination are told, before anything is decided. */
export function informCoordination(store: Store, procedureId: string, decisionId: string, now: Date): Result<Decision> {
  const c = cast(store, procedureId)
  if (!c.ok) return c
  return informPosts(store, decisionId, c.value.played.coordinates_with.map((p) => p.id), now)
}

/** 4. The post the procedure names decides, through the same rules as any decision. */
export function decideByProcedure(store: Store, procedureId: string, decisionId: string, now: Date): Result<Decision> {
  const c = cast(store, procedureId)
  if (!c.ok) return c
  const { played } = c.value
  const option = played.cast.options[played.cast.choose]
  return decide(store, decisionId, { decided_by_post_id: played.deciders[0].id, chosen: option.label, why: played.cast.why, changed: played.cast.changed }, now)
}

/** 5. What the procedure says to write down is shown as written: the record is the decision itself. */
export function showRecord(store: Store, procedureId: string, decisionId: string, now: Date): Result<Decision> {
  const c = cast(store, procedureId)
  if (!c.ok) return c
  const decision = store.decisions.get(decisionId)
  if (!decision || decision.decided_at === null) return fail('NOT_DECIDED', 'Decizia nu a fost luată încă.')
  append(store, {
    type: 'procedure.recorded',
    actor: decision.decided_by_post_id,
    subject: `procedure:${procedureId}`,
    data: { procedure_id: procedureId, work_point_id: decision.where_work_point_id, decision_id: decisionId, title: `Decizie scrisă: ${decision.what}`, detail: `Se consemnează: ${lower(c.value.procedure.records)}.` },
    synthetic: true,
  }, now)
  return { ok: true, value: decision }
}
