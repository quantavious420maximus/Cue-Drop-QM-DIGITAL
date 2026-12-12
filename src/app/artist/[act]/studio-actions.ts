'use server'

import { revalidatePath } from 'next/cache'
import { studioWho } from '../../../domain/studio/roles'
import { giveConsent, submitScan, withdrawConsent } from '../../../domain/studio/scans'
import { translate } from '../../../lib/i18n'
import { getLang } from '../../../lib/i18n/server'
import { currentAccess, refuseUnlessAct } from '../../../lib/session'
import { demoScanFiles } from '../../../lib/studio-demo'
import { withStore } from '../../../twin/request'

export type StudioState = { error: string } | { done: string }

/** Step one: the artist agrees, to the text on the screen (its version). Only the artist of that act (or the owner). */
export async function consentAction(act: string, version: string): Promise<StudioState> {
  const refused = await refuseUnlessAct(act)
  if (refused) return refused
  const access = await currentAccess()
  const lang = await getLang()
  return withStore((store) => {
    const r = giveConsent(store, studioWho(store, access, new Date()), { act, version }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(`/artist/${act}`)
    return { done: translate(lang, 'st.done.consent') }
  })
}

/** Step two with the three test images drawn inside the project. Only their name, size and hash are kept. */
export async function scanDemoAction(act: string): Promise<StudioState> {
  const refused = await refuseUnlessAct(act)
  if (refused) return refused
  const access = await currentAccess()
  const lang = await getLang()
  const files = await demoScanFiles()
  return withStore((store) => {
    const r = submitScan(store, studioWho(store, access, new Date()), { act, files }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(`/artist/${act}`)
    revalidatePath('/consola/studio')
    return { done: translate(lang, 'st.done.scan') }
  })
}

/**
 * Step two from the camera: the browser sends only the name, the size and the hash (SHA-256) of each frame. The frames themselves stay in the
 * browser; nothing in this action can receive them, because the domain reads those three fields and drops everything else.
 */
export async function scanFilesAction(act: string, files: { name: string; size: number; hash: string }[]): Promise<StudioState> {
  const refused = await refuseUnlessAct(act)
  if (refused) return refused
  const access = await currentAccess()
  const lang = await getLang()
  return withStore((store) => {
    const r = submitScan(store, studioWho(store, access, new Date()), { act, files: Array.isArray(files) ? files : [] }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(`/artist/${act}`)
    revalidatePath('/consola/studio')
    return { done: translate(lang, 'st.done.scanFiles') }
  })
}

/** Withdraws the consent, always. */
export async function withdrawAction(act: string): Promise<StudioState> {
  const refused = await refuseUnlessAct(act)
  if (refused) return refused
  const access = await currentAccess()
  const lang = await getLang()
  return withStore((store) => {
    const r = withdrawConsent(store, studioWho(store, access, new Date()), { act }, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath(`/artist/${act}`)
    revalidatePath('/consola/studio')
    return { done: translate(lang, 'st.done.withdrawn') }
  })
}
