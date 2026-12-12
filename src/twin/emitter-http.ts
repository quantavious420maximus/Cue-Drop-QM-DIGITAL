import { allows, NOT_AUTHORIZED } from '../domain/acces/access'
import { IDLE_EMITTER, ingestConfig, writeEmitter, type EmitterState } from '../domain/ingest/config'
import { controlState } from '../domain/control/state'
import { EMITTER_ID, generateWindow, startCursor } from '../domain/ingest/emitter'
import { MAX_BATCH } from '../domain/ingest/events'
import { devKeyOf } from '../domain/ingest/producers'
import { standInTicketingEvents } from '../domain/platform/stand-in-events'
import { isOn } from '../domain/ops/switches'
import { translate } from '../lib/i18n'
import { accessFromHeaders } from '../lib/access'
import { handleIngest } from './ingest-http'
import { withStore } from './request'

/** A fixed, non-routable address for the in-process call to the ingest handler. It is never fetched. */
const INGEST_ADDRESS = 'http://scena.invalid/api/ingest/events'

const JSON_HEADERS = { 'Cache-Control': 'no-store' }

/** The raw key of the demo producer, held on the server only. Outside production a development key is used when none is set. */
export function emitterKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = (env.SCENA_EMITTER_KEY ?? '').trim()
  if (key !== '') return key
  return env.NODE_ENV === 'production' ? null : devKeyOf(EMITTER_ID)
}

const view = (e: EmitterState) => ({ running: e.running, started_at: e.started_at, last_tick_at: e.last_tick_at, sent_total: e.sent_total, last_error: e.last_error, cursor: e.cursor_ms > 0 ? new Date(e.cursor_ms).toISOString() : null })

type Action = 'status' | 'start' | 'stop' | 'tick'

/**
 * The director's route for the demo emitter: `POST /api/regie/emitator` with `{ "action": "start" | "stop" | "tick" | "status" }`. Behind the password
 * gate and open to the owner and the organiser only. There are no timers on a serverless host: the /regie page calls `tick` on its own beat
 * while the emitter runs, and each tick turns the simulation since the last one into events and POSTs them to the real ingest endpoint with
 * the producer's key, exactly as a gate or a terminal would. It is the one writer of the feed; the 3-second poll of the screens writes nothing.
 */
export async function handleEmitter(request: Request): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), process.env, new Date())
  if (!access) return Response.json({ error: { code: 'unauthorized', message: 'Neautorizat. Intră mai întâi cu parola.' } }, { status: 401, headers: JSON_HEADERS })
  if (!allows(access, 'organizator')) return Response.json({ error: { code: 'forbidden', message: NOT_AUTHORIZED.message } }, { status: 403, headers: JSON_HEADERS })
  let action: Action = 'status'
  try {
    const body = (await request.json()) as { action?: unknown }
    if (body.action === 'start' || body.action === 'stop' || body.action === 'tick' || body.action === 'status') action = body.action
    else return Response.json({ error: { code: 'bad_action', message: 'Acțiunea poate fi start, stop, tick sau status.' } }, { status: 400, headers: JSON_HEADERS })
  } catch {
    return Response.json({ error: { code: 'bad_json', message: 'Corpul nu este JSON valid.' } }, { status: 400, headers: JSON_HEADERS })
  }
  const now = new Date()
  // the owner's switch „no event emitter”: nothing is sent and nothing can be started, until it is turned off
  const switchedOff = () => Response.json({ ok: false, error: { code: 'switched_off', message: translate('ro', 'ops.emitter.off') }, emitter: view(IDLE_EMITTER) }, { status: 409, headers: JSON_HEADERS })
  if (action === 'status') return Response.json({ ok: true, emitter: view(await withStore((s) => ingestConfig(s).emitter)) }, { headers: JSON_HEADERS })
  if (action === 'stop') return Response.json({ ok: true, emitter: view(await withStore((s) => writeEmitter(s, { running: false }).emitter)) }, { headers: JSON_HEADERS })
  if (action === 'start') {
    // a start is a new epoch of the demo: what an earlier run sent (under an earlier clock, or the same) no longer counts on any screen
    const started = await withStore((s) => (isOn(s, 'emitter_off') ? null : writeEmitter(s, { running: true, cursor_ms: startCursor(s, now), started_at: now.toISOString(), last_tick_at: null, sent_total: 0, last_error: null, epoch: ingestConfig(s).emitter.epoch + 1, clock_offset_min: controlState(s).clock_offset_min }, now).emitter))
    if (!started) return switchedOff()
    return Response.json({ ok: true, emitter: view(started) }, { headers: JSON_HEADERS })
  }

  // tick: the window since the cursor, sent through the endpoint, and only then the cursor moves
  const key = emitterKey()
  if (key === null) return Response.json({ error: { code: 'not_configured', message: 'Emițătorul nu este configurat (SCENA_EMITTER_KEY lipsește).' } }, { status: 503, headers: JSON_HEADERS })
  const plan = await withStore((s) => {
    if (isOn(s, 'emitter_off')) return 'off' as const
    let cfg = ingestConfig(s).emitter
    if (!cfg.running) return null
    // the demo clock moved since this epoch began: the period being simulated is another one, so a new epoch begins (the old events stop counting)
    if (cfg.clock_offset_min !== controlState(s).clock_offset_min) cfg = writeEmitter(s, { epoch: cfg.epoch + 1, clock_offset_min: controlState(s).clock_offset_min, cursor_ms: startCursor(s, now), last_error: null }, now).emitter
    // a cursor in the future would stall the emitter for good: bring it back and say so
    if (cfg.cursor_ms > now.getTime()) cfg = writeEmitter(s, {}, now).emitter
    // the stand-in shop's orders and tickets the mirror has not heard of yet go with the tick, through the same endpoint (read here, sent below)
    return { cfg, ...generateWindow(s, now, cfg.cursor_ms, { epoch: cfg.epoch }), shop: standInTicketingEvents(s, now) }
  })
  if (plan === 'off') return switchedOff()
  if (!plan) return Response.json({ ok: false, error: { code: 'not_running', message: 'Emițătorul nu este pornit.' }, emitter: view(IDLE_EMITTER) }, { status: 409, headers: JSON_HEADERS })
  // The batch goes through the real ingest handler in this process, never over the network: the address is fixed and nothing of the
  // caller's request (host, scheme, path) decides where the producer key is sent.
  const target = INGEST_ADDRESS
  let accepted = 0
  let duplicates = 0
  let rejected = 0
  let failure: string | null = null
  for (let i = 0; i < plan.events.length && failure === null; i += MAX_BATCH) {
    try {
      const res = await handleIngest(
        new Request(target, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, 'x-scena-producer': EMITTER_ID },
          body: JSON.stringify({ events: plan.events.slice(i, i + MAX_BATCH) }),
        }),
      )
      const body = (await res.json().catch(() => null)) as { accepted?: number; duplicates?: number; rejected?: number; error?: { code?: string } } | null
      if (!res.ok) failure = `Endpointul a răspuns ${res.status}${body?.error?.code ? ` (${body.error.code})` : ''}.`
      else {
        accepted += body?.accepted ?? 0
        duplicates += body?.duplicates ?? 0
        rejected += body?.rejected ?? 0
      }
    } catch {
      failure = 'Endpointul de evenimente nu a răspuns.'
    }
  }
  // the shop's own orders and tickets, as the events the real platform would send (`source: demo-emitter` says they come from the stand-in); not counted in `sent_total`
  let shopAccepted = 0
  let shopRejected = 0
  for (let i = 0; i < plan.shop.length && failure === null; i += MAX_BATCH) {
    try {
      const res = await handleIngest(new Request(target, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, 'x-scena-producer': EMITTER_ID }, body: JSON.stringify({ events: plan.shop.slice(i, i + MAX_BATCH) }) }))
      const body = (await res.json().catch(() => null)) as { accepted?: number; rejected?: number; error?: { code?: string } } | null
      if (!res.ok) failure = `Endpointul a răspuns ${res.status}${body?.error?.code ? ` (${body.error.code})` : ''}.`
      else {
        shopAccepted += body?.accepted ?? 0
        shopRejected += body?.rejected ?? 0
      }
    } catch {
      failure = 'Endpointul de evenimente nu a răspuns.'
    }
  }
  rejected += shopRejected
  const state = await withStore((s) => {
    const cur = ingestConfig(s).emitter
    return writeEmitter(s, failure ? { last_error: failure, last_tick_at: now.toISOString() } : { cursor_ms: Math.max(cur.cursor_ms, plan.coveredUntilMs), last_tick_at: now.toISOString(), sent_total: cur.sent_total + accepted, last_error: rejected > 0 ? `${rejected} evenimente respinse de endpoint.` : (plan.cfg.last_error?.startsWith('Cursorul') ? plan.cfg.last_error : null) }, now).emitter
  })
  return Response.json({ ok: failure === null, sent: plan.events.length, shop_accepted: shopAccepted, active: plan.active, accepted, duplicates, rejected, more: plan.more, emitter: view(state) }, { status: failure ? 502 : 200, headers: JSON_HEADERS })
}
