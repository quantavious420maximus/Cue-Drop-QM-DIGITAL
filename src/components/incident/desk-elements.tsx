import type { Severity } from '../../domain/consola/types'
import type { TFn } from '../../lib/i18n'
import type { Lang } from '../../lib/i18n/lang'
import { elapsed, stamp, type LogItem } from './desk-model'
import { IncidentLink } from './incident-link'

const paths = {
  urgent: 'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v5m0 3v.1',
  important: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 8v5m0 3v.1',
  watch: 'M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  next: 'm9 6 6 6-6 6',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7-7-7 7 7 7',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
  down: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M6 18 18 6',
  ok: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  filter: 'M4 6h16M7 12h10m-7 6h4',
  lines: 'M4 6h16M4 12h16M4 18h10',
  different: 'M4 9h16M4 15h16M16 4 8 20',
  external: 'M5 19 19 5M7 5h12v12',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  activity: 'M2 12h5l3-9 4 18 3-9h5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 8v.1M12 12v4',
}

export function DeskIcon({ name }: { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" width="20" height="20"><path d={paths[name]} /></svg>
}

export function SeverityMark({ level, t }: { level: Severity; t: TFn }) {
  return <span className="id-severity" data-level={level}>
    <DeskIcon name={level === 3 ? 'urgent' : level === 2 ? 'important' : 'watch'} />
    {t(`punct.sev.${level}`)}
  </span>
}

export function LogState({ row, t }: { row: LogItem; t: TFn }) {
  return <span className="id-state" data-closed={!!row.closed}>
    <DeskIcon name={row.closed ? 'ok' : 'clock'} />
    <span>{t(row.closed ? 'jrn.closed' : 'jrn.open')}</span>
  </span>
}

export function LogFacts({ row, lang, t }: { row: LogItem; lang: Lang; t: TFn }) {
  const sameDay = !row.closed || row.closed.slice(0, 10) === row.opened.slice(0, 10)
  const moment = (iso: string) => sameDay ? iso.slice(11, 19) : stamp(iso, lang, true)
  return <dl className="id-facts">
    <div><dt>{t('desk.place')}</dt><dd>{row.category}</dd></div>
    <div><dt>{t('desk.start')}</dt><dd><time dateTime={row.opened}>{moment(row.opened)}</time></dd></div>
    <div><dt>{t('desk.end')}</dt><dd>{row.closed ? <time dateTime={row.closed}>{moment(row.closed)}</time> : t('desk.running')}</dd></div>
    {row.closed && <div><dt>{t('desk.duration')}</dt><dd>{elapsed(row.opened, row.closed, t)}</dd></div>}
  </dl>
}

export function DeskBack({ history, t }: { history?: boolean; t: TFn }) {
  return <IncidentLink className="id-back no-print" href={history ? '/consola/jurnal' : '/consola/semnale'}>
    <DeskIcon name="back" /> {t(history ? 'desk.returnLog' : 'desk.returnAlerts')}
  </IncidentLink>
}
