'use server'

import { revalidatePath } from 'next/cache'
import { setDepartmentEnabled } from '../../../domain/structura/edit'
import { refuseUnless } from '../../../lib/session'
import { withStore } from '../../../twin/request'

/** The switch on a department: the organiser (or the owner) only. */
export async function setDepartmentEnabledAction(formData: FormData): Promise<void> {
  const refused = await refuseUnless('organizator')
  if (refused) return
  const id = String(formData.get('id') ?? '')
  const enabled = formData.get('enabled') === 'da'
  return withStore((store) => {
    setDepartmentEnabled(store, id, enabled, 'organizator:demo', new Date())
    revalidatePath('/consola', 'layout')
  })
}
