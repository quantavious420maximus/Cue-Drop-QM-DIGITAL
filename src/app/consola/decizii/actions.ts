'use server'

import { revalidatePath } from 'next/cache'
import { decide, proposeDecision, supersede } from '../../../domain/structura/decisions'
import { parseOptions } from '../../../domain/structura/options-text'
import { refuseUnless } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type DecisionResult = { error: string } | { done: true; id: string }

const text = (data: FormData, key: string): string => String(data.get(key) ?? '')
const lines = (data: FormData, key: string): string[] => text(data, key).split('\n').map((l) => l.trim()).filter((l) => l !== '')

const refresh = () => revalidatePath('/consola/decizii')

/** A proposal: anybody at a post may propose; nobody has decided yet. The organiser (or the owner) writes it in the demo. */
export async function proposeDecisionAction(_: DecisionResult | null, data: FormData): Promise<DecisionResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = proposeDecision(
      store,
      { what: text(data, 'what'), where_work_point_id: text(data, 'where'), proposed_by_post_id: text(data, 'proposed_by').trim(), based_on: text(data, 'based_on'), options: parseOptions(lines(data, 'options')), tasks: lines(data, 'tasks') },
      new Date(),
    )
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: true as const, id: r.value.id }
  })
}

/** The decision is taken by a post: refused when it is the proposer's own and when it is not above the proposer or named by the procedure. */
export async function decideAction(_: DecisionResult | null, data: FormData): Promise<DecisionResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = decide(store, text(data, 'id'), { decided_by_post_id: text(data, 'decided_by').trim(), chosen: text(data, 'chosen'), why: text(data, 'why'), changed: text(data, 'changed') }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: true as const, id: r.value.id }
  })
}

/** A new decision in the place of one that was taken. The old one stays. */
export async function supersedeAction(_: DecisionResult | null, data: FormData): Promise<DecisionResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = supersede(store, text(data, 'id'), { proposed_by_post_id: text(data, 'proposed_by').trim(), decided_by_post_id: text(data, 'decided_by').trim(), chosen: text(data, 'chosen'), why: text(data, 'why'), changed: text(data, 'changed') }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: true as const, id: r.value.next.id }
  })
}
