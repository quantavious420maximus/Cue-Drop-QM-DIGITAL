'use client'

import { OrbitBrand } from './orbit/brand'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '../lib/i18n/client'
import type { HeaderLinks } from '../lib/header-links'
import { isShopPath } from '../lib/shop-path'
import { LangSwitch } from './lang-switch'

/** The pages that draw their own chrome: the shop (its own header), the console and Event Control (sidebar), the password page, the slides of the pitch (the whole screen is the slide) and the pitch remote (a phone screen with its own top row). */
const OWN_CHROME = ['/eu', '/control', '/consola', '/parola', '/regie', '/qr', '/prezentare/s', '/prezentare/tv', '/telecomanda']

/** The tools of the console menu: a session that has the menu sees them inside the console shell, so this header steps aside there. */
const MENU_TOOLS = ['/start', '/echipa', '/program']

const OWNER_LINKS: HeaderLinks = { home: '/', start: '/start', console: null, account: null }

/** `links` are the addresses this session may open (see `headerLinks`): a role never gets a link that answers 403. */
export function SiteHeader({ console: hasMenu = false, links = OWNER_LINKS }: { /** The session has the console menu (the owner, the organiser). */ console?: boolean; links?: HeaderLinks }) {
  const pathname = usePathname()
  const { t } = useT()
  if (pathname === '/' || isShopPath(pathname)) return null
  if (OWN_CHROME.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null
  if (hasMenu && MENU_TOOLS.includes(pathname)) return null
  return (
    <header data-hide-in-pane className="ds-topbar ds-sitehead">
      <Link href={links.home} prefetch={false} className="ds-sitehead-home" aria-label={t('header.home')}>
        <OrbitBrand responsive />
      </Link>
      {links.start && pathname !== links.start && <Link href={links.start} prefetch={false} className="ds-link ml-2 text-footnote" data-testid="header-start">{t('header.start')}</Link>}
      {hasMenu && links.console && <Link href={links.console} className="ds-link text-footnote" data-testid="header-console">{t('header.console')}</Link>}
      <span className="ml-auto text-caption text-ink-3 max-sm:sr-only">{t('header.testData')}</span>
      <span className="ml-auto sm:hidden" aria-hidden="true" />
      <LangSwitch />
    </header>
  )
}
