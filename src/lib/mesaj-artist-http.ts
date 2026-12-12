import { accessFromHeaders } from './access'
import type { GateEnv } from './gate'
import { VOICE_MAX_BYTES } from '../domain/mesaj-artist/types'
import { PORTRAIT_MAX_BYTES, readVoiceOp, statusOp, uploadPortraitOp, uploadVoiceOp, voiceMimeOf, type MesajDeps } from './mesaj-artist-server'

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

const STATUS_OF: Record<string, number> = { NEAUTORIZAT: 403, READ_ONLY: 423, PORTRAIT_TOO_BIG: 413, PORTRAIT_NOT_JPEG: 415, NOT_CONNECTED: 503, HEYGEN_ERROR: 502, VOICE_TOO_BIG: 413, VOICE_BAD_TYPE: 415, NO_VOICE: 404 }

/**
 * `GET /api/mesaj-artist/status?clip=<id>`: the real status of one clip job and, when it is ready and may be played, a fresh playback address.
 * A page asks every few seconds while a clip is in work. No session, 401; a session that may not see that clip, 403 (the same answer as for a clip
 * that does not exist, so ids cannot be probed).
 */
export async function handleStatus(request: Request, deps: MesajDeps, env: GateEnv): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, deps.now())
  if (!access) return json({ ok: false, code: 'NEAUTORIZAT', detail: '' }, 401)
  const clip = new URL(request.url).searchParams.get('clip') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(clip)) return json({ ok: false, code: 'NEAUTORIZAT', detail: '' }, 403)
  const r = await statusOp(access, deps, clip)
  return json(r, r.ok ? 200 : (STATUS_OF[r.code] ?? 400))
}

/**
 * `POST /api/mesaj-artist/portret?act=<artist>`: the artist's portrait, as the raw bytes of a JPEG the browser already made small. The bytes go on
 * to the video service and are not written anywhere here; the answer says only whether it worked.
 */
export async function handlePortrait(request: Request, deps: MesajDeps, env: GateEnv): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, deps.now())
  if (!access) return json({ ok: false, code: 'NEAUTORIZAT', detail: '' }, 401)
  if (!/^image\/jpeg\b/i.test(request.headers.get('content-type') ?? '')) return json({ ok: false, code: 'PORTRAIT_NOT_JPEG', detail: '' }, 415)
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > PORTRAIT_MAX_BYTES) return json({ ok: false, code: 'PORTRAIT_TOO_BIG', detail: '' }, 413)
  const bytes = new Uint8Array(await request.arrayBuffer())
  const r = await uploadPortraitOp(access, deps, new URL(request.url).searchParams.get('act') ?? '', bytes)
  return json(r, r.ok ? 200 : (STATUS_OF[r.code] ?? 400))
}

/**
 * `POST /api/mesaj-artist/voce?act=<artist>&secunde=<n>`: the few seconds of voice the artist recorded on the page, as the raw bytes the browser's recorder
 * made. They are kept as the artist's sample for the organiser to hear and go nowhere else; the answer says only whether it worked.
 */
export async function handleVoiceUpload(request: Request, deps: MesajDeps, env: GateEnv): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, deps.now())
  if (!access) return json({ ok: false, code: 'NEAUTORIZAT', detail: '' }, 401)
  const mime = voiceMimeOf(request.headers.get('content-type'))
  if (mime === '') return json({ ok: false, code: 'VOICE_BAD_TYPE', detail: '' }, 415)
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > VOICE_MAX_BYTES) return json({ ok: false, code: 'VOICE_TOO_BIG', detail: '' }, 413)
  const url = new URL(request.url)
  const bytes = new Uint8Array(await request.arrayBuffer())
  const r = await uploadVoiceOp(access, deps, url.searchParams.get('act') ?? '', { bytes, mime, seconds: Number(url.searchParams.get('secunde') ?? '0') })
  return json(r, r.ok ? 200 : (STATUS_OF[r.code] ?? 400))
}

/** `GET /api/mesaj-artist/voce?act=<artist>`: the recording, for the artist of that page, the organiser and the owner. Never cached. */
export async function handleVoiceRead(request: Request, deps: MesajDeps, env: GateEnv): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, deps.now())
  if (!access) return json({ ok: false, code: 'NEAUTORIZAT', detail: '' }, 401)
  const r = await readVoiceOp(access, deps, new URL(request.url).searchParams.get('act') ?? '')
  if (!r.ok) return json(r, STATUS_OF[r.code] ?? 400)
  return new Response(r.bytes as BodyInit, { status: 200, headers: { 'Content-Type': r.mime, 'Content-Length': String(r.bytes.length), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}
