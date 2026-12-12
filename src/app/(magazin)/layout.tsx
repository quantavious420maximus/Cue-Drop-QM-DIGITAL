import { Suspense, type ReactNode } from 'react'
import { LaunchBanner } from '../../components/antifrauda/launch-banner'
import { AccountLink } from '../../components/shop/account-link'
import { CartLink } from '../../components/shop/cart-link'
import { ShopFooter, ShopHeader } from '../../components/shop/shop-chrome'
import { StandInNote } from '../../components/shop/stand-in-note'
import '../../styles/bilete.css'

/** The shop pages wear their own theme (styles/bilete.css, under `.bp-shop`): the structure and feel of the organisers' ticket page. */
export default function MagazinLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bp-shop flex flex-1 flex-col">
      <ShopHeader
        cart={
          <Suspense fallback={<span className="inline-block h-10 w-10" />}>
            <CartLink />
          </Suspense>
        }
        account={
          <Suspense fallback={null}>
            <AccountLink />
          </Suspense>
        }
      />
      <StandInNote />
      <Suspense fallback={null}>
        <LaunchBanner />
      </Suspense>
      {children}
      <ShopFooter />
    </div>
  )
}
