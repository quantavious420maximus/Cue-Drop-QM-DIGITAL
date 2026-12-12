import type { Store } from '../store'
import type { Result } from '../types'
import { DEMO_FRIEND_CODES, ensureRecord, keyOf, recordOf, type LocationRecord } from './consent'
import { positionAt, type Population } from './population'

/**
 * The three simulated friends of the demo. Two of them have the location on and accept anybody who adds them; the third has not turned
 * it on, so a participant who adds her sees nothing. That is the rule for real friends too: you see a friend only when both of you added
 * each other's code and both have the location on.
 */
export const SIM_FRIENDS: readonly { code: string; name: string; location: boolean }[] = [
  { code: DEMO_FRIEND_CODES[0], name: 'Ana', location: true },
  { code: DEMO_FRIEND_CODES[1], name: 'Tudor', location: true },
  { code: DEMO_FRIEND_CODES[2], name: 'Irina', location: false },
]

export const MAX_FRIENDS = 20
const CODE_SHAPE = /^[A-Z0-9]{6}$/

export const normaliseCode = (raw: string): string => raw.trim().toUpperCase().replace(/\s+/g, '')

/** The same answer for a code that exists, one that does not and one that is not accepted yet: adding a code never tells whose it is. */
const WAITING = 'Gata. Îl vezi pe hartă când și el te adaugă cu codul tău și are locația pornită.'

/** Adds a friend's code to this participant's list. Never says whether the code belongs to anybody. */
export function addFriend(store: Store, email: string, raw: string, now: Date): Result<{ message: string; code: string }> {
  const code = normaliseCode(raw)
  if (!CODE_SHAPE.test(code)) return { ok: false, errors: [{ code: 'COD_INVALID', message: 'Codul are șase caractere, litere și cifre.' }] }
  const me = ensureRecord(store, email, now)
  if (code === me.code) return { ok: false, errors: [{ code: 'COD_PROPRIU', message: 'Acesta e codul tău. Dă-l prietenilor.' }] }
  if (me.friends.includes(code)) return { ok: true, value: { message: WAITING, code } }
  if (me.friends.length >= MAX_FRIENDS) return { ok: false, errors: [{ code: 'PREA_MULTI', message: `Poți avea cel mult ${MAX_FRIENDS} de prieteni.` }] }
  store.locatie.set(me.email, { ...me, friends: [...me.friends, code], updated_at: now.toISOString() })
  return { ok: true, value: { message: WAITING, code } }
}

export function removeFriend(store: Store, email: string, raw: string, now: Date): Result<{ removed: boolean }> {
  const me = recordOf(store, email)
  const code = normaliseCode(raw)
  if (!me || !me.friends.includes(code)) return { ok: true, value: { removed: false } }
  store.locatie.set(me.email, { ...me, friends: me.friends.filter((c) => c !== code), updated_at: now.toISOString() })
  return { ok: true, value: { removed: true } }
}

export interface VisibleFriend {
  /** The simulated friends have a first name; a real one is only a code. */
  label: string
  simulated: boolean
  x: number
  z: number
}

export interface AddedFriend {
  code: string
  visible: boolean
}

/**
 * The friends this participant sees. A real friend is seen only when this participant has the location on, the friend has it on, the friend
 * added this participant's code too, and the friend is inside the perimeter. Nothing about a friend that is not visible is told.
 */
export function friendsOf(store: Store, me: LocationRecord, pop: Population): { visible: VisibleFriend[]; added: AddedFriend[] } {
  const visible: VisibleFriend[] = []
  const added: AddedFriend[] = []
  for (const code of me.friends) {
    let seen: VisibleFriend | null = null
    if (me.locatie.on) {
      const sim = SIM_FRIENDS.find((f) => f.code === code)
      if (sim) {
        const p = sim.location ? positionAt(pop, sim.code) : null
        if (p) seen = { label: `${sim.name} (simulat)`, simulated: true, x: p.x, z: p.z }
      } else {
        const friend = [...store.locatie.values()].find((r) => r.code === code)
        if (friend && friend.locatie.on && friend.friends.includes(me.code)) {
          const p = positionAt(pop, friend.code, friend.demo_outside)
          if (p) seen = { label: `Prieten ${friend.code}`, simulated: false, x: p.x, z: p.z }
        }
      }
    }
    if (seen) visible.push(seen)
    added.push({ code, visible: seen !== null })
  }
  return { visible, added }
}

export { keyOf }
