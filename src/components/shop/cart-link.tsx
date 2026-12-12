import { connection } from 'next/server'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { getT } from '../../lib/i18n/server'
import { CART_COOKIE, openCart } from '../../lib/shop'
import { readStore } from '../../twin/request'

function CartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h9.1a1 1 0 0 0 1-.8L20 8H6" />
    </svg>
  )
}

export async function CartLink() {
  await connection()
  const { t } = await getT()
  const cart = openCart((await readStore()), (await cookies()).get(CART_COOKIE)?.value)
  const count = cart ? cart.items.reduce((n, i) => n + i.quantity, 0) : 0
  return (
    <Link href="/cos" aria-label={t('sh.cart.aria', { n: count, unit: t(count === 1 ? 'sh.cart.one' : 'sh.cart.many') })} className="ds-icon-btn ds-cart-btn" data-filled={count > 0 ? '' : undefined}>
      <CartIcon />
      {count > 0 && <span className="ds-cart-count">{count}</span>}
    </Link>
  )
}

