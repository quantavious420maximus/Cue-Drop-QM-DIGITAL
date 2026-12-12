import { addProducts, createCart, setGuestEmail } from '../cart'
import { placeOrder } from '../orders'
import type { Store } from '../store'
import { confirmVerification } from './attempts'
import { checkPlaceOrder, type PurchaseContext } from './gate'
import { getLaunch } from './launch'
import { admitNext, joinQueue, queueStatus } from './queue'
import type { Decision, Result } from './types'
import { ticketing } from '../platform'

/** What the console says next to everything this makes. */
export const SIMULATED_LABEL = 'Boți simulați de noi'

export interface SimulationSummary {
  humans: number
  bots: number
  admitted: number
  ticks: number
  attempts: number
  by_decision: Record<Decision, number>
  orders: number
  tickets: number
  /** Average score, rounded to a whole number, of the simulated people and of the simulated bots. */
  average_score: { humans: number; bots: number }
}

const MAX_EACH = 2000
const SKU = 'BEACHPLEASE_2027_GA'
const FIRST = ['Andrei', 'Maria', 'Ioan', 'Elena', 'Mihai', 'Ana', 'Vlad', 'Sorina', 'Radu', 'Teodora', 'Cezar', 'Irina', 'Bogdan', 'Laura', 'Sergiu', 'Daria']
const LAST = ['Popa', 'Ionescu', 'Georgescu', 'Stan', 'Dumitru', 'Rusu', 'Munteanu', 'Matei', 'Serban', 'Lungu', 'Preda', 'Avram']

/** Small seeded generator: the same seed always gives the same numbers. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 0 -> a, 25 -> z, 26 -> ba: letters only, so no trailing digits in an e-mail. */
function letters(n: number): string {
  let out = ''
  let x = n
  do {
    out = String.fromCharCode(97 + (x % 26)) + out
    x = Math.floor(x / 26)
  } while (x > 0)
  return out
}

type Kind = 'human' | 'bot'
interface Sim {
  kind: Kind
  index: number
  session: string
}

const ro = (s: string) => s.toLowerCase()

/**
 * Plays a launch with invented people and invented bots through the real functions: join the queue, get admitted,
 * make a cart, go through the gate (which scores), place the order. Bots are quick, share a few devices and cards,
 * use look-alike e-mails on example.test and ask for more tickets than the limit. Everything it makes is synthetic.
 * The launch has to be on already.
 */
export function simulateLaunch(store: Store, input: { humans: number; bots: number; seed: number }, now: Date): Result<SimulationSummary> {
  const { humans, bots, seed } = input
  const bad = (m: string): Result<SimulationSummary> => ({ ok: false, errors: [{ code: 'BAD_SIMULATION', message: m }] })
  if (![humans, bots, seed].every(Number.isInteger)) return bad('Numărul de oameni, de boți și sămânța trebuie să fie numere întregi.')
  if (humans < 0 || bots < 0 || humans > MAX_EACH || bots > MAX_EACH) return bad(`Oamenii și boții trebuie să fie între 0 și ${MAX_EACH}.`)
  if (humans + bots === 0) return bad('Alege cel puțin un om sau un bot de simulat.')
  const launch = getLaunch(store)
  if (!launch.active) return { ok: false, errors: [{ code: 'LAUNCH_NOT_ACTIVE', message: 'Pornește lansarea înainte să o simulezi.' }] }

  const rng = mulberry32(seed)
  const between = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))
  const tag = `sim${seed}`

  // Everyone arrives in a shuffled order.
  const sims: Sim[] = [
    ...Array.from({ length: humans }, (_, index): Sim => ({ kind: 'human', index, session: `${tag}-h${index}` })),
    ...Array.from({ length: bots }, (_, index): Sim => ({ kind: 'bot', index, session: `${tag}-b${index}` })),
  ]
  for (let i = sims.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[sims[i], sims[j]] = [sims[j], sims[i]]
  }
  for (const s of sims) joinQueue(store, s.session, now, { synthetic: true })

  let ticks = 0
  let admitted = 0
  const waiting = () => [...store.queue.values()].some((e) => e.lane === 'normal' && e.admitted_at === null && e.session_id.startsWith(`${tag}-`))
  while (waiting() && ticks < 100_000) {
    admitted += admitNext(store, now)
    ticks++
  }

  const by_decision: Record<Decision, number> = { trece: 0, verificare: 0, coada_lenta: 0 }
  const scores: Record<Kind, number[]> = { human: [], bot: [] }
  let attempts = 0
  let orders = 0
  const ticketsBefore = ticketing(store).ticketCount()

  const turn = [...sims].sort((a, b) => (store.queue.get(a.session)?.seq ?? 0) - (store.queue.get(b.session)?.seq ?? 0))
  for (const s of turn) {
    const status = queueStatus(store, s.session, now)
    if (!status.admitted || !status.token) continue
    const human = s.kind === 'human'
    const first = FIRST[s.index % FIRST.length]
    const last = LAST[(Math.floor(s.index / FIRST.length) + s.index) % LAST.length]
    const email = human ? `${ro(first)}.${ro(last)}.${letters(s.index)}@example.test` : `${['bilet', 'bilet.', 'b.ilet', 'bilet+'][s.index % 4]}${s.index}@example.test`
    const seconds = human ? between(25, 150) : between(1, 6)
    const quantity = human ? between(1, 4) : between(7, 10)
    const ctx: PurchaseContext = {
      session_id: s.session,
      device_id: human ? `${tag}-dev-h${s.index}` : `${tag}-dev-b${s.index % 3}`,
      card_fingerprint: human ? null : `fp-${tag}-${s.index % 2}`,
      queue_token: status.token,
    }
    const cart = createCart(store, new Date(now.getTime() - seconds * 1000))
    if (!addProducts(store, cart.id, [{ sku: SKU, quantity }], now).ok || !setGuestEmail(store, cart.id, email, now).ok) continue

    let errors = checkPlaceOrder(store, cart.id, ctx, now, { simulated: true })
    attempts++
    const record = store.attempts.get(cart.id)
    if (record) {
      by_decision[record.decision]++
      scores[s.kind].push(record.score)
    }
    // A person who is asked for the code enters it; a bot does not.
    if (human && errors.some((e) => e.code === 'VERIFICATION_REQUIRED') && record?.verification_code) {
      confirmVerification(store, cart.id, record.verification_code, now)
      errors = checkPlaceOrder(store, cart.id, ctx, now, { simulated: true })
    }
    if (errors.length === 0 && placeOrder(store, cart.id, now).ok) orders++
  }

  const avg = (xs: number[]) => (xs.length === 0 ? 0 : Math.round(xs.reduce((a, b) => a + b, 0) / xs.length))
  return {
    ok: true,
    value: {
      humans,
      bots,
      admitted,
      ticks,
      attempts,
      by_decision,
      orders,
      tickets: ticketing(store).ticketCount() - ticketsBefore,
      average_score: { humans: avg(scores.human), bots: avg(scores.bot) },
    },
  }
}
