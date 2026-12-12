import { describe, expect, it } from 'vitest'
import { connOk, connReduce, connStart, connText, connView, RESUME_GRACE_MS, STALE_MS, type Conn, type ConnEvent } from '../../src/components/live/connection'
import { DICT, translate } from '../../src/lib/i18n'
import { POLL_MS } from '../../src/lib/live-client'
import { EU_POLL_MS } from '../../src/lib/eu-client'

const T0 = 1_000_000
const run = (events: ConnEvent[], from: Conn = connStart(T0)): Conn => events.reduce(connReduce, from)
const words = (c: Conn, now: number, lang: 'ro' | 'en' = 'ro'): string => {
  const { key, n } = connText(connView(c, now))
  return translate(lang, key, { n })
}

describe('the connection state of a screen that polls', () => {
  it('says nothing about freshness before the first poll answers', () => {
    const c = connStart(T0)
    expect(connView(c, T0 + 500)).toEqual({ state: 'connecting', seconds: 0 })
    expect(words(c, T0 + 500)).toBe('se conectează…')
    expect(words(c, T0 + 500, 'en')).toBe('connecting…')
  })

  it('while polls succeed it says how long ago the last one did, in whole seconds', () => {
    const c = run([{ type: 'ok', at: T0 + 2000 }])
    expect(connView(c, T0 + 2000)).toEqual({ state: 'fresh', seconds: 0 })
    expect(words(c, T0 + 5900)).toBe('actualizat acum 3 s')
    expect(words(c, T0 + 5900, 'en')).toBe('updated 3 s ago')
  })

  it('one failed poll is „se reconectează…”, and the next good one is fresh again', () => {
    const failed = run([{ type: 'ok', at: T0 }, { type: 'fail', at: T0 + 2000 }])
    expect(connView(failed, T0 + 2500).state).toBe('reconnecting')
    expect(words(failed, T0 + 2500)).toBe('se reconectează…')
    expect(words(failed, T0 + 2500, 'en')).toBe('reconnecting…')
    expect(connOk('reconnecting')).toBe(false)
    const back = connReduce(failed, { type: 'ok', at: T0 + 4000 })
    expect(connView(back, T0 + 4000)).toEqual({ state: 'fresh', seconds: 0 })
  })

  it('once the last good poll is older than the threshold the data is said to be old, with its age', () => {
    const failed = run([{ type: 'ok', at: T0 }, { type: 'fail', at: T0 + 2000 }])
    expect(connView(failed, T0 + STALE_MS - 1).state).toBe('reconnecting')
    expect(connView(failed, T0 + STALE_MS)).toEqual({ state: 'stale', seconds: 15 })
    expect(words(failed, T0 + 47_000)).toBe('date vechi de 47 s')
    expect(words(failed, T0 + 119_999)).toBe('date vechi de 119 s')
    expect(words(failed, T0 + 120_000)).toBe('date vechi de 2 min')
    expect(words(failed, T0 + 7 * 60_000 + 59_000)).toBe('date vechi de 7 min')
    expect(words(failed, T0 + 7 * 60_000, 'en')).toBe('data 7 min old')
    expect(connOk('stale')).toBe(false)
  })

  it('never claims freshness it does not have: a poll that neither answers nor fails still turns old', () => {
    const hanging = run([{ type: 'ok', at: T0 }])
    expect(connView(hanging, T0 + STALE_MS - 1).state).toBe('fresh')
    expect(connView(hanging, T0 + STALE_MS).state).toBe('stale')
    // and a screen whose first poll never answers stops saying it is connecting
    expect(connView(connStart(T0), T0 + STALE_MS).state).toBe('stale')
    // a failure before any success is a reconnection, then old data measured from when the screen started
    const never = run([{ type: 'fail', at: T0 + 100 }])
    expect(connView(never, T0 + 1000).state).toBe('reconnecting')
    expect(connView(never, T0 + 20_000)).toEqual({ state: 'stale', seconds: 20 })
  })

  it('a hidden tab is a pause, not an error, and coming back is an update on its way', () => {
    const hidden = run([{ type: 'ok', at: T0 }, { type: 'hidden', at: T0 + 1000 }])
    // ten minutes without a poll, on purpose
    expect(connView(hidden, T0 + 600_000).state).toBe('paused')
    expect(connOk('paused')).toBe(true)
    const back = connReduce(hidden, { type: 'visible', at: T0 + 600_000 })
    expect(connView(back, T0 + 600_100).state).toBe('refreshing')
    expect(words(back, T0 + 600_100)).toBe('se actualizează…')
    expect(connOk('refreshing')).toBe(true)
    // the poll answers: fresh
    expect(connView(connReduce(back, { type: 'ok', at: T0 + 600_300 }), T0 + 600_400)).toEqual({ state: 'fresh', seconds: 0 })
    // the poll fails after the pause: the data really is ten minutes old, and it is said
    expect(words(connReduce(back, { type: 'fail', at: T0 + 600_300 }), T0 + 600_400)).toBe('date vechi de 10 min')
    // and if nothing comes back at all, the grace ends
    expect(connView(back, T0 + 600_000 + RESUME_GRACE_MS).state).toBe('stale')
  })

  it('a visibility event that changes nothing changes nothing', () => {
    const c = run([{ type: 'ok', at: T0 }])
    expect(connReduce(c, { type: 'visible', at: T0 + 10 })).toBe(c)
    const h = connReduce(c, { type: 'hidden', at: T0 + 10 })
    expect(connReduce(h, { type: 'hidden', at: T0 + 20 })).toBe(h)
  })

  it('the threshold is several polls long on every screen that uses it', () => {
    expect(STALE_MS / POLL_MS).toBeGreaterThanOrEqual(5)
    expect(STALE_MS / EU_POLL_MS).toBeGreaterThanOrEqual(5)
    expect(RESUME_GRACE_MS).toBeGreaterThan(EU_POLL_MS)
  })

  it('every state has its words in both languages, with no long dash', () => {
    for (const key of ['conn.connecting', 'conn.fresh', 'conn.refreshing', 'conn.paused', 'conn.reconnecting', 'conn.stale.s', 'conn.stale.min'] as const) {
      expect(DICT.ro[key]).toBeTruthy()
      expect(DICT.en[key]).toBeTruthy()
      expect(DICT.ro[key] + DICT.en[key]).not.toMatch(/[—–]/)
    }
  })
})
