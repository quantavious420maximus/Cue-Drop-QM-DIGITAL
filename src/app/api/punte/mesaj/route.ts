import { mesajDeps } from '../../../../lib/mesaj-artist-runtime'
import type { BridgeEnv } from '../../../../lib/punte'
import { handleBridgeQueue } from '../../../../lib/punte-http'

export const maxDuration = 30

/** The session bridge of „Mesajul artistului”: the clips that wait for their words. Guarded by the bridge key alone (see `handleBridgeQueue`). */
export function GET(request: Request): Promise<Response> {
  return handleBridgeQueue(request, mesajDeps(), process.env as BridgeEnv)
}
