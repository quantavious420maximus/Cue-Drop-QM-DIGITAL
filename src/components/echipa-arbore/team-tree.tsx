'use client'

import './arbore.css'
import Link from 'next/link'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { countForm, findInTree, initials, pathTo, TEAM_PAGE, type TeamDepartment, type TeamDirection, type TeamPerson, type TeamSub, type TeamTree, type TreeHit, type TreePath } from '../../domain/structura/team-tree-view'
import type { Key } from '../../lib/i18n'
import { CardIllustration, type CardArt } from '../ds/card-art'
import { useT } from '../../lib/i18n/client'

const ROOT = 'root'
const directionArt: Record<number, CardArt> = {
  1: 'people', 2: 'report', 3: 'payment', 4: 'mic', 5: 'film', 6: 'truck',
  7: 'shield', 8: 'gate', 9: 'box', 10: 'building', 11: 'chat', 12: 'badge',
}
/** The width of the tree's own column from which the levels sit side by side; the same number as in arbore.css. */
const WIDE = 860
const NS = 'http://www.w3.org/2000/svg'

type Kind = 'root' | 'direction' | 'department' | 'sub'
type Noun = 'people' | 'departments' | 'subs' | 'directions'

const deepest = (p: TreePath | null): string | null => p?.sub ?? p?.department ?? p?.direction ?? null
const personHref = (id: string): string => `/consola/oameni/${encodeURIComponent(id)}`

function Avatar({ name, size, tone }: { name: string; size?: 'sm' | 'lg'; tone?: 'brand' }) {
  return <span className="arb-avatar" data-size={size} data-tone={tone} aria-hidden="true">{initials(name)}</span>
}

const Caret = ({ open }: { open: boolean }) => (
  <svg className="arb-caret" width="7" height="12" viewBox="0 0 7 12" aria-hidden="true" style={{ transform: open ? 'rotate(90deg)' : undefined }}>
    <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/**
 * „Arborele echipei”: the event, its directions, their departments, the teams and every person, opened level by level so the screen never
 * holds more than a readable number of cards. One level is open at a time on each step (opening a card closes what its siblings had open).
 * On a wide screen the levels sit side by side with drawn connectors; on a phone the same cards are an indented outline.
 * The tree it gets is already cut to what the session may see: nothing here asks the server for more.
 */
export function TeamTreeView({ tree, initialOpen, initialQuery }: { tree: TeamTree; initialOpen: string | null; initialQuery: string }) {
  const { t, lang, num } = useT()
  const [path, setPath] = useState<TreePath | null>(() => {
    const asked = initialOpen ? pathTo(tree, initialOpen) : null
    return asked ?? (initialQuery ? (findInTree(tree, initialQuery).hits[0]?.path ?? null) : null)
  })
  const [query, setQuery] = useState(initialQuery)
  const [focusId, setFocusId] = useState<string>(ROOT)
  const [allOf, setAllOf] = useState<string | null>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const links = useRef<SVGSVGElement>(null)
  const team = useRef<HTMLElement>(null)
  const drawn = useRef('')

  const count = (noun: Noun, n: number): string => t(`arb.${noun}.${lang === 'en' ? (n === 1 ? 'one' : 'few') : countForm(n)}` as Key, { n: num(n) })

  const dir = tree.directions.find((d) => d.id === path?.direction) ?? null
  const dep = dir?.departments.find((d) => d.id === path?.department) ?? null
  const sub = dep?.subs.find((s) => s.id === path?.sub) ?? null

  const found = useMemo(() => findInTree(tree, query), [tree, query])
  const hitIds = useMemo(() => new Set(found.hits.map((h) => h.id)), [found])

  /** The address keeps what is open and what is looked for, so a reload or the way back from a person's page lands in the same place. */
  const remember = (next: TreePath | null, q: string) => {
    const params = new URLSearchParams(window.location.search)
    const id = deepest(next)
    if (id) params.set('nod', id)
    else params.delete('nod')
    if (q.trim()) params.set('q', q.trim())
    else params.delete('q')
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }
  const go = (next: TreePath | null, q = query) => {
    setPath(next)
    remember(next, q)
  }
  const focusNode = (id: string) => {
    setFocusId(id)
    canvas.current?.querySelector<HTMLElement>(`[data-node=${JSON.stringify(id)}]`)?.focus()
  }

  /** Opens a card, or closes it when it is the open one. What its siblings had open closes with it: one branch at a time. */
  const toggle = (kind: Kind, id: string) => {
    if (kind === 'root') return go(null)
    if (kind === 'direction') {
      go(path?.direction === id ? null : { direction: id })
      requestAnimationFrame(() => canvas.current?.querySelector<HTMLElement>('[data-node=' + JSON.stringify(id) + ']')?.scrollIntoView({ block: 'nearest' }))
      return
    }
    if (kind === 'department' && dir) return go(path?.department === id ? { direction: dir.id } : { direction: dir.id, department: id })
    if (kind === 'sub' && dir && dep) {
      const opening = path?.sub !== id
      go(opening ? { direction: dir.id, department: dep.id, sub: id } : { direction: dir.id, department: dep.id })
      // the team opens under its branch: bring it into view, without motion for who asked for less
      if (opening) {
        requestAnimationFrame(() => team.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
      }
    }
  }

  const onSearch = (text: string) => {
    setQuery(text)
    const best = findInTree(tree, text).hits[0]
    // typing opens the path to the best match; an empty or too short text leaves the tree as it is
    if (best) go(best.path, text)
    else remember(path, text)
  }
  const openHit = (hit: TreeHit) => {
    go(hit.path)
    requestAnimationFrame(() => {
      const el = hit.kind === 'person' ? (document.querySelector<HTMLElement>(`[data-person=${JSON.stringify(hit.id)}]`) ?? canvas.current?.querySelector<HTMLElement>(`[data-head=${JSON.stringify(hit.id)}]`)) : canvas.current?.querySelector<HTMLElement>(`[data-node=${JSON.stringify(hit.id)}]`)
      el?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: 'nearest' })
    })
  }

  // the connectors of the wide layout, drawn from where the cards really are
  const draw = useCallback((fresh: boolean) => {
    const box = canvas.current
    const svg = links.current
    if (!box || !svg) return
    const isWide = dir && box.clientWidth >= WIDE
    const out: { d: string; on: boolean }[] = []
    if (isWide) {
      const origin = box.getBoundingClientRect()
      const at = (id: string) => {
        const r = box.querySelector(`[data-node=${JSON.stringify(id)}]`)?.getBoundingClientRect()
        return r ? { l: r.left - origin.left, r: r.right - origin.left, b: r.bottom - origin.top, y: (r.top + r.bottom) / 2 - origin.top } : null
      }
      const fan = (from: string, to: string[], open: string | undefined) => {
        const a = at(from)
        if (!a) return
        for (const id of to) {
          const b = at(id)
          if (!b) continue
          const mid = (a.r + b.l) / 2
          out.push({ d: `M${a.r} ${a.y}C${mid} ${a.y} ${mid} ${b.y} ${b.l} ${b.y}`, on: id === open })
        }
      }
      const root = at(ROOT)
      if (root) {
        const x = root.l + 14
        for (const d of tree.directions) {
          const b = at(d.id)
          if (b) out.push({ d: `M${x} ${root.b}V${b.y - 8}Q${x} ${b.y} ${x + 8} ${b.y}H${b.l}`, on: d.id === path?.direction })
        }
      }
      if (dir) fan(dir.id, dir.departments.map((d) => d.id), path?.department)
      if (dep) fan(dep.id, dep.subs.map((s) => s.id), path?.sub)
    }
    // the open branch is drawn last, over the others
    out.sort((a, b) => Number(a.on) - Number(b.on))
    const sig = out.map((p) => `${p.on ? '1' : '0'}${p.d}`).join('|')
    if (sig === drawn.current) return
    const before = new Set(drawn.current.split('|'))
    drawn.current = sig
    svg.toggleAttribute('data-fresh', fresh)
    svg.replaceChildren(
      ...out.map((p) => {
        const el = document.createElementNS(NS, 'path')
        el.setAttribute('d', p.d)
        if (p.on) el.setAttribute('data-on', '')
        if (!before.has(`${p.on ? '1' : '0'}${p.d}`)) el.setAttribute('data-new', '')
        return el
      }),
    )
  }, [tree, path, dir, dep])

  useLayoutEffect(() => draw(true), [draw])
  useEffect(() => {
    const box = canvas.current
    if (!box) return
    const ro = new ResizeObserver(() => draw(false))
    ro.observe(box)
    return () => ro.disconnect()
  }, [draw])

  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')
    if (e.key === 'Escape') {
      // closes the last open level and goes back to its card
      if (!path) return
      e.preventDefault()
      const closing = deepest(path) as string
      go(path.sub ? { direction: path.direction, department: path.department } : path.department ? { direction: path.direction } : null)
      focusNode(closing)
      return
    }
    if (!el || el !== e.target) return
    const id = el.dataset.node as string
    const kind = el.dataset.kind as Kind
    const siblings: string[] = kind === 'root' ? [ROOT] : kind === 'direction' ? tree.directions.map((d) => d.id) : kind === 'department' ? (dir?.departments.map((d) => d.id) ?? []) : (dep?.subs.map((s) => s.id) ?? [])
    const i = siblings.indexOf(id)
    const parent = kind === 'direction' ? ROOT : kind === 'department' ? dir?.id : kind === 'sub' ? dep?.id : undefined
    const children: string[] = kind === 'root' ? tree.directions.map((d) => d.id) : kind === 'direction' && dir?.id === id ? dir.departments.map((d) => d.id) : kind === 'department' && dep?.id === id ? dep.subs.map((s) => s.id) : []
    const open = kind === 'root' || id === path?.direction || id === path?.department || id === path?.sub
    const move = (to: string | undefined) => {
      if (!to) return
      e.preventDefault()
      focusNode(to)
    }
    switch (e.key) {
      case 'ArrowDown':
        return move(kind === 'root' ? children[0] : siblings[i + 1])
      case 'ArrowUp':
        return move(i > 0 ? siblings[i - 1] : parent && kind === 'direction' ? parent : undefined)
      case 'Home':
        return move(siblings[0])
      case 'End':
        return move(siblings[siblings.length - 1])
      case 'ArrowRight':
        e.preventDefault()
        if (!open) return toggle(kind, id)
        if (children[0]) return focusNode(children[0])
        // an open team: on to its people
        return team.current?.querySelector<HTMLElement>('a')?.focus()
      case 'ArrowLeft':
        e.preventDefault()
        if (open && kind !== 'root') return toggle(kind, id)
        return parent ? focusNode(parent) : undefined
      case 'Enter':
      case ' ':
        e.preventDefault()
        return toggle(kind, id)
    }
  }

  if (tree.directions.length === 0) return <p className="arb-quiet" data-testid="arbore-gol">{t('arb.empty')}</p>

  const node = (kind: Kind, id: string, level: number, pos: number, size: number, expanded: boolean, owns: string | undefined, hit: boolean, body: ReactNode) => (
    <div
      role="treeitem"
      className="arb-node"
      data-node={id}
      data-kind={kind}
      data-hit={hit ? '' : undefined}
      data-testid={`arbore-${kind}`}
      aria-level={level}
      aria-posinset={pos}
      aria-setsize={size}
      aria-expanded={expanded}
      aria-selected={kind !== 'root' && expanded}
      aria-owns={owns}
      tabIndex={focusId === id ? 0 : -1}
      onFocus={() => setFocusId(id)}
      onClick={() => {
        setFocusId(id)
        toggle(kind, id)
      }}
    >
      {body}
    </div>
  )

  const head = (p: TeamPerson | null) =>
    p && (
      <span className="arb-node-head" data-head={p.id}>
        <Avatar name={p.name} size="sm" />
        <span>{p.name}</span>
      </span>
    )

  const panel = sub && dep && dir && (
    <TeamPanel key={sub.id} ref={team} sub={sub} dep={dep} dir={dir} hits={hitIds} all={allOf === sub.id || sub.people.findIndex((p) => hitIds.has(p.id)) >= TEAM_PAGE} onAll={(v) => setAllOf(v ? sub.id : null)} onClose={() => { go({ direction: dir.id, department: dep.id }); focusNode(sub.id) }} count={count} />
  )

  const crumbs: { id: string; label: string; to: TreePath | null }[] = [
    { id: ROOT, label: t(tree.whole ? 'arb.root' : 'arb.root.branch'), to: null },
    ...(dir ? [{ id: dir.id, label: dir.name, to: { direction: dir.id } }] : []),
    ...(dir && dep ? [{ id: dep.id, label: dep.name, to: { direction: dir.id, department: dep.id } }] : []),
    ...(dir && dep && sub ? [{ id: sub.id, label: sub.name, to: { direction: dir.id, department: dep.id, sub: sub.id } }] : []),
  ]

  return (
    <section className="arb" aria-label={t('arb.title')} data-testid="arbore">
      <div className="arb-bar">
        <label className="arb-search">
          <span>{t('arb.search.label')}</span>
          <input type="search" className="ds-field ui-field" value={query} placeholder={t('arb.search.ph')} autoComplete="off" onChange={(e) => onSearch(e.target.value)} data-testid="arbore-cauta" />
          {query !== '' && (
            <button type="button" className="arb-clear" aria-label={t('arb.search.clear')} onClick={() => onSearch('')}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          )}
        </label>
        <p className="arb-note">
          <span className="ds-badge ui-badge">{t('arb.test')}</span>
          <span>{t(tree.whole ? 'arb.test.note' : 'arb.branch.note')}</span>
        </p>
      </div>

      {query.trim() !== '' && (
        <div role="region" aria-label={t('arb.search.results')} aria-live="polite" data-testid="arbore-rezultate">
          {found.text.length < 2 ? (
            <p className="arb-quiet">{t('arb.search.short')}</p>
          ) : found.hits.length === 0 ? (
            <p className="arb-quiet">{t('arb.search.none')}</p>
          ) : (
            <ul className="arb-hits">
              {found.hits.map((h) => (
                <li key={`${h.kind}:${h.id}`}>
                  <button type="button" className="arb-hit" aria-current={h.kind !== 'person' && deepest(path) === h.id ? 'true' : undefined} onClick={() => openHit(h)}>
                    <span className="arb-hit-kind">{t(`arb.kind.${h.kind}` as Key)}</span>
                    <span className="arb-hit-text">
                      {h.label}
                      {h.detail && <span>{h.detail}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {found.more && <p className="arb-quiet">{t('arb.search.more')}</p>}
        </div>
      )}

      <nav className="arb-crumbs" aria-label={t('arb.crumb')} data-testid="arbore-drum">
        <ol>
          {crumbs.map((c, i) => (
            <li key={c.id}>
              <button type="button" className="arb-crumb" aria-current={i === crumbs.length - 1 ? 'true' : undefined} onClick={() => go(c.to)}>{c.label}</button>
            </li>
          ))}
        </ol>
        {path && (
          <button type="button" className="ds-btn ui-btn arb-collapse" data-variant="quiet" data-size="sm" onClick={() => { go(null); focusNode(ROOT) }} data-testid="arbore-strange">{t('arb.collapse')}</button>
        )}
      </nav>

      <div className="arb-canvas" ref={canvas} data-overview={!dir || undefined}>
        <svg className="arb-links" ref={links} aria-hidden="true" focusable="false" />
        <p id="arb-keys" className="sr-only">{t('arb.keys')}</p>
        <ul role="tree" className="arb-tree" aria-label={t('arb.title')} aria-describedby="arb-keys" onKeyDown={onKey}>
          <li role="none">
            {node(ROOT, ROOT, 1, 1, 1, true, 'arb-g-root', !!tree.head && hitIds.has(tree.head.id), (
              <>
                {tree.head && <Avatar name={tree.head.name} tone="brand" />}
                <span className="arb-node-text">
                  <span className="arb-node-name">{t(tree.whole ? 'arb.root' : 'arb.root.branch')}</span>
                  {tree.head && <span className="arb-node-head" data-head={tree.head.id}><span>{tree.head.name}</span></span>}
                  <span className="arb-node-meta">{count('people', tree.people)} · {tree.whole ? count('directions', tree.directions.length) : count('departments', tree.departments)}</span>
                </span>
              </>
            ))}
            <ul role="group" id="arb-g-root">
              {tree.directions.map((d: TeamDirection, i) => {
                const open = d.id === path?.direction
                return (
                  <li role="none" key={d.id}>
                    {node('direction', d.id, 2, i + 1, tree.directions.length, open, open ? `arb-g-${d.id}` : undefined, hitIds.has(d.id) || (!!d.head && hitIds.has(d.head.id)), (
                      <>
                        {!dir && <span className="orbit-visual" aria-hidden="true"><CardIllustration art={directionArt[d.nr] ?? 'people'} /></span>}
                        <span className="arb-node-text">
                          <span className="arb-node-name">{d.name}</span>
                          {!dir && <span className="arb-purpose">{d.mandate || d.departments.map(x => x.name).slice(0, 2).join(' · ')}</span>}
                          {head(d.head)}
                        </span>
                        <span className="arb-node-count" aria-label={count('people', d.people)}>{dir ? num(d.people) : count('people', d.people)}</span>
                        <Caret open={open} />
                      </>
                    ))}
                    {open && (
                      <ul role="group" id={`arb-g-${d.id}`}>
                        {d.departments.map((x: TeamDepartment, k) => {
                          const openDep = x.id === path?.department
                          return (
                            <li role="none" key={x.id}>
                              {node('department', x.id, 3, k + 1, d.departments.length, openDep, openDep ? `arb-g-${x.id}` : undefined, hitIds.has(x.id) || (!!x.head && hitIds.has(x.head.id)), (
                                <>
                                  <span className="arb-node-text">
                                    <span className="arb-node-name">{x.name}</span>
                                    {head(x.head)}
                                    <span className="arb-node-meta">{count('people', x.people)} · {count('subs', x.subs.length)}</span>
                                  </span>
                                  <Caret open={openDep} />
                                </>
                              ))}
                              {openDep && (
                                <ul role="group" id={`arb-g-${x.id}`}>
                                  {x.subs.map((s: TeamSub, m) => {
                                    const openSub = s.id === path?.sub
                                    return (
                                      <li role="none" key={s.id}>
                                        {node('sub', s.id, 4, m + 1, x.subs.length, openSub, undefined, hitIds.has(s.id), (
                                          <>
                                            <span className="arb-node-text">
                                              <span className="arb-node-name">{s.name}</span>
                                              {head(s.lead)}
                                              <span className="arb-node-meta">{count('people', s.people.length)} · {t('arb.on.count', { n: num(s.on) })}</span>
                                            </span>
                                            <Caret open={openSub} />
                                          </>
                                        ))}
                                        {openSub && panel}
                                      </li>
                                    )
                                  })}
                                </ul>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </li>
                )
              })}
              {!dir && <li role="none" className="arb-hint" data-col="2">{t('arb.pick.direction')}</li>}
              {dir && !dep && <li role="none" className="arb-hint arb-branch" data-col="3">
                <span className="orbit-visual" aria-hidden="true"><CardIllustration art={directionArt[dir.nr] ?? 'people'} /></span>
                <strong>{dir.name}</strong>
                {dir.mandate && <span>{dir.mandate}</span>}
                <span>{count('departments', dir.departments.length)} · {count('people', dir.people)}</span>
                <span>{t('arb.pick.department')}</span>
              </li>}
              {dep && !sub && <li role="none" className="arb-hint" data-col="team">
                <span>{dep.subs.map(s => s.name).join(' · ')}<br />{t('arb.pick.sub')}</span>
              </li>}
            </ul>
          </li>
        </ul>
      </div>

    </section>
  )
}

/** „Cunoaște echipa”: the people of one team, each with the letters of the name (there is no photo), the post, the place and whether the shift is on now. */
function TeamPanel({ ref: outer, sub, dep, dir, hits, all, onAll, onClose, count }: { ref: React.Ref<HTMLElement>; sub: TeamSub; dep: TeamDepartment; dir: TeamDirection; hits: Set<string>; all: boolean; onAll(v: boolean): void; onClose(): void; count(noun: Noun, n: number): string }) {
  const { t, num } = useT()
  const shown = all ? sub.people : sub.people.slice(0, TEAM_PAGE)
  const slot = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLElement>(null)
  useImperativeHandle(outer, () => ref.current as HTMLElement, [])
  // in the wide layout the tree is a grid of small rows: the team takes as many of them as it is tall
  useLayoutEffect(() => {
    const box = ref.current
    const host = slot.current
    if (!box || !host) return
    const fit = () => host.style.setProperty('--team-rows', String(Math.ceil(box.offsetHeight / 8) + 2))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])
  const above = [dep.head, dir.head].filter((p, i, list): p is TeamPerson => !!p && list.findIndex((x) => x?.id === p.id) === i)
  return (
    <div className="arb-team-slot" ref={slot}>
    <section
      ref={ref}
      className="ds-card arb-team"
      aria-label={`${t('arb.team.eyebrow')}: ${sub.name}`}
      data-testid="arbore-echipa"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        onClose()
      }}
    >
      <div className="arb-team-head">
        <div>
          <p className="ds-eyebrow">{t('arb.team.eyebrow')}</p>
          <h2 className="arb-team-title">{sub.name}</h2>
          <p className="arb-quiet">{count('people', sub.people.length)} · {t('arb.on.count', { n: num(sub.on) })}</p>
        </div>
        <div className="arb-team-tools">
          <span className="ds-badge ui-badge">{t('arb.test')}</span>
          <button type="button" className="ds-btn ui-btn" data-variant="quiet" data-size="sm" onClick={onClose}>{t('arb.team.close')}</button>
        </div>
      </div>
      {above.length > 0 && (
        <p className="arb-reports">
          <span>{t('arb.team.reports')}</span>
          {above.map((p) => (
            <Link key={p.id} href={personHref(p.id)} className="arb-chip" data-hit={hits.has(p.id) ? '' : undefined} data-person={p.id}>
              <Avatar name={p.name} size="sm" />
              <span>{p.name} <em>· {p.title}</em></span>
            </Link>
          ))}
        </p>
      )}
      <ul className="arb-people">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={personHref(p.id)} className="arb-person" data-person={p.id} data-hit={hits.has(p.id) ? '' : undefined} aria-label={t('arb.person.aria', { name: p.name, title: p.title })} data-testid="arbore-om">
              <Avatar name={p.name} size="lg" tone={p.lead ? 'brand' : undefined} />
              <span className="arb-person-text">
                {p.lead && <span className="ds-badge ui-badge arb-lead" data-tone="brand">{t('arb.team.lead')}</span>}
                <span className="arb-person-name">{p.name}</span>
                <span className="arb-person-title">{p.title}</span>
                <span className="arb-person-place">{p.place}</span>
                <span className="arb-person-shift" data-on={p.on ? '' : undefined}>
                  <span className="arb-dot" aria-hidden="true" />
                  {t(p.on ? 'arb.on' : 'arb.off')}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {sub.people.length > TEAM_PAGE && (
        <div>
          <button type="button" className="ds-btn ui-btn" data-variant="quiet" data-size="md" aria-expanded={all} onClick={() => onAll(!all)} data-testid="arbore-toti">
            {all ? t('arb.team.less') : t('arb.team.all', { n: num(sub.people.length) })}
          </button>
        </div>
      )}
    </section>
    </div>
  )
}
