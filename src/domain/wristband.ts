import type { Store } from './store'
import type { Bani } from './types'

export interface WristbandTransaction {
  vendor: string
  amount: Bani
  action: 'topup' | 'purchase' | 'refund'
  date: string
  time: string
}

/** Invented demo data for one serial. There is no real wristband system behind this. */
const FIXTURE: Record<string, WristbandTransaction[]> = {
  'DEMO-0001': [
    { vendor: 'Încărcare online', amount: 20000, action: 'topup', date: '2027-07-07', time: '15:02' },
    { vendor: 'Bar Plaja Nord', amount: 2500, action: 'purchase', date: '2027-07-07', time: '16:40' },
    { vendor: 'Food Court Dune', amount: 4200, action: 'purchase', date: '2027-07-07', time: '19:15' },
    { vendor: 'Bar Plaja Nord', amount: 2500, action: 'refund', date: '2027-07-07', time: '19:30' },
    { vendor: 'Stand Merch Scena', amount: 9000, action: 'purchase', date: '2027-07-08', time: '13:05' },
    { vendor: 'Încărcare la punct', amount: 10000, action: 'topup', date: '2027-07-08', time: '17:20' },
  ],
}

export function wristbandTransactions(_store: Store, serial: string): WristbandTransaction[] {
  return (FIXTURE[serial] ?? []).map((t) => ({ ...t }))
}
