'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SCRIPT_WAIT_MS, type JobStatus, type ScriptSource } from '../../domain/mesaj-artist/types'
import { useT } from '../../lib/i18n/client'
import type { ClipStatus } from '../../lib/mesaj-artist-server'
import { Button } from '../ds/button'
import { Notice } from '../ds/page'

const POLL_MS = 4000

type Shown = Pick<ClipStatus, 'status' | 'script_by' | 'video_url' | 'poster_url' | 'unavailable' | 'failure'>

const inWork = (status: Shown['status']): boolean => status === 'awaiting_script' || status === 'queued' || status === 'processing'

/**
 * One clip of „Mesajul artistului”, with its real status. While the job waits for its words, is queued or in work the small status route is asked every few seconds
 * (no socket, no stream); what is written on the screen is what the video service said, nothing is animated to look like progress. When the clip is
 * ready the route hands a fresh playback address (they expire, so none is kept) and the player appears with the AI label under it. The video never
 * starts by itself and never plays without the person pressing play.
 */
export function ClipPlayer({ clipId, initial, scriptBy = 'template', audience, name }: { clipId: string; initial: JobStatus; /** Who wrote the words, as the page knew it when it was drawn. */ scriptBy?: ScriptSource | null; audience: 'artist' | 'organiser' | 'buyer'; /** The artist, for the accessible name of the player. */ name: string }) {
  const { t } = useT()
  const router = useRouter()
  const [clip, setClip] = useState<Shown>({ status: initial, script_by: scriptBy, video_url: null, poster_url: null, unavailable: false, failure: null })
  const last = useRef<Shown['status']>(initial)
  const retried = useRef(false)

  const ask = useCallback(async (): Promise<Shown | null> => {
    try {
      const res = await fetch(`/api/mesaj-artist/status?clip=${encodeURIComponent(clipId)}`, { cache: 'no-store' })
      const body = (await res.json()) as { ok: boolean; clip?: ClipStatus }
      return body.ok && body.clip ? body.clip : null
    } catch {
      return null
    }
  }, [clipId])

  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async (): Promise<void> => {
      const next = await ask()
      if (!live) return
      if (next) {
        setClip(next)
        // the rest of the page (the state of the artist, the organiser's buttons) is drawn on the server: it is asked again when the job settles
        // (and when the words arrived, since the title of the card says which of the two waits it is)
        if (next.status !== last.current && (next.status === 'ready' || next.status === 'failed' || last.current === 'awaiting_script')) router.refresh()
        last.current = next.status
      }
      const status = next?.status ?? last.current
      if (inWork(status)) timer = setTimeout(() => void tick(), POLL_MS)
    }
    void tick()
    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [ask, router])

  const again = async (): Promise<void> => {
    const next = await ask()
    if (next) setClip(next)
  }

  if (clip.status === 'failed') {
    return (
      <Notice tone="scarlet" role="status" data-testid="mesaj-clip" data-status="failed">
        {audience === 'buyer' ? t('ma.clip.failed.buyer') : t('ma.clip.failed', { detail: [clip.failure?.code, clip.failure?.message].filter(Boolean).join(': ') })}
      </Notice>
    )
  }
  if (clip.status === 'withheld') return <Notice tone="warn" role="status" data-testid="mesaj-clip" data-status="withheld">{t('ma.clip.withheld')}</Notice>
  if (clip.status === 'ready' && clip.video_url) {
    return (
      <figure className="grid gap-2" data-testid="mesaj-clip" data-status="ready">
        <video
          className="ds-mesaj-video"
          controls
          playsInline
          preload="metadata"
          poster={clip.poster_url ?? undefined}
          src={clip.video_url}
          aria-label={t('ma.clip.aria', { name })}
          onError={() => {
            // the address expired while the page stood open: one fresh one is asked for, once
            if (retried.current) return
            retried.current = true
            void again()
          }}
        />
        <figcaption className="ds-badge justify-self-start" data-tone="brand" data-testid="mesaj-ai-label">{t('ma.ai.label')}</figcaption>
        {clip.script_by === 'session' && <p className="ds-subtitle" data-testid="mesaj-script-by">{t('ma.clip.by.session')}</p>}
      </figure>
    )
  }
  if (clip.status === 'ready') {
    return (
      <div className="grid gap-2" data-testid="mesaj-clip" data-status="ready">
        <Notice tone={clip.unavailable ? 'warn' : 'neutral'} role="status">{t(clip.unavailable ? 'ma.clip.unavailable' : 'ma.clip.ready.loading')}</Notice>
        {clip.unavailable && (
          <div>
            <Button variant="secondary" onClick={() => void again()}>{t('ma.clip.retry')}</Button>
          </div>
        )}
      </div>
    )
  }
  return (
    <Notice tone="brand" role="status" aria-live="polite" data-testid="mesaj-clip" data-status={clip.status}>
      {clip.status === 'awaiting_script' ? t('ma.clip.awaiting_script', { seconds: SCRIPT_WAIT_MS / 1000 }) : t(clip.status === 'queued' ? 'ma.clip.queued' : 'ma.clip.processing')}
    </Notice>
  )
}
