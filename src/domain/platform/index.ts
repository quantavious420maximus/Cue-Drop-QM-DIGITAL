import type { Store } from '../store'
import { DemoTwinAdapter } from './demo-twin-adapter'
import type { TicketingPort } from './port'

export type { TicketingPort } from './port'

/**
 * The one place that decides which platform Scena reads from. Today it is always the demo stand-in over the store; the day a real
 * adapter exists, this is the line that changes.
 */
export const ticketing = (store: Store): TicketingPort => new DemoTwinAdapter(store)
