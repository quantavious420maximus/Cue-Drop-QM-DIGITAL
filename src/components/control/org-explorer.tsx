'use client'

import './control.css'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Crumb, OrgChild, OrgNode, OrgPerson } from '../../domain/control/explorer'
import { fetchNode } from '../../lib/control-client'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

export interface NodeRef {
  kind: string
  id: string
}

const keyOf = (r: NodeRef): string => `${r.kind}:${r.id}`
const same = (a: NodeRef, b: NodeRef): boolean => keyOf(a) === keyOf(b)

/** Opens and closes with height and opacity, so what is beneath moves smoothly. It starts closed and opens on the next frame, so the first opening is animated too. */
function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(open))
    return () => cancelAnimationFrame(id)
  }, [open])
  return (
    <div className="reveal" data-open={shown}>
      <div className="reveal-inner">{children}</div>
    </div>
  )
}

function Dot({ on }: { on: boolean }) {
  const { t } = useT()
  return <span className={`live-dot ${on ? 'on' : ''}`} role="img" aria-label={on ? t('ctl.org.onShift') : t('ctl.org.offShift')} title={on ? t('ctl.org.onShiftTitle') : t('ctl.org.offShiftTitle')} />
}

interface Ctx {
  nodes: Record<string, OrgNode | null | undefined>
  path: NodeRef[]
  visited: Set<string>
  toggle(depth: number, ref: NodeRef): void
  linkPosts: boolean
  open: Record<string, 'post' | 'chain' | undefined>
  setOpen(postId: string, what: 'post' | 'chain'): void
  need(ref: NodeRef): void
}

const ICON = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false } as const

/** A compact round button with an icon: its name is in `aria-label` and in the tooltip. */
function IconButton({ label, pressed, onClick, children }: { label: string; pressed: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button type="button" className="org-icon-btn" aria-label={label} title={label} aria-expanded={pressed} onClick={onClick}>
      {children}
    </button>
  )
}

function Person({ p, ctx, showDepartment }: { p: OrgPerson; ctx: Ctx; showDepartment: boolean }) {
  const { t, lang } = useT()
  const mode = ctx.open[p.post_id]
  const ref: NodeRef = { kind: 'post', id: p.post_id }
  const node = ctx.nodes[keyOf(ref)]
  return (
    <li className="org-person" data-on-shift={p.on_shift}>
      <div className="flex items-start gap-2">
        <Dot on={p.on_shift} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug break-words">{p.holder}</p>
          <p className="text-xs leading-snug break-words text-ink-3">
            {p.title}
            {showDepartment ? ` · ${p.department}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <IconButton label={t('ctl.org.seePost', { title: p.title })} pressed={mode === 'post'} onClick={() => ctx.setOpen(p.post_id, 'post')}>
            <svg {...ICON}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.6-1.6 1.8-2.2 3-2.2s2.4.6 3 2.2M14.5 10h4M14.5 13.5h3" /></svg>
          </IconButton>
          <IconButton label={t('ctl.org.chainOf', { title: p.title })} pressed={mode === 'chain'} onClick={() => ctx.setOpen(p.post_id, 'chain')}>
            <svg {...ICON}><circle cx="12" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="19" r="2" /><path d="M12 7v5M12 12H6v5M12 12h6v5" /></svg>
          </IconButton>
        </div>
      </div>
      <Reveal open={mode !== undefined}>
        {mode === 'post' && (
          <div className="org-detail">
            {node ? (
              <>
                <p>{node.subtitle}</p>
                <p className="mt-1 text-ink-3">{t('ctl.org.substitute', { who: p.substitute ?? t('ctl.org.noSubstitute') })} · {t('ctl.org.employer', { who: p.employer })} · {tr(lang, p.shift)}</p>
                {node.escalation && <p className="mt-1 text-ink-3">{t('ctl.org.escalates', { situation: node.escalation.situation, to: node.escalation.to })}</p>}
                {ctx.linkPosts && <Link className="ds-link" href={`/consola/post/${encodeURIComponent(p.post_id)}`}>{t('ctl.org.postPage')}</Link>}
              </>
            ) : (
              <p className="text-ink-3">{t('ctl.org.loading')}</p>
            )}
          </div>
        )}
        {mode === 'chain' && (
          <ol className="org-chain" aria-label={t('ctl.org.chainAria')}>
            {node ? (
              [{ ...p, title: t('ctl.org.self', { title: p.title }) }, ...node.chain].map((c, i) => (
                <li key={c.post_id} style={{ animationDelay: `${i * 90}ms` }}>
                  <span className="font-medium">{c.title}</span> <span className="text-ink-3">{c.holder}</span>
                </li>
              ))
            ) : (
              <li className="text-ink-3">{t('ctl.org.loading')}</li>
            )}
          </ol>
        )}
      </Reveal>
    </li>
  )
}

/** The people of a place or a department, a group for every sub-department (or department): who is on shift first, each group with its count. */
function People({ people, ctx, grouped }: { people: OrgPerson[]; ctx: Ctx; grouped: boolean }) {
  const { t } = useT()
  const groups = new Map<string, OrgPerson[]>()
  for (const p of people) {
    const key = grouped ? (p.subdepartment ?? p.department) : ''
    groups.set(key, [...(groups.get(key) ?? []), p])
  }
  const ordered = [...groups.entries()].map(([name, list]) => ({ name, list, on: list.filter((p) => p.on_shift).length })).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name, 'ro'))
  return (
    <div className="grid gap-3">
      {ordered.map((g) => (
        <section key={g.name} aria-label={g.name || t('ctl.org.people')}>
          {grouped && (
            <h3 className="org-group-head">
              <span className="min-w-0 flex-1 break-words">{g.name}</span>
              <span className="shrink-0 tabular-nums text-ink-3">{t('ctl.nOnShiftNow', { n: g.on })}</span>
            </h3>
          )}
          <ul className="org-people">
            {[...g.list].sort((a, b) => Number(b.on_shift) - Number(a.on_shift)).map((p) => (
              <Person key={p.post_id} p={p} ctx={ctx} showDepartment={false} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Level({ at, depth, ctx }: { at: NodeRef; depth: number; ctx: Ctx }) {
  const { t } = useT()
  const node = ctx.nodes[keyOf(at)]
  const { need } = ctx
  useEffect(() => need({ kind: at.kind, id: at.id }), [need, at.kind, at.id])
  if (node === undefined) return <div className="org-skeleton" aria-busy="true" />
  if (node === null) return <p className="text-sm text-ink-3">{t('ctl.org.noAccess')}</p>
  const opened = ctx.path[depth + 1]
  const byDepartment = node.kind === 'workpoint'
  return (
    <div className="org-level" data-depth={depth}>
      {node.lead && (
        <div className="org-lead">
          <div className="flex items-center gap-2">
            <Dot on={node.lead.on_shift} />
            <p className="text-sm font-semibold">{node.lead.title}</p>
          </div>
          <p className="text-xs text-ink-3">
            {node.lead.holder} · {t('ctl.org.substituteLow', { who: node.lead.substitute ?? t('ctl.org.noSubstitute') })} · {node.lead.employer} · {node.lead.work_point}
          </p>
        </div>
      )}
      {node.children.length > 0 && (
        <ul className="org-children">
          {node.children.map((c: OrgChild) => {
            const child: NodeRef = { kind: c.kind, id: c.id }
            const isOpen = !!opened && same(opened, child)
            return (
              <li key={keyOf(child)}>
                <button type="button" className="org-row" aria-expanded={isOpen} onClick={() => ctx.toggle(depth, child)}>
                  <span className="org-caret" data-open={isOpen} aria-hidden="true">›</span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium">{c.title}</span>
                    <span className="block truncate text-xs text-ink-3">{c.subtitle}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-ink-3">
                    <span className={`live-dot ${c.on_shift > 0 ? 'on' : ''}`} aria-hidden="true" /> {c.on_shift}/{c.posts}
                  </span>
                </button>
                {ctx.visited.has(keyOf(child)) && (
                  <Reveal open={isOpen}>
                    <Level at={child} depth={depth + 1} ctx={ctx} />
                  </Reveal>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {node.people.length > 0 && <People people={node.people} ctx={ctx} grouped={byDepartment || node.kind === 'department'} />}
    </div>
  )
}

/**
 * The organisation as nested levels that open beneath their parent, with a breadcrumb back up: direction, department, sub-department,
 * team lead, members. Members show who is on shift now first, with a live dot; each row has „Vezi postul” and „Lanțul de comandă” (an
 * animated path up to the general director). What a session may not open is not in the answers, so it is not offered. Height and opacity
 * move, nothing blocks a click, and less motion turns the transitions off.
 */
/** `zone`: the address name of a zone the control room has open; the counts and the people are then only those at the zone's places. */
export function OrgExplorer({ start, linkPosts = false, zone = null }: { start: NodeRef; linkPosts?: boolean; zone?: string | null }) {
  const { t, lang } = useT()
  const [path, setPath] = useState<NodeRef[]>([start])
  const [nodes, setNodes] = useState<Record<string, OrgNode | null | undefined>>({})
  const [open, setOpenState] = useState<Record<string, 'post' | 'chain' | undefined>>({})
  const [visited, setVisited] = useState<Set<string>>(new Set())
  const asked = useRef(new Set<string>())
  const startKey = keyOf(start)

  // a new place to start from (another work point picked on the map) starts over
  const [lastStart, setLastStart] = useState(startKey)
  if (lastStart !== startKey) {
    setLastStart(startKey)
    setPath([start])
    setVisited(new Set())
    setOpenState({})
  }

  const need = (ref: NodeRef) => {
    const k = keyOf(ref)
    if (asked.current.has(k)) return
    asked.current.add(k)
    void fetchNode(ref.kind, ref.id || null, zone).then((n) => setNodes((all) => ({ ...all, [k]: n })))
  }
  const ctx: Ctx = {
    nodes,
    path,
    visited,
    linkPosts,
    open,
    need,
    toggle: (depth, ref) => {
      setVisited((v) => new Set(v).add(keyOf(ref)))
      setPath((p) => (p[depth + 1] && same(p[depth + 1], ref) ? p.slice(0, depth + 1) : [...p.slice(0, depth + 1), ref]))
    },
    setOpen: (postId, what) => {
      if (what !== undefined) need({ kind: 'post', id: postId })
      setOpenState((o) => ({ ...o, [postId]: o[postId] === what ? undefined : what }))
    },
  }

  const deepest = [...path].reverse().map((r) => nodes[keyOf(r)]).find((n): n is OrgNode => !!n)
  const goTo = (c: Crumb) => {
    const ref = { kind: c.kind, id: c.id }
    const at = path.findIndex((r) => same(r, ref))
    setPath(at >= 0 ? path.slice(0, at + 1) : [ref])
  }
  return (
    <section aria-label={t('ctl.org.aria')} className="org-explorer">
      {deepest && deepest.breadcrumb.length > 0 && (
        <nav aria-label={t('ctl.org.where')} className="mb-2 flex flex-wrap items-center gap-1 text-xs">
          {deepest.breadcrumb.map((c, i) => (
            <span key={`${c.kind}:${c.id}`} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden="true">›</span>}
              <button type="button" className="org-link" aria-current={i === deepest.breadcrumb.length - 1 ? 'page' : undefined} onClick={() => goTo(c)}>{tr(lang, c.title)}</button>
            </span>
          ))}
        </nav>
      )}
      <Level at={path[0]} depth={0} ctx={ctx} />
    </section>
  )
}
