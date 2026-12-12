import type { Store } from '../store'
import type { FanProfile } from '../types'

export type { FanProfile }

/** From this risk score on, a fan gets no offers and stays out of the Clipuri leaderboard until a human clears the risk. */
export const RISK_HOLD = 60

export const isHeld = (fan: Pick<FanProfile, 'risk_score'> | undefined | null): boolean => (fan?.risk_score ?? 0) >= RISK_HOLD

function findByEmail(store: Store, email: string): FanProfile | undefined {
  const wanted = email.trim().toLowerCase()
  return [...store.fans.values()].find((f) => f.email === wanted)
}

export function upsertFan(store: Store, input: Pick<FanProfile, 'email'> & Partial<FanProfile>): FanProfile {
  const email = input.email.trim().toLowerCase()
  const existing = findByEmail(store, email)
  const defined = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) as Partial<FanProfile>
  const fan: FanProfile = existing
    ? { ...existing, ...defined, id: existing.id, email }
    : {
        id: `fan:${crypto.randomUUID()}`,
        display_name: email.split('@')[0],
        city: null,
        birth_year: null,
        ticket_barcodes: [],
        risk_score: 0,
        synthetic: true,
        ...defined,
        email,
      }
  store.fans.set(fan.id, fan)
  return fan
}

export function getFan(store: Store, idOrEmail: string): FanProfile | null {
  return store.fans.get(idOrEmail) ?? findByEmail(store, idOrEmail) ?? null
}
