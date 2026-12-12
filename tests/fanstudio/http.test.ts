import { beforeEach, describe, expect, it } from 'vitest'
import { ROLE_COOKIE, signRoleSession } from '../../src/domain/acces/token'
import { fanSub } from '../../src/domain/frontrow/actor'
import { participantKey } from '../../src/domain/clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import type { Store, StoreRun } from '../../src/domain/store'
import { blobKeyFor, reviewSubmission, submissionsOf } from '../../src/domain/fanstudio/submissions'
import { GATE_COOKIE, signSession, type GateEnv } from '../../src/lib/gate'
import { handleBlob, handleDownload, handleUpload } from '../../src/lib/fanstudio-http'
import { memoryBlobStore } from '../../src/lib/studio-blob'
import { fullStore } from '../integration/helpers'

const NOW = new Date('2026-12-05T12:00:00Z')
const SECONDS = Math.floor(NOW.getTime() / 1000)
const SECRET = 'un-secret-lung-de-cel-putin-16'
const ENV: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
const fan = async (id = 'f-1') => `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'client', sub: fanSub(id) }, SECONDS + 3600)}`
const marketing = async () => `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'marketing', sub: '-' }, SECONDS + 3600)}`
const owner = async () => `${GATE_COOKIE}=${await signSession(SECRET, SECONDS + 3600)}`

let store: Store
let run: StoreRun
const blobs = memoryBlobStore(SECRET, () => NOW)
const body = (over = {}) => ({ campaignId: SEED_CAMPAIGN_ID, templateId: 'vertical', bytes: 1000, seconds: 10, mime: 'video/mp4', requestId: 'r1', ...over })
const post = (b: unknown, cookie: string, done = false) =>
  new Request(`http://scena.test/api/studio/upload${done ? '?done=1' : ''}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(b) })

beforeEach(() => {
  store = fullStore()
  run = (async (job: (s: Store) => unknown) => job(store)) as StoreRun
  store.participants.set(participantKey(SEED_CAMPAIGN_ID, 'fr:f-1'), { campaign_id: SEED_CAMPAIGN_ID, fan_id: 'fr:f-1', display_name: 'Ioana', code: 'IO1', joined_at: NOW.toISOString(), accepts_label_rule: true })
})

describe('POST /api/studio/upload', () => {
  it('fără sesiune de fan: 401 sau 403', async () => {
    expect((await handleUpload(new Request('http://scena.test/api/studio/upload', { method: 'POST', body: '{}' }), run, blobs, ENV, NOW)).status).toBe(401)
    expect((await handleUpload(post(body(), await marketing()), run, blobs, ENV, NOW)).status).toBe(403)
  })
  it('refuză 40 MB + 1 și video/quicktime înainte de urcare', async () => {
    const big = await handleUpload(post(body({ bytes: 40 * 1024 * 1024 + 1 }), await fan()), run, blobs, ENV, NOW)
    expect(big.status).toBe(422)
    expect((await big.json()).code).toBe('TOO_BIG')
    expect((await handleUpload(post(body({ mime: 'video/quicktime' }), await fan()), run, blobs, ENV, NOW)).status).toBe(422)
  })
  it('un fan neînscris primește NOT_PARTICIPANT, ca pagina să-i arate înscrierea', async () => {
    const r = await handleUpload(post(body(), await fan('f-2')), run, blobs, ENV, NOW)
    expect(r.status).toBe(422)
    expect((await r.json()).code).toBe('NOT_PARTICIPANT')
  })
  it('întâi adresa de urcare, apoi „gata” creează clipul, doar dacă fișierul chiar a urcat', async () => {
    const first = await handleUpload(post(body(), await fan()), run, blobs, ENV, NOW)
    expect(first.status).toBe(200)
    const { key, upload } = await first.json()
    expect(key).toBe(blobKeyFor(SEED_CAMPAIGN_ID, 'f-1', 'r1', 'video/mp4'))
    expect(upload.method).toBe('PUT')
    expect((await handleUpload(post(body(), await fan(), true), run, blobs, ENV, NOW)).status).toBe(409)
    blobs.put(key, new Uint8Array(1000), 'video/mp4')
    const done = await handleUpload(post(body(), await fan(), true), run, blobs, ENV, NOW)
    expect(done.status).toBe(200)
    expect(submissionsOf(store, { fanId: 'f-1' })).toHaveLength(1)
  })
})

describe('GET /api/studio/download/[id]', () => {
  const sent = async () => {
    const { key } = await (await handleUpload(post(body(), await fan()), run, blobs, ENV, NOW)).json()
    blobs.put(key, new Uint8Array(1000), 'video/mp4')
    const r = await (await handleUpload(post(body(), await fan(), true), run, blobs, ENV, NOW)).json()
    return r.submission.id as string
  }
  const dl = (id: string, cookie: string) => handleDownload(new Request(`http://scena.test/api/studio/download/${id}`, { headers: { cookie } }), id, async () => store, blobs, ENV, NOW)
  it('403 pentru un clip care așteaptă și pentru alt fan; 302 pentru echipă', async () => {
    const id = await sent()
    expect((await dl(id, await fan())).status).toBe(403)
    expect((await dl(id, await fan('f-2'))).status).toBe(403)
    expect((await dl(id, await marketing())).status).toBe(302)
    expect((await dl(id, await owner())).status).toBe(302)
  })
  it('după aprobare, fanul lui primește 302', async () => {
    const id = await sent()
    reviewSubmission(store, id, 'aproba', null, 'marketing', NOW)
    expect((await dl(id, await fan())).status).toBe(302)
    expect((await dl(id, await fan('f-2'))).status).toBe(403)
  })
})

describe('/api/studio/blob/[key]', () => {
  it('primește PUT doar cu semnătura lui, iar mărimea și tipul se verifică din nou', async () => {
    const up = await blobs.signUpload('c/f-1/zz.mp4', 3, 'video/mp4')
    const u = new URL(up.url, 'http://scena.test')
    const put = (bytes: number, type = 'video/mp4', search = u.search) =>
      handleBlob(new Request(`http://scena.test${u.pathname}${search}`, { method: 'PUT', headers: { 'content-type': type }, body: new Uint8Array(bytes) }), 'c/f-1/zz.mp4', blobs, SECRET, NOW)
    expect((await put(3, 'video/mp4', '?t=x&e=1')).status).toBe(403)
    expect((await put(3, 'image/png')).status).toBe(415)
    expect((await put(3)).status).toBe(200)
    expect(await blobs.exists('c/f-1/zz.mp4')).toBe(true)
  })
})

describe('fișierul real, nu ce declară browserul (review)', () => {
  it('„gata” refuză un fișier mai mare sau de alt tip decât cel declarat și îl șterge', async () => {
    const { key } = await (await handleUpload(post(body({ requestId: 'big' }), await fan()), run, blobs, ENV, NOW)).json()
    blobs.put(key, new Uint8Array(5000), 'video/mp4')
    const r = await handleUpload(post(body({ requestId: 'big' }), await fan(), true), run, blobs, ENV, NOW)
    expect(r.status).toBe(422)
    expect((await r.json()).code).toBe('FILE_MISMATCH')
    expect(await blobs.exists(key)).toBe(false)
    expect(submissionsOf(store, { fanId: 'f-1' })).toHaveLength(0)
  })
  it('o reîncercare după ce fișierul a urcat nu mai cere încă o urcare', async () => {
    const first = await (await handleUpload(post(body({ requestId: 'again' }), await fan()), run, blobs, ENV, NOW)).json()
    blobs.put(first.key, new Uint8Array(1000), 'video/mp4')
    const second = await (await handleUpload(post(body({ requestId: 'again' }), await fan()), run, blobs, ENV, NOW)).json()
    expect(second.upload).toBeNull()
    expect(second.key).toBe(first.key)
  })
})

