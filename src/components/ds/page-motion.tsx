'use client'

import { useEffect, type ReactNode } from 'react'

/**
 * The page transition: a quick cross-fade with a few px of rise (ds.css .ds-page). The first load also staggers the cards
 * (.ds-stagger); once the page has settled the document is marked data-booted and later navigations only cross-fade.
 */
export function PageMotion({ children }: { children: ReactNode }) {
  useEffect(() => {
    const t = window.setTimeout(() => document.documentElement.setAttribute('data-booted', ''), 900)
    return () => window.clearTimeout(t)
  }, [])
  return <div className="ds-page flex flex-1 flex-col">{children}</div>
}
