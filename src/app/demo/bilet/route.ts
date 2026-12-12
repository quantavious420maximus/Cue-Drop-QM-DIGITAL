import { NextResponse } from 'next/server'
import { demoTicketPath } from '../../../domain/start'
import { currentAccess } from '../../../lib/session'
import { readStore } from '../../../twin/request'

/**
 * A stable address for „a ticket” of the demo, for the guided tour and the start page: it sends the visitor to the ticket page of the first demo buyer
 * (or to the list of test tickets when there is none). It only reads.
 */
export async function GET(request: Request): Promise<Response> {
  if ((await currentAccess())?.kind !== 'owner') return new Response('Not found', { status: 404 })
  const store = await readStore()
  return NextResponse.redirect(new URL(demoTicketPath(store), request.url), { status: 303, headers: { 'Cache-Control': 'no-store' } })
}
