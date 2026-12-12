'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ThreadRow } from '../../domain/mesaje/views'
import { clockLabel } from '../../lib/live-client'
import { fetchThreads, markEverythingRead, type BoxArg } from '../../lib/mesaje-client'
import { MetricBody, type Metric } from '../ds/metric'
import { EmptyState } from '../ds/empty-state'
import { Button } from '../ds/button'
import { ThreadPanel } from './thread-panel'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'
import '../control/acum.css'

const POLL_MS = 3000

/**
 * One box of messages on the console: the threads of a department, of a post, or all of them, with their unread counts, and the open thread beside.
 * It asks the same read every few seconds while the tab is visible and never marks anything read by itself: opening a thread does.
 */
export function Mailbox({ box, label, filter }: { box: BoxArg; label: string; /** The choice of the box (a form of the page), shown at the top of the list. */ filter?: ReactNode }) {
  const { t, lang } = useT()
  const [threads, setThreads] = useState<ThreadRow[] | null | undefined>(undefined)
  const [open, setOpen] = useState<string | null>(null)
  const [view, setView] = useState<'all' | 'unread' | 'handoff'>('all')
  const [tick, setTick] = useState(0)
  const kind = box.box ?? null
  const id = box.boxId ?? null
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = async () => {
      if (!document.hidden) {
        const got = await fetchThreads({ box: kind, boxId: id })
        if (alive) setThreads(got)
      }
      if (alive) timer = setTimeout(run, POLL_MS)
    }
    void run()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [kind, id, tick])
  const unreadCount = (items: ThreadRow[]) => items.reduce((n, x) => n + x.unread, 0)
  const unread = unreadCount(threads ?? [])
  const again = () => setTick((n) => n + 1)
  // on a narrow screen the open thread stands under the list: bring it into view when one is chosen
  const pane = useRef<HTMLElement>(null)
  const choose = (thread: string) => {
    setOpen(thread)
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 1023.98px)').matches) pane.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }
  const handoffs = (threads ?? []).filter((x) => x.handoff_status).length
  const figures: (Metric & { id: typeof view })[] = [
    { id: 'all', art: 'chat', label: t('tda.msg.threads'), value: threads?.length ?? '…' },
    { id: 'unread', art: 'badge', label: t('tda.msg.unread'), value: threads ? unread : '…' },
    { id: 'handoff', art: 'people', label: t('tda.msg.handoffs'), value: threads ? handoffs : '…' },
  ]
  const visible = (threads ?? []).filter(th => view === 'all' || (view === 'unread' ? th.unread > 0 : !!th.handoff_status))
  return (
    <div className="grid min-w-0 gap-[var(--orbit-gap)]" data-testid="mailbox">
      <div className="ds-stats" data-kpi="" data-testid="mailbox-figures">
        {figures.map(k => (
          <button type="button" key={k.id} className="ds-card ds-stat" aria-pressed={view === k.id}
            aria-controls="mailbox-list" onClick={() => setView(k.id)}>
            <MetricBody {...k} />
          </button>
        ))}
      </div>
      <div className="mb-cols">
      <section aria-label={t('ctl.msg.boxAria', { label })} className="ac-panel grid min-w-0 content-start">
        <div className="ac-panel-head">
          <div>
            <h2 className="ds-section-title">{view === 'all' ? label : view === 'unread' ? t('tda.msg.unread') : t('tda.msg.handoffs')}</h2>
            <p className="ac-panel-sub" role="status">{threads ? t('ctl.msg.boxCount', { n: visible.length, u: unreadCount(visible) }) : ''}</p>
          </div>
          {view === 'all' && unread > 0 && <Button variant="secondary" size="sm" onClick={() => void markEverythingRead({ box: kind, boxId: id }).then(again)}>{t('ctl.msg.allRead')}</Button>}
        </div>
        {filter && <div className="mb-filter">{filter}</div>}
        {threads === undefined && <div className="org-skeleton mx-[1.1rem] mb-4" aria-busy="true" />}
        {threads === null && <p className="ac-quiet px-[1.1rem] pb-4">{t('ctl.msg.boxUnreadable')}</p>}
        {threads && visible.length === 0 && <p className="ac-quiet px-[1.1rem] pb-4"><span role="status">{view === 'all' ? t('ctl.msg.boxEmpty') : (lang === 'ro' ? 'Nicio conversație cu acest filtru.' : 'No matching conversations.')}</span></p>}
        <ul id="mailbox-list" className="mb-list">
          {visible.map((th) => (
            <li key={th.id} className="min-w-0">
              <button type="button" onClick={() => choose(th.id)} aria-current={open === th.id ? 'true' : undefined} className="mb-thread">
                <span className="mb-avatar" aria-hidden="true">{th.subject.trim().charAt(0)}</span>
                <span className="mb-subject max-sm:line-clamp-2" data-unread={th.unread > 0 ? '' : undefined}>{th.subject}</span>
                {th.unread > 0 ? <span className="mb-unread">{th.unread}</span> : <span />}
                <span className="mb-with max-sm:line-clamp-2">{tr(lang, th.with)}{th.handoff_status ? `, ${t('ctl.msg.handoffStatus', { s: tr(lang, th.handoff_status).toLowerCase() })}` : ''} · {clockLabel(th.last_at)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {/* nothing chosen: a short empty state on a wide screen, and no pane at all on a phone (the list is the page until a thread is opened) */}
      <section ref={pane} aria-label={t('ctl.msg.openThread')} className={`ac-panel mb-pane ${open ? '' : 'max-lg:hidden'}`} data-testid="thread-pane" data-empty={open ? undefined : ''}>
        {open ? <ThreadPanel id={open} box={{ box: kind, boxId: id }} stamp={tick} onChanged={again} /> : <EmptyState title={t('ctl.msg.pick.title')} subtitle={t('ctl.msg.pick')} />}
      </section>
      </div>
    </div>
  )
}
