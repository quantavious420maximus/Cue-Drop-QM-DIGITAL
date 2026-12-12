import Link from 'next/link'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { CardStepper } from '../../../components/shop/forms'
import { ShopTabs } from '../../../components/shop/shop-tabs'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { DEFAULT_STORE } from '../../../domain/catalog'
import { formatRonIn, showDateIn } from '../../../domain/suport/templates'
import { CART_COOKIE, cartQuantities, cartView, catalogueView, openCart, type CatalogueItem } from '../../../lib/shop'
import { shortName } from '../../../lib/shop-visual'
import { readStore } from '../../../twin/request'
import type { TFn } from '../../../lib/i18n'
import type { Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { organiserHref } from '../../../lib/header-links'
import { currentAccess } from '../../../lib/session'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Bilete')
}

type InCart = ReturnType<typeof cartQuantities>

function Ticket({ p, t, lang, inCart }: { p: CatalogueItem; t: TFn; lang: Lang; inCart: InCart }) {
  const ron = (n: number) => formatRonIn(lang, n)
  const kind = p.group === 'accommodation' ? t('bp.stay') : p.days === null ? null : p.days === 1 ? t('bp.pass.one') : t('bp.pass.many', { n: p.days })
  return (
    <article className="bp-card" data-tone={p.tone} aria-label={p.name} data-testid="bp-card">
      <div className="bp-card-main">
        <h3 className="bp-card-name" title={p.name}>
          {p.title}
          {p.low_stock !== null && <span className="bp-pill" data-tone="neon">{p.low_stock === 1 ? t('sh.low.one') : t('sh.low.many', { n: p.low_stock })}</span>}
        </h3>
        {kind && <p className="bp-card-kind">{kind}</p>}
        {p.fee > 0 && <p className="bp-card-desc">{t('bp.fee', { fee: ron(p.fee) })}</p>}
        {(p.access || p.installments_max !== null) && (
          <details className="bp-more">
            <summary>{t('bp.details')}</summary>
            <ul>
              {p.access && <li>{t('bp.details.access', { from: showDateIn(lang, p.access.from), to: showDateIn(lang, p.access.to) })}</li>}
              {p.fee > 0 && <li>{t('bp.details.fee', { fee: ron(p.fee) })}</li>}
              <li>{p.installments_max !== null ? t('sh.installments', { n: p.installments_max }) : t('bp.details.full')}</li>
            </ul>
          </details>
        )}
      </div>
      <div className="bp-card-side">
        <p className="bp-price ds-num">{ron(p.price!)}</p>
        <p className="bp-price-sub">{p.installments_max !== null ? t('sh.installments', { n: p.installments_max }) : t('sh.full')}</p>
        <CardStepper sku={p.sku} name={p.name} inCart={inCart.get(p.sku) ?? null} />
      </div>
    </article>
  )
}

/** What can be bought, as full-width cards; what cannot, folded under one line with its „Indisponibil” pill, so the first thing on the screen is something to buy. */
function Shelf({ items, t, lang, inCart, premiumTitle }: { items: CatalogueItem[]; t: TFn; lang: Lang; inCart: InCart; premiumTitle?: string }) {
  const open = items.filter((p) => p.available && p.price !== null)
  const closed = items.filter((p) => !(p.available && p.price !== null))
  // the premium tickets get their own heading, as on the organisers' page
  const first = premiumTitle ? open.filter((p) => p.tone !== 'premium') : open
  const premium = premiumTitle ? open.filter((p) => p.tone === 'premium') : []
  return (
    <>
      {first.length > 0 && <div className="bp-list ds-shelf">{first.map((p) => <Ticket key={p.sku} p={p} t={t} lang={lang} inCart={inCart} />)}</div>}
      {premium.length > 0 && (
        <>
          <h3 className="bp-h2">{premiumTitle}</h3>
          <div className="bp-list ds-shelf">{premium.map((p) => <Ticket key={p.sku} p={p} t={t} lang={lang} inCart={inCart} />)}</div>
        </>
      )}
      {closed.length > 0 && (
        <details className="bp-closed" open={open.length === 0} data-testid="shelf-closed">
          <summary>{t('sh.unavailable.count', { n: closed.length })}</summary>
          <ul className="bp-list">
            {closed.map((p) => (
              <li key={p.sku} className="bp-card" data-closed="">
                <span className="bp-card-name" title={p.name}>{p.title}</span>
                <span className="bp-pill" data-tone="red">{t('sh.unavailable.badge')}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

/** The order summary at the right (a bar at the bottom of a phone): what the cart holds and one way on, to the existing cart. */
async function Order({ t, lang }: { t: TFn; lang: Lang }) {
  const store = await readStore()
  const cart = openCart(store, (await cookies()).get(CART_COOKIE)?.value)
  const view = cart && cart.items.length > 0 ? cartView(store, cart, new Date()) : null
  const count = view ? view.lines.reduce((n, l) => n + l.quantity, 0) : 0
  const ron = (n: number) => formatRonIn(lang, n)
  return (
    <aside className="bp-order-wrap" aria-labelledby="bp-order-title">
      <div className="bp-order" data-testid="bp-order">
        <h2 id="bp-order-title" className="bp-order-title">{t('bp.order.title')}</h2>
        {view ? (
          <>
            <ul className="bp-order-lines">
              {view.lines.map((l) => (
                <li key={l.uid}><span>{t('bp.order.line', { n: l.quantity, name: shortName(l.name) })}</span><span className="ds-num">{ron(l.line_total)}</span></li>
              ))}
            </ul>
            <p className="bp-order-sum"><span>{t('cf.cart.subtotal')}</span><span className="ds-num">{ron(view.totals.subtotal)}</span></p>
            <p className="bp-order-text">{t('bp.order.fees')}</p>
          </>
        ) : (
          <p className="bp-order-text">{t('bp.order.empty')}</p>
        )}
        <Link href="/cos" className="bp-cta" aria-label={t('bp.order.continue.aria')}>{t('bp.order.continue')}</Link>
        <p className="bp-order-note">{t('cf.pp.sim')}</p>
      </div>
      {/* on a phone: the same summary as one bar above the demo banner */}
      <div className="bp-orderbar">
        <p className="bp-orderbar-sum">
          <span>{t('bp.order.title')}</span>
          <strong className="ds-num">{view ? `${count} · ${ron(view.totals.subtotal)}` : '0'}</strong>
        </p>
        <Link href="/cos" className="bp-cta" aria-label={t('bp.order.continue.aria')}>{t('bp.order.continue')}</Link>
      </div>
    </aside>
  )
}

async function Content({ searchParams }: { searchParams: PageProps<'/magazin'>['searchParams'] }) {
  await connection() // stock and the cart change at runtime
  const raw = (await searchParams).magazin
  const code = (Array.isArray(raw) ? raw[0] : raw) || DEFAULT_STORE
  const { t, lang } = await getT()
  const store = await readStore()
  const { tickets, accommodation } = catalogueView(store, code)
  const draft = code === DEFAULT_STORE ? null : store.drafts.get(`launch:${code}`)
  if (code !== DEFAULT_STORE && tickets.length + accommodation.length === 0) {
    return <p className="bp-banner">{t('sh.none', { code })}</p>
  }
  const inCart = cartQuantities(openCart(store, (await cookies()).get(CART_COOKIE)?.value))
  const ticketsPanel = (
    <section aria-labelledby="bilete" data-tour="shop" className="bp-section">
      <h2 id="bilete" className="sr-only">{t('sh.tickets')}</h2>
      <Shelf items={tickets} t={t} lang={lang} inCart={inCart} premiumTitle={t('bp.premium')} />
    </section>
  )
  const stayPanel = (
    <section aria-labelledby="cazare" className="bp-section">
      <h2 id="cazare" className="sr-only">{t('sh.accommodation')}</h2>
      <Shelf items={accommodation} t={t} lang={lang} inCart={inCart} />
    </section>
  )
  const organiser = organiserHref(await currentAccess())
  const isDefault = code === DEFAULT_STORE
  return (
    <>
      <header className="bp-head">
        <div className="bp-event-row">
          <div>
            <p className="bp-event">{isDefault ? t('bp.event.name') : draft ? draft.event : t('sh.title.code', { code })}</p>
            {isDefault && <p className="bp-event-when">{t('bp.event.when')}</p>}
          </div>
          <Link className="bp-control" prefetch={false} href={organiser.href} data-testid="shop-event-control">
            {organiser.kind === 'gate' && (lang === 'ro' ? 'Autentificare · ' : 'Log in · ')}Event Control <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="bp-titlerow">
          <h1 className="bp-title">{t('bp.title')}</h1>
          <p className="bp-pricenote" data-testid="bp-price-note">{isDefault ? t('bp.note.prices') : t('sh.testData')}</p>
        </div>
      </header>
      <div className="bp-banner" role="note">
        {draft ? (
          <p><strong>{draft.event}</strong> · {t('sh.draft.badge')}. {t('sh.draft.text', { organizer: draft.organizer })}</p>
        ) : !isDefault ? (
          <p>{t('sh.invented')}</p>
        ) : (
          <>
            <p>{t('bp.banner')}</p>
            <details className="bp-more">
              <summary>{t('sh.sub.more')}</summary>
              <p>{t('sh.sub')}</p>
            </details>
          </>
        )}
      </div>
      <div className="bp-grid">
        <div className="bp-main">
          <ShopTabs
            label={t('bp.tabs')}
            tabs={[
              { id: 'bilete', label: t('bp.tab.days'), panel: ticketsPanel },
              ...(accommodation.length > 0 ? [{ id: 'cazare', label: t('bp.tab.stay'), panel: stayPanel }] : []),
            ]}
          />
        </div>
        <Order t={t} lang={lang} />
      </div>
    </>
  )
}

export default function Magazin({ searchParams }: PageProps<'/magazin'>) {
  return (
    <main className="bp-page">
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
