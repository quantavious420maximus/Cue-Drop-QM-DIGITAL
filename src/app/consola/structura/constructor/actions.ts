'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { applyDraft, previewApply, previewRevert, revertApply, type ApplyPreview } from '../../../../domain/structura/builder/apply'
import { createDraft, deleteDraft, editDraft, undoDraft } from '../../../../domain/structura/builder/draft'
import type { NodeRef } from '../../../../domain/structura/builder/model'
import { parseOp } from '../../../../domain/structura/builder/parse'
import { editorFor } from '../../../../domain/structura/builder/rights'
import { deleteImpact, redoEdit, runEdit, undoEdit, type DeleteImpact } from '../../../../domain/structura/builder/run'
import type { Store } from '../../../../domain/store'
import { currentAccess } from '../../../../lib/session'
import { withStore } from '../../../../twin/request'

export type StepResult = { ok: true; message: string } | { ok: false; error: string; list?: string[] }

const REFUSED: StepResult = { ok: false, error: 'Nu ai voie să schimbi structura.' }
const PATH = '/consola/structura/constructor'

async function editor(store: Store) {
  return editorFor(store, await currentAccess())
}

const failed = (errors: { code: string; message: string }[]): StepResult => ({ ok: false, error: errors[0]?.message ?? 'Nu s-a putut.', ...(errors.length > 1 ? { list: errors.map((e) => e.message) } : {}) })

/** One edit, on the active structure (`draftId` null) or on a draft. The rights are those of the session, worked out here: nothing the browser sends decides them. */
export async function runOpAction(raw: unknown, draftId: string | null): Promise<StepResult> {
  const op = parseOp(raw)
  if (!op) return { ok: false, error: 'Schimbarea cerută nu se înțelege.' }
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return REFUSED
    const now = new Date()
    const r = draftId ? editDraft(store, draftId, op, ed, now) : runEdit(store, op, ed, now)
    if (!r.ok) return failed(r.errors)
    revalidatePath(PATH, 'layout')
    return { ok: true, message: r.value.label } satisfies StepResult
  })
}

export async function undoAction(draftId: string | null): Promise<StepResult> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return REFUSED
    const r = draftId ? undoDraft(store, draftId, ed, new Date()) : undoEdit(store, ed, new Date())
    if (!r.ok) return failed(r.errors)
    revalidatePath(PATH, 'layout')
    return { ok: true, message: r.value.label } satisfies StepResult
  })
}

export async function redoAction(): Promise<StepResult> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return REFUSED
    const r = redoEdit(store, ed, new Date())
    if (!r.ok) return failed(r.errors)
    revalidatePath(PATH, 'layout')
    return { ok: true, message: r.value.label } satisfies StepResult
  })
}

/** What a deletion would take and what holds it back, before the person confirms. Writes nothing. */
export async function impactAction(kind: string, id: string): Promise<{ ok: true; impact: DeleteImpact } | { ok: false; error: string }> {
  const op = parseOp({ t: 'delete', node: { kind, id } })
  if (!op || op.t !== 'delete') return { ok: false, error: 'Nu înțeleg ce vrei să ștergi.' }
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return { ok: false, error: REFUSED.ok ? '' : REFUSED.error } as const
    const r = deleteImpact(store, op.node as NodeRef, ed, new Date())
    return r.ok ? ({ ok: true, impact: r.value } as const) : ({ ok: false, error: r.errors[0]?.message ?? 'Nu se poate.' } as const)
  })
}

export async function createDraftAction(formData: FormData): Promise<void> {
  const template = String(formData.get('template') ?? '')
  const name = String(formData.get('name') ?? '')
  const id = await withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return null
    const r = createDraft(store, { template, name }, ed, new Date())
    return r.ok ? r.value.id : null
  })
  revalidatePath(PATH, 'layout')
  redirect(id ? `${PATH}/ciorna/${encodeURIComponent(id)}` : `${PATH}?eroare=ciorna`)
}

export async function deleteDraftAction(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '')
  await withStore(async (store) => {
    const ed = await editor(store)
    if (ed) deleteDraft(store, id, ed, new Date())
  })
  revalidatePath(PATH, 'layout')
  redirect(PATH)
}

/** Step one of applying a draft: what would change and what would stop it, with the fingerprint the confirmation must carry. Writes nothing. */
export async function previewApplyAction(draftId: string): Promise<{ ok: true; preview: ApplyPreview } | { ok: false; error: string }> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return { ok: false, error: REFUSED.ok ? '' : REFUSED.error } as const
    const r = previewApply(store, draftId, ed, new Date())
    return r.ok ? ({ ok: true, preview: r.value } as const) : ({ ok: false, error: r.errors[0]?.message ?? 'Nu se poate.' } as const)
  })
}

/** Step two: the draft becomes the active structure, only when the fingerprint of the preview still matches. The rights are the session's. */
export async function applyDraftAction(draftId: string, fingerprint: string): Promise<StepResult> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return REFUSED
    const r = applyDraft(store, draftId, fingerprint, ed, new Date())
    if (!r.ok) return failed(r.errors)
    revalidatePath('/consola', 'layout')
    revalidatePath('/control')
    return { ok: true, message: r.value.label } satisfies StepResult
  })
}

export async function revertPreviewAction(): Promise<{ ok: true; draft_name: string; applied_at: string; by_label: string; blockers: string[]; later_edits: number } | { ok: false; error: string }> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return { ok: false, error: REFUSED.ok ? '' : REFUSED.error } as const
    const r = previewRevert(store, ed, new Date())
    return r.ok ? ({ ok: true, ...r.value, blockers: r.value.blockers.map((b) => b.message) } as const) : ({ ok: false, error: r.errors[0]?.message ?? 'Nu se poate.' } as const)
  })
}

export async function revertApplyAction(): Promise<StepResult> {
  return withStore(async (store) => {
    const ed = await editor(store)
    if (!ed) return REFUSED
    const r = revertApply(store, ed, new Date())
    if (!r.ok) return failed(r.errors)
    revalidatePath('/consola', 'layout')
    revalidatePath('/control')
    return { ok: true, message: r.value.label } satisfies StepResult
  })
}
