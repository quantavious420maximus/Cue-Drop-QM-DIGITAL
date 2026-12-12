import { connection } from 'next/server'
import Link from 'next/link'
import { buyerOf } from '../../domain/acces/token'
import { ticketing } from '../../domain/platform'
import { headerLinks, organiserHref } from '../../lib/header-links'
import { getT } from '../../lib/i18n/server'
import { currentAccess } from '../../lib/session'
import { readStore } from '../../twin/request'
import { Popover } from '../ds/popover'

function PersonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.200-3.600 4-5 8-5s6.800 1.400 8 5" />
    </svg>
  )
}

/**
 * „Log in” at the right of the shop's bar, as on the organisers' page, with two ways in: the organiser into Scena, and the buyer to their
 * own tickets (the owner gets the list of test orders, a buyer their latest ticket or the buyer's start page). A session with no ticket
 * account page gets no second item, so nobody is sent to a page that refuses them.
 */
export async function AccountLink() {
  await connection()
  const { t } = await getT()
  const access = await currentAccess()
  let ticket: string | null = null
  if (access?.kind === 'role') {
    const email = buyerOf(access.claim)
    if (email) {
      const mine = ticketing(await readStore()).tickets().filter((x) => x.customer_email.trim().toLowerCase() === email)
      ticket = mine.length > 0 ? mine[mine.length - 1].barcode : null
    }
  }
  const account = headerLinks(access, ticket).account
  const organiser = organiserHref(access)
  const sub = organiser.kind === 'owner' ? t('bp.login.org.owner') : organiser.kind === 'role' ? t('bp.login.org.role') : t('bp.login.org.gate')
  return (
    <Popover
      label={<><PersonIcon /><span className="bp-login-text">{t('bp.login')}</span></>}
      triggerLabel={t('bp.login')}
      triggerTestId="shop-login"
      triggerClass="bp-login"
      panelClass="bp-login-menu"
    >
      <p className="bp-login-head">{t('bp.login.menu')}</p>
      <ul className="bp-login-list">
        <li>
          <Link href={organiser.href} prefetch={false} className="bp-login-item" data-testid="shop-login-organiser" data-kind={organiser.kind}>
            <span className="bp-login-item-title">{t('bp.login.org')}</span>
            <span className="bp-login-item-sub">{sub}</span>
          </Link>
        </li>
        {account && (
          <li>
            <Link href={account} prefetch={false} className="bp-login-item" data-testid="shop-account">
              <span className="bp-login-item-title">{t('bp.login.client')}</span>
              <span className="bp-login-item-sub">{t('bp.login.client.sub')}</span>
            </Link>
          </li>
        )}
      </ul>
    </Popover>
  )
}
