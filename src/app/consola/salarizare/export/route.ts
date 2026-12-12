import { NextResponse } from 'next/server'
import { canView } from '../../../../domain/acces/access'
import { payrollCsv, payrollDraft } from '../../../../domain/financiar/payroll'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'

/** The payroll draft as a CSV file. The same rule as the page: the organiser or the owner, nobody else. */
export async function GET(): Promise<NextResponse> {
  const store = await readStore()
  if (!canView(store, await currentAccess(), { page: 'harta' }, new Date())) return new NextResponse('Neautorizat.', { status: 403 })
  return new NextResponse(`\uFEFF${payrollCsv(payrollDraft(store))}`, {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="salarizare-ciorna-demo.csv"', 'cache-control': 'no-store' },
  })
}
