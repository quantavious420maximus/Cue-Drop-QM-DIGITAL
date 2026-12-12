/** The two languages of the interface. Romanian is the default; English is chosen with the switch in the top bar and kept in a cookie. */
export const LANGS = ['ro', 'en'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'ro'
export const LANG_COOKIE = 'scena_lang'

export const isLang = (v: unknown): v is Lang => v === 'ro' || v === 'en'

/** The language a cookie value names; anything else is the default. */
export const parseLang = (v: string | null | undefined): Lang => (isLang(v) ? v : DEFAULT_LANG)

const LOCALE: Record<Lang, string> = { ro: 'ro-RO', en: 'en-GB' }
export const localeOf = (lang: Lang): string => LOCALE[lang]

/** `1 234` in Romanian, `1,234` in English. */
export const formatNumber = (lang: Lang, n: number, opts?: Intl.NumberFormatOptions): string => new Intl.NumberFormat(localeOf(lang), opts).format(n)

/** Money kept in whole minor units (bani), written with its currency in the language's own way. */
export const formatMoney = (lang: Lang, minor: number, currency = 'RON'): string =>
  new Intl.NumberFormat(localeOf(lang), { style: 'currency', currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100)

/** A calendar day, `8 iulie 2026` or `8 July 2026`, in the festival's own time (Bucharest) unless a zone is given. */
export const formatDate = (lang: Lang, d: Date | string | number, timeZone = 'Europe/Bucharest'): string =>
  new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(new Date(d))

/** `14:05`, 24 hours in both languages. */
export const formatTime = (lang: Lang, d: Date | string | number, timeZone = 'Europe/Bucharest'): string =>
  new Intl.DateTimeFormat(localeOf(lang), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(new Date(d))
