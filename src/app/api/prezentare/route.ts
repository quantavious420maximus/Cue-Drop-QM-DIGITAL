import type { GateEnv } from '../../../lib/gate'
import { handlePitchAck, handlePitchGet } from '../../../lib/prezentare-http'
import { readStore, storeErrorResponse, withStore } from '../../../twin/request'

const guarded = async (job: () => Promise<Response>): Promise<Response> => {
  try {
    return await job()
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}

/** Where the pitch is. The owner only (any role gets 403 here and 401 at the gate, nobody 401). Never cached, never writes. */
export function GET(request: Request): Promise<Response> {
  return guarded(() => handlePitchGet(request, readStore, process.env as GateEnv, new Date()))
}

/** The stage screen's acknowledgement. The owner only. */
export function POST(request: Request): Promise<Response> {
  return guarded(() => handlePitchAck(request, withStore, process.env as GateEnv, new Date()))
}
