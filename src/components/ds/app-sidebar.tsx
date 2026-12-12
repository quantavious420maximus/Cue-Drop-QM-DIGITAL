'use client'

import { OrbitBrand } from '../orbit/brand'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { activeSection, navLabel } from '../../lib/nav'
import type { NavGroup, NavItem } from '../../lib/nav'
import { LangSwitch } from '../lang-switch'
import { Sheet, SheetHead } from './sheet'
import { useModalFocus } from './use-modal-focus'

const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Line icons drawn for this app (24 grid, 1.6 stroke), one per section. */
const ICONS: Record<string, ReactNode> = {
  harta: <path {...p} d="M9 4 3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7 9 4Zm0 0v13m6-10v13" />,
  'ce-arde-azi': <path {...p} d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.6 1 2.4 2 2.4C11.4 9 11 6 12 3Z" />,
  juridic: <path {...p} d="M12 4v15M6 19h12M5 8h14M5 8l-2 6a3 3 0 0 0 6 0L7 8m10 0-2 6a3 3 0 0 0 6 0l-2-6" />,
  suport: <path {...p} d="M5 14v-2a7 7 0 0 1 14 0v2M5 14h2.5v4H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Zm14 0h-2.5v4H19a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1Zm-2 4c0 1.5-2 2-5 2" />,
  clipuri: <path {...p} d="M4 7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm12 3 4-2.5v9L16 14" />,
  recomandari: <path {...p} d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7L12 4Z" />,
  'anti-frauda': <path {...p} d="M12 3.5 5 6v5.5c0 4.2 2.8 7 7 9 4.2-2 7-4.800 7-9V6l-7-2.500Zm-3 8.500 2.200 2.200L15.500 10" />,
  logistica: <path {...p} d="M3.500 7.500 12 4l8.500 3.500v9L12 20l-8.500-3.500v-9ZM12 12v8m0-8L3.500 7.500M12 12l8.500-4.500" />,
  lansare: <path {...p} d="M5 19c.5-3 1.500-4.500 3-6m-1-3c2-4 6-6 11-6 0 5-2 9-6 11l-3.500-1.500M14.500 9.500h.01M5 19c2-.2 3.500-1 4.500-2.500" />,
  structura: <path {...p} d="M12 4v5m0 0H6v4m6-4h6v4M6 13v0m0 0a2 2 0 1 0 0 .01M18 13a2 2 0 1 0 0 .01M12 9a2 2 0 1 0 0-.01M6 15v2m12-2v2M4 19h4M16 19h4" />,
  oameni: <path {...p} d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.500 8c.4-3 2.700-4.500 5.500-4.500s5.100 1.500 5.500 4.500M17 8v6m3-3h-6" />,
  acreditari: <path {...p} d="M7 3.500h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Zm2.500 0V6h5V3.500M12 12a2 2 0 1 0 0-.01M8.500 17c.3-1.800 1.700-2.800 3.500-2.800s3.200 1 3.500 2.800" />,
  evenimente: <path {...p} d="M5 6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6Zm0 4h14M9 3v4m6-4v4M12 13v4m-2-2h4" />,
  poarta: <path {...p} d="M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6M12 4v3" />,
  decizii: <path {...p} d="M7 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm2 5h6m-6 4h6m-6 4h3" />,
  financiar: <path {...p} d="M4 18V9m5 9V6m5 12v-7m5 7V4M3 19.500h18" />,
  mesaje: <path {...p} d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.500V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  studio: <path {...p} d="M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Zm-6 7a6 6 0 0 0 12 0m-6 6v3m-3 0h6" />,
  regie: <path {...p} d="M4 6h16v10H4V6Zm5 14h6m-3-4v4" />,
  qr: <path {...p} d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h2v2h-2v-2Zm4 0h2v2h-2m-4 2v4m4-2v2h2" />,
  echipa: <path {...p} d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.500 8c.4-3 2.700-4.500 5.500-4.500s5.100 1.500 5.500 4.500M16 5.200a3 3 0 0 1 0 5.600M17.500 14.700c1.700.6 2.800 2 3 4.300" />,
  'frontrow-fan': <path {...p} d="M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z" />,
  frontrow: <path {...p} d="M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Zm10-2a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z" />,
  artisti: <path {...p} d="M15 5a3 3 0 0 0-6 0v6a3 3 0 0 0 6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8" />,
  'mesaj-artist': <path {...p} d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.500V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm5.500 3v5l4-2.500-4-2.500Z" />,
  integrare: <path {...p} d="M4 8h5a3 3 0 0 1 0 6H6m14-6h-5m5 6h-5a3 3 0 0 1 0-6h3M9 11h6" />,
  program: <path {...p} d="M5 6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6Zm0 4h14M9 3v4m6-4v4" />,
  jurnal: <path {...p} d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1Zm-1 14a2 2 0 0 1 2-2h11M12 7.5v4m0 2.5h.01" />,
  start: <path {...p} d="M12 3.5a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17Zm-2 5.200 5.500 3.300-5.500 3.300V8.700Z" />,
  venituri: <path {...p} d="M4 17l5-5 3.500 3.500L20 8m0 0h-4.500M20 8v4.500" />,
  parteneri: <path {...p} d="M8.500 15.500a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm7 0a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" />,
  raport: <path {...p} d="M7 3.500h7l4 4V20a.5.500 0 0 1-.5.500H7a.5.500 0 0 1-.5-.5V4a.5.500 0 0 1 .5-.5Zm7 0v4h4M9.500 17v-3m2.500 3v-5m2.500 5v-2" />,
  bucla: <path {...p} d="M5 12a7 7 0 0 1 12-4.900L19 9m0-4v4h-4m4 3a7 7 0 0 1-12 4.900L5 15m0 4v-4h4" />,
  creierul: <path {...p} d="M6 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-6 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 7h8M7 8.800l4 6.400m6-6.400-4 6.400" />,
  qm: <path {...p} d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-3 9.500c.8 1 1.800 1.500 3 1.500s2.200-.5 3-1.500M9.500 10h.01m4.990 0h.01" />,
  facturi: <path {...p} d="M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2ZM9 10h6m-6 4h4" />,
  bilete: <path {...p} d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5ZM15 5v2m0 4v2m0 4v2" />,
  assistant: <path {...p} d="M9 4c0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-7-8 4 0 7-3 7-8Zm10-2v6m-3-3h6m-3 11v5m-2.5-2.5h5" />,
  settings: <path {...p} d="M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z" />,
  prezentare: <path {...p} d="M3 4h18v13H3zM10 8l5 2.5-5 2.5zM12 17v4m-4 0h8" />,
  profil: <path {...p} d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0" />,
  more: <path {...p} d="M5 7h14M5 12h14M5 17h14" />,
}

/** The line icon of a menu entry, by its slug (the sidebar, the phone tab bar and the quick jump of the top bar draw the same one). */
export const NavIcon = ({ slug }: { slug: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONS[slug] ?? <circle cx="12" cy="12" r="3" {...p} />}</svg>
)

/**
 * The left navigation of the console: a translucent sidebar on wide screens. On a phone only its brand row stays at the top, and the
 * same links live in `MobileNav` (a tab bar at the bottom and a sheet with the groups).
 * The console links come in five groups (`NAV_GROUPS`), each folding under its heading; the section the address is in carries aria-current and its group is open.
 */
export function AppSidebar({ groups, tools = [], brand = 'Orbit Nibiru', event, user }: { groups: NavGroup[]; tools?: NavItem[]; brand?: string; event?: SidebarEvent; user?: SidebarUser }) {
  const pathname = usePathname()
  return <SidebarView groups={groups} tools={tools} brand={brand} event={event} user={user} active={activeSection([...groups.flatMap((g) => g.items), ...tools], pathname)?.index ?? null} />
}

/** The same sidebar with no section marked: what shows while the request data is still on its way (it does not read the address). */
export function SidebarPlaceholder({ groups, tools = [], brand = 'Orbit Nibiru' }: { groups: NavGroup[]; tools?: NavItem[]; brand?: string }) {
  return <SidebarView groups={groups} tools={tools} brand={brand} active={-1} />
}

/** The event this session works in, as the shell read it from the store: its name, the line under it, and the list of events when the session may open it. */
export interface SidebarEvent { name: string; detail: string; href: string | null }
/** Who is signed in, from the session: the name of the role and the honest note under it. */
export interface SidebarUser { role: string; note: string }

const initials = (name: string): string => name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path {...p} d="m6 9 6 6 6-6" />
  </svg>
)

const groupIcon = { acum: 'harta', oameni: 'echipa', bani: 'financiar', vanzari: 'bilete', fani: 'clipuri' }

function GroupList({ groups, tools, active, ids, close }: { groups: NavGroup[]; tools: NavItem[]; active: number | null; ids: 'nav' | 'mnav'; close?: () => void }) {
  const { t, lang } = useT()
  const flat = groups.flatMap(g => g.items)
  const current = active === null ? undefined : flat[active]
  const overview = ids === 'nav'
  const en = lang === 'en'
  const label = (n: NavItem) => overview && n.slug === 'harta' ? (en ? 'Overview' : 'Ansamblu')
    : overview && n.slug === 'ce-arde-azi' ? (en ? 'Incidents' : 'Incidente') : navLabel(n, lang)
  const hints: Record<string, string> = en
    ? { harta: 'Monitor the whole festival', 'ce-arde-azi': 'Review and resolve incidents', mesaje: 'Contact teams and attendees', oameni: 'Staff, credentials, stages and stock', bani: 'Revenue, spending and budgets', vanzari: 'Tickets, orders and customer support', studio: 'Create campaigns and media with AI', frontrow: 'Manage the fan experience', clipuri: 'Browse festival clips' }
    : { harta: 'Urmărește întregul festival', 'ce-arde-azi': 'Verifică și rezolvă incidentele', mesaje: 'Comunică cu echipele și participanții', oameni: 'Personal, acreditări, scene și stocuri', bani: 'Venituri, cheltuieli și bugete', vanzari: 'Bilete, comenzi și suport pentru clienți', studio: 'Creează campanii și materiale cu AI', frontrow: 'Gestionează experiența fanilor', clipuri: 'Explorează clipurile de la festival' }
  const activeGroup = groups.find(g => current && g.items.includes(current))?.id ?? groups[0]?.id
  const [opened, setOpened] = useState<string | undefined>(activeGroup)
  const [seen, setSeen] = useState(activeGroup)
  if (seen !== activeGroup) {
    setSeen(activeGroup)
    setOpened(activeGroup)
  }
  const row = (n: NavItem, i: number) => (
    <li key={n.slug} data-item={n.slug} title={overview ? hints[n.slug] : undefined}>
      <Link href={n.href} prefetch={false} onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        close?.()
        if (n.slug === 'assistant' && window.location.pathname === '/control') {
          e.preventDefault()
          window.dispatchEvent(new Event('orbit:open-qm'))
        }
      }} className="ds-nav-item" data-hint={label(n)} aria-current={i === active ? 'page' : undefined} data-ready={n.ready ? undefined : 'false'}>
        <NavIcon slug={n.slug === 'evenimente' ? 'settings' : n.slug} />
        <span>{label(n)}</span>
      </Link>
    </li>
  )
  const starts = groups.map((_, i) => groups.slice(0, i).reduce((n, g) => n + g.items.length, 0))
  return (
    <>
      {groups.map((g, gi) => {
        const start = starts[gi]
        const simple = overview && (g.id === 'acum' || g.id === 'fani')
        const open = simple || opened === g.id
        const groupName = overview && g.id === 'vanzari' ? (en ? 'Tickets & sales' : 'Bilete și vânzări') : t(`nav.group.${g.id}` as Key)
        return (
          <div key={g.id} className="ds-sidebar-group" data-testid={`${ids}-group-${g.id}`} data-open={open}>
            {!simple && <button type="button" className="ds-sidebar-group-btn" data-group={g.id} title={overview ? hints[g.id] : undefined} data-hint={groupName} aria-expanded={open} aria-controls={`${ids}-list-${g.id}`} data-testid={`${ids}-group-btn-${g.id}`} onClick={() => setOpened(open ? undefined : g.id)}>
              <NavIcon slug={groupIcon[g.id]} />
              <span>{groupName}</span>
              <Chevron />
            </button>}
            <ul id={`${ids}-list-${g.id}`} className="ds-sidebar-list ds-sidebar-group-list" data-open={open}>
              {g.items.map((n, i) => row(n, start + i))}
            </ul>
          </div>
        )
      })}
      {tools.length > 0 && (
        <>
          <ul className="ds-sidebar-list ds-sidebar-utilities" aria-label={t('nav.tools')}>{tools.map((n, i) => row(n, flat.length + i))}</ul>
        </>
      )}
    </>
  )
}

function SidebarView({ groups, tools, brand, active, event, user }: { groups: NavGroup[]; tools: NavItem[]; brand: string; active: number | null; event?: SidebarEvent; user?: SidebarUser }) {
  const { t } = useT()
  const [expanded, setExpanded] = useState(true)
  const [hint, setHint] = useState<{ label: string; top: number } | null>(null)
  const rail = useRef<HTMLDivElement>(null)
  const toggleLabel = t(expanded ? 'nav.collapse' : 'nav.expand')
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'b' || e.repeat || e.altKey || e.shiftKey) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
      if (!rail.current?.querySelector<HTMLElement>('.ds-rail-toggle')?.offsetWidth) return
      e.preventDefault()
      setHint(null)
      setExpanded(value => !value)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  // Render the label outside the scrolling list so it can clear the rail's edge.
  function showHint(target: EventTarget) {
    const item = target instanceof Element ? target.closest<HTMLElement>('[data-hint]') : null
    if (!item?.dataset.hint || !rail.current || expanded) return setHint(null)
    const box = item.getBoundingClientRect()
    setHint({ label: item.dataset.hint, top: box.top + box.height / 2 - rail.current.getBoundingClientRect().top })
  }
  const eventBody = event && (
    <>
      <span className="ds-sidebar-event-mark" aria-hidden="true">{initials(event.name)}</span>
      <span className="ds-sidebar-event-text">
        <span className="ds-sidebar-event-name">{event.name}</span>
        <span className="ds-sidebar-event-detail">{event.detail}</span>
      </span>
    </>
  )
  return (
    <div className="ds-sidebar" data-testid="app-sidebar" ref={rail} data-compact={!expanded}
      onPointerOver={e => { if (e.pointerType === 'mouse') showHint(e.target) }}
      onPointerLeave={() => setHint(null)} onFocus={e => showHint(e.target)} onBlur={() => setHint(null)}
      onKeyDown={e => { if (e.key === 'Escape') setHint(null) }}>
      <div className="ds-rail-head">
        <div className="ds-sidebar-brand">
          {brand === 'Orbit Nibiru' ? <OrbitBrand responsive /> : brand}
        </div>
        <button type="button" className="ds-rail-toggle" aria-label={toggleLabel} aria-expanded={expanded}
          aria-keyshortcuts="Meta+B Control+B" data-hint={toggleLabel}
          onClick={() => { setHint(null); setExpanded(value => !value) }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect {...p} x="3" y="4" width="18" height="16" rx="4" /><path {...p} d="M10 4v16m4-10 2 2-2 2" /></svg>
        </button>
      </div>
      {hint && !expanded && <span className="ds-rail-hint" aria-hidden="true" style={{ top: hint.top }}>{hint.label}
        {hint.label === toggleLabel && <kbd>⌘B</kbd>}
      </span>}
      {event &&
        (event.href ? (
          <Link href={event.href} className="ds-sidebar-event" data-hint={event.name} data-testid="sidebar-event" aria-label={`${t('shell.event.label')}: ${event.name}. ${t('shell.event.open')}`}>
            {eventBody}
            <Chevron />
          </Link>
        ) : (
          <p className="ds-sidebar-event" data-hint={event.name} data-testid="sidebar-event" aria-label={`${t('shell.event.label')}: ${event.name}`}>{eventBody}</p>
        ))}
      <button type="button" className="ds-rail-search" aria-label={t('shell.search.label')} data-hint={t('shell.search.label')}
        onClick={() => document.querySelector<HTMLInputElement>('.ds-quickjump-input')?.focus()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...p} cx="10.5" cy="10.5" r="6.5" /><path {...p} d="m16 16 5 5" /></svg>
      </button>
      <div className="ds-sidebar-scroll ds-menu" onScroll={() => setHint(null)}>
        <GroupList groups={groups} tools={user ? tools.filter(n => n.slug !== 'profil') : tools} active={active} ids="nav" />
      </div>
      {user && (
        <div className="ds-sidebar-foot">
          <Link href="/consola/profil" className="ds-sidebar-user" data-hint={t('shell.user.label')} data-testid="sidebar-user" aria-label={t('shell.user.label')} aria-current={tools[active === null ? -1 : active - groups.flatMap(g => g.items).length]?.slug === 'profil' ? 'page' : undefined}>
            <span className="ds-sidebar-user-mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path {...p} d="M12 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm-6.500 7c.5-3.300 3.100-5 6.500-5s6 1.700 6.500 5" /></svg></span>
            <span className="ds-sidebar-event-text">
              <span className="ds-sidebar-event-name">{user.role}</span>
              <span className="ds-sidebar-user-note"><span className="ds-dot" data-tone="ok" aria-hidden="true" />{user.note}</span>
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}

/**
 * The navigation of the console on a phone: a tab bar at the bottom with the first three links of Command Center and „Mai mult”, which opens the
 * whole menu (the same groups, the tools and the language) as a sheet from the bottom. The tab of the current page is marked; on any other
 * page „Mai mult” is. The sheet closes when the address changes, on Escape and on a tap outside it. CSS shows all of this under 768 px only.
 */
export function MobileNav({ groups, tools = [], pathname: fixed }: { groups: NavGroup[]; tools?: NavItem[]; /** For the placeholder: no address is read, nothing is marked. */ pathname?: null }) {
  const here = usePathname()
  const pathname = fixed === null ? null : here
  const { t, lang } = useT()
  const label = (n: NavItem) => navLabel(n, lang)
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(pathname)
  if (seen !== pathname) {
    setSeen(pathname)
    setOpen(false)
  }
  const sheet = useRef<HTMLElement>(null)
  useModalFocus(sheet, open, () => setOpen(false))
  const all = [...groups.flatMap((g) => g.items), ...tools]
  const active = pathname === null ? -1 : activeSection(all, pathname)?.index ?? null
  const activeHref = active !== null && active >= 0 ? all[active]?.href : undefined
  const tabs = (groups.find((g) => g.id === 'acum')?.items ?? []).slice(0, 3)
  const onTab = tabs.some((n) => n.href === activeHref)
  return (
    <>
      <div className="ds-tabbar" data-testid="mobile-nav">
        {tabs.map((n) => (
          <Link key={n.slug} href={n.href} aria-label={label(n)} className="ds-tab" aria-current={n.href === activeHref ? 'page' : undefined} data-testid={`mobile-tab-${n.slug}`}>
            <NavIcon slug={n.slug === 'evenimente' ? 'settings' : n.slug} />
            <span>{n.slug === 'ce-arde-azi' ? (lang === 'ro' ? 'Alerte' : 'Alerts') : n.slug === 'mesaje' ? t('nav.mesaje') : 'Control'}</span>
          </Link>
        ))}
        <button type="button" className="ds-tab" aria-haspopup="dialog" aria-expanded={open} data-current={!onTab && pathname !== null ? 'true' : undefined} onClick={() => setOpen((o) => !o)} data-testid="mobile-more">
          <NavIcon slug="more" />
          <span>{t('nav.more')}</span>
        </button>
      </div>
      {open && (
        <div className="ds-navsheet-wrap">
          <div className="ds-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <Sheet ref={sheet} from="bottom" role="dialog" aria-modal="true" aria-label={t('nav.menu')} className="ds-navsheet" data-testid="mobile-sheet">
            <span className="ds-navsheet-handle" aria-hidden="true" />
            <SheetHead title={t('nav.menu')} onClose={() => setOpen(false)} closeLabel={t('nav.close')} />
            <div className="ds-navsheet-body ds-menu">
              <GroupList groups={groups} tools={tools} active={active} ids="mnav" close={() => setOpen(false)} />
              <div className="ds-navsheet-lang">
                <span className="ds-subtitle">{t('lang.label')}</span>
                <LangSwitch />
              </div>
            </div>
          </Sheet>
        </div>
      )}
    </>
  )
}
