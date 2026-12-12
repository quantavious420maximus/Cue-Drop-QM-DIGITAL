'use client'

import { useEffect, useRef, useState } from 'react'
import type { Concept, StyleId } from '../../domain/jackpot/types'
import { useT } from '../../lib/i18n/client'
import { drawFrame, H, POSTER_TIME, readPalette, timeline, W, type Meta, type Palette } from './render'

const WIDTH = 360
const HEIGHT = WIDTH * (H / W)

/** One clip plays at a time: starting one stops the one before. */
let playing: { id: string; stop: () => void } | null = null

/**
 * A clip drawn on a `<canvas>` in a phone-shaped frame. It plays on hover (a mouse) or on tap/Enter, one at a time, and it stops when it leaves the
 * screen or the tab. At rest it shows the still of the hook. Under reduced motion hovering does not play it; a tap still does.
 */
export function JackpotPhone({ id, concept, style, meta, guides = false, className = '' }: { id: string; concept: Pick<Concept, 'hook' | 'beats'>; style: StyleId; meta: Meta; guides?: boolean; className?: string }) {
  const { t } = useT()
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLButtonElement>(null)
  const palette = useRef<Palette | null>(null)
  const raf = useRef(0)
  const [on, setOn] = useState(false)
  const lastPointer = useRef('')
  const latest = useRef({ concept, style, meta, guides })
  useEffect(() => {
    latest.current = { concept, style, meta, guides }
  })

  const paint = (t: number) => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    palette.current ??= readPalette()
    ctx.setTransform(WIDTH / W, 0, 0, WIDTH / W, 0, 0)
    const l = latest.current
    drawFrame(ctx, l.concept, l.style, l.meta, palette.current, t, { guides: l.guides })
  }

  // the still of the hook, redrawn when the text or the look changes
  useEffect(() => {
    if (!on) paint(POSTER_TIME)
  }, [concept, style, meta, guides, on])

  useEffect(() => {
    if (!on) return
    const me = { id, stop: () => setOn(false) }
    if (playing && playing.id !== id) playing.stop()
    playing = me
    const t0 = performance.now()
    const loop = (now: number) => {
      const total = timeline(latest.current.concept).total
      paint(((now - t0) / 1000) % total)
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf.current)
      if (playing === me) playing = null
    }
  }, [on, id])

  // off screen or in a hidden tab: stop
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e && !e.isIntersecting) setOn(false)
    })
    io.observe(el)
    const hidden = () => {
      if (document.hidden) setOn(false)
    }
    document.addEventListener('visibilitychange', hidden)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])

  const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <button
      ref={wrap}
      type="button"
      className={`jackpot-phone ${className}`}
      aria-label={t('pg.jp.preview', { hook: concept.hook, act: t(on ? 'pg.jp.stop' : 'pg.jp.play') })}
      aria-pressed={on}
      data-playing={on ? 'true' : 'false'}
      onKeyDown={() => {
        lastPointer.current = 'key'
      }}
      onPointerDown={(e) => {
        lastPointer.current = e.pointerType
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && !calm()) setOn(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setOn(false)
      }}
      onClick={() => {
        // a mouse plays while it hovers; a tap, a key press or a click under reduced motion toggles
        if (lastPointer.current === 'mouse' && !calm()) return
        setOn((v) => !v)
      }}
    >
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="jackpot-canvas" />
      <span className="jackpot-notch" aria-hidden="true" />
    </button>
  )
}
