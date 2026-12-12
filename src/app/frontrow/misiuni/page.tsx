import Image from 'next/image'
import { frontrowView } from '../../../lib/frontrow/render'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { EmptyState } from '../../../components/ds/empty-state'
import { Page } from '../../../components/ds/page'
import { Explore } from '../../../components/frontrow/explore'
import Link from 'next/link'
import { Heading, Level } from '../../../components/frontrow/screen'
import { campaignOf, picture, portrait } from '../../../domain/frontrow/catalog'
import { trFrontrow } from '../../../lib/i18n/glossary-frontrow'
import { missionRows } from '../../../domain/frontrow/queries'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Misiuni')
}

async function Content() {
  await connection() // the missions change at runtime
  const { t, lang } = await getT()
  const { state, member } = await frontrowView()
  const me = member?.fanId
  const done = new Set(state.submissions.filter(s => s.fanId === me && s.status !== 'respinsa').map(s => s.missionId))
  const now = new Date()
  const rows = missionRows(state, now).sort((a,b) => Number(!!campaignOf(b.mission.id)) - Number(!!campaignOf(a.mission.id)) || (campaignOf(a.mission.id) ? a.mission.id.localeCompare(b.mission.id) : 0))
  const category = (m: typeof rows[number]['mission']) => campaignOf(m.id)?.category ?? t(`fr.miss.type.${m.type}`)
  const ro = lang === 'ro'
  return (
    <Page width="narrow" stagger>
      <Heading title={t('fr.nav.missions')} state={state} me={me} ro={ro} />
      {me && <Level state={state} me={me} ro={ro} />}
      <Explore counts tabs={[['open', 'Active'], ['done', ro ? 'Făcute' : 'Done']]}
        artists={state.artists.map(a => [a.id, a.name])} mine={state.fans.find(f => f.id === me)?.following ?? []}
        group={ro ? 'Tip misiune' : 'Mission type'}
        tags={Array.from(new Set(rows.map(r => category(r.mission))), type => [type, type])}
        empty={<EmptyState title={ro ? 'Nicio misiune în această selecție' : 'No missions match this selection'} />}
        rows={rows.filter(r => r.state === 'open' || done.has(r.mission.id)).map(r => ({
          id: r.mission.id, artist: r.artist?.id, tag: category(r.mission),
          tab: done.has(r.mission.id) ? 'done' : r.state === 'open' ? 'open' : 'closed',
          content: <Link className="fr-tile" href={`/frontrow/misiuni/${r.mission.id}`}>
            <div className="fr-image">
              <Image unoptimized width={960} height={960} decoding="async" loading="lazy" src={picture(portrait(r.artist?.name))} alt="" />
              <span>{category(r.mission)}</span><b>+{r.mission.basePoints} {ro ? 'pct' : 'pts'}</b>
            </div>
            <div className="fr-copy">
              <div className="fr-meta"><Image unoptimized width={96} height={96} decoding="async" loading="lazy" className="fr-avatar" src={picture(portrait(r.artist?.name), 96)} alt="" />{r.artist?.name}
                <time dateTime={r.mission.deadline}>◷ {Math.max(0, Math.ceil((Date.parse(r.mission.deadline) - +now) / 86400000))} {ro ? 'zile rămase' : 'days left'}</time>
              </div>
              <h2>{trFrontrow(lang, r.mission.title)}</h2>
            </div>
          </Link>,
        }))} />
      {rows.some(r => r.state !== 'open') && <details className="mt-4"><summary>{ro ? 'Arhivă' : 'Archive'}</summary>
        {rows.filter(r => r.state !== 'open').map(r => <Link className="block p-3" key={r.mission.id} href={'/frontrow/misiuni/' + r.mission.id}>{r.mission.title}</Link>)}
      </details>}
    </Page>
  )
}

export default function MissionsPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
