import Image from 'next/image'
import { frontrowView } from '../../../lib/frontrow/render'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Page } from '../../../components/ds/page'
import { Heading } from '../../../components/frontrow/screen'
import { Sheet } from '../../../components/frontrow/sheet'
import { icons } from '../../../components/frontrow/icons'
import { community, picture } from '../../../domain/frontrow/catalog'
import { rankArtist, type Period } from '../../../domain/frontrow/leaderboard'
import { bucharestDay, weekKeyOf } from '../../../domain/frontrow/periods'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Clasament Frontrow')
}

type Search = Promise<{ artist?: string; perioada?: string }>

async function Content({ searchParams }: { searchParams: Search }) {
  await connection()
  const { t, lang } = await getT()
  const ro = lang === 'ro'
  const sp = await searchParams
  const { state, member } = await frontrowView()
  const me = member?.fanId ?? null
  const artist = state.artists.find(a => a.slug === sp.artist)
  const mine = sp.artist === 'mine'
  const filter = artist?.slug ?? (mine ? 'mine' : '')
  const now = new Date()
  const today = bucharestDay(now)
  const [year,month,day] = today.split('-').map(Number)
  const days = new Date(Date.UTC(year,month,0)).getUTCDate() - day + 1
  const period: Period = sp.perioada === 'total' ? {kind:'total'} : sp.perioada === 'saptamana' ?
    {kind:'week',key:weekKeyOf(now)} : {kind:'month',key:today.slice(0,7)}
  const all = rankArtist(state,artist?.id ?? (mine ? state.fans.find(f => f.id === me)?.following ?? [] : state.artists.map(a => a.id)),period)
  const self = all.find(r => r.fanId === me)
  const href = (periodName: string, slug = filter) => '/frontrow/clasament?' + new URLSearchParams({perioada:periodName,artist:slug})
  const selected = sp.perioada ?? 'luna'
  const avatar = (id: string) => picture(community[Number(id.startsWith('fr-f-') ? id.slice(5) : -1)]?.avatar ?? (id === me ? 'fAndrei' : 'cover'), 96)
  return <Page width="narrow" className="fr-board">
    <Heading title={t('fr.nav.board')} state={state} me={me} ro={ro} />
    <div className="fr-tabs">
      <div>
        <Link aria-current={period.kind === 'month' ? 'page' : undefined} href={href('luna')}>{ro ? 'Luna asta' : 'This month'}</Link>
        <Link aria-current={period.kind === 'total' ? 'page' : undefined} href={href('total')}>{ro ? 'Tot timpul' : 'All time'}</Link>
      </div>
      <Sheet key={selected+filter} label={ro ? 'Filtre' : 'Filters'} className="fr-filter-btn" button={<>{icons.filter}{ro ? 'Filtre' : 'Filters'}{filter && <b>1</b>}</>}>
        <form action="/frontrow/clasament" className="grid gap-3">
          <input type="hidden" name="perioada" value={selected} />
          <fieldset className="flex flex-wrap gap-2"><legend>{ro ? 'Artiști' : 'Artists'}</legend>
            {[[ '',ro ? 'Toți' : 'All'],['mine',ro ? 'Ai mei' : 'Following'],...state.artists.map(a => [a.slug,a.name])].map(([slug,name]) =>
              <label className="fr-radio" key={slug}><input type="radio" className="sr-only" name="artist" value={slug} defaultChecked={filter === slug} />{name}</label>)}
          </fieldset>
          <button type="submit" className="fr-cta">{ro ? 'Arată clasamentul' : 'Show leaderboard'}</button>
        </form>
      </Sheet>
    </div>
    {filter && <Link className="fr-tag" href={href(selected,'')}>{artist?.name ?? (ro ? 'Ai mei' : 'Following')} ×</Link>}
    {period.kind === 'month' && <div className="fr-prize">
      <Image unoptimized width={400} height={400} decoding="async" loading="lazy" src={picture('meet', 400)} alt="" />
      <div><b className="fr-urgent">{ro ? 'PREMIUL LUNII' : 'MONTHLY PRIZE'} · {days} {ro ? days === 1 ? 'ZI' : 'ZILE' : 'DAYS'}</b>
      <p>{ro ? 'Top 3 fani · meet & greet' : 'Top 3 fans · meet & greet'} {artist?.name} · Demo</p></div>
    </div>}
    {!all.length && <p className="ds-body">{t('fr.board.empty')}</p>}
    <div className="fr-podium" data-testid="board">
      {[1,0,2].map(i => {
        const r = all[i]
        return r ? <div key={i} data-testid={r.fanId === me ? 'my-rank' : 'rank-row'}>
          <Image unoptimized width={96} height={96} decoding="async" loading="lazy" alt="" src={avatar(r.fanId)} /><strong>{r.name}</strong><small>{r.points} pct</small><b data-testid="rank-no">{r.rank}</b>
        </div> : <div key={i} />
      })}
    </div>
    {all.slice(3,20).map(r => <div key={r.fanId} className="fr-rank" data-testid={r.fanId === me ? 'my-rank' : 'rank-row'}>
      <span data-testid="rank-no">{r.rank}</span><Image unoptimized width={96} height={96} decoding="async" loading="lazy" src={avatar(r.fanId)} alt="" />{r.name}<b>{r.points}</b>
    </div>)}
    <details className="ds-body mt-5"><summary>{t('fr.board.week')}</summary>
      <Link className="ds-link" href={href('saptamana')}>{t('fr.board.week')} ›</Link><p>{t('fr.board.bonusNote')}</p>
    </details>
    {me && <div className="fr-rank fr-self" data-testid={self ? 'your-rank' : 'no-rank'}>
      {self ? <><span>{self.rank}</span><Image unoptimized width={96} height={96} decoding="async" loading="lazy" src={avatar(me)} alt="" />{t('fr.board.you')} · {self.name}<b>{self.points} pct</b></> : t('fr.board.noRank')}
    </div>}
  </Page>
}

export default function BoardPage({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={null}><Content searchParams={searchParams} /></Suspense>
}
