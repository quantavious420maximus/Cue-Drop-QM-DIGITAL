import { describe, expect, it } from 'vitest'
import { canView } from '../../src/domain/acces/access'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { recordPick } from '../../src/domain/mesaj-artist/rules'
import { dayOf, jobOf, profileOf, stateOf, usedOn } from '../../src/domain/mesaj-artist/state'
import { DEFAULT_TEXTS } from '../../src/domain/mesaj-artist/template'
import { ReadOnlyError } from '../../src/domain/ops/read-only'
import { setSwitch } from '../../src/domain/ops/switches'
import type { Store } from '../../src/domain/store'
import { handlePortrait, handleStatus } from '../../src/lib/mesaj-artist-http'
import { buyerClipOp, capOf, consentOp, contextOf, decideOp, prepareOp, saveTextsOp, startSampleOp, statusOp, uploadPortraitOp, withdrawOp, type MesajDeps } from '../../src/lib/mesaj-artist-server'
import { fullStore } from '../integration/helpers'
import { ANDRU, artist, client, depsFor, failed, fakeHeygen, JPEG, later, NOW, organiser, OWNER, ready, team, type FakeHeygen } from './helpers'

const CONSENT = { version: CONSENT_VERSION, lang: 'ro' }

interface World {
  s: Store
  h: FakeHeygen
  deps: MesajDeps & { at: Date }
}
const world = (env?: MesajDeps['env']): World => {
  const s = fullStore()
  const h = fakeHeygen()
  return { s, h, deps: depsFor(s, h, env) }
}

/** The artist did everything and the sample is ready. */
async function withSample(w: World = world()): Promise<World> {
  expect((await consentOp(artist(), w.deps, ANDRU, CONSENT)).ok).toBe(true)
  expect((await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)).ok).toBe(true)
  const started = await startSampleOp(artist(), w.deps, ANDRU, 'ro')
  if (!started.ok) throw new Error(started.code)
  w.h.remote = ready()
  expect(await statusOp(artist(), w.deps, started.job.id)).toMatchObject({ ok: true, clip: { status: 'ready' } })
  return w
}
async function approved(w?: World): Promise<World> {
  const out = await withSample(w)
  expect((await decideOp(organiser, out.deps, ANDRU, { approve: true })).ok).toBe(true)
  return out
}
function buy(s: Store): { barcode: string; email: string } {
  const p = buyDemoTicket(s, NOW)
  if (!p.ok) throw new Error('buy')
  recordPick(s, { barcode: p.value.barcode, artist: ANDRU, lang: 'ro' }, NOW)
  return { barcode: p.value.barcode, email: p.value.buyer.email }
}

describe('who may do what', () => {
  it("only the artist of the page (or the owner) gives the consent, sends the portrait, saves the text and starts the sample", async () => {
    for (const who of [organiser, client(), team, artist('alta-trupa'), null]) {
      const w = world()
      expect(await consentOp(who, w.deps, ANDRU, CONSENT), 'consent').toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
      expect((await uploadPortraitOp(who, w.deps, ANDRU, JPEG)).ok, 'portrait').toBe(false)
      expect((await saveTextsOp(who, w.deps, ANDRU, DEFAULT_TEXTS)).ok, 'text').toBe(false)
      expect((await startSampleOp(who, w.deps, ANDRU, 'ro')).ok, 'sample').toBe(false)
      expect((await withdrawOp(who, w.deps, ANDRU)).ok, 'withdraw').toBe(false)
      expect(w.s.mesajArtist.size).toBe(0)
      expect(w.h.calls).toEqual({ upload: 0, create: [], get: [] })
    }
    const w = world()
    expect((await consentOp(OWNER, w.deps, ANDRU, CONSENT)).ok).toBe(true)
    expect(profileOf(w.s, ANDRU)?.consent?.by).toBe('owner')
  })

  it('the organiser approves; the client, the team and the artist (their own message least of all) cannot', async () => {
    const w = await withSample()
    for (const who of [client(), team, artist(), artist('alta-trupa'), null]) {
      expect(await decideOp(who, w.deps, ANDRU, { approve: true })).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
      expect(await decideOp(who, w.deps, ANDRU, { approve: false, reason: 'nu' })).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
      expect(await prepareOp(who, w.deps, ANDRU, 'ro')).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
    }
    expect(profileOf(w.s, ANDRU)?.decision).toBeNull()
    expect((await decideOp(organiser, w.deps, ANDRU, { approve: true })).ok).toBe(true)
    expect(profileOf(w.s, ANDRU)?.decision).toMatchObject({ status: 'approved', by: 'organizator' })
    const o = await withSample()
    expect((await decideOp(OWNER, o.deps, ANDRU, { approve: false, reason: 'Mai scurt.' })).ok).toBe(true)
    expect(profileOf(o.s, ANDRU)?.decision).toMatchObject({ status: 'rejected', by: 'owner', reason: 'Mai scurt.' })
  })

  it('a rejection without a reason is refused with its own code', async () => {
    const w = await withSample()
    expect(await decideOp(organiser, w.deps, ANDRU, { approve: false, reason: ' ' })).toEqual({ ok: false, code: 'REASON_REQUIRED', detail: '' })
  })

  it("a buyer's clip is asked for only by the buyer of that ticket, the organiser or the owner", async () => {
    const w = await approved()
    const { barcode, email } = buy(w.s)
    for (const who of [client('altcineva@example.test'), client(), artist(), team, null]) expect(await buyerClipOp(who, w.deps, barcode)).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
    expect(w.h.calls.create).toHaveLength(1) // the sample only
    const mine = await buyerClipOp(client(email), w.deps, barcode)
    expect(mine).toMatchObject({ ok: true, job: { status: 'processing', barcode } })
    expect(w.h.calls.create).toHaveLength(2)
    // a second ask makes no second clip
    expect(await buyerClipOp(organiser, w.deps, barcode)).toMatchObject({ ok: true, job: { id: mine.ok ? mine.job.id : '' } })
    expect(w.h.calls.create).toHaveLength(2)
  })

  it('the status of a clip: the organiser any, the artist only their own sample, a buyer only the clip of their own ticket', async () => {
    const w = await approved()
    const sampleId = profileOf(w.s, ANDRU)!.sample_id!
    const { barcode, email } = buy(w.s)
    const mine = await buyerClipOp(client(email), w.deps, barcode)
    const clipId = mine.ok ? mine.job.id : ''
    const other = buy(w.s)
    expect((await statusOp(organiser, w.deps, sampleId)).ok).toBe(true)
    expect((await statusOp(OWNER, w.deps, clipId)).ok).toBe(true)
    expect((await statusOp(artist(), w.deps, sampleId)).ok).toBe(true)
    expect((await statusOp(artist(), w.deps, clipId)).ok).toBe(false)
    expect((await statusOp(artist('alta-trupa'), w.deps, sampleId)).ok).toBe(false)
    expect((await statusOp(client(email), w.deps, clipId)).ok).toBe(true)
    expect((await statusOp(client(other.email), w.deps, clipId)).ok).toBe(false)
    expect((await statusOp(client(email), w.deps, sampleId)).ok).toBe(false)
    expect((await statusOp(team, w.deps, clipId)).ok).toBe(false)
    expect((await statusOp(null, w.deps, clipId)).ok).toBe(false)
    // a clip that does not exist answers like one that is not yours
    expect(await statusOp(client(email), w.deps, '00000000-0000-4000-8000-000000000000')).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
  })

  it('the page of the approval is the organiser\'s and the owner\'s; every role session reaches the routes, which check for themselves', () => {
    const s = fullStore()
    expect(canView(s, organiser, { page: 'mesaj' }, NOW)).toBe(true)
    expect(canView(s, OWNER, { page: 'mesaj' }, NOW)).toBe(true)
    for (const who of [artist(), client(), team, null]) expect(canView(s, who, { page: 'mesaj' }, NOW)).toBe(false)
    expect(roleAllowsPath({ role: 'artist', sub: 'andru' }, '/artist/andru')).toBe(true)
    expect(roleAllowsPath({ role: 'artist', sub: 'andru' }, '/consola/mesaj-artist')).toBe(false)
    expect(roleAllowsPath({ role: 'client', sub: '-' }, '/consola/mesaj-artist')).toBe(false)
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, '/consola/mesaj-artist')).toBe(true)
    for (const role of ['artist', 'client', 'organizator', 'echipa'] as const) expect(roleAllowsPath({ role, sub: role === 'artist' ? 'andru' : '-' }, '/api/mesaj-artist/status'), role).toBe(true)
  })
})

describe('the road of a generation', () => {
  it('nothing is sent to the video service without the recorded consent', async () => {
    const w = world()
    expect(await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)).toEqual({ ok: false, code: 'NO_CONSENT', detail: '' })
    expect(await startSampleOp(artist(), w.deps, ANDRU, 'ro')).toEqual({ ok: false, code: 'NO_CONSENT', detail: '' })
    expect(w.h.calls).toEqual({ upload: 0, create: [], get: [] })
  })

  it('the portrait must be a small JPEG; only the id HeyGen gives is kept', async () => {
    const w = world()
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    expect(await uploadPortraitOp(artist(), w.deps, ANDRU, new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toMatchObject({ ok: false, code: 'PORTRAIT_NOT_JPEG' })
    const big = new Uint8Array(3_500_001)
    big.set([0xff, 0xd8, 0xff])
    expect(await uploadPortraitOp(artist(), w.deps, ANDRU, big)).toMatchObject({ ok: false, code: 'PORTRAIT_TOO_BIG' })
    expect(await uploadPortraitOp(artist(), w.deps, ANDRU, new Uint8Array())).toMatchObject({ ok: false, code: 'PORTRAIT_TOO_BIG' })
    expect(w.h.calls.upload).toBe(0)
    expect((await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)).ok).toBe(true)
    expect(profileOf(w.s, ANDRU)?.portrait).toEqual({ asset_id: 'asset-1', uploaded_at: NOW.toISOString(), by: 'artist:andru' })
    expect(JSON.stringify([...w.s.mesajArtist.entries()])).not.toMatch(/255,216|\/9j\//)
  })

  it('the sample: reserved, sent once with the job id as the idempotency key, then in work', async () => {
    const w = world()
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)
    const started = await startSampleOp(artist(), w.deps, ANDRU, 'ro')
    expect(started).toMatchObject({ ok: true, job: { status: 'processing', purpose: 'sample' } })
    const id = started.ok ? started.job.id : ''
    expect(w.h.calls.create).toEqual([{ asset_id: 'asset-1', script: jobOf(w.s, id)!.script, idempotencyKey: id }])
    expect(jobOf(w.s, id)).toMatchObject({ video_id: 'video-1', status: 'processing' })
    expect(usedOn(w.s, dayOf(NOW))).toBe(1)
    // the page as the browser gets it never carries the ids of the video service
    expect(JSON.stringify(started)).not.toMatch(/video-1|asset-1|voice-test/)
  })

  it('when HeyGen refuses the start, the job fails with what it said and the day gets its place back', async () => {
    const w = world()
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)
    w.h.created = { ok: false, kind: 'error', status: 400, code: 'invalid_parameter', message: 'No face.' }
    expect(await startSampleOp(artist(), w.deps, ANDRU, 'ro')).toEqual({ ok: false, code: 'HEYGEN_ERROR', detail: 'invalid_parameter: No face.' })
    expect(stateOf(w.s, profileOf(w.s, ANDRU)!)).toBe('sample_failed')
    expect(jobOf(w.s, profileOf(w.s, ANDRU)!.sample_id)).toMatchObject({ status: 'failed', video_id: null, failure: { code: 'invalid_parameter', message: 'No face.' } })
    expect(usedOn(w.s, dayOf(NOW))).toBe(0)
  })

  it('with no key the answer is the typed not-connected one, with what is missing, and nothing is called', async () => {
    const w = world({ HEYGEN_API_KEY: '', HEYGEN_VOICE_ID: '' })
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    w.s.mesajArtist.set('profile:andru', { ...profileOf(w.s, ANDRU)!, portrait: { asset_id: 'asset-1', uploaded_at: NOW.toISOString(), by: 'owner' } })
    expect(await startSampleOp(artist(), w.deps, ANDRU, 'ro')).toEqual({ ok: false, code: 'NOT_CONNECTED', detail: 'HEYGEN_API_KEY, HEYGEN_VOICE_ID' })
    expect(w.h.calls.create).toEqual([])
    expect(usedOn(w.s, dayOf(NOW))).toBe(0)
    expect(contextOf(w.s, OWNER, w.deps.env).service).toEqual({ connected: false, missing: ['HEYGEN_API_KEY', 'HEYGEN_VOICE_ID'] })
  })

  it('the cap of the day comes from HEYGEN_DAILY_CAP and the refusal says it', async () => {
    const w = await approved(world({ HEYGEN_API_KEY: 'test-key-not-real', HEYGEN_VOICE_ID: 'voice-test', HEYGEN_DAILY_CAP: '2' }))
    expect(capOf(w.deps.env)).toBe(2)
    const a = buy(w.s)
    expect((await buyerClipOp(client(a.email), w.deps, a.barcode)).ok).toBe(true)
    const b = buy(w.s)
    expect(await buyerClipOp(client(b.email), w.deps, b.barcode)).toEqual({ ok: false, code: 'CAP_REACHED', detail: '2' })
    expect(await prepareOp(organiser, w.deps, ANDRU, 'ro')).toEqual({ ok: false, code: 'CAP_REACHED', detail: '2' })
    expect(w.h.calls.create).toHaveLength(2)
    expect(capOf({})).toBe(30)
  })

  it('the owner\'s switches stop it: model off for everybody, read-only for every role session', async () => {
    const w = await approved()
    const calls = w.h.calls.create.length
    setSwitch(w.s, 'ai_off', true, 'owner', NOW)
    const a = buy(w.s)
    expect(await buyerClipOp(client(a.email), w.deps, a.barcode)).toMatchObject({ ok: false, code: 'AI_OFF' })
    expect(await prepareOp(OWNER, w.deps, ANDRU, 'ro')).toMatchObject({ ok: false, code: 'AI_OFF' })
    expect(await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)).toMatchObject({ ok: false, code: 'AI_OFF' })
    setSwitch(w.s, 'ai_off', false, 'owner', NOW)
    setSwitch(w.s, 'read_only', true, 'owner', NOW)
    expect(await buyerClipOp(client(a.email), w.deps, a.barcode)).toMatchObject({ ok: false, code: 'READ_ONLY' })
    expect(await prepareOp(organiser, w.deps, ANDRU, 'ro')).toMatchObject({ ok: false, code: 'READ_ONLY' })
    expect(w.h.calls.create).toHaveLength(calls)
    expect(w.h.calls.upload).toBe(1)
    // the owner is not held by read-only
    expect((await prepareOp(OWNER, w.deps, ANDRU, 'ro')).ok).toBe(true)
  })

  it('a store that refuses the write (read-only) gives a refusal, not an exception', async () => {
    const w = world()
    const deps: MesajDeps = { ...w.deps, run: async () => Promise.reject(new ReadOnlyError()) }
    expect(await consentOp(artist(), deps, ANDRU, CONSENT)).toEqual({ ok: false, code: 'READ_ONLY', detail: '' })
    expect(await decideOp(organiser, deps, ANDRU, { approve: true })).toEqual({ ok: false, code: 'READ_ONLY', detail: '' })
  })

  it('the clip prepared ahead is the one the demo buyer finds, with no second generation', async () => {
    const w = await approved()
    const prepared = await prepareOp(organiser, w.deps, ANDRU, 'ro')
    expect(prepared).toMatchObject({ ok: true, job: { prepared: true, barcode: null, status: 'processing' } })
    const calls = w.h.calls.create.length
    expect((await prepareOp(organiser, w.deps, ANDRU, 'ro')).ok).toBe(true)
    const { barcode, email } = buy(w.s)
    expect(await buyerClipOp(client(email), w.deps, barcode)).toMatchObject({ ok: true, job: { id: prepared.ok ? prepared.job.id : '', prepared: true, barcode } })
    expect(w.h.calls.create).toHaveLength(calls)
  })
})

describe('the status and the playback address', () => {
  it('a job in work is asked of HeyGen each time and stays in work until HeyGen says otherwise', async () => {
    const w = world()
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)
    const started = await startSampleOp(artist(), w.deps, ANDRU, 'ro')
    const id = started.ok ? started.job.id : ''
    expect(await statusOp(artist(), w.deps, id)).toEqual({ ok: true, clip: { status: 'processing', video_url: null, poster_url: null, unavailable: false, prepared: false, script_by: 'template', failure: null } })
    expect(await statusOp(artist(), w.deps, id)).toMatchObject({ clip: { status: 'processing' } })
    expect(w.h.calls.get).toEqual(['video-1', 'video-1'])
    expect(jobOf(w.s, id)?.status).toBe('processing')
    w.h.remote = failed()
    expect(await statusOp(artist(), w.deps, id)).toMatchObject({ ok: true, clip: { status: 'failed', video_url: null, failure: { code: 'face_not_found', message: 'No face detected.' } } })
    expect(jobOf(w.s, id)).toMatchObject({ status: 'failed', failure: { code: 'face_not_found' } })
    // a failed job is not asked about again
    await statusOp(artist(), w.deps, id)
    expect(w.h.calls.get).toHaveLength(3)
  })

  it('a ready clip gets a fresh address from HeyGen on every ask, and none is ever stored', async () => {
    const w = await approved()
    const { barcode, email } = buy(w.s)
    const mine = await buyerClipOp(client(email), w.deps, barcode)
    const id = mine.ok ? mine.job.id : ''
    w.h.remote = ready()
    const first = await statusOp(client(email), w.deps, id)
    w.h.remote = ready()
    const second = await statusOp(client(email), w.deps, id)
    if (!first.ok || !second.ok) throw new Error('status')
    expect(first.clip).toMatchObject({ status: 'ready', poster_url: 'https://files.heygen.test/t.jpg', unavailable: false })
    expect(first.clip.video_url).toMatch(/^https:\/\/files\.heygen\.test\/v\.mp4\?Expires=\d+$/)
    expect(second.clip.video_url).not.toBe(first.clip.video_url)
    expect(jobOf(w.s, id)).toMatchObject({ status: 'ready', ready_at: NOW.toISOString() })
    expect(JSON.stringify([...w.s.mesajArtist.entries()])).not.toMatch(/https?:|Expires/)
  })

  it('a ready clip HeyGen cannot give an address for right now says so and shows no address', async () => {
    const w = await approved()
    const sampleId = profileOf(w.s, ANDRU)!.sample_id!
    w.h.remote = { ok: false, kind: 'error', status: 502, code: 'http_502', message: 'bad gateway' }
    expect(await statusOp(organiser, w.deps, sampleId)).toMatchObject({ ok: true, clip: { status: 'ready', video_url: null, unavailable: true } })
  })

  it('a clip whose artist withdrew the consent, or whose approval no longer stands, is withheld and HeyGen gives no address for it', async () => {
    const w = await approved()
    const { barcode, email } = buy(w.s)
    const mine = await buyerClipOp(client(email), w.deps, barcode)
    const id = mine.ok ? mine.job.id : ''
    w.h.remote = ready()
    expect(await statusOp(client(email), w.deps, id)).toMatchObject({ clip: { status: 'ready' } })
    await decideOp(organiser, w.deps, ANDRU, { approve: false, reason: 'Oprit.' })
    const asked = w.h.calls.get.length
    expect(await statusOp(client(email), w.deps, id)).toMatchObject({ ok: true, clip: { status: 'withheld', video_url: null, poster_url: null } })
    expect(w.h.calls.get).toHaveLength(asked) // nothing is asked of HeyGen for a clip nobody may see
    await decideOp(organiser, w.deps, ANDRU, { approve: true })
    expect(await statusOp(client(email), w.deps, id)).toMatchObject({ clip: { status: 'ready' } })
    await withdrawOp(artist(), w.deps, ANDRU)
    expect(await statusOp(organiser, w.deps, id)).toMatchObject({ ok: true, clip: { status: 'withheld', video_url: null } })
  })

  it("a buyer is told that the clip failed, not the video service's words", async () => {
    const w = await approved()
    const { barcode, email } = buy(w.s)
    const mine = await buyerClipOp(client(email), w.deps, barcode)
    const id = mine.ok ? mine.job.id : ''
    w.h.remote = failed()
    expect(await statusOp(client(email), w.deps, id)).toMatchObject({ clip: { status: 'failed', failure: { code: 'face_not_found', message: '' } } })
    expect(await statusOp(organiser, w.deps, id)).toMatchObject({ clip: { status: 'failed', failure: { message: 'No face detected.' } } })
  })

  it('a queued job whose start was lost fails after two minutes when somebody asks', async () => {
    const w = world()
    await consentOp(artist(), w.deps, ANDRU, CONSENT)
    await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)
    // the store job that records the answer of HeyGen never ran (the server stopped): the job stays queued
    const broken: MesajDeps = { ...w.deps, heygen: { ...w.h, createVideo: () => Promise.reject(new Error('server stopped')) } }
    await expect(startSampleOp(artist(), broken, ANDRU, 'ro')).rejects.toThrow()
    const id = profileOf(w.s, ANDRU)!.sample_id!
    expect(await statusOp(artist(), w.deps, id)).toMatchObject({ clip: { status: 'queued' } })
    w.deps.at = later(2 * 60_000)
    expect(await statusOp(artist(), w.deps, id)).toMatchObject({ clip: { status: 'failed', failure: { code: 'START_LOST' } } })
    expect(w.h.calls.get).toEqual([])
  })
})

describe('the two routes', () => {
  const ENV = { NODE_ENV: 'test' } // no password: the gate is off, the caller is the owner
  const LOCKED = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: 'un-secret-de-proba-lung' }

  it('with no session both answer 401 and touch nothing', async () => {
    const w = world()
    const status = await handleStatus(new Request('http://scena.test/api/mesaj-artist/status?clip=00000000-0000-4000-8000-000000000000'), w.deps, LOCKED)
    expect(status.status).toBe(401)
    const up = await handlePortrait(new Request('http://scena.test/api/mesaj-artist/portret?act=andru', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: JPEG as BodyInit }), w.deps, LOCKED)
    expect(up.status).toBe(401)
    expect(w.h.calls).toEqual({ upload: 0, create: [], get: [] })
  })

  it('the status route answers the real status, is never cached, and refuses an id that is not one', async () => {
    const w = await withSample()
    const id = profileOf(w.s, ANDRU)!.sample_id!
    const res = await handleStatus(new Request(`http://scena.test/api/mesaj-artist/status?clip=${id}`), w.deps, ENV)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toMatchObject({ ok: true, clip: { status: 'ready' } })
    expect((await handleStatus(new Request('http://scena.test/api/mesaj-artist/status?clip=../../etc'), w.deps, ENV)).status).toBe(403)
    expect((await handleStatus(new Request('http://scena.test/api/mesaj-artist/status'), w.deps, ENV)).status).toBe(403)
  })

  it('the portrait route takes only a JPEG of a sane size and says not-connected with 503 when there is no key', async () => {
    const w = world()
    await consentOp(OWNER, w.deps, ANDRU, CONSENT)
    const post = (headers: Record<string, string>, body: Uint8Array) => handlePortrait(new Request('http://scena.test/api/mesaj-artist/portret?act=andru', { method: 'POST', headers, body: body as BodyInit }), w.deps, ENV)
    expect((await post({ 'Content-Type': 'image/png' }, JPEG)).status).toBe(415)
    expect((await post({ 'Content-Type': 'image/jpeg', 'Content-Length': '99999999' }, JPEG)).status).toBe(413)
    expect((await post({ 'Content-Type': 'image/jpeg' }, new Uint8Array([1, 2, 3, 4]))).status).toBe(415)
    const ok = await post({ 'Content-Type': 'image/jpeg' }, JPEG)
    expect([ok.status, await ok.json()]).toEqual([200, { ok: true }])
    w.h.uploaded = { ok: false, kind: 'not_connected', missing: ['HEYGEN_API_KEY'] }
    const off = await post({ 'Content-Type': 'image/jpeg' }, JPEG)
    expect([off.status, await off.json()]).toEqual([503, { ok: false, code: 'NOT_CONNECTED', detail: 'HEYGEN_API_KEY' }])
  })
})
