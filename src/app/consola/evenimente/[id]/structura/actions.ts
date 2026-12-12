'use server'

import { redirect } from 'next/navigation'
import { eventIdText } from '../../../../../domain/evenimente/active'
import { mayManageEvents } from '../../../../../domain/evenimente/events'
import { eventStore } from '../../../../../domain/evenimente/scoped'
import { applyEventEdit, isEditAct, opFromForm, undoEventEdit } from '../../../../../domain/evenimente/structure'
import { currentAccess } from '../../../../../lib/session'
import { withStore } from '../../../../../twin/request'

const text = (f: FormData, k: string, cap = 200): string => {
  const v = f.get(k)
  return typeof v === 'string' ? v.slice(0, cap) : ''
}

const BASE = '/consola/evenimente'

/**
 * Puts on the event the edit the preview showed. The event is named by the form, never read from a cookie; the fingerprint says which preview this confirms.
 * The answer rides in the address, so a reload shows it again.
 */
export async function applyEditAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const act = text(formData, 'act', 10)
  const out = await withStore((real) => {
    const view = mayManageEvents(access) ? eventStore(real, id) : null
    const op = view && isEditAct(act) ? opFromForm(view, act, text(formData, 'cod'), text(formData, 'nume')) : null
    if (!op) return { ok: false as const, errors: [{ code: mayManageEvents(access) ? 'NOT_FOUND' : 'NOT_ALLOWED', message: '' }] }
    return applyEventEdit(real, access, id, op, text(formData, 'fp', 20), new Date())
  })
  return redirect(`${BASE}/${id}/structura?${out.ok ? 'ok=1' : `e=${out.errors.map((e) => encodeURIComponent(e.code)).join(',')}`}`)
}

/** Takes back the last edit of the event's structure. */
export async function undoEditAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const out = await withStore((real) => undoEventEdit(real, access, id, new Date()))
  return redirect(`${BASE}/${id}/structura?${out.ok ? 'ok=2' : `e=${out.errors.map((e) => encodeURIComponent(e.code)).join(',')}`}`)
}
