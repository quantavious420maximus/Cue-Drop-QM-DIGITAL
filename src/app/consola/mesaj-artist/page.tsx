import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge, type BadgeTone } from '../../../components/ds/badge'
import { Card } from '../../../components/ds/card'
import { EmptyState } from '../../../components/ds/empty-state'
import { How, Intro, Notice, PageHeader } from '../../../components/ds/page'
import { Progress } from '../../../components/ds/progress'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { ClipPlayer } from '../../../components/mesaj-artist/clip-player'
import { ClipRow, DecisionButtons, DestinationChoice, PrepareButton, ScriptSourceSwitch } from '../../../components/mesaj-artist/organiser-forms'
import { voiceApi } from '../../../components/mesaj-artist/voice'
import { TEXT_MAX, TEXT_MIN } from '../../../domain/mesaj-artist/template'
import { SCRIPT_WAIT_MS, type JobStatus, type ProfileState } from '../../../domain/mesaj-artist/types'
import { organiserView } from '../../../domain/mesaj-artist/views'
import { heygenSetup, type HeygenEnv } from '../../../lib/heygen'
import type { Key } from '../../../lib/i18n'
import { LangProvider } from '../../../lib/i18n/client'
import { formatDate, formatTime } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { capOf } from '../../../lib/mesaj-artist-server'
import { bridgeConfigured, type BridgeEnv } from '../../../lib/punte'
import { requireView } from '../../../lib/session'
import { Aside, FigureRow, HeadActions, Workspace } from '../../../components/studio/workspace'
import { readStore } from '../../../twin/request'



export async function generateMetadata() {
  return pageTitle('Mesajul artistului')
}

const STATE_TONE: Record<ProfileState | 'awaiting_consent', BadgeTone> = { no_consent: 'neutral', no_portrait: 'neutral', no_sample: 'neutral', sample_running: 'brand', sample_failed: 'scarlet', awaiting_approval: 'warn', approved: 'ok', rejected: 'scarlet', awaiting_consent: 'neutral' }
const JOB_TONE: Record<JobStatus, BadgeTone> = { awaiting_script: 'brand', queued: 'neutral', processing: 'brand', ready: 'ok', failed: 'scarlet' }

/**
 * The organiser's side of „Mesajul artistului”: each artist with the consent, the text and the sample, and the decision; the clip prepared ahead for
 * the demo buyer; who writes the words of the buyers' clips; the buyers' clips with their status, the source of their text and the text itself; and how much of the day's cap is used. Only the organiser and the owner open it.
 */
async function Content() {
  await connection() // the jobs and the decisions change at runtime
  const store = await readStore()
  await requireView(store, { page: 'mesaj' })
  const { t, lang } = await getT()
  const env = process.env as HeygenEnv & BridgeEnv
  const bridge = bridgeConfigured(env)
  const seconds = SCRIPT_WAIT_MS / 1000
  const setup = heygenSetup(env)
  const view = organiserView(store, capOf(env), new Date())
  const stamp = (iso: string) => ({ date: formatDate(lang, iso), time: formatTime(lang, iso) })
  // who did it is kept as a role (`owner`, `organizator`, `artist:<act>`), never a name: it is shown as the role, in the language of the page
  const who = (by: string): string => t(`ma.org.by.${by.startsWith('artist') ? 'artist' : by === 'owner' ? 'owner' : 'organizator'}` as Key)
  const full = view.usage.used >= view.usage.cap
  // the approved sample as the content team and promotion get it: listed here, published nowhere
  const teams = view.artists.flatMap((a) => (a.sample && a.decision ? a.destinations.filter((d) => d !== 'thanks').map((to) => ({ slug: a.slug, name: a.name, to, at: a.decision?.at ?? '', script: a.sample?.script ?? '', lang: a.sample?.lang ?? 'ro' })) : []))

  return (
    <LangProvider lang={lang}>
      <PageHeader title={t('nav.mesaj-artist')} subtitle={<Intro text={t('ma.org.sub')} more={t('calm.about')} />} action={<HeadActions />} />
      <div className="grid gap-3">
        {!setup.connected && (
          <Notice tone="warn" role="status" data-testid="mesaj-not-connected">
            <strong>{t('ma.notConnected')}</strong>
            <span>{t('ma.notConnected.missing', { missing: setup.missing.join(', ') })}</span>
          </Notice>
        )}

        <FigureRow
          figures={[
            { art: 'mic', label: t('ma.org.artists'), value: view.artists.length, href: '#mesaj-artisti' },
            { art: 'people', label: t('ma.org.dest.list.title'), value: teams.length, href: '#mesaj-echipe' },
            { art: 'film', label: t('ma.org.clips'), value: view.clips.length, href: '#mesaj-clipuri' },
            { art: 'refund', label: t('tc.ma.waiting'), value: view.waiting.length, href: '#mesaj-clipuri' },
          ]}
        />

        <Workspace
          aside={
            <Aside title={t('tc.aside.title')}>
              <section aria-labelledby="mesaj-folosire" className="grid gap-2 rounded-ctl border border-edge bg-sunken/40 p-3" data-testid="mesaj-usage-card">
                <h3 id="mesaj-folosire" className="text-footnote font-semibold text-ink">{t('ma.org.usage')}</h3>
                <p className="text-headline font-semibold tabular-nums text-ink" data-testid="mesaj-usage">{t('ma.usage', { used: view.usage.used, cap: view.usage.cap })}</p>
                <Progress value={view.usage.cap === 0 ? 1 : view.usage.used / view.usage.cap} tone={full ? 'scarlet' : undefined} label={t('ma.org.usage')} />
                {full && <Notice tone="warn" role="status" data-testid="mesaj-cap">{t('ma.usage.reached', { cap: view.usage.cap })}</Notice>}
                <p className="ds-body">{t('ma.org.usage.text')}</p>
              </section>

            </Aside>
          }
        >
        <section aria-labelledby="mesaj-sursa" className="ds-card ds-panel" data-testid="mesaj-source-card">
          <h2 id="mesaj-sursa" className="ds-section-title">{t('ma.org.source.title')}</h2>
          <ScriptSourceSwitch value={view.script_source} />
          {!bridge && <Notice tone="warn" role="status" data-testid="mesaj-source-off">{t('ma.org.source.off')}</Notice>}
          <How label={t('calm.about.choice')}>
            <p>{t('ma.org.source.text', { seconds })}</p>
            <p>{t('ma.org.source.limits', { min: TEXT_MIN, max: TEXT_MAX })}</p>
            {bridge && <p>{t('ma.org.source.needs', { seconds })}</p>}
          </How>
        </section>

        <section aria-labelledby="mesaj-artisti" className="grid gap-3">
          <h2 id="mesaj-artisti" className="ds-section-title scroll-mt-4">{t('ma.org.artists')}</h2>
          {view.artists.map((a) => (
            <Card key={a.slug} className="grid gap-4 p-5" data-testid={`mesaj-artist-${a.slug}`} data-state={a.state}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="ds-title">{a.name}</h3>
                {a.selectable && <Badge tone="brand">{t('ma.demoArtist')}</Badge>}
                <Badge tone={STATE_TONE[a.state]} data-testid="mesaj-state">{t(`ma.state.${a.state}` as Key)}</Badge>
              </div>
              {!a.selectable ? (
                <p className="ds-subtitle">{t('ma.org.locked')}</p>
              ) : (
                <>
                  <div className="grid gap-1.5">
                    <h4 className="ds-subtitle font-semibold">{t('ma.org.consent')}</h4>
                    {a.consent ? (
                      <>
                        <p className="ds-body" data-testid="mesaj-consent-line">{t('ma.org.consent.yes', { by: who(a.consent.by), ...stamp(a.consent.at), version: a.consent.version })}</p>
                        <How label={t('ma.org.consent.read')}>
                          <p>{a.consent.text}</p>
                        </How>
                      </>
                    ) : (
                      <p className="ds-body" data-testid="mesaj-consent-line">{t('ma.org.consent.no')}</p>
                    )}
                  </div>

                  <div className="grid gap-1.5" data-testid="mesaj-material" data-portrait={a.portrait_at ? 'yes' : 'no'} data-voice={a.voice ? 'yes' : 'no'}>
                    <h4 className="ds-subtitle font-semibold">{t('ma.org.material')}</h4>
                    {(a.portrait_at || a.voice) && <Notice tone="brand" role="status" data-testid="mesaj-material-notice">{t('ma.org.material.notice', { name: a.name })}</Notice>}
                    <p className="ds-body">{a.portrait_at ? t('ma.org.material.portrait', stamp(a.portrait_at)) : t('ma.org.material.portrait.none')}</p>
                    {a.voice ? (
                      <>
                        <p className="ds-body" data-testid="mesaj-material-voice">{t('ma.org.material.voice', { ...stamp(a.voice.recorded_at), seconds: a.voice.seconds })}</p>
                        <audio className="ds-mesaj-audio" controls preload="none" src={`${voiceApi(a.slug)}&v=${encodeURIComponent(a.voice.recorded_at)}`} aria-label={t('ma.org.material.voice.listen')} data-testid="mesaj-material-audio" />
                        <p className="ds-body">{t('ma.voice.demoNote')}</p>
                      </>
                    ) : (
                      <p className="ds-body" data-testid="mesaj-material-voice">{t('ma.org.material.voice.none')}</p>
                    )}
                  </div>

                  {a.texts && (
                    <div className="grid gap-1.5">
                      <h4 className="ds-subtitle font-semibold">{t('ma.org.text')}</h4>
                      <p className="ds-mesaj-quote" lang="ro">{a.texts.ro}</p>
                      <p className="ds-mesaj-quote" lang="en">{a.texts.en}</p>
                    </div>
                  )}

                  <div className="grid gap-1.5">
                    <h4 className="ds-subtitle font-semibold">{t('ma.org.sample')}</h4>
                    {a.sample ? (
                      <>
                        <p className="ds-body">{t('ma.sample.script')}</p>
                        <p className="ds-mesaj-quote" lang={a.sample.lang}>{a.sample.script}</p>
                        <ClipPlayer key={a.sample.id} clipId={a.sample.id} initial={a.sample.status} audience="organiser" name={a.name} />
                      </>
                    ) : (
                      <p className="ds-body">{t('ma.org.sample.none')}</p>
                    )}
                  </div>

                  {a.decision && (
                    <p className="ds-body" data-testid="mesaj-decision">
                      {a.decision.status === 'approved' ? t('ma.org.decided.approved', { by: who(a.decision.by), ...stamp(a.decision.at) }) : t('ma.org.decided.rejected', { by: who(a.decision.by), ...stamp(a.decision.at), reason: a.decision.reason ?? '' })}
                    </p>
                  )}
                  {(a.state === 'awaiting_approval' || a.state === 'approved' || a.state === 'rejected') && <DecisionButtons slug={a.slug} decided={a.decision?.status ?? null} />}
                  {a.state === 'approved' ? <DestinationChoice slug={a.slug} value={a.destinations} /> : a.state === 'awaiting_approval' ? <p className="ds-body">{t('ma.org.dest.need')}</p> : null}

                  <div className="ds-mesaj-step">
                    <h4 className="ds-subtitle font-semibold">{t('ma.org.prepare.title')}</h4>
                    <p className="ds-body">{t('ma.org.prepare.text', { name: view.next_buyer.first_name })}</p>
                    {view.next_buyer.prepared ? (
                      <div className="grid gap-2" data-testid="mesaj-prepared">
                        <p className="ds-body">{t('ma.org.prepare.done', { name: view.next_buyer.first_name })}</p>
                        <ClipPlayer key={view.next_buyer.prepared.id} clipId={view.next_buyer.prepared.id} initial={view.next_buyer.prepared.status} audience="organiser" name={a.name} />
                      </div>
                    ) : (
                      <>
                        <PrepareButton slug={a.slug} disabled={a.state !== 'approved' || full || !setup.connected} />
                        {a.state !== 'approved' && <p className="ds-body">{t('ma.org.prepare.need')}</p>}
                      </>
                    )}
                  </div>

                  <p>
                    <Link className="ds-link" href={`/artist/${a.slug}`} prefetch={false}>{t('ma.org.openArtist')}</Link>
                  </p>
                </>
              )}
            </Card>
          ))}
        </section>

        <section aria-labelledby="mesaj-echipe" className="grid gap-3" data-testid="mesaj-teams">
          <h2 id="mesaj-echipe" className="ds-section-title scroll-mt-4">{t('ma.org.dest.list.title')}</h2>
          {teams.length === 0 ? (
            <p className="ds-body" data-testid="mesaj-teams-none">{t('ma.org.dest.list.none')}</p>
          ) : (
            teams.map((x) => (
              <Card key={`${x.slug}-${x.to}`} className="grid gap-2 p-4" data-testid={`mesaj-team-${x.to}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="ds-title">{t(`ma.dest.${x.to}` as Key)}</p>
                  <Badge tone="warn">{t('ma.org.dest.list.label')}</Badge>
                </div>
                <p className="ds-body">{t('ma.org.dest.list.item', { team: t(`ma.dest.${x.to}` as Key), name: x.name, date: formatDate(lang, x.at) })}</p>
                <p className="ds-mesaj-quote" lang={x.lang}>{x.script}</p>
              </Card>
            ))
          )}
        </section>

        <section aria-labelledby="mesaj-clipuri" className="grid gap-3">
          <h2 id="mesaj-clipuri" className="ds-section-title scroll-mt-4">{t('ma.org.clips')}</h2>
          {view.waiting.length > 0 && <Notice tone="neutral" data-testid="mesaj-waiting">{view.waiting.length === 1 ? t('ma.org.waiting.one') : t('ma.org.waiting.text', { n: view.waiting.length })}</Notice>}
          {view.clips.length === 0 ? (
            <EmptyState title={t('ma.org.clips.none')} />
          ) : (
            view.clips.map((c) => (
              <Card key={c.id} className="grid gap-2 p-4" data-testid="mesaj-buyer-clip" data-status={c.status}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="ds-title">{t('ma.org.clip.for', { name: c.first_name ?? '' })}</p>
                  <Badge tone={JOB_TONE[c.status]}>{t(`ma.clip.status.${c.status}` as Key)}</Badge>
                  {c.prepared && <Badge>{t('ma.org.clip.prepared')}</Badge>}
                  <Badge tone={c.script_by === 'session' ? 'brand' : 'neutral'} data-testid="mesaj-clip-source" data-source={c.script_by ?? 'waiting'}>{t(`ma.org.clip.by.${c.script_by ?? 'waiting'}` as Key)}</Badge>
                </div>
                <p className="ds-body">
                  {c.artist_name} · {t('ma.org.clip.asked', stamp(c.created_at))}
                  {c.barcode ? <> · <Link className="ds-link" data-inline="" href={`/bilet/${encodeURIComponent(c.barcode)}`} prefetch={false}>{c.barcode}</Link></> : <> · {t('ma.org.clip.unbought')}</>}
                </p>
                {c.script_by === null && <p className="ds-body">{t('ma.org.clip.waiting.text')}</p>}
                <p className="ds-mesaj-quote" lang={c.lang} data-testid="mesaj-clip-script">{c.script}</p>
                <ClipRow clipId={c.id} status={c.status} scriptBy={c.script_by} name={c.artist_name} showLabel={t('ma.org.clip.show')} />
              </Card>
            ))
          )}
        </section>
        </Workspace>
      </div>
    </LangProvider>
  )
}

export default function MesajArtist() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
