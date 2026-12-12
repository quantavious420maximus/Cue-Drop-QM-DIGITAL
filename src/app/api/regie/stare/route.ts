import { accessFromHeaders } from '../../../../lib/access'
import { briefLevel } from '../../../../lib/ops-status'
import { loadStatus } from '../../../../twin/status'
import { storeErrorResponse } from '../../../../twin/request'

const HEADERS = { 'Cache-Control': 'no-store' }

/**
 * `GET /api/regie/stare`: the status of the stage, for the owner only (the password session). With `?nivel=1` only the colour of the indicator and what is behind it,
 * from what this instance already knows. No key, no payload and no person is in it. Any role gets 403, nobody 401.
 */
export async function GET(request: Request): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), process.env, new Date())
  if (!access) return Response.json({ error: 'Neautorizat.' }, { status: 401, headers: HEADERS })
  if (access.kind !== 'owner') return Response.json({ error: 'Doar proprietarul poate vedea starea.' }, { status: 403, headers: HEADERS })
  if (new URL(request.url).searchParams.get('nivel') === '1') return Response.json(briefLevel(), { headers: HEADERS })
  try {
    return Response.json(await loadStatus(), { headers: HEADERS })
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
}
