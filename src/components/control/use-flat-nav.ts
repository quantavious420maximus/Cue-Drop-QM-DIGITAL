'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { boxString, flatStep, panBox, unitsPerPixel, zoomBox, type Box } from '../harta/flat-view'
import { wheelStep, wheelZooms } from './map-screen'
import type { PanKeys } from '../harta3d/camera'

/** A press that moves farther than this many pixels is a drag, not a click. */
const DRAG_PX = 4
/** One step of the + and - keys and buttons. */
const ZOOM_STEP = 1.4
/** How long after the last move React is told where the view ended up. */
const COMMIT_MS = 160

export interface FlatNavOptions {
  /** The flat map is the one on screen. */
  enabled: boolean
  /** The part of the sheet that is on screen now (the eased box, or the one the person made). Read when a move starts, never in render. */
  shown(): Box
  /** The box of the whole ground shaped like the window: the limits of every move. */
  whole(): Box
  /** The arrows held (shared with the 3D camera and the on-screen pad). */
  keys: PanKeys
  /** Whether a plain wheel zooms (the map has the focus, or is in full screen). */
  wheel(): boolean
}

export interface FlatNav {
  /** The box the person moved to, or null while the page is framing the map (a zone, the whole festival). */
  box: Box | null
  /** Back to the page's own framing. */
  reset(): void
  zoom(dir: 1 | -1): void
  /** A direction went down: starts the loop that moves the box while a key is held. */
  start(): void
  /** The callback ref of the element the map is drawn in. */
  attach(el: HTMLDivElement | null): void
  bind: {
    onPointerDown(e: PointerEvent<HTMLDivElement>): void
    onPointerMove(e: PointerEvent<HTMLDivElement>): void
    onPointerUp(e: PointerEvent<HTMLDivElement>): void
    onPointerCancel(e: PointerEvent<HTMLDivElement>): void
    onClickCapture(e: MouseEvent<HTMLDivElement>): void
    onDoubleClick(e: MouseEvent<HTMLDivElement>): void
  }
}

/**
 * Pan and zoom of the flat map: a drag with the mouse or a finger, a pinch, the wheel (when the map has the focus or is in full screen),
 * a double click on the empty ground, and the arrows held. All of it moves one box in layout units (`flat-view.ts` keeps it inside the
 * limits); the map draws that box as its `viewBox`. A drag that ends over a zone or a place does not open it.
 */
export function useFlatNav({ enabled, shown, whole, keys, wheel }: FlatNavOptions): FlatNav {
  const [box, setBox] = useState<Box | null>(null)
  const [el, attach] = useState<HTMLDivElement | null>(null)
  const live = useRef({ box: null as Box | null, enabled, wheel })
  useEffect(() => {
    live.current.enabled = enabled
    live.current.wheel = wheel
  })
  const base = (): Box => live.current.box ?? shown()
  const limits = (): Box => whole()
  // a move writes the sheet's `viewBox` straight onto the SVG (a drag or a held arrow is sixty writes a second, and drawing the whole map again for each would not keep up),
  // and tells React where it ended up a moment after the last one, so the next render agrees with what is on screen
  const commit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(commit.current), [])
  const apply = useCallback((next: Box) => {
    live.current.box = next
    el?.querySelector('svg')?.setAttribute('viewBox', boxString(next))
    clearTimeout(commit.current)
    commit.current = setTimeout(() => setBox(live.current.box), COMMIT_MS)
  }, [el])
  const reset = useCallback(() => {
    clearTimeout(commit.current)
    live.current.box = null
    setBox(null)
  }, [])

  const size = (): { w: number; h: number } => {
    const r = el?.getBoundingClientRect()
    return { w: r?.width ?? 1, h: r?.height ?? 1 }
  }
  const fraction = (clientX: number, clientY: number): { fx: number; fy: number } => {
    const r = el?.getBoundingClientRect()
    if (!r || r.width === 0 || r.height === 0) return { fx: 0.5, fy: 0.5 }
    // the sheet is fitted in the window: the box covers it all, so the shares are of the window
    return { fx: Math.min(1, Math.max(0, (clientX - r.left) / r.width)), fy: Math.min(1, Math.max(0, (clientY - r.top) / r.height)) }
  }
  const zoomAt = useCallback((factor: number, anchor?: { fx: number; fy: number }) => apply(zoomBox(base(), factor, limits(), anchor)), [apply]) // eslint-disable-line react-hooks/exhaustive-deps

  // the wheel needs a handler that may cancel it, which React's own cannot
  useEffect(() => {
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!live.current.enabled || !wheelZooms({ ctrl: e.ctrlKey, meta: e.metaKey, focused: live.current.wheel(), full: false })) return
      e.preventDefault()
      // the same step as the 3D map: about 11 percent a notch, a pinch proportional to the gesture
      const k = Math.exp(-wheelStep(e.deltaY, e.ctrlKey || e.metaKey))
      zoomAt(k, fraction(e.clientX, e.clientY))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [el, zoomAt]) // eslint-disable-line react-hooks/exhaustive-deps

  // the arrows held move the box a frame at a time, only while one is down
  const frame = useRef<{ id: number; at: number }>({ id: 0, at: 0 })
  const start = useCallback(() => {
    if (frame.current.id !== 0) return
    frame.current.at = -1
    const tick = (now: number) => {
      // the first frame of a press counts as a frame of the screen's rhythm, so even a tap moves the map
      const dt = frame.current.at < 0 ? 1 / 60 : (now - frame.current.at) / 1000
      frame.current.at = now
      if (!live.current.enabled || !(keys.left || keys.right || keys.up || keys.down)) {
        frame.current.id = 0
        return
      }
      const b = base()
      const s = flatStep(keys, b, dt)
      if (s.dx !== 0 || s.dy !== 0) apply(panBox(b, s.dx, s.dy, limits()))
      frame.current.id = requestAnimationFrame(tick)
    }
    frame.current.id = requestAnimationFrame(tick)
  }, [keys, apply]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(frame.current.id), [])

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef({ moved: false, captured: false, pinch: 0, suppress: false })
  const bind: FlatNav['bind'] = {
    onPointerDown(e) {
      if (!live.current.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      gesture.current = { moved: false, captured: false, pinch: 0, suppress: false }
    },
    onPointerMove(e) {
      const p = pointers.current.get(e.pointerId)
      if (!p || !live.current.enabled) return
      const g = gesture.current
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()]
        const before = Math.hypot(a.x - b.x, a.y - b.y)
        p.x = e.clientX
        p.y = e.clientY
        const [c, d] = [...pointers.current.values()]
        const after = Math.hypot(c.x - d.x, c.y - d.y)
        g.moved = true
        if (before > 0 && after > 0) zoomAt(after / before, fraction((c.x + d.x) / 2, (c.y + d.y) / 2))
        return
      }
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (!g.moved && Math.hypot(dx, dy) < DRAG_PX) return
      if (!g.captured) {
        g.captured = true
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      g.moved = true
      p.x = e.clientX
      p.y = e.clientY
      const { w, h } = size()
      const b = base()
      const u = unitsPerPixel(b, w, h)
      apply(panBox(b, -dx * u, -dy * u, limits()))
    },
    onPointerUp(e) {
      pointers.current.delete(e.pointerId)
      if (pointers.current.size === 0) {
        gesture.current.suppress = gesture.current.moved
        // the click that follows a drag is the drag's: it is dropped (see onClickCapture) and the flag is cleared when the next press starts
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
      }
    },
    onPointerCancel(e) {
      pointers.current.delete(e.pointerId)
    },
    onClickCapture(e) {
      if (gesture.current.suppress) {
        gesture.current.suppress = false
        e.stopPropagation()
        e.preventDefault()
      }
    },
    onDoubleClick(e) {
      if (!live.current.enabled) return
      const t = e.target as Element
      if (t.closest('[data-work-point],[data-zone-shape],a,button')) return
      zoomAt(2, fraction(e.clientX, e.clientY))
    },
  }
  return { box, reset, zoom: (dir) => zoomAt(dir > 0 ? ZOOM_STEP : 1 / ZOOM_STEP), start, attach, bind }
}

export { boxString }
