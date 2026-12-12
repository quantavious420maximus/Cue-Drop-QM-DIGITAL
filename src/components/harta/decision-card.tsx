import Link from 'next/link'
import type { DecisionRow } from '../../domain/structura/decision-view'
import { Badge } from '../ui/badge'
import { translator, type TFn } from '../../lib/i18n'
import { localeOf, type Lang } from '../../lib/i18n/lang'
import '../control/acum.css'
import { HashOpen } from './hash-open'

const at = (lang: Lang, t: TFn, iso: string | null) => (iso ? new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Bucharest' }).format(new Date(iso)) : t('dec.notYet'))

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-0.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
    <dt className="text-ink-3">{label}</dt>
    <dd>{children}</dd>
  </div>
)

const PostLink = ({ post, t }: { post: { id: string; title: string; holder: string } | null; t: TFn }) =>
  post ? (
    <>
      <Link className="ds-link" href={`/consola/post/${encodeURIComponent(post.id)}`}>{post.title}</Link>, {post.holder}
    </>
  ) : (
    <span className="text-ink-3">{t('dec.notInStructure')}</span>
  )

/** The full record of a decision. A decision is never edited: the record shows who proposed, who decided, what they chose and why, and what replaced it. */
export function DecisionRecord({ row, children, lang = 'ro' }: { row: DecisionRow; children?: React.ReactNode; lang?: Lang }) {
  const t = translator(lang)
  const d = row.decision
  const status = row.superseded_by_id ? { label: t('dec.st.replaced'), tone: 'warn' as const } : d.decided_at ? { label: t('dec.st.taken'), tone: 'success' as const } : { label: t('dec.st.open'), tone: 'accent' as const }
  return (
    <details id={d.id} open={d.decided_at === null} className="dec-item" data-testid="decizie">
      {/* a link that names this decision (`#<id>`) opens it and brings it into view */}
      <HashOpen id={d.id} />
      <summary>
        <span className="dec-sum-text">
          <span className="dec-sum-title">{d.what}</span>
          <span className="dec-sum-sub">{d.id}, {row.where}</span>
        </span>
        <Badge tone={status.tone}>{status.label}</Badge>
        <span className="dec-chev" aria-hidden="true" />
      </summary>
      <div className="dec-body">
      <dl className="dec-record">
        <Row label={t('dec.f.where')}><Link className="ds-link" href={`/consola/punct/${encodeURIComponent(d.where_work_point_id)}`}>{row.where}</Link></Row>
        <Row label={t('dec.proposedBy')}><PostLink post={row.proposed_by} t={t} /> <span className="text-ink-3">({at(lang, t, d.created_at)})</span></Row>
        <Row label={t('dec.based')}>{d.based_on || <span className="text-ink-3">{t('dec.notWritten')}</span>}</Row>
        {d.data_source || row.sim ? (
          <Row label={t('dec.src')}>
            <span className="flex flex-wrap gap-2" data-testid="decizie-sursa" data-source={d.data_source ?? ''}>
              {d.data_source ? <Badge tone={d.data_source === 'live' ? 'success' : 'warn'}>{t(d.data_source === 'live' ? 'dec.src.live' : 'dec.src.sim')}</Badge> : null}
              {row.sim ? <Badge tone="warn">{t(row.sim === 'on' ? 'dec.sim.on' : 'dec.sim.ended')}</Badge> : null}
            </span>
          </Row>
        ) : null}
        <Row label={t('dec.f.options')}>
          <ul className="grid gap-1">
            {d.options.map((o) => (
              <li key={o.label} className={o.label === d.chosen ? 'font-semibold' : ''}>
                {o.label}{o.consequence ? <span className="font-normal text-ink-3">: {o.consequence}</span> : null}{o.label === d.chosen ? t('dec.chosenMark') : ''}
              </li>
            ))}
          </ul>
        </Row>
        <Row label={t('dec.decidedBy')}>{d.decided_at ? <><PostLink post={row.decided_by} t={t} /> <span className="text-ink-3">({at(lang, t, d.decided_at)})</span></> : <span className="text-ink-3">{t('dec.nobodyYet')}</span>}</Row>
        <Row label={t('dec.chosen')}>{d.chosen ?? <span className="text-ink-3">{t('dec.nothingYet')}</span>}</Row>
        <Row label={t('dec.why')}>{d.why ?? <span className="text-ink-3">{t('dec.nothingYet')}</span>}</Row>
        <Row label={t('dec.informed')}>
          {row.informed.length === 0 ? <span className="text-ink-3">{t('dec.nobody')}</span> : (
            <ul className="grid gap-0.5">
              {row.informed.map((p) => <li key={p.id}><PostLink post={p} t={t} /></li>)}
            </ul>
          )}
        </Row>
        <Row label={t('dec.tasks')}>{d.tasks.length === 0 ? <span className="text-ink-3">{t('dec.tasks.none')}</span> : <ul className="list-disc pl-5">{d.tasks.map((task) => <li key={task}>{task}</li>)}</ul>}</Row>
        <Row label={t('dec.changed')}>{d.changed || <span className="text-ink-3">{t('dec.changed.none')}</span>}</Row>
        {d.procedure_id && <Row label={t('dec.procedure')}>{d.procedure_id}</Row>}
        {row.supersedes && <Row label={t('dec.replaces')}><a className="ds-link" href={`#${row.supersedes.id}`}>{row.supersedes.id}: {row.supersedes.chosen}</a></Row>}
        {row.superseded_by_id && <Row label={t('dec.replacedBy')}><a className="ds-link" href={`#${row.superseded_by_id}`}>{row.superseded_by_id}</a></Row>}
      </dl>
      <p className="dec-note">{t('dec.note')}</p>
      {children}
      </div>
    </details>
  )
}
