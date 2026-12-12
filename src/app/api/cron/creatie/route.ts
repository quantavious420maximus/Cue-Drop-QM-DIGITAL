import { sweep } from '../../../../lib/creatie-galerie'
import type { PodEnv } from '../../../../lib/creatie-pod'
import { bearerToken, secretsMatch } from '../../../../lib/secrets'
import { creatieBlobStore, type BlobEnv } from '../../../../lib/studio-blob'
import { storeErrorResponse, withStore } from '../../../../twin/request'

/**
 * Creație's GPU, every minute (vercel.json): reads the runs still going, copies finished ones into the gallery, and stops the pod once
 * nothing runs, everything is saved and it was idle 10 minutes. Called by Vercel Cron with `Authorization: Bearer <CRON_SECRET>`; it fails
 * closed without the secret. Answers with counts only.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = (process.env.CRON_SECRET ?? '').trim()
  if (secret === '') return Response.json({ error: 'Verificarea programată nu este configurată.' }, { status: 503 })
  const token = bearerToken(request.headers.get('authorization'))
  if (token === null || !secretsMatch(token, secret)) return Response.json({ error: 'Neautorizat.' }, { status: 401 })
  const env = process.env as PodEnv
  if (!env.RUNPOD_API_KEY) return Response.json({ pod: null, skipped: 'fără cheie RunPod' })
  try {
    const r = await sweep({ env, fetcher: fetch, run: withStore, blobs: creatieBlobStore(process.env as BlobEnv), now: () => new Date() })
    return Response.json({ pod: r.pod?.status ?? null, stopsAt: r.decision?.stopsAt ?? null, holds: r.decision?.reason ?? null, saved: r.saved, failed: r.failed, stopped: r.stopped })
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    return Response.json({ error: error instanceof Error ? error.message.slice(0, 200) : 'eroare' }, { status: 502 })
  }
}

export const maxDuration = 300
