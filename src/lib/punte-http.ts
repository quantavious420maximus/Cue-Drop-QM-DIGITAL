import type { MesajDeps } from './mesaj-artist-server'
import { bridgeQueueOp, bridgeSubmitOp } from './mesaj-artist-server'
import { bridgeAuth, type BridgeEnv } from './punte'

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } })

/** A script is a few hundred characters; a body larger than this is not one. */
const BODY_MAX_BYTES = 8_000

const REFUSAL_STATUS: Record<string, number> = { AI_OFF: 423, READ_ONLY: 423, NOT_CONNECTED: 503, NO_CONSENT: 409, NOT_APPROVED: 409 }

/** The answer for a request that may not use the bridge, or null for one that may. With no key configured the routes do not exist (404); a missing or wrong key is 401. */
async function refusal(request: Request, env: BridgeEnv): Promise<Response | null> {
  const auth = await bridgeAuth(request.headers.get('authorization'), env)
  if (auth === 'off') return json({ ok: false, code: 'NOT_FOUND' }, 404)
  if (auth === 'denied') return json({ ok: false, code: 'NEAUTORIZAT' }, 401)
  return null
}

/**
 * `GET /api/punte/mesaj`: the buyers' clips that wait for their words, for the assistant in the owner's work session. The bridge key is the only
 * credential (no cookie is read). Each entry carries what is needed to write one sentence for one person and nothing else about them.
 */
export async function handleBridgeQueue(request: Request, deps: MesajDeps, env: BridgeEnv): Promise<Response> {
  const no = await refusal(request, env)
  if (no) return no
  return json({ jobs: await bridgeQueueOp(deps) })
}

/**
 * `POST /api/punte/mesaj/<id>` with `{ "script": "..." }`: the session's words for one waiting clip. 200 when they were taken and the video service
 * was asked; 422 with the reason when they break a limit (the clip keeps waiting, so a corrected script may follow); 409 with the status the clip has
 * now when it no longer waits, or when the deadline passed; 404 for a clip that does not exist; 423 or 503 when a switch or the connection forbids
 * generating; 502 when the video service refused.
 */
export async function handleBridgeSubmit(request: Request, deps: MesajDeps, env: BridgeEnv, id: string): Promise<Response> {
  const no = await refusal(request, env)
  if (no) return no
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, code: 'NOT_FOUND' }, 404)
  if (Number(request.headers.get('content-length') ?? '0') > BODY_MAX_BYTES) return json({ ok: false, code: 'BODY_TOO_BIG' }, 413)
  let script: unknown
  try {
    const raw = await request.text()
    if (raw.length > BODY_MAX_BYTES) return json({ ok: false, code: 'BODY_TOO_BIG' }, 413)
    const body: unknown = JSON.parse(raw)
    script = typeof body === 'object' && body !== null ? (body as { script?: unknown }).script : undefined
  } catch {
    return json({ ok: false, code: 'BAD_JSON' }, 400)
  }
  const r = await bridgeSubmitOp(deps, id, script)
  if (r.ok) return json(r)
  switch (r.kind) {
    case 'not_found':
      return json({ ok: false, code: 'NOT_FOUND' }, 404)
    case 'not_awaiting':
      return json({ ok: false, code: 'NOT_AWAITING', status: r.status }, 409)
    case 'late':
      return json({ ok: false, code: r.code, status: 'awaiting_script' }, 409)
    case 'invalid':
      return json({ ok: false, code: r.code, status: 'awaiting_script' }, 422)
    case 'refused':
      return json({ ok: false, code: r.code, status: 'awaiting_script' }, REFUSAL_STATUS[r.code] ?? 409)
    case 'service':
      return json({ ok: false, code: r.code, detail: r.detail, status: r.status }, r.code === 'NOT_CONNECTED' ? 503 : 502)
  }
}
