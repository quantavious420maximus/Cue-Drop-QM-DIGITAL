'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** The place in the top bar of the console that takes the trail of a page (see shell/shell-topbar.tsx). */
export const CRUMB_SLOT = 'data-crumb-slot'

const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}
/** The slot of the bar, when there is a bar and it is on screen (a phone and a pane of the wall have none). */
const slot = (): Element | null => {
  const el = document.querySelector(`[${CRUMB_SLOT}]`)
  return el && el.parentElement && el.parentElement.getClientRects().length > 0 ? el : null
}

/**
 * One breadcrumb on a page: inside the console the trail of a page is shown in the top bar, in place of the bar's own „where you are”;
 * anywhere else (a public page, a phone, a pane) it stays where the page put it, above the title. The server renders it in the page, so
 * nothing is lost without scripts; the stylesheet keeps that copy out of sight under a bar, so nothing jumps when the bar takes it.
 */
export function CrumbSlot({ children }: { children: ReactNode }) {
  const target = useSyncExternalStore(subscribe, slot, () => null)
  return target ? createPortal(children, target) : children
}
