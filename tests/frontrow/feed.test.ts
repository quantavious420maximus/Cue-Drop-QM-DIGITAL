import { describe, expect, it } from 'vitest'
import { FEED, FEED_DAILY_POINTS } from '../../src/domain/frontrow/config'
import { addFeedPost, artistOfPost, cleanHandle, confirmReply, feedItems, feedTotals, linkAccount, rewardedToday, rewardsLeft } from '../../src/domain/frontrow/feed'
import { balanceOf, journalIsConsistent } from '../../src/domain/frontrow/journal'
import { enterFan } from '../../src/domain/frontrow/fans'
import type { FrontrowState } from '../../src/domain/frontrow/state'
import { codes, countingBytes, fanActor, later, must, NOW, ORG, seed } from './helpers'

/** A fan who is not in the seed, so the starting numbers are zero, with a simulated account on each of the three networks. */
async function withFan() {
  const r = must(await enterFan(seed(), 'Fan nou', countingBytes(3), NOW))
  const actor = fanActor(r.fan.id)
  let state = r.state
  for (const network of ['tiktok', 'instagram', 'youtube']) state = must(linkAccount(state, { network, handle: 'fan.nou' }, actor, NOW)).state
  return { state, id: r.fan.id, actor }
}

/** Posts of the organiser until the feed has `n` posts the fan can reply to. */
function withPosts(state: FrontrowState, n: number): FrontrowState {
  let s = state
  for (let i = 0; i < n; i++) s = must(addFeedPost(s, { artistId: 'a-1', url: `https://www.tiktok.com/@sera.voinic.demo/video/74000000000009${String(i).padStart(2, '0')}`, caption: `post ${i}` }, ORG, NOW)).state
  return s
}

describe('the feed is a list of links', () => {
  it('lists the artists\' posts and the fans\' approved posts that are on a network, newest first, and narrows by artist', () => {
    const s = seed()
    const all = feedItems(s, {}, null)
    expect(all.map((i) => i.id).sort()).toEqual(['p-1', 'p-2', 'p-3', 'p-4', 's-1', 's-4'])
    expect(all.map((i) => i.at)).toEqual([...all.map((i) => i.at)].sort((a, b) => b.localeCompare(a)))
    expect(feedItems(s, { artistId: 'a-2' }, null).map((i) => i.id).sort()).toEqual(['p-3', 'p-4'])
    expect(feedItems(s, { artistId: 'a-1' }, null).map((i) => i.id).sort()).toEqual(['p-1', 'p-2', 's-1', 's-4'])
    // a waiting or a rejected post is not in it
    expect(all.some((i) => ['s-2', 's-3', 's-5'].includes(i.id))).toBe(false)
  })

  it('carries a link, a network and the text we hold, and nothing else: no media, no counts, no comments', () => {
    const item = feedItems(seed(), {}, null).find((i) => i.id === 'p-1')!
    expect(item).toMatchObject({ source: 'artist', network: 'tiktok', author: 'Sera Voinic', demo: true })
    expect(item.url).toMatch(/^https:\/\/www\.tiktok\.com\/@sera\.voinic\.demo\//)
    expect(Object.keys(item).sort()).toEqual(['artist', 'at', 'author', 'caption', 'demo', 'fan', 'id', 'isOwn', 'network', 'replied', 'source', 'url'])
    const fan = feedItems(seed(), {}, null).find((i) => i.id === 's-1')!
    expect(fan).toMatchObject({ source: 'fan', network: 'tiktok', author: 'Corina D.' })
  })

  it('leaves a fan post of the retired "interacțiune" type and a post on another site out', () => {
    let s = seed()
    s = { ...s, missions: s.missions.map((m) => (m.id === 'm-2' ? { ...m, type: 'interactiune' as const } : m)) }
    expect(feedItems(s, {}, null).some((i) => i.id === 's-4')).toBe(false)
    s = { ...s, submissions: s.submissions.map((x) => (x.id === 's-1' ? { ...x, host: 'altul' as const } : x)) }
    expect(feedItems(s, {}, null).some((i) => i.id === 's-1')).toBe(false)
  })

  it('tells a viewer which post is theirs and which one they already replied to', () => {
    const s = seed()
    expect(feedItems(s, {}, 'f-1').find((i) => i.id === 's-1')?.isOwn).toBe(true)
    expect(feedItems(s, {}, 'f-2').find((i) => i.id === 'p-1')?.replied).toBe(true) // the seed has this reply
    expect(feedItems(s, {}, 'f-2').find((i) => i.id === 'p-2')?.replied).toBe(false)
    expect(feedItems(s, {}, null).every((i) => !i.isOwn && !i.replied)).toBe(true)
  })
})

describe('the organiser adds a post of an artist', () => {
  const add = (url: string, caption = 'text') => addFeedPost(seed(), { artistId: 'a-1', url, caption }, ORG, NOW)

  it('takes an https link on one of the networks and works out the network from the host', () => {
    const cases: [string, string][] = [
      ['https://www.tiktok.com/@x.demo/video/1', 'tiktok'],
      ['https://tiktok.com/@x.demo/video/1', 'tiktok'],
      ['https://vm.tiktok.com/ZMdemo1/', 'tiktok'],
      ['https://m.tiktok.com/v/1', 'tiktok'],
      ['https://instagram.com/p/DEMOx/', 'instagram'],
      ['https://www.instagram.com/reel/DEMOx/', 'instagram'],
      ['https://m.instagram.com/p/DEMOx/', 'instagram'],
      ['https://www.youtube.com/watch?v=DEMOx', 'youtube'],
      ['https://m.youtube.com/watch?v=DEMOx', 'youtube'],
      ['https://youtu.be/DEMOx', 'youtube'],
      ['https://www.youtu.be/DEMOx', 'youtube'],
      ['  HTTPS://WWW.TikTok.COM/@x.demo/video/2  ', 'tiktok'],
    ]
    for (const [url, network] of cases) {
      const r = must(add(url))
      expect(r.post.network, url).toBe(network)
      expect(r.post.url.startsWith('https://')).toBe(true)
    }
  })

  it('refuses anything else, with the code that explains it', () => {
    const refused: [string, string][] = [
      ['http://www.tiktok.com/@x.demo/video/1', 'feed_link_https'],
      ['ftp://www.tiktok.com/x', 'feed_link_https'],
      ['javascript:alert(1)', 'feed_link_https'],
      ['https://example.com/@x/video/1', 'feed_link_host'],
      ['https://tiktok.com.example.org/@x/video/1', 'feed_link_host'],
      ['https://eviltiktok.com/@x/video/1', 'feed_link_host'],
      ['https://a.b.tiktok.com/@x/video/1', 'feed_link_host'],
      ['https://www.tiktok.com.evil.io/@x', 'feed_link_host'],
      ['https://youtube.com.evil.io/watch?v=1', 'feed_link_host'],
      ['https://www.youtube.co/watch?v=1', 'feed_link_host'],
      ['https://user:pass@www.tiktok.com/@x/video/1', 'feed_link_host'],
      ['https://www.tiktok.com:8443/@x/video/1', 'feed_link_host'],
      ['https://www.instagr.am/p/x/', 'feed_link_host'],
      ['https://m.youtu.be/x', 'feed_link_host'],
      ['https://www.tiktok.com/', 'feed_link_path'],
      ['https://www.tiktok.com', 'feed_link_path'],
      ['', 'link_empty'],
      ['nu e un link', 'link_invalid'],
    ]
    for (const [url, code] of refused) expect(codes(add(url)), url).toEqual([code])
  })

  it('refuses a missing artist, a long caption and the same link twice; cleans the caption to one line of plain text', () => {
    expect(codes(addFeedPost(seed(), { artistId: 'a-9', url: 'https://youtu.be/DEMOx', caption: '' }, ORG, NOW))).toEqual(['mission_artist'])
    expect(codes(add('https://youtu.be/DEMOx', 'a'.repeat(141)))).toEqual(['caption_long'])
    const first = must(add('https://youtu.be/DEMOx', '  una\n\ndoua\t <b>trei</b>  '))
    expect(first.post.caption).toBe('una doua <b>trei</b>')
    expect(codes(addFeedPost(first.state, { artistId: 'a-2', url: 'https://youtu.be/DEMOx', caption: '' }, ORG, later(1)))).toEqual(['post_duplicate'])
    expect(first.state.feedPosts.map((p) => p.id)).toEqual(['p-1', 'p-2', 'p-3', 'p-4', 'p-5'])
    expect(feedItems(first.state, {}, null)[0].id).toBe('p-5') // the newest first
  })

  it('is for the organiser only', () => {
    for (const actor of [null, fanActor('f-1'), { role: 'artist', artistId: 'a-1' } as const]) expect(codes(addFeedPost(seed(), { artistId: 'a-1', url: 'https://youtu.be/DEMOx', caption: '' }, actor, NOW))).toEqual(['not_allowed'])
  })
})

describe('the simulated link to an account', () => {
  it('checks only the shape of the handle and keeps it without the @', async () => {
    const { state, actor } = await withFan()
    expect(must(linkAccount(state, { network: 'instagram', handle: '  @Ana_Maria.demo ' }, actor, later(1))).link).toMatchObject({ network: 'instagram', handle: 'Ana_Maria.demo', simulated: true })
    for (const bad of ['', 'a', 'ana maria', 'https://www.tiktok.com/@ana', '.ana', 'ana.', 'a'.repeat(31), 'ană', 'ana/ro', 'ana@x.com']) expect(codes(linkAccount(state, { network: 'tiktok', handle: bad }, actor, NOW)), bad).toEqual(['handle_invalid'])
    expect(cleanHandle('youtube', 'canal-demo')).toBe('canal-demo')
    expect(cleanHandle('tiktok', 'canal-demo')).toBeNull()
    expect(codes(linkAccount(state, { network: 'facebook', handle: 'ana.demo' }, actor, NOW))).toEqual(['network_invalid'])
  })

  it('keeps one account per fan and network: linking again replaces the handle', async () => {
    const { state, id, actor } = await withFan()
    const again = must(linkAccount(state, { network: 'tiktok', handle: 'nume.nou' }, actor, later(1))).state
    expect(again.socialLinks.filter((l) => l.fanId === id && l.network === 'tiktok')).toEqual([expect.objectContaining({ handle: 'nume.nou' })])
    expect(again.socialLinks.filter((l) => l.fanId === id)).toHaveLength(3)
  })

  it('is for a fan who has entered, and nobody else', () => {
    expect(codes(linkAccount(seed(), { network: 'tiktok', handle: 'ana.demo' }, null, NOW))).toEqual(['not_allowed'])
    expect(codes(linkAccount(seed(), { network: 'tiktok', handle: 'ana.demo' }, ORG, NOW))).toEqual(['not_allowed'])
    expect(codes(linkAccount(seed(), { network: 'tiktok', handle: 'ana.demo' }, fanActor('f-404'), NOW))).toEqual(['fan_missing'])
  })
})

describe('"Am răspuns": 5 points once per post', () => {
  it('gives 5 points as one `feed_reply` journal line, once per fan per post', async () => {
    const { state, id, actor } = await withFan()
    const r = must(confirmReply(state, 'p-1', actor, NOW))
    expect(r).toMatchObject({ worth: 5, given: 5 })
    expect(r.reply).toMatchObject({ postId: 'p-1', fanId: id, points: 5, capped: false, simulated: true })
    expect(balanceOf(r.state.journal, id)).toBe(5)
    expect(r.state.journal.filter((e) => e.fanId === id).map((e) => [e.reason, e.delta, e.ref])).toEqual([['feed_reply', 5, r.reply.id]])
    expect(codes(confirmReply(r.state, 'p-1', actor, later(1)))).toEqual(['already_replied'])
    expect(balanceOf(r.state.journal, id)).toBe(5)
    // another post pays again, a fan's post as well
    expect(must(confirmReply(r.state, 'p-2', actor, later(1))).given).toBe(5)
    expect(must(confirmReply(r.state, 's-1', actor, later(1))).given).toBe(5)
    expect(journalIsConsistent(r.state.journal)).toBe(true)
  })

  it('needs a linked account on the network of the post', async () => {
    const r = must(await enterFan(seed(), 'Fără cont', countingBytes(9), NOW))
    const actor = fanActor(r.fan.id)
    expect(codes(confirmReply(r.state, 'p-1', actor, NOW))).toEqual(['link_missing'])
    const tt = must(linkAccount(r.state, { network: 'tiktok', handle: 'fara.cont' }, actor, NOW)).state
    expect(must(confirmReply(tt, 'p-1', actor, NOW)).given).toBe(5)
    expect(codes(confirmReply(tt, 'p-2', actor, NOW))).toEqual(['link_missing']) // p-2 is on Instagram
    expect(balanceOf(tt.journal, r.fan.id)).toBe(0)
  })

  it('refuses the own post, a post that is not in the feed, and everybody who is not a fan', async () => {
    const { state, actor } = await withFan()
    expect(codes(confirmReply(seed(), 's-1', fanActor('f-1'), NOW))).toEqual(['own_post'])
    for (const id of ['s-2', 's-3', 's-5', 'p-99', 'nu-exista']) expect(codes(confirmReply(state, id, actor, NOW)), id).toEqual(['post_missing'])
    expect(codes(confirmReply(state, 'p-1', null, NOW))).toEqual(['not_allowed'])
    expect(codes(confirmReply(state, 'p-1', ORG, NOW))).toEqual(['not_allowed'])
    expect(codes(confirmReply(state, 'p-1', { role: 'artist', artistId: 'a-1' }, NOW))).toEqual(['not_allowed'])
    expect(codes(confirmReply(state, 'p-1', fanActor('f-404'), NOW))).toEqual(['fan_missing'])
  })

  it('has the numbers in config: 5 points, 10 rewarded posts a day, 50 points a day', () => {
    expect(FEED).toMatchObject({ replyPoints: 5, dailyPosts: 10 })
    expect(FEED_DAILY_POINTS).toBe(50)
  })
})

describe('the daily limit of 10 rewarded posts', () => {
  it('gives 5 points to each of the first 10 posts of a day and 0 to the 11th, which still works', async () => {
    const { state, id, actor } = await withFan()
    let s = withPosts(state, 11)
    const ids = feedItems(s, {}, id).filter((i) => i.source === 'artist').map((i) => i.id)
    expect(ids.length).toBeGreaterThanOrEqual(11)
    for (let i = 0; i < 10; i++) s = must(confirmReply(s, ids[i], actor, NOW)).state
    expect(rewardedToday(s, id, NOW)).toBe(10)
    expect(rewardsLeft(s, id, NOW)).toBe(0)
    expect(balanceOf(s.journal, id)).toBe(50)
    const eleventh = must(confirmReply(s, ids[10], actor, NOW))
    expect(eleventh).toMatchObject({ worth: 5, given: 0 })
    expect(eleventh.reply).toMatchObject({ points: 0, capped: true })
    expect(eleventh.state.replies).toHaveLength(s.replies.length + 1)
    expect(eleventh.state.journal).toHaveLength(s.journal.length) // no journal line for 0 points
    expect(balanceOf(eleventh.state.journal, id)).toBe(50)
    // the capped post is done: it cannot be confirmed again, and does not pay tomorrow
    expect(codes(confirmReply(eleventh.state, ids[10], actor, later(24)))).toEqual(['already_replied'])
  })

  it('starts again on the next day in Bucharest, not at UTC midnight', async () => {
    const { state, id, actor } = await withFan()
    let s = withPosts(state, 12)
    const ids = feedItems(s, {}, id).filter((i) => i.source === 'artist').map((i) => i.id)
    for (let i = 0; i < 10; i++) s = must(confirmReply(s, ids[i], actor, NOW)).state
    expect(rewardsLeft(s, id, NOW)).toBe(0)
    // 22:30 UTC is 00:30 the next day in Bucharest (winter time, UTC+2)
    const nextDay = new Date('2026-12-01T22:30:00Z')
    expect(rewardsLeft(s, id, nextDay)).toBe(10)
    expect(must(confirmReply(s, ids[10], actor, nextDay)).given).toBe(5)
  })

  it('counts each fan on their own', async () => {
    const { state, actor } = await withFan()
    let s = withPosts(state, 10)
    const ids = feedItems(s, {}, null).filter((i) => i.source === 'artist').map((i) => i.id)
    for (let i = 0; i < 10; i++) s = must(confirmReply(s, ids[i], actor, NOW)).state
    // f-3 has an Instagram account in the seed only; link TikTok for the test
    s = must(linkAccount(s, { network: 'tiktok', handle: 'sasha.demo' }, fanActor('f-3'), NOW)).state
    expect(must(confirmReply(s, ids[0], fanActor('f-3'), NOW)).given).toBe(5)
  })
})

describe('totals for the organiser and the artist', () => {
  it('counts replies to the artist\'s posts and to the fans\' posts made for the artist, with their points', () => {
    const s = seed()
    expect(artistOfPost(s, 'p-1')).toBe('a-1')
    expect(artistOfPost(s, 's-1')).toBe('a-1')
    expect(artistOfPost(s, 'p-3')).toBe('a-2')
    expect(artistOfPost(s, 'nu-exista')).toBeNull()
    expect(feedTotals(s, 'a-1')).toEqual({ posts: 2, replies: 5, points: 25 })
    expect(feedTotals(s, 'a-2')).toEqual({ posts: 2, replies: 0, points: 0 })
    expect(feedTotals(s)).toEqual({ posts: 4, replies: 5, points: 25 })
  })
})
