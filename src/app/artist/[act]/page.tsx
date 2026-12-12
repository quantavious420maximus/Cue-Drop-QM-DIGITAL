import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { LiveBar } from '../../../components/live/live-bar'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { artistBySlug } from '../../../domain/frontrow/queries'
import { readState } from '../../../domain/frontrow/store'
import { artistView } from '../../../domain/incident/artist-view'
import type { ArtistReport } from '../../../domain/incident/types'
import { liveHead } from '../../../domain/live/since'
import { showDue, showSlotTime } from '../../../domain/logistica/time'
import { studioWho } from '../../../domain/studio/roles'
import { artistStudio } from '../../../domain/studio/views'
import type { TFn } from '../../../lib/i18n'
import { formatNumber, type Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { currentAccess, liveIdentity, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { ReportForms } from './forms'
import { StudioCard } from './studio-card'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Page } from '../../../components/ds/page'
import { trProgramme } from '../../../lib/i18n/glossary-programme'
import { pageTitle } from '../../../lib/i18n/titles'
import { LangProvider } from '../../../lib/i18n/client'
import { ArtistMessageCard } from '../../../components/mesaj-artist/artist-card'
import { CONSENT_TEXT, CONSENT_VERSION } from '../../../domain/mesaj-artist/consent'
import { artistCardView } from '../../../domain/mesaj-artist/views'
import { heygenSetup, type HeygenEnv } from '../../../lib/heygen'
import { capOf } from '../../../lib/mesaj-artist-server'

export async function generateMetadata() {
  return pageTitle('Pagina artistului')
}

const TONE: Record<ArtistReport['status'], 'warn' | 'accent' | 'success'> = { nou: 'warn', in_lucru: 'accent', rezolvat: 'success' }

/** `1 minute`, `5 minutes`; in Romanian `1 minut`, `5 minute`, `30 de minute`: the way each language counts them. */
function minutesIn(lang: Lang, t: TFn, n: number): string {
  if (n === 1) return t('ar.minutes.one')
  const last = n % 100
  return t(lang === 'ro' && (last === 0 || last >= 20) ? 'ar.minutes.de' : 'ar.minutes.many', { n })
}

function ReportCard({ r, t, lang }: { r: ArtistReport; t: TFn; lang: Lang }) {
  return (
    <Card aria-labelledby="raspuns" className="border-warn">
      <h2 id="raspuns" className="ds-section-title">{t('ar.report.title')}</h2>
      <p className="mt-2">
        <Badge tone={TONE[r.status]}>{t(`ar.status.${r.status}`)}</Badge>
      </p>
      <p className="mt-2 text-sm">
        {r.kind === 'anulare' ? t('ar.report.cancel', { reason: r.reason ? t(`ar.reason.${r.reason}`) : t('ar.reason.none') }) : t('ar.report.late', { minutes: minutesIn(lang, t, r.minutes ?? 0) })}
        {r.note ? t('ar.report.note', { note: r.note }) : ''}
      </p>
      {r.decision && <p className="mt-2 text-sm">{t('ar.report.decided')} <span className="font-semibold">{trProgramme(lang, r.decision.option_label)}</span>.</p>}
    </Card>
  )
}

async function Content({ params }: { params: PageProps<'/artist/[act]'>['params'] }) {
  await connection() // the programme, the tasks and the organiser's answer change at runtime
  const { act } = await params
  const store = await readStore()
  await requireView(store, { page: 'artist', act: decodeURIComponent(act) })
  const live = await liveIdentity({ role: 'artist', subject: decodeURIComponent(act) })
  const view = artistView(store, decodeURIComponent(act), new Date())
  // the demo artist of „Mesajul artistului” is not an act of the programme: his page is the message card and nothing else
  const message = artistCardView(store, decodeURIComponent(act), capOf(process.env as HeygenEnv), new Date())
  if (!view && message) {
    const { t, lang } = await getT()
    const setup = heygenSetup(process.env as HeygenEnv)
    const owner = (await currentAccess())?.kind === 'owner'
    return (
      <LangProvider lang={lang}>
        <div className="grid gap-6">
          {/* the page keeps itself up to date: what is done on another device (the phone that records the voice) shows here, and the organiser's answer arrives by itself */}
          <LiveBar role={live.role} subject={live.subject} initialSeq={liveHead(store)} />
          {owner && <p><Link className="ds-link" href="/telecomanda" prefetch={false} data-testid="mesaj-back-remote">{t('ma.page.backRemote')}</Link></p>}
          <header>
            <p className="ds-eyebrow">{t('ma.page.eyebrow')}</p>
            <h1 className="ds-pagehead-title">{message.name}</h1>
            <p className="ds-subtitle mt-1" data-testid="mesaj-demo-artist">{t('ma.page.demo')}</p>
          </header>
          <ArtistMessageCard view={message} setup={{ connected: setup.connected, missing: setup.missing, voice: setup.voice, canUpload: !setup.missing.includes('HEYGEN_API_KEY') }} consentText={CONSENT_TEXT[lang]} consentVersion={CONSENT_VERSION} />
        </div>
      </LangProvider>
    )
  }
  // an act that is not in the programme but has Frontrow missions has its Frontrow page and nothing else; an act that is in the programme has no Frontrow data, so this page has no Frontrow card
  if (!view) return artistBySlug(readState(store), decodeURIComponent(act)) ? redirect(`/artist/${act}/misiuni`) : notFound()
  const { fans } = view
  const { t, lang } = await getT()
  const num = (n: number) => formatNumber(lang, Math.round(n))
  const studio = artistStudio(store, studioWho(store, await currentAccess(), new Date()), decodeURIComponent(act), new Date())
  const active = view.report && view.report.status !== 'rezolvat'

  return (
    <div className="grid gap-6">
      <LiveBar role={live.role} subject={live.subject} initialSeq={liveHead(store)} />
      <header>
        <p className="ds-eyebrow">{t('ar.eyebrow')}</p>
        <h1 className="ds-pagehead-title">{view.name}</h1>
        <p className="ds-subtitle mt-1">{t('ar.testData')}</p>
        <p className="ds-body mt-1" data-testid="artist-edition">{t('ar.edition')}</p>
      </header>

      {view.report && <ReportCard r={view.report} t={t} lang={lang} />}

      <Card aria-labelledby="program">
        <h2 id="program" className="ds-section-title">{t('ar.program')}</h2>
        <ul className="mt-3 grid gap-3">
          {view.slots.map((s) => (
            <li key={s.id} className="ds-subtitle">
              <p className={`font-semibold text-ink ${s.change?.kind === 'anulat' ? 'line-through' : ''}`}>{t('ar.slot', { stage: s.stage, from: showSlotTime(s.starts_at, lang), to: s.ends_at.slice(11) })}</p>
              {s.change?.kind === 'mutat' && <p className="text-warn-ink">{t('ar.slot.moved', { from: showSlotTime(s.change.from_starts_at ?? s.starts_at, lang) })}</p>}
              {s.change?.kind === 'anulat' && <p className="text-scarlet-ink">{t('ar.slot.cancelled')}</p>}
              {s.change?.kind === 'inlocuit' && <p className="text-warn-ink">{t('ar.slot.replaced', { was: s.change.from_act ? t('ar.slot.replaced.was', { act: s.change.from_act }) : '' })}</p>}
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-labelledby="drum">
        <h2 id="drum" className="ds-section-title">{t('ar.road')}</h2>
        {view.transports.length === 0 ? (
          <p className="ds-subtitle mt-2">{t('ar.road.none')}</p>
        ) : (
          <ul className="ds-subtitle mt-3 grid gap-2">
            {view.transports.map((tr) => (
              <li key={tr.id}>
                <span className="font-semibold text-ink">{trProgramme(lang, tr.label)}</span>: {t('ar.road.leg', { from: tr.from, at: showSlotTime(tr.departs_at, lang), supplier: tr.supplier ? ` (${tr.supplier})` : '' })}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card aria-labelledby="sarcini">
        <h2 id="sarcini" className="ds-section-title">{t('ar.tasks')}</h2>
        {view.tasks.length === 0 ? (
          <p className="ds-subtitle mt-2">{t('ar.tasks.none')}</p>
        ) : (
          <ul className="ds-subtitle mt-3 grid gap-3">
            {view.tasks.map((task) => (
              <li key={task.id}>
                <p className="font-semibold text-ink">{trProgramme(lang, task.title)} {task.status === 'facut' && <Badge tone="success">{t('ar.tasks.done')}</Badge>}</p>
                <p className="text-ink-3">{t('ar.tasks.owner', { owner: task.owner, due: showDue(task.due_at, lang) })}</p>
                {task.source_sentence && <p className="text-ink-3">{t('ar.tasks.contract', { sentence: task.source_sentence })}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card aria-labelledby="fani">
        <h2 id="fani" className="ds-section-title">{t('ar.fans')}</h2>
        {fans.campaign_title === null ? (
          <p className="ds-subtitle mt-2">{t('ar.fans.none')}</p>
        ) : (
          <div className="ds-subtitle mt-2 grid gap-3">
            <p>{t('ar.fans.campaign', { title: fans.campaign_title, materials: fans.materials.length === 0 ? t('ar.fans.noMaterials') : fans.materials.map((m) => m.title).join('; ') })}</p>
            <p>
              <span className="text-2xl font-semibold" data-testid="views-artist">{num(fans.total_views)}</span> {t('ar.fans.views', { clips: fans.clips === 1 ? t('ar.fans.clip.one') : t('ar.fans.clip.many', { n: fans.clips }) })}
            </p>
            {fans.top.length > 0 && (
              <ol className="grid list-decimal gap-1 pl-5">
                {fans.top.map((f) => (
                  <li key={f.display_name}>{f.display_name}: {num(f.views)}</li>
                ))}
              </ol>
            )}
            <p>{t('ar.fans.prize')} {fans.prize_holder ? <span className="font-semibold">{t('ar.fans.prize.holder', { name: fans.prize_holder })}</span> : t('ar.fans.prize.none')}</p>
          </div>
        )}
      </Card>

      {studio.ok && <StudioCard view={studio.value} />}

      {!active || view.report?.status === 'nou' ? <ReportForms act={view.slug} name={view.name} /> : <p className="ds-subtitle">{t('ar.locked')}</p>}
    </div>
  )
}

export default function Artist({ params }: PageProps<'/artist/[act]'>) {
  return (
    <Page width="narrow" flush>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
