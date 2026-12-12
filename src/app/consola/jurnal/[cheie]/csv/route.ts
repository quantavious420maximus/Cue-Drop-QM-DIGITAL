import { NextResponse } from 'next/server'
import { canView } from '../../../../../domain/acces/access'
import { ALL_SCOPE } from '../../../../../domain/control/scope'
import { incidentCsv, incidentLog } from '../../../../../domain/siguranta/incident-log'
import { currentAccess } from '../../../../../lib/session'
import { readStore } from '../../../../../twin/request'

const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }

/** The incident journal of one incident as a CSV (UTF-8 with a BOM, `;` between fields), for the organiser and the owner only. */
export async function GET(request: Request, { params }: RouteContext<'/consola/jurnal/[cheie]/csv'>): Promise<NextResponse> {
  const { cheie } = await params
  const now = new Date()
  const store = await readStore()
  if (!canView(store, await currentAccess(), { page: 'harta' }, now)) return new NextResponse('Neautorizat.', { status: 403, headers: HEADERS })
  const start = new URL(request.url).searchParams.get('start') ?? undefined
  const r = incidentLog(store, now, ALL_SCOPE, decodeURIComponent(cheie), start)
  if (!r.ok) return new NextResponse('Incidentul nu există.', { status: 404, headers: HEADERS })
  const file = incidentCsv(r.value)
  return new NextResponse(file.body, { headers: { ...HEADERS, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${file.filename}"` } })
}
