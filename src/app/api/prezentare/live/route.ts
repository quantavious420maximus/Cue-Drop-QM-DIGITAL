import { after } from 'next/server'
import { dayOf, setUsed, usedOn } from '../../../../domain/mesaj-artist/state'
import { DEFAULT_DAILY_CAP } from '../../../../domain/mesaj-artist/types'
import { isOn } from '../../../../domain/ops/switches'
import { speech } from '../../../../domain/prezentare/lines'
import { changeScene, newOpening, type Opening, type Playback } from '../../../../domain/prezentare/opening'
import type { Store } from '../../../../domain/store'
import { createHeygen, dailyCap, type HeygenEnv } from '../../../../lib/heygen'
import { engines, localClip } from '../../../../lib/opening-clip'
import { refuseUnlessOwner } from '../../../../lib/session'
import { readStore, withStore } from '../../../../twin/request'

/**
 * The live opening: one presentation per event, kept in the event's store next to the pitch state, so the phone and the screen meet there whichever
 * server answers them. Nobody pairs: both are the owner's browsers, the phone says it is the phone, the screen says it is the screen.
 * A clip the provider hosts (HeyGen) is started here and asked about by the two clients' polls; nothing waits minutes inside a request.
 */
export const maxDuration = 60
const KEY = 'opening'
const LIVE_FOR = 30 * 60 * 1000
const GIVE_UP = 8 * 60 * 1000
type Room = { show: Opening; videoId: string }
type Refused = { error: string; status: number }
const env = process.env as HeygenEnv

// a clip rendered on this computer stays in this process; the one a provider hosts is an address in the store
const shared = globalThis as typeof globalThis & { orbitClips?: Map<string, Buffer> }
const clips = shared.orbitClips ??= new Map<string, Buffer>()

const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const fail = (error: string, status = 400) => json({ error }, status)
const refused = (error: string, status = 400): Refused => ({ error, status })
const shelf = (store: Store) => store.prezentare as unknown as { get(key: string): unknown; set(key: string, value: unknown): void }
function roomOf(store: Store): Room | null {
  const saved = shelf(store).get(KEY) as Room | undefined
  return saved && typeof saved === 'object' && saved.show && typeof saved.show.run === 'string' ? saved : null
}
// always a new object: the store notices a record that was replaced, not one changed in place
const keep = (store: Store, room: Room): Room => {
  shelf(store).set(KEY, room)
  return room
}
const fresh = (store: Store, rev = 0): Room => keep(store, { show: newOpening(engines(), rev), videoId: '' })
const view = (room: Room) => json({ show: room.show, now: Date.now(), connected: true })

/** Changes the presentation `run` is, when it is still the one on (a reset must not be overwritten by an answer that arrives late). */
const patch = (run: string, changes: Partial<Opening>, videoId?: string) =>
  withStore(store => {
    const room = roomOf(store)
    if (!room || room.show.run !== run) return null
    return keep(store, { videoId: videoId ?? room.videoId, show: { ...room.show, ...changes } })
  })

/** Asks the provider where the clip is. Writes only when that is news: done, failed, or waited for too long. */
async function ask(room: Room): Promise<Room> {
  const s = room.show
  let news: Partial<Opening> | null = null
  const result = await createHeygen(env).getVideo(room.videoId)
  if (!result.ok) {
    if (result.kind === 'error' && [401, 403, 404].includes(result.status)) news = { phase: 'failed', error: 'Nu pot verifica videoclipul HeyGen.' }
  } else if (result.value.status === 'failed') news = { phase: 'failed', error: 'HeyGen nu a putut anima acest portret.' }
  else if (result.value.video_url) news = { phase: 'ready', ready: Date.now(), videoUrl: result.value.video_url }
  if (!news && Date.now() - s.sent > GIVE_UP) news = { phase: 'failed', error: 'Generarea a depășit timpul de așteptare.' }
  if (!news) return room
  const changes = news
  return (await withStore(store => {
    const now = roomOf(store)
    if (!now || now.show.run !== s.run || now.show.phase !== 'render') return now
    return keep(store, { ...now, show: { ...now.show, ...changes } })
  })) ?? room
}

export async function GET(req: Request) {
  if (await refuseUnlessOwner()) return fail('Autentifică-te ca proprietar.', 403)
  const query = new URL(req.url).searchParams
  let room = roomOf(await readStore())
  // a screen of the owner's that is on another page asks only this: is a presentation on?
  if (query.has('watch')) return json({ live: !!room && room.show.scene !== 'standby' && Date.now() - room.show.at < LIVE_FOR })
  const run = query.get('video')
  if (run !== null) {
    const clip = clips.get(run)
    if (!room || room.show.run !== run || !room.show.ticket || !clip) return fail('Clip indisponibil.', 404)
    return new Response(new Uint8Array(clip), { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'private, no-store' } })
  }
  if (!engines().length) return fail('Configurează HeyGen sau instalează FFmpeg pe calculator.', 503)
  if (!room) room = await withStore(store => roomOf(store) ?? fresh(store))
  if (req.headers.get('x-orbit-check') === '1' && room.videoId && room.show.phase === 'render') room = await ask(room)
  return view(room)
}

export async function POST(req: Request) {
  const now = Date.now()
  const origin = req.headers.get('origin')
  const host = req.headers.get('host') || ''
  if (!origin || new URL(origin).host !== host || await refuseUnlessOwner()) return fail('Acces refuzat.', 403)
  const action = req.headers.get('x-orbit-action') || ''
  const tv = req.headers.get('x-orbit-role') === 'tv'
  const run = req.headers.get('x-orbit-run')
  const revision = req.headers.get('x-orbit-rev')
  const stale = (s: Opening) => s.run !== run || String(s.rev) !== revision

  if (action === 'photo' && !tv) {
    if (req.headers.get('content-type') !== 'image/jpeg' || req.headers.get('x-orbit-consent') !== 'yes') return fail('Verifică fotografia și acordul.')
    if (Number(req.headers.get('content-length')) > 3800000) return fail('Fișier prea mare.', 413)
    const bytes = Buffer.from(await req.arrayBuffer())
    if (bytes.length < 1024 || bytes.length > 3800000 || bytes.toString('hex', 0, 3) !== 'ffd8ff') return fail('Fotografie invalidă.')
    const asked = req.headers.get('x-orbit-engine')
    const taken = await withStore((store): Room | Refused => {
      const room = roomOf(store)
      if (!room) return refused('Pornește prezentarea din telecomandă.', 410)
      const s = { ...room.show }
      if (stale(s)) return refused('Scena s-a schimbat.', 409)
      if (s.scene !== 'photo' || s.sent) return refused('Fotografie deja trimisă.', 409)
      const engine = s.providers.find(e => e === asked)
      if (!engine) return refused('Selectează un mod disponibil.')
      let allowed = engine === 'rehearsal' || !(isOn(store, 'ai_off') || isOn(store, 'voice_off'))
      if (allowed && engine === 'heygen') {
        const day = dayOf(new Date())
        const used = usedOn(store, day)
        if (used >= dailyCap(env, DEFAULT_DAILY_CAP)) allowed = false
        else setUsed(store, day, used + 1)
      }
      Object.assign(s, { engine, sent: now, received: Date.now(), rev: s.rev + 1, at: now, videoUrl: '' })
      if (allowed) s.phase = 'portrait'
      else Object.assign(s, { phase: 'failed', error: 'Serviciul este oprit sau limita zilnică a fost atinsă.' })
      return keep(store, { show: s, videoId: '' })
    })
    if ('error' in taken) return fail(taken.error, taken.status)
    const s = taken.show
    if (s.phase === 'portrait') after(async () => {
      try {
        if (s.engine === 'heygen') {
          const client = createHeygen(env)
          const image = await client.uploadPortrait(bytes, 'image/jpeg')
          if (!image.ok) throw Error('HeyGen a refuzat fotografia.')
          const created = await client.createVideo({ asset_id: image.value.asset_id, script: speech, idempotencyKey: s.run })
          if (!created.ok) throw Error('HeyGen nu a pornit generarea.')
          await patch(s.run, { phase: 'render' }, created.value.video_id)
        } else {
          const video = await localClip(s.engine, bytes, async phase => { await patch(s.run, { phase }) })
          clips.clear()
          clips.set(s.run, video)
          await patch(s.run, { phase: 'ready', ready: Date.now() })
        }
      } catch (e) {
        const error = e instanceof Error && /^(HeyGen|ElevenLabs|Serviciul|Clipul|Fișierul|Generarea|Nu pot)/.test(e.message) ? e.message : 'Generarea nu a reușit. Reia cu o fotografie clară.'
        await patch(s.run, { phase: 'failed', error }).catch(() => null)
      }
    })
    return view(taken)
  }

  const done = await withStore((store): Room | Refused => {
    const room = roomOf(store) ?? fresh(store)
    const s = { ...room.show }
    if (stale(s)) return refused('Scena s-a schimbat.', 409)
    if (tv) {
      const status = req.headers.get('x-orbit-status') as Playback
      if (action !== 'status' || !s.ticket || s.phase !== 'ready' || !['playing', 'muted', 'ended', 'blocked'].includes(status)) return refused('Stare invalidă.')
      if ((status === 'playing' || status === 'muted') && !s.played) s.played = now
      s.playback = status
      return keep(store, { ...room, show: s })
    }
    if (action === 'reset') {
      clips.clear()
      return fresh(store, s.rev + 1)
    }
    // the engines this server has may have changed since the last run (a key added): a presentation that starts sees the ones there are now
    if (s.scene === 'standby' && action === 'next') {
      const now_ = engines()
      if (now_.join() !== s.providers.join()) Object.assign(s, { providers: now_, engine: now_[0] })
    }
    if (!changeScene(s, action, now)) return refused('Pas indisponibil.', 409)
    return keep(store, { ...room, show: s })
  })
  return 'error' in done ? fail(done.error, done.status) : view(done)
}
