'use client'

import './tour.css'
import { usePathname, useRouter } from 'next/navigation'
import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AUTO_SECONDS, bodyKeyOf, clampStep, hrefOf, isSkipped, nextIndex, pickDock, prevIndex, progressOf, STEPS, type Dock, type Rect } from '../../domain/tour/steps'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'
import { SCREEN_FULL, SCREEN_PARAM } from '../control/map-screen'
import { consumeMove, tourStore, useTour } from './tour-store'

const FIND_FOR_MS = 4000
const typing = (t: EventTarget | null): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null => {
  const el = t as HTMLElement | null
  return el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) ? (el as HTMLInputElement) : el?.isContentEditable ? (el as unknown as HTMLInputElement) : null
}

/** The first element of the step that is on the screen. */
function findTarget(names: readonly string[]): HTMLElement | null {
  for (const n of names) {
    const el = document.querySelector<HTMLElement>(`[data-tour="${n}"]`)
    if (el && el.getBoundingClientRect().width > 0) return el
  }
  return null
}

/** The rectangles of what the card must not cover: the map's own controls and breadcrumb, marked `data-tour-avoid` (with `children`, the rectangles of the children, since the container spans the map). */
function avoidRects(): Rect[] {
  const out: Rect[] = []
  const add = (r: DOMRect) => {
    if (r.width > 0 && r.height > 0) out.push({ left: r.left, top: r.top, width: r.width, height: r.height })
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-tour-avoid]')) {
    if (el.dataset.tourAvoid === 'children') for (const c of Array.from(el.children)) add(c.getBoundingClientRect())
    else add(el.getBoundingClientRect())
  }
  return out
}

const subscribeFullscreen = (notify: () => void): (() => void) => {
  document.addEventListener('fullscreenchange', notify)
  return () => document.removeEventListener('fullscreenchange', notify)
}
/** Where the card lives: in the browser's full screen only that element's subtree is shown, so the card goes inside it; otherwise the page. Null on the server. */
const useHost = (): HTMLElement | null => useSyncExternalStore(subscribeFullscreen, () => (document.fullscreenElement as HTMLElement | null) ?? document.body, () => null)

/** Starts the guided tour from a button. Put it where the presenter is: Regie and the top bar of Event Control. */
export function TourStartButton({ className = '', primary }: { className?: string; /** The one main action of the page it stands on (the start page). */ primary?: boolean }) {
  const { t } = useT()
  return (
    <Button size={primary ? 'md' : 'sm'} variant={primary ? 'primary' : 'secondary'} className={className} onClick={() => tourStore.start()} title={t('tour.start.hint')} data-testid="tour-start">
      {t('tour.start')}
    </Button>
  )
}

/**
 * The walk itself: a ring on the element a step points at and a card with the words, docked in the corner that does not cover it.
 * Each step takes the page to the right place by itself; if the element is not there the card says so and the walk goes on. Mounted once
 * in the root layout, so it survives a change of page. It only reads the page: it never clicks, types or sends anything.
 */
export function Tour() {
  const active = useTour()
  const host = useHost()
  return active && host ? createPortal(<TourCard key="card" step={clampStep(active.step)} auto={active.auto} visit={active.visit} />, host) : null
}

function TourCard({ step: index, auto, visit }: { step: number; auto: boolean; visit: number }) {
  const { t } = useT()
  const router = useRouter()
  const pathname = usePathname()
  const step = STEPS[index]
  const ring = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLElement>(null)
  const [dock, setDock] = useState<Dock>('bottom-left')
  const [found, setFound] = useState<'looking' | 'yes' | 'no'>('looking')
  const [liveFeed, setLiveFeed] = useState<boolean | null>(null)
  const [empty, setEmpty] = useState(false)
  const [done, setDone] = useState(false)
  const skipped = isSkipped(step, { liveFeed: liveFeed === true })
  const { at, of } = progressOf(index)
  const next = nextIndex(index)
  const prev = prevIndex(index)

  // 1. go to the place of the step: inside Event Control only the level changes (the room follows the address), elsewhere a page change
  useEffect(() => {
    if (!consumeMove()) return
    // inside Event Control the walk keeps the map on the whole screen if that is where it started
    const plain = hrefOf(step.where)
    const keepFull = step.where.path === '/control' && document.querySelector('.control-room[data-full="true"]') !== null
    const href = keepFull ? `${plain}${plain.includes('?') ? '&' : '?'}${SCREEN_PARAM}=${SCREEN_FULL}` : plain
    const here = window.location.pathname + window.location.search
    if (here === href) return
    if (window.location.pathname === step.where.path) {
      window.history.pushState(null, '', href)
      window.dispatchEvent(new PopStateEvent('popstate'))
    } else {
      router.push(href)
    }
    // a visit, not the path, decides: stepping back to the same place must move again
  }, [step, visit, router])

  // 2. the demo emitter: only read, to know whether the Live step can show anything
  useEffect(() => {
    if (step.needs !== 'live-feed') return
    let alive = true
    void fetch('/api/regie/emitator', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'status' }), cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ emitter?: { running?: boolean } }>) : null))
      .then((body) => alive && setLiveFeed(body?.emitter?.running === true))
      .catch(() => alive && setLiveFeed(false))
    return () => {
      alive = false
    }
  }, [step, visit])

  // 3. find the element, then keep the ring on it (moved with the style, never with state on a frame)
  useEffect(() => {
    let alive = true
    let el: HTMLElement | null = null
    const started = Date.now()
    const place = () => {
      const r = ring.current
      if (!r) return
      if (!el || !el.isConnected) {
        r.dataset.on = 'false'
        return
      }
      const b = el.getBoundingClientRect()
      const pad = 4
      Object.assign(r.style, { top: `${b.top - pad}px`, left: `${b.left - pad}px`, width: `${b.width + pad * 2}px`, height: `${b.height + pad * 2}px` })
      r.dataset.on = b.width > 0 && b.bottom > 0 && b.top < window.innerHeight ? 'true' : 'false'
      const c = card.current
      if (c) {
        const cb = c.getBoundingClientRect()
        // on the full-screen map the sidebar is covered, so there is no inset; the map's controls and breadcrumb are kept clear
        const covered = document.querySelector('.control-room[data-full="true"]') !== null
        const next = pickDock({ left: b.left, top: b.top, width: b.width, height: b.height }, { width: window.innerWidth, height: window.innerHeight }, { width: cb.width, height: cb.height }, 16, 40, covered ? 0 : (document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')?.getBoundingClientRect().width ?? 0), avoidRects())
        setDock((d) => (d === next ? d : next))
      }
    }
    const timer = setInterval(() => {
      if (!alive) return
      if (skipped) {
        el = null
        setFound('no')
        place()
        return
      }
      if (!el || !el.isConnected) {
        el = findTarget(step.targets)
        if (el) {
          setFound('yes')
          const b = el.getBoundingClientRect()
          if (b.top < 0 || b.bottom > window.innerHeight) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        } else if (Date.now() - started > FIND_FOR_MS) setFound('no')
      }
      // the element may say it has nothing to show yet: the card then says so too, instead of describing what is not there
      setEmpty(el?.closest('[data-tour-empty="true"]') != null)
      // or that what the step is about has already happened (the only clip was approved): the card then says to go on
      setDone(el?.closest('[data-tour-done="true"]') != null)
      place()
    }, 200)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [step, visit, pathname, skipped])

  const go = useCallback((to: number | null) => {
    if (to === null) tourStore.stop()
    else tourStore.go(to)
  }, [])

  // 4. arrow keys and Escape (before the screen's own Escape: while the tour runs it is the tour's)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const field = typing(e.target)
      if (e.key === 'Escape') {
        if (field && field.tagName !== 'INPUT') return
        e.stopPropagation()
        tourStore.stop()
        return
      }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      // in a text field the arrows are the field's, except at its edge where they would do nothing
      if (field) {
        const v = 'value' in field ? String(field.value) : ''
        const atEnd = field.tagName === 'INPUT' && (field as HTMLInputElement).selectionStart === v.length
        if (e.key === 'ArrowRight' ? !(atEnd && v.length === 0) : v.length > 0) return
      }
      e.preventDefault()
      go(e.key === 'ArrowRight' ? next : prev)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [go, next, prev])

  // 5. automatic advance, when asked for
  useEffect(() => {
    if (!auto) return
    const timer = setTimeout(() => (next === null ? tourStore.stop() : tourStore.go(next)), AUTO_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [auto, next, index, visit])

  const body = t(bodyKeyOf(step, { skipped, empty, done }))
  return (
    <>
      <div ref={ring} className="tour-ring" data-on="false" aria-hidden="true" data-testid="tour-ring" />
      <section ref={card} className="tour-card ds-card" data-dock={dock} role="region" aria-label={t('tour.region')} data-testid="tour-card" data-step={step.id}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="ds-body tabular-nums" data-testid="tour-progress">{t('tour.progress', { at, of })}</span>
          <span className="ds-body">{t('tour.keys')}</span>
        </div>
        <div className="tour-bar" aria-hidden="true"><span style={{ transform: `scaleX(${at / of})` }} /></div>
        <p className="ds-eyebrow" data-testid="tour-part" data-part={step.part}>{t(`tour.part.${step.part}`)}</p>
        <h2 className="ds-title text-headline" aria-live="polite">{t(step.title)}</h2>
        <p className="ds-subtitle tour-note">{body}</p>
        {found === 'no' && !skipped && <p className="ds-body tour-warn" role="status" data-testid="tour-missing">{t(step.missing)}</p>}
        <p className="ds-body">{t('tour.noWrite')}</p>
        <div className="tour-foot">
          <label className="tour-auto ds-body" title={t('tour.auto.hint')}>
            <input type="checkbox" checked={auto} onChange={(e) => tourStore.setAuto(e.target.checked)} />
            {t('tour.auto')}
          </label>
          <span className="ml-auto flex gap-1.5">
            <Button size="sm" variant="quiet" onClick={() => tourStore.stop()} data-testid="tour-stop">{t('tour.stop')}</Button>
            <Button size="sm" variant="secondary" onClick={() => go(prev)} disabled={prev === null} data-testid="tour-back">{t('tour.back')}</Button>
            <Button size="sm" onClick={() => go(next)} data-testid="tour-next">{next === null ? t('tour.finish') : t('tour.next')}</Button>
          </span>
        </div>
      </section>
    </>
  )
}
