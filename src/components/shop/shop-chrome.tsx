'use client'

import { OrbitBrand } from '../orbit/brand'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useT } from '../../lib/i18n/client'
import { BannerLine } from '../banner-line'
import { LangSwitch } from '../lang-switch'

/** Their navigation labels after „Tickets”, copied from the public shop. In the demo they lead nowhere. */
const NAV_LABELS = ['Line-up', 'VIP', 'Camping', 'Need to know', 'Discover']
/** The labels of theirs that open a menu there: the demo draws the small chevron, the menu does not exist. */
const WITH_MENU = new Set(['Need to know', 'Discover'])

function Chevron() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/**
 * The floating dark pill at the top of every shop page, in the structure of the organisers' ticket page: the mark, the festival menu, the cart,
 * RO/EN and „Log in”. `cart` and `account` are read from the data in their own Suspense by the layout.
 */
export function ShopHeader({ cart, account }: { cart: ReactNode; account?: ReactNode }) {
  const { t } = useT()
  const pathname = usePathname()
  return (
    <div className="bp-bar-wrap">
      <header className="bp-bar">
        <Link href="/magazin" aria-label={t('sh.logo.aria')} className="ds-shop-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/beach-please.svg" alt="Beach, Please!" width={279} height={213} className="h-9 w-auto" />
        </Link>
        <nav aria-label={t('sh.nav.aria')} className="bp-nav">
          <Link href="/magazin" className="bp-nav-item" aria-current={pathname === '/magazin' ? 'page' : undefined}>{t('bp.nav.tickets')}</Link>
          {NAV_LABELS.map((l) => (
            <span key={l} className="bp-nav-item" aria-disabled="true" title={t('sh.nav.demo')}>
              {l}
              {WITH_MENU.has(l) && <Chevron />}
            </span>
          ))}
        </nav>
        <div className="bp-bar-end">
          {cart}
          <LangSwitch className="bp-lang" />
          {account}
        </div>
      </header>
    </div>
  )
}

export function ShopFooter() {
  const { t } = useT()
  return (
    <footer className="ds-shopfoot bp-foot">
      <div className="mx-auto grid w-full max-w-5xl gap-6 sm:grid-cols-2">
        <div>
          <p className="bp-foot-title">Info</p>
          <ul className="mt-2 grid gap-1" aria-label={t('sh.info.aria')}>
            {['About', 'Rules & Regulations', 'Camping Regulations', 'FAQ', 'Privacy Policy', 'Refund Policy', 'Cookies Policy'].map((l) => (
              <li key={l}><span aria-disabled="true">{l}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="bp-foot-title">Contact</p>
          <ul className="mt-2 grid gap-1">
            {['Media Accreditation', 'Press Accreditation', 'Volunteers', 'People with Disabilities'].map((l) => (
              <li key={l}><span aria-disabled="true">{l}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap items-center gap-3 border-t border-edge pt-4">
        <Link href="/" className="crossing-credit"><span>Ticketing by</span><OrbitBrand /></Link>
      </div>
      <p className="mx-auto mt-3 w-full max-w-5xl"><BannerLine /></p>
    </footer>
  )
}
