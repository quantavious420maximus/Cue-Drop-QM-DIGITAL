import type { GateEnv } from '../../../../lib/gate'
import { handleStatus } from '../../../../lib/mesaj-artist-http'
import { mesajDeps } from '../../../../lib/mesaj-artist-runtime'

export const maxDuration = 30

export function GET(request: Request): Promise<Response> {
  return handleStatus(request, mesajDeps(), process.env as GateEnv)
}
