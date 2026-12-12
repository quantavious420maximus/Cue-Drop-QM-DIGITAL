import type { GateEnv } from '../../../../lib/gate'
import { handleUpload } from '../../../../lib/fanstudio-http'
import { processBlobStore, type BlobEnv } from '../../../../lib/studio-blob'
import { storeErrorResponse, withStore } from '../../../../twin/request'

/** A fan's finished clip: first the signed upload address, then (`?done=1`) the submission waiting for approval. */
export async function POST(request: Request): Promise<Response> {
  try {
    return await handleUpload(request, withStore, processBlobStore(process.env as BlobEnv).store, process.env as GateEnv, new Date())
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}
