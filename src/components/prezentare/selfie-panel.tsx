'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { mesajConsentAction } from '../../app/artist/[act]/mesaj-actions'
import { pitchGenerateAction } from '../../app/telecomanda/actions'
import { CONSENT_TEXT, CONSENT_VERSION } from '../../domain/mesaj-artist/consent'
import type { PitchMessageFacts } from '../../domain/mesaj-artist/views'
import { useT } from '../../lib/i18n/client'
import type { Done } from '../../lib/mesaj-artist-server'
import { Button } from '../ds/button'
import { FileButton } from '../ds/file-button'
import { refusalText } from '../mesaj-artist/errors'
import { shrink, type Shrunk } from '../mesaj-artist/portrait'

type Line = { tone: 'ok' | 'error'; text: string } | null

/**
 * The selfie at the artist step, on the presenter's phone. The consent first, pressed by the presenter himself (he is the artist; the app never presses it),
 * with the artist page's own text and door. Then „Fă un selfie” opens the phone's front camera (on a laptop, a file picker), the picture is shown, and
 * „Trimite ca portret” sends it through the same route the artist's page uses (the same limits, the same consent rule). Right after, the sample for the
 * organiser and the clip for the demo client are asked for; their real status is in the facts under the step.
 */
export function SelfiePanel({ artist, facts, demoName, onChanged }: { artist: string; facts: PitchMessageFacts | null; demoName: string; onChanged(): void }) {
  const { t, lang } = useT()
  const [agree, setAgree] = useState(false)
  const [photo, setPhoto] = useState<Shrunk | null>(null)
  const [sending, setSending] = useState(false)
  const [line, setLine] = useState<Line>(null)
  const [pending, start] = useTransition()
  const url = useRef<string | null>(null)
  useEffect(() => () => void (url.current && URL.revokeObjectURL(url.current)), [])

  const consent = facts ? facts.artist.state !== 'no_consent' : false
  const portrait = facts?.artist.portrait ?? false
  const clip = facts?.demo.clip ?? null
  // a clip for this name that waits or is in work needs nothing; none, a failed one or one already on a ticket can be asked for again
  const canGenerate = consent && portrait && (clip === null || clip.status === 'failed' || clip.attached)

  const generate = async (): Promise<void> => {
    const r = await pitchGenerateAction()
    setLine(r.ok ? { tone: 'ok', text: r.done } : { tone: 'error', text: r.error })
    onChanged()
  }

  const give = (): void => {
    setLine(null)
    start(async () => {
      const r: Done = await mesajConsentAction(artist, CONSENT_VERSION)
      if (!r.ok) {
        setLine({ tone: 'error', text: refusalText(t, r.code, r.detail) })
        onChanged()
        return
      }
      // a portrait that is already there: the generation starts now that the consent is given
      if (portrait) await generate()
      else onChanged()
    })
  }

  const choose = async (files: FileList | null): Promise<void> => {
    setLine(null)
    const file = files?.[0]
    if (!file) return
    const next = await shrink(file)
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = next?.url ?? null
    setPhoto(next)
    if (!next) setLine({ tone: 'error', text: t('ma.portrait.bad') })
  }

  const send = (): void => {
    if (!photo) return
    setLine(null)
    setSending(true)
    start(async () => {
      try {
        const res = await fetch(`/api/mesaj-artist/portret?act=${encodeURIComponent(artist)}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: photo.blob })
        const body = (await res.json()) as Done
        if (!body.ok) {
          setLine({ tone: 'error', text: refusalText(t, body.code, body.detail) })
          onChanged()
          return
        }
        if (url.current) URL.revokeObjectURL(url.current)
        url.current = null
        setPhoto(null)
        await generate()
      } catch {
        setLine({ tone: 'error', text: refusalText(t, 'HEYGEN_ERROR', 'network') })
      } finally {
        setSending(false)
      }
    })
  }

  return (
    <div className="pz-selfie" data-testid="selfie-panel" data-consent={consent ? 'yes' : 'no'}>
      <h3 className="pz-eyebrow">{t('pz.selfie.title')}</h3>
      {facts && !consent && (
        <div className="grid gap-2" data-testid="selfie-consent">
          <p className="ds-subtitle">{t('pz.selfie.consent')}</p>
          <details className="ds-how">
            <summary>{t('pz.selfie.consentText')}</summary>
            <p className="ds-how-body" data-testid="selfie-consent-text">{CONSENT_TEXT[lang]}</p>
          </details>
          <label className="ds-check">
            <input type="checkbox" className="size-5 shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} data-testid="selfie-consent-box" />
            <span>{t('ma.consent.check')}</span>
          </label>
          <div>
            <Button size="lg" disabled={!agree || pending} onClick={give} data-testid="selfie-consent-give">{t('ma.consent.give')}</Button>
          </div>
        </div>
      )}
      <FileButton label={photo ? t('pz.selfie.again') : t('pz.selfie.take')} accept="image/*" capture="user" onFiles={(f) => void choose(f)} data-testid="selfie-file" />
      {photo && (
        <div className="grid gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- a picture that exists only in this browser, shown from an object URL */}
          <img className="pz-selfie-img" src={photo.url} alt={t('pz.selfie.preview')} width={photo.w} height={photo.h} data-testid="selfie-preview" />
          <Button size="lg" disabled={!consent || sending || pending} onClick={send} data-testid="selfie-send">{sending ? t('pz.selfie.sending') : t('pz.selfie.send')}</Button>
          {!consent && <p className="ds-body">{t('pz.selfie.needConsent')}</p>}
        </div>
      )}
      {canGenerate && !photo && (
        <div>
          <Button variant="secondary" size="lg" disabled={pending} onClick={() => start(generate)} data-testid="selfie-generate">{t('pz.selfie.generate', { name: demoName })}</Button>
        </div>
      )}
      {line && <p className="pz-selfie-line" role={line.tone === 'error' ? 'alert' : 'status'} data-tone={line.tone} data-testid="selfie-note">{line.text}</p>}
    </div>
  )
}
