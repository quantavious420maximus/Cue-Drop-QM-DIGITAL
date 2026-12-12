'use server'

import { revalidatePath } from 'next/cache'
import { canView } from '../../../domain/acces/access'
import { accreditationsOf } from '../../../domain/acreditari/lookup'
import type { BadgeKind, GateRefusal } from '../../../domain/acreditari/types'
import { FRONTROW_POST } from '../../../domain/acreditari/view'
import { zoneNameOf } from '../../../domain/acreditari/zones'
import { oameniState, plain } from '../../../domain/oameni/state'
import { scanAtGate } from '../../../domain/porti/scan'
import { currentAccess } from '../../../lib/session'
import { getEventSink } from '../../../twin/ingest-context'
import { withStore } from '../../../twin/request'

/** What the reader screen draws after one read. Names appear here and only here: the journal and the events carry ids. */
export interface GateResult {
  allowed: boolean
  kind: 'ticket' | 'staff' | 'unknown'
  reason: GateRefusal | null
  type: BadgeKind | null
  /** `frontrow` when the badge is the demo one of a Frontrow reward: the screen labels it and the person is the fan. */
  source: 'frontrow' | null
  dir: 'in' | 'out'
  gate: string
  zone: string
  /** The person and post of an accreditation, for the guard to check against the face. Null for a ticket and for an unknown code. */
  person: { name: string; post: string } | null
  /** Whether the event reached ingestion; null when a refusal sent none. */
  sent: boolean | null
  at: string
}

export type GateAnswer = { ok: true; result: GateResult } | { ok: false; code: 'NOT_ALLOWED' | 'BAD_INPUT' }

const text = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')

/** One read at the gate: the organiser, or a post that stands at a gate. Writes what the answer means and sends the entry through ingestion. */
export async function readCodeAction(input: unknown): Promise<GateAnswer> {
  const o = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const dir = o.dir === 'out' ? 'out' : o.dir === 'in' ? 'in' : null
  if (!dir) return { ok: false, code: 'BAD_INPUT' }
  const req = { code: plain(text(o.code, 80)), gate: text(o.gate, 64), zone: text(o.zone, 64), dir } as const
  return withStore(async (store) => {
    const now = new Date()
    if (!canView(store, await currentAccess(), { page: 'poarta' }, now)) return { ok: false, code: 'NOT_ALLOWED' } as const
    const { verdict, ingested } = await scanAtGate(store, getEventSink(), req, now)
    const accId = 'accreditation_id' in verdict ? verdict.accreditation_id : null
    const acc = accId ? accreditationsOf(oameniState(store)).find((a) => a.id === accId) : undefined
    const who = acc ? oameniState(store).people.find((p) => p.id === acc.person_id) : undefined
    const person = acc && verdict.kind === 'staff' ? (acc.frontrow ? { name: acc.frontrow.fan_name, post: FRONTROW_POST } : who ? { name: who.name, post: store.posts.get(acc.post_id)?.title ?? acc.post_id } : null) : null
    revalidatePath('/consola/acreditari')
    return {
      ok: true,
      result: {
        allowed: verdict.ok,
        kind: verdict.kind,
        reason: verdict.ok ? null : verdict.reason,
        type: verdict.ok ? (verdict.kind === 'staff' ? verdict.type : null) : verdict.type,
        dir,
        gate: store.workPoints.get(req.gate)?.display_name ?? req.gate,
        zone: zoneNameOf(store, req.zone),
        person,
        source: acc?.frontrow && verdict.kind === 'staff' ? ('frontrow' as const) : null,
        sent: ingested,
        at: now.toISOString(),
      },
    } as const
  })
}
