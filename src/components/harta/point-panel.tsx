import Link from 'next/link'
import type { Severity } from '../../domain/consola/types'
import { showDue, showSlotTime } from '../../domain/logistica/time'
import type { Slot } from '../../domain/logistica/types'
import { translator, type Key, type TFn } from '../../lib/i18n'
import { localeOf, type Lang } from '../../lib/i18n/lang'
import { trSignal as tr } from '../../lib/i18n/glossary-signals'
import type { WorkPointView } from '../../domain/structura/workpoint-view'
import { Badge } from '../ui/badge'

const SEVERITY: Record<Severity, { label: Key; tone: 'error' | 'warn' | 'neutral' }> = {
  3: { label: 'punct.sev.3', tone: 'error' },
  2: { label: 'punct.sev.2', tone: 'warn' },
  1: { label: 'punct.sev.1', tone: 'neutral' },
}

const hhmm = (local: string) => local.slice(11, 16)
const slotLine = (t: TFn, s: Slot) => t('punct.slot', { from: hhmm(s.starts_at), to: hhmm(s.ends_at) })
const at = (lang: Lang, iso: string) => new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Bucharest' }).format(new Date(iso))

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-5">
      <h3 id={id} className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-3">{title}</h3>
      {children}
    </section>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-ink-3">{children}</p>

/**
 * Everything about one work point, in the order the organiser asked for. The side panel of the map and the page of the work point draw
 * the same thing, and a 3D map opens the same panel. Central posts are listed here, never on the ground.
 */
export function WorkPointPanel({ view, closeHref, pageHref, lang = 'ro' }: { view: WorkPointView; closeHref?: string; pageHref?: string; lang?: Lang }) {
  const t = translator(lang)
  const { work_point: point, groups, posts_total, on_duty, programme, transports, tasks, signals, decisions, documents, events } = view
  const key = (s: string) => `${point.id}-${s}`
  const isCentral = point.kind === 'central'
  const quiet = ([['punct.decisions', decisions], ['punct.tasks', tasks], ['punct.transport', transports], ['punct.contracts', documents], ['punct.events', events]] as const).filter(([, list]) => list.length === 0).map(([k]) => t(k))
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{point.display_name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-3">
            <Badge tone="accent">{t(`punct.kind.${point.kind}` as Key)}</Badge>
            <Badge>{t('post.test')}</Badge>
            {point.display_name !== point.name && <span>{t('punct.inDoc', { name: point.name })}</span>}
          </p>
        </div>
        {closeHref && <Link href={closeHref} scroll={false} className="rounded-ctl px-2 py-1 text-sm text-ink-3 hover:bg-hover" aria-label={t('punct.close.aria')}>{t('punct.close')}</Link>}
      </div>
      {pageHref && <p className="mt-2 text-sm"><Link className="ds-link" href={pageHref}>{t('punct.open')}</Link></p>}

      <Section id={key('acum')} title={t('punct.now')}>
        {programme && (
          <div className="mb-3 grid gap-1 text-sm" data-testid="program-punct">
            {programme.current ? (
              <p><span className="text-ink-3">{t('punct.playing')} </span><span className="font-semibold">{programme.current.act}</span>, {slotLine(t, programme.current)}</p>
            ) : (
              <p className="text-ink-3">{t('punct.playing.none')}</p>
            )}
            {programme.next ? (
              <p><span className="text-ink-3">{t('punct.next')} </span><span className="font-semibold">{programme.next.act}</span>, {showSlotTime(programme.next.starts_at)}</p>
            ) : (
              <p className="text-ink-3">{t('punct.next.none')}</p>
            )}
            {programme.today.length > 0 && <p className="text-xs text-ink-3">{t('punct.today', { list: programme.today.map((s) => `${s.act} (${hhmm(s.starts_at)})`).join(', ') })}</p>}
          </div>
        )}
        {signals.length === 0 ? (
          <Empty>{t('punct.calm')}</Empty>
        ) : (
          <ul className="grid gap-2">
            {signals.map((s) => (
              <li key={s.id} className="rounded-ctl border border-edge bg-sunken p-3 text-sm">
                <Badge tone={SEVERITY[s.severity].tone}>{t(SEVERITY[s.severity].label)}</Badge>
                <p className="mt-1 font-semibold">{tr(lang, s.title)}</p>
                <p className="text-ink-3">{tr(lang, s.detail)}</p>
                <Link className="mt-1 inline-block ds-link" href={s.href}>{t('punct.resolve')}</Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!isCentral && (
        <Section id={key('tura')} title={t('punct.duty')}>
          {on_duty.length === 0 ? (
            <Empty>{t('punct.duty.none')}</Empty>
          ) : (
            <ul className="grid gap-1 text-sm" data-testid="de-tura">
              {on_duty.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                  <Link className="ds-link" href={`/consola/post/${encodeURIComponent(p.id)}`}>{p.holder}</Link>
                  <span className="text-ink-3">{p.title}</span>
                  <Badge>{t(`post.shift.${p.shift}` as Key).split(',')[0]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section id={key('posturi')} title={isCentral ? t('punct.posts.central', { n: posts_total }) : t('punct.posts', { n: posts_total })}>
        {groups.length === 0 ? (
          <Empty>{t('punct.posts.none')}</Empty>
        ) : (
          <div className="grid gap-2">
            {groups.map((g) => (
              <details key={g.department?.id ?? 'fara'} className="rounded-ctl border border-edge bg-sunken px-3 py-2 text-sm">
                <summary className="cursor-pointer">
                  <span className="font-semibold">{g.department ? `${g.department.code} · ${g.department.name}` : t('punct.directors')}</span>
                  <span className="text-ink-3"> ({g.posts.length})</span>
                </summary>
                <ul className="mt-2 grid gap-1">
                  {g.posts.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                      <Link className="ds-link" href={`/consola/post/${encodeURIComponent(p.id)}`}>{p.title}</Link>
                      <span>{p.holder}</span>
                      <span className="text-xs text-ink-3">{t(`post.level.${p.level}` as Key)}, {p.shift === 'birou' ? t('punct.office') : t('punct.shift', { shift: p.shift })}</span>
                    </li>
                  ))}
                </ul>
                {g.department && <p className="mt-2"><Link className="ds-link" href={`/consola/departament/${encodeURIComponent(g.department.id)}`}>{t('punct.depPage')}</Link></p>}
              </details>
            ))}
          </div>
        )}
      </Section>

      {decisions.length > 0 && (
        <Section id={key('decizii')} title={t('punct.decisions')}>
          <ul className="grid gap-1 text-sm">
            {decisions.map((d) => (
              <li key={d.id}>
                <Link className="ds-link" href={`/consola/decizii?punct=${encodeURIComponent(point.id)}#${d.id}`}>{d.what}</Link>
                <span className="text-ink-3">{d.chosen ? t('dec.chosen.inline', { chosen: d.chosen }) : t('dec.open.inline')}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tasks.length > 0 && (
        <Section id={key('sarcini')} title={t('punct.tasks')}>
          <ul className="grid gap-2 text-sm">
            {tasks.map((task) => (
              <li key={task.id}>
                <p className="font-semibold">{task.title}</p>
                <p className="text-ink-3">{t('punct.task.due', { owner: task.owner, due: showDue(task.due_at) })}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {transports.length > 0 && (
        <Section id={key('transport')} title={t('punct.transport')}>
          <ul className="grid gap-1 text-sm">
            {transports.map((tp) => (
              <li key={tp.id}>{tp.label} <span className="text-ink-3">{t('punct.transport.from', { from: tp.from, time: showSlotTime(tp.departs_at) })}</span></li>
            ))}
          </ul>
        </Section>
      )}

      {documents.length > 0 && (
        <Section id={key('contracte')} title={t('punct.contracts')}>
          <ul className="grid gap-1 text-sm">
            {documents.map((d) => (
              <li key={d.id}><Link className="ds-link" href="/consola/juridic">{d.name}</Link></li>
            ))}
          </ul>
        </Section>
      )}

      {events.length > 0 && (
        <Section id={key('evenimente')} title={t('punct.events')}>
          <ul className="grid gap-2 text-sm">
            {events.map((e) => (
              <li key={e.id}>
                <p><span className="font-semibold">{e.title}</span> <span className="text-xs text-ink-3">{at(lang, e.at)}</span></p>
                {e.detail && <p className="text-ink-3">{e.detail}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {/* a section with nothing in it is not drawn: one quiet line names them instead of five headings that say „nimic” */}
      {quiet.length > 0 && <p className="mt-5 text-sm text-ink-3" data-testid="punct-nothing">{t('punct.nothing', { list: quiet.join(', ') })}</p>}
    </div>
  )
}
