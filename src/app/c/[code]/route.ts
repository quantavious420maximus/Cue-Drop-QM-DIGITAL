import { roleSecret } from '../../../lib/gate'
import { handleTrackedOpen } from '../../../lib/bucla-route'
import { getLang } from '../../../lib/i18n/server'
import { withStore } from '../../../twin/request'

/** The tracked link of an approved clip: counts the visit by the rule of `domain/bucla/track.ts` and sends the visitor to the demo shop. */
export async function GET(request: Request, { params }: RouteContext<'/c/[code]'>): Promise<Response> {
  const { code } = await params
  return handleTrackedOpen(request, code, { now: () => new Date(), withStore, lang: getLang, secure: process.env.NODE_ENV === 'production', secret: roleSecret(process.env) })
}
