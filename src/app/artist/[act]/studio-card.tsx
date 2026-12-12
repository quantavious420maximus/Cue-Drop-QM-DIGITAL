'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { JackpotPhone } from '../../../components/jackpot/phone'
import { ArtistMontages } from '../../../components/jackpot/montage/montage-clip'
import { ClipPreview } from '../../../components/studio/clip-preview'
import { Badge } from '../../../components/ui/badge'
import { ConfirmDialog } from '../../../components/ds/confirm-dialog'
import { Button } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
import type { ArtistStudio } from '../../../domain/studio/views'
import { useT } from '../../../lib/i18n/client'
import { consentAction, scanDemoAction, scanFilesAction, type StudioState, withdrawAction } from './studio-actions'

const DEMO_IMAGES = ['scan-demo-1.svg', 'scan-demo-2.svg', 'scan-demo-3.svg']
const toHex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

interface Frame {
  url: string
  blob: Blob
}

/**
 * The camera option. The frames are taken in the browser and shown from object URLs; what goes to the server is only each frame's name, size and
 * SHA-256 hash. The images themselves are never sent, and the object URLs are released when the frames are sent or thrown away.
 */
function CameraScan({ act, onState }: { act: string; onState: (s: StudioState) => void }) {
  const { t } = useT()
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [frames, setFrames] = useState<Frame[]>([])
  const [on, setOn] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setOn(false)
  }
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), [])
  const release = (list: Frame[]) => list.forEach((f) => URL.revokeObjectURL(f.url))

  const open = async () => {
    setNote(null)
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      setOn(true)
      requestAnimationFrame(() => {
        if (video.current && stream.current) {
          video.current.srcObject = stream.current
          void video.current.play()
        }
      })
    } catch {
      setNote(t('st.cam.failed'))
    }
  }

  const snap = () => {
    const v = video.current
    if (!v || v.videoWidth === 0) return
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(v.videoWidth, 640)
    canvas.height = Math.round((canvas.width / v.videoWidth) * v.videoHeight)
    canvas.getContext('2d')?.drawImage(v, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) setFrames((f) => (f.length >= 3 ? f : [...f, { url: URL.createObjectURL(blob), blob }]))
    }, 'image/jpeg', 0.8)
  }

  const send = () =>
    start(async () => {
      const metas = await Promise.all(frames.map(async (f, i) => ({ name: `camera-${i + 1}.jpg`, size: f.blob.size, hash: toHex(await crypto.subtle.digest('SHA-256', await f.blob.arrayBuffer())) })))
      const state = await scanFilesAction(act, metas)
      onState(state)
      if ('done' in state) {
        release(frames)
        setFrames([])
        stop()
      }
    })

  return (
    <div className="grid gap-2 rounded-ctl border border-edge p-3" data-testid="camera-scan">
      <p className="text-sm font-semibold">{t('st.cam.title')}</p>
      <p className="text-xs text-ink-3">{t('st.cam.note')}</p>
      {!on ? (
        <div><Button type="button" variant="ghost" onClick={open}>{t('st.cam.open')}</Button></div>
      ) : (
        <div className="grid gap-2">
          <video ref={video} muted playsInline className="max-h-56 rounded-ctl bg-screen" aria-label={t('st.cam.video')} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={frames.length >= 3} onClick={snap}>{t('st.cam.snap', { n: frames.length + 1 })}</Button>
            <Button type="button" variant="ghost" onClick={() => { release(frames); setFrames([]); stop() }}>{t('st.cam.stop')}</Button>
          </div>
        </div>
      )}
      {frames.length > 0 && (
        <ul className="flex gap-2" aria-label={t('st.cam.taken')}>
          {frames.map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <li key={f.url}><img src={f.url} alt={t('st.cam.alt')} className="h-16 w-16 rounded object-cover" /></li>
          ))}
        </ul>
      )}
      {frames.length === 3 && <div><Button type="button" disabled={pending} onClick={send}>{t('st.cam.send')}</Button></div>}
      {note && <p role="status" className="text-sm text-ink-3">{note}</p>}
    </div>
  )
}

/** The artist's Studio: the consent as a step of its own, the scan, where it stands, and the withdrawal. */
export function StudioCard({ view }: { view: ArtistStudio }) {
  const { t } = useT()
  const mark = t('st.mark')
  const [agreed, setAgreed] = useState(false)
  const [confirmingWithdraw, setConfirmingWithdraw] = useState(false)
  const [state, setState] = useState<StudioState | null>(null)
  const [pending, start] = useTransition()
  const run = (job: () => Promise<StudioState>) => start(async () => setState(await job()))
  const consent = view.consent
  const liveScan = view.scan && !['respinsa', 'retrasa'].includes(view.scan.status) ? view.scan : null
  const needsConsent = consent.state !== 'dat'
  const needsFiles = consent.state === 'dat' && !liveScan

  return (
    <Card aria-labelledby="studio" data-testid="studio-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="studio" className="ds-section-title">{t('st.card.title')}</h2>
        <Badge tone="warn">{mark}</Badge>
      </div>
      <p className="mt-2 text-sm text-ink-3">{t('st.card.demo')}</p>

      {needsConsent && (
        <section aria-labelledby="acord" className="mt-4 grid gap-3" data-testid="consent-step">
          <h3 id="acord" className="font-semibold">{t('st.card.step1')}</h3>
          {consent.state === 'retras' && <p className="text-sm text-warn-ink">{t('st.card.withdrawnAt', { at: consent.withdrawn_at?.slice(0, 16).replace('T', ' ') ?? '' })}</p>}
          <p className="text-sm"><span className="font-semibold">{t('st.card.purpose')}</span> {consent.purpose}</p>
          <blockquote tabIndex={0} className="ds-subtitle max-h-56 overflow-y-auto whitespace-pre-line rounded-ctl border border-edge bg-sunken p-3" data-testid="consent-text">{consent.text}</blockquote>
          <p className="text-xs text-ink-3">{t('st.card.version', { version: consent.version, note: consent.note })}</p>
          <label className="ds-check">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{t('st.card.agree')}</span>
          </label>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Button type="button" disabled={!agreed || pending} aria-describedby={agreed ? undefined : 'acord-de-ce'} onClick={() => run(() => consentAction(view.act, consent.version))}>{t('st.card.give')}</Button>
            {!agreed && <p id="acord-de-ce" className="ds-body">{t('st.card.tick')}</p>}
          </div>
        </section>
      )}

      {consent.state === 'dat' && (
        <p className="mt-3 text-sm" data-testid="consent-given">{t('st.card.given', { at: consent.given_at?.slice(0, 16).replace('T', ' ') ?? '', version: consent.version })}</p>
      )}

      {needsFiles && (
        <section aria-labelledby="scan" className="mt-4 grid gap-3" data-testid="scan-step">
          <h3 id="scan" className="font-semibold">{t('st.card.step2')}</h3>
          {view.scan?.status === 'respinsa' && <p role="alert" className="text-sm text-scarlet-ink">{t('st.card.rejectedBefore', { why: view.scan.reject_reason ?? '' })}</p>}
          <div className="flex flex-wrap gap-3">
            {DEMO_IMAGES.map((n, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={`/studio/${n}`} alt={t('st.card.imgAlt', { n: i + 1 })} className="h-24 w-24 rounded" />
            ))}
          </div>
          <div><Button type="button" disabled={pending} onClick={() => run(() => scanDemoAction(view.act))}>{t('st.card.useDemo')}</Button></div>
          <CameraScan act={view.act} onState={setState} />
        </section>
      )}

      {liveScan && (
        <section aria-labelledby="stare" className="mt-4 grid gap-2" data-testid="scan-status">
          <h3 id="stare" className="font-semibold">{t('st.card.where')}</h3>
          <p><Badge tone={liveScan.status === 'gata' ? 'success' : 'accent'}>{t(`st.scanstatus.${liveScan.status}`)}</Badge></p>
          <p className="text-sm text-ink-3">{t('st.card.files', { files: liveScan.files.map((f) => t('st.card.file', { name: f.name, size: f.size })).join(', ') })}</p>
          {view.model && <p className="text-sm">{t('st.card.model', { state: t(view.model.status === 'gata' ? 'st.card.model.gata' : view.model.status === 'antrenare' ? 'st.card.model.antrenare' : 'st.card.model.retras') })}</p>}
        </section>
      )}
      {view.scan?.status === 'retrasa' && !needsFiles && <p className="mt-3 text-sm text-warn-ink">{t('st.card.scanWithdrawn')}</p>}

      {view.clips.some((c) => !c.jackpot && !c.montage) && (
        <section aria-labelledby="clipuri" className="mt-4 grid gap-2">
          <h3 id="clipuri" className="font-semibold">{t('st.card.approved')}</h3>
          <ul className="flex flex-wrap gap-3">
            {view.clips.filter((c) => !c.jackpot && !c.montage).map((c) => (
              <li key={c.id} className="w-32">
                <ClipPreview spec={c.spec} mark={mark} label={t('st.clipAria', { name: c.spec.headline, track: c.spec.track, mark })} />
                <p className="mt-1 text-xs text-ink-3">{c.track}: {t(`st.status.${c.status}`)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.clips.some((c) => c.jackpot) && (
        <section aria-labelledby="jackpot" className="mt-4 grid gap-2" data-testid="artist-jackpot">
          <h3 id="jackpot" className="font-semibold">{t('st.card.jackpot')}</h3>
          <p className="text-sm text-ink-3">{t('st.card.jackpotNote')}</p>
          <ul className="flex flex-wrap gap-3">
            {view.clips.filter((c) => c.jackpot).map((c) => (
              <li key={c.id} className="w-32" data-status={c.status}>
                <JackpotPhone id={`artist-${c.id}`} concept={c.jackpot!.concept} style={c.jackpot!.style_id} meta={{ artist: c.artist_name, song: c.track }} />
                <p className="mt-1 text-xs text-ink-3">{c.track}: <strong>{t(`st.status.${c.status}`)}</strong></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ArtistMontages clips={view.clips.filter((c) => c.montage)} />

      {consent.state === 'dat' && (
        <div className="mt-4 border-t border-edge pt-3">
          <Button type="button" variant="ghost" onClick={() => setConfirmingWithdraw(true)}>{t('st.card.withdraw')}</Button>
          {confirmingWithdraw && (
            <ConfirmDialog title={t('st.card.withdrawTitle')} confirmLabel={t('st.card.withdrawYes')} busy={pending} onCancel={() => setConfirmingWithdraw(false)} onConfirm={() => run(async () => { const r = await withdrawAction(view.act); setConfirmingWithdraw(false); return r })}>
              <p>{t('st.card.withdrawBody')}</p>
            </ConfirmDialog>
          )}
        </div>
      )}
      {state && 'error' in state && <p role="alert" className="mt-3 text-sm text-scarlet-ink">{state.error}</p>}
      {state && 'done' in state && <p role="status" className="mt-3 text-sm text-ok-ink">{state.done}</p>}
    </Card>
  )
}
