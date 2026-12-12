'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '../../lib/i18n/client'
import { icons } from './icons'

export function FrontrowNav({ entered, step }: { entered: boolean; step?: number }) {
  const { t, lang } = useT()
  const path = usePathname().replace(/\/+$/, '')
  if (path === '/frontrow' && step === undefined) return null
  const tabs = [
    ['/frontrow/misiuni', t('fr.nav.missions'), icons.missions],
    ['/frontrow/feed', 'Feed', icons.feed],
    ['/frontrow/shop', 'Shop', icons.shop],
    ['/frontrow/clasament', t('fr.nav.board'), icons.board],
    [entered ? '/frontrow/eu' : '/frontrow', lang === 'ro' ? 'Profil' : 'Profile', icons.profile],
  ] as const
  return <nav className="fr-nav" aria-label="FrontRow" data-testid="frontrow-tabbar">
    {tabs.map(([href,label,icon],i) =>
      <Link key={href} href={href} aria-current={(step === undefined ? path === href || (i === 0 && path.startsWith(href + '/')) : [0,1,2,4,3][step] === i) ? 'page' : undefined}>
        {icon}{label}
      </Link>)}
  </nav>
}
