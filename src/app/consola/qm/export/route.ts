import { NextResponse } from 'next/server'
import { canView } from '../../../../domain/acces/access'
import { logCsv, readLog } from '../../../../domain/qm/log'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'

/** The QM log as a CSV. The same rule as the page: the organiser or the owner, nobody else. */
export async function GET(): Promise<NextResponse> {
  const store = await readStore()
  if (!canView(store, await currentAccess(), { page: 'harta' }, new Date())) return new NextResponse('Neautorizat.', { status: 403 })
  return new NextResponse(logCsv(readLog(store).entries), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="scena-qm-jurnal.csv"', 'cache-control': 'no-store' },
  })
}
