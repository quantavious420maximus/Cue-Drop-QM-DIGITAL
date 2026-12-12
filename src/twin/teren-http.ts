import { devKeyOf } from '../domain/ingest/producers'
import { noteCheckin, planCheckin } from '../domain/teren/checkin'
import type { Result } from '../domain/structura/types'
import { handleIngest } from './ingest-http'
import { withStore } from './request'

/** The producer a phone check-in is sent as. */
export const TEREN_ID = 'teren'
/** A fixed, non-routable address for the in-process call to the ingest handler. It is never fetched, and nothing of the caller's request decides it. */
const INGEST_ADDRESS = 'http://scena.invalid/api/ingest/events'

/** The raw key of the `teren` producer, held on the server only (`SCENA_TEREN_KEY`). Outside production a development key is used when none is set. */
export function terenKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = (env.SCENA_TEREN_KEY ?? '').trim()
  if (key !== '') return key
  return env.NODE_ENV === 'production' ? null : devKeyOf(TEREN_ID)
}

/**
 * „Sunt la post”: a `staff_checkin` of the post bound to the session, sent through the real ingest handler in this process with the server's
 * key. The post and the place come from the session and the store, never from the browser. Returns the place on success.
 */
export async function checkInPost(postId: string, now: Date = new Date(), env: Record<string, string | undefined> = process.env): Promise<Result<{ place: string }>> {
  const key = terenKey(env)
  if (key === null) return { ok: false, errors: [{ code: 'NOT_CONFIGURED', message: 'Pontajul nu este configurat (SCENA_TEREN_KEY lipsește).' }] }
  const plan = await withStore((s) => planCheckin(s, postId, now))
  if (!plan.ok) return plan
  const event = { id: `teren-${postId}-${now.getTime()}`, source: TEREN_ID, ts: now.toISOString(), kind: 'staff_checkin', post: postId, place: plan.value.place }
  let accepted = 0
  try {
    const res = await handleIngest(new Request(INGEST_ADDRESS, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, 'x-scena-producer': TEREN_ID }, body: JSON.stringify({ events: [event] }) }))
    const body = (await res.json().catch(() => null)) as { accepted?: number; duplicates?: number } | null
    if (!res.ok) return { ok: false, errors: [{ code: 'INGEST', message: 'Pontajul nu a putut fi trimis. Încearcă din nou.' }] }
    accepted = (body?.accepted ?? 0) + (body?.duplicates ?? 0)
  } catch {
    return { ok: false, errors: [{ code: 'INGEST', message: 'Pontajul nu a putut fi trimis. Încearcă din nou.' }] }
  }
  if (accepted === 0) return { ok: false, errors: [{ code: 'REJECTED', message: 'Pontajul a fost respins.' }] }
  await withStore((s) => noteCheckin(s, postId, plan.value.place, now))
  return { ok: true, value: { place: plan.value.place } }
}
