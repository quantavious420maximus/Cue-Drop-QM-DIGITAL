'use client'

import { useT } from '../lib/i18n/client'

/** The demo note as text, in the language of the page. */
export function BannerLine() {
  const { t } = useT()
  return <>{t('banner.demo')}</>
}
