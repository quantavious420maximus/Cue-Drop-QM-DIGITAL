'use server'

import { cookies } from 'next/headers'
import { LANG_COOKIE, isLang } from '../lib/i18n/lang'

/** The language switch: a cookie of the visitor's own, one year, nothing in the store. */
export async function setLanguage(lang: string): Promise<void> {
  if (!isLang(lang)) return
  ;(await cookies()).set(LANG_COOKIE, lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', httpOnly: false })
}
