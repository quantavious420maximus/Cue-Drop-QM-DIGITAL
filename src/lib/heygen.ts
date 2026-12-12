import { recordFail, recordOk } from './ops-runtime'
import { serviceFetch } from './service-fetch'
/**
 * The HeyGen client of „Mesajul artistului”: a portrait goes up once, a short vertical video is made from it with a script and a voice, and its
 * status is read until it is done. Server only: the key never leaves this module, is never logged and never reaches the browser.
 *
 * Written against the official documentation, read on 2026-12-03 (docs.heygen.com now redirects to developers.heygen.com):
 *   - Upload Asset, `POST https://api.heygen.com/v3/assets` (multipart, field `file`; answers `data.asset_id`):
 *       https://developers.heygen.com/docs/reference/upload-asset.md and https://developers.heygen.com/docs/upload-assets.md
 *   - Create Video, `POST https://api.heygen.com/v3/videos` with `type: "image"` (the talking-photo route: straight from an image to a video,
 *     no avatar training step; answers `data.video_id`):
 *       https://developers.heygen.com/docs/reference/create-video.md and https://developers.heygen.com/docs/image-to-video.md
 *   - Get Video, `GET https://api.heygen.com/v3/videos/{video_id}` (`data.status` is `pending`, `processing`, `completed` or `failed`;
 *     `data.video_url` and `data.thumbnail_url` are presigned and expire, so they are read again each time and never kept):
 *       https://developers.heygen.com/docs/reference/get-video.md and https://developers.heygen.com/docs/video-details.md
 *   - Errors are `{ error: { code, message, param, doc_url, request_id } }`; the key travels in the `x-api-key` header.
 *
 * Two things the pages do not settle, handled on the safe side here: the create call's example shows `status: "waiting"`, which is not in the list
 * of the read call, so every status that is neither `completed` nor `failed` counts as still in work; and no lifetime is given for the presigned
 * addresses, so none is ever stored.
 *
 * The other documented road (create a Photo Avatar once, then `type: "avatar"` with its `avatar_id`) needs a separate step that has to finish
 * first; the stage needs the first clip fast, so the direct one is used.
 */

export interface HeygenEnv {
  HEYGEN_API_KEY?: string
  HEYGEN_VOICE_ID?: string
  HEYGEN_DAILY_CAP?: string
}

export const HEYGEN_BASE = 'https://api.heygen.com'
const TIMEOUT_MS = 25_000

export type HeygenSetting = 'HEYGEN_API_KEY' | 'HEYGEN_VOICE_ID'

/** HeyGen is not set up: which settings are missing. Nothing was sent anywhere. */
export interface NotConnected {
  ok: false
  kind: 'not_connected'
  missing: HeygenSetting[]
}

/** HeyGen answered with an error, or could not be reached (`status` 0). The text is HeyGen's own, cut short; it never holds the key. */
export interface HeygenFailure {
  ok: false
  kind: 'error'
  status: number
  code: string
  message: string
}

export type HeygenResult<T> = { ok: true; value: T } | NotConnected | HeygenFailure

export interface RemoteVideo {
  /** HeyGen's own word, as it came. */
  raw_status: string
  /** Reduced to what the app tells apart: anything that is neither done nor failed is still in work. */
  status: 'processing' | 'ready' | 'failed'
  /** Presigned and short-lived: for this one answer only, never to be stored. Null until the video is done. */
  video_url: string | null
  thumbnail_url: string | null
  duration: number | null
  failure: { code: string; message: string } | null
}

export interface Heygen {
  /** Sends the artist's portrait (JPEG or PNG bytes) and returns the id HeyGen gave it. Needs only the key. */
  uploadPortrait(bytes: Uint8Array, mime: 'image/jpeg' | 'image/png'): Promise<HeygenResult<{ asset_id: string }>>
  /** Starts a vertical 720p talking-photo video from an uploaded portrait, a script and the configured voice. `idempotencyKey` makes a repeated call return the first answer instead of a second video. */
  createVideo(input: { asset_id: string; script: string; title?: string; idempotencyKey: string }): Promise<HeygenResult<{ video_id: string }>>
  /** The status of a video and, when it is done, a fresh playback address. */
  getVideo(videoId: string): Promise<HeygenResult<RemoteVideo>>
}

const clean = (v: string | undefined): string => (v ?? '').trim()

/** What is set and what is missing. A generation needs both the key and the voice. */
export function heygenSetup(env: HeygenEnv): { connected: boolean; missing: HeygenSetting[]; voice: boolean; voice_id: string } {
  const missing: HeygenSetting[] = []
  if (clean(env.HEYGEN_API_KEY) === '') missing.push('HEYGEN_API_KEY')
  if (clean(env.HEYGEN_VOICE_ID) === '') missing.push('HEYGEN_VOICE_ID')
  return { connected: missing.length === 0, missing, voice: clean(env.HEYGEN_VOICE_ID) !== '', voice_id: clean(env.HEYGEN_VOICE_ID) }
}

/** The most generations one day may use: `HEYGEN_DAILY_CAP` when it is a whole number from 0 up, otherwise the default. */
export function dailyCap(env: HeygenEnv, fallback: number): number {
  const raw = clean(env.HEYGEN_DAILY_CAP)
  const n = Number(raw)
  return raw !== '' && Number.isInteger(n) && n >= 0 && n <= 10_000 ? n : fallback
}

const text = (v: unknown, max = 200): string => (typeof v === 'string' ? v : '').slice(0, max)

async function failureOf(res: Response): Promise<HeygenFailure> {
  let code = `http_${res.status}`
  let message = ''
  try {
    const body = (await res.json()) as { error?: { code?: unknown; message?: unknown } }
    code = text(body.error?.code, 80) || code
    message = text(body.error?.message)
  } catch {
    // not JSON: the status alone is what is known
  }
  return { ok: false, kind: 'error', status: res.status, code, message: message || `HeyGen a răspuns ${res.status}.` }
}

const unreachable = (error: unknown): HeygenFailure => ({
  ok: false,
  kind: 'error',
  status: 0,
  code: error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError') ? 'timeout' : 'unreachable',
  message: 'HeyGen nu a putut fi contactat.',
})

const badShape = (): HeygenFailure => ({ ok: false, kind: 'error', status: 200, code: 'unexpected_response', message: 'Răspunsul HeyGen nu are forma din documentație.' })

export function createHeygen(env: HeygenEnv, fetchImpl: typeof fetch = fetch): Heygen {
  const key = clean(env.HEYGEN_API_KEY)
  const voice = clean(env.HEYGEN_VOICE_ID)
  const need = (...settings: HeygenSetting[]): NotConnected | null => {
    const missing = settings.filter((s) => clean(env[s]) === '')
    return missing.length > 0 ? { ok: false, kind: 'not_connected', missing } : null
  }
  const call = async <T>(path: string, init: RequestInit, read: (data: Record<string, unknown>) => T | null): Promise<HeygenResult<T>> => {
    let res: Response
    try {
      res = await serviceFetch('heygen', fetchImpl, `${HEYGEN_BASE}${path}`, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), 'x-api-key': key } }, TIMEOUT_MS)
    } catch (error) {
      return unreachable(error)
    }
    if (!res.ok) return failureOf(res)
    try {
      const body = (await res.json()) as { data?: unknown }
      const value = typeof body.data === 'object' && body.data !== null ? read(body.data as Record<string, unknown>) : null
      if (value === null) recordFail('heygen', 'other')
      else recordOk('heygen')
      return value === null ? badShape() : { ok: true, value }
    } catch {
      recordFail('heygen', 'other')
      return badShape()
    }
  }
  return {
    async uploadPortrait(bytes, mime) {
      const off = need('HEYGEN_API_KEY')
      if (off) return off
      const form = new FormData()
      form.append('file', new Blob([bytes as BlobPart], { type: mime }), mime === 'image/png' ? 'portret.png' : 'portret.jpg')
      return call('/v3/assets', { method: 'POST', body: form }, (d) => (typeof d.asset_id === 'string' && d.asset_id !== '' ? { asset_id: d.asset_id } : null))
    },
    async createVideo({ asset_id, script, title, idempotencyKey }) {
      const off = need('HEYGEN_API_KEY', 'HEYGEN_VOICE_ID')
      if (off) return off
      const body = { type: 'image', image: { type: 'asset_id', asset_id }, script, voice_id: voice, resolution: '720p', aspect_ratio: '9:16', ...(title ? { title } : {}) }
      return call('/v3/videos', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(body) }, (d) => (typeof d.video_id === 'string' && d.video_id !== '' ? { video_id: d.video_id } : null))
    },
    async getVideo(videoId) {
      const off = need('HEYGEN_API_KEY')
      if (off) return off
      return call(`/v3/videos/${encodeURIComponent(videoId)}`, { method: 'GET' }, (d): RemoteVideo | null => {
        if (typeof d.status !== 'string') return null
        const status = d.status === 'completed' ? 'ready' : d.status === 'failed' ? 'failed' : 'processing'
        const url = (v: unknown): string | null => (typeof v === 'string' && /^https:\/\//.test(v) ? v : null)
        // a video said to be done without an address to play is not done for anybody: it is still in work
        if (status === 'ready' && url(d.video_url) === null) return { raw_status: d.status, status: 'processing', video_url: null, thumbnail_url: null, duration: null, failure: null }
        return {
          raw_status: d.status,
          status,
          video_url: status === 'ready' ? url(d.video_url) : null,
          thumbnail_url: status === 'ready' ? url(d.thumbnail_url) : null,
          duration: typeof d.duration === 'number' ? d.duration : null,
          failure: status === 'failed' ? { code: text(d.failure_code, 80) || 'failed', message: text(d.failure_message) || 'HeyGen nu a putut genera clipul.' } : null,
        }
      })
    },
  }
}
