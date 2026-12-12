import { isRole, type Role } from './roles'
import { fromBase64Url, sign, signatureOk, toBase64Url } from './crypto'

/** A QR code is good for this long after the `/qr` page was drawn. */
export const ENTRY_TTL_SECONDS = 6 * 60 * 60
/** A role session lasts half a day. */
export const ROLE_SESSION_SECONDS = 12 * 60 * 60
export const ROLE_COOKIE = 'scena_rol'

/** What a role carries besides its name: the act for an artist, the buyer for a client who already has one, `-` otherwise. */
export interface RoleClaim {
  role: Role
  sub: string
}

const NONE = '-'
const SUB = /^[A-Za-z0-9_-]{1,200}$/

export const clientSub = (email: string): string => toBase64Url(new TextEncoder().encode(email.trim().toLowerCase()))

/** The buyer's e-mail inside a client session, or null when the session has no buyer yet. */
export function buyerOf(claim: Pick<RoleClaim, 'role' | 'sub'>): string | null {
  return claim.role === 'client' && claim.sub !== NONE ? fromBase64Url(claim.sub) : null
}

/** A post id (`47a.1.1.1`) as the `sub` of a claim: its dots would clash with the dots that separate the parts of a token, so it travels as base64url. A link made on `/qr` adds its id after a `|`, so one link can be revoked. */
export const postSub = (postId: string, linkId?: string): string => toBase64Url(new TextEncoder().encode(linkId ? `${postId}|${linkId}` : postId))

function postParts(claim: Pick<RoleClaim, 'role' | 'sub'>): string[] | null {
  if (claim.role !== 'post' || claim.sub === NONE) return null
  try {
    const text = fromBase64Url(claim.sub)
    return text ? text.split('|') : null
  } catch {
    return null
  }
}

/** The post a `post` session is bound to, or null for any other role or an unreadable value. */
export const postIdOf = (claim: Pick<RoleClaim, 'role' | 'sub'>): string | null => postParts(claim)?.[0] || null

/** The link (made on `/qr`) a post session came in through, or null for a session without one. */
export const linkIdOf = (claim: Pick<RoleClaim, 'role' | 'sub'>): string | null => postParts(claim)?.[1] || null

const parseClaim = (role: string, sub: string): RoleClaim | null => (isRole(role) && SUB.test(sub) ? { role, sub } : null)

/** `<role>.<sub>.<epoch>.<expiry in seconds>.<hmac>`: what a QR code holds. The epoch changes when the organiser asks for new codes. */
export async function signEntryToken(secret: string, claim: RoleClaim, epoch: number, expiresAtSeconds: number): Promise<string> {
  const head = `${claim.role}.${claim.sub === '' ? NONE : claim.sub}.${epoch}.${expiresAtSeconds}`
  return `${head}.${await sign(secret, `intrare|${head}`)}`
}

export async function verifyEntryToken(secret: string, token: string | undefined, nowSeconds: number): Promise<(RoleClaim & { epoch: number }) | null> {
  const parts = (token ?? '').split('.')
  if (parts.length !== 5) return null
  const [role, sub, epochText, expText, given] = parts
  const claim = parseClaim(role, sub)
  const epoch = Number(epochText)
  const expiry = Number(expText)
  if (!claim || !Number.isSafeInteger(epoch) || !Number.isSafeInteger(expiry)) return null
  if (!(await signatureOk(secret, `intrare|${role}.${sub}.${epochText}.${expText}`, given))) return null
  return expiry > nowSeconds ? { ...claim, epoch } : null
}

/** `<role>.<sub>.<expiry>.<hmac>`: the cookie a role keeps after it entered. A different message prefix from the QR code, so one cannot stand in for the other. */
export async function signRoleSession(secret: string, claim: RoleClaim, expiresAtSeconds: number): Promise<string> {
  const head = `${claim.role}.${claim.sub === '' ? NONE : claim.sub}.${expiresAtSeconds}`
  return `${head}.${await sign(secret, `rol|${head}`)}`
}

export async function verifyRoleSession(secret: string, cookie: string | undefined, nowSeconds: number): Promise<RoleClaim | null> {
  const parts = (cookie ?? '').split('.')
  if (parts.length !== 4) return null
  const [role, sub, expText, given] = parts
  const claim = parseClaim(role, sub)
  const expiry = Number(expText)
  if (!claim || !Number.isSafeInteger(expiry)) return null
  if (!(await signatureOk(secret, `rol|${role}.${sub}.${expText}`, given))) return null
  return expiry > nowSeconds ? claim : null
}
