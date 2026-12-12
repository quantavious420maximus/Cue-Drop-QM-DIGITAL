'use client'

import './titanium-b.css'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from 'react'
import { dropOp, addKindUnder } from '../../domain/structura/builder/dnd'
import type { NodeRef, Op } from '../../domain/structura/builder/model'
import type { BuilderData } from '../../domain/structura/builder/view'
import { Popover } from '../ds/popover'
import { trBuilder } from '../../lib/i18n/glossary-builder'
import { impactAction, redoAction, runOpAction, undoAction, type StepResult } from '../../app/consola/structura/constructor/actions'
import { Button as DsButton } from '../ds/button'
import { ConfirmDialog } from '../ds/confirm-dialog'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { useT } from '../../lib/i18n/client'
import type { Key, TFn } from '../../lib/i18n'

export interface HistoryView {
  can_undo: boolean
  can_redo: boolean
  /** Newest first. */
  log: { seq: number; at: string; by_label: string; kind: 'edit' | 'undo' | 'redo' | 'apply' | 'revert'; label: string }[]
  /** For a draft: how many edits it holds. */
  draft_ops?: number
}

export interface IssueView {
  severity: 'error' | 'warning'
  code: string
  message: string
}

type Post = BuilderData['posts'][number]
const TITLE: Record<NodeRef['kind'], string> = {
  direction: 'ds-title font-semibold',
  department: 'ds-title',
  subdepartment: 'ds-title font-normal',
  post: 'ds-body !text-ink',
  workpoint: 'ds-title',
}
const LEVEL_KEY: Key[] = ['org.lvl.0', 'org.lvl.1', 'org.lvl.2', 'org.lvl.3', 'org.lvl.4']
const natural = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true })

type Panel = { kind: 'rename' | 'add' | 'move' | 'delete'; node: NodeRef } | null
const keyOf = (n: NodeRef): string => `${n.kind}:${n.id}`

/**
 * The builder of the organigram: directions › departments › teams › posts, with drag and drop (the browser's own, no library) and, for everything
 * a drag does, the same thing from the keyboard: each row has Redenumește, Adaugă, Mută and Șterge, arrows move between rows (Enter opens or closes one, F2 renames).
 * Nothing is decided here: every change goes to the server, which checks the rights, refuses what would leave a post answering to nobody, and lists what holds a deletion back.
 */
export function OrgBuilder({ data, draftId = null, history, issues, canAddScene }: { data: BuilderData; draftId?: string | null; history: HistoryView; issues: { errors: IssueView[]; warnings: IssueView[]; more: number }; canAddScene: boolean }) {
  const router = useRouter()
  const { t, lang } = useT()
  const [pending, start] = useTransition()
  const [open, setOpen] = useState<Set<string>>(() => new Set(data.directions.length === 1 ? [`direction:${data.directions[0].id}`] : []))
  const [panel, setPanel] = useState<Panel>(null)
  const [message, setMessage] = useState<StepResult | null>(null)
  const dragging = useRef<NodeRef | null>(null)
  const [over, setOver] = useState<string | null>(null)
  /** The row last pressed: on a touch screen its actions show under it (there is no hover to bring them up). */
  const [sel, setSel] = useState<string | null>(null)

  const idx = useMemo(() => {
    const subsOf = new Map<string, BuilderData['subdepartments']>()
    for (const s of data.subdepartments) (subsOf.get(s.department_id) ?? subsOf.set(s.department_id, []).get(s.department_id)!).push(s)
    const postsOf = new Map<string, Post[]>()
    const kids = new Map<string, Post[]>()
    for (const p of data.posts) {
      if (p[5]) (postsOf.get(p[5]) ?? postsOf.set(p[5], []).get(p[5])!).push(p)
      if (p[3]) (kids.get(p[3]) ?? kids.set(p[3], []).get(p[3])!).push(p)
    }
    for (const l of postsOf.values()) l.sort((a, b) => natural(a[0], b[0]))
    for (const l of kids.values()) l.sort((a, b) => natural(a[0], b[0]))
    const depsOf = new Map<string, BuilderData['departments']>()
    for (const d of data.departments) (depsOf.get(d.direction_id) ?? depsOf.set(d.direction_id, []).get(d.direction_id)!).push(d)
    const byId = new Map(data.posts.map((p) => [p[0], p]))
    return { subsOf, postsOf, kids, depsOf, byId }
  }, [data])

  const send = (op: Op, done?: () => void) =>
    start(async () => {
      const r = await runOpAction(op, draftId)
      setMessage(r)
      if (r.ok) {
        setPanel(null)
        done?.()
        router.refresh()
      }
    })
  const step = (fn: () => Promise<StepResult>) =>
    start(async () => {
      const r = await fn()
      setMessage(r)
      if (r.ok) router.refresh()
    })

  const toggle = (n: NodeRef) =>
    setOpen((s) => {
      const next = new Set(s)
      if (!next.delete(keyOf(n))) next.add(keyOf(n))
      return next
    })

  const onTreeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLSelectElement)) {
      e.preventDefault()
      step(() => (e.shiftKey ? redoAction() : undoAction(draftId)))
      return
    }
    const target = e.target as HTMLElement
    if (!target.matches('button[data-row]')) return
    const rows = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-row]')]
    const at = rows.indexOf(target as HTMLButtonElement)
    const kind = target.dataset.kind as NodeRef['kind']
    const id = target.dataset.id ?? ''
    const node = { kind, id }
    const stop = () => e.preventDefault()
    if (e.key === 'ArrowDown') {
      stop()
      rows[at + 1]?.focus()
    } else if (e.key === 'ArrowUp') {
      stop()
      rows[at - 1]?.focus()
    } else if (e.key === 'ArrowRight' && target.getAttribute('aria-expanded') === 'false') {
      stop()
      toggle(node)
    } else if (e.key === 'ArrowLeft' && target.getAttribute('aria-expanded') === 'true') {
      stop()
      toggle(node)
    } else if (e.key === 'F2') {
      stop()
      setPanel({ kind: 'rename', node })
    } else if (e.key === 'Delete') {
      stop()
      setPanel({ kind: 'delete', node })
    }
  }

  const row = (node: NodeRef, depth: number, title: ReactNode, opts: { meta?: ReactNode; expandable: boolean; level?: number; draggable?: boolean; name: string; children?: () => ReactNode }) => {
    const k = keyOf(node)
    const expanded = open.has(k)
    const add = addKindUnder(node.kind, opts.level)
    const isOver = over === k
    return (
      <li key={k} role="treeitem" aria-level={depth + 1} aria-expanded={opts.expandable ? expanded : undefined} aria-selected={false} data-node={k}>
        <div
          data-sel={sel === k ? '' : undefined}
          className={`org-node group relative flex items-center gap-x-3 rounded-ctl border px-3 py-1.5 [@media(hover:none)]:min-h-11 [@media(hover:none)]:flex-wrap ${isOver ? 'border-dashed border-brand bg-brand-tint' : 'border-transparent hover:bg-hover'} ${opts.draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
          style={{ marginLeft: `calc(${depth} * var(--org-indent, 1.5rem))` }}
          draggable={opts.draggable === true && !pending}
          onDragStart={(e) => {
            dragging.current = node
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', k)
          }}
          onDragEnd={() => {
            dragging.current = null
            setOver(null)
          }}
          onDragOver={(e) => {
            if (dragging.current && dropOp(dragging.current, node)) {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              setOver(k)
            }
          }}
          onDragLeave={() => setOver((o) => (o === k ? null : o))}
          onDrop={(e) => {
            e.preventDefault()
            const op = dragging.current ? dropOp(dragging.current, node) : null
            dragging.current = null
            setOver(null)
            if (op) send(op)
          }}
        >
          <span aria-hidden="true" className="w-3 shrink-0 text-center text-ink-3">{opts.draggable ? '⋮' : ''}</span>
          <button type="button" data-row="" data-kind={node.kind} data-id={node.id} aria-expanded={opts.expandable ? expanded : undefined} onClick={() => (setSel(k), opts.expandable ? toggle(node) : setPanel({ kind: 'rename', node }))} className={`flex min-w-0 max-w-full shrink items-center gap-2 text-left ${TITLE[node.kind]}`}>
            <span aria-hidden="true" className="inline-block w-3 text-ink-3">{opts.expandable ? (expanded ? '▾' : '▸') : ''}</span>
            <span className="truncate">{title}</span>
          </button>
          {opts.meta && <span className="ds-subtitle min-w-0 max-w-full truncate [@media(hover:none)]:basis-full [@media(hover:none)]:whitespace-normal [@media(hover:none)]:pl-8">{opts.meta}</span>}
          {isOver && <span className="ds-body font-semibold text-brand-ink">{t('org.t.drop')}</span>}
          <span className="org-row-actions pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 gap-1 rounded-ctl bg-surface px-1 opacity-0 shadow-[var(--ds-shadow-1)] transition-opacity duration-(--ds-dur-fast) group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
            <RowButton label={t('org.t.rename')} aria={t('org.t.rename.aria', { name: opts.name })} onClick={() => setPanel({ kind: 'rename', node })} />
            {add && <RowButton label={t('org.t.add')} aria={t('org.t.add.aria', { kind: kindName(t, node.kind), name: opts.name })} onClick={() => setPanel({ kind: 'add', node })} />}
            {opts.draggable && <RowButton label={t('org.t.move')} aria={t('org.t.move.aria', { name: opts.name })} onClick={() => setPanel({ kind: 'move', node })} />}
            <RowButton label={t('org.t.delete')} aria={t('org.t.delete.aria', { name: opts.name })} onClick={() => setPanel({ kind: 'delete', node })} />
          </span>
        </div>
        {panel && panel.kind === 'delete' && keyOf(panel.node) === k && <DeletePanel node={node} name={opts.name} busy={pending} onCancel={() => setPanel(null)} onConfirm={() => send({ t: 'delete', node })} />}
        {panel && panel.kind !== 'delete' && keyOf(panel.node) === k && (
          <div className="mb-1 ml-6 rounded-card border border-edge bg-sunken p-3" style={{ marginLeft: `calc(${depth + 1} * var(--org-indent, 1.5rem) + 0.5rem)` }}>
            {panel.kind === 'rename' && <RenamePanel name={opts.name} busy={pending} onCancel={() => setPanel(null)} onSave={(name) => send({ t: 'rename', node, name })} />}
            {panel.kind === 'add' && add && <AddPanel kind={kindName(t, node.kind)} busy={pending} onCancel={() => setPanel(null)} onSave={(name) => send({ t: 'add', kind: add.kind, parent: node, name }, () => setOpen((s) => new Set(s).add(k)))} />}
            {panel.kind === 'move' && <MovePanel node={node} data={data} idx={idx} level={opts.level} busy={pending} onCancel={() => setPanel(null)} onMove={(to) => send({ t: 'move', node, to })} />}
          </div>
        )}
        {opts.expandable && expanded && opts.children && <ul role="group">{opts.children()}</ul>}
      </li>
    )
  }

  const postRow = (p: Post, depth: number): ReactNode => {
    const subs = idx.kids.get(p[0]) ?? []
    return row({ kind: 'post', id: p[0] }, depth, <>{p[1]}</>, {
      name: `${p[1]} (${p[0]})`,
      meta: (
        <>
          {t(LEVEL_KEY[p[2]])} · {p[6]} · {p[7]} <span className="ds-body">{p[0]}</span>
        </>
      ),
      expandable: subs.length > 0,
      level: p[2],
      draggable: p[2] >= 3,
      children: () => subs.map((c) => postRow(c, depth + 1)),
    })
  }

  const subRow = (s: BuilderData['subdepartments'][number], depth: number): ReactNode => {
    const posts = idx.postsOf.get(s.id) ?? []
    const ids = new Set(posts.map((p) => p[0]))
    const tops = posts.filter((p) => !p[3] || !ids.has(p[3]))
    return row({ kind: 'subdepartment', id: s.id }, depth, s.name, {
      name: s.name,
      meta: `${t('org.t.posts', { n: posts.length })}${s.deployment !== 'Central' ? ` · ${s.deployment} ×${s.units}` : ''}`,
      expandable: true,
      draggable: true,
      children: () => (tops.length === 0 ? [<li key="empty" className="px-8 py-1 text-xs text-ink-3">{t('org.t.noPosts')}</li>] : tops.map((p) => postRow(p, depth + 1))),
    })
  }

  const departmentRow = (d: BuilderData['departments'][number], depth: number): ReactNode =>
    row({ kind: 'department', id: d.id }, depth, `${d.code} · ${d.name}`, {
      name: d.name,
      meta: d.head ? <>{t('org.t.head', { name: d.head })}</> : <Badge tone="warn">{t('org.t.noHead')}</Badge>,
      expandable: true,
      draggable: true,
      children: () => (idx.subsOf.get(d.id) ?? []).map((s) => subRow(s, depth + 1)),
    })

  const undoNote = draftId === null ? t('org.t.undo.note') : t('org.t.draft.holds', { changes: history.draft_ops === 1 ? t('org.changes.one') : t('org.changes.many', { n: history.draft_ops ?? 0 }) })
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5" onKeyDown={onTreeKey}>
      <div className="flex items-center gap-2 sm:flex-wrap" role="toolbar" aria-label={t('org.t.undoRedo')}>
        <Button variant="ghost" className="!py-1" disabled={pending || !history.can_undo} aria-keyshortcuts="Control+Z Meta+Z" onClick={() => step(() => undoAction(draftId))}>{t('org.t.undo')}</Button>
        {draftId === null && <Button variant="ghost" className="!py-1" disabled={pending || !history.can_redo} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z" onClick={() => step(() => redoAction())}>{t('org.t.redo')}</Button>}
        <span className="text-xs text-ink-3 max-sm:hidden">{undoNote}</span>
        {pending && <span className="text-xs text-ink-3" aria-live="polite">{t('org.t.working')}</span>}
        {/* on a phone the toolbar is one row: the three ways to open the tree and the note sit in a menu */}
        <span className="ml-auto sm:hidden">
          <Popover label={<span aria-hidden="true" className="text-body leading-none">{'…'}</span>} triggerLabel={t('org.t.open.label')} triggerTestId="builder-view-menu" panelClass="grid gap-1">
            {(close) => (
              <>
                <DsButton type="button" variant="quiet" size="sm" className="!justify-start" onClick={() => (setOpen(new Set(data.directions.map((d) => `direction:${d.id}`))), close())}>{t('org.t.open.directions')}</DsButton>
                <DsButton type="button" variant="quiet" size="sm" className="!justify-start" onClick={() => (setOpen(new Set([...data.directions.map((d) => `direction:${d.id}`), ...data.departments.map((d) => `department:${d.id}`)])), close())}>{t('org.t.open.departments')}</DsButton>
                <DsButton type="button" variant="quiet" size="sm" className="!justify-start" onClick={() => (setOpen(new Set()), close())}>{t('org.t.collapse')}</DsButton>
                <p className="ds-body max-w-64 px-2 pt-1">{undoNote}</p>
              </>
            )}
          </Popover>
        </span>
        <span className="ml-auto flex flex-wrap gap-1 max-sm:hidden" role="group" aria-label={t('org.t.open.label')}>
          <DsButton type="button" variant="quiet" size="sm" onClick={() => setOpen(new Set(data.directions.map((d) => `direction:${d.id}`)))}>{t('org.t.open.directions')}</DsButton>
          <DsButton type="button" variant="quiet" size="sm" onClick={() => setOpen(new Set([...data.directions.map((d) => `direction:${d.id}`), ...data.departments.map((d) => `department:${d.id}`)]))}>{t('org.t.open.departments')}</DsButton>
          <DsButton type="button" variant="quiet" size="sm" onClick={() => setOpen(new Set())}>{t('org.t.collapse')}</DsButton>
        </span>
      </div>

      <div role="status" aria-live="polite" className="text-sm empty:hidden" data-testid="builder-message">
        {message && (message.ok ? <p className="text-ok-ink">{trBuilder(lang, message.message)}</p> : (
          <div className="rounded-ctl bg-scarlet-tint p-3 text-scarlet-ink">
            <p>{trBuilder(lang, message.error)}</p>
            {message.list && message.list.length > 1 && <ul className="mt-1 list-disc pl-5">{message.list.map((l) => <li key={l}>{trBuilder(lang, l)}</li>)}</ul>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <ul role="tree" aria-label={t('org.t.tree')} className="org-tree grid grid-cols-[minmax(0,1fr)] gap-1" data-testid="builder-tree">
            {data.directions.map((d) =>
              row({ kind: 'direction', id: d.id }, 0, `${d.nr}. ${d.name}`, {
                name: d.name,
                meta: d.director ? <>{t('org.t.director', { name: d.director })}</> : null,
                expandable: true,
                children: () => (idx.depsOf.get(d.id) ?? []).map((x) => departmentRow(x, 1)),
              }),
            )}
          </ul>
          <p className="ds-body mt-4">{t('org.t.help')}</p>
        </div>

        <aside className="grid content-start gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {data.scenes.length > 0 || canAddScene ? <Scenes scenes={data.scenes} canAdd={canAddScene} busy={pending} onSend={send} t={t} /> : null}
          <section aria-label={t('org.t.issues.label')} className="ds-card p-3 text-sm" data-testid="builder-issues">
            <h3 className="ds-title">{t('org.t.issues')}</h3>
            {issues.errors.length === 0 && issues.warnings.length === 0 && <p className="mt-1 text-ink-3">{t('org.t.issues.none')}</p>}
            {issues.errors.length > 0 && (
              <ul className="mt-1 grid gap-1 text-scarlet-ink">
                {issues.errors.map((i) => <li key={`${i.code}${i.message}`}>{t('org.t.error', { text: trBuilder(lang, i.message) })}</li>)}
              </ul>
            )}
            {issues.warnings.length > 0 && (
              <ul className="mt-1 grid gap-1 text-warn-ink">
                {issues.warnings.map((i) => <li key={`${i.code}${i.message}`}>{t('org.t.warning', { text: trBuilder(lang, i.message) })}</li>)}
              </ul>
            )}
            {issues.more > 0 && <p className="mt-1 text-xs text-ink-3">{t('org.t.more', { n: issues.more })}</p>}
          </section>
          {draftId === null && (
            <details aria-label={t('org.t.log.label')} className="ds-card p-3 text-sm tb-more" data-testid="builder-log">
              <summary className="ds-title">{t('org.t.log')} <span className="text-xs font-normal text-ink-3">{history.log.length}</span></summary>
              {history.log.length === 0 && <p className="mt-1 text-ink-3">{t('org.t.log.none')}</p>}
              <ol className="mt-1 grid gap-1">
                {history.log.map((l) => (
                  <li key={l.seq} className="text-xs">
                    <span className="text-ink-3">{l.at.slice(11, 16)} · {l.by_label ? trBuilder(lang, l.by_label) : t('org.t.system')} · {l.kind === 'edit' ? '' : `${t(`org.t.kind.${l.kind}` as Key)} · `}</span>
                    {trBuilder(lang, l.label)}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </aside>
      </div>
    </div>
  )
}

const kindName = (t: TFn, kind: string): string => t(`org.kind.${kind}` as Key)

function RowButton({ label, aria, onClick }: { label: string; aria: string; onClick(): void }) {
  return (
    <DsButton type="button" variant="quiet" size="sm" aria-label={aria} onClick={onClick}>
      {label}
    </DsButton>
  )
}

function RenamePanel({ name, busy, onSave, onCancel }: { name: string; busy: boolean; onSave(v: string): void; onCancel(): void }) {
  const [v, setV] = useState(name.replace(/ \([^)]*\)$/, ''))
  const { t } = useT()
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(v)
      }}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <label className="grid flex-1 gap-1 text-xs text-ink-3">
        {t('org.p.newName')}
        <input autoFocus className={field} value={v} maxLength={80} onChange={(e) => setV(e.target.value)} />
      </label>
      <Button type="submit" className="!py-1" disabled={busy || v.trim() === ''}>{t('org.p.save')}</Button>
      <Button type="button" variant="ghost" className="!py-1" onClick={onCancel}>{t('org.p.cancel')}</Button>
    </form>
  )
}

function AddPanel({ kind, busy, onSave, onCancel }: { kind: string; busy: boolean; onSave(v: string): void; onCancel(): void }) {
  const [v, setV] = useState('')
  const { t } = useT()
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(v)
      }}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <label className="grid flex-1 gap-1 text-xs text-ink-3">
        {t('org.p.nameOf', { kind })}
        <input autoFocus className={field} value={v} maxLength={80} onChange={(e) => setV(e.target.value)} />
      </label>
      <Button type="submit" className="!py-1" disabled={busy || v.trim() === ''}>{t('org.t.add')}</Button>
      <Button type="button" variant="ghost" className="!py-1" onClick={onCancel}>{t('org.p.cancel')}</Button>
    </form>
  )
}

function MovePanel({ node, data, idx, level, busy, onMove, onCancel }: { node: NodeRef; data: BuilderData; idx: { subsOf: Map<string, BuilderData['subdepartments']>; postsOf: Map<string, Post[]>; byId: Map<string, Post>; kids: Map<string, Post[]> }; level?: number; busy: boolean; onMove(to: NodeRef): void; onCancel(): void }) {
  const [to, setTo] = useState('')
  const { t } = useT()
  const groups: { label: string; options: { value: string; label: string }[] }[] = []
  if (node.kind === 'post') {
    for (const d of data.departments) {
      const options = (idx.subsOf.get(d.id) ?? []).map((s) => ({ value: `subdepartment:${s.id}`, label: t('org.p.team', { name: s.name }) }))
      // an execution post can also go under a team lead: that fixes which lead it answers to
      if ((level ?? 4) >= 4) for (const s of idx.subsOf.get(d.id) ?? []) for (const p of idx.postsOf.get(s.id) ?? []) if (p[2] === 3) options.push({ value: `post:${p[0]}`, label: t('org.p.under', { title: p[1], id: p[0], place: p[7] }) })
      if (options.length > 0) groups.push({ label: `${d.code} · ${d.name}`, options })
    }
  } else if (node.kind === 'subdepartment') groups.push({ label: t('org.stat.departments'), options: data.departments.map((d) => ({ value: `department:${d.id}`, label: `${d.code} · ${d.name}` })) })
  else if (node.kind === 'department') groups.push({ label: t('org.stat.directions'), options: data.directions.map((d) => ({ value: `direction:${d.id}`, label: `${d.nr}. ${d.name}` })) })
  const [kind, ...rest] = to.split(':')
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (to) onMove({ kind: kind as NodeRef['kind'], id: rest.join(':') })
      }}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <label className="grid min-w-[16rem] flex-1 gap-1 text-xs text-ink-3">
        {t('org.p.moveTo')}
        <select autoFocus className={field} value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">{t('org.p.pick')}</option>
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <Button type="submit" className="!py-1" disabled={busy || to === ''}>{t('org.p.moveHere')}</Button>
      <Button type="button" variant="ghost" className="!py-1" onClick={onCancel}>{t('org.p.cancel')}</Button>
    </form>
  )
}

function DeletePanel({ node, name, busy, onConfirm, onCancel }: { node: NodeRef; name: string; busy: boolean; onConfirm(): void; onCancel(): void }) {
  const [state, setState] = useState<{ loading: true } | { loading: false; error?: string; counts?: Record<string, number>; blockers?: { code: string; message: string }[] }>({ loading: true })
  useEffect(() => {
    let alive = true
    void impactAction(node.kind, node.id).then((r) => alive && setState(r.ok ? { loading: false, counts: r.impact.counts, blockers: r.impact.blockers } : { loading: false, error: r.error }))
    return () => {
      alive = false
    }
  }, [node.kind, node.id])
  const { t, lang } = useT()
  if (state.loading) {
    return (
      <ConfirmDialog title={t('org.del.title', { name })} confirmLabel={t('org.del.confirm')} onConfirm={onConfirm} onCancel={onCancel} confirmDisabled>
        <p>{t('org.del.checking', { name })}</p>
      </ConfirmDialog>
    )
  }
  const c = state.counts
  const blocked = !!state.error || (state.blockers?.length ?? 0) > 0
  return (
    <ConfirmDialog title={t('org.del.title', { name })} confirmLabel={t('org.del.confirm')} onConfirm={onConfirm} onCancel={onCancel} busy={busy} confirmDisabled={blocked}>
      <p className="font-semibold text-ink">{t('org.del.ask', { name })}</p>
      {state.error && <p className="text-scarlet-ink">{trBuilder(lang, state.error)}</p>}
      {c && !state.error && (
        <p>
          {t('org.del.goes', { list: [[c.posts, 'post'], [c.subdepartments, 'sub'], [c.departments, 'dep'], [c.directions, 'dir'], [c.workPoints, 'place']].filter(([n, k]) => k === 'post' || Number(n) > 0).map(([n, k]) => t(`org.del.${k}.${n === 1 ? 'one' : 'many'}` as Key, { n })).join(', ') })}
        </p>
      )}
      {state.blockers && state.blockers.length > 0 && (
        <div className="rounded-ctl bg-scarlet-tint p-3 text-scarlet-ink">
          <p className="font-semibold">{t('org.del.blocked')}</p>
          <ul className="mt-1 list-disc pl-5">
            {state.blockers.map((b) => <li key={b.code}>{trBuilder(lang, b.message)}</li>)}
          </ul>
        </div>
      )}
      <p className="text-xs text-ink-3">{t('org.del.undo')}</p>
    </ConfirmDialog>
  )
}

function Scenes({ scenes, canAdd, busy, onSend, t }: { scenes: BuilderData['scenes']; canAdd: boolean; busy: boolean; onSend(op: Op): void; t: TFn }) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [value, setValue] = useState('')
  const [removing, setRemoving] = useState<string | null>(null)
  return (
    <details aria-label={t('org.s.title')} className="ds-card p-3 text-sm tb-more" data-testid="builder-scenes">
      <summary className="ds-title">{t('org.s.title')} <span className="text-xs font-normal text-ink-3">{scenes.length}</span></summary>
      <p className="mt-1 text-xs text-ink-3">{t('org.s.note')}</p>
      <ul className="mt-2 grid gap-1">
        {scenes.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-1.5">
            {editing === s.id ? (
              <form
                className="flex flex-1 gap-1"
                onSubmit={(e) => {
                  e.preventDefault()
                  onSend({ t: 'rename', node: { kind: 'workpoint', id: s.id }, name: value })
                  setEditing(null)
                }}
              >
                <input autoFocus aria-label={t('org.s.newName', { name: s.name })} className={field} value={value} maxLength={80} onChange={(e) => setValue(e.target.value)} />
                <Button type="submit" className="!py-1" disabled={busy || value.trim() === ''}>OK</Button>
              </form>
            ) : (
              <>
                <span className="font-medium">{s.name}</span>
                <span className="text-xs text-ink-3">{t('org.t.posts', { n: s.posts })}</span>
                <span className="ml-auto flex gap-1">
                  <RowButton label={t('org.t.rename')} aria={t('org.s.rename.aria', { name: s.name })} onClick={() => (setEditing(s.id), setValue(s.name))} />
                  <RowButton label={t('org.t.delete')} aria={t('org.s.delete.aria', { name: s.name })} onClick={() => setRemoving(s.id)} />
                </span>
              </>
            )}
            {removing === s.id && (
              <ConfirmDialog title={t('org.del.title', { name: s.name })} confirmLabel={t('org.s.delete')} busy={busy} onCancel={() => setRemoving(null)} onConfirm={() => (onSend({ t: 'delete', node: { kind: 'workpoint', id: s.id } }), setRemoving(null))}>
                <p>{t('org.s.delete.text', { name: s.name, n: s.posts })}</p>
              </ConfirmDialog>
            )}
          </li>
        ))}
      </ul>
      {canAdd && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            onSend({ t: 'add_scene', ...(name.trim() ? { name } : {}) })
            setName('')
          }}
        >
          <label className="grid flex-1 gap-1 text-xs text-ink-3">
            {t('org.s.name')}
            <input className={field} value={name} maxLength={80} placeholder={t('org.s.ph')} onChange={(e) => setName(e.target.value)} />
          </label>
          <Button type="submit" variant="ghost" className="!py-1" disabled={busy}>{t('org.s.add')}</Button>
        </form>
      )}
    </details>
  )
}
