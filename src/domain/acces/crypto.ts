/** Web Crypto only, so the same code runs in the proxy, in routes and in tests. */
const enc = new TextEncoder()

export async function hmac(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

export const toBase64Url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

export function fromBase64Url(text: string): string | null {
  try {
    const padded = text.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
    return new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

/** Compares without stopping at the first difference. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}

export async function sign(secret: string, message: string): Promise<string> {
  return toBase64Url(await hmac(secret, message))
}

export async function signatureOk(secret: string, message: string, given: string): Promise<boolean> {
  return sameBytes(enc.encode(await sign(secret, message)), enc.encode(given))
}
