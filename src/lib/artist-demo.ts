import { isOn } from '../domain/ops/switches'
import { DEFAULT_DEMO_NAME } from '../domain/prezentare/state'
import { dayOf, setUsed, usedOn } from '../domain/mesaj-artist/state'
import { DEFAULT_DAILY_CAP, type ArtistDemo } from '../domain/mesaj-artist/types'
import type { Store } from '../domain/store'
import { withStore } from '../twin/request'
import { createHeygen, dailyCap, HEYGEN_BASE, type HeygenEnv } from './heygen'
import { processBlobStore, type BlobEnv } from './studio-blob'

import { DEMO_ARTIST_SLUG } from '../domain/mesaj-artist/artists'
import { firstNameOf } from '../domain/mesaj-artist/template'
import { pickOf } from '../domain/mesaj-artist/state'
import { eventOfTicket } from '../domain/mesaj-artist/event'

export const message = `Hei, ${DEFAULT_DEMO_NAME}! Mulțumesc că ți-ai luat bilet! Te aștept pe șapte iulie la Beach, Please! Hai să cântăm împreună!`
export function greeting(name: string, lang: 'ro' | 'en' = 'ro', day: string | null = '2027-07-07') {
  const who = firstNameOf(name)
  if (day !== '2027-07-07') {
    const date = day
      ? new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ro-RO', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
          new Date(day + 'T12:00:00Z'),
        )
      : ''
    return lang === 'en'
      ? `Hey, ${who}! Thank you for getting your ticket! See you ${date ? 'on ' + date : 'at the show'}! Let's sing together!`
      : `Hei, ${who}! Mulțumesc că ți-ai luat bilet! Te aștept ${date ? 'pe ' + date : 'la concert'}! Hai să cântăm împreună!`
  }
  if (lang === 'en') return `Hey, ${who}! Thanks for getting your ticket! See you on July seventh at Beach, Please! Let's sing together!`
  return message.replace(DEFAULT_DEMO_NAME, who)
}
const env = process.env as HeygenEnv & BlobEnv
const files = () => processBlobStore(env).store
const path = (id: string) => `artist-demo/${id}.mp4`
const record = (id: string) => 'artist-demo:' + id
export function history(store: Store) {
  return [...store.mesajArtist.values()].filter((r): r is ArtistDemo => r.kind === 'artist-demo').sort((a, b) => b.created - a.created)
}
export const active = (j: ArtistDemo) => j.phase !== 'ready' && j.phase !== 'failed'
export function reserve(store: Store, id: string, now: number, cap: number) {
  if (isOn(store, 'ai_off')) return false
  const prior = history(store)
  if (prior.some((j) => j.id === id || active(j))) return false
  const day = dayOf(new Date(now))
  const used = usedOn(store, day)
  if (used >= cap) return false
  setUsed(store, day, used + 1)
  store.mesajArtist.set(record(id), { kind: 'artist-demo', id, created: now, phase: 'upload', lease: now + 120000 })
  return true
}

export function selectAvatar(s: Store, id: string | null) {
  const all = history(s)
  if (id !== null && !all.some((j) => j.id === id && j.phase === 'ready' && !j.barcode && j.avatar)) return false
  for (const j of all) if (j.automatic || j.id === id) s.mesajArtist.set(record(j.id), { ...j, automatic: j.id === id })
  return true
}

export function queueThanks(s: Store, barcode: string, now: number, cap = dailyCap(env, DEFAULT_DAILY_CAP)) {
  if (isOn(s, 'ai_off')) return null
  const source = history(s).find((j) => j.automatic && j.phase === 'ready' && !j.barcode)
  const pick = pickOf(s, barcode)
  if (!source?.avatar || pick?.artist !== DEMO_ARTIST_SLUG) return null
  const prior = history(s).find((j) => j.barcode === barcode)
  if (prior) return prior.id
  const day = dayOf(new Date(now)),
    count = usedOn(s, day)
  const firstName = firstNameOf(pick.first_name)
  if (!firstName || count >= cap) return null
  const id = crypto.randomUUID()
  setUsed(s, day, count + 1)
  s.mesajArtist.set(record(id), {
    kind: 'artist-demo',
    id,
    barcode,
    firstName,
    day: eventOfTicket(s, barcode)?.day ?? null,
    lang: pick.lang,
    created: now,
    avatar: source.avatar,
    phase: 'voice',
    lease: 0,
  })
  return id
}

class ProviderError extends Error {}
async function hey(path: string, id?: string, payload?: FormData | object) {
  const form = payload instanceof FormData
  const r = await fetch(HEYGEN_BASE + '/v3/' + path, {
    method: payload ? 'POST' : 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(25000),
    headers: {
      'x-api-key': env.HEYGEN_API_KEY!.trim(),
      ...(id ? { 'Idempotency-Key': id } : {}),
      ...(!form && payload ? { 'Content-Type': 'application/json' } : {}),
    },
    body: form ? payload : JSON.stringify(payload),
  })
  if (!r.ok) throw new ProviderError('HeyGen · HTTP ' + r.status)
  return (await r.json()).data
}
function required(id: unknown): string {
  if (typeof id !== 'string' || !id) throw new ProviderError('HeyGen · ID')
  return id
}

// Mono PCM16 at 24 kHz. Keep natural speed for shorter takes, never cut a word.
export function tenSeconds(pcm: Buffer) {
  const n = pcm.length / 2
  if (!Number.isInteger(n) || n < 24000 || n > 276000) throw new ProviderError('HeyGen · duration')
  const wav = Buffer.alloc(44 + 480000)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(24000, 24)
  wav.writeUInt32LE(48000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(480000, 40)
  if (n <= 240000) pcm.copy(wav, 44)
  else
    for (let i = 0; i < 240000; i++) {
      const f = (i * n) / 240000,
        a = Math.floor(f),
        b = Math.min(a + 1, n - 1)
      wav.writeInt16LE(Math.round(pcm.readInt16LE(2 * a) * (1 - (f - a)) + pcm.readInt16LE(2 * b) * (f - a)), 44 + i * 2)
    }
  return wav
}
async function voice(job: ArtistDemo) {
  const voice_id = env.HEYGEN_VOICE_ID?.trim()
  if (!voice_id) throw new ProviderError('HeyGen · voice')
  const result = await hey('models/audio/tts', job.id + '-tts', {
    voice_id,
    language: job.lang || 'ro',
    text: greeting(job.firstName || DEFAULT_DEMO_NAME, job.lang, job.day),
    output_format: { encoding: 'pcm', sample_rate_hertz: 24000, num_channels: 1 },
  })
  if (!result?.audio_url?.startsWith('https://')) throw new ProviderError('HeyGen · audio')
  const r = await fetch(result.audio_url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new ProviderError('HeyGen · audio')
  let pcm = Buffer.from(await r.arrayBuffer())
  if (pcm.toString('ascii', 0, 4) === 'RIFF') {
    const start = pcm.indexOf('data', 12)
    if (start < 0 || pcm.readUInt32LE(24) !== 24000 || pcm.readUInt16LE(34) !== 16 || pcm.readUInt16LE(22) !== 1)
      throw new ProviderError('HeyGen · WAV')
    pcm = pcm.subarray(start + 8, start + 8 + pcm.readUInt32LE(start + 4))
  }
  const form = new FormData()
  form.set('file', new Blob([new Uint8Array(tenSeconds(pcm))], { type: 'audio/wav' }), 'andru.wav')
  return required((await hey('assets', job.id + '-wav', form))?.asset_id)
}

export async function begin(id: string, photo: File) {
  if (![env.HEYGEN_API_KEY, env.HEYGEN_VOICE_ID].every((k) => k?.trim())) return 503
  if (!(await withStore((s) => reserve(s, id, Date.now(), dailyCap(env, DEFAULT_DAILY_CAP))))) return 409
  try {
    const form = new FormData()
    form.set('file', photo, 'artist.jpg')
    const asset_id = required((await hey('assets', id + '-jpg', form))?.asset_id)
    const result = await hey('avatars', id, { type: 'photo', name: 'Andru · Orbit ' + id.slice(0, 8), file: { type: 'asset_id', asset_id } })
    const avatar = required(result?.avatar_item?.id)
    await update(id, { avatar, phase: 'avatar', lease: 0 })
  } catch (e) {
    await update(id, { phase: 'failed', error: e instanceof ProviderError ? e.message : 'HeyGen · upload' })
  }
  return 202
}
async function update(id: string, data: Partial<ArtistDemo>) {
  await withStore((s) => {
    const j = s.mesajArtist.get(record(id))
    if (j?.kind === 'artist-demo' && active(j)) s.mesajArtist.set(record(id), { ...j, ...data })
  })
}

// The browser and the scheduled worker may wake together. Claim in a short store transaction.
export async function advance(target?: string) {
  const j = await withStore((s) => {
    const now = Date.now()
    const job = history(s)
      .reverse()
      .find((x) => (!target || x.id === target) && active(x) && x.lease <= now)
    if (!job || (!job.video && isOn(s, 'ai_off'))) return
    s.mesajArtist.set(record(job.id), { ...job, lease: now + 150000 })
    return job
  })
  if (!j) return
  const { id } = j
  const finish = (data: Partial<ArtistDemo>) => update(id, { lease: Date.now() + 4000, retries: 0, ...data })
  try {
    if (!j.avatar) return await finish({ phase: 'failed', error: 'HeyGen · upload' })
    if (!j.video && Date.now() - j.created > 3600000) return await finish({ phase: 'failed', error: 'HeyGen · timeout' })
    if (j.phase === 'avatar' || j.phase === 'consent') {
      const look = await hey('avatars/looks/' + encodeURIComponent(j.avatar))
      if (look.status === 'failed') return await finish({ phase: 'failed', error: 'HeyGen · avatar' })
      if (look.status !== 'completed') return await finish({ phase: look.status === 'pending_consent' ? 'consent' : 'avatar' })
      await update(id, { phase: 'voice' })
    }
    if (!j.video) {
      const audio = j.audio || (await voice(j))
      if (!j.audio) await update(id, { audio })
      const v = await hey('videos', id + '-video', {
        type: 'avatar',
        engine: { type: 'avatar_iv' },
        avatar_id: j.avatar,
        audio_asset_id: audio,
        resolution: '720p',
        aspect_ratio: '9:16',
        title: 'Orbit · Andru · ' + id.slice(0, 8),
      })
      return await finish({ phase: 'video', video: required(v?.video_id) })
    }
    const result = await createHeygen(env).getVideo(j.video)
    if (!result.ok) throw new ProviderError('HeyGen · status')
    const v = result.value
    if (v.status === 'failed') return await finish({ phase: 'failed', error: 'HeyGen · video' })
    if (!v.video_url) return await finish({ phase: 'video' })
    await update(id, { phase: 'save' })
    const mp4 = await fetch(v.video_url, { signal: AbortSignal.timeout(35000), cache: 'no-store' })
    if (!mp4.ok || Number(mp4.headers.get('content-length')) > 40 * 1024 * 1024) throw new Error()
    const bytes = Buffer.from(await mp4.arrayBuffer())
    if (bytes.toString('ascii', 4, 8) !== 'ftyp' || bytes.length > 40 * 1024 * 1024) throw new Error()
    await files().upload(path(id), new Uint8Array(bytes), 'video/mp4')
    await finish({ phase: 'ready', duration: v.duration ?? undefined })
  } catch (e) {
    const retries = (j.retries || 0) + 1
    const retry = !!j.video || (j.phase !== 'voice' && !(e instanceof ProviderError))
    await update(id, {
      lease: Date.now() + 30000,
      retries,
      ...(!retry || retries >= 6 ? { phase: 'failed', error: e instanceof ProviderError ? e.message : 'Orbit · ' + j.phase } : {}),
    })
  }
}
export async function playback(store: Store, id: string) {
  const job = store.mesajArtist.get(record(id))
  if (job?.kind !== 'artist-demo') return
  if (job.phase === 'ready') return files().signRead(path(id), 3600)
  if (job.phase === 'failed' && job.video) {
    const r = await createHeygen(env).getVideo(job.video)
    if (r.ok) return r.value.video_url
  }
}
