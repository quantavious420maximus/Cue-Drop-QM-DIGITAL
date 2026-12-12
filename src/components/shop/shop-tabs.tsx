'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface ShopTab {
  /** The id of the panel, also the address fragment that opens it (`#bilete`, `#cazare`). */
  id: string
  label: string
  panel: ReactNode
}

/**
 * The segmented switch above the cards (their "5-DAY / CAMPING"): one section of the shop at a time, a real tab list (arrows move between
 * the tabs). A link to `#cazare` opens that tab. Every panel is rendered by the server; the hidden one only waits.
 */
export function ShopTabs({ label, tabs }: { label: string; tabs: ShopTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? '')
  const base = useId()
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const open = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1))
      if (tabs.some((t) => t.id === hash)) setActive(hash)
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [tabs])
  if (tabs.length < 2) return <>{tabs[0]?.panel}</>
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = tabs.findIndex((t) => t.id === active)
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null
    if (next === null) return
    e.preventDefault()
    const to = tabs[(next + tabs.length) % tabs.length]
    setActive(to.id)
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${to.id}"]`)?.focus()
  }
  return (
    <>
      <div ref={list} role="tablist" aria-label={label} className="bp-seg">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${base}-${t.id}`}
            data-tab={t.id}
            aria-selected={active === t.id}
            aria-controls={`${base}-${t.id}-panel`}
            tabIndex={active === t.id ? 0 : -1}
            className="bp-seg-item"
            onClick={() => setActive(t.id)}
            onKeyDown={onKey}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${base}-${t.id}-panel`} aria-labelledby={`${base}-${t.id}`} hidden={active !== t.id} className="bp-panel">
          {t.panel}
        </div>
      ))}
    </>
  )
}
