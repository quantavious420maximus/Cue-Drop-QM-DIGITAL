import { mesajDeps } from '../../../../../lib/mesaj-artist-runtime'
import type { BridgeEnv } from '../../../../../lib/punte'
import { handleBridgeSubmit } from '../../../../../lib/punte-http'

export const maxDuration = 30

/** The session bridge of „Mesajul artistului”: the session's words for one waiting clip. Guarded by the bridge key alone (see `handleBridgeSubmit`). */
export async function POST(request: Request, ctx: RouteContext<'/api/punte/mesaj/[id]'>): Promise<Response> {
  const { id } = await ctx.params
  return handleBridgeSubmit(request, mesajDeps(), process.env as BridgeEnv, id)
}
