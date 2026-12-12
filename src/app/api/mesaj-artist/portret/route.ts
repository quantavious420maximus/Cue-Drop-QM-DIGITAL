import type { GateEnv } from '../../../../lib/gate'
import { handlePortrait } from '../../../../lib/mesaj-artist-http'
import { mesajDeps } from '../../../../lib/mesaj-artist-runtime'

export const maxDuration = 60

export function POST(request: Request): Promise<Response> {
  return handlePortrait(request, mesajDeps(), process.env as GateEnv)
}
