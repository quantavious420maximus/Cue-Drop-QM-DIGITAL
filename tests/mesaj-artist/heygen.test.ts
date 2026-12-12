import { describe, expect, it } from 'vitest'
import { createHeygen, dailyCap, HEYGEN_BASE, heygenSetup } from '../../src/lib/heygen'
import { JPEG } from './helpers'

const KEY = 'test-key-not-real'
const ENV = { HEYGEN_API_KEY: KEY, HEYGEN_VOICE_ID: 'voice-123' }

interface Seen {
  url: string
  init: RequestInit
}

/** A fetch that never leaves the machine: it remembers what it was asked and answers what the test says. */
function fakeFetch(answer: (url: string, init: RequestInit) => Response | Promise<Response>): { fetch: typeof fetch; seen: Seen[] } {
  const seen: Seen[] = []
  const impl = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
    seen.push({ url: String(url), init })
    return answer(String(url), init)
  }) as typeof fetch
  return { fetch: impl, seen }
}
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const header = (init: RequestInit, name: string): string | undefined => (init.headers as Record<string, string>)[name]

describe('the HeyGen client, against the shapes of the documentation', () => {
  it('the base address is the documented one', () => {
    expect(HEYGEN_BASE).toBe('https://api.heygen.com')
  })

  it('uploads the portrait as multipart with the field `file` to POST /v3/assets and reads data.asset_id', async () => {
    const { fetch, seen } = fakeFetch(() => json({ data: { asset_id: 'asset-9', url: 'https://files.example/a.jpg', mime_type: 'image/jpeg', size_bytes: 8 } }))
    const r = await createHeygen(ENV, fetch).uploadPortrait(JPEG, 'image/jpeg')
    expect(r).toEqual({ ok: true, value: { asset_id: 'asset-9' } })
    expect(seen).toHaveLength(1)
    expect(seen[0].url).toBe('https://api.heygen.com/v3/assets')
    expect(seen[0].init.method).toBe('POST')
    expect(header(seen[0].init, 'x-api-key')).toBe(KEY)
    // no content type by hand: the form sets its own, with the boundary
    expect(header(seen[0].init, 'Content-Type')).toBeUndefined()
    const form = seen[0].init.body as FormData
    expect(form).toBeInstanceOf(FormData)
    expect([...form.keys()]).toEqual(['file'])
    const file = form.get('file') as File
    expect(file.type).toBe('image/jpeg')
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(JPEG)
  })

  it('starts a video with POST /v3/videos: type image, the asset, the script, the voice, 720p, 9:16, and an idempotency key', async () => {
    const { fetch, seen } = fakeFetch(() => json({ data: { video_id: 'v_abc', status: 'waiting', output_format: 'mp4', resolution: '720p', resolution_note: null } }))
    const r = await createHeygen(ENV, fetch).createVideo({ asset_id: 'asset-9', script: 'Salut, Maria!', title: 'Orbit Nibiru mesaj 1234', idempotencyKey: 'job-1' })
    expect(r).toEqual({ ok: true, value: { video_id: 'v_abc' } })
    expect(seen[0].url).toBe('https://api.heygen.com/v3/videos')
    expect(seen[0].init.method).toBe('POST')
    expect(header(seen[0].init, 'x-api-key')).toBe(KEY)
    expect(header(seen[0].init, 'Content-Type')).toBe('application/json')
    expect(header(seen[0].init, 'Idempotency-Key')).toBe('job-1')
    expect(JSON.parse(seen[0].init.body as string)).toEqual({
      type: 'image',
      image: { type: 'asset_id', asset_id: 'asset-9' },
      script: 'Salut, Maria!',
      voice_id: 'voice-123',
      resolution: '720p',
      aspect_ratio: '9:16',
      title: 'Orbit Nibiru mesaj 1234',
    })
  })

  it('reads a video with GET /v3/videos/{id}: completed is ready and carries the presigned addresses', async () => {
    const { fetch, seen } = fakeFetch(() => json({ data: { id: 'v_abc', status: 'completed', video_url: 'https://files.heygen.example/v.mp4?Expires=1', thumbnail_url: 'https://files.heygen.example/t.jpg', duration: 8.2, failure_code: null, failure_message: null } }))
    const r = await createHeygen(ENV, fetch).getVideo('v_abc/../x')
    expect(seen[0].url).toBe('https://api.heygen.com/v3/videos/v_abc%2F..%2Fx')
    expect(seen[0].init.method).toBe('GET')
    expect(header(seen[0].init, 'x-api-key')).toBe(KEY)
    expect(r).toEqual({ ok: true, value: { raw_status: 'completed', status: 'ready', video_url: 'https://files.heygen.example/v.mp4?Expires=1', thumbnail_url: 'https://files.heygen.example/t.jpg', duration: 8.2, failure: null } })
  })

  it('every status that is neither completed nor failed is still in work (pending, processing, and the undocumented waiting)', async () => {
    for (const status of ['pending', 'processing', 'waiting', 'something_new']) {
      const { fetch } = fakeFetch(() => json({ data: { id: 'v', status, video_url: null } }))
      const r = await createHeygen(ENV, fetch).getVideo('v')
      expect(r.ok && r.value.status, status).toBe('processing')
      expect(r.ok && r.value.video_url, status).toBeNull()
    }
  })

  it('a failed video carries failure_code and failure_message and no address', async () => {
    const { fetch } = fakeFetch(() => json({ data: { id: 'v', status: 'failed', video_url: 'https://should.not/appear.mp4', failure_code: 'face_not_found', failure_message: 'No face detected in the image.' } }))
    const r = await createHeygen(ENV, fetch).getVideo('v')
    expect(r).toMatchObject({ ok: true, value: { status: 'failed', video_url: null, failure: { code: 'face_not_found', message: 'No face detected in the image.' } } })
  })

  it('a video said to be done without an address, or with one that is not https, is not shown as done', async () => {
    for (const video_url of [null, 'http://plain.example/v.mp4', 'javascript:alert(1)']) {
      const { fetch } = fakeFetch(() => json({ data: { id: 'v', status: 'completed', video_url } }))
      const r = await createHeygen(ENV, fetch).getVideo('v')
      expect(r).toMatchObject({ ok: true, value: { status: 'processing', video_url: null } })
    }
  })

  it("an error answer gives HeyGen's code and message, never the key", async () => {
    const { fetch } = fakeFetch(() => json({ error: { code: 'invalid_parameter', message: 'The image must contain a clearly visible human face.', param: 'image', doc_url: null, request_id: 'req_1' } }, 400))
    const r = await createHeygen(ENV, fetch).createVideo({ asset_id: 'a', script: 's', idempotencyKey: 'k' })
    expect(r).toEqual({ ok: false, kind: 'error', status: 400, code: 'invalid_parameter', message: 'The image must contain a clearly visible human face.' })
    expect(JSON.stringify(r)).not.toContain(KEY)
  })

  it('401, 429 and an answer that is not JSON are errors with their status', async () => {
    const bad = fakeFetch(() => json({ error: { code: 'unauthorized', message: 'Invalid or expired API key. Verify your x-api-key header.' } }, 401))
    expect(await createHeygen(ENV, bad.fetch).getVideo('v')).toMatchObject({ ok: false, kind: 'error', status: 401, code: 'unauthorized' })
    const busy = fakeFetch(() => json({ error: { code: 'rate_limit_exceeded', message: 'Too many requests.' } }, 429))
    expect(await createHeygen(ENV, busy.fetch).uploadPortrait(JPEG, 'image/jpeg')).toMatchObject({ ok: false, status: 429, code: 'rate_limit_exceeded' })
    const html = fakeFetch(() => new Response('<html>Bad gateway</html>', { status: 502 }))
    expect(await createHeygen(ENV, html.fetch).getVideo('v')).toMatchObject({ ok: false, kind: 'error', status: 502, code: 'http_502' })
  })

  it('a network failure and an answer of another shape are errors, not exceptions', async () => {
    const down = fakeFetch(() => {
      throw new TypeError('fetch failed')
    })
    expect(await createHeygen(ENV, down.fetch).getVideo('v')).toMatchObject({ ok: false, kind: 'error', status: 0, code: 'unreachable' })
    const odd = fakeFetch(() => json({ data: { something: 'else' } }))
    expect(await createHeygen(ENV, odd.fetch).createVideo({ asset_id: 'a', script: 's', idempotencyKey: 'k' })).toMatchObject({ ok: false, kind: 'error', code: 'unexpected_response' })
    const none = fakeFetch(() => json({}))
    expect(await createHeygen(ENV, none.fetch).uploadPortrait(JPEG, 'image/jpeg')).toMatchObject({ ok: false, code: 'unexpected_response' })
  })
})

describe('HeyGen not connected', () => {
  it('with no key every function says what is missing and nothing is sent', async () => {
    const { fetch, seen } = fakeFetch(() => json({}))
    const off = createHeygen({ HEYGEN_API_KEY: '', HEYGEN_VOICE_ID: '' }, fetch)
    expect(await off.uploadPortrait(JPEG, 'image/jpeg')).toEqual({ ok: false, kind: 'not_connected', missing: ['HEYGEN_API_KEY'] })
    expect(await off.createVideo({ asset_id: 'a', script: 's', idempotencyKey: 'k' })).toEqual({ ok: false, kind: 'not_connected', missing: ['HEYGEN_API_KEY', 'HEYGEN_VOICE_ID'] })
    expect(await off.getVideo('v')).toEqual({ ok: false, kind: 'not_connected', missing: ['HEYGEN_API_KEY'] })
    expect(seen).toEqual([])
  })
  it('a key without a voice can upload and read, but cannot start a video', async () => {
    const { fetch, seen } = fakeFetch(() => json({ data: { asset_id: 'a' } }))
    const half = createHeygen({ HEYGEN_API_KEY: KEY }, fetch)
    expect((await half.uploadPortrait(JPEG, 'image/jpeg')).ok).toBe(true)
    expect(await half.createVideo({ asset_id: 'a', script: 's', idempotencyKey: 'k' })).toEqual({ ok: false, kind: 'not_connected', missing: ['HEYGEN_VOICE_ID'] })
    expect(seen).toHaveLength(1)
  })
  it('the setup says what is set and what is missing; blanks count as missing', () => {
    expect(heygenSetup({})).toEqual({ connected: false, missing: ['HEYGEN_API_KEY', 'HEYGEN_VOICE_ID'], voice: false, voice_id: '' })
    expect(heygenSetup({ HEYGEN_API_KEY: '  ', HEYGEN_VOICE_ID: 'v' })).toMatchObject({ connected: false, missing: ['HEYGEN_API_KEY'], voice: true })
    expect(heygenSetup(ENV)).toEqual({ connected: true, missing: [], voice: true, voice_id: 'voice-123' })
  })
  it('the daily cap is 30 unless HEYGEN_DAILY_CAP is a whole number from 0 up', () => {
    expect(dailyCap({}, 30)).toBe(30)
    expect(dailyCap({ HEYGEN_DAILY_CAP: '5' }, 30)).toBe(5)
    expect(dailyCap({ HEYGEN_DAILY_CAP: '0' }, 30)).toBe(0)
    for (const bad of ['-1', '2.5', 'multe', ' ', '99999999']) expect(dailyCap({ HEYGEN_DAILY_CAP: bad }, 30), bad).toBe(30)
  })
})
