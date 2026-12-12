'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { mesajConsentAction, mesajSampleAction, mesajTextsAction, mesajWithdrawAction } from '../../app/artist/[act]/mesaj-actions'
import { cleanText, fillText, SAMPLE_NAME, TEXT_MAX } from '../../domain/mesaj-artist/template'
import type { MesajLang, ProfileState } from '../../domain/mesaj-artist/types'
import type { ArtistCardView } from '../../domain/mesaj-artist/views'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { formatDate, formatTime } from '../../lib/i18n/lang'
import type { Done } from '../../lib/mesaj-artist-server'
import { Badge, type BadgeTone } from '../ds/badge'
import { Button } from '../ds/button'
import { Card } from '../ds/card'
import { ConfirmDialog } from '../ds/confirm-dialog'
import { Field, Textarea } from '../ds/field'
import { FileButton } from '../ds/file-button'
import { Notice } from '../ds/page'
import { ClipPlayer } from './clip-player'
import { shrink, type Shrunk } from './portrait'
import { refusalText } from './errors'
import { VoiceRecorder } from './voice-recorder'

const TONE: Record<ProfileState, BadgeTone> = { no_consent: 'neutral', no_portrait: 'neutral', no_sample: 'neutral', sample_running: 'brand', sample_failed: 'scarlet', awaiting_approval: 'warn', approved: 'ok', rejected: 'scarlet' }

export interface ArtistCardSetup {
  /** The key and the voice are both set. */
  connected: boolean
  missing: string[]
  voice: boolean
  /** The key alone: what sending a portrait needs. */
  canUpload: boolean
}

/**
 * „Mesajul tău pentru fani”, on the artist's own page: the consent, the portrait, the text and the sample, in that order. Every status is the real
 * one: with no key the card says HeyGen is not connected and what is missing, and nothing pretends to work.
 */
export function ArtistMessageCard({ view, setup, consentText, consentVersion }: { view: ArtistCardView; setup: ArtistCardSetup; consentText: string; consentVersion: string }) {
  const { t, lang } = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [agree, setAgree] = useState(false)
  const [asking, setAsking] = useState(false)
  const [photo, setPhoto] = useState<Shrunk | null>(null)
  const [sending, setSending] = useState(false)
  const [texts, setTexts] = useState(view.texts)
  const photoUrl = useRef<string | null>(null)
  useEffect(() => () => void (photoUrl.current && URL.revokeObjectURL(photoUrl.current)), [])

  const dirty = cleanText(texts.ro) !== view.texts.ro || cleanText(texts.en) !== view.texts.en
  const stamp = (iso: string) => ({ date: formatDate(lang, iso), time: formatTime(lang, iso) })
  const run = (job: () => Promise<Done>, ok?: string): void => {
    setError(null)
    setNote(null)
    start(async () => {
      const r = await job()
      if (r.ok) setNote(ok ?? null)
      else setError(refusalText(t, r.code, r.detail))
      router.refresh()
    })
  }

  const choose = async (files: FileList | null): Promise<void> => {
    setError(null)
    const file = files?.[0]
    if (!file) return
    const next = await shrink(file)
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current)
    photoUrl.current = next?.url ?? null
    setPhoto(next)
    if (!next) setError(t('ma.portrait.bad'))
  }

  const send = async (): Promise<void> => {
    if (!photo) return
    setError(null)
    setNote(null)
    setSending(true)
    try {
      const res = await fetch(`/api/mesaj-artist/portret?act=${encodeURIComponent(view.slug)}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: photo.blob })
      const body = (await res.json()) as Done
      if (!body.ok) setError(refusalText(t, body.code, body.detail))
      else {
        if (photoUrl.current) URL.revokeObjectURL(photoUrl.current)
        photoUrl.current = null
        setPhoto(null)
      }
    } catch {
      setError(refusalText(t, 'HEYGEN_ERROR', 'network'))
    } finally {
      setSending(false)
      router.refresh()
    }
  }

  const running = view.state === 'sample_running'
  const capReached = view.usage.used >= view.usage.cap
  const canSample = !!view.consent && !!view.portrait && setup.connected && !dirty && !running && !capReached
  const textField = (l: MesajLang) => {
    const preview = view.preview ? fillText(texts[l], view.preview[l]) : null
    return (
      <div className="grid gap-1.5">
        <Field label={t(l === 'ro' ? 'ma.text.ro' : 'ma.text.en')}>
          <Textarea rows={3} maxLength={TEXT_MAX} value={texts[l]} lang={l} onChange={(e) => setTexts((s) => ({ ...s, [l]: e.target.value }))} data-testid={`mesaj-text-${l}`} />
        </Field>
        <p className="ds-body ds-num">{t('ma.text.count', { n: texts[l].length, max: TEXT_MAX })}</p>
        {preview !== null && (
          <div className="grid gap-1">
            <p className="ds-subtitle">{t('ma.text.preview', { name: SAMPLE_NAME })}</p>
            <p className="ds-mesaj-quote" lang={l} data-testid={`mesaj-preview-${l}`}>{preview}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <Card aria-labelledby="mesaj-artist" className="grid gap-4 p-5" data-testid="mesaj-card" data-state={view.state}>
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="mesaj-artist" className="ds-section-title">{t('ma.card.title')}</h2>
          <Badge tone={TONE[view.state]} data-testid="mesaj-state">{t(`ma.state.${view.state}` as Key)}</Badge>
        </div>
        <p className="ds-subtitle">{t('ma.card.sub')}</p>
      </div>

      {!setup.connected && (
        <Notice tone="warn" role="status" data-testid="mesaj-not-connected">
          <strong>{t('ma.notConnected')}</strong>
          <span>{t('ma.notConnected.missing', { missing: setup.missing.join(', ') })}</span>
        </Notice>
      )}

      <section className="ds-mesaj-step" aria-labelledby="mesaj-pas-acord">
        <h3 id="mesaj-pas-acord" className="ds-title">{t('ma.step.consent')}</h3>
        <p className="ds-mesaj-quote" data-testid="mesaj-consent-text">{consentText}</p>
        {view.consent ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="ds-subtitle" data-testid="mesaj-consent-given">{t('ma.consent.given', stamp(view.consent.at))}</p>
            <Button variant="quiet" disabled={pending} onClick={() => setAsking(true)} data-testid="mesaj-withdraw">{t('ma.consent.withdraw')}</Button>
          </div>
        ) : (
          <div className="grid gap-2">
            <label className="ds-check">
              <input type="checkbox" className="size-5 shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} data-testid="mesaj-consent-box" />
              <span>{t('ma.consent.check')}</span>
            </label>
            <div>
              <Button disabled={!agree || pending} onClick={() => run(() => mesajConsentAction(view.slug, consentVersion))} data-testid="mesaj-consent-give">{t('ma.consent.give')}</Button>
            </div>
          </div>
        )}
      </section>

      <section className="ds-mesaj-step" aria-labelledby="mesaj-pas-portret">
        <h3 id="mesaj-pas-portret" className="ds-title">{t('ma.step.portrait')}</h3>
        <p className="ds-subtitle">{t('ma.portrait.hint')}</p>
        <p className="ds-body" data-testid="mesaj-portrait-state">{view.portrait ? t('ma.portrait.sent', stamp(view.portrait.uploaded_at)) : t('ma.portrait.none')}</p>
        <FileButton label={t('ma.portrait.choose')} accept="image/*" onFiles={(f) => void choose(f)} data-testid="mesaj-portrait-file" />
        {photo && (
          <div className="grid gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture that exists only in this browser, shown from an object URL */}
            <img className="ds-mesaj-portrait" src={photo.url} alt={t('ma.portrait.preview')} width={photo.w} height={photo.h} />
            <p className="ds-body ds-num">{t('ma.portrait.ready', { w: photo.w, h: photo.h, kb: Math.max(1, Math.round(photo.blob.size / 1024)) })}</p>
            <div>
              <Button disabled={!view.consent || !setup.canUpload || sending} onClick={() => void send()} data-testid="mesaj-portrait-send">{sending ? t('ma.portrait.sending') : t('ma.portrait.send')}</Button>
            </div>
            {!view.consent && <p className="ds-body">{t('ma.portrait.needConsent')}</p>}
          </div>
        )}
        <p className="ds-body" data-testid="mesaj-voice">
          <span className="font-semibold text-ink">{t('ma.voice')}: </span>
          {t(setup.voice ? 'ma.voice.set' : 'ma.voice.unset')}
        </p>
        <VoiceRecorder slug={view.slug} consent={!!view.consent} voice={view.voice} />
      </section>

      <section className="ds-mesaj-step" aria-labelledby="mesaj-pas-text">
        <h3 id="mesaj-pas-text" className="ds-title">{t('ma.step.text')}</h3>
        <p className="ds-subtitle">{t('ma.text.hint')}</p>
        {textField('ro')}
        {textField('en')}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" disabled={!dirty || pending} onClick={() => run(() => mesajTextsAction(view.slug, texts.ro, texts.en), t('ma.text.saved'))} data-testid="mesaj-text-save">{t('ma.text.save')}</Button>
          <p className="ds-body">{dirty ? t('ma.text.dirty') : t('ma.text.change')}</p>
        </div>
      </section>

      <section className="ds-mesaj-step" aria-labelledby="mesaj-pas-proba">
        <h3 id="mesaj-pas-proba" className="ds-title">{t('ma.step.sample')}</h3>
        <p className="ds-subtitle">{t('ma.sample.hint')}</p>
        <p className="ds-body ds-num" data-testid="mesaj-usage">{t('ma.usage', { used: view.usage.used, cap: view.usage.cap })}</p>
        {capReached && <Notice tone="warn" role="status" data-testid="mesaj-cap">{t('ma.usage.reached', { cap: view.usage.cap })}</Notice>}
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!canSample || pending} onClick={() => run(() => mesajSampleAction(view.slug))} data-testid="mesaj-sample-start">{pending ? t('ma.sample.starting') : t(view.sample ? 'ma.sample.again' : 'ma.sample.start')}</Button>
          {(!view.consent || !view.portrait || dirty) && <p className="ds-body">{t('ma.sample.need')}</p>}
        </div>
        {view.sample && (
          <div className="grid gap-2">
            <p className="ds-subtitle">{t('ma.sample.script')}</p>
            <p className="ds-mesaj-quote" lang={view.sample.lang}>{view.sample.script}</p>
            <ClipPlayer key={view.sample.id} clipId={view.sample.id} initial={view.sample.status} audience="artist" name={view.name} />
          </div>
        )}
        {view.state === 'awaiting_approval' && <Notice tone="neutral">{t('ma.decision.pending')}</Notice>}
        {view.state === 'approved' && view.decision && <Notice tone="ok" data-testid="mesaj-approved">{t('ma.decision.approved', { date: formatDate(lang, view.decision.at) })}</Notice>}
        {view.state === 'rejected' && view.decision && <Notice tone="scarlet" data-testid="mesaj-rejected">{t('ma.decision.rejected', { reason: view.decision.reason ?? '' })}</Notice>}
      </section>

      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-error">{error}</p>}
      {note && <p role="status" className="ds-subtitle">{note}</p>}

      {asking && (
        <ConfirmDialog
          title={t('ma.consent.withdraw.title')}
          confirmLabel={t('ma.consent.withdraw.yes')}
          cancelLabel={t('ma.cancel')}
          busy={pending}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false)
            setAgree(false)
            run(() => mesajWithdrawAction(view.slug))
          }}
        >
          {t('ma.consent.withdraw.text')}
        </ConfirmDialog>
      )}
    </Card>
  )
}
