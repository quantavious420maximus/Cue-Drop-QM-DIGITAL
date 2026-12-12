import { afterEach, describe, expect, it } from 'vitest'
import { signToken, TOKEN_TTL_MS, verifyToken } from '../../src/domain/antifrauda/token'
import { NOW } from './helpers'

const expiry = new Date(NOW.getTime() + TOKEN_TTL_MS)

afterEach(() => {
  delete process.env.SCENA_QUEUE_SECRET
})

describe('tokenul de admitere', () => {
  it('e valabil pentru sesiunea lui, înainte de expirare', () => {
    const t = signToken('sesiunea-1', expiry)
    expect(verifyToken(t, 'sesiunea-1', NOW)).toBe(true)
    expect(verifyToken(t, 'sesiunea-1', new Date(expiry.getTime() - 1))).toBe(true)
  })

  it('expiră după zece minute', () => {
    expect(TOKEN_TTL_MS).toBe(600_000)
    const t = signToken('sesiunea-1', expiry)
    expect(verifyToken(t, 'sesiunea-1', expiry)).toBe(false)
    expect(verifyToken(t, 'sesiunea-1', new Date(expiry.getTime() + 1))).toBe(false)
  })

  it('nu merge pentru altă sesiune', () => {
    expect(verifyToken(signToken('sesiunea-1', expiry), 'sesiunea-2', NOW)).toBe(false)
  })

  it('o expirare modificată de mână îl strică', () => {
    const t = signToken('s', expiry)
    const [, mac] = t.split('.')
    expect(verifyToken(`${expiry.getTime() + 600_000}.${mac}`, 's', NOW)).toBe(false)
  })

  it('refuză gunoiul, fără excepție', () => {
    for (const bad of [null, undefined, '', 'abc', '.', 'x.y', '123.', '99999999999999.zz']) {
      expect(verifyToken(bad, 's', NOW)).toBe(false)
    }
    expect(verifyToken(signToken('s', expiry), null, NOW)).toBe(false)
  })

  it('secretul vine din SCENA_QUEUE_SECRET; schimbat, tokenurile vechi nu mai merg', () => {
    const dev = signToken('s', expiry)
    process.env.SCENA_QUEUE_SECRET = 'alt-secret'
    expect(verifyToken(dev, 's', NOW)).toBe(false)
    const custom = signToken('s', expiry)
    expect(verifyToken(custom, 's', NOW)).toBe(true)
    delete process.env.SCENA_QUEUE_SECRET
    expect(verifyToken(custom, 's', NOW)).toBe(false)
    expect(verifyToken(dev, 's', NOW)).toBe(true)
  })
})
