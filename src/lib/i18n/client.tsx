'use client'

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { translator, type TFn } from './index'
import { DEFAULT_LANG, formatNumber, type Lang } from './lang'

const LangContext = createContext<Lang>(DEFAULT_LANG)

/** The server's language, handed to every client component below it. */
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  // the document language follows the cookie (the text itself is already in it from the server)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>
}

export const useLang = (): Lang => useContext(LangContext)

export function useT(): { lang: Lang; t: TFn; num: (n: number) => string } {
  const lang = useLang()
  return useMemo(() => ({ lang, t: translator(lang), num: (n: number) => formatNumber(lang, n) }), [lang])
}
