import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm, RejectForm } from '../../../components/studio/action-form'
import { JackpotPhone } from '../../../components/jackpot/phone'
import { MontageClipView } from '../../../components/jackpot/montage/montage-clip'
import { TrackedLink } from '../../../components/bucla/tracked-link'
import { ClipPreview } from '../../../components/studio/clip-preview'
import { ApprovalEmpty } from '../../../components/studio/approval-empty'
import { approvalState } from '../../../domain/studio/approval-state'
import { noTrackedLinks, TrackedEmpty } from '../../../components/studio/tracked-empty'
import { ButtonLink } from '../../../components/ui/button'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { field } from '../../../components/ui/field'
import { listCampaigns } from '../../../domain/clipuri/campaign'
import { approverPost, creatorPosts, opensStudio, studioWho, whoIsPost, type StudioWho } from '../../../domain/studio/roles'
import { CLIP_FORMATS, CLIP_STYLES } from '../../../domain/studio/types'
import { clipsFor, creatorModels, scanQueue, type ClipRow } from '../../../domain/studio/views'
import type { TFn } from '../../../lib/i18n'
import { LangProvider } from '../../../lib/i18n/client'
import { getT } from '../../../lib/i18n/server'
import { currentAccess } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { attachClipAction, decideClipAction, decideScanAction, requestClipAction, scheduleClipAction, sendClipAction } from './actions'
import { PageHeader, Breadcrumb, How } from '../../../components/ds/page'
import { Aside, AsideBlock, AsideTile, FigureRow, HeadActions, leadAndRest, Workspace, type Figure } from '../../../components/studio/workspace'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Studio')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)
const when = (iso: string | null): string => (iso ? iso.slice(0, 16).replace('T', ' ') : '')
/** `YYYY-MM-DDTHH:mm` an hour from `now`, for the schedule field. */
const inAnHour = (now: Date): string => new Date(now.getTime() + 3_600_000 - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)

const STATUS_TONE: Record<ClipRow['status'], 'neutral' | 'warn' | 'accent' | 'success'> = { ciorna: 'neutral', trimis: 'warn', aprobat: 'success', respins: 'warn', programat: 'accent', oprit: 'neutral', publicat: 'success' }

function Trail({ clip, t }: { clip: ClipRow; t: TFn }) {
  const r = clip.trail
  return (
    <p className="text-xs text-ink-3" data-testid="trail">
      {t('st.trail.asked', { by: r.requested_by, at: when(r.requested_at) })} {r.decided_by ? `${t('st.trail.decided', { by: r.decided_by, at: when(r.decided_at) })} ` : ''}
      {t('st.trail.consent', { id: r.consent_id, version: r.consent_version })} {r.decision_id ? t('st.trail.decision', { id: r.decision_id }) : ''} {r.scheduled_by ? t('st.trail.scheduled', { by: r.scheduled_by, at: when(clip.scheduled_for) }) : ''}
    </p>
  )
}

function ClipCard({ clip, t, children }: { clip: ClipRow; t: TFn; children?: React.ReactNode }) {
  if (clip.montage) {
    // a montage clip: the video is on the device that made it, so the card shows the player when this device has it, and the facts either way
    return (
      <li className="grid gap-3 rounded-ctl border border-edge bg-sunken/40 p-3 sm:grid-cols-[11rem_1fr]" data-clip={clip.id} data-status={clip.status} data-kind="montage">
        <MontageClipView clip={clip} />
        <div className="grid content-start gap-1">
          <Trail clip={clip} t={t} />
          {children}
        </div>
      </li>
    )
  }
  return (
    <li className="grid gap-3 rounded-ctl border border-edge bg-sunken/40 p-3 sm:grid-cols-[9rem_1fr]" data-clip={clip.id} data-status={clip.status}>
      {clip.jackpot ? <JackpotPhone id={clip.id} concept={clip.jackpot.concept} style={clip.jackpot.style_id} meta={{ artist: clip.artist_name, song: clip.track }} className="w-36" /> : <ClipPreview spec={clip.spec} mark={t('st.mark')} label={t('st.clipAria', { name: clip.spec.headline, track: clip.spec.track, mark: t('st.mark') })} className="w-36 rounded" />}
      <div className="grid content-start gap-1">
        <p className="font-semibold">{clip.artist_name} · {clip.track}{clip.jackpot && <> <Badge tone="accent">Jackpot UGC</Badge></>}</p>
        {clip.jackpot ? (
          <p className="text-sm text-ink-3" data-testid="jackpot-line">{t('st.clip.jp', { format: t(`st.fmt.${clip.format}`), seconds: clip.spec.seconds, hook: clip.text, caption: clip.jackpot.concept.caption, tags: clip.jackpot.concept.hashtags.map((x) => `#${x}`).join(' ') })}</p>
        ) : (
          <p className="text-sm text-ink-3">{t('st.clip.plain', { format: t(`st.fmt.${clip.format}`), style: t(`st.style.${clip.style}`), text: clip.text })}</p>
        )}
        {clip.jackpot && <p className="text-xs text-ink-3" data-testid="jackpot-edit-note">{t('st.clip.by', { brain: t(clip.jackpot.brain === 'claude' ? 'st.clip.claude' : 'st.clip.local'), note: clip.jackpot.edit_note, ai: clip.jackpot.ai_label })}</p>}
        <p><Badge tone={STATUS_TONE[clip.status]}>{t(`st.status.${clip.status}`)}</Badge> <span className="text-xs text-ink-3">{t('st.mark')}</span></p>
        {clip.reject_reason && clip.status === 'respins' && <p className="text-sm text-warn-ink">{t('st.clip.rejected', { why: clip.reject_reason })}</p>}
        {clip.stopped_reason && <p className="text-sm text-warn-ink">{t('st.clip.stopped', { why: clip.stopped_reason })}</p>}
        {clip.campaign_id && <p className="text-xs text-ink-3">{t('st.clip.official', { id: clip.campaign_id })}</p>}
        <Trail clip={clip} t={t} />
        {clip.link && <TrackedLink link={clip.link} />}
        {children}
      </div>
    </li>
  )
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/studio'>['searchParams'] }) {
  await connection() // the models and the clips move with time
  const store = await readStore()
  const access = await currentAccess()
  const params = await searchParams
  const real = studioWho(store, access, new Date())
  const as = one(params.ca)
  // the owner may look at Studio as one post sees it (the director's wall does): that only narrows what is shown
  const who: StudioWho = real.kind === 'owner' && as ? whoIsPost(store, as) : real
  if (!opensStudio(who)) notFound()
  const asField = real.kind === 'owner' && as ? as : ''
  const now = new Date()
  const queue = who.organizer ? scanQueue(store, who, now) : null
  const models = creatorModels(store, who, now)
  const clips = clipsFor(store, who, now)
  const waiting = clips.filter((c) => c.status === 'trimis')
  const campaigns = listCampaigns(store)
  const head = approverPost(store)
  const team = creatorPosts(store)
  const { t, lang } = await getT()
  const hidden = asField ? <input type="hidden" name="as" value={asField} /> : null
  const keep = asField ? `?ca=${encodeURIComponent(asField)}` : ''
  const makes = who.creator || who.head || who.organizer
  const about = leadAndRest(t('st.sim', { mark: t('st.mark') }))
  // the figures of the page: each counts a list this session sees below, and leads to it
  const figures: Figure[] = [
    ...(queue?.ok ? [{ art: 'badge' as const, label: t('st.scans.title'), value: queue.value.pending.length, href: '#scan-queue' }] : []),
    ...(who.creator ? [{ art: 'mic' as const, label: t('st.req.title'), value: models.length, href: '#clip-request' }] : []),
    ...(who.head ? [{ art: 'tasks' as const, label: t('st.q.title'), value: waiting.length, href: '#approval-queue' }] : []),
    ...(who.reads_clips ? [{ art: 'film' as const, label: t('st.list.title'), value: clips.length, href: '#clip-list' }] : []),
  ]

  return (
    <LangProvider lang={lang}>
    <PageHeader section
      breadcrumb={<Breadcrumb items={[{ label: 'Event Control', href: '/control' }, { label: t('st.crumb') }]} />}
      title={t('st.title')}
      subtitle={about.lead}
      action={<HeadActions>{makes && <ButtonLink href={`/consola/studio/jackpot/montaj${keep}`}>{t('st.q.emptyMake')}</ButtonLink>}</HeadActions>}
    />
    <div className="grid gap-3">
      <FigureRow figures={figures} />
      <Workspace
        aside={
          <Aside title={t('tc.aside.title')} data-testid="studio-aside">
            <AsideTile href="/consola/studio/fani" title={t('fs.toFans')} sub={t('fs.lead.team')} data-testid="fanstudio-link" />
            {makes && <AsideTile href={`/consola/studio/jackpot${keep}`} title={t('st.jp.title')} sub={t('calm.st.jp.sub')} data-testid="jackpot-link" />}
            <AsideTile href={`/consola/bucla${keep}`} title={t('bu.page.title')} sub={t('bu.page.sub')} />
            <AsideBlock>
              <How label={t('cn.how')}>
                {about.rest && <p>{about.rest}</p>}
                <p>{t('st.team', { head: head ? `${head.title} (${head.holder})` : t('st.team.none'), posts: team.map((p) => p.title).join(', ') })}</p>
              </How>
            </AsideBlock>
          </Aside>
        }
      >
      {queue?.ok && (
        <Card id="scan-queue" className="scroll-mt-4" aria-label={t('st.scans')} data-testid="scan-queue">
          <h2 className="ds-section-title">{t('st.scans.title')}</h2>
          {queue.value.pending.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('st.scans.none')}</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {queue.value.pending.map((s) => (
                <li key={s.id} className="rounded-ctl border border-edge bg-sunken/40 p-3" data-scan={s.id}>
                  <p className="font-semibold">{s.artist_name} <span className="text-xs font-normal text-ink-3">{t('st.scan.sent', { at: when(s.submitted_at) })}</span></p>
                  <p className="mt-1 text-sm text-ink-3">{t('st.scan.files', { files: s.files.map((f) => t('st.scan.bytes', { name: f.name, size: f.size, hash: f.hash })).join('; ') })}</p>
                  <p className="text-sm text-ink-3">{t('st.scan.consent', { id: s.consent.id, version: s.consent.version, at: when(s.consent.given_at), purpose: s.consent.purpose })}</p>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <ActionForm action={decideScanAction} submit={t('st.scan.approve')}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="approve" value="da" />
                      {hidden}
                    </ActionForm>
                    <RejectForm action={decideScanAction} submit={t('st.reject')} title={t('st.scan.rejectTitle')} reasonLabel={t('st.scan.rejectReason')}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="approve" value="nu" />
                      {hidden}
                    </RejectForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {queue.value.decided.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold">{t('st.decided')}</h3>
              <ul className="mt-1 grid gap-1 text-sm">
                {queue.value.decided.map((s) => (
                  <li key={s.id}>{s.artist_name}: {t(`st.scanstatus.${s.status}`)}{s.reject_reason ? ` (${s.reject_reason})` : ''}{s.decided_by ? t('st.decided.by', { by: s.decided_by }) : ''}.</li>
                ))}
              </ul>
            </>
          )}
        </Card>
      )}

      {who.creator && (
        <Card id="clip-request" className="scroll-mt-4" aria-label={t('st.req.aria')} data-testid="clip-request">
          <h2 className="ds-section-title">{t('st.req.title')}</h2>
          {models.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('st.req.none')}</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-ink-3">{t('st.req.names')}</p>
              <ActionForm action={requestClipAction} submit={t('st.req.draft')} className="mt-3 grid gap-3 sm:grid-cols-2">
                {hidden}
                <label className="grid gap-1 text-sm">{t('st.req.artist')}
                  <select name="model" required className={field}>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
                </label>
                <label className="grid gap-1 text-sm">{t('st.req.track')}<input name="track" required maxLength={80} className={field} placeholder={t('st.req.trackHint')} /></label>
                <label className="grid gap-1 text-sm">{t('st.req.format')}
                  <select name="format" className={field}>{CLIP_FORMATS.map((f) => <option key={f} value={f}>{t(`st.fmt.${f}`)}</option>)}</select>
                </label>
                <label className="grid gap-1 text-sm">{t('st.req.style')}
                  <select name="style" defaultValue="ugc" className={field}>{CLIP_STYLES.map((x) => <option key={x} value={x}>{t(`st.style.${x}`)}</option>)}</select>
                </label>
                <label className="grid gap-1 text-sm sm:col-span-2">{t('st.req.text')}<textarea name="text" required maxLength={200} rows={2} className={field} /></label>
              </ActionForm>
            </>
          )}
        </Card>
      )}

      {who.head && (
        <Card id="approval-queue" className="scroll-mt-4" aria-label={t('st.q.aria')} data-testid="approval-queue" data-tour="approval" data-tour-empty={waiting.length === 0 ? 'true' : undefined} data-tour-done={approvalState(clips) === 'approved' ? 'true' : undefined}>
          <h2 className="ds-section-title">{t('st.q.title')}</h2>
          {waiting.length === 0 ? (
            <ApprovalEmpty t={t} makeHref={`/consola/studio/jackpot/montaj${asField ? `?ca=${encodeURIComponent(asField)}` : ''}`} />
          ) : (
            <ul className="mt-3 grid gap-3">
              {waiting.map((c) => (
                <ClipCard key={c.id} clip={c} t={t}>
                  <div className="mt-1 grid gap-3 sm:grid-cols-2">
                    <ActionForm action={decideClipAction} submit={t('st.q.approve')}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="approve" value="da" />
                      {hidden}
                    </ActionForm>
                    <RejectForm action={decideClipAction} submit={t('st.reject')} title={t('st.q.rejectTitle')} reasonLabel={t('st.q.rejectReason')}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="approve" value="nu" />
                      {hidden}
                    </RejectForm>
                  </div>
                </ClipCard>
              ))}
            </ul>
          )}
        </Card>
      )}

      {who.reads_clips && (
        <Card id="clip-list" className="scroll-mt-4" aria-label={t('st.list.title')} data-testid="clip-list" data-tour="clips" data-tour-empty={noTrackedLinks(clips) ? 'true' : undefined}>
          <h2 className="ds-section-title">{t('st.list.title')}</h2>
          {noTrackedLinks(clips) && <TrackedEmpty t={t} makeHref={`/consola/studio/jackpot/montaj${asField ? `?ca=${encodeURIComponent(asField)}` : ''}`} approveHref={who.head ? '#approval-queue' : null} />}
          {clips.length === 0 ? (
            noTrackedLinks(clips) ? null : <p className="mt-2 text-sm text-ink-3">{t('st.list.none')}</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {clips.filter((c) => !(who.head && c.status === 'trimis')).map((c) => (
                <ClipCard key={c.id} clip={c} t={t}>
                  {who.creator && (c.status === 'ciorna' || c.status === 'respins') && (
                    <ActionForm action={sendClipAction} submit={t(c.status === 'respins' ? 'st.resend' : 'st.send')} variant="ghost">
                      <input type="hidden" name="id" value={c.id} />
                      {hidden}
                    </ActionForm>
                  )}
                  {who.head && c.status === 'aprobat' && (
                    <ActionForm action={scheduleClipAction} submit={t('st.schedule')} className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <input type="hidden" name="id" value={c.id} />
                      {hidden}
                      <label className="grid gap-1 text-xs text-ink-3">{t('st.when')}<input type="datetime-local" name="at" required defaultValue={inAnHour(now)} className={field} /></label>
                    </ActionForm>
                  )}
                  {(who.head || who.organizer) && (c.status === 'aprobat' || c.status === 'programat' || c.status === 'publicat') && !c.campaign_id && campaigns.length > 0 && (
                    <ActionForm action={attachClipAction} submit={t('st.attach')} variant="ghost" className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <input type="hidden" name="id" value={c.id} />
                      {hidden}
                      <label className="grid gap-1 text-xs text-ink-3">{t('st.attach.for')}
                        <select name="campaign" className={field}>{campaigns.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
                      </label>
                    </ActionForm>
                  )}
                </ClipCard>
              ))}
            </ul>
          )}
        </Card>
      )}
      </Workspace>
    </div>
    </LangProvider>
  )
}

export default function StudioPage({ searchParams }: PageProps<'/consola/studio'>) {
  return (
    <div>
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
