'use server'

import { revalidatePath } from 'next/cache'
import { getLang } from '../../../lib/i18n/server'
import { mesajDeps } from '../../../lib/mesaj-artist-runtime'
import { consentOp, saveTextsOp, startSampleOp, withdrawOp, type Done } from '../../../lib/mesaj-artist-server'
import { currentAccess } from '../../../lib/session'

const PAGES = (act: string): string[] => [`/artist/${act}`, '/consola/mesaj-artist']
const refresh = (act: string): void => PAGES(act).forEach((p) => revalidatePath(p))

/** The artist ticks the consent: the version of the text on the screen and the language it was read in. Only the artist of this page (or the owner). */
export async function mesajConsentAction(act: string, version: string): Promise<Done> {
  const r = await consentOp(await currentAccess(), mesajDeps(), act, { version, lang: await getLang() })
  if (r.ok) refresh(act)
  return r
}

/** The artist takes the consent back. Only the artist of this page (or the owner). */
export async function mesajWithdrawAction(act: string): Promise<Done> {
  const r = await withdrawOp(await currentAccess(), mesajDeps(), act)
  if (r.ok) refresh(act)
  return r
}

/** The artist saves the text in both languages. Only the artist of this page (or the owner). */
export async function mesajTextsAction(act: string, ro: string, en: string): Promise<Done> {
  const r = await saveTextsOp(await currentAccess(), mesajDeps(), act, { ro, en })
  if (r.ok) refresh(act)
  return r
}

/** The artist starts the real generation of the sample, spoken in the language of the page. Only the artist of this page (or the owner). */
export async function mesajSampleAction(act: string): Promise<Done> {
  const r = await startSampleOp(await currentAccess(), mesajDeps(), act, await getLang())
  refresh(act)
  return r.ok ? { ok: true } : r
}
