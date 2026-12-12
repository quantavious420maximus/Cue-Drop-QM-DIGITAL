import { append } from '../journal'
import type { Store } from '../store'
import type { StudioWho } from '../studio/roles'
import type { Bani, Result } from '../types'
import type { Perk, PerkRecord } from './types'
import { ticketing } from '../platform'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** How many fans at the top of the ranking are proposed for the perk. */
export const PROPOSE_TOP = 3
export const DEFAULT_PERK: Perk = 'acces_prioritar'

export interface FanRank {
  fan_id: string
  name: string
  rank: number
  /** Orders that came through this fan's own link of a clip. */
  orders: number
  value: Bani
  clips: number
  /** The human decision, once there is one. */
  perk: PerkRecord | null
  /** In the top and still waiting for a human. */
  proposed: boolean
}

function nameOf(store: Store, fanId: string): string {
  for (const p of store.participants.values()) if (p.fan_id === fanId) return p.display_name
  return store.fans.get(fanId)?.display_name ?? fanId
}

/**
 * Fans by orders brought through their own link, most first, then by value, then by id (so the order is the same every time). A fan with no order
 * is not listed. Orders that came through a clip's own link, or through no link, belong to no fan.
 */
export function fanRanking(store: Store): FanRank[] {
  const by = new Map<string, { orders: number; value: Bani; clips: Set<string> }>()
  for (const o of ticketing(store).orders()) {
    const a = o.attribution
    if (!a?.fan_id) continue
    const g = by.get(a.fan_id) ?? { orders: 0, value: 0, clips: new Set<string>() }
    g.orders++
    g.value += o.totals.grand_total
    g.clips.add(a.clip_id)
    by.set(a.fan_id, g)
  }
  return [...by.entries()]
    .sort(([ia, a], [ib, b]) => b.orders - a.orders || b.value - a.value || ia.localeCompare(ib))
    .map(([fan_id, g], i): FanRank => {
      const perk = store.buclaPerks.get(fan_id) ?? null
      return { fan_id, name: nameOf(store, fan_id), rank: i + 1, orders: g.orders, value: g.value, clips: g.clips.size, perk, proposed: i < PROPOSE_TOP && perk === null }
    })
}

/** The fans proposed for the perk and not yet decided on. A proposal is a reading of the ranking: it grants nothing. */
export const proposals = (store: Store): FanRank[] => fanRanking(store).filter((f) => f.proposed)

/**
 * A human decides on the perk of one proposed fan: the head of Social Media, the organiser or the owner. It writes a record and a line of the journal in
 * the decider's name. Nothing else grants it, and the record keeps the fan's figures as they were at the moment.
 */
export function decidePerk(store: Store, who: StudioWho, input: { fan_id: string; approve: boolean; reason?: string }, now: Date): Result<PerkRecord> {
  if (!(who.head || who.organizer) || who.kind === 'none') return fail('NOT_ENTITLED', 'Avantajul îl hotărăște șeful Social Media sau organizatorul.')
  if (store.buclaPerks.has(input.fan_id)) return fail('ALREADY_DECIDED', 'Pentru acest fan există deja o decizie.')
  const fan = proposals(store).find((f) => f.fan_id === input.fan_id)
  if (!fan) return fail('NOT_PROPOSED', 'Avantajul se hotărăște doar pentru fanii propuși, din vârful clasamentului.')
  const reason = typeof input.reason === 'string' ? input.reason.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300) : ''
  const record: PerkRecord = { fan_id: fan.fan_id, perk: DEFAULT_PERK, status: input.approve ? 'acordat' : 'refuzat', orders: fan.orders, value: fan.value, decided_by: who.label, decided_at: now.toISOString(), reason: reason === '' ? null : reason }
  store.buclaPerks.set(fan.fan_id, record)
  append(store, { type: 'bucla.perk_decided', actor: who.label, subject: `fan:${fan.fan_id}`, data: { fan_id: fan.fan_id, perk: DEFAULT_PERK, approved: input.approve, orders: fan.orders, value: fan.value }, synthetic: true }, now)
  return { ok: true, value: record }
}

/** The perk a fan has been given, if a human gave it. */
export const perkOf = (store: Store, fanId: string): PerkRecord | null => {
  const p = store.buclaPerks.get(fanId)
  return p && p.status === 'acordat' ? p : null
}
