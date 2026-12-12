import type { Access } from '../../src/domain/acces/access'
import { OWNER } from '../../src/domain/acces/access'
import { clientSub } from '../../src/domain/acces/token'
import type { GenContext } from '../../src/domain/mesaj-artist/types'
import type { Store } from '../../src/domain/store'
import type { Heygen, HeygenResult, RemoteVideo } from '../../src/lib/heygen'
import type { MesajDeps } from '../../src/lib/mesaj-artist-server'

export const NOW = new Date('2026-12-03T10:00:00Z')
export const later = (ms: number): Date => new Date(NOW.getTime() + ms)

export const ANDRU = 'andru'
export const artist = (act = ANDRU): Access => ({ kind: 'role', claim: { role: 'artist', sub: act } })
export const organiser: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
export const team: Access = { kind: 'role', claim: { role: 'echipa', sub: '-' } }
export const client = (email?: string): Access => ({ kind: 'role', claim: { role: 'client', sub: email ? clientSub(email) : '-' } })
export { OWNER }

/** A moment at which everything is in place: the service connected, a cap of 30, no switch on. */
export const CTX: GenContext = { service: { connected: true, voice_id: 'voice-test' }, cap: 30, ai_off: false, read_only: false, bridge: false }

/** A JPEG as far as its first bytes go. */
export const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])

export interface FakeHeygen extends Heygen {
  calls: { upload: number; create: { asset_id: string; script: string; idempotencyKey: string }[]; get: string[] }
  /** What `getVideo` answers for every video until changed. */
  remote: HeygenResult<RemoteVideo>
  /** What `createVideo` answers; a function gets the number of the call (from 1). */
  created: HeygenResult<{ video_id: string }> | null
  uploaded: HeygenResult<{ asset_id: string }>
}

export const processing = (): HeygenResult<RemoteVideo> => ({ ok: true, value: { raw_status: 'processing', status: 'processing', video_url: null, thumbnail_url: null, duration: null, failure: null } })
/** A finished video with an address that is different every time it is asked for, as presigned addresses are. */
let signed = 0
export const ready = (): HeygenResult<RemoteVideo> => ({ ok: true, value: { raw_status: 'completed', status: 'ready', video_url: `https://files.heygen.test/v.mp4?Expires=${++signed}`, thumbnail_url: 'https://files.heygen.test/t.jpg', duration: 8, failure: null } })
export const failed = (): HeygenResult<RemoteVideo> => ({ ok: true, value: { raw_status: 'failed', status: 'failed', video_url: null, thumbnail_url: null, duration: null, failure: { code: 'face_not_found', message: 'No face detected.' } } })

/** A stand-in for HeyGen that counts what it is asked. Nothing leaves the machine. */
export function fakeHeygen(): FakeHeygen {
  const fake: FakeHeygen = {
    calls: { upload: 0, create: [], get: [] },
    remote: processing(),
    created: null,
    uploaded: { ok: true, value: { asset_id: 'asset-1' } },
    async uploadPortrait() {
      fake.calls.upload++
      return fake.uploaded
    },
    async createVideo(input) {
      fake.calls.create.push({ asset_id: input.asset_id, script: input.script, idempotencyKey: input.idempotencyKey })
      return fake.created ?? { ok: true, value: { video_id: `video-${fake.calls.create.length}` } }
    },
    async getVideo(id) {
      fake.calls.get.push(id)
      return fake.remote
    },
  }
  return fake
}

export function depsFor(store: Store, heygen: Heygen, env: MesajDeps['env'] = { HEYGEN_API_KEY: 'test-key-not-real', HEYGEN_VOICE_ID: 'voice-test' }): MesajDeps & { at: Date } {
  const deps = { env, at: NOW, now: () => deps.at, run: async <T>(job: (s: Store) => T) => job(store), heygen }
  return deps
}
