import { handleBrief } from '../../../lib/brief-server'
import { qmDeps } from '../../../lib/qm-runtime'

export const maxDuration = 30

export function POST(request: Request): Promise<Response> {
  return handleBrief(request, qmDeps())
}
