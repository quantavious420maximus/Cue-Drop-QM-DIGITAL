import { describe, expect, it } from 'vitest'
import { accountVerified, pickProviders, simulatedProvider, youtubeProvider, type FetchFn } from '../../src/domain/clipuri/providers'
import type { Clip, ConnectedAccount } from '../../src/domain/clipuri/types'

const account = (handle: string, platform: ConnectedAccount['platform'] = 'tiktok', provider: ConnectedAccount['provider'] = 'simulated'): ConnectedAccount => ({
  id: `${platform}:${handle}`,
  fan_id: 'fan:x',
  platform,
  handle,
  external_id: handle,
  provider,
  verified: provider === 'simulated',
  connected_at: '2026-11-20T00:00:00.000Z',
})
const day = (d: string) => new Date(`${d}T12:00:00Z`)

describe('simulatedProvider', () => {
  it('este determinist: același cont și același moment dau aceleași clipuri', async () => {
    const p = simulatedProvider('tiktok')
    const a = await p.fetchClips(account('ana'), [], day('2026-11-26'))
    const b = await p.fetchClips(account('ana'), [], day('2026-11-26'))
    expect(a).toEqual(b)
    expect(a.length).toBeGreaterThanOrEqual(2)
    expect(a.every((c) => c.owner_external_id === 'ana' && c.url.startsWith('https://example.test/'))).toBe(true)
  })
  it('views cresc între două citiri la distanță', async () => {
    const p = simulatedProvider('instagram')
    const early = await p.fetchClips(account('ana', 'instagram'), [], day('2026-11-24'))
    const late = await p.fetchClips(account('ana', 'instagram'), [], day('2026-11-27'))
    const by = new Map(late.map((c) => [c.external_id, c.view_count]))
    const grown = early.filter((c) => (by.get(c.external_id) ?? 0) > c.view_count)
    expect(grown.length).toBeGreaterThan(0)
    expect(early.every((c) => (by.get(c.external_id) ?? 0) >= c.view_count)).toBe(true)
  })
  it('un clip încă nepostat nu apare', async () => {
    expect(await simulatedProvider('tiktok').fetchClips(account('ana'), [], day('2026-11-10'))).toEqual([])
  })
  it('contul „_boost” are un salt brusc, fără aprecieri sau comentarii', async () => {
    const p = simulatedProvider('tiktok')
    const acc = account('vlad_boost')
    const before = (await p.fetchClips(acc, [], day('2026-11-23'))).find((c) => c.external_id.endsWith('-0'))!
    const after = (await p.fetchClips(acc, [], day('2026-11-26'))).find((c) => c.external_id.endsWith('-0'))!
    expect(after.view_count).toBeGreaterThan(before.view_count * 3)
    expect(after.view_count - before.view_count).toBeGreaterThan(3000)
    const engagement = after.like_count - before.like_count + (after.comment_count - before.comment_count)
    expect(engagement).toBeLessThan((after.view_count - before.view_count) * 0.002)
  })
  it('contul „_notag” are un clip fără al doilea hashtag', async () => {
    const [first] = await simulatedProvider('tiktok').fetchClips(account('dan_notag'), [], day('2026-11-26'))
    expect(first.caption.toLowerCase()).toContain('beachplease2027')
    expect(first.caption.toLowerCase()).not.toContain('scenademo')
  })
  it('un clip înregistrat prin link primește și el cifre simulate', async () => {
    const reg = { external_id: '7312345678901234567', platform: 'tiktok' } as Clip
    const out = await simulatedProvider('tiktok').fetchClips(account('ana'), [reg], day('2026-11-26'))
    expect(out.some((c) => c.external_id === '7312345678901234567')).toBe(true)
  })
})

describe('youtubeProvider', () => {
  const body = {
    items: [
      {
        id: 'dQw4w9WgXcQ',
        snippet: { title: 'Beach', description: 'Clip #BeachPlease2027 cod ANA27', channelId: 'UCabc', publishedAt: '2026-11-20T10:00:00Z' },
        statistics: { viewCount: '12345', likeCount: '321', commentCount: '12' },
      },
    ],
  }
  const reg = (id: string) => ({ platform: 'youtube', external_id: id }) as Clip
  const fake = (): { fetchFn: FetchFn; urls: string[] } => {
    const urls: string[] = []
    return { urls, fetchFn: async (u) => (urls.push(u), { ok: true, status: 200, json: async () => body }) }
  }

  it('cere videos.list cu snippet și statistics pentru id-urile înregistrate', async () => {
    const { fetchFn, urls } = fake()
    const out = await youtubeProvider('KEY', fetchFn).fetchClips(account('UCabc', 'youtube', 'youtube_api'), [reg('dQw4w9WgXcQ')], day('2026-11-26'))
    const u = new URL(urls[0])
    expect(u.origin + u.pathname).toBe('https://www.googleapis.com/youtube/v3/videos')
    expect(u.searchParams.get('part')).toBe('snippet,statistics')
    expect(u.searchParams.get('id')).toBe('dQw4w9WgXcQ')
    expect(u.searchParams.get('key')).toBe('KEY')
    expect(out).toEqual([
      {
        external_id: 'dQw4w9WgXcQ',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        caption: 'Beach\nClip #BeachPlease2027 cod ANA27',
        published_at: '2026-11-20T10:00:00.000Z',
        view_count: 12345,
        like_count: 321,
        comment_count: 12,
        owner_external_id: 'UCabc',
      },
    ])
  })
  it('fără clipuri înregistrate nu face nicio cerere', async () => {
    const { fetchFn, urls } = fake()
    expect(await youtubeProvider('KEY', fetchFn).fetchClips(account('UCabc', 'youtube', 'youtube_api'), [], day('2026-11-26'))).toEqual([])
    expect(urls).toHaveLength(0)
  })
  it('cererile se împart la 50 de id-uri', async () => {
    const { fetchFn, urls } = fake()
    const ids = Array.from({ length: 120 }, (_, i) => `v${String(i).padStart(10, '0')}`)
    await youtubeProvider('KEY', fetchFn).fetchClips(account('UCabc', 'youtube', 'youtube_api'), ids.map(reg), day('2026-11-26'))
    expect(urls).toHaveLength(3)
  })
  it('HTTP greșit și răspuns neașteptat aruncă erori clare', async () => {
    const acc = account('UCabc', 'youtube', 'youtube_api')
    await expect(youtubeProvider('K', async () => ({ ok: false, status: 403, json: async () => ({}) })).fetchClips(acc, [reg('dQw4w9WgXcQ')], day('2026-11-26'))).rejects.toThrow('403')
    await expect(youtubeProvider('K', async () => ({ ok: true, status: 200, json: async () => ({ nope: 1 }) })).fetchClips(acc, [reg('dQw4w9WgXcQ')], day('2026-11-26'))).rejects.toThrow()
  })
  it('contul e verificat doar cu canalul potrivit ȘI codul în descriere', async () => {
    const { fetchFn } = fake()
    const acc = account('UCabc', 'youtube', 'youtube_api')
    const remote = await youtubeProvider('KEY', fetchFn).fetchClips(acc, [reg('dQw4w9WgXcQ')], day('2026-11-26'))
    expect(accountVerified(acc, remote, 'ANA27')).toBe(true)
    expect(accountVerified(acc, remote, 'ana27')).toBe(true)
    expect(accountVerified(acc, remote, 'ALTCOD9')).toBe(false)
    expect(accountVerified({ ...acc, external_id: 'UCaltul' }, remote, 'ANA27')).toBe(false)
  })
})

describe('pickProviders', () => {
  it('fără cheie sunt doar cele trei simulate; cu cheie apare și YouTube real', () => {
    const none = pickProviders({})
    expect(none.map((p) => `${p.platform}:${p.kind}`).sort()).toEqual(['instagram:simulated', 'tiktok:simulated', 'youtube:simulated'])
    const withKey = pickProviders({ YOUTUBE_API_KEY: 'K' }, async () => ({ ok: true, status: 200, json: async () => ({}) }))
    expect(withKey.map((p) => `${p.platform}:${p.kind}`)).toContain('youtube:youtube_api')
    expect(withKey).toHaveLength(4)
  })
})
