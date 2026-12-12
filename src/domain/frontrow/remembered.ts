import { sign, signatureOk } from '../acces/crypto'
import type { Fan, FrontrowState } from './state'

/**
 * The fan this browser entered as, kept in a signed cookie of its own that outlives the role session (a buyer who signs in replaces the role session, and this is how
 * the profile they had is still known, so the link can be offered once). `<fan id>.<first 12 hex of the code's hash>.<expiry>.<hmac>`.
 * The piece of the hash ties the cookie to this very profile: after a reset the same id belongs to somebody else, and the cookie then names nobody.
 * It only says who this browser was; linking still needs the signed-in client, and writes nothing until they press the button.
 */
export const REMEMBERED_TTL_SECONDS = 30 * 24 * 60 * 60

const tagOf = (fan: Pick<Fan, 'codeHash'>): string => fan.codeHash.slice(0, 12)
const signed = (secret: string, head: string): Promise<string> => sign(secret, `frontrow-fan|${head}`)

export async function signRemembered(secret: string, fan: Pick<Fan, 'id' | 'codeHash'>, nowSeconds: number): Promise<string> {
  const head = `${fan.id}.${tagOf(fan)}.${nowSeconds + REMEMBERED_TTL_SECONDS}`
  return `${head}.${await signed(secret, head)}`
}

/** The unbound profile the cookie names, or null when the cookie is missing, forged, expired, names a profile that is not there (or changed), or that is already tied to an account. */
export async function verifyRemembered(secret: string, value: string | undefined, state: FrontrowState, nowSeconds: number): Promise<Fan | null> {
  const parts = (value ?? '').split('.')
  if (parts.length !== 4) return null
  const [id, tag, expiry, given] = parts
  const e = Number(expiry)
  if (!Number.isSafeInteger(e) || e <= nowSeconds) return null
  if (!(await signatureOk(secret, `frontrow-fan|${id}.${tag}.${expiry}`, given))) return null
  const fan = state.fans.find((f) => f.id === id)
  if (!fan || fan.codeHash === '' || tagOf(fan) !== tag) return null
  return state.bindings.some((b) => b.fanId === fan.id) ? null : fan
}
