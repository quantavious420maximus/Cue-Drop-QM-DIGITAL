import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStore, type Store } from '../../src/domain/store'
import { setSwitch } from '../../src/domain/ops/switches'
import { writePick } from '../../src/domain/mesaj-artist/state'
import { greeting, selectAvatar, queueThanks, active, advance, begin, history, playback, reserve, tenSeconds } from '../../src/lib/artist-demo'

let store: Store
vi.mock('../../src/twin/request', () => ({ withStore: async (fn: (s: Store) => unknown) => fn(store) }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

describe('Artiști', () => {
  it('personalizes once per first ticket and only with an enabled avatar', () => {
    const s = createMemoryStore()
    s.mesajArtist.set('artist-demo:a', { kind: 'artist-demo', id: 'a', avatar: 'face', created: 1, phase: 'ready', lease: 0 })
    for (const barcode of ['one', 'two', 'three'])
      writePick(s, {
        kind: 'pick',
        artist: 'andru',
        first_name: barcode === 'one' ? 'Ștefan' : 'Ana',
        lang: 'ro',
        barcode,
        email: 'buyer@example.test',
        at: new Date().toISOString(),
      })
    expect(queueThanks(s, 'one', 2, 2)).toBeNull()
    expect(selectAvatar(s, 'a')).toBe(true)
    setSwitch(s, 'ai_off', true, 'owner', new Date())
    expect(queueThanks(s, 'one', 2, 2)).toBeNull()
    setSwitch(s, 'ai_off', false, 'owner', new Date())
    const id = queueThanks(s, 'one', 2, 2)
    expect(id).toBeTruthy()
    expect(queueThanks(s, 'one', 3, 2)).toBe(id)
    expect(queueThanks(s, 'two', 4, 2)).not.toBe(id)
    expect(queueThanks(s, 'three', 5, 2)).toBeNull()
    expect(history(s).map((j) => j.firstName)).toEqual(['Ana', 'Ștefan', undefined])
    expect(greeting('Ștefan Pop')).toContain('Hei, Ștefan!')
    expect(greeting('Ana', 'en')).toContain('Hey, Ana!')
    expect(greeting('Ana', 'ro', '2027-07-09')).toContain('9 iulie')
    expect(selectAvatar(s, id)).toBe(false)
    expect(selectAvatar(s, null)).toBe(true)
    expect(queueThanks(s, 'three', 6, 3)).toBeNull()
  })
  it('prevents duplicate submissions and honours the shared cap', () => {
    const s = createMemoryStore()
    expect(reserve(s, 'abc', 0, 1)).toBe(true)
    expect(reserve(s, 'def', 0, 2)).toBe(false)
    const j = history(s)[0]
    s.mesajArtist.set('artist-demo:abc', { ...j, phase: 'ready' })
    expect(reserve(s, 'abc', 0, 2)).toBe(false)
    expect(reserve(s, 'def', 0, 1)).toBe(false)
  })
  it('makes a 10 second WAV with a silent tail and rejects truncated audio', () => {
    const pcm = Buffer.alloc(400000, 1)
    const wav = tenSeconds(pcm)
    expect(wav.length).toBe(480044)
    expect(wav.readUInt32LE(24)).toBe(24000)
    expect(wav[44]).toBe(1)
    expect(wav.at(-1)).toBe(0)
    expect(() => tenSeconds(Buffer.alloc(32))).toThrow()
  })
  it('waits for the photo avatar, uses the artist recording once, archives and signs the result', async () => {
    vi.useFakeTimers()
    store = createMemoryStore()
    vi.stubEnv('HEYGEN_API_KEY', 'fake')
    vi.stubEnv('HEYGEN_VOICE_ID', 'andru')
    vi.stubEnv('SCENA_PERSIST', '0')
    const data = (value: unknown) => Response.json({ data: value })
    let ready = false,
      voices = 0,
      renders = 0
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/assets'))
        return data({ asset_id: (init.body as FormData).get('file') instanceof File ? ((init.body as FormData).get('file') as File).name : 'wrong' })
      if (url.endsWith('/avatars')) return data({ avatar_item: { id: 'face' } })
      if (url.endsWith('/looks/face')) return data({ status: ready ? 'completed' : 'processing' })
      if (url.endsWith('/models/audio/tts')) {
        voices++
        expect(JSON.parse(String(init.body))).toMatchObject({ voice_id: 'andru', language: 'ro' })
        return data({ audio_url: 'https://example.test/voice' })
      }
      if (url.endsWith('/voice')) return new Response(new Uint8Array(432000))
      if (url.endsWith('/videos')) {
        renders++
        expect(JSON.parse(String(init.body))).toMatchObject({ avatar_id: 'face', audio_asset_id: 'andru.wav' })
        return data({ video_id: 'vid' })
      }
      if (url.endsWith('/videos/vid')) return data({ status: 'completed', video_url: 'https://example.test/test.mp4', duration: 10 })
      if (url.endsWith('test.mp4')) return new Response('1234ftypmp42')
      throw new Error('unexpected request')
    })
    vi.stubGlobal('fetch', fetcher)
    expect(await begin('demo', new File(['test'], 'test.jpg'))).toBe(202)
    await advance()
    expect(voices).toBe(0)
    ready = true
    vi.advanceTimersByTime(6000)
    await Promise.all([advance(), advance()])
    expect(voices).toBe(1)
    expect(renders).toBe(1)
    vi.advanceTimersByTime(6000)
    await advance()
    expect(history(store)[0].phase).toBe('ready')
    expect(active(history(store)[0])).toBe(false)
    expect(await playback(store, 'demo')).toContain('/api/studio/blob/')
  })
})
