'use client'

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { LinkTabs } from './page'
import { Tabs } from './segmented'

export interface TabSection {
  /** The id of the section's heading: the address `#id` opens it. */
  id: string
  /** The name in the jump links of a wide screen. */
  label: string
  /** The short name on the tab of a phone. */
  short: string
  /** The section, heading included (the heading carries `id`). */
  body: ReactNode
  className?: string
  testId?: string
}

/** The width under which the console has a tab bar instead of a sidebar (ds.css uses the same number). */
const PHONE = '(max-width: 767.98px)'
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/**
 * The sections of a long page. On a wide screen they stand one under the other, with jump links above them. On a phone the same sections are
 * tabs: one is on the screen at a time, the others stay mounted (what runs in them keeps running) but out of view. The first paint is decided
 * by ds.css from `data-active`, so nothing jumps before the script wakes up; the script only moves the choice and names the roles.
 */
export function SectionTabs({ label, sections, always }: { label: string; sections: TabSection[]; /** Tabs at every width, not only on a phone: one section on the screen at a time. For a page whose sections are separate jobs. */ always?: boolean }) {
  const uid = useId()
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false)
  const phone = narrow || always === true
  const [tab, setTab] = useState(sections[0].id)
  const ids = useRef(sections.map((s) => s.id))
  const tabId = (id: string) => `${uid}tab-${id}`
  const panelId = (id: string) => `${uid}sectiune-${id}`

  // an address that names a section opens it, on arrival and when a link on the page points at it
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (ids.current.includes(id)) setTab(id)
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  return (
    <div className="ds-tabsect" data-always={always ? '' : undefined}>
      <div className="ds-tabsect-links">
        <LinkTabs label={label} items={sections.map((s) => ({ href: `#${s.id}`, label: s.label }))} />
      </div>
      <Tabs label={label} value={tab} onChange={setTab} className="ds-tabsect-tabs ds-seg-scroll" idOf={(id) => ({ tab: tabId(id), panel: panelId(id) })} options={sections.map((s) => ({ id: s.id, label: always && !narrow ? s.label : s.short }))} />
      {sections.map((s) => (
        <section
          key={s.id}
          id={panelId(s.id)}
          role={phone ? 'tabpanel' : undefined}
          aria-labelledby={phone ? tabId(s.id) : s.id}
          data-active={s.id === tab ? '' : undefined}
          data-testid={s.testId}
          className={s.className}
        >
          {s.body}
        </section>
      ))}
    </div>
  )
}
