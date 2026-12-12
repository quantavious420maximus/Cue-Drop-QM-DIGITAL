'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { sendMontageAction } from '../../../app/consola/studio/jackpot/actions'
import { analyse, loudestSection, type Analysis } from '../../../domain/jackpot/audio'
import { LINES_MAX, LINE_MAX, LYRICS_MAX, checkCaption } from '../../../domain/jackpot/captions'
import { storyboardOf } from '../../../domain/jackpot/montage-shared'
import { planVariants, type MontagePlan } from '../../../domain/jackpot/montage-plan'
import type { TemplateId } from '../../../domain/jackpot/montage-templates'
import { toMono } from '../../../domain/jackpot/audio'
import { LANGS, type Brain, type Lang, type MontageData } from '../../../domain/jackpot/types'
import type { ClipRow } from '../../../domain/studio/views'
import { translate, type Key } from '../../../lib/i18n'
import { useT } from '../../../lib/i18n/client'
import { tr } from '../../../lib/i18n/glossary-pages'
import { Segmented } from '../../ds/segmented'
import { FileButton } from '../../ds/file-button'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { Card } from '../../ui/card'
import { field } from '../../ui/field'
import { readPalette } from '../render'
import { demoTrack, decodeFile, type Track } from './decode'
import { clipFileName, detectEncoder, drawStill, playPreview, renderClip, type Capabilities, type RenderJob, type RenderResult } from './encode'
import { MontageClipView } from './montage-clip'
import { assetFromFile, demoImages, type Asset } from './sources'
import { saveLocal } from './storage'

const TEMPLATE_KEY: Record<TemplateId, Key> = { reactie: 'mt.template.reactie', 'inainte-dupa': 'mt.template.inainteDupa', 'versul-zilei': 'mt.template.versul' }
const VIA_KEY = { webcodecs: 'mt.via.webcodecs', mediarecorder: 'mt.via.mediarecorder' } as const
const LANG_KEY = { ro: 'pg.jp.lang.ro', en: 'pg.jp.lang.en' } as const
const POSTER = 1.6

interface Variant {
  plan: MontagePlan
  phase: 'idle' | 'rendering' | 'done' | 'error'
  share: number
  result: RenderResult | null
  url: string | null
  error: string | null
  clipId: string | null
}

interface Captions {
  brain: Brain
  notice: string | null
  lines: string[]
}

const seedNow = (): number => Math.floor(Math.random() * 1_000_000)

/** The preview that plays on the canvas: not a file, and it says so. */
function PreviewButton({ job, title }: { job: RenderJob; title: string }) {
  const { t } = useT()
  const ref = useRef<HTMLCanvasElement>(null)
  const stop = useRef<(() => void) | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (ref.current && !on) drawStill(job, ref.current, Math.min(POSTER, job.plan.duration - 0.1))
  }, [job, on])
  useEffect(() => () => stop.current?.(), [])
  const toggle = () => {
    if (on) return stop.current?.()
    if (!ref.current) return
    setOn(true)
    stop.current = playPreview(job, ref.current, () => setOn(false))
  }
  return (
    <div className="grid gap-1" data-testid="montage-preview">
      <canvas ref={ref} width={180} height={320} className="montage-canvas" role="img" aria-label={title} />
      <Button type="button" variant="ghost" onClick={toggle} aria-pressed={on}>
        {t(on ? 'mt.previewStop' : 'mt.preview')}
      </Button>
      <p className="text-xs text-ink-3">{t('mt.previewNote')}</p>
    </div>
  )
}

export function MontageStudio({ models, canCreate, as, sent, artistHref = null, studioHref = null }: { models: { id: string; name: string }[]; canCreate: boolean; as: string; sent: ClipRow[]; artistHref?: string | null; studioHref?: string | null }) {
  const router = useRouter()
  const { t, lang: uiLang } = useT()
  const [modelId, setModelId] = useState(models[0]?.id ?? '')
  const [song, setSong] = useState('')
  const [trackMode, setTrackMode] = useState<'demo' | 'upload'>('demo')
  const [rights, setRights] = useState(false)
  const [track, setTrack] = useState<Track | null>(null)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [analysing, setAnalysing] = useState(false)
  const [trackError, setTrackError] = useState<string | null>(null)
  const [assetMode, setAssetMode] = useState<'demo' | 'upload'>('demo')
  const [assets, setAssets] = useState<Asset[]>([])
  const [assetError, setAssetError] = useState<string | null>(null)
  const [lyrics, setLyrics] = useState('')
  const [clipLang, setClipLang] = useState<Lang>(uiLang)
  const [captions, setCaptions] = useState<Captions | null>(null)
  const [captionError, setCaptionError] = useState<string | null>(null)
  const [fetching, setFetching] = useState(false)
  const [count, setCount] = useState(3)
  const [seed, setSeed] = useState(seedNow)
  const [variants, setVariants] = useState<Variant[]>([])
  const [planError, setPlanError] = useState<string | null>(null)
  const [caps, setCaps] = useState<Capabilities | null>(null)
  const [status, setStatus] = useState<{ error: string } | { done: string } | null>(null)
  const [pending, start] = useTransition()
  const aborts = useRef<Map<number, AbortController>>(new Map())
  const urls = useRef<Set<string>>(new Set())

  const artist = models.find((m) => m.id === modelId)?.name ?? ''
  const demoLabel = t('mt.demoMark')
  const effectiveSong = song.trim() || (trackMode === 'demo' ? t('mt.track.demoName') : (track?.name ?? '').replace(/\.[^.]+$/, ''))
  const usingDemo = trackMode === 'demo' && assetMode === 'demo'

  // what the browser can encode, found once the page is in the browser
  useEffect(() => {
    let live = true
    void detectEncoder().then((c) => live && setCaps(c))
    return () => {
      live = false
    }
  }, [])

  // the object URLs of finished files are released when the page goes
  useEffect(() => {
    const all = urls.current
    return () => all.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const analyseTrack = useCallback((tr0: Track) => {
    setAnalysing(true)
    setTrack(tr0)
    setAnalysis(null)
    // a tick, so that the „analysing” line is painted before the work
    setTimeout(() => {
      try {
        setAnalysis(analyse(toMono(tr0.channels), tr0.sampleRate))
      } finally {
        setAnalysing(false)
      }
    }, 30)
  }, [])

  // the demo sound is the default; it is made on the spot from arithmetic, a tick after the page is painted
  useEffect(() => {
    const id = setTimeout(() => {
      if (trackMode === 'demo') {
        setTrackError(null)
        analyseTrack(demoTrack(translate(uiLang, 'mt.track.demoName')))
      } else {
        setTrack(null)
        setAnalysis(null)
      }
    }, 0)
    return () => clearTimeout(id)
  }, [trackMode, uiLang, analyseTrack])

  // the demo pictures are drawn on a canvas, which only the browser has
  useEffect(() => {
    const id = setTimeout(() => {
      if (assetMode === 'demo') {
        setAssetError(null)
        setAssets(demoImages(translate(uiLang, 'mt.demoMark')))
      } else setAssets([])
    }, 0)
    return () => clearTimeout(id)
  }, [assetMode, uiLang])

  const section = useMemo(() => (analysis ? loudestSection(analysis.energy, analysis.duration, 20, analysis.beats) : null), [analysis])

  const onAudio = async (file: File | undefined) => {
    if (!file) return
    setTrackError(null)
    setAnalysing(true)
    try {
      analyseTrack(await decodeFile(file))
    } catch {
      setAnalysing(false)
      setTrack(null)
      setAnalysis(null)
      setTrackError(t('mt.track.error'))
    }
  }

  const onImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setAssetError(null)
    const made: Asset[] = []
    for (const [i, f] of [...files].entries()) {
      try {
        made.push(await assetFromFile(f, assets.length + i))
      } catch {
        setAssetError(t('mt.assets.error', { name: f.name }))
      }
    }
    setAssets((cur) => [...cur, ...made].slice(0, 24))
  }

  const lines = captions?.lines ?? []
  const labels = useMemo(() => ({ before: translate(clipLang, 'mt.before'), after: translate(clipLang, 'mt.after') }), [clipLang])
  const mark = translate(clipLang, usingDemo || (assets.length > 0 && assets.every((a) => a.demo) && track?.source === 'demo') ? 'mt.markDemo' : 'mt.mark')
  const allDemo = track?.source === 'demo' && assets.length > 0 && assets.every((a) => a.demo)
  const jobFor = useCallback((plan: MontagePlan): RenderJob | null => (track ? { plan, assets, track, palette: readPalette(), overlay: { artist, song: effectiveSong, mark } } : null), [assets, track, artist, effectiveSong, mark])

  const propose = async () => {
    setFetching(true)
    setCaptionError(null)
    try {
      const res = await fetch('/api/jackpot/captions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model_id: modelId, song: effectiveSong, lyrics, lang: clipLang, template: 'reactie', count: 5 }) })
      const j = await res.json()
      if (!res.ok) throw new Error(typeof j.error === 'string' ? j.error : t('mt.text.failed'))
      setCaptions({ brain: j.brain, notice: j.notice, lines: j.lines })
    } catch (e) {
      setCaptionError(tr(uiLang, e instanceof Error ? e.message : t('mt.text.failed')))
    } finally {
      setFetching(false)
    }
  }

  const setLine = (i: number, v: string) => setCaptions((c) => ({ brain: c?.brain ?? 'local', notice: c?.notice ?? null, lines: (c?.lines ?? []).map((l, k) => (k === i ? v : l)) }))
  const addLine = () => setCaptions((c) => ({ brain: c?.brain ?? 'local', notice: c?.notice ?? null, lines: [...(c?.lines ?? []), ''].slice(0, LINES_MAX) }))
  const dropLine = (i: number) => setCaptions((c) => (c ? { ...c, lines: c.lines.filter((_, k) => k !== i) } : c))
  const lineIssues = lines.map((l) => (l.trim() === '' ? t('mt.text.empty') : checkTypedLine(l)))
  function checkTypedLine(l: string): string | null {
    const r = checkCaption(l, { song: effectiveSong, artist, lyrics: l, lang: clipLang })
    return r.ok ? null : tr(uiLang, r.errors[0].message)
  }

  const makePlans = () => {
    if (!analysis) return
    variants.forEach((v) => v.url && URL.revokeObjectURL(v.url))
    const r = planVariants({ analysis: { duration: analysis.duration, bpm: analysis.bpm, beats: analysis.beats, energy: analysis.energy, frameRate: analysis.frameRate }, assets: assets.map((a) => a.ref), lines: lines.filter((l) => l.trim() !== ''), labels }, seed, count)
    if (!r.ok) {
      setPlanError(tr(uiLang, r.errors[0].message))
      setVariants([])
      return
    }
    setPlanError(null)
    setStatus(null)
    setVariants(r.value.map((plan) => ({ plan, phase: 'idle', share: 0, result: null, url: null, error: null, clipId: null })))
  }

  const patch = (i: number, p: Partial<Variant>) => setVariants((vs) => vs.map((v, k) => (k === i ? { ...v, ...p } : v)))

  const make = async (i: number) => {
    const plan = variants[i].plan
    const job = jobFor(plan)
    if (!job || !caps) return
    const ctl = new AbortController()
    aborts.current.set(i, ctl)
    patch(i, { phase: 'rendering', share: 0, error: null })
    try {
      const res = await renderClip(job, caps, (share) => patch(i, { share }), ctl.signal)
      const url = URL.createObjectURL(res.blob)
      urls.current.add(url)
      patch(i, { phase: 'done', share: 1, result: res, url })
    } catch (e) {
      patch(i, { phase: 'error', error: e instanceof DOMException && e.name === 'AbortError' ? null : (e instanceof Error ? e.message : t('mt.error.unknown')) })
    } finally {
      aborts.current.delete(i)
    }
  }

  const download = (i: number) => {
    const v = variants[i]
    if (!v.url || !v.result) return
    const a = document.createElement('a')
    a.href = v.url
    a.download = clipFileName(artist, effectiveSong, i, v.result.container).replace(/\.(mp4|webm)$/, `-ciorna.$1`)
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const [facts, setFacts] = useState<Record<string, string>>({})

  const send = (i: number) => {
    const v = variants[i]
    if (!v.result || !analysis || !track) return
    const res = v.result
    const montage: Omit<MontageData, 'ai_label'> = {
      version: 1,
      template: v.plan.template,
      seed: v.plan.seed,
      segment: v.plan.audio,
      duration: v.plan.duration,
      bpm: v.plan.bpm,
      pulse: v.plan.pulse,
      cuts: v.plan.cuts.length,
      assets: assets.length,
      texts: v.plan.texts.filter((x) => x.role !== 'label').map((x) => x.text),
      lang: clipLang,
      brain: captions?.brain ?? 'local',
      track: { source: track.source, name: track.source === 'demo' ? t('mt.track.demoName') : track.name, rights_declared: track.source === 'upload' ? rights : false },
      demo_material: allDemo,
      file: { container: res.container, width: res.width, height: res.height, fps: res.fps, bytes: res.blob.size, seconds: res.seconds, via: res.via },
      storyboard: storyboardOf(v.plan, assets),
    }
    start(async () => {
      const r = await sendMontageAction({ as, model_id: modelId, song: effectiveSong, montage })
      setStatus(r)
      if ('clip_id' in r && r.clip_id) {
        patch(i, { clipId: r.clip_id })
        // the file stays on this device, under the clip's id
        await saveLocal(r.clip_id, { blob: res.blob, name: clipFileName(artist, effectiveSong, i, res.container), container: res.container })
        router.refresh()
      }
    })
  }

  const rightsMissing = trackMode === 'upload' && !rights
  const ready = analysis !== null && assets.length > 0 && !rightsMissing && !analysing && modelId !== ''
  const linesOk = lineIssues.every((x) => x === null)

  if (!canCreate) return <p className="text-sm text-ink-3">{t('mt.noAccess')}</p>
  const localNote = (
    <Card aria-label={t('mt.local.aria')} data-testid="montage-local-note">
      <p className="ds-subtitle">{t('mt.local')}</p>
      <p className="mt-1 ds-body">{t('mt.rules')}</p>
    </Card>
  )
  return (
    <div className="grid gap-6" data-testid="montage-studio">
      {models.length > 0 && localNote}

      {models.length === 0 ? (
        <>
        <Card data-testid="montage-no-models">
          <p className="ds-subtitle">{t('pg.jp.brief.noModels')}</p>
          <ol className="mt-3 grid gap-2.5">
            {([[t('mt.nm.artist'), artistHref], [t('mt.nm.studio'), studioHref], [t('mt.nm.wait'), null]] as const).map(([text, href], i) => (
              <li key={i} className="ds-step !items-start before:!hidden" data-state={i === 0 ? 'current' : 'todo'}>
                <span className="ds-step-dot flex-none" aria-hidden="true">{i + 1}</span>
                <span className="min-w-0 pt-0.5 text-sm font-normal text-ink">{href ? <Link className="ds-link" data-inline="" href={href}>{text}</Link> : text}</span>
              </li>
            ))}
          </ol>
        </Card>
        {localNote}
        </>
      ) : (
        <>
          <Card aria-label={t('mt.s1')} data-testid="montage-track">
            <h2 className="ds-section-title">{t('mt.s1')}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">{t('pg.jp.brief.artist')}
                <select className={field} value={modelId} onChange={(e) => setModelId(e.target.value)}>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              </label>
              <label className="grid gap-1 text-sm">{t('mt.songTitle')}
                <input className={field} maxLength={80} value={song} onChange={(e) => setSong(e.target.value)} placeholder={effectiveSong} />
              </label>
              <div className="grid gap-1 text-sm sm:col-span-2">{t('mt.s1')}
                <Segmented<'demo' | 'upload'> label={t('mt.s1')} value={trackMode} onChange={setTrackMode} options={[{ id: 'demo', label: t('mt.track.demo') }, { id: 'upload', label: t('mt.track.upload') }]} />
              </div>
              {trackMode === 'demo' ? (
                <p className="text-sm text-ink-3 sm:col-span-2"><Badge tone="warn">{demoLabel}</Badge> {t('mt.track.demoHint')}</p>
              ) : (
                <div className="grid gap-2 sm:col-span-2">
                  <div className="grid gap-1 text-sm">
                    <span id="montage-audio-label">{t('mt.track.file')}</span>
                    <FileButton accept="audio/*" aria-labelledby="montage-audio-label" data-testid="montage-audio-input" onFiles={(files) => void onAudio(files?.[0])} />
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1" checked={rights} onChange={(e) => setRights(e.target.checked)} data-testid="montage-rights" />
                    {t('mt.track.rights')}
                  </label>
                  {rightsMissing && <p role="status" className="text-xs text-warn-ink">{t('mt.track.rightsNeeded')}</p>}
                </div>
              )}
              {trackError && <p role="alert" className="text-sm text-scarlet-ink sm:col-span-2">{trackError}</p>}
              <div className="sm:col-span-2" aria-live="polite" data-testid="montage-analysis">
                {analysing && <p className="text-sm text-ink-3">{t('mt.track.analysing')}</p>}
                {analysis && section && (
                  <div className="grid gap-2">
                    <p className="text-sm">{analysis.bpm > 0 ? t('mt.track.result', { bpm: analysis.bpm.toFixed(1), beats: analysis.beats.length, sec: Math.round(analysis.duration), len: Math.round(section.end - section.start), at: section.start.toFixed(1) }) : t('mt.track.noPulse')}</p>
                    <div className="montage-energy" role="img" aria-label={t('mt.track.energy')}>
                      {Array.from({ length: 60 }, (_, i) => {
                        const a = Math.floor((i / 60) * analysis.energy.length)
                        const b = Math.max(a + 1, Math.floor(((i + 1) / 60) * analysis.energy.length))
                        let m = 0
                        for (let k = a; k < b; k++) m = Math.max(m, analysis.energy[k])
                        const time = (i / 60) * analysis.duration
                        return <span key={i} data-in={time >= section.start && time < section.end ? 'true' : 'false'} style={{ height: `${Math.max(4, Math.round(m * 100))}%` }} />
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card aria-label={t('mt.s2')} data-testid="montage-assets">
            <h2 className="ds-section-title">{t('mt.s2')}</h2>
            <div className="mt-3 grid gap-3">
              <Segmented<'demo' | 'upload'> label={t('mt.s2')} value={assetMode} onChange={setAssetMode} options={[{ id: 'demo', label: t('mt.assets.demo') }, { id: 'upload', label: t('mt.assets.upload') }]} />
              {assetMode === 'demo' ? (
                <p className="text-sm text-ink-3"><Badge tone="warn">{demoLabel}</Badge> {t('mt.assets.demoHint')}</p>
              ) : (
                <div className="grid gap-1 text-sm">
                  <span id="montage-image-label">{t('mt.assets.files')}</span>
                  <FileButton accept="image/*,video/*" multiple aria-labelledby="montage-image-label" data-testid="montage-image-input" onFiles={(files) => void onImages(files)} />
                </div>
              )}
              {assetError && <p role="alert" className="text-sm text-scarlet-ink">{assetError}</p>}
              {assets.length > 0 && (
                <ul className="montage-thumbs" data-testid="montage-thumbs">
                  {assets.map((a, i) => (
                    <li key={a.id}>
                      {/* a small preview made in this page from the person's own file */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.thumb} alt={a.label} width={54} height={96} />
                      {!a.demo && <button type="button" className="montage-x" aria-label={t('mt.assets.remove', { name: a.label })} onClick={() => setAssets((cur) => cur.filter((_, k) => k !== i))}>×</button>}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-ink-3">{t('mt.assets.count', { n: assets.length })}</p>
            </div>
          </Card>

          <Card aria-label={t('mt.s3')} data-testid="montage-text">
            <h2 className="ds-section-title">{t('mt.s3')}</h2>
            <div className="mt-3 grid gap-3">
              <div className="grid gap-1 text-sm">{t('mt.text.lang')}
                <Segmented<Lang> label={t('mt.text.lang')} value={clipLang} onChange={setClipLang} options={LANGS.map((l) => ({ id: l, label: t(LANG_KEY[l]) }))} />
              </div>
              <label className="grid gap-1 text-sm">{t('mt.text.lyrics', { n: LYRICS_MAX })}
                <textarea className={field} rows={3} maxLength={LYRICS_MAX} value={lyrics} onChange={(e) => setLyrics(e.target.value)} data-testid="montage-lyrics" />
                <span className="text-xs text-ink-3">{lyrics.length}/{LYRICS_MAX}. {t('mt.text.hint')}</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" onClick={() => void propose()} disabled={fetching || modelId === ''}>{t(fetching ? 'mt.text.proposing' : 'mt.text.propose')}</Button>
                {captions && <Badge tone={captions.brain === 'claude' ? 'accent' : 'warn'} data-testid="montage-brain">{t(captions.brain === 'claude' ? 'pg.jp.brain.claude' : 'pg.jp.brain.local')}</Badge>}
                {captionError && <span role="alert" className="text-sm text-scarlet-ink">{captionError}</span>}
              </div>
              {captions?.notice && <p className="text-sm text-warn-ink" data-testid="montage-notice">{tr(uiLang, captions.notice)}</p>}
              <fieldset className="grid gap-2" data-testid="montage-lines">
                <legend className="text-sm">{t('mt.text.lines')}</legend>
                {lines.length === 0 && <p className="text-xs text-ink-3">{t('mt.text.none')}</p>}
                {lines.map((l, i) => (
                  <div key={i} className="grid gap-1">
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <input className={field} maxLength={LINE_MAX} value={l} aria-label={t('mt.text.line', { i: i + 1 })} onChange={(e) => setLine(i, e.target.value)} />
                      <Button type="button" variant="ghost" onClick={() => dropLine(i)} aria-label={t('mt.text.remove', { i: i + 1 })}>×</Button>
                    </div>
                    {lineIssues[i] && <p role="alert" className="text-xs text-warn-ink">{lineIssues[i]}</p>}
                  </div>
                ))}
                <div><Button type="button" variant="ghost" onClick={addLine} disabled={lines.length >= LINES_MAX}>{t('mt.text.add')}</Button></div>
              </fieldset>
              <p className="text-xs text-ink-3">{t('mt.text.yours')}</p>
            </div>
          </Card>

          <Card aria-label={t('mt.s4')} data-testid="montage-variants">
            <h2 className="ds-section-title">{t('mt.s4')}</h2>
            <div className="mt-3 grid gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm">{t('mt.variants.count')}
                  <select className={field} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select>
                </label>
                <label className="grid gap-1 text-sm">{t('mt.variants.seed')}
                  <input className={field} type="number" min={0} max={2147483646} value={seed} onChange={(e) => setSeed(Math.max(0, Math.floor(Number(e.target.value) || 0)))} data-testid="montage-seed" />
                </label>
                <Button type="button" variant="ghost" onClick={() => setSeed(seedNow())}>{t('mt.variants.reseed')}</Button>
                <Button type="button" onClick={makePlans} disabled={!ready || !linesOk} data-testid="montage-plan">{t('mt.variants.make')}</Button>
              </div>
              {!ready && <p className="text-xs text-ink-3">{t('mt.variants.notReady')}</p>}
              {planError && <p role="alert" className="text-sm text-scarlet-ink">{planError}</p>}
              {caps && (
                <p className="text-xs text-ink-3" data-testid="montage-encoder" data-path={caps.path}>
                  {caps.path === 'webcodecs' ? t('mt.encoder.webcodecs', { v: caps.video?.codec ?? '', a: caps.audio?.codec ?? '' }) : caps.path === 'mediarecorder' ? t('mt.encoder.mediarecorder', { mime: caps.mime ?? '' }) : t('mt.encoder.none')}
                </p>
              )}
              {caps?.path === 'none' && (
                <div role="alert" className="rounded-ctl border border-warn p-3 text-sm" data-testid="montage-no-encoder">
                  <p className="font-semibold">{t('mt.noEncoder.title')}</p>
                  <p>{t('mt.noEncoder.body')}</p>
                  {caps.forced && <p className="mt-1 text-xs text-ink-3">{t('mt.noEncoder.forced')}</p>}
                </div>
              )}
              {status && 'error' in status && <p role="alert" className="text-sm text-scarlet-ink">{tr(uiLang, status.error)}</p>}
              {status && 'done' in status && <p role="status" className="text-sm text-ok-ink">{status.done}</p>}
              <ul className="montage-grid" data-testid="montage-grid">
                {variants.map((v, i) => {
                  const job = jobFor(v.plan)
                  return (
                    <li key={`${v.plan.template}-${v.plan.seed}`} className="grid content-start gap-2" data-variant={i} data-phase={v.phase}>
                      <p className="font-semibold">{t('mt.variant.title', { n: i + 1 })} · {t(TEMPLATE_KEY[v.plan.template])}</p>
                      {v.phase === 'done' && v.url && v.result ? (
                        <div className="grid gap-1">
                          <video
                            className="montage-video"
                            src={`${v.url}#t=1.6`}
                            controls
                            playsInline
                            preload="metadata"
                            data-testid="montage-video"
                            onLoadedMetadata={(e) => {
                              const el = e.currentTarget
                              setFacts((f) => ({ ...f, [v.url as string]: `${el.videoWidth}x${el.videoHeight}, ${Number.isFinite(el.duration) ? el.duration.toFixed(2) : '?'} s` }))
                            }}
                          />
                          <p className="text-xs text-ink-3" data-testid="montage-file-facts">
                            {t('mt.done', { w: v.result.width, h: v.result.height, sec: v.result.seconds.toFixed(1), mb: (v.result.blob.size / 1_000_000).toFixed(1), container: v.result.container.toUpperCase(), took: (v.result.took / 1000).toFixed(1), via: t(VIA_KEY[v.result.via]) })}
                            {facts[v.url] ? ` ${t('mt.done.player', { facts: facts[v.url] })}` : ''}
                          </p>
                        </div>
                      ) : job ? (
                        <PreviewButton job={job} title={t('mt.variant.title', { n: i + 1 })} />
                      ) : null}
                      <p className="text-xs text-ink-3">{t('mt.variant.facts', { sec: v.plan.duration.toFixed(1), at: v.plan.audio.start.toFixed(1), cuts: v.plan.cuts.length, seed: v.plan.seed, bpm: v.plan.bpm })}{v.plan.pulse ? '' : ` ${t('mt.variant.noPulse')}`}</p>
                      {v.error && <p role="alert" className="text-xs text-scarlet-ink">{t('mt.error.render', { why: v.error })}</p>}
                      {caps && caps.path !== 'none' && v.phase !== 'done' && (
                        v.phase === 'rendering' ? (
                          <div className="grid gap-1">
                            <progress className="montage-progress" value={v.share} max={1} aria-label={t('mt.making', { p: Math.round(v.share * 100) })} />
                            <Button type="button" variant="ghost" onClick={() => aborts.current.get(i)?.abort()}>{t('mt.cancel')} ({Math.round(v.share * 100)}%)</Button>
                          </div>
                        ) : (
                          <Button type="button" onClick={() => void make(i)} data-testid="montage-make">{t('mt.make')}</Button>
                        )
                      )}
                      {v.phase === 'done' && (
                        <div className="grid gap-1">
                          <Button type="button" variant="ghost" onClick={() => download(i)} data-testid="montage-download-draft">{t('mt.download')}</Button>
                          <p className="text-xs text-ink-3">{t('mt.downloadDraftNote')}</p>
                          {v.clipId ? <Badge tone="accent">{t('mt.sentBadge')}</Badge> : <Button type="button" disabled={pending} onClick={() => send(i)} data-testid="montage-send">{t(pending ? 'pg.jp.sending' : 'mt.send')}</Button>}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          </Card>
        </>
      )}

      <Card aria-label={t('mt.sent.title')} data-testid="montage-sent">
        <h2 className="ds-section-title">{t('mt.sent.title')}</h2>
        {sent.length === 0 ? <p className="mt-2 text-sm text-ink-3">{t('mt.sent.none')}</p> : <ul className="montage-grid mt-4">{sent.map((c) => <li key={c.id}><MontageClipView clip={c} compact /></li>)}</ul>}
      </Card>
    </div>
  )
}
