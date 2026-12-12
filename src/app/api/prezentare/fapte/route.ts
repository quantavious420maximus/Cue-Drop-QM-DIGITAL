import type { GateEnv } from '../../../../lib/gate'
import { handlePitchFacts } from '../../../../lib/prezentare-http'
import { readStore, storeErrorResponse } from '../../../../twin/request'

/** What the remote shows at the steps of the artist's message. The owner only. Never cached, never writes. */
export async function GET(request: Request): Promise<Response> {
  try {
    return await handlePitchFacts(request, readStore, process.env as GateEnv, new Date())
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}
