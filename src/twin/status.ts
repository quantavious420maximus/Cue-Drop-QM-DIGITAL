import { recordOk } from '../lib/ops-runtime'
import { buildStatus, type OpsStatus } from '../lib/ops-status'
import { getBackups, getRemoteStore, storeBackend } from './context'
import { readStore } from './request'

/** The status of this server instance: one read of the store, one cheap look at the row, and what the instance has kept about itself. Nothing is written and no model or voice service is called. */
export async function loadStatus(env: Record<string, string | undefined> = process.env, now: Date = new Date()): Promise<OpsStatus> {
  const store = await readStore()
  const remote = getRemoteStore()
  if (!remote) recordOk('store', now)
  const { backend, row } = storeBackend()
  const [health, backups] = await Promise.all([
    remote ? remote.ping() : { ok: true as const, ms: 0, version: null },
    getBackups().list().catch(() => []),
  ])
  return buildStatus({
    store,
    backend,
    row,
    version: remote ? remote.localVersion : null,
    health: { ok: health.ok, ms: health.ms },
    keys: { heygen: !!(env.HEYGEN_API_KEY?.trim() && env.HEYGEN_VOICE_ID?.trim()), runpod: !!(env.RUNPOD_API_KEY?.trim() && env.CREATIE_POD_KEY?.trim()), anthropic: (env.ANTHROPIC_API_KEY ?? '').trim() !== '', elevenlabs: (env.ELEVENLABS_API_KEY ?? '').trim() !== '' },
    backups,
    now,
  })
}

