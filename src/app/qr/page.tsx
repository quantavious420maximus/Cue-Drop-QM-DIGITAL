import Link from 'next/link'
import { connection } from 'next/server'
import { headers } from 'next/headers'
import { Suspense } from 'react'
import { Button } from '../../components/ui/button'
import { Fold } from '../../components/ds/calm'
import { entryCodes, linkEntryCode, postEntryCode, qrEpoch } from '../../domain/acces/qr'
import { holderName } from '../../domain/oameni/holder'
import { linkRows } from '../../domain/teren/links'
import { clockLabel } from '../../lib/live-client'
import { findPost } from '../../domain/structura/roles'
import type { Post } from '../../domain/structura/types'
import { field } from '../../components/ui/field'
import { actSlug, actsOf } from '../../domain/logistica/acts'
import { MOVABLE_SLOT } from '../../domain/logistica/seed'
import { roleSecret } from '../../lib/gate'
import { qrSvg } from '../../lib/qr'
import { requireView } from '../../lib/session'
import { readStore } from '../../twin/request'
import { issueLinkAction, revokeLinkAction, rotateQrAction } from './actions'
import { ConfirmSubmit } from '../../components/ds/confirm-submit'
import { Intro, LinkTabs, PageHeader } from '../../components/ds/page'
import { ConsoleShell } from '../../components/shell/console-shell'
import { PageSkeleton } from '../../components/ds/skeleton'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'
import { MESSAGE_ARTISTS } from '../../domain/mesaj-artist/artists'

export async function generateMetadata() {
  return pageTitle('Coduri QR')
}

async function Content({ searchParams }: { searchParams: PageProps<'/qr'>['searchParams'] }) {
  await connection() // the codes are signed for the moment the page is drawn
  const store = await readStore()
  await requireView(store, { page: 'qr' })
  const secret = roleSecret(process.env)
  const { t } = await getT()
  if (!secret) return <p className="text-scarlet-ink">{t('qr.unconfigured')}</p>
  const query = await searchParams
  // the acts of the programme, and the demo artist of „Mesajul artistului” (not in the programme: his code opens his own page)
  const acts = [...actsOf(store), ...MESSAGE_ARTISTS.filter((a) => a.status === 'demo').map((a) => ({ slug: a.slug, name: `${a.name} (${t('ma.demoArtist')})` }))]
  const wanted = typeof query.act === 'string' ? query.act : ''
  const act = acts.find((a) => a.slug === wanted)?.slug ?? actSlug(store.slots.get(MOVABLE_SLOT)?.act ?? acts[0]?.name ?? '')
  const actName = acts.find((a) => a.slug === act)?.name ?? act

  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  const codes = await entryCodes(secret, qrEpoch(store), new Date(), act)
  const drawn = await Promise.all(codes.map(async (c) => ({ ...c, svg: await qrSvg(`${proto}://${host}${c.path}`) })))
  const big = drawn.filter((c) => c.role !== 'echipa')
  const small = drawn.find((c) => c.role === 'echipa')

  // a code for one post: three ready ones for the pitch, and a picker for any department or post
  const now = new Date()
  const epoch = qrEpoch(store)
  const url = (path: string) => `${proto}://${host}${path}`
  const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')
  const ready = [findPost(store, 'Director general'), findPost(store, 'Crowd Safety Manager'), findPost(store, 'Bar Operations Director')].filter((p): p is Post => !!p)
  const readyCodes = await Promise.all(ready.map(async (p) => ({ post: p, svg: await qrSvg(url((await postEntryCode(secret, epoch, now, p.id)).path)) })))
  const dep = store.departments.get(one(query.dep))
  const depPosts = dep ? [...store.posts.values()].filter((p) => p.department_id === dep.id) : []
  const chosen = store.posts.get(one(query.post)) ?? (dep ? (depPosts.find((p) => p.level === 'sef_departament') ?? null) : null)
  const links = linkRows(store, () => true, now)
  const linkCodes = await Promise.all(links.filter((l) => l.active).slice(0, 12).map(async (l) => ({ row: l, svg: await qrSvg(url((await linkEntryCode(secret, epoch, { id: l.id, post_id: l.post_id, expires_at: l.expires_at })).path)) })))
  const chosenSvg = chosen ? await qrSvg(url((await postEntryCode(secret, epoch, now, chosen.id)).path)) : null
  return (
    <>
      <div className="min-w-0 md:hidden">
        <LinkTabs scroll label={t('qr.tabs')} items={[...drawn.map((c) => ({ href: `#cod-${c.role}`, label: t(`qr.role.${c.role}`) })), { href: '#posturi', label: t('qr.tab.posts') }, { href: '#alt', label: t('qr.tab.act') }]} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[...big, ...(small ? [small] : [])].map((c) => (
          <div key={c.role} id={`cod-${c.role}`} className="ds-card ds-panel scroll-mt-4 justify-items-center text-center">
            <h2 className="ds-panel-title justify-center">{t(`qr.role.${c.role}`)}</h2>
            <div role="img" aria-label={t('qr.aria', { name: t(`qr.role.${c.role}`) })} className="ds-qr max-w-[15rem]" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="ds-subtitle">{t(`qr.line.${c.role}`)}</p>
            {c.role === 'artist' && <p className="ds-body">{t('qr.act', { name: actName })}</p>}
          </div>
        ))}
      </div>

      <Fold titleId="posturi" title={t('qr.posts.title')} meta={linkCodes.length > 0 ? linkCodes.length : undefined} open={!!dep || linkCodes.length > 0}>
        <div className="grid gap-3">
        <p className="ds-panel-sub">{t('qr.posts.note')}</p>
        <div className="grid gap-2 md:grid-cols-3">
          {readyCodes.map(({ post, svg }) => (
            <div key={post.id} className="ds-tile justify-items-center text-center">
              <h3 className="ds-title">{post.title}</h3>
              <p className="ds-body">{holderName(store, post.id).name}{holderName(store, post.id).real ? '' : ` ${t('qr.testData')}`}</p>
              <div role="img" aria-label={t('qr.aria', { name: post.title })} className="ds-qr my-1 max-w-[14rem]" dangerouslySetInnerHTML={{ __html: svg }} />
            </div>
          ))}
        </div>
        <form method="get" className="flex flex-wrap items-end gap-2" role="search">
          <label className="grid min-w-0 gap-1 text-sm max-sm:flex-1">
            <span className="ds-subtitle">{t('qr.dep')}</span>
            <select name="dep" defaultValue={dep?.id ?? ''} className={field}>
              <option value="">{t('qr.dep.pick')}</option>
              {[...store.departments.values()].sort((a, b) => a.code.localeCompare(b.code)).map((d) => (
                <option key={d.id} value={d.id}>{d.code} · {d.name}</option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="ghost">{t('qr.dep.show')}</Button>
        </form>
        {dep && (
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_16rem]">
            <ul className="grid max-h-72 content-start gap-1 overflow-y-auto text-sm" aria-label={t('qr.dep.posts', { name: dep.name })}>
              {depPosts.map((p) => (
                <li key={p.id}>
                  <Link className={`ds-link ${chosen?.id === p.id ? 'font-semibold' : ''}`} data-inline="" href={`/qr?dep=${encodeURIComponent(dep.id)}&post=${encodeURIComponent(p.id)}`}>{p.title}</Link>{' '}
                  <span className="text-ink-3">{holderName(store, p.id).name}, {store.workPoints.get(p.work_point_id)?.display_name}</span>
                </li>
              ))}
            </ul>
            {chosen && chosenSvg && (
              <div className="ds-tile justify-items-center text-center">
                <h3 className="ds-title">{chosen.title}</h3>
                <div role="img" aria-label={t('qr.aria', { name: chosen.title })} className="ds-qr my-1 max-w-[13rem]" dangerouslySetInnerHTML={{ __html: chosenSvg }} />
                <form action={issueLinkAction} className="mt-1 grid w-full gap-2 text-left" data-testid="issue-link-form">
                  <input type="hidden" name="post" value={chosen.id} />
                  <label className="grid gap-1 text-sm">
                    <span className="ds-subtitle">{t('qr.expires')}</span>
                    <select name="expira" defaultValue="tura" className={field}>
                      <option value="tura">{t('qr.exp.shift')}</option>
                      <option value="1">{t('qr.exp.1')}</option>
                      <option value="4">{t('qr.exp.4')}</option>
                      <option value="12">{t('qr.exp.12')}</option>
                    </select>
                  </label>
                  <Button type="submit" data-testid="issue-link">{t('qr.issue')}</Button>
                </form>
              </div>
            )}
          </div>
        )}
        <div className="ds-asideblock" aria-label={t('qr.links.aria')} data-testid="active-links">
          <h3 className="ds-asideblock-title">{t('qr.links')}</h3>
          {linkCodes.length === 0 && <p className="ds-subtitle">{t('qr.links.none')}</p>}
          <div className="grid gap-2 md:grid-cols-3">
            {linkCodes.map(({ row, svg }) => (
              <div key={row.id} className="ds-tile justify-items-center text-center" data-testid="link-card">
                <h4 className="ds-title">{row.post}</h4>
                <p className="ds-body">{row.holder}, {row.department}</p>
                <div role="img" aria-label={t('qr.aria.phone', { name: row.post })} className="ds-qr my-1 max-w-[12rem]" dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="ds-body">{t('qr.link.until', { at: clockLabel(row.expires_at) })} · {row.last_seen_at ? t('qr.link.seen', { at: clockLabel(row.last_seen_at) }) : t('qr.link.unseen')}</p>
                <form action={revokeLinkAction} className="mt-1">
                  <input type="hidden" name="id" value={row.id} />
                  <Button type="submit" variant="danger" data-testid="revoke-link">{t('qr.revoke')}</Button>
                </form>
              </div>
            ))}
          </div>
          {links.some((l) => !l.active) && <p className="ds-body">{links.filter((l) => !l.active).length === 1 ? t('qr.links.dead.one') : t('qr.links.dead.many', { n: links.filter((l) => !l.active).length })}</p>}
        </div>
        </div>
      </Fold>
      <Fold titleId="alt" title={t('qr.act.title')} meta={actName}>
        <p className="ds-panel-sub mb-3">{t('qr.act.note')}</p>
        <LinkTabs label={t('qr.tab.act')} items={acts.map((a) => ({ href: `/qr?act=${a.slug}`, label: a.name, current: a.slug === act }))} />
      </Fold>
      <Fold title={t('qr.new')}>
        <form action={rotateQrAction} className="ds-quietrow">
          <p className="ds-panel-sub ds-quietrow-text">{t('qr.new.note')}</p>
          <ConfirmSubmit variant="destructive" title={t('qr.new.title')} text={t('qr.new.text')} confirmLabel={t('qr.new.yes')} cancelLabel={t('dlg.cancel')} data-testid="qr-new">{t('qr.new')}</ConfirmSubmit>
        </form>
      </Fold>
      </div>
    </>
  )
}

export default async function Qr({ searchParams }: PageProps<'/qr'>) {
  const { t } = await getT()
  return (
    <ConsoleShell zone="qr" padded>
      <div className="ds-tpage">
        <PageHeader title={t('qr.title')} subtitle={<Intro text={t('qr.sub')} more={t('calm.about')} />} />
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </ConsoleShell>
  )
}
