'use server'

import { revalidatePath } from 'next/cache'
import { moveWorkPoint, renameWorkPoint } from '../../../../domain/structura/edit'
import { refuseUnless } from '../../../../lib/session'
import { withStore } from '../../../../twin/request'

const BY = 'organizator:demo'

export type EditResult = { error: string } | { done: true }

const text = (data: FormData, key: string): string => String(data.get(key) ?? '')

/** A new display name for a work point: the organiser (or the owner) only. */
export async function renameWorkPointAction(_: EditResult | null, data: FormData): Promise<EditResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = renameWorkPoint(store, text(data, 'id'), text(data, 'name'), BY, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola', 'layout')
    return { done: true as const }
  })
}

/** A new position for a work point: the organiser (or the owner) only. */
export async function moveWorkPointAction(_: EditResult | null, data: FormData): Promise<EditResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = moveWorkPoint(store, text(data, 'id'), Number(text(data, 'x')), Number(text(data, 'z')), BY, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/consola', 'layout')
    return { done: true as const }
  })
}
