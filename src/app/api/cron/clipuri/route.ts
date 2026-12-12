import { syncLiveCampaigns } from '../../../../domain/clipuri/cron'
import { expiredKeys, markRemoved } from '../../../../domain/fanstudio/submissions'
import { removeKeys } from '../../../../lib/fanstudio-cleanup'
import { processBlobStore, type BlobEnv } from '../../../../lib/studio-blob'
import { pickProviders } from '../../../../domain/clipuri/providers'
import { bearerToken, secretsMatch } from '../../../../lib/secrets'
import { storeErrorResponse, withStore } from '../../../../twin/request'

/**
 * Reads every live campaign once. The app never calls this itself; a scheduler does, with `Authorization: Bearer <CRON_SECRET>`.
 * It fails closed: with no CRON_SECRET configured the route answers 503 and does nothing. It answers with counts only.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = (process.env.CRON_SECRET ?? '').trim()
  if (secret === '') return Response.json({ error: 'Citirea programată nu este configurată.' }, { status: 503 })
  const token = bearerToken(request.headers.get('authorization'))
  if (token === null || !secretsMatch(token, secret)) return Response.json({ error: 'Neautorizat.' }, { status: 401 })

  let results
  let removed = 0
  try {
    results = await withStore((store) => syncLiveCampaigns(store, pickProviders(), new Date()))
    // the studio's files of campaigns that ended more than 30 days ago: listed in one short job, deleted outside it, noted in another
    const keys = await withStore((store) => expiredKeys(store, new Date()))
    const blobs = processBlobStore(process.env as BlobEnv).store
    const gone = await removeKeys(blobs, keys)
    if (gone.length > 0) await withStore((store) => markRemoved(store, gone))
    removed = gone.length
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
  return Response.json({
    campaigns: results.length,
    failed: results.filter((r) => !r.ok).length,
    clips: results.reduce((n, r) => n + r.clips, 0),
    snapshots: results.reduce((n, r) => n + r.snapshots, 0),
    flagged: results.reduce((n, r) => n + r.flagged, 0),
    studioFilesRemoved: removed,
  })
}
