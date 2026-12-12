'use client'

import { useActionState } from 'react'
import { Button } from '../../../components/ui/button'
import { field } from '../../../components/ui/field'
import { PLATFORM_LABEL, PLATFORMS, type Campaign } from '../../../domain/clipuri/types'
import { useT } from '../../../lib/i18n/client'
import { createCampaignAction, syncNowAction, updateRulesAction, type FormState } from './actions'

function Status({ state }: { state: FormState }) {
  if (!state) return null
  return (
    <p role="status" className={`text-sm ${state.tone === 'ok' ? 'text-ok-ink' : 'text-scarlet-ink'}`}>
      {state.message}
    </p>
  )
}

export function SyncButton({ campaignId }: { campaignId: string }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(syncNowAction.bind(null, campaignId), null)
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="ghost" disabled={pending}>{pending ? t('cl.sync.busy') : t('cl.sync')}</Button>
      <Status state={state} />
    </form>
  )
}

export function NewCampaignForm() {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(createCampaignAction, null)
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.title')}</span>
          <input name="title" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.event')}</span>
          <input name="event_name" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.organizer')}</span>
          <input name="organizer" required className={field} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.hashtags')}</span>
          <input name="hashtags" required className={field} placeholder="Eveniment2027 OrbitNibiru" />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.from')}</span>
          <input name="starts_at" type="date" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.to')}</span>
          <input name="ends_at" type="date" required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.minViews')}</span>
          <input name="min_views_per_clip" type="number" min={0} defaultValue={5000} required className={field} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? t('cl.new.busy') : t('cl.new.open')}</Button>
        <Status state={state} />
      </div>
      <p className="text-xs text-ink-3">{t('cl.new.note')}</p>
    </form>
  )
}

export function RulesForm({ campaign, benefits }: { campaign: Campaign; benefits: { id: string; name: string }[] }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<FormState, FormData>(updateRulesAction.bind(null, campaign.id), null)
  const prizeRows = [...campaign.prizes, { place_from: Math.max(0, ...campaign.prizes.map((p) => p.place_to)) + 1, place_to: Math.max(0, ...campaign.prizes.map((p) => p.place_to)) + 1, benefit_id: '', label: '' }]
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.r.status')}</span>
          <select name="status" defaultValue={campaign.status} className={field}>
            <option value="draft">{t('clip.status.draft')}</option>
            <option value="live">{t('clip.status.live')}</option>
            <option value="ended">{t('clip.status.ended')}</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.from')}</span>
          <input name="starts_at" type="date" defaultValue={campaign.rules.starts_at.slice(0, 10)} required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.to')}</span>
          <input name="ends_at" type="date" defaultValue={campaign.rules.ends_at.slice(0, 10)} required className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.new.minViews')}</span>
          <input name="min_views_per_clip" type="number" min={0} defaultValue={campaign.rules.min_views_per_clip} required className={field} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('cl.r.hashtags')}</span>
          <input name="hashtags" defaultValue={campaign.rules.hashtags.join(' ')} required className={field} />
        </label>
        <fieldset className="grid gap-1 text-sm">
          <legend className="mb-1 text-ink-3">{t('cl.r.platforms')}</legend>
          <div className="flex flex-wrap gap-4">
            {PLATFORMS.map((p) => (
              <label key={p} className="flex items-center gap-2">
                <input type="checkbox" name="platform" value={p} defaultChecked={campaign.rules.platforms.includes(p)} />
                {PLATFORM_LABEL[p]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allow_fan_footage" defaultChecked={campaign.allow_fan_footage} />
        {t('cl.r.footage')}
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('cl.r.materials')}</span>
        <textarea name="materials" rows={4} defaultValue={campaign.materials.map((m) => `${m.title} | ${m.url} | ${m.kind}`).join('\n')} className={field} />
      </label>
      <fieldset className="grid gap-2 text-sm">
        <legend className="mb-1 text-ink-3">{t('cl.r.prizes')}</legend>
        {prizeRows.map((p, i) => (
          <div key={i} className="grid grid-cols-[4rem_4rem_1fr] items-center gap-2">
            <input aria-label={t('cl.r.prizeFrom')} name="prize_from" type="number" min={1} defaultValue={p.place_from} className={field} />
            <input aria-label={t('cl.r.prizeTo')} name="prize_to" type="number" min={1} defaultValue={p.place_to} className={field} />
            <select aria-label={t('cl.r.prizeBenefit')} name="prize_benefit" defaultValue={p.benefit_id} className={field}>
              <option value="">{t('cl.r.prizeNone')}</option>
              {benefits.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? t('cl.r.busy') : t('cl.r.save')}</Button>
        <Status state={state} />
      </div>
    </form>
  )
}
