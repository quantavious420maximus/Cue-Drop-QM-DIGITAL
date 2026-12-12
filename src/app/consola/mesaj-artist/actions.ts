'use server'

import { revalidatePath } from 'next/cache'
import { getLang } from '../../../lib/i18n/server'
import { mesajDeps } from '../../../lib/mesaj-artist-runtime'
import { decideOp, destinationsOp, prepareOp, scriptSourceOp, type Done } from '../../../lib/mesaj-artist-server'
import { currentAccess } from '../../../lib/session'

const refresh = (slug: string): void => ['/consola/mesaj-artist', `/artist/${slug}`].forEach((p) => revalidatePath(p))

/** „Aprobă”: the organiser (or the owner) approves the text and the sample as they are. `decideOp` refuses every other role. */
export async function mesajApproveAction(slug: string): Promise<Done> {
  const r = await decideOp(await currentAccess(), mesajDeps(), slug, { approve: true })
  if (r.ok) refresh(slug)
  return r
}

/** „Respinge”, with its reason. The organiser (or the owner) only. */
export async function mesajRejectAction(slug: string, reason: string): Promise<Done> {
  const r = await decideOp(await currentAccess(), mesajDeps(), slug, { approve: false, reason })
  if (r.ok) refresh(slug)
  return r
}

/** „Pregătește mesajul pentru clientul demo”: the clip of the next demo buyer, made ahead in the language of the page. The organiser (or the owner) only. */
export async function mesajPrepareAction(slug: string): Promise<Done> {
  const r = await prepareOp(await currentAccess(), mesajDeps(), slug, await getLang())
  refresh(slug)
  return r.ok ? { ok: true } : r
}

/**
 * „Cine scrie textul”: the approved text, or the assistant in the owner's work session (the session bridge). The organiser (or the owner) only:
 * `scriptSourceOp` refuses every other role, and anything that is not one of the two choices.
 */
export async function mesajScriptSourceAction(value: string): Promise<Done> {
  const r = await scriptSourceOp(await currentAccess(), mesajDeps(), value)
  if (r.ok) revalidatePath('/consola/mesaj-artist')
  return r
}

/** „Unde merge proba aprobată”: the list of places the organiser ticked (any of the three). The organiser (or the owner) only; nothing is published anywhere by it. */
export async function mesajDestinationsAction(slug: string, list: string[]): Promise<Done> {
  const r = await destinationsOp(await currentAccess(), mesajDeps(), slug, list)
  if (r.ok) refresh(slug)
  return r.ok ? { ok: true } : r
}
