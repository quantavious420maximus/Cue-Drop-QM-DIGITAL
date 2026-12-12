'use server'

import { revalidatePath } from 'next/cache'
import { closeCase } from '../../../domain/suport/cases'
import { withStore } from '../../../twin/request'

const REVIEWER = 'organizator:demo'

export async function closeCaseAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    closeCase(store, String(formData.get('id') ?? ''), REVIEWER, new Date())
    revalidatePath('/consola/suport')
  })
}
