import { qmDeps } from '../../../lib/qm-runtime'
import { handleReport } from '../../../lib/report-server'
import { getEventSink } from '../../../twin/ingest-context'

export const maxDuration = 30

export function POST(request: Request): Promise<Response> {
  return handleReport(request, qmDeps(), getEventSink())
}
