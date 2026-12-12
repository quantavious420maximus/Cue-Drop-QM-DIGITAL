'use client'

import './titanium-b.css'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Tabs } from '../ds/segmented'

export interface CalmTab {
  id: string
  label: string
  /** How many rows wait in the tab; shown beside its name when it is not zero. */
  count?: number
  body: ReactNode
  testId?: string
}

/**
 * The secondary sections of a page, one at a time. Every panel stays mounted (a form keeps what was typed), only the chosen one is in view.
 * An address that names a tab, or anything inside one (`#invitatii`), opens it.
 */
export function CalmTabs({ label, tabs, initial }: { label: string; tabs: CalmTab[]; initial?: string }) {
  const uid = useId()
  const [tab, setTab] = useState(tabs.some((t) => t.id === initial) ? (initial as string) : tabs[0].id)
  const box = useRef<HTMLDivElement>(null)
  const ids = useRef(tabs.map((t) => t.id))
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (id === '') return
      const own = ids.current.includes(id) ? id : (document.getElementById(id)?.closest<HTMLElement>('[data-calm-panel]')?.dataset.calmPanel ?? '')
      if (!ids.current.includes(own) || !box.current?.querySelector(`[data-calm-panel="${own}"]`)) return
      setTab(own)
      requestAnimationFrame(() => (document.getElementById(id) ?? box.current)?.scrollIntoView({ block: 'start' }))
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])
  const tabId = (id: string) => `${uid}tab-${id}`
  const panelId = (id: string) => `${uid}panou-${id}`
  // one section is not a choice: it stands as it is
  if (tabs.length === 1) return <div className="tb-tabs-panel" data-testid={tabs[0].testId}>{tabs[0].body}</div>
  return (
    <div className="tb-tabs" ref={box}>
      <Tabs
        label={label}
        value={tab}
        onChange={id => {
          setTab(id)
          // If the last jump targeted this tab group, keep its address in sync with a manual tab change.
          const hash = window.location.hash.slice(1)
          if (ids.current.includes(hash)) window.history.replaceState(window.history.state, '', '#' + id)
        }}
        className="tb-tabs-list ds-seg-scroll"
        idOf={(id) => ({ tab: tabId(id), panel: panelId(id) })}
        options={tabs.map((t) => ({ id: t.id, label: t.count ? <>{t.label} <span className="tb-tabs-count">{t.count}</span></> : t.label, props: { 'data-testid': `tab-${t.id}` } }))}
      />
      {tabs.map((t) => (
        <div key={t.id} id={panelId(t.id)} role="tabpanel" aria-labelledby={tabId(t.id)} data-calm-panel={t.id} data-testid={t.testId} hidden={t.id !== tab} className="tb-tabs-panel">
          {t.body}
        </div>
      ))}
    </div>
  )
}
