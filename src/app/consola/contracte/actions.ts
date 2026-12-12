'use server'

import { revalidatePath } from 'next/cache'
import { advanceContract, departmentApprover } from '../../../domain/financiar/invoices'
import { refuseUnless } from '../../../lib/session'
import { withStore } from '../../../twin/request'
import { getT } from '../../../lib/i18n/server'
import { tr } from '../../../lib/i18n/glossary-pages'
import type { FinResult } from '../../../components/financiar/action-form'

/** Moves a contract one state forward, as the head of its department. */
export async function advanceContractAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const { lang, t } = await getT()
  return withStore((store) => {
    const contract = store.contracts.get(String(data.get('id') ?? ''))
    const by = contract ? departmentApprover(store, contract.department_id) : null
    if (!contract || !by) return { error: t('fin.ctr.err.missing') }
    const r = advanceContract(store, contract.id, by.id, new Date())
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/contracte')
    return { done: true as const, message: t('fin.ctr.done') }
  })
}
