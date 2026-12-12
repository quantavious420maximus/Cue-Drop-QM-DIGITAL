import { LINK_MAX } from './config'
import { fail, ok, type Result } from './result'
import type { Network, ProofHost } from './state'

export interface Proof {
  /** The normalised address: what `new URL` makes of it. */
  url: string
  host: ProofHost
}

const HOSTS: readonly (readonly [ProofHost, readonly string[]])[] = [
  ['tiktok', ['tiktok.com']],
  ['instagram', ['instagram.com', 'instagr.am']],
  ['youtube', ['youtube.com', 'youtu.be']],
]

/** Which network a host name belongs to, `altul` for any other (the demo accepts every host). */
export function hostOf(hostname: string): ProofHost {
  const h = hostname.toLowerCase().replace(/^www\./, '')
  for (const [name, domains] of HOSTS) if (domains.some((d) => h === d || h.endsWith(`.${d}`))) return name
  return 'altul'
}

/** A proof link must be a plain http or https address of a real-looking host. Nothing else is accepted, so nothing else is ever rendered as a link. */
export function parseProofLink(input: string): Result<Proof> {
  const raw = input.trim()
  if (raw === '') return fail('link_empty', 'Paste the link of your post.')
  if (raw.length > LINK_MAX) return fail('link_long', 'The link is too long.')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return fail('link_invalid', 'This is not a web address.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return fail('link_scheme', 'Only http and https links are accepted.')
  if (url.username || url.password) return fail('link_invalid', 'This is not a web address.')
  if (!url.hostname.includes('.')) return fail('link_invalid', 'This is not a web address.')
  return ok({ url: url.toString(), host: hostOf(url.hostname) })
}

export interface FeedLink {
  /** The normalised address: what `new URL` makes of it. */
  url: string
  network: Network
}

/**
 * The hosts a feed link may have: the three networks and `youtu.be`, alone or with one of the prefixes `www.`, `m.` or `vm.` (`youtu.be` takes `www.` only). The match is on the
 * whole host name, so `tiktok.com.example.org`, `eviltiktok.com` and `a.b.tiktok.com` are all refused.
 */
const FEED_HOSTS: readonly (readonly [Network, RegExp])[] = [
  ['tiktok', /^(?:(?:www|m|vm)\.)?tiktok\.com$/],
  ['instagram', /^(?:(?:www|m|vm)\.)?instagram\.com$/],
  ['youtube', /^(?:(?:www|m|vm)\.)?youtube\.com$/],
  ['youtube', /^(?:www\.)?youtu\.be$/],
]

/** The network of a feed host, or null when the host is not one of the allowed ones. */
export const feedNetworkOf = (hostname: string): Network | null => FEED_HOSTS.find(([, re]) => re.test(hostname.toLowerCase()))?.[0] ?? null

/** A link an organiser adds to the feed: https only, on one of the networks' hosts, no credentials, no port, a path of its own. Anything else is refused with a code the screen explains. */
export function parseFeedLink(input: string): Result<FeedLink> {
  const raw = input.trim()
  if (raw === '') return fail('link_empty', 'Paste the link of the post.')
  if (raw.length > LINK_MAX) return fail('link_long', 'The link is too long.')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return fail('link_invalid', 'This is not a web address.')
  }
  if (url.protocol !== 'https:') return fail('feed_link_https', 'Only https links are accepted.')
  if (url.username || url.password || url.port) return fail('feed_link_host', 'The link must be a plain address on TikTok, Instagram or YouTube.')
  const network = feedNetworkOf(url.hostname)
  if (!network) return fail('feed_link_host', 'The link must be on tiktok.com, instagram.com, youtube.com or youtu.be.')
  if (url.pathname === '/' || url.pathname === '') return fail('feed_link_path', 'The link must lead to a post, not to the front page.')
  return ok({ url: url.toString(), network })
}
