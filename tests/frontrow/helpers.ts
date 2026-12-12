import { buildSeed } from '../../src/domain/frontrow/seed'
import type { Actor, FrontrowState } from '../../src/domain/frontrow/state'

export const NOW = new Date('2026-12-01T10:00:00.000Z')
export const ORG: Actor = { role: 'organizator' }
export const fanActor = (fanId: string): Actor => ({ role: 'membru', fanId })
export const artistActor = (artistId: string): Actor => ({ role: 'artist', artistId })

export const seed = (): FrontrowState => buildSeed(NOW)
export const later = (hours: number): Date => new Date(NOW.getTime() + hours * 3_600_000)

export function must<T>(r: { ok: true; value: T } | { ok: false; errors: { code: string; message: string }[] }): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.errors.map((e) => e.code).join(',')}`)
  return r.value
}
export const codes = (r: { ok: boolean; errors?: { code: string }[] }): string[] => (r.ok ? [] : (r.errors ?? []).map((e) => e.code))

/** A byte source that counts up from `start`, so a test can predict the code. */
export const countingBytes = (start = 0) => {
  let n = start
  return (len: number) => Uint8Array.from({ length: len }, () => n++)
}
