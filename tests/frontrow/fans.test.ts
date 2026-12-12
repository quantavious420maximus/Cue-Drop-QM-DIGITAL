import { describe, expect, it } from 'vitest'
import { GLOBAL_LIMIT, SESSION_LIMIT, isBlocked, recordFailure, retryAfterSeconds } from '../../src/domain/frontrow/attempts'
import { CODE_LENGTH, attemptReturn, cryptoBytes, enterFan, findFanByCode, hashCode, makeCode, normaliseCode } from '../../src/domain/frontrow/fans'
import { balanceOf } from '../../src/domain/frontrow/journal'
import type { FrontrowState } from '../../src/domain/frontrow/state'
import { codes, countingBytes, later, must, NOW, seed } from './helpers'

const FRESH = { start: 0, count: 0 }

async function withFan(name = 'Ana Nouă'): Promise<{ state: FrontrowState; code: string; fanId: string }> {
  const r = must(await enterFan(seed(), name, cryptoBytes, NOW))
  return { state: r.state, code: r.code, fanId: r.fan.id }
}

describe('the entry code', () => {
  it('has 16 characters of a 32-letter alphabet, in four groups of four', () => {
    const code = makeCode(cryptoBytes)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/)
    expect(code.replaceAll('-', '')).toHaveLength(CODE_LENGTH)
    // 16 characters of 5 bits each
    expect(CODE_LENGTH * Math.log2(32)).toBeGreaterThanOrEqual(80)
  })
  it('uses every letter of the alphabet equally from the low five bits of a byte', () => {
    expect(makeCode(() => Uint8Array.from({ length: 16 }, (_, i) => i * 32)).replaceAll('-', '')).toBe('A'.repeat(16))
    expect(makeCode(() => new Uint8Array(16).fill(255))).toBe('9999-9999-9999-9999')
    expect(makeCode(countingBytes(0))).toBe('ABCD-EFGH-JKLM-NPQR')
  })
  it('does not repeat in a thousand draws from the real source', () => {
    const seen = new Set(Array.from({ length: 1000 }, () => makeCode(cryptoBytes)))
    expect(seen.size).toBe(1000)
  })
  it('is typed back in any case, with or without dashes and spaces', () => {
    expect(normaliseCode(' abcd efgh-jklm_npqr ')).toBe('ABCDEFGHJKLMNPQR')
  })
})

describe('entering and coming back', () => {
  it('enters with a name, gets the code once, and the state keeps only its hash', async () => {
    const { state, code, fanId } = await withFan('  Ana   Nouă ')
    const fan = state.fans.find((f) => f.id === fanId)!
    expect(fan.name).toBe('Ana Nouă')
    expect(fan.codeHash).toMatch(/^[0-9a-f]{64}$/)
    expect(fan.codeHash).toBe(await hashCode(code))
    expect(JSON.stringify(state)).not.toContain(code)
    expect(JSON.stringify(state)).not.toContain(normaliseCode(code))
    expect(balanceOf(state.journal, fanId)).toBe(0)
  })
  it('refuses a name that is too short or too long', async () => {
    expect(codes(await enterFan(seed(), ' a ', cryptoBytes, NOW))).toEqual(['name_invalid'])
    expect(codes(await enterFan(seed(), 'x'.repeat(41), cryptoBytes, NOW))).toEqual(['name_invalid'])
  })
  it('finds the fan by the code, and by no other thing', async () => {
    const { state, code, fanId } = await withFan()
    expect((await findFanByCode(state, code.toLowerCase().replaceAll('-', ' ')))?.id).toBe(fanId)
    expect(await findFanByCode(state, 'ABCD-EFGH-JKLM-NPQR')).toBeNull()
    expect(await findFanByCode(state, '')).toBeNull()
    expect(await findFanByCode(state, 'short')).toBeNull()
    // the demo fans carry no code at all and cannot be entered
    expect(await findFanByCode(state, '')).toBeNull()
    expect(state.fans.filter((f) => f.demo).every((f) => f.codeHash === '')).toBe(true)
  })
  it('never says whether a name exists: the same name twice makes two fans, and a wrong code ends the same way', async () => {
    const one = await withFan('Corina D.')
    const two = must(await enterFan(one.state, 'Corina D.', cryptoBytes, NOW))
    expect(two.fan.id).not.toBe(one.fanId)
    expect(two.code).not.toBe(one.code)
    const wrongForExisting = await attemptReturn(two.state, 'ZZZZ-ZZZZ-ZZZZ-ZZZZ', FRESH, NOW)
    const wrongForMissing = await attemptReturn(two.state, 'YYYY-YYYY-YYYY-YYYY', FRESH, NOW)
    const malformed = await attemptReturn(two.state, 'Corina D.', FRESH, NOW)
    for (const r of [wrongForExisting, wrongForMissing, malformed]) {
      expect(r.fan).toBeNull()
      expect(r.blocked).toBe(false)
      expect(r.session.count).toBe(1)
      expect(r.state.entryAttempts.count).toBe(1)
    }
  })
})

describe('limits on wrong codes', () => {
  it('lets the right code in and clears the failures of the session', async () => {
    const { state, code, fanId } = await withFan()
    const r = await attemptReturn(state, code, { start: NOW.getTime(), count: 3 }, NOW)
    expect(r.fan?.id).toBe(fanId)
    expect(r.session).toEqual(FRESH)
    expect(r.state).toBe(state)
  })

  it('blocks a session after five wrong codes, even for the right code, and says nothing more', async () => {
    const { state, code } = await withFan()
    let st = state
    let session = FRESH
    for (let i = 0; i < SESSION_LIMIT.max; i++) {
      const r = await attemptReturn(st, 'WRONG-WRONG-WRONG-1', session, later(0))
      expect(r.blocked).toBe(false)
      st = r.state
      session = r.session
    }
    const blocked = await attemptReturn(st, code, session, NOW)
    expect(blocked).toMatchObject({ blocked: true, fan: null })
    expect(blocked.state).toBe(st)
    expect(retryAfterSeconds(session, NOW, SESSION_LIMIT)).toBeGreaterThan(0)
  })

  it('lets a session try again when its ten minutes are over', async () => {
    const { state, code } = await withFan()
    const session = { start: NOW.getTime(), count: SESSION_LIMIT.max }
    expect((await attemptReturn(state, code, session, NOW)).blocked).toBe(true)
    expect((await attemptReturn(state, code, session, later(11 / 60))).fan).not.toBeNull()
  })

  it('blocks the whole app after thirty wrong codes in a minute, whatever cookie the caller shows', async () => {
    const { state, code } = await withFan()
    const flooded: FrontrowState = { ...state, entryAttempts: { start: NOW.getTime(), count: GLOBAL_LIMIT.max } }
    expect((await attemptReturn(flooded, code, FRESH, NOW)).blocked).toBe(true)
    expect((await attemptReturn(flooded, code, FRESH, new Date(NOW.getTime() + 61_000))).blocked).toBe(false)
  })

  it('counts windows by the clock', () => {
    let w = FRESH
    for (let i = 0; i < 5; i++) w = recordFailure(w, NOW, SESSION_LIMIT)
    expect(isBlocked(w, NOW, SESSION_LIMIT)).toBe(true)
    expect(isBlocked(w, new Date(NOW.getTime() + SESSION_LIMIT.windowMs), SESSION_LIMIT)).toBe(false)
    expect(isBlocked(FRESH, NOW, SESSION_LIMIT)).toBe(false)
  })
})
