'use server'

import { revalidatePath } from 'next/cache'
import { finishTeamTask, takeTeamTask } from '../../domain/incident/team'
import { refuseUnless } from '../../lib/session'
import { withStore } from '../../twin/request'

/** „Am preluat” and „Gata”: the team or the organiser (or the owner). */
export async function teamTaskAction(formData: FormData): Promise<void> {
  if (await refuseUnless('echipa', 'organizator')) return
  const id = String(formData.get('id') ?? '')
  const to = String(formData.get('to') ?? '')
  await withStore((store) => {
    const now = new Date()
    if (to === 'preluat') takeTeamTask(store, id, 'echipa:demo', now)
    else if (to === 'gata') finishTeamTask(store, id, 'echipa:demo', now)
    revalidatePath('/echipa')
    revalidatePath('/consola')
  })
}
