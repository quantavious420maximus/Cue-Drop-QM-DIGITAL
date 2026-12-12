'use client'

import { useState, useTransition } from 'react'
import { Button } from '../../../components/ui/button'
import { formatRonIn } from '../../../domain/suport/templates'
import { useT } from '../../../lib/i18n/client'
import { payInstallmentAction, type PayInstallmentState } from './actions'

/**
 * „Plătește rata”: the simulated payment of the next instalment. The button shows only for the ticket's buyer and only while an instalment is left;
 * the confirmation stays after the plan is complete and the button is gone, so it lives here and not in the button.
 */
export function PayInstallment({ barcode, canPay, hasNext }: { barcode: string; canPay: boolean; hasNext: boolean }) {
  const { t, lang } = useT()
  const [state, setState] = useState<PayInstallmentState | null>(null)
  const [pending, start] = useTransition()
  const ron = (bani: number) => formatRonIn(lang, bani)
  return (
    <div className="mt-4 grid gap-2">
      {hasNext && canPay && (
        <>
          <Button type="button" variant="ghost" disabled={pending} className="w-full" data-testid="pay-installment" onClick={() => start(async () => setState(await payInstallmentAction(barcode)))}>
            {pending ? t('tk.plan.paying') : t('tk.plan.pay')}
          </Button>
          <p className="ds-body">{t('tk.plan.sim')}</p>
        </>
      )}
      {hasNext && !canPay && <p className="text-sm text-ink-3">{t('tk.plan.notYours')}</p>}
      {state && 'error' in state && <p role="alert" className="text-sm text-scarlet-ink">{state.error}</p>}
      {state && 'paid' in state && (
        <p role="status" className="text-sm text-ok-ink" data-testid="installment-paid">
          {state.paid.complete
            ? t('tk.plan.doneAll', { n: state.paid.number })
            : t('tk.plan.done', { n: state.paid.number, paid: ron(state.paid.paid), left: ron(state.paid.left) })}
        </p>
      )}
    </div>
  )
}
