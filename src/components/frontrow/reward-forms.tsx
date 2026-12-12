'use client'

import { requestRewardAction } from '../../app/frontrow/actions'
import { decideRequestAction, grantBonusAction, setTicketOnlyAction } from '../../app/consola/frontrow/actions'
import { useT } from '../../lib/i18n/client'
import { Field, Textarea } from '../ds/field'
import { ActionForm, Submit } from './forms'

/** The button of one reward in the shop. */
/** It stays on the page when the reward cannot be taken (the button is off) so the answer of the last action is not lost. */
export function TakeReward({ rewardId, auto, disabled = false }: { rewardId: string; auto: boolean; disabled?: boolean }) {
  const { t } = useT()
  return (
    <ActionForm action={requestRewardAction}>
      <input type="hidden" name="reward" value={rewardId} />
      <Submit size="lg" variant={disabled ? 'secondary' : 'primary'} disabled={disabled}>{auto ? t('fr.shop.take') : t('fr.shop.ask')}</Submit>
    </ActionForm>
  )
}

/** Approve a reward request, or refuse it with a reason. The reason opens only when asked. */
export function DecideRequest({ requestId }: { requestId: string }) {
  const { t } = useT()
  return (
    <div className="flex flex-wrap items-start gap-2 sm:justify-end">
      <ActionForm action={decideRequestAction} className="grid gap-2 max-sm:flex-1">
        <input type="hidden" name="request" value={requestId} />
        <input type="hidden" name="decision" value="approve" />
        <Submit size="md">{t('fr.org.rewards.approve')}</Submit>
      </ActionForm>
      <details className="[&[open]]:basis-full">
        <summary className="ds-btn list-none [&::-webkit-details-marker]:hidden" data-variant="secondary" data-size="md">{t('fr.org.rewards.refuse')}</summary>
        <ActionForm action={decideRequestAction} className="mt-2 grid gap-2">
          <input type="hidden" name="request" value={requestId} />
          <input type="hidden" name="decision" value="refuse" />
          <Field label={t('fr.org.rewards.reason')}>
            <Textarea name="reason" rows={2} required minLength={3} maxLength={280} placeholder={t('fr.org.rewards.reasonPh')} />
          </Field>
          <Submit variant="destructive">{t('fr.org.rewards.refuseConfirm')}</Submit>
        </ActionForm>
      </details>
    </div>
  )
}

/**
 * "Acordă bonusul" for one artist and one week. The form stays on the page after the grant (without its button): once the bonus is in the journal
 * the page no longer offers it, and a form that went away with it would take its own „Bonus acordat” message with it.
 */
export function GrantBonus({ artistId, week, granted }: { artistId: string; week: string; granted: boolean }) {
  const { t } = useT()
  return (
    <ActionForm action={grantBonusAction}>
      <input type="hidden" name="artist" value={artistId} />
      <input type="hidden" name="week" value={week} />
      {!granted && <Submit variant="secondary">{t('fr.org.bonus.grant')}</Submit>}
    </ActionForm>
  )
}

/** The organiser's switch on one reward: „doar pentru posesori de bilet”. It shows the state it is in and the button that changes it. */
export function TicketOnlyToggle({ rewardId, on }: { rewardId: string; on: boolean }) {
  const { t } = useT()
  return (
    <ActionForm action={setTicketOnlyAction} className="grid gap-1">
      <input type="hidden" name="reward" value={rewardId} />
      <input type="hidden" name="on" value={on ? 'off' : 'on'} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="ds-subtitle">{t('fr.org.ticketOnly.label')}: <strong data-testid={`ticket-only-state-${rewardId}`}>{on ? t('fr.org.ticketOnly.stateOn') : t('fr.org.ticketOnly.stateOff')}</strong></span>
        <Submit variant="secondary" size="sm">{on ? t('fr.org.ticketOnly.off') : t('fr.org.ticketOnly.on')}</Submit>
      </div>
    </ActionForm>
  )
}
