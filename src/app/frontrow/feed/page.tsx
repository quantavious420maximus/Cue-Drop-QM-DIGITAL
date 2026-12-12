import Image from 'next/image'
import { frontrowView } from '../../../lib/frontrow/render'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { picture, portrait, clips, community } from '../../../domain/frontrow/catalog'
import { Heading, Level } from '../../../components/frontrow/screen'
import { CopyRef } from '../../../components/frontrow/copy-ref'
import { Sheet } from '../../../components/frontrow/sheet'
import { ButtonLink } from '../../../components/ds/button'
import { EmptyState } from '../../../components/ds/empty-state'
import { Page } from '../../../components/ds/page'
import { Explore } from '../../../components/frontrow/explore'
import { ActionForm, Submit } from '../../../components/frontrow/forms'
import { reactionAction, followAction } from '../actions'
import { ReplyBar } from '../../../components/frontrow/feed-parts'
import { FEED } from '../../../domain/frontrow/config'
import { feedItems, linkOf, feedPointsToday } from '../../../domain/frontrow/feed'
import { LangProvider } from '../../../lib/i18n/client'
import { trFrontrow } from '../../../lib/i18n/glossary-frontrow'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Feed Frontrow')
}

type Search = Promise<{ artist?: string; tab?: string }>

async function Content({ searchParams }: { searchParams: Search }) {
  await connection()
  const { t, lang } = await getT()
  const sp = await searchParams
  const { state, member } = await frontrowView()
  const now = new Date()
  const me = member?.fanId ?? null
  const artist = state.artists.find((a) => a.slug === sp.artist)
  const items = feedItems(state, {}, me).sort((a,b) => Number(b.id.startsWith('fr-')) - Number(a.id.startsWith('fr-')))
  const followed = state.fans.find(f => f.id === me)?.following ?? []
  const ro = lang === 'ro'
  const today = me ? feedPointsToday(state, me, now) : 0
  return (
    <LangProvider lang={lang}>
      <Page width="narrow">
        <Heading title="Feed" state={state} me={me} ro={ro} />
        {me && <Level state={state} me={me} ro={ro} />}
        <Explore feed initialTab={sp.tab} tabs={[[ 'artist', ro ? 'Artiști' : 'Artists'], ['fan', ro ? 'Fani' : 'Fans']]}
          artists={state.artists.map(a => [a.id, a.name])} initial={artist?.id} mine={state.fans.find(f => f.id === me)?.following ?? []}
          group={ro ? 'Platformă' : 'Platform'} tags={[[ 'tiktok', 'TikTok'], ['instagram', 'Instagram'], ['youtube', 'YouTube']]}
          hint={<p className="ds-body mb-3" data-testid="cap-today">{ro ? 'Puncte azi' : 'Today'} · {today}/50</p>}
          empty={<EmptyState title={t('fr.feed.empty')} />}
          rows={items.map(item => {
              const reactions = state.reactions.filter(r => r.submissionId === item.id)
              const reacted = (kind: string) => reactions.some(r => r.fanId === me && r.kind === kind)
              const network = t(`fr.host.${item.network}`)
              const link = me ? linkOf(state, me, item.network) : undefined
              // one main action on a card: enter, link the account, open the post (then say you replied)
              const main: 'enter' | 'own' | 'link' | 'open' | 'done' = me === null ? 'enter' : item.isOwn ? 'own' : item.replied ? 'done' : link ? 'open' : 'link'
              const fan = item.id.startsWith('fr-s-') ? community[Number(item.id.slice(5))] : undefined
              const clip = item.id.startsWith('fr-p-') ? clips[Number(item.id.slice(5))] : undefined
              const artistName = item.artist?.name ?? ''
              const caption = fan?.caption ?? trFrontrow(lang, item.caption)
              const following = followed.includes(item.artist?.id ?? '')
              return { id: item.id, artist: item.artist?.id, tab: item.source, tag: item.network, content: (
                <article className="fr-tile" data-testid={`post-${item.id}`} data-source={item.source} id={item.id}>
                  <div className="fr-image" style={{height: item.source === 'fan' ? 270 : 170}}>
                    <Image unoptimized width={960} height={960} decoding="async" loading="lazy" alt="" src={picture(fan?.photo ?? clip?.photo ?? portrait(artistName))} />
                    <span data-testid="post-network">{network} {item.demo && '· Demo'}</span>
                    <b>{item.source === 'artist' ? item.replied ? '✓' : '+5 pct' : artistName}</b>
                  </div>
                  <div className="fr-copy">
                    <div className="fr-meta"><Image unoptimized width={96} height={96} decoding="async" loading="lazy" alt="" className="fr-avatar" src={picture(fan?.avatar ?? portrait(artistName), 96)} />
                      {item.author}
                      {me && item.artist && <ActionForm action={followAction} className="ml-auto">
                        <input type="hidden" name="artist" value={item.artist.id} />
                        <Submit size="sm" variant="quiet" name="follow" value={following ? 'no' : 'yes'}>{following ? (ro ? 'Urmărești' : 'Following') : (ro ? 'Urmărește' : 'Follow')} {item.source === 'fan' && artistName}</Submit>
                      </ActionForm>}
                    </div>
                    {item.source === 'artist' ? <Sheet className="text-left" label={artistName} button={<h2>{caption}</h2>}>
                      <p>{caption}</p><p className="ds-body">{t('fr.feed.rule')}</p>
                      {!clip && <ButtonLink href={item.url} target="_blank" rel="noopener noreferrer" data-testid="post-open">{t('fr.feed.open',{network})}</ButtonLink>}
                      {clip && <p className="ds-body">{ro ? 'Exemplu demo · confirmare simulată' : 'Demo post · simulated confirmation'}</p>}
                      {main === 'link' && <ButtonLink href="/frontrow/eu#leaga-contul">{t('fr.feed.toLink')}</ButtonLink>}
                      {me && link && <ReplyBar postId={item.id} done={item.replied} />}
                      {!me && <ButtonLink href="/frontrow">{t('fr.land.enter')}</ButtonLink>}
                    </Sheet> : <>
                      <p>{caption}</p>
                      <p className="ds-body">{ro ? 'Like sau comentariu · +2 pct fiecare · max. 50 pct/zi' : 'Like or comment · +2 pts each · max 50 pts/day'}</p>
                      {me && !item.isOwn && <>
                        <ActionForm action={reactionAction}>
                          <input type="hidden" name="post" value={item.id} />
                          <Submit variant="secondary" name="kind" value="like" disabled={reacted('like')}>{reacted('like') ? '♥' : '♡'} Like · {reactions.filter(r => r.kind === 'like').length}</Submit>
                        </ActionForm>
                        {!reacted('comment') && <ActionForm action={reactionAction}>
                          <input type="hidden" name="post" value={item.id} />
                          <input className="ds-input" name="message" required maxLength={FEED.captionMax} aria-label={ro ? 'Comentariu' : 'Comment'} placeholder={ro ? 'Scrie un comentariu' : 'Write a comment'} />
                          <Submit name="kind" value="comment">{ro ? 'Comentează' : 'Comment'}</Submit>
                        </ActionForm>}
                      </>}
                      {reactions.filter(r => r.kind === 'comment').map(r => <p className="ds-body break-words" key={r.id}><b>{state.fans.find(f => f.id === r.fanId)?.name}</b> {r.text}</p>)}
                      {!fan && <ButtonLink href={item.url} target="_blank" rel="noopener noreferrer">{t('fr.feed.open',{network})}</ButtonLink>}
                      {item.isOwn && <p>{t('fr.feed.own')}</p>}
                      {!me && <ButtonLink href="/frontrow">{t('fr.land.enter')}</ButtonLink>}
                    </>}
                    <CopyRef link={`/frontrow/feed?tab=${item.source}#${encodeURIComponent(item.id)}`} label={ro ? 'Copiază linkul postării' : 'Copy post link'} />
                  </div>
                </article>
              ) }
            })} />
      </Page>
    </LangProvider>
  )
}

export default function FeedPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={null}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
