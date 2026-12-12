import { connection } from 'next/server'
import { Suspense } from 'react'
import { Figures } from '../../../components/console/calm'
import { CardIllustration } from '../../../components/ds/card-art'
import { PageHeader } from '../../../components/ds/page'
import { Panel } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { ticketing } from '../../../domain/platform'
import { formatDate, formatMoney, formatNumber, formatTime } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Bilete & Comenzi')
}

async function Sales() {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { lang } = await getT()
  const ro = lang === 'ro'
  const source = ticketing(store)
  const products = source.products().filter(p => p.ticket_group === 'tickets').sort((a,b) => a.sort_order - b.sort_order)
  const orders = source.orders().sort((a,b) => b.placed_at.localeCompare(a.placed_at))
  const tickets = source.tickets()
  const issued = new Map<string, number>()
  for (const ticket of tickets) {
    const key = ticket.order_increment_id
    issued.set(key, (issued.get(key) ?? 0) + 1)
  }
  const money = (amount: number) => formatMoney(lang, amount)
  const num = (n: number) => formatNumber(lang, n)
  return (
    <div className="grid min-w-0 gap-5" data-testid="organiser-sales">
      <PageHeader section title={ro ? 'Bilete & Comenzi' : 'Tickets & Orders'} subtitle={ro
        ? 'Magazin demonstrativ · Valorile includ taxele de rezervare. Încasările se verifică separat.'
        : 'Demo shop · Order values include booking fees. Payments are tracked separately.'} />
      <Figures className="ds-totals" stats={[
        { art: 'ticket', label: ro ? 'Bilete emise' : 'Tickets issued', value: num(tickets.length) },
        { art: 'tasks', label: ro ? 'Comenzi' : 'Orders', value: num(orders.length), href: '#orders' },
        { art: 'payment', label: ro ? 'Valoarea comenzilor' : 'Order value', value: money(orders.reduce((sum,o) => sum + o.totals.grand_total, 0)) },
        { art: 'box', label: ro ? 'Categorii de bilete' : 'Ticket types', value: num(products.length), href: '#catalog' },
      ]} />
      <Panel id="orders" title={ro ? 'Comenzi' : 'Orders'}>
        {orders.length ? <Table search phoneLimit={10}>
          <thead><tr><Th>{ro ? 'Număr' : 'Order'}</Th><Th>{ro ? 'Data' : 'Date'}</Th><Th num>{ro ? 'Bilete' : 'Tickets'}</Th><Th num>Total</Th></tr></thead>
          <tbody>{orders.map(o => (
            <tr key={o.order_number}>
              <Td>{o.order_number}</Td><Td>{formatDate(lang, o.placed_at)} · {formatTime(lang, o.placed_at)}</Td>
              <Td num>{num(issued.get(o.order_number) ?? 0)}</Td><Td num>{money(o.totals.grand_total)}</Td>
            </tr>
          ))}</tbody>
        </Table> : <p className="ds-body">{ro ? 'Încă nu există comenzi.' : 'No orders yet.'}</p>}
      </Panel>
      <Panel id="catalog" title={ro ? 'Categorii de bilete' : 'Ticket types'}>
        {products.length ? <Table search phoneLimit={10} className="orbit-records orbit-tickets">
          <thead><tr><Th>{ro ? 'Categorie' : 'Category'}</Th><Th num>{ro ? 'Preț de bază' : 'Base price'}</Th><Th num>{ro ? 'Stoc' : 'Stock'}</Th></tr></thead>
          <tbody>{products.map(p => (
            <tr key={p.sku}>
              <Td role="primary"><span className="orbit-visual" aria-hidden="true"><CardIllustration art="ticket" /></span>{p.name}</Td>
              <Td role="meta">{p.price === null ? (ro ? 'Indisponibil' : 'Unavailable') : money(p.price)}</Td>
              <Td role="meta">{num(p.stock)}</Td>
            </tr>
          ))}</tbody>
        </Table> : <p className="ds-body">{ro ? 'Catalogul este gol.' : 'The catalogue is empty.'}</p>}
      </Panel>
    </div>
  )
}

export default function TicketOrders() {
  return <Suspense fallback={<PageSkeleton />}><Sales /></Suspense>
}
