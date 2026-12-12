'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { analyse, toMono } from '../../../domain/jackpot/audio'
import { downloadable } from '../../../domain/jackpot/montage-shared'
import { planMontage } from '../../../domain/jackpot/montage-plan'
import type { MontageData } from '../../../domain/jackpot/types'
import type { ClipRow } from '../../../domain/studio/views'
import { translate, type Key } from '../../../lib/i18n'
import { useT } from '../../../lib/i18n/client'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { readPalette } from '../render'
import { demoTrack } from './decode'
import { clipFileName, drawStill, playPreview, type RenderJob } from './encode'
import { demoImages } from './sources'
import { loadLocal, type LocalFile } from './storage'

const TEMPLATE_KEY: Record<MontageData['template'], Key> = { reactie: 'mt.template.reactie', 'inainte-dupa': 'mt.template.inainteDupa', 'versul-zilei': 'mt.template.versul' }
const STATUS_TONE: Record<ClipRow['status'], 'neutral' | 'warn' | 'accent' | 'success'> = { ciorna: 'neutral', trimis: 'warn', aprobat: 'success', respins: 'warn', programat: 'accent', oprit: 'neutral', publicat: 'success' }

/** The address of a clip's page inside the app. The tracked link to the shop (`/c/<code>`) is a different address, made when a human approves the clip. */
export const clipPath = (id: string): string => `/consola/studio/jackpot/clip/${id}`

/** The plan of a demo-material clip, made again from the facts the clip kept: the same song, the same pictures, the same seed. */
function rebuild(clip: ClipRow, m: MontageData): RenderJob | null {
  if (!m.demo_material) return null
  const track = demoTrack(translate(m.lang, 'mt.track.demoName'))
  const a = analyse(toMono(track.channels), track.sampleRate)
  const assets = demoImages(translate(m.lang, 'mt.demoMark'), m.assets)
  const r = planMontage({
    analysis: { duration: a.duration, bpm: a.bpm, beats: a.beats, energy: a.energy, frameRate: a.frameRate },
    assets: assets.map((x) => x.ref),
    template: m.template,
    seed: m.seed,
    lines: m.texts,
    labels: { before: translate(m.lang, 'mt.before'), after: translate(m.lang, 'mt.after') },
    sectionStart: m.segment.start,
    targetSeconds: m.duration,
  })
  if (!r.ok) return null
  return { plan: r.value, assets, track, palette: readPalette(), overlay: { artist: clip.artist_name, song: clip.track, mark: translate(m.lang, 'mt.markDemo') } }
}

/** The plan of a clip as text, from the facts the app kept (moments, picture names, lines on screen), for the one who cannot see the video. */
export function StoryboardView({ m, t }: { m: MontageData; t: (key: Key, params?: Record<string, string | number>) => string }) {
  const sb = m.storyboard
  if (!sb) return <p className="text-xs text-ink-3" data-testid="montage-clip-storyboard-none">{t('mt.clip.sb.none')}</p>
  return (
    <div className="grid gap-1" data-testid="montage-clip-storyboard">
      <p className="text-xs font-semibold">{t('mt.clip.sb.title')}</p>
      <p className="text-xs text-ink-3">{t('mt.clip.sb.note')}</p>
      <p className="text-xs font-semibold">{t('mt.clip.sb.shots')}</p>
      <ol className="grid gap-0.5 text-xs text-ink-3">
        {sb.shots.map((x, i) => (
          <li key={i}>{t('mt.clip.sb.shot', { from: x.s.toFixed(1), to: x.e.toFixed(1), name: sb.assets[x.a]?.name || '-', kind: t(sb.assets[x.a]?.kind === 'video' ? 'mt.clip.sb.video' : 'mt.clip.sb.image') })}</li>
        ))}
      </ol>
      {sb.cues.length > 0 && (
        <>
          <p className="text-xs font-semibold">{t('mt.clip.sb.cues')}</p>
          <ul className="grid gap-0.5 text-xs text-ink-3">
            {sb.cues.map((c, i) => (
              <li key={i}>{t('mt.clip.sb.cue', { from: c.s.toFixed(1), text: c.text })}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/**
 * One montage clip as the queue, the studio page and the clip's own page show it: the video when this device holds the file, else what is known
 * about it; the facts of the plan and of the file; download and the in-app link once a human approved it. The file never comes from the server.
 */
export function MontageClipView({ clip, compact = false }: { clip: ClipRow; compact?: boolean }) {
  const { t } = useT()
  const m = clip.montage
  const [local, setLocal] = useState<LocalFile | null | 'loading'>('loading')
  const [url, setUrl] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [job, setJob] = useState<RenderJob | null>(null)
  const [playing, setPlaying] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stop = useRef<(() => void) | null>(null)

  useEffect(() => {
    let live = true
    let made: string | null = null
    void loadLocal(clip.id).then((f) => {
      if (!live) return
      setLocal(f)
      if (f) {
        made = URL.createObjectURL(f.blob)
        setUrl(made)
      }
    })
    return () => {
      live = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [clip.id])

  useEffect(() => () => stop.current?.(), [])
  // an approver on another device has no file: for the project's own demo material the plan is drawn here, live, from the facts the clip kept
  const rebuilt = useMemo(() => (local === null && !job && clip.montage?.demo_material ? rebuild(clip, clip.montage) : null), [local, job, clip])
  const shown = job ?? rebuilt
  useEffect(() => {
    if (shown && canvas.current && !playing) drawStill(shown, canvas.current, Math.min(1.6, shown.plan.duration - 0.1))
  }, [shown, playing])

  if (!m) return null
  const approved = downloadable(clip.status)
  const link = clipPath(clip.id)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${link}`)
      setNote(t('mt.clip.copied'))
    } catch {
      setNote(t('mt.clip.copyFailed'))
    }
  }
  const copyTracked = async () => {
    if (!clip.link) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/c/${clip.link.code}`)
      setNote(t('mt.clip.copied'))
    } catch {
      setNote(t('mt.clip.copyFailed'))
    }
  }
  const save = () => {
    if (!url || local === 'loading' || !local) return
    const a = document.createElement('a')
    a.href = url
    a.download = local.name || clipFileName(clip.artist_name, clip.track, 0, local.container)
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  const togglePreview = () => {
    if (playing) return stop.current?.()
    const j = shown ?? rebuild(clip, m)
    if (!j || !canvas.current) return
    setJob(j)
    setPlaying(true)
    stop.current = playPreview(j, canvas.current, () => setPlaying(false))
  }
  const holds = local !== 'loading' && local !== null

  return (
    <div className="grid content-start gap-2" data-testid="montage-clip" data-clip={clip.id} data-status={clip.status}>
      {holds && url ? (
        <video className="montage-video" src={`${url}#t=1.6`} controls playsInline preload="metadata" data-testid="montage-clip-video" />
      ) : local === 'loading' ? null : (
        <div className="grid gap-1" data-testid="montage-clip-nofile">
          <canvas ref={canvas} width={180} height={320} className="montage-canvas" aria-label={t('mt.clip.previewAria')} hidden={!shown} />
          <p className="text-sm font-semibold text-ink-2">{t('mt.clip.notHere')}</p>
          {m.demo_material ? (
            <>
              <Button type="button" variant="ghost" onClick={togglePreview} aria-pressed={playing}>{t(playing ? 'mt.previewStop' : 'mt.clip.rebuild')}</Button>
              <p className="text-xs text-ink-3" data-testid="montage-clip-livenote">{t('mt.clip.sb.demoNote')}</p>
            </>
          ) : (
            <StoryboardView m={m} t={t} />
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <Badge tone={STATUS_TONE[clip.status]}>{t(`pg.jp.status.${clip.status}` as Key)}</Badge>
        <Badge tone="accent">{t('mt.badge')}</Badge>
        {m.demo_material && <Badge tone="warn">{t('mt.demoMark')}</Badge>}
      </div>
      <p className="text-sm font-semibold">{clip.artist_name} · {clip.track}</p>
      {!compact && (
        <p className="text-xs text-ink-3" data-testid="montage-clip-facts">
          {t('mt.clip.facts', { template: t(TEMPLATE_KEY[m.template]), sec: m.duration.toFixed(1), bpm: m.bpm, cuts: m.cuts, seed: m.seed, at: m.segment.start.toFixed(1), w: m.file.width, h: m.file.height, container: m.file.container.toUpperCase(), mb: (m.file.bytes / 1_000_000).toFixed(1) })}
        </p>
      )}
      <p className="text-xs text-ink-3">{m.track.source === 'demo' ? t('mt.clip.trackDemo') : t('mt.clip.trackUpload', { name: m.track.name, declared: m.track.rights_declared ? t('mt.clip.declared') : t('mt.clip.notDeclared') })} {m.texts.length > 0 ? t('mt.clip.texts', { texts: m.texts.map((x) => `„${x}”`).join(' ') }) : ''}</p>
      <p className="text-xs text-ink-3">{t('mt.clip.by', { by: clip.trail.requested_by, brain: t(m.brain === 'claude' ? 'pg.jp.brain.claude' : 'pg.jp.brain.local') })} {t('mt.clip.label')}</p>
      {clip.reject_reason && clip.status === 'respins' && <p className="text-xs text-warn-ink">{t('pg.jp.rejected', { reason: clip.reject_reason })}</p>}
      {approved ? (
        <div className="grid gap-1" data-testid="montage-clip-approved">
          {holds ? <Button type="button" onClick={save} data-testid="montage-clip-download">{t('mt.clip.download')}</Button> : <p className="text-xs text-ink-3">{t('mt.clip.noFileToSave')}</p>}
          <p className="text-xs text-ink-3">{t('mt.clip.link')}: <a className="underline" href={link} data-testid="montage-clip-link">{link}</a></p>
          <Button type="button" variant="ghost" onClick={() => void copy()}>{t('mt.clip.copyLink')}</Button>
          {clip.link && (
            <div className="grid gap-1" data-testid="montage-clip-tracked">
              <p className="text-xs text-ink-3">{t('bu.clip.link')}: <a className="underline" href={`/c/${clip.link.code}`} data-testid="montage-clip-tracked-link">{`/c/${clip.link.code}`}</a></p>
              <p className="text-xs text-ink-3">{t('bu.clip.linkNote')} {t('bu.clip.stats', { opens: clip.link.opens, carts: clip.link.carts, orders: clip.link.orders })}</p>
              <Button type="button" variant="ghost" onClick={() => void copyTracked()}>{t('bu.clip.copy')}</Button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-ink-3" data-testid="montage-clip-locked">{t('mt.clip.approvedOnly')}</p>
      )}
      {note && <p role="status" className="text-xs text-ink-3">{note}</p>}
    </div>
  )
}

/** What an artist sees of the montages about them: read only, the approved ones, each with its facts. */
export function ArtistMontages({ clips }: { clips: ClipRow[] }) {
  const { t } = useT()
  if (clips.length === 0) return null
  return (
    <section aria-labelledby="montaj" className="mt-4 grid gap-2" data-testid="artist-montage">
      <h3 id="montaj" className="font-semibold">{t('mt.artist.title')}</h3>
      <p className="text-sm text-ink-3">{t('mt.artist.note')}</p>
      <ul className="flex flex-wrap gap-4">
        {clips.map((c) => (
          <li key={c.id} className="w-44"><MontageClipView clip={c} compact /></li>
        ))}
      </ul>
    </section>
  )
}
