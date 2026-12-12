import { cookies } from 'next/headers'
import { translator, type TFn } from './index'
import { LANG_COOKIE, parseLang, type Lang } from './lang'

/** The language this request was made in: the cookie, rendered on the server so nothing flashes. */
export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value)
}

export async function getT(): Promise<{ lang: Lang; t: TFn }> {
  const lang = await getLang()
  return { lang, t: translator(lang) }
}
