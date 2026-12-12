import { describe, expect, it } from 'vitest'
import { clockOf } from '../../src/domain/control/cursor'
import { controlClock, controlState } from '../../src/domain/control/state'
import { anchorClock } from '../../src/domain/control/take'
import { writeIngest } from '../../src/domain/ingest/config'
import { setSwitch } from '../../src/domain/ops/switches'
import { at, controlStore } from './helpers'

const NOW = at(21, 0)
const clockEvents = (s: ReturnType<typeof controlStore>) => s.journal.all().filter((e) => e.type === 'control.clock_set')

describe('„Lucrează de aici”: momentul privit devine prezentul', () => {
  it('în simulare mută ceasul demo, iar „acum” devine momentul privit', () => {
    const s = controlStore()
    const r = anchorClock(s, at(17, 30), NOW)
    expect(r.ok).toBe(true)
    expect(controlState(s).clock_offset_min).toBe(-210)
    expect(controlClock(s, NOW).toISOString()).toBe(at(17, 30).toISOString())
    expect(clockOf(s, NOW)).toBe('17:30')
    expect(clockEvents(s)).toHaveLength(1)
    expect(clockEvents(s)[0].data).toMatchObject({ offset_minutes: -210 })
  })

  it('adună la decalajul de dinainte, nu îl înlocuiește', () => {
    const s = controlStore()
    anchorClock(s, at(17, 30), NOW)
    // the screen now looks 60 minutes ahead of the present (which is 17:30), that is 18:30
    const r = anchorClock(s, new Date(NOW.getTime() + 60 * 60_000), NOW)
    expect(r.ok).toBe(true)
    expect(controlState(s).clock_offset_min).toBe(-150)
    expect(clockOf(s, NOW)).toBe('18:30')
  })

  it('cursorul e deja „acum”: nu scrie nimic', () => {
    const s = controlStore()
    expect(anchorClock(s, NOW, NOW).ok).toBe(true)
    expect(anchorClock(s, new Date(NOW.getTime() + 5000), NOW).ok).toBe(true)
    expect(controlState(s).clock_offset_min).toBe(0)
    expect(clockEvents(s)).toHaveLength(0)
  })

  it('cu sursa live trecutul rămâne istoric: refuzat, ceasul nu se mișcă', () => {
    const s = controlStore()
    writeIngest(s, { source: 'live' })
    const r = anchorClock(s, at(17, 30), NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0]).toMatchObject({ code: 'LIVE_PAST' })
    expect(controlState(s).clock_offset_min).toBe(0)
    expect(clockEvents(s)).toHaveLength(0)
  })

  it('cu ceasul simulării oprit: refuzat cu un mesaj clar, nu inventează nimic', () => {
    const s = controlStore()
    setSwitch(s, 'clock_paused', true, 'owner', NOW)
    const before = controlState(s).clock_offset_min
    const r = anchorClock(s, at(17, 30), NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('CLOCK_PAUSED')
    expect(controlState(s).clock_offset_min).toBe(before)
  })

  it('un instant în afara zilei de festival se taie la marginea ei', () => {
    const s = controlStore()
    expect(anchorClock(s, at(9, 0), NOW).ok).toBe(true)
    expect(clockOf(s, NOW)).toBe('12:00')
    const t = controlStore()
    expect(anchorClock(t, at(33, 0), NOW).ok).toBe(true)
    expect(clockOf(t, NOW)).toBe('05:59')
  })
})
