import { describe, expect, it } from 'vitest'
import { blobStoreFrom, memoryBlobStore, verifyBlobToken } from '../../src/lib/studio-blob'

describe('locul fișierelor', () => {
  it('fără chei Supabase sau cu SCENA_PERSIST=0 folosește memoria', () => {
    expect(blobStoreFrom({ SCENA_PERSIST: '0', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' }).kind).toBe('memorie')
    expect(blobStoreFrom({}).kind).toBe('memorie')
    expect(blobStoreFrom({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' }).kind).toBe('supabase')
  })
  it('memoria: o adresă semnată de urcare și una de citire, fiecare pentru o singură cheie și o singură metodă', async () => {
    const b = memoryBlobStore('un-secret-lung-de-proba', () => new Date('2026-12-05T12:00:00Z'))
    const up = await b.signUpload('c/f-1/r1.mp4', 10, 'video/mp4')
    expect(up.method).toBe('PUT')
    const u = new URL(up.url, 'http://scena.test')
    expect(u.pathname).toBe(`/api/studio/blob/${encodeURIComponent('c/f-1/r1.mp4')}`)
    const ok = await verifyBlobToken('un-secret-lung-de-proba', 'c/f-1/r1.mp4', 'PUT', u.searchParams, new Date('2026-12-05T12:01:00Z'))
    expect(ok).toBe(true)
    expect(await verifyBlobToken('un-secret-lung-de-proba', 'c/f-1/r1.mp4', 'GET', u.searchParams, new Date('2026-12-05T12:01:00Z'))).toBe(false)
    expect(await verifyBlobToken('un-secret-lung-de-proba', 'c/f-2/r1.mp4', 'PUT', u.searchParams, new Date('2026-12-05T12:01:00Z'))).toBe(false)
    expect(await verifyBlobToken('un-secret-lung-de-proba', 'c/f-1/r1.mp4', 'PUT', u.searchParams, new Date('2026-12-05T13:00:00Z'))).toBe(false)
  })
  it('memoria păstrează, află și șterge fișierul', async () => {
    const b = memoryBlobStore('un-secret-lung-de-proba')
    b.put('k/1.mp4', new Uint8Array([1, 2, 3]), 'video/mp4')
    expect(await b.exists('k/1.mp4')).toBe(true)
    expect(await b.info('k/1.mp4')).toEqual({ bytes: 3, mime: 'video/mp4' })
    expect(b.get('k/1.mp4')?.bytes.length).toBe(3)
    await b.remove('k/1.mp4')
    expect(await b.exists('k/1.mp4')).toBe(false)
  })
  it('Supabase: cere adresele semnate de la Storage, cu cheia doar pe server', async () => {
    const calls: { url: string; init?: RequestInit }[] = []
    const fetch = async (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      if (url.includes('/object/upload/sign/')) return Response.json({ url: '/object/upload/sign/studio/c/f-1/r1.mp4?token=abc' })
      if (url.includes('/object/sign/')) return Response.json({ signedURL: '/object/sign/studio/c/f-1/r1.mp4?token=def' })
      if (url.includes('/object/info/')) return Response.json({ metadata: { size: 1234, mimetype: 'video/mp4' } })
      if (init?.method === 'DELETE') return new Response('no', { status: 500 })
      return new Response('{}', { status: 200 })
    }
    const b = blobStoreFrom({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'cheie' }, fetch)
    const up = await b.signUpload('c/f-1/r1.mp4', 10, 'video/mp4')
    expect(up.url).toBe('https://x.supabase.co/storage/v1/object/upload/sign/studio/c/f-1/r1.mp4?token=abc')
    expect(up.headers['content-type']).toBe('video/mp4')
    expect(JSON.stringify(up)).not.toContain('cheie')
    expect(await b.signRead('c/f-1/r1.mp4', 300)).toBe('https://x.supabase.co/storage/v1/object/sign/studio/c/f-1/r1.mp4?token=def')
    expect(calls.every((c) => (c.init?.headers as Record<string, string>)?.authorization === 'Bearer cheie')).toBe(true)
    const bucket = calls.find((c) => c.url.endsWith('/storage/v1/bucket'))
    expect(JSON.parse(String(bucket?.init?.body))).toMatchObject({ id: 'studio', public: false, file_size_limit: 40 * 1024 * 1024, allowed_mime_types: ['video/mp4', 'video/webm'] })
    expect(await b.info('c/f-1/r1.mp4')).toEqual({ bytes: 1234, mime: 'video/mp4' })
    await expect(b.remove('c/f-1/r1.mp4')).rejects.toThrow()
  })

  it('a key that is not service_role (the public anon key) is said plainly, before anything is sent', async () => {
    const anon = 'x.' + Buffer.from(JSON.stringify({ role: 'anon', ref: 'abc' })).toString('base64url') + '.y'
    const calls: string[] = []
    const fetch = (async (url: string) => { calls.push(String(url)); return new Response('{}') }) as typeof globalThis.fetch
    const b = blobStoreFrom({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: anon }, fetch)
    await expect(b.upload('g/1.mp4', new Uint8Array([1]), 'video/mp4')).rejects.toThrow(/service_role/)
    expect(calls).toEqual([])
  })

  it('the bucket counts as ready only when it exists; any other refusal stops the upload with the storage message', async () => {
    const make = (status: number, message: string) => (async (url: string) => {
      if (String(url).endsWith('/storage/v1/bucket')) return Response.json({ statusCode: String(status), error: 'x', message }, { status })
      return new Response('{}')
    }) as typeof globalThis.fetch
    const exists = blobStoreFrom({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'cheie' }, make(400, 'The resource already exists'))
    await expect(exists.upload('g/1.mp4', new Uint8Array([1]), 'video/mp4')).resolves.toBeUndefined()
    const refused = blobStoreFrom({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'cheie' }, make(400, 'new row violates row-level security policy'))
    await expect(refused.upload('g/1.mp4', new Uint8Array([1]), 'video/mp4')).rejects.toThrow(/row-level security/)
  })
})
