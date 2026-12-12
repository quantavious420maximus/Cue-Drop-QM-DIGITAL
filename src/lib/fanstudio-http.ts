import { accessFromHeaders } from './access'
import type { GateEnv } from './gate'
import type { Store, StoreRun } from '../domain/store'
import { memberActorOf } from '../domain/frontrow/binding'
import { readState } from '../domain/frontrow/store'
import { studioTeamActor } from '../domain/fanstudio/actor'
import { readSettings } from '../domain/fanstudio/quota'
import { blobKeyFor, checkCampaign, checkFile, getSubmission, mayDownload, MAX_BYTES, submitResult } from '../domain/fanstudio/submissions'
import { TEMPLATES } from '../domain/fanstudio/templates'
import { isTemplateId, MIMES, type Mime } from '../domain/fanstudio/types'
import { verifyBlobToken, type BlobStore, type MemoryBlobStore } from './studio-blob'

const HEADERS = { 'Cache-Control': 'no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS })
const refuse = (code: string, message: string, status = 422) => json({ code, message }, status)
const READ_SECONDS = 5 * 60

interface UploadBody {
  campaignId: string
  templateId: string
  bytes: number
  seconds: number
  mime: string
  requestId: string
}

function readBody(raw: unknown): UploadBody | null {
  if (typeof raw !== 'object' || raw === null) return null
  const b = raw as Record<string, unknown>
  if (typeof b.campaignId !== 'string' || typeof b.templateId !== 'string' || typeof b.mime !== 'string' || typeof b.requestId !== 'string') return null
  if (typeof b.bytes !== 'number' || typeof b.seconds !== 'number') return null
  return { campaignId: b.campaignId, templateId: b.templateId, bytes: b.bytes, seconds: b.seconds, mime: b.mime, requestId: b.requestId }
}

/**
 * `POST /api/studio/upload`: a fan asks where to upload one finished clip (`{ key, upload }`); after the PUT the same body with `?done=1`
 * records the submission, waiting for the team's approval. Every check runs on the server, both times.
 */
export async function handleUpload(request: Request, run: StoreRun, blobs: BlobStore, env: GateEnv, now: Date): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, now)
  if (!access) return json({ error: 'Neautorizat.' }, 401)
  const claim = access.kind === 'role' ? access.claim : null
  const member = claim ? await run((store: Store) => memberActorOf(readState(store), claim)) : null
  if (!member?.fanId) return json({ error: 'Doar un fan din Frontrow poate trimite clipuri.' }, 403)
  const fanId = member.fanId
  let body: UploadBody | null
  try {
    body = readBody(await request.json())
  } catch {
    body = null
  }
  if (!body || !/^[\w-]{1,64}$/.test(body.requestId)) return refuse('BAD_INPUT', 'Trimiterea nu e validă.', 400)
  const file = checkFile({ bytes: body.bytes, seconds: body.seconds, mime: body.mime as Mime })
  if (file) return refuse(file.code, file.message)
  if (!isTemplateId(body.templateId) || TEMPLATES[body.templateId].audience !== 'fan') return refuse('TEMPLATE_NOT_ALLOWED', 'Șablonul acesta nu e pentru fani.')
  const templateId = body.templateId
  const mime = body.mime as Mime
  const key = blobKeyFor(body.campaignId, fanId, body.requestId, mime)
  const done = new URL(request.url).searchParams.get('done') === '1'
  if (!done) {
    const checked = await run((store: Store) => {
      if (!readSettings(store).fanTemplates.includes(templateId)) return { code: 'TEMPLATE_NOT_ALLOWED', message: 'Organizatorul a oprit acest șablon.' }
      return checkCampaign(store, fanId, body.campaignId)
    })
    if (checked) return refuse(checked.code, checked.message)
    // a retry after the file already arrived skips the upload (a second PUT to the same key would be refused)
    if (await blobs.exists(key)) return json({ key, upload: null })
    return json({ key, upload: await blobs.signUpload(key, body.bytes, mime) })
  }
  const stored = await blobs.info(key)
  if (!stored) return refuse('NOT_UPLOADED', 'Clipul nu a ajuns încă. Încearcă din nou.', 409)
  // the file that really arrived, not what the browser said: same size, same type, within the limits
  if (stored.bytes !== body.bytes || stored.bytes > MAX_BYTES || stored.mime.split(';')[0].trim() !== mime) {
    await blobs.remove(key).catch(() => {})
    return refuse('FILE_MISMATCH', 'Fișierul primit nu e cel trimis. Fă clipul din nou.')
  }
  const result = await run((store: Store) => submitResult(store, { fanId, campaignId: body.campaignId, templateId, blobKey: key, bytes: body.bytes, seconds: body.seconds, mime, requestId: body.requestId }, now))
  if (!result.ok) return refuse(result.errors[0].code, result.errors[0].message)
  return json({ submission: result.value })
}

/** `GET /api/studio/download/[id]`: a short-lived address of the file, for the team always and for its fan only once approved. */
export async function handleDownload(request: Request, id: string, read: () => Promise<Store>, blobs: BlobStore, env: GateEnv, now: Date): Promise<Response> {
  const access = await accessFromHeaders(request.headers.get('cookie'), env, now)
  if (!access) return json({ error: 'Neautorizat.' }, 401)
  const team = studioTeamActor(access) !== null
  const store = await read()
  const fanId = access.kind === 'role' ? (memberActorOf(readState(store), access.claim)?.fanId ?? null) : null
  const sub = getSubmission(store, id)
  if (!sub || !mayDownload(sub, fanId, team)) return json({ error: 'Nu poți descărca acest clip.' }, 403)
  return new Response(null, { status: 302, headers: { ...HEADERS, location: await blobs.signRead(sub.blobKey, READ_SECONDS) } })
}

/** `/api/studio/blob/[key]`: the memory store's own upload and read, each only with its signed address. Unused when Supabase serves. */
export async function handleBlob(request: Request, key: string, blobs: BlobStore, secret: string, now: Date): Promise<Response> {
  if (blobs.kind !== 'memorie') return json({ error: 'Nu aici.' }, 404)
  const mem = blobs as MemoryBlobStore
  const params = new URL(request.url).searchParams
  if (request.method === 'PUT') {
    if (!(await verifyBlobToken(secret, key, 'PUT', params, now))) return json({ error: 'Adresă nevalidă.' }, 403)
    const type = (request.headers.get('content-type') ?? '').split(';')[0].trim() as Mime
    if (!MIMES.includes(type)) return json({ error: 'Tip nevalid.' }, 415)
    const declared = Number(request.headers.get('content-length') ?? '0')
    if (declared > MAX_BYTES) return json({ error: 'Prea mare.' }, 413)
    const bytes = new Uint8Array(await request.arrayBuffer())
    if (bytes.length === 0 || bytes.length > MAX_BYTES) return json({ error: 'Prea mare.' }, 413)
    mem.put(key, bytes, type)
    return json({ ok: true })
  }
  if (!(await verifyBlobToken(secret, key, 'GET', params, now))) return json({ error: 'Adresă nevalidă.' }, 403)
  const file = mem.get(key)
  if (!file) return json({ error: 'Nu există.' }, 404)
  return new Response(new Blob([file.bytes as Uint8Array<ArrayBuffer>]), { headers: { ...HEADERS, 'content-type': file.mime, 'content-disposition': `attachment; filename="${key.split('/').pop()}"` } })
}
