'use server'

import { revalidatePath } from 'next/cache'
import { rotateQr } from '../../domain/acces/qr'
import { issueLink, revokeLink, shiftEnd } from '../../domain/teren/links'
import { refuseUnless } from '../../lib/session'
import { withStore } from '../../twin/request'

/** „Coduri noi”: only the organiser (or the owner). */
export async function rotateQrAction(): Promise<void> {
  if (await refuseUnless('organizator')) return
  await withStore((store) => {
    rotateQr(store, 'organizator:demo', new Date())
    revalidatePath('/qr')
  })
}

/** A link of the phone page for one post, with an expiry (the end of the shift by default): the organiser or the owner. */
export async function issueLinkAction(formData: FormData): Promise<void> {
  if (await refuseUnless('organizator')) return
  const post = String(formData.get('post') ?? '')
  const choice = String(formData.get('expira') ?? 'tura')
  const hours = Number(choice)
  await withStore((store) => {
    const now = new Date()
    const end = Number.isFinite(hours) && hours > 0 && hours <= 48 ? new Date(now.getTime() + hours * 3_600_000) : shiftEnd(store, post, now)
    issueLink(store, post, 'organizator:demo', end, now)
    revalidatePath('/qr')
  })
}

/** Stops a link: every request of a session that came through it is refused from then on. */
export async function revokeLinkAction(formData: FormData): Promise<void> {
  if (await refuseUnless('organizator')) return
  const id = String(formData.get('id') ?? '')
  await withStore((store) => {
    revokeLink(store, id, 'organizator:demo', new Date())
    revalidatePath('/qr')
  })
}
