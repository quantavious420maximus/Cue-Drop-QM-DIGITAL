import type { GateEnv } from '../../../../../lib/gate'
import { handleDownload } from '../../../../../lib/fanstudio-http'
import { processBlobStore, type BlobEnv } from '../../../../../lib/studio-blob'
import { readStore, storeErrorResponse } from '../../../../../twin/request'

/** A short-lived address of one studio clip: the team always, its fan once approved. */
export async function GET(request: Request, ctx: RouteContext<'/api/studio/download/[id]'>): Promise<Response> {
  const { id } = await ctx.params
  try {
    return await handleDownload(request, id, readStore, processBlobStore(process.env as BlobEnv).store, process.env as GateEnv, new Date())
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}
