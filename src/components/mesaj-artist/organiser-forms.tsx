'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { mesajApproveAction, mesajDestinationsAction, mesajPrepareAction, mesajRejectAction, mesajScriptSourceAction } from '../../app/consola/mesaj-artist/actions'
import { DESTINATIONS, type Destination, type JobStatus, type ScriptSource } from '../../domain/mesaj-artist/types'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import type { Done } from '../../lib/mesaj-artist-server'
import { Button } from '../ds/button'
import { Field, Textarea } from '../ds/field'
import { Segmented } from '../ds/segmented'
import { ClipPlayer } from './clip-player'
import { refusalText } from './errors'

function useRun(): { pending: boolean; error: string | null; run(job: () => Promise<Done>, after?: () => void): void } {
  const { t } = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return {
    pending,
    error,
    run: (job, after) => {
      setError(null)
      start(async () => {
        const r = await job()
        if (!r.ok) setError(refusalText(t, r.code, r.detail))
        else after?.()
        router.refresh()
      })
    },
  }
}

/**
 * „Aprobă” and „Respinge”. Neither is final (a decision can be taken again), so neither asks for a confirmation; a rejection opens the field for
 * its reason and is sent only with one.
 */
export function DecisionButtons({ slug, decided }: { slug: string; decided: 'approved' | 'rejected' | null }) {
  const { t } = useT()
  const { pending, error, run } = useRun()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {decided !== 'approved' && <Button disabled={pending} onClick={() => run(() => mesajApproveAction(slug))} data-testid="mesaj-approve">{t('ma.org.approve')}</Button>}
        {decided !== 'rejected' && !rejecting && <Button variant="secondary" disabled={pending} onClick={() => setRejecting(true)} data-testid="mesaj-reject">{t('ma.org.reject')}</Button>}
      </div>
      {rejecting && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => mesajRejectAction(slug, reason), () => setRejecting(false))
          }}
        >
          <Field label={t('ma.org.reject.reason')}>
            <Textarea rows={2} maxLength={300} required value={reason} onChange={(e) => setReason(e.target.value)} data-testid="mesaj-reject-reason" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" disabled={pending || reason.trim() === ''} data-testid="mesaj-reject-send">{t('ma.org.reject.send')}</Button>
            <Button variant="quiet" disabled={pending} onClick={() => setRejecting(false)}>{t('ma.cancel')}</Button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-org-error">{error}</p>}
    </div>
  )
}

/** „Pregătește mesajul pentru clientul demo”: starts the real generation of the next demo buyer's clip. */
export function PrepareButton({ slug, disabled }: { slug: string; disabled: boolean }) {
  const { t } = useT()
  const { pending, error, run } = useRun()
  return (
    <div className="grid gap-2">
      <div>
        <Button variant="secondary" disabled={disabled || pending} onClick={() => run(() => mesajPrepareAction(slug))} data-testid="mesaj-prepare">{pending ? t('ma.org.prepare.busy') : t('ma.org.prepare.btn')}</Button>
      </div>
      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-prepare-error">{error}</p>}
    </div>
  )
}

/**
 * Who writes the words of the buyers' clips: the approved text, or the assistant in the owner's work session. The choice is saved at once (it can be
 * taken back the same way) and holds for the clips asked from then on; a clip already asked keeps the road it started on.
 */
export function ScriptSourceSwitch({ value }: { value: ScriptSource }) {
  const { t } = useT()
  const { pending, error, run } = useRun()
  return (
    <div className="grid gap-2" data-testid="mesaj-source" data-value={value}>
      <Segmented<ScriptSource>
        className="justify-self-start"
        label={t('ma.org.source.label')}
        value={value}
        disabled={pending}
        onChange={(next) => {
          if (next !== value) run(() => mesajScriptSourceAction(next))
        }}
        options={[
          { id: 'template', label: t('ma.org.source.template'), props: { 'data-testid': 'mesaj-source-template' } },
          { id: 'session', label: t('ma.org.source.session'), props: { 'data-testid': 'mesaj-source-session' } },
        ]}
      />
      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-source-error">{error}</p>}
    </div>
  )
}

/** A buyer's clip in the list: a job in work or a failed one shows its status at once; a ready one asks the video service for an address only when the organiser wants to see it. */
export function ClipRow({ clipId, status, scriptBy, name, showLabel }: { clipId: string; status: JobStatus; scriptBy: ScriptSource | null; name: string; showLabel: string }) {
  const [open, setOpen] = useState(status !== 'ready')
  if (open) return <ClipPlayer clipId={clipId} initial={status} scriptBy={scriptBy} audience="organiser" name={name} />
  return (
    <div>
      <Button variant="quiet" size="sm" onClick={() => setOpen(true)}>{showLabel}</Button>
    </div>
  )
}

/**
 * „Unde merge proba aprobată”: three boxes, any of them. Each change is saved at once and can be taken back the same way. The first is what makes the
 * buyers' clips be generated; the other two only list the approved sample for those teams. Nothing is published anywhere.
 */
export function DestinationChoice({ slug, value }: { slug: string; value: Destination[] }) {
  const { t } = useT()
  const { pending, error, run } = useRun()
  const toggle = (d: Destination, on: boolean): void => run(() => mesajDestinationsAction(slug, on ? [...value, d] : value.filter((x) => x !== d)))
  return (
    <fieldset className="grid gap-1" data-testid="mesaj-destinations" data-value={value.join(',')}>
      <legend className="ds-subtitle font-semibold">{t('ma.org.dest.title')}</legend>
      <p className="ds-body">{t('ma.org.dest.text')}</p>
      {DESTINATIONS.map((d) => {
        const on = value.includes(d)
        return (
          <label key={d} className="ds-check">
            <input type="checkbox" className="size-5 shrink-0" checked={on} disabled={pending} onChange={(e) => toggle(d, e.target.checked)} data-testid={`mesaj-dest-${d}`} />
            <span>
              <span className="font-semibold">{t(`ma.dest.${d}` as Key)}</span>
              <span className="block text-ink-3">{t(d === 'thanks' && !on ? 'ma.org.dest.thanks.off' : (`ma.org.dest.${d}.note` as Key))}</span>
            </span>
          </label>
        )
      })}
      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-dest-error">{error}</p>}
    </fieldset>
  )
}
