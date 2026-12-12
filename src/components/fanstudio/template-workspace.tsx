'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { joinFromStudioAction, recordRenderAction } from '../../app/frontrow/studio/actions'
import type { StudioTemplate } from '../../domain/fanstudio/types'
import type { FanCampaign } from '../../domain/fanstudio/views'
import { useT } from '../../lib/i18n/client'
import { MontageEngine } from './engines/montage-engine'
import { ReframeEngine } from './engines/reframe-engine'
import type { RenderedFile } from './engines/types'

type Phase = 'idle' | 'join' | 'sending' | 'sent'

const newRequestId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/** One template opened: its fields and engine on the left, the example then the result on the right, and „Send to the campaign”. */
/** `mode: 'team'`: the organiser's team makes a clip for its own channels: no daily limit, no campaign, a download at the end. */
export function TemplateWorkspace({ template, campaigns, quotaLeft, demoSrc, mode = 'fan' }: { template: StudioTemplate; campaigns: FanCampaign[]; quotaLeft: number; demoSrc?: string; mode?: 'fan' | 'team' }) {
  const team = mode === 'team'
  const { t } = useT()
  const [left, setLeft] = useState(quotaLeft)
  const [file, setFile] = useState<RenderedFile | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [campaignId, setCampaignId] = useState(campaigns[0]?.id ?? '')
  const [joined, setJoined] = useState<Record<string, boolean>>(Object.fromEntries(campaigns.map((c) => [c.id, c.joined])))
  const [year, setYear] = useState('')
  const [rule, setRule] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const [busy, setBusy] = useState(false)
  const requestId = useRef(newRequestId())

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const onStart = async () => {
    setError(null)
    if (team) return true
    const r = await recordRenderAction(template.id)
    if (!r.ok) {
      setError(r.message)
      return false
    }
    setLeft(r.left ?? Math.max(0, left - 1))
    return true
  }

  const onRendered = (f: RenderedFile) => {
    setFile(f)
    setUrl(URL.createObjectURL(f.blob))
    setPhase('idle')
    requestId.current = newRequestId()
  }

  const send = async () => {
    if (!file || !campaignId) return
    if (!joined[campaignId]) {
      setPhase('join')
      return
    }
    setPhase('sending')
    setError(null)
    const body = { campaignId, templateId: template.id, bytes: file.blob.size, seconds: file.seconds, mime: file.mime, requestId: requestId.current }
    try {
      const ask = await fetch('/api/studio/upload', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const a = await ask.json()
      if (!ask.ok) {
        if (a.code === 'NOT_PARTICIPANT') {
          setJoined((j) => ({ ...j, [campaignId]: false }))
          setPhase('join')
          return
        }
        throw new Error(a.message ?? a.error)
      }
      if (a.upload) {
        const put = await fetch(a.upload.url, { method: 'PUT', headers: a.upload.headers, body: file.blob })
        if (!put.ok) throw new Error(t('fs.engine.failed'))
      }
      const done = await fetch('/api/studio/upload?done=1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const d = await done.json()
      if (!done.ok) throw new Error(d.message ?? d.error)
      setPhase('sent')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('fs.engine.failed'))
      setPhase('idle')
    }
  }

  const join = () =>
    start(async () => {
      const r = await joinFromStudioAction(campaignId, Number(year), rule)
      if (!r.ok) {
        setError(r.message)
        return
      }
      setJoined((j) => ({ ...j, [campaignId]: true }))
      setPhase('idle')
    })

  const engine =
    template.engine === 'reframe' ? (
      <ReframeEngine template={template} quotaLeft={team ? 1 : left} onStart={onStart} onRendered={onRendered} onBusy={setBusy} initialSrc={demoSrc} autoStart={team && !!demoSrc} />
    ) : (
      <MontageEngine template={template} quotaLeft={team ? 1 : left} onStart={onStart} onRendered={onRendered} onBusy={setBusy} materials={campaigns.find((c) => c.id === campaignId)?.materials ?? []} />
    )

  return (
    <div className="fs-split" data-testid="fs-workspace" data-template={template.id}>
      <div className="fs-panel">
        {!team && (
          <p className="ds-subtitle" data-testid="fs-left">
            {t('fs.left', { n: left })}
          </p>
        )}
        {engine}
      </div>
      <div className="fs-monitor" data-testid="fs-monitor">
        <span className="fs-monitor-label">{url ? t('fs.yours') : t('fs.example')}</span>
        {busy && <span className="fs-rec" data-testid="fs-rec">REC</span>}
        {url ? <video src={url} controls playsInline data-testid="fs-result" /> : template.example ? <video src={template.example} poster={template.poster} muted loop autoPlay playsInline aria-label={t('fs.example')} /> : null}
        {file && url && team && (
          <a className="ds-btn" data-variant="primary" data-size="lg" href={url} download={`${template.id}.${file.mime === 'video/webm' ? 'webm' : 'mp4'}`} data-testid="fs-team-download">
            {t('fs.download.team')}
          </a>
        )}
        {file && !team && phase !== 'sent' && (
          <div className="fs-fields" data-testid="fs-send-box">
            {campaigns.length === 0 ? (
              <p className="ds-subtitle">{t('fs.noCampaign')}</p>
            ) : (
              <>
                {campaigns.length > 1 && (
                  <label className="fs-fields">
                    <span className="ds-eyebrow">{t('fs.campaign')}</span>
                    <select className="ds-field" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {phase === 'join' ? (
                  <div className="fs-fields" data-testid="fs-join">
                    <p className="ds-title">{t('fs.join.title')}</p>
                    <input className="ds-field" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder={t('fs.join.year')} aria-label={t('fs.join.year')} data-testid="fs-join-year" />
                    <label className="ds-subtitle">
                      <input type="checkbox" checked={rule} onChange={(e) => setRule(e.target.checked)} data-testid="fs-join-rule" /> {t('fs.join.rule')}
                    </label>
                    <button type="button" className="ds-btn" data-variant="primary" data-size="md" onClick={join} disabled={pending} data-testid="fs-join-go">
                      {t('fs.join.go')}
                    </button>
                  </div>
                ) : (
                  <button type="button" className="ds-btn" data-variant="primary" data-size="lg" onClick={send} disabled={phase === 'sending'} data-testid="fs-send">
                    {phase === 'sending' ? t('fs.sending') : t('fs.send')}
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {phase === 'sent' && (
          <div className="fs-fields" data-testid="fs-sent" role="status">
            <p className="ds-title">{t('fs.sent')}</p>
            <Link className="ds-link" href="/frontrow/studio">
              {t('fs.back')}
            </Link>
          </div>
        )}
        {error && (
          <p className="ds-subtitle" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
