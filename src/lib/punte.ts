import { passwordMatches } from './gate'

/**
 * The key of the session bridge of „Mesajul artistului”. The two bridge routes are reached by a script on the owner's Mac, which has no password
 * cookie and no role: this key, sent as `Authorization: Bearer <key>`, is its only credential, and it opens those two routes and nothing else.
 */
export interface BridgeEnv {
  SCENA_BRIDGE_KEY?: string
}

/** A key shorter than this could be guessed, so it counts as no key at all. */
export const BRIDGE_KEY_MIN = 16

/** The configured key, or the empty string when the bridge is off (the variable is missing, empty or too short to be a secret). */
export function bridgeKeyOf(env: BridgeEnv): string {
  const key = (env.SCENA_BRIDGE_KEY ?? '').trim()
  return key.length >= BRIDGE_KEY_MIN ? key : ''
}

export const bridgeConfigured = (env: BridgeEnv): boolean => bridgeKeyOf(env) !== ''

/**
 * Whether a request may use the bridge. `off`: no key is configured, the routes do not exist for anybody. `denied`: no header, another scheme or a
 * wrong key. The comparison hashes both sides first and never stops at the first difference, so it tells nothing about the key or its length.
 */
export async function bridgeAuth(authorization: string | null | undefined, env: BridgeEnv): Promise<'off' | 'denied' | 'ok'> {
  const key = bridgeKeyOf(env)
  if (key === '') return 'off'
  const match = /^Bearer (.+)$/.exec(authorization ?? '')
  // a missing header is compared too, against a value no header can be, so both refusals take the same road
  const same = await passwordMatches(key, match ? match[1] : '\u0000', key)
  return match && same ? 'ok' : 'denied'
}
