'use client'

import { useActionState } from 'react'
import { Button } from '../../../components/ui/button'
import { useT } from '../../../lib/i18n/client'
import { field } from '../../../components/ui/field'
import type { RiskRule, Thresholds } from '../../../domain/antifrauda/types'
import { saveRuleAction, saveThresholdsAction, simulateAction, startLaunchAction, type FormState } from './actions'

const PARAMS = new Set(['seconds', 'max_carts', 'window_minutes', 'max_emails', 'max_buyers', 'default_limit'])

function Status({ state }: { state: FormState }) {
  if (!state) return null
  return <p role="status" className={`text-sm ${state.tone === 'ok' ? 'text-ok-ink' : 'text-scarlet-ink'}`}>{state.message}</p>
}

export function LaunchForm({ active, rate }: { active: boolean; rate: number }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(startLaunchAction, null)
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('af.f.rate')}</span>
        <input name="admit_per_tick" type="number" min={1} max={1000} step={1} defaultValue={rate} className={`${field} w-32`} />
      </label>
      <Button type="submit" disabled={pending}>{active ? t('af.f.change') : t('af.f.start')}</Button>
      <Status state={state} />
    </form>
  )
}

export function RuleForm({ rule, sentence }: { rule: RiskRule; sentence: string }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(saveRuleAction, null)
  return (
    <form action={action} className="ds-tile gap-3">
      <input type="hidden" name="id" value={rule.id} />
      <div>
        <p className="ds-title">{rule.label}</p>
        <p className="ds-subtitle">{sentence}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('af.f.points')}</span>
          <input name="points" type="number" min={0} max={100} step={1} defaultValue={rule.points} className={`${field} w-24`} />
        </label>
        {Object.entries(rule.params).map(([key, value]) => (
          <label key={key} className="grid gap-1 text-sm">
            <span className="text-ink-3">{PARAMS.has(key) ? t(`af.p.${key}` as 'af.p.seconds') : key}</span>
            <input name={`param_${key}`} type="number" min={1} step={1} defaultValue={value} className={`${field} w-28`} />
          </label>
        ))}
        <Button type="submit" variant="ghost" disabled={pending}>{t('af.f.save')}</Button>
        <Status state={state} />
      </div>
    </form>
  )
}

export function ThresholdsForm({ thresholds }: { thresholds: Thresholds }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(saveThresholdsAction, null)
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('af.f.t1')}</span>
        <input name="verificare" type="number" min={1} max={99} step={1} defaultValue={thresholds.verificare} className={`${field} w-28`} />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('af.f.t2')}</span>
        <input name="coada_lenta" type="number" min={2} max={100} step={1} defaultValue={thresholds.coada_lenta} className={`${field} w-28`} />
      </label>
      <Button type="submit" variant="ghost" disabled={pending}>{t('af.f.saveT')}</Button>
      <Status state={state} />
    </form>
  )
}

export function SimulateForm({ active }: { active: boolean }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(simulateAction, null)
  return (
    <form action={action} className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('af.f.humans')}</span>
          <input name="humans" type="number" min={0} max={2000} step={1} defaultValue={40} className={`${field} w-28`} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('af.f.bots')}</span>
          <input name="bots" type="number" min={0} max={2000} step={1} defaultValue={30} className={`${field} w-28`} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('af.f.seed')}</span>
          <input name="seed" type="number" step={1} defaultValue={1} className={`${field} w-28`} />
        </label>
        <Button type="submit" disabled={pending || !active}>{pending ? t('af.f.simulating') : t('af.f.simulate')}</Button>
      </div>
      {!active && <p className="text-sm text-ink-3">{t('af.f.startFirst')}</p>}
      <Status state={state} />
    </form>
  )
}
