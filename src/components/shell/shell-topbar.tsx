'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { activeSection, navLabel, type Destination } from '../../lib/nav'
import Link from 'next/link'
import { ScrollToCurrent } from '../ds/auto-submit'
import type { NavGroup, NavItem } from '../../lib/nav'
import { NavIcon } from '../ds/app-sidebar'
import { IncidentLink } from '../incident/incident-link'
import { LangSwitch } from '../lang-switch'
import { FIND_MAX_TEXT, type FindGroup, type FindHit, type FindKind } from './quick-find-shared'

/** Lower case, no diacritics: „logistica” finds „Logistică”. */
const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

interface Entry { item: Destination; label: string; group: string }

/** The server side of the quick jump (`quickFindAction`): it answers for the session of the request, with titles and addresses only. */
export type Finder = (text: string) => Promise<FindGroup[]>

/** A row of the list: a page of the menu, or something the server found. */
type Row = { page: Entry; hit?: undefined } | { hit: FindHit; page?: undefined }

/** The icon of a kind of result: the one of the menu page that lists it. */
const KIND_ICON: Record<FindKind, string> = { person: 'oameni', post: 'structura', department: 'structura', place: 'harta', contract: 'financiar', partner: 'parteneri', decision: 'decizii' }
/** The server is asked this long after the last key, and only from two characters on. */
const FIND_WAIT_MS = 220
const FIND_MIN = 2

/**
 * The top bar of the console: where you are, the quick jump and the language.
 * The quick jump searches the entries of the menu this session has (the same list the sidebar draws, nothing more): ⌘K or Ctrl+K puts
 * the cursor in it, the arrows move through the results, Enter opens the marked one, Escape closes the list. It is a combobox with a
 * listbox, so a screen reader hears the marked page. A session with no menu (a post) gets the bar without the field.
 * With `find` (the console gives it to a session that has the menu) the same field also finds people, posts, departments, places of the map,
 * contracts, partners and decisions: the pages first, then one group for each kind, at most five in a group. What is found is decided on the
 * server for the session of the request; this component only draws titles and opens addresses.
 */
export function ShellTopbar({ groups, tools = [], brand = 'Orbit Nibiru', find }: { groups: NavGroup[]; tools?: NavItem[]; brand?: string; find?: Finder }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t, lang } = useT()
  const listId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [marked, setMarked] = useState(0)
  // what the server answered, with the text it answered for: an answer for an older text is never drawn
  const [found, setFound] = useState<{ q: string; groups: FindGroup[] } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const entries = useMemo<Entry[]>(() => {
    const pages = [...groups.flatMap(g => g.items.map(item => ({ item, group: t(`nav.group.${g.id}` as Key) }))),
      ...tools.map(item => ({ item, group: t('nav.tools') }))]
    return pages.flatMap(({ item, group }) => {
      const label = navLabel(item, lang)
      return [{ item, group, label }, ...item.tabs.slice(1).map(tab => ({ item: tab, label: navLabel(tab, lang), group: label }))]
    })
  }, [groups, tools, lang, t])
  const pages = [...groups.flatMap(g => g.items), ...tools]
  const current = activeSection(pages, pathname)
  const here = current && pages[current.index]
  const incidents = here?.slug === 'ce-arde-azi'
  const workspace = here && here.slug !== 'harta' ? here : null
  const TabLink = incidents ? IncidentLink : Link

  const results = useMemo(() => {
    const q = fold(query.trim())
    if (!q) return entries
    const starts = entries.filter((e) => fold(e.label).startsWith(q))
    const rest = entries.filter((e) => !starts.includes(e) && (fold(e.label).includes(q) || fold(e.group).includes(q)))
    return [...starts, ...rest]
  }, [entries, query])
  const asked = query.trim().slice(0, FIND_MAX_TEXT)
  const finding = Boolean(find) && asked.length >= FIND_MIN
  const hits = useMemo(() => (finding && found?.q === asked ? found.groups : []), [finding, found, asked])
  const busy = finding && found?.q !== asked && failed !== asked
  const rows = useMemo<Row[]>(() => [...results.map((page) => ({ page })), ...hits.flatMap((g) => g.hits.map((hit) => ({ hit })))], [results, hits])
  const at = Math.min(marked, Math.max(0, rows.length - 1))

  useEffect(() => {
    if (!find || asked.length < FIND_MIN) return
    let live = true
    const timer = setTimeout(() => {
      find(asked).then(
        (groups) => {
          if (live) setFound({ q: asked, groups: Array.isArray(groups) ? groups : [] })
        },
        () => {
          if (live) setFailed(asked)
        },
      )
    }, FIND_WAIT_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [find, asked])

  useEffect(() => {
    if (entries.length === 0) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        input.current?.select()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [entries.length])

  // the marked row stays in view while the arrows move through a long list
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${at}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, at, listId])

  const close = () => {
    setOpen(false)
    setQuery('')
    setMarked(0)
  }
  const go = (row: Row | undefined) => {
    if (!row) return
    close()
    input.current?.blur()
    if (row.page?.item.slug === 'assistant' && pathname === '/control') {
      window.dispatchEvent(new Event('orbit:open-qm'))
    } else router.push(row.page ? row.page.item.href : row.hit.href)
  }
  const option = (row: Row, i: number) => {
    const slug = row.page ? row.page.item.slug : KIND_ICON[row.hit.kind]
    return (
      <li
        key={row.page ? `page-${row.page.item.slug}` : `${row.hit.kind}-${row.hit.id}`}
        id={`${listId}-${i}`}
        role="option"
        aria-selected={i === at}
        className="ds-quickjump-option"
        data-testid={row.page ? `quickjump-option-${row.page.item.slug}` : `quickjump-hit-${row.hit.kind}`}
        data-href={row.hit?.href}
        // the press must not take the focus from the field before the click lands
        onMouseDown={(ev) => ev.preventDefault()}
        onMouseEnter={() => setMarked(i)}
        onClick={() => go(row)}
      >
        <NavIcon slug={slug} />
        <span className="ds-quickjump-label">{row.page ? row.page.label : row.hit.title}</span>
        <span className="ds-quickjump-group">{row.page ? row.page.group : row.hit.note}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="ds-quickjump-enter"><path d="M13 3.5v4a2 2 0 0 1-2 2H3.500m2.500-2.500L3.500 9.500 6 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </li>
    )
  }
  // the groups of what was found start after the pages, in the order the server sent them
  const starts = hits.map((_, k) => results.length + hits.slice(0, k).reduce((n, g) => n + g.hits.length, 0))

  return (
    <>
    <div className="ds-shellbar" data-testid="shell-topbar" data-hide-in-pane data-incidents={incidents || undefined} data-workspace={workspace?.slug} data-root={workspace && current?.href === pathname || undefined} data-many={workspace && workspace.tabs.length > 3 || undefined}>
      {workspace ? <>
        {incidents
          ? <h1 className="orbit-heading" data-testid="shell-crumb">{navLabel(workspace, lang)}</h1>
          : <nav className="orbit-heading" aria-label={t('shell.crumbs')}><span aria-current="page" data-testid="shell-crumb">{navLabel(workspace, lang)}</span></nav>}
        {!incidents && <div className="ds-shellbar-pagecrumbs" data-crumb-slot="" />}
        {workspace.tabs.length > 1 && <nav data-testid="section-nav" className="orbit-tabs" aria-label={navLabel(workspace, lang)}>
          <ScrollToCurrent key={current?.dest.slug} />
          {workspace.tabs.map(tab => (
            <TabLink key={tab.slug} href={tab.href} aria-current={current?.dest.slug === tab.slug ? 'page' : undefined}>
              {navLabel(tab, lang)}
            </TabLink>
          ))}
        </nav>}
      </> : (
      <div className="ds-shellbar-where">
        <nav aria-label={t('shell.crumbs')} className="ds-shellbar-crumbs">
          <span>{brand}</span>
          {here && (
            <span className="ds-shellbar-here">
              <span aria-hidden="true" className="ds-shellbar-sep">/</span>
              <span aria-current="page" data-testid="shell-crumb">{navLabel(here, lang)}</span>
            </span>
          )}
        </nav>
        {/* a page that has a trail of its own (a detail page) puts it here, after the name of the product: one breadcrumb on a page */}
        <div className="ds-shellbar-pagecrumbs" data-crumb-slot="" />
      </div>
      )}
      <div className="ds-shellbar-tools">
        {entries.length > 0 && (
          <div className="ds-quickjump" data-open={open}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="ds-quickjump-glyph">
              <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Zm4.700-1.800L20 20" />
            </svg>
            <input
              ref={input}
              type="text"
              role="combobox"
              className="ds-quickjump-input"
              data-testid="quickjump"
              aria-label={t(find ? 'find.label' : 'shell.search.label')}
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={open && rows.length > 0 ? `${listId}-${at}` : undefined}
              aria-describedby={open && rows.length === 0 && !busy ? `${listId}-empty` : undefined}
              maxLength={FIND_MAX_TEXT}
              autoComplete="off"
              spellCheck={false}
              placeholder={here ? (lang === 'en' ? 'Search' : 'Caută') : t('shell.search')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setMarked(0)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onBlur={close}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  if (!open) setOpen(true)
                  else setMarked(rows.length === 0 ? 0 : (at + 1) % rows.length)
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  if (!open) setOpen(true)
                  else setMarked(rows.length === 0 ? 0 : (at - 1 + rows.length) % rows.length)
                } else if (e.key === 'Home' && open) {
                  e.preventDefault()
                  setMarked(0)
                } else if (e.key === 'End' && open) {
                  e.preventDefault()
                  setMarked(Math.max(0, rows.length - 1))
                } else if (e.key === 'Enter') {
                  if (open && rows.length > 0) {
                    e.preventDefault()
                    go(rows[at])
                  }
                } else if (e.key === 'Escape') {
                  if (open || query) {
                    e.preventDefault()
                    close()
                  } else {
                    input.current?.blur()
                  }
                }
              }}
            />
            <kbd className="ds-quickjump-kbd" aria-hidden="true">⌘K</kbd>
            {/* the panel of the quick jump (Figma 14:11984): what it is, then the pages; the listbox itself holds only options */}
            <div className="ds-quickjump-pop" hidden={!open} onMouseDown={(ev) => ev.preventDefault()}>
            <div className="ds-quickjump-head" aria-hidden="true">
              <p className="ds-quickjump-title">{t('td.jump.title')}</p>
              <p className="ds-quickjump-sub">{t(find ? 'find.sub' : 'td.jump.sub')}</p>
            </div>
            <ul id={listId} role="listbox" aria-label={t(find ? 'find.results' : 'shell.search.results')} aria-busy={busy || undefined} className="ds-quickjump-list" data-testid="quickjump-list" data-found={finding && !busy ? hits.reduce((n, g) => n + g.hits.length, 0) : undefined} hidden={!open}>
              {finding && results.length > 0 && <li role="presentation" className="ds-quickjump-kind">{t('find.kind.page')}</li>}
              {results.map((page, i) => option({ page }, i))}
              {hits.map((g, k) => [
                <li key={`kind-${g.kind}`} role="presentation" className="ds-quickjump-kind" data-testid={`quickjump-kind-${g.kind}`}>{t(`find.kind.${g.kind}` as Key)}</li>,
                ...g.hits.map((hit, i) => option({ hit }, starts[k] + i)),
              ])}
              {busy && <li role="presentation" className="ds-quickjump-empty">{t('find.searching')}</li>}
              {finding && failed === asked && <li role="presentation" className="ds-quickjump-empty">{t('find.failed')}</li>}
              {rows.length === 0 && !busy && <li id={`${listId}-empty`} role="presentation" className="ds-quickjump-empty">{t(find ? 'find.empty' : 'shell.search.empty')}</li>}
            </ul>
            {/* a screen reader hears how many results the text has, once the server answered */}
            <p role="status" className="sr-only" data-testid="quickjump-status">{open && finding && !busy ? t('find.count', { n: rows.length }) : ''}</p>
            </div>
          </div>
        )}
        {workspace && pages.some(p => p.slug === 'harta') &&
          <TabLink className="orbit-control" href="/control" aria-label={t('ctl.title')}><NavIcon slug="harta" /><span>{t('ctl.title')}</span></TabLink>}
        <LangSwitch />
      </div>
    </div>
    </>
  )
}

/** The bar while the request data is on its way: the same height, nothing to press. */
export function ShellTopbarPlaceholder() {
  return <div className="ds-shellbar" data-hide-in-pane aria-hidden="true" />
}
