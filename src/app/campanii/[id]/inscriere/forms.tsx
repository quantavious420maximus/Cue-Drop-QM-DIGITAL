'use client'

import { useActionState } from 'react'
import { Button } from '../../../../components/ui/button'
import { field } from '../../../../components/ui/field'
import { useT } from '../../../../lib/i18n/client'
import { connectAction, joinAction, registerClipAction, type FormState } from './actions'

function Status({ state }: { state: FormState }) {
  if (!state) return null
  return (
    <p role="status" className={`ds-subtitle ${state.tone === 'ok' ? '!text-ok-ink' : '!text-scarlet-ink'}`}>
      {state.message}
    </p>
  )
}

export function JoinForm({ campaignId, minAge }: { campaignId: string; minAge: number }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(joinAction.bind(null, campaignId), null)
  return (
    <form action={action} className="grid gap-3">
      <label className="grid gap-1">
        <span className="ds-subtitle">{t('cp.f.name')}</span>
        <input name="display_name" required className={field} autoComplete="nickname" />
      </label>
      <label className="grid gap-1">
        <span className="ds-subtitle">{t('cp.f.email')}</span>
        <input name="email" type="email" required className={field} autoComplete="email" placeholder="nume@example.test" />
      </label>
      <label className="grid gap-1 sm:max-w-[14rem]">
        <span className="ds-subtitle">{t('cp.f.year', { n: minAge })}</span>
        <input name="birth_year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} required className={field} />
      </label>
      <label className="ds-check">
        <input name="accepts_label_rule" type="checkbox" />
        <span>{t('cp.f.label')}</span>
      </label>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">{pending ? t('cp.f.joining') : t('cp.f.join')}</Button>
      <Status state={state} />
    </form>
  )
}

export function ConnectForm({ campaignId, fanId, youtubeLive }: { campaignId: string; fanId: string; youtubeLive: boolean }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(connectAction.bind(null, campaignId, fanId), null)
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('cp.f.platform')}</span>
          <select name="platform" defaultValue="tiktok" className={field}>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
          </select>
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('cp.f.handle')}</span>
          <input name="handle" required className={field} placeholder={youtubeLive ? '@cont sau youtube.com/channel/UC…' : t('cp.f.handlePh')} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="ghost" disabled={pending}>{pending ? t('cp.f.connecting') : t('cp.f.connect')}</Button>
        <Status state={state} />
      </div>
    </form>
  )
}

export function ClipForm({ campaignId, accounts }: { campaignId: string; accounts: { id: string; label: string }[] }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(registerClipAction.bind(null, campaignId), null)
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('cp.f.account')}</span>
          <select name="account_id" required className={field}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('cp.f.clipUrl')}</span>
          <input name="url" type="url" required className={field} placeholder="https://www.tiktok.com/@contul.meu/video/…" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="ghost" disabled={pending || accounts.length === 0}>{pending ? t('cp.f.registering') : t('cp.f.register')}</Button>
        <Status state={state} />
      </div>
    </form>
  )
}
