import { accessFromHeaders } from '../../../../lib/access'
import { currentFlags } from '../../../../lib/ops-runtime'
import { readStore, storeErrorResponse } from '../../../../twin/request'

const HEADERS = { 'Cache-Control': 'no-store' }

/** `GET /api/regie/modul`: whether the stage is read-only, for the banner every session sees. Nothing else: the other switches are the owner's business. */
export async function GET(request: Request): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), process.env, new Date())
  if (!access) return Response.json({ error: 'Neautorizat.' }, { status: 401, headers: HEADERS })
  try {
    await readStore() // brings the switches up to date from the store
  } catch (error) {
    const known = storeErrorResponse(error)
    if (known) return known
    throw error
  }
  return Response.json({ read_only: currentFlags().read_only }, { headers: HEADERS })
}
