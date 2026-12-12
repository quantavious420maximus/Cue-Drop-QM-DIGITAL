'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { analyse, toMono, type Analysis } from '../../../domain/jackpot/audio'
import { LINE_MAX } from '../../../domain/jackpot/captions'
import { planVariants } from '../../../domain/jackpot/montage-plan'
import { DURATIONS, engineState } from '../../../domain/fanstudio/engine-state'
import { translate } from '../../../lib/i18n'
import { useT } from '../../../lib/i18n/client'
import { FileButton } from '../../ds/file-button'
import { Segmented } from '../../ds/segmented'
import { readPalette } from '../../jackpot/render'
import { decodeFile, demoTrack, type Track } from '../../jackpot/montage/decode'
import { detectEncoder, renderClip, type Capabilities } from '../../jackpot/montage/encode'
import { assetFromFile, demoImages, type Asset } from '../../jackpot/montage/sources'
import { EngineNotice } from './engine-notice'
import type { EngineProps } from './types'

export interface Material {
  id: string
  title: string
  url: string
}

/**
 * „Montaj pe ritm” and „Clip pentru campanie”: the Jackpot montage engine, in the browser, without an artist model. The beat edit takes
 * the demo sound or the fan's own track (with the rights box); the campaign clip starts from the campaign's official material.
 */
export function MontageEngine({ template, materials, quotaLeft, onStart, onRendered, onBusy }: EngineProps & { materials: Material[] }) {
  const { t, lang } = useT()
  const campaign = template.id === 'clip-campanie'
  const [caps, setCaps] = useState<Capabilities | null>(null)
  const [trackMode, setTrackMode] = useState<'demo' | 'upload'>('demo')
  const [rights, setRights] = useState(false)
  const [track, setTrack] = useState<Track | null>(null)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [assets, setAssets] = useState<Asset[]>([])
  const [own, setOwn] = useState(false)
  const [line, setLine] = useState('')
  const [seconds, setSeconds] = useState<(typeof DURATIONS)[number]>(22)
  const [share, setShare] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const busy = share !== null
  useEffect(() => onBusy?.(busy), [busy, onBusy])

  useEffect(() => {
    let live = true
    void detectEncoder().then((c) => live && setCaps(c))
    return () => {
      live = false
    }
  }, [])

  const takeTrack = useCallback((tr: Track) => {
    setTrack(tr)
    setAnalysis(null)
    setTimeout(() => setAnalysis(analyse(toMono(tr.channels), tr.sampleRate)), 30)
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      if (trackMode === 'demo') takeTrack(demoTrack(translate(lang, 'mt.track.demoName')))
    }, 0)
    return () => clearTimeout(id)
  }, [trackMode, lang, takeTrack])

  // official material for a campaign clip, the demo pictures otherwise, until the fan adds their own
  useEffect(() => {
    if (own) return
    const id = setTimeout(() => setAssets(demoImages(campaign && materials[0] ? materials[0].title : translate(lang, 'mt.demoMark'))), 0)
    return () => clearTimeout(id)
  }, [own, campaign, materials, lang])

  const state = engineState(caps, quotaLeft)
  const trackReady = trackMode === 'demo' || rights
  const canRender = state === 'ready' && !!analysis && !!track && assets.length > 0 && trackReady && share === null
  const mark = translate(lang, own || trackMode === 'upload' ? 'mt.mark' : 'mt.markDemo')
  const labels = useMemo(() => ({ before: translate(lang, 'mt.before'), after: translate(lang, 'mt.after') }), [lang])

  const onAudio = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    setError(null)
    try {
      takeTrack(await decodeFile(f))
    } catch {
      setError(t('fs.engine.trackError'))
    }
  }

  const onPictures = async (files: FileList | null) => {
    if (!files?.length) return
    const made: Asset[] = []
    for (const [i, f] of [...files].entries()) {
      try {
        made.push(await assetFromFile(f, i))
      } catch {
        setError(t('fs.engine.fileError', { name: f.name }))
      }
    }
    if (made.length > 0) {
      setOwn(true)
      setAssets(made.slice(0, 24))
    }
  }

  const render = async () => {
    if (!canRender || !analysis || !track || !caps) return
    setError(null)
    const plan = planVariants(
      { analysis: { duration: analysis.duration, bpm: analysis.bpm, beats: analysis.beats, energy: analysis.energy, frameRate: analysis.frameRate }, assets: assets.map((a) => a.ref), lines: line.trim() ? [line.trim()] : [], labels, ...(campaign ? { targetSeconds: seconds } : {}) },
      Date.now() % 2_147_483_647,
      1,
    )
    if (!plan.ok) {
      setError(plan.errors[0].message)
      return
    }
    if (!(await onStart())) return
    setShare(0)
    try {
      const res = await renderClip({ plan: plan.value[0], assets, track, palette: readPalette(), overlay: { artist: '', song: track.name, mark } }, caps, setShare)
      onRendered({ blob: res.blob, seconds: res.seconds, mime: res.container === 'mp4' ? 'video/mp4' : 'video/webm' })
    } catch (e) {
      setError(e instanceof Error ? e.message : t('fs.engine.failed'))
    } finally {
      setShare(null)
    }
  }

  return (
    <div className="fs-fields" data-testid="fs-engine" data-engine="montage">
      {campaign && materials.length > 0 && (
        <div className="ds-subtitle" data-testid="fs-materials">
          {t('fs.engine.materials')}: {materials.map((m) => m.title).join(' · ')}
        </div>
      )}
      <FileButton label={t('fs.engine.addPictures')} accept="image/*,video/*" multiple onFiles={onPictures} />
      {template.id === 'montaj-ritm' && (
        <>
          <Segmented label={t('fs.engine.track')} value={trackMode} onChange={(v) => setTrackMode(v === 'upload' ? 'upload' : 'demo')} options={[{ id: 'demo', label: t('fs.engine.track.demo') }, { id: 'upload', label: t('fs.engine.track.own') }]} />
          {trackMode === 'upload' && (
            <>
              <FileButton label={t('fs.engine.addTrack')} accept="audio/*" onFiles={onAudio} />
              <label className="ds-subtitle">
                <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> {t('fs.engine.rights')}
              </label>
            </>
          )}
        </>
      )}
      {campaign && (
        <Segmented label={t('fs.engine.length')} value={String(seconds)} onChange={(v) => setSeconds(Number(v) as (typeof DURATIONS)[number])} options={DURATIONS.map((d) => ({ id: String(d), label: `${d} s` }))} />
      )}
      <label className="fs-fields">
        <span className="ds-eyebrow">{t('fs.engine.text')}</span>
        <input className="ds-field" value={line} maxLength={LINE_MAX} onChange={(e) => setLine(e.target.value)} placeholder={t('fs.engine.text.placeholder')} />
      </label>
      <div className="fs-sticky-cta">
        <button type="button" className="ds-btn" data-variant="primary" data-size="lg" data-testid="fs-render" disabled={!canRender} onClick={render}>
          {share === null ? t('fs.make') : t('fs.making', { pct: Math.round(share * 100) })}
        </button>
      </div>
      <EngineNotice state={state} />
      {error && (
        <p className="ds-subtitle" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
