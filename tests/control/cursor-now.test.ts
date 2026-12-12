import { describe, expect, it } from 'vitest'
import { cursorOf } from '../../src/components/control/use-cursor'

/**
 * Rehearsal item 12, the flake of „două echipe la o poartă”: a page opened on `?t=<an hour ago>` has the cursor in its address a beat before it is in the
 * room's state, and on a busy browser that beat is seconds. QM asked in that beat sent `view_at: null` (measured: 3 of 3 at 8x slower CPU, 0 of 12 at 1x and 4x), so it
 * ordered people on a screen that was looking at the past and never asked for the „Da”. The cursor QM is told about is the one at the moment of asking.
 */
describe('unde e cursorul acum, chiar înainte să-l fi desenat sala', () => {
  const hourAgo = Date.parse('2026-12-12T11:00:00Z')
  it('încă nimeni nu l-a mișcat: cel din adresă', () => {
    expect(cursorOf(false, null, hourAgo)).toBe(hourAgo)
    expect(cursorOf(false, null, null)).toBeNull()
  })
  it('după o mișcare (degetul sau QM), contează ea, chiar dacă adresa mai are vechiul ?t= (se rescrie după 300 ms)', () => {
    expect(cursorOf(true, null, hourAgo)).toBeNull()
    expect(cursorOf(true, hourAgo + 60_000, hourAgo)).toBe(hourAgo + 60_000)
  })
})
