import type { GateEnv } from '../../../../lib/gate'
import { handleVoiceRead, handleVoiceUpload } from '../../../../lib/mesaj-artist-http'
import { mesajDeps } from '../../../../lib/mesaj-artist-runtime'

/** The artist's voice sample, for who may hear it. */
export function GET(request: Request): Promise<Response> {
  return handleVoiceRead(request, mesajDeps(), process.env as GateEnv)
}

/** The artist's voice sample, as recorded on the page. */
export function POST(request: Request): Promise<Response> {
  return handleVoiceUpload(request, mesajDeps(), process.env as GateEnv)
}
