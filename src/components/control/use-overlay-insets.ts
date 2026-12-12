'use client'

import { useEffect, type RefObject } from 'react'

/** The custom properties the map's own overlays (breadcrumb, controls, QM, drawers, compass) use to stay clear of the room's panels. */
const PROPS = ['--ov-top', '--ov-bottom', '--ov-right'] as const

/**
 * In full screen the room's header, numbers, time band and „Ce cere atenție” float over the map. This measures how much of the map each
 * takes (the top stack's height, the bottom stack's height, the right panel's width) and writes it on the room as `--ov-top`,
 * `--ov-bottom` and `--ov-right`, so the controls of the map, QM and the drawers sit in the free part instead of under a panel. It follows
 * the panels as they fold, open and change size. Out of full screen the properties are removed and every overlay falls back to its own margin.
 */
export function useOverlayInsets(room: RefObject<HTMLElement | null>, full: boolean): void {
  useEffect(() => {
    const el = room.current
    if (!el) return
    if (!full) {
      for (const p of PROPS) el.style.removeProperty(p)
      return
    }
    const parts = ['.room-top', '.room-bottom', 'aside.attention'].map((sel) => el.querySelector<HTMLElement>(sel))
    const measure = () => {
      const r = el.getBoundingClientRect()
      const [top, bottom, right] = parts
      const t = top ? Math.max(0, top.getBoundingClientRect().bottom - r.top) : 0
      const b = bottom ? Math.max(0, r.bottom - bottom.getBoundingClientRect().top) : 0
      const side = right ? Math.max(0, r.right - right.getBoundingClientRect().left) : 0
      el.style.setProperty('--ov-top', `${Math.round(t)}px`)
      el.style.setProperty('--ov-bottom', `${Math.round(b)}px`)
      el.style.setProperty('--ov-right', `${Math.round(side)}px`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    for (const p of parts) if (p) ro.observe(p)
    return () => {
      ro.disconnect()
      for (const p of PROPS) el.style.removeProperty(p)
    }
  }, [room, full])
}
