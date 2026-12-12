'use server'

import { revalidatePath } from 'next/cache'
import { impactSentence } from '../../../domain/logistica/impact-text'
import { applyMove, previewMove } from '../../../domain/logistica/move'
import { setTaskStatus } from '../../../domain/logistica/tasks'
import { withStore } from '../../../twin/request'

const PLANNER = 'organizator:demo'
const PATH = '/consola/logistica'

export type MovePreview = { sentence: string; fans: number; minutes: number } | { error: string }

export async function previewMoveAction(slotId: string, newStartsAt: string): Promise<MovePreview> {
  return withStore(async (store) => {
    const r = previewMove(store, slotId, newStartsAt)
    if (!r.ok) return { error: r.errors[0].message }
    return { sentence: impactSentence(r.value), fans: r.value.fans.length, minutes: r.value.shift_minutes }
  })
}

export async function applyMoveAction(slotId: string, newStartsAt: string): Promise<{ error: string } | { fans_notified: number }> {
  return withStore(async (store) => {
    const r = applyMove(store, slotId, newStartsAt, PLANNER, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(PATH)
    revalidatePath('/consola/suport')
    return { fans_notified: r.value.fans_notified }
  })
}

export async function setTaskStatusAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    setTaskStatus(store, String(formData.get('id') ?? ''), String(formData.get('status') ?? ''), PLANNER, new Date())
    revalidatePath(PATH)
  })
}
