import type { ReactNode } from 'react'
import Link from 'next/link'
import type { MissionRow, SubmissionRow } from '../../domain/frontrow/queries'
import type { SubmissionStatus } from '../../domain/frontrow/state'
import type { AccreditationState } from '../../domain/acreditari/types'
import type { Key, TFn } from '../../lib/i18n'
import { trFrontrow } from '../../lib/i18n/glossary-frontrow'
import { formatDate, formatTime, type Lang } from '../../lib/i18n/lang'
import { Badge, type BadgeTone } from '../ds/badge'
import { Card } from '../ds/card'
import { Notice } from '../ds/page'

const STATE_TONE: Record<MissionRow['state'], BadgeTone> = { open: 'ok', closed: 'neutral', expired: 'neutral', proposed: 'warn', declined: 'scarlet', retired: 'neutral' }
const STATUS_TONE: Record<SubmissionStatus, BadgeTone> = { de_aprobat: 'warn', aprobata: 'ok', respinsa: 'scarlet' }

export const StateBadge = ({ state, t }: { state: MissionRow['state']; t: TFn }) => <Badge tone={STATE_TONE[state]}>{t(`fr.miss.state.${state}`)}</Badge>
export const StatusBadge = ({ status, t }: { status: SubmissionStatus; t: TFn }) => <Badge tone={STATUS_TONE[status]}>{t(`fr.sub.status.${status}`)}</Badge>

/** Marks seed data: the artists, fans and missions of the demo are invented and say so. */
export const DemoTag = ({ t }: { t: TFn }) => <Badge tone="neutral">{t('fr.demo.tag')}</Badge>

/** The label that says a number is the demo model. It is next to every number of views. */
export const ModelTag = ({ t }: { t: TFn }) => (
  <Badge tone="brand" title={t('fr.me.viewsNote')}>
    {t('fr.me.model')}
  </Badge>
)

/** The facts of a mission in two quiet lines: its state, its kind and the demo label, then who, which song, until when and for how many points. */
export function MissionMeta({ row, t, lang }: { row: MissionRow; t: TFn; lang: Lang }) {
  const { mission, artist, state } = row
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <StateBadge state={state} t={t} />
        <Badge tone="brand">{t(`fr.miss.type.${mission.type}`)}</Badge>
        {(artist?.demo || mission.demo) && <DemoTag t={t} />}
      </div>
      <p className="ds-subtitle ds-num">
        {artist ? `${t('fr.miss.by', { name: artist.name })} · ` : ''}{mission.song ? `${mission.song} · ` : ''}{t('fr.miss.deadline', { date: formatDate(lang, mission.deadline) })}{state === 'retired' ? '' : ` · ${t('fr.miss.points', { n: mission.basePoints })}`}
      </p>
      {state === 'retired' && <p className="ds-body">{t('fr.miss.retiredNote')}</p>}
    </div>
  )
}

/** One mission as a card: a link to its page (the points on the right, a chevron), or a plain card where the page is not for this reader. */
export function MissionCard({ row, t, lang, href, footer }: { row: MissionRow; t: TFn; lang: Lang; href?: string; /** The actions on this mission, inside its card (only for a card that is not a link). */ footer?: ReactNode }) {
  const { mission, artist, state } = row
  const body = (
    <Card interactive={!!href} className="grid gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StateBadge state={state} t={t} />
        <Badge tone="brand">{t(`fr.miss.type.${mission.type}`)}</Badge>
        {(artist?.demo || mission.demo) && <DemoTag t={t} />}
        {state !== 'retired' && <span className="ds-title ds-num ml-auto whitespace-nowrap">{t('fr.miss.points', { n: mission.basePoints })}</span>}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="ds-title">{trFrontrow(lang, mission.title)}</p>
        {href && <span className="ds-rowlink-chev" aria-hidden="true" />}
      </div>
      <p className="ds-subtitle ds-num">
        {artist ? t('fr.miss.by', { name: artist.name }) : ''}{mission.song ? ` · ${mission.song}` : ''} · {t('fr.miss.deadline', { date: formatDate(lang, mission.deadline) })}
      </p>
      {state === 'retired' && <p className="ds-body">{t('fr.miss.retiredNote')}</p>}
      {!href && footer}
    </Card>
  )
  return href ? (
    <Link href={href} className="block rounded-card">
      {body}
    </Link>
  ) : (
    body
  )
}

const HOST_TONE = 'neutral' as const

/** A proof link: the network it belongs to and the link itself. Only a validated http(s) address is ever stored, so it is safe as a link. */
export function ProofLink({ s, t }: { s: SubmissionRow['submission']; t: TFn }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge tone={HOST_TONE}>{t(`fr.host.${s.host}`)}</Badge>
      <a href={s.link} target="_blank" rel="noopener noreferrer nofollow" className="ds-link text-footnote">
        {t('fr.sub.openLink')}
      </a>
    </span>
  )
}

const ACCRED_TONE: Record<AccreditationState, BadgeTone> = { activa: 'ok', retrasa: 'scarlet', expirata: 'neutral', inca_nevalabila: 'warn' }

export interface AccreditationShown {
  code: string
  qr: string
  state: AccreditationState
  zones: string[]
  validUntil: string
}

/**
 * The demo accreditation of an approved reward, on the fan's own panel: the QR and the written code the gate reads, what it opens and until when, and a plain
 * word when the organiser stopped it. It carries the demo label and says it is not a ticket. A stopped or run-out badge is drawn dimmed, as on the staff page.
 */
export function AccreditationCard({ shown, t, lang }: { shown: AccreditationShown; t: TFn; lang: Lang }) {
  const usable = shown.state === 'activa'
  return (
    <Notice tone={shown.state === 'retrasa' ? 'scarlet' : 'brand'} data-testid="demo-accreditation" data-state={shown.state} className="grid justify-items-center gap-2 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <strong>{t('fr.req.accred')}</strong>
        <Badge tone={ACCRED_TONE[shown.state]} data-testid="accred-state">
          {t(`fr.req.accredState.${shown.state}` as Key)}
        </Badge>
      </div>
      <div role="img" aria-label={t('fr.req.accredQr')} className="w-full max-w-[14rem] rounded-xl bg-white p-2 [&>svg]:h-auto [&>svg]:w-full" style={usable ? undefined : { opacity: 0.35 }} dangerouslySetInnerHTML={{ __html: shown.qr }} />
      <p className="ds-title ds-num select-all break-all" data-testid="accred-code">
        {shown.code}
      </p>
      <p className="ds-subtitle">{t('fr.req.accredZones', { zones: shown.zones.join(', ') })}</p>
      <p className="ds-subtitle ds-num">{t('fr.req.accredUntil', { to: `${formatDate(lang, shown.validUntil)}, ${formatTime(lang, shown.validUntil)}` })}</p>
      {shown.state === 'retrasa' && <p className="ds-body font-semibold">{t('fr.req.accredRevoked')}</p>}
      <p className="ds-body">{t('fr.req.accredNote')}</p>
    </Notice>
  )
}
