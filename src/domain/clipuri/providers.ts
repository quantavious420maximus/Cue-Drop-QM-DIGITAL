import { z } from 'zod'
import type { Clip, ConnectedAccount, Platform, ProviderKind } from './types'

/** What a platform reports about one post. */
export interface RemoteClip {
  external_id: string
  url: string
  caption: string
  published_at: string
  view_count: number
  like_count: number
  comment_count: number
  owner_external_id: string
}

/**
 * A source of clip data for one platform. A real TikTok or Instagram provider is a drop-in:
 * implement this, return it from `pickProviders` and connect accounts with its `kind`.
 * `clips` are the posts the participant already registered for this account.
 */
export interface SocialProvider {
  platform: Platform
  kind: ProviderKind
  fetchClips(account: ConnectedAccount, clips: Pick<Clip, 'external_id' | 'platform'>[], now: Date): Promise<RemoteClip[]>
}

export type FetchFn = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

// ---------- simulated ----------

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** Invented posts are published from this moment on, over eight days. */
const SIM_EPOCH = Date.UTC(2026, 10, 16, 10)
const BOOST_SUFFIX = '_boost'
const NOTAG_SUFFIX = '_notag'
const BOOST_AFTER_HOURS = 30
const BOOST_EXTRA_VIEWS = 85_000
export const SIM_TAGS = '#BeachPlease2027 #ScenaDemo'

function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

function rng(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Views as a function of hours since posting: a fast start and a long slow tail, so later readings keep growing. */
function curve(final: number, hours: number): number {
  return Math.round(final * (0.55 * (1 - Math.exp(-hours / 40)) + 0.45 * (1 - Math.exp(-hours / 400))))
}

const PHRASES = ['Momentul meu preferat de la festival', 'Cum am simțit scena', 'Backstage, așa cum l-am văzut eu', 'Ce s-a întâmplat pe scenă']

function simulate(account: ConnectedAccount, platform: Platform, externalId: string, seedKey: string, index: number, now: Date): RemoteClip | null {
  const r = rng(hash(seedKey))
  const boosted = account.handle.toLowerCase().endsWith(BOOST_SUFFIX) && index === 0
  const noTag = account.handle.toLowerCase().endsWith(NOTAG_SUFFIX) && index === 0
  const published = SIM_EPOCH + (boosted ? 6 * DAY : Math.floor(r() * 8) * DAY + Math.floor(r() * 10) * HOUR)
  const hours = (now.getTime() - published) / HOUR
  if (hours < 0) return null
  const final = boosted ? 2200 : Math.round(600 + r() ** 3 * 90_000)
  const base = curve(final, hours)
  const views = base + (boosted && hours >= BOOST_AFTER_HOURS ? BOOST_EXTRA_VIEWS : 0)
  // Likes and comments follow the organic part only, so a bought jump has almost none.
  const like_count = Math.round(base * 0.06 * (0.6 + r() * 0.8))
  const comment_count = Math.round(base * 0.004 * (0.6 + r() * 0.8))
  return {
    external_id: externalId,
    url: `https://example.test/clip/${platform}/${externalId}`,
    caption: `${PHRASES[Math.floor(r() * PHRASES.length)]} ${noTag ? '#BeachPlease2027' : SIM_TAGS}`,
    published_at: new Date(published).toISOString(),
    view_count: views,
    like_count,
    comment_count,
    owner_external_id: account.external_id,
  }
}

/** What the simulated provider reports for an account at `now`: two to four invented posts plus any registered one. Synchronous and pure. */
export function simulatedClips(platform: Platform, account: ConnectedAccount, clips: Pick<Clip, 'external_id'>[], now: Date): RemoteClip[] {
  const own = 2 + (hash(account.external_id) % 3)
  const out: RemoteClip[] = []
  const ids = new Set<string>()
  for (let i = 0; i < own; i++) {
    const id = `sim-${platform}-${hash(account.external_id).toString(36)}-${i}`
    ids.add(id)
    const c = simulate(account, platform, id, `${platform}:${account.external_id}:${i}`, i, now)
    if (c) out.push(c)
  }
  for (const reg of clips) {
    if (ids.has(reg.external_id)) continue
    const c = simulate(account, platform, reg.external_id, `${platform}:reg:${reg.external_id}`, 99, now)
    if (c) out.push(c)
  }
  return out
}

/** No network. Grows the views of invented posts with `now`. Everything it returns is simulated. */
export function simulatedProvider(platform: Platform): SocialProvider {
  return {
    platform,
    kind: 'simulated',
    async fetchClips(account, clips, now) {
      return simulatedClips(platform, account, clips, now)
    },
  }
}

// ---------- YouTube Data API v3 ----------

const YtResponse = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      snippet: z.object({ title: z.string().default(''), description: z.string().default(''), channelId: z.string(), publishedAt: z.string() }),
      statistics: z.object({ viewCount: z.string().optional(), likeCount: z.string().optional(), commentCount: z.string().optional() }).default({}),
    }),
  ),
})

const num = (s: string | undefined) => (s === undefined ? 0 : Number(s) || 0)

/**
 * Real YouTube Data API v3: `videos.list` with `part=snippet,statistics` for the videos the participant registered by link.
 * It does not search or list a channel; a video that is private or removed is simply absent from the answer.
 * Caption is the title plus the description, so a hashtag in either counts.
 */
export function youtubeProvider(apiKey: string, fetchFn: FetchFn): SocialProvider {
  return {
    platform: 'youtube',
    kind: 'youtube_api',
    async fetchClips(_account, clips) {
      const ids = clips.filter((c) => c.platform === 'youtube').map((c) => c.external_id)
      const out: RemoteClip[] = []
      for (let i = 0; i < ids.length; i += 50) {
        const q = new URLSearchParams({ part: 'snippet,statistics', id: ids.slice(i, i + 50).join(','), key: apiKey })
        const res = await fetchFn(`https://www.googleapis.com/youtube/v3/videos?${q.toString()}`)
        if (!res.ok) throw new Error(`YouTube API a răspuns cu HTTP ${res.status}`)
        const parsed = YtResponse.parse(await res.json())
        for (const v of parsed.items) {
          out.push({
            external_id: v.id,
            url: `https://www.youtube.com/watch?v=${v.id}`,
            caption: `${v.snippet.title}\n${v.snippet.description}`,
            published_at: new Date(v.snippet.publishedAt).toISOString(),
            view_count: num(v.statistics.viewCount),
            like_count: num(v.statistics.likeCount),
            comment_count: num(v.statistics.commentCount),
            owner_external_id: v.snippet.channelId,
          })
        }
      }
      return out
    },
  }
}

/** An account is verified once a fetched post is owned by it and its text carries the participant's personal code. */
export function accountVerified(account: ConnectedAccount, remote: RemoteClip[], code: string): boolean {
  const wanted = code.trim().toUpperCase()
  return wanted !== '' && remote.some((r) => r.owner_external_id === account.external_id && r.caption.toUpperCase().includes(wanted))
}

/** The simulated provider for every platform, plus the real YouTube one only when a key is set. */
export function pickProviders(env: Record<string, string | undefined> = process.env, fetchFn: FetchFn = (u) => fetch(u, { signal: AbortSignal.timeout(8000) })): SocialProvider[] {
  const all: SocialProvider[] = (['youtube', 'tiktok', 'instagram'] as const).map(simulatedProvider)
  const key = env.YOUTUBE_API_KEY?.trim()
  if (key) all.push(youtubeProvider(key, fetchFn))
  return all
}
