'use server'

import { revalidatePath } from 'next/cache'
import { NOT_AUTHORIZED, ownsTicket } from '../../../domain/acces/access'
import { chooseFanOption, confirmationFor } from '../../../domain/incident/fan-choice'
import { trProgramme } from '../../../lib/i18n/glossary-programme'
import { getLang } from '../../../lib/i18n/server'
import { currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type ChooseState = { error: string } | { done: string }

/** The owner of the ticket answers the notice. Only a session that owns the ticket (or the owner) may. */
export async function chooseFanAction(barcode: string, choice: string, detail: string): Promise<ChooseState> {
  const access = await currentAccess()
  const lang = await getLang()
  return withStore((store) => {
    if (!ownsTicket(store, access, barcode)) return { error: trProgramme(lang, NOT_AUTHORIZED.message) }
    const r = chooseFanOption(store, barcode, choice, detail, new Date())
    if (!r.ok) return { error: trProgramme(lang, r.errors[0].message) }
    revalidatePath(`/bilet/${barcode}`)
    revalidatePath('/consola')
    return { done: trProgramme(lang, confirmationFor(store, r.value)) }
  })
}
