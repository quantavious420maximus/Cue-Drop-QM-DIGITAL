import type { Platform } from './types'

const YT_ID = /^[A-Za-z0-9_-]{11}$/

/** Platform and post id from a link to a YouTube, TikTok or Instagram clip; null for anything else. */
export function parseClipUrl(raw: string): { platform: Platform; external_id: string } | null {
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '')
  const parts = u.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be') {
    return parts[0] && YT_ID.test(parts[0]) ? { platform: 'youtube', external_id: parts[0] } : null
  }
  if (host === 'youtube.com') {
    if (parts[0] === 'watch') {
      const v = u.searchParams.get('v')
      return v && YT_ID.test(v) ? { platform: 'youtube', external_id: v } : null
    }
    if ((parts[0] === 'shorts' || parts[0] === 'live') && parts[1] && YT_ID.test(parts[1])) return { platform: 'youtube', external_id: parts[1] }
    return null
  }
  if (host === 'tiktok.com') {
    if (parts[0]?.startsWith('@') && parts[1] === 'video' && /^\d{6,25}$/.test(parts[2] ?? '')) return { platform: 'tiktok', external_id: parts[2] }
    return null
  }
  if (host === 'instagram.com') {
    if (['reel', 'p', 'tv'].includes(parts[0] ?? '') && /^[A-Za-z0-9_-]{5,}$/.test(parts[1] ?? '')) return { platform: 'instagram', external_id: parts[1] }
    return null
  }
  return null
}
