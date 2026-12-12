import { NextResponse } from 'next/server'
import { canView } from '../../../../domain/acces/access'
import { brainOf, vaultFiles, zipOf } from '../../../../domain/brain'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'

/** The brain as an Obsidian vault (a zip of Markdown notes with wikilinks). The organiser and the owner; pay and the personal data of people only in the owner's. */
export async function GET(): Promise<NextResponse> {
  const store = await readStore()
  const access = await currentAccess()
  if (!canView(store, access, { page: 'harta' }, new Date())) return new NextResponse('Neautorizat.', { status: 403 })
  const zip = zipOf(vaultFiles(brainOf(store), { includePay: access?.kind === 'owner' }))
  return new NextResponse(zip as unknown as BodyInit, {
    headers: { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="scena-creierul-demo.zip"', 'cache-control': 'no-store' },
  })
}
