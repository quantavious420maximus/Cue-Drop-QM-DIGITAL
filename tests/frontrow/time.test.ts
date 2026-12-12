import { describe, expect, it } from 'vitest'
import { endOfDayBucharest } from '../../src/domain/frontrow/time'

describe('end of day in Bucharest', () => {
  it('uses the winter offset in December and the summer offset in July', () => {
    expect(endOfDayBucharest('2026-12-13')?.toISOString()).toBe('2026-12-13T21:59:00.000Z')
    expect(endOfDayBucharest('2026-07-10')?.toISOString()).toBe('2026-07-10T20:59:00.000Z')
  })
  it('refuses what is not a day', () => {
    expect(endOfDayBucharest('')).toBeNull()
    expect(endOfDayBucharest('13/12/2026')).toBeNull()
    expect(endOfDayBucharest('2026-13-40')).toBeNull()
  })
})
