'use server'

import { revalidatePath } from 'next/cache'
import { decideIncident } from '../../../../domain/incident/decide'
import { refuseUnless } from '../../../../lib/session'
import { withStore } from '../../../../twin/request'

export type DecideState = { error: string } | { done: string }

/** „Hotărăște”: only the organiser (or the owner). */
export async function decideAction(reportId: string, option: string, fanChoices: string[]): Promise<DecideState> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = decideIncident(store, reportId, { option, fan_choices: fanChoices, by: 'organizator:demo' }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(`/consola/incident/${reportId}`)
    revalidatePath('/consola')
    revalidatePath('/echipa')
    return { done: `Trimis. ${r.value.tasks.length} sarcini pentru echipe și ${r.value.notified} bilete anunțate.` }
  })
}
