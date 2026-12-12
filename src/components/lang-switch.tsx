'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { setLanguage } from '../app/lang-action'
import { useT } from '../lib/i18n/client'
import { LANG_COOKIE, type Lang } from '../lib/i18n/lang'
import { Segmented } from './ds/segmented'

/** The language switch of the top bar: Romanian (default) or English, kept in a cookie and read by the server, so the next page arrives in it. */
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, t } = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Segmented<Lang>
      label={t('lang.label')}
      className={`shrink-0 ${className}`}
      value={lang}
      disabled={pending}
      options={[
        { id: 'ro', label: t('lang.ro'), props: { 'data-testid': 'lang-ro', lang: 'ro' } },
        { id: 'en', label: t('lang.en'), props: { 'data-testid': 'lang-en', lang: 'en' } },
      ]}
      onChange={(next) => {
        if (next === lang) return
        start(async () => {
          // Public pages permit reads only. The language is a browser preference.
          if (location.pathname === '/' || location.pathname === '/magazin') {
            document.cookie = `${LANG_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`
          } else await setLanguage(next)
          router.refresh()
        })
      }}
    />
  )
}
