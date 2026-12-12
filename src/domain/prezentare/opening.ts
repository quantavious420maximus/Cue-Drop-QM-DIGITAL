import seed from '../../../seed/bp-catalog.json'
import { addProducts, cartTotals, createCart, setGuestEmail } from '../cart'
import { loadSeed } from '../catalog'
import { placeOrder } from '../orders'
import { createMemoryStore } from '../store'

// A disposable shop per run. Use the same pricing and ticket issuance as the store,
// without touching the event's customers, inventory, payments or notification outbox.
export function demoBasket() {
  const store = createMemoryStore()
  loadSeed(store, seed)
  const now = new Date()
  const cart = createCart(store, now)
  const added = addProducts(store, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
  if (!added.ok || !setGuestEmail(store, cart.id, 'alex@example.com', now).ok) throw Error('Bilet indisponibil')
  return {
    totals: cartTotals(store, added.value),
    purchase() {
      const result = placeOrder(store, cart.id, new Date())
      if (!result.ok) throw Error('Comanda nu a putut fi confirmată.')
      return [...store.tickets.values()][0].barcode
    },
  }
}

export const scenes = ['standby', 'landing', 'single', 'photo', 'festival', 'pass', 'checkout', 'ticket'] as const
export type Scene = typeof scenes[number]
export type Engine = 'heygen' | 'voice' | 'rehearsal'
export type ClipPhase = 'idle' | 'portrait' | 'voice' | 'render' | 'download' | 'ready' | 'failed'
export type Playback = 'waiting' | 'playing' | 'muted' | 'ended' | 'blocked'
export type Opening = {
  run: string
  rev: number
  scene: Scene
  providers: Engine[]
  engine: Engine
  totals: ReturnType<typeof cartTotals>
  ticket: string
  phase: ClipPhase
  error: string
  sent: number
  received: number
  ready: number
  checkout: number
  played: number
  replay: number
  playback: Playback
  /** Where the finished clip plays from when a provider hosts it (HeyGen). Empty for a clip rendered on this computer. */
  videoUrl: string
  /** When the remote last changed the scene. A screen only joins a presentation that moved a short while ago. */
  at: number
}
export function newOpening(providers: Engine[], rev = 0): Opening {
  return {
    run: crypto.randomUUID(), rev, scene: 'standby', providers, engine: providers[0],
    totals: demoBasket().totals, ticket: '', phase: 'idle', error: '',
    sent: 0, received: 0, ready: 0, checkout: 0, played: 0, replay: 0, playback: 'waiting', videoUrl: '', at: 0,
  }
}

export function changeScene(s: Opening, command: string, now: number): boolean {
  const at = scenes.indexOf(s.scene)
  if (command === 'reset') Object.assign(s, newOpening(s.providers, s.rev))
  else if (command === 'replay' && s.scene === 'ticket' && s.phase === 'ready') {
    s.replay++
    s.playback = 'waiting'
  } else if (command === 'back' && at > 0 && !s.ticket) {
    s.scene = scenes[at - 1]
  } else if (command === 'next' && at < scenes.length - 1) {
    if (s.scene === 'photo' && !s.sent) return false
    if (s.scene === 'checkout') {
      s.ticket = demoBasket().purchase()
      s.checkout = now
    }
    s.scene = scenes[at + 1]
  } else return false
  s.rev++
  s.at = now
  return true
}
