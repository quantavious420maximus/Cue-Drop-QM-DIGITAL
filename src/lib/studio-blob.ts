/**
 * Where the clips fans send for approval live. Only a submitted file leaves the phone; drafts stay on the device.
 * Online: Supabase Storage (bucket `studio`, private), reached with signed addresses so the browser uploads straight there
 * (a Vercel function takes at most 4.5 MB per request). Locally, in the tests and with `SCENA_PERSIST=0`: this process's memory,
 * served by `/api/studio/blob/[key]` with an HMAC-signed address. The service key never leaves the server.
 */

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export interface SignedUpload {
  url: string
  method: 'PUT'
  headers: Record<string, string>
}

export interface BlobStore {
  kind: 'supabase' | 'memorie'
  signUpload(key: string, bytes: number, mime: string): Promise<SignedUpload>
  signRead(key: string, seconds: number): Promise<string>
  exists(key: string): Promise<boolean>
  /** The real size and type of a stored file, whatever the browser declared; null when there is none. */
  info(key: string): Promise<{ bytes: number; mime: string } | null>
  /** Throws when the file could not be deleted, so the clean-up tries again. */
  remove(key: string): Promise<void>
  /** The server writes a file itself (Creație's gallery copies a result from the GPU); replaces one with the same key. Throws when refused. */
  upload(key: string, bytes: Uint8Array, mime: string): Promise<void>
}

export interface MemoryBlobStore extends BlobStore {
  kind: 'memorie'
  put(key: string, bytes: Uint8Array, mime: string): void
  get(key: string): { bytes: Uint8Array; mime: string } | undefined
}

export interface BlobEnv {
  SCENA_PERSIST?: string
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  SCENA_SESSION_SECRET?: string
}

const BUCKET = 'studio'
/** The same limits as `checkFile` in domain/fanstudio/submissions (kept literal here: this module has no domain import). */
const MAX_FILE_BYTES = 40 * 1024 * 1024
const FILE_TYPES = ['video/mp4', 'video/webm']
const UPLOAD_SECONDS = 15 * 60
const enc = new TextEncoder()

async function hmac(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('')
}

const blobPath = (key: string) => `/api/studio/blob/${encodeURIComponent(key)}`

async function signedAddress(secret: string, key: string, method: 'PUT' | 'GET', exp: number): Promise<string> {
  const t = await hmac(secret, `${method}\n${key}\n${exp}`)
  return `${blobPath(key)}?e=${exp}&t=${t}`
}

/** Whether the address carries a valid, unexpired signature for exactly this key and method. */
export async function verifyBlobToken(secret: string, key: string, method: 'PUT' | 'GET', params: URLSearchParams, now: Date): Promise<boolean> {
  const exp = Number(params.get('e'))
  const t = params.get('t') ?? ''
  if (!Number.isInteger(exp) || exp < Math.floor(now.getTime() / 1000) || !/^[0-9a-f]{64}$/.test(t)) return false
  const want = await hmac(secret, `${method}\n${key}\n${exp}`)
  let diff = 0
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ t.charCodeAt(i)
  return diff === 0
}

export function memoryBlobStore(secret: string, clock: () => Date = () => new Date()): MemoryBlobStore {
  const files = new Map<string, { bytes: Uint8Array; mime: string }>()
  const exp = (seconds: number) => Math.floor(clock().getTime() / 1000) + seconds
  return {
    kind: 'memorie',
    async signUpload(key, _bytes, mime) {
      return { url: await signedAddress(secret, key, 'PUT', exp(UPLOAD_SECONDS)), method: 'PUT', headers: { 'content-type': mime } }
    },
    signRead: async (key, seconds) => signedAddress(secret, key, 'GET', exp(seconds)),
    exists: async (key) => files.has(key),
    info: async (key) => {
      const f = files.get(key)
      return f ? { bytes: f.bytes.length, mime: f.mime } : null
    },
    remove: async (key) => void files.delete(key),
    upload: async (key, bytes, mime) => void files.set(key, { bytes, mime }),
    put: (key, bytes, mime) => void files.set(key, { bytes, mime }),
    get: (key) => files.get(key),
  }
}

/** A private bucket and what it accepts: `studio` (the fans' clips, the default) or `creatie` (the gallery of Creație). */
export interface BucketRules {
  bucket: string
  maxBytes: number
  types: string[]
}
const STUDIO_BUCKET: BucketRules = { bucket: BUCKET, maxBytes: MAX_FILE_BYTES, types: FILE_TYPES }
/** What Creație's tools make: pictures, clips and sound, up to 50 MB a file (Supabase's limit per file on the base plan). */
export const CREATIE_BUCKET: BucketRules = {
  bucket: 'creatie',
  maxBytes: 50 * 1024 * 1024,
  types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'audio/webm'],
}

export function supabaseBlobStore(baseUrl: string, serviceKey: string, fetchImpl: FetchLike = fetch, rules: BucketRules = STUDIO_BUCKET): BlobStore {
  const BUCKET = rules.bucket
  const root = `${baseUrl.replace(/\/+$/, '')}/storage/v1`
  const headers = { authorization: `Bearer ${serviceKey}`, apikey: serviceKey, 'content-type': 'application/json' }
  const path = (key: string) => key.split('/').map(encodeURIComponent).join('/')
  let bucketReady = false
  // a JWT key that is not service_role (the public anon key put in by mistake) can create nothing: say so before anything is sent
  const role = jwtRole(serviceKey)
  const ensureBucket = async () => {
    if (role && role !== 'service_role') throw new Error(`Cheia SUPABASE_SERVICE_ROLE_KEY are rolul „${role}”, nu „service_role”: stocarea refuză fișierele. Pune cheia service_role din Supabase (Settings, API).`)
    if (bucketReady) return
    // the bucket itself refuses a file over the limit or of another type: the signed upload cannot be used to send anything else
    const r = await fetchImpl(`${root}/bucket`, { method: 'POST', headers, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: rules.maxBytes, allowed_mime_types: rules.types }) })
    if (r.ok || r.status === 409) { bucketReady = true; return }
    const message = await storageMessage(r)
    // Supabase answers an existing bucket with 400 "already exists"; any other refusal is a real one
    if (/already exists/i.test(message)) { bucketReady = true; return }
    throw new Error(`Storage bucket: ${r.status} ${message}`.trim())
  }
  return {
    kind: 'supabase',
    async signUpload(key, _bytes, mime) {
      await ensureBucket()
      const r = await fetchImpl(`${root}/object/upload/sign/${BUCKET}/${path(key)}`, { method: 'POST', headers, body: '{}' })
      if (!r.ok) throw new Error(`Storage upload sign: ${r.status}`)
      const { url } = (await r.json()) as { url: string }
      return { url: `${root}${url}`, method: 'PUT', headers: { 'content-type': mime } }
    },
    async signRead(key, seconds) {
      const r = await fetchImpl(`${root}/object/sign/${BUCKET}/${path(key)}`, { method: 'POST', headers, body: JSON.stringify({ expiresIn: seconds }) })
      if (!r.ok) throw new Error(`Storage read sign: ${r.status}`)
      const { signedURL } = (await r.json()) as { signedURL: string }
      return `${root}${signedURL}`
    },
    async exists(key) {
      return (await this.info(key)) !== null
    },
    async info(key) {
      const r = await fetchImpl(`${root}/object/info/${BUCKET}/${path(key)}`, { method: 'GET', headers })
      if (!r.ok) return null
      const j = (await r.json()) as { size?: number; content_type?: string; metadata?: { size?: number; mimetype?: string } }
      const bytes = Number(j.size ?? j.metadata?.size)
      const mime = String(j.content_type ?? j.metadata?.mimetype ?? '')
      return Number.isFinite(bytes) ? { bytes, mime } : null
    },
    async remove(key) {
      const r = await fetchImpl(`${root}/object/${BUCKET}`, { method: 'DELETE', headers, body: JSON.stringify({ prefixes: [key] }) })
      if (!r.ok) throw new Error(`Storage delete: ${r.status}`)
    },
    async upload(key, bytes, mime) {
      if (bytes.length > rules.maxBytes) throw new Error(`Fișierul are ${Math.ceil(bytes.length / 1048576)} MB, peste limita de ${Math.floor(rules.maxBytes / 1048576)} MB.`)
      await ensureBucket()
      const r = await fetchImpl(`${root}/object/${BUCKET}/${path(key)}`, {
        method: 'POST', headers: { authorization: headers.authorization, apikey: serviceKey, 'content-type': mime, 'x-upsert': 'true' }, body: bytes as BodyInit,
      })
      if (!r.ok) throw new Error(`Storage upload: ${r.status} ${await storageMessage(r)}`.trim())
    },
  }
}

/** The role inside a Supabase JWT key, or null when the key is not a JWT (the newer secret keys). */
function jwtRole(key: string): string | null {
  const part = key.split('.')[1]
  if (!part || key.split('.').length !== 3) return null
  try {
    return String((JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as { role?: unknown }).role ?? '') || null
  } catch {
    return null
  }
}

/** Storage's own words for a refusal (its JSON `message`), never more than a line. */
async function storageMessage(r: Response): Promise<string> {
  const text = await r.text().catch(() => '')
  try {
    return String((JSON.parse(text) as { message?: unknown }).message ?? '').slice(0, 160)
  } catch {
    return text.slice(0, 160)
  }
}

let processSecret: string | null = null
const secretOf = (env: BlobEnv) => {
  const s = (env.SCENA_SESSION_SECRET ?? '').trim()
  if (s.length >= 16) return s
  processSecret ??= crypto.randomUUID() + crypto.randomUUID()
  return processSecret
}

export function blobStoreFrom(env: BlobEnv, fetchImpl?: FetchLike): BlobStore {
  const url = (env.SUPABASE_URL ?? '').trim()
  const key = (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  if (env.SCENA_PERSIST !== '0' && url !== '' && key !== '') return supabaseBlobStore(url, key, fetchImpl)
  return memoryBlobStore(secretOf(env))
}

/** Creație's gallery: its own bucket online; in memory, the one shared memory store (served by `/api/studio/blob`). */
export function creatieBlobStore(env: BlobEnv, fetchImpl?: FetchLike): BlobStore {
  const url = (env.SUPABASE_URL ?? '').trim()
  const key = (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  if (env.SCENA_PERSIST !== '0' && url !== '' && key !== '') return supabaseBlobStore(url, key, fetchImpl, CREATIE_BUCKET)
  return processBlobStore(env).store
}

let shared: { store: BlobStore; secret: string } | null = null
/** The one blob store of this process (the memory one must be shared between the routes). */
export function processBlobStore(env: BlobEnv): { store: BlobStore; secret: string } {
  shared ??= { store: blobStoreFrom(env), secret: secretOf(env) }
  return shared
}
