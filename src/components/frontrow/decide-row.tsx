'use client'

import { Field, Textarea } from '../ds/field'
import { useT } from '../../lib/i18n/client'
import { ActionForm, Submit } from './forms'
import { decideAction } from '../../app/consola/frontrow/actions'

/** Approve, or reject with a reason. The reason opens only when asked, so the common case is one tap. */
export function DecideRow({ submissionId }: { submissionId: string }) {
  const { t } = useT()
  return (
    <div className="flex flex-wrap items-start gap-2 sm:justify-end">
      <ActionForm action={decideAction} className="grid gap-2 max-sm:flex-1">
        <input type="hidden" name="submission" value={submissionId} />
        <input type="hidden" name="decision" value="approve" />
        <Submit size="md">{t('fr.org.approve')}</Submit>
      </ActionForm>
      <details className="[&[open]]:basis-full">
        <summary className="ds-btn list-none [&::-webkit-details-marker]:hidden" data-variant="secondary" data-size="md">{t('fr.org.reject')}</summary>
        <ActionForm action={decideAction} className="mt-2 grid gap-2">
          <input type="hidden" name="submission" value={submissionId} />
          <input type="hidden" name="decision" value="reject" />
          <Field label={t('fr.org.rejectReason')}>
            <Textarea name="reason" rows={2} required minLength={3} maxLength={280} placeholder={t('fr.org.rejectReasonPh')} />
          </Field>
          <Submit variant="destructive">{t('fr.org.rejectConfirm')}</Submit>
        </ActionForm>
      </details>
    </div>
  )
}
