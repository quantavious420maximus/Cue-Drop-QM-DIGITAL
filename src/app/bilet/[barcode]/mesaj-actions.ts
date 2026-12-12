'use server'

import { revalidatePath } from 'next/cache'
import { mesajDeps } from '../../../lib/mesaj-artist-runtime'
import { buyerClipOp, type Done } from '../../../lib/mesaj-artist-server'
import { currentAccess } from '../../../lib/session'

/**
 * The buyer's page asks for the clip of its ticket once the artist was approved after the purchase. `buyerClipOp` checks that the caller is the
 * buyer of this ticket (or the organiser, or the owner) and never makes a second clip for a ticket.
 */
export async function mesajEnsureAction(barcode: string): Promise<Done> {
  const r = await buyerClipOp(await currentAccess(), mesajDeps(), barcode)
  revalidatePath(`/bilet/${barcode}`)
  revalidatePath('/consola/mesaj-artist')
  return r.ok ? { ok: true } : r
}
