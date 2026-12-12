import { describe, expect, it } from 'vitest'
import { AttemptLimiter, clientIp } from '../../src/lib/limiter'

const T = 1_000_000

describe('limita de încercări', () => {
  it('cinci greșeli în zece minute blochează adresa; a șasea încercare, chiar și corectă, e refuzată', () => {
    const l = new AttemptLimiter()
    for (let i = 0; i < 4; i++) {
      expect(l.isLimited('1.1.1.1', T + i)).toBe(false)
      l.recordFailure('1.1.1.1', T + i)
    }
    expect(l.isLimited('1.1.1.1', T + 5)).toBe(false)
    l.recordFailure('1.1.1.1', T + 5)
    expect(l.isLimited('1.1.1.1', T + 6)).toBe(true)
  })

  it('altă adresă nu e atinsă, iar după zece minute adresa e liberă', () => {
    const l = new AttemptLimiter()
    for (let i = 0; i < 5; i++) l.recordFailure('1.1.1.1', T + i)
    expect(l.isLimited('2.2.2.2', T + 10)).toBe(false)
    expect(l.isLimited('1.1.1.1', T + 10 * 60 * 1000 - 1)).toBe(true)
    expect(l.isLimited('1.1.1.1', T + 4 + 10 * 60 * 1000)).toBe(false)
  })

  it('intrarea reușită șterge greșelile', () => {
    const l = new AttemptLimiter()
    for (let i = 0; i < 4; i++) l.recordFailure('1.1.1.1', T)
    l.clear('1.1.1.1')
    l.recordFailure('1.1.1.1', T)
    expect(l.isLimited('1.1.1.1', T)).toBe(false)
  })

  it('adresa vine din x-forwarded-for, apoi x-real-ip, altfel un singur coș comun', () => {
    const h = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? null })
    expect(clientIp(h({ 'x-forwarded-for': '9.9.9.9, 10.0.0.1' }))).toBe('9.9.9.9')
    expect(clientIp(h({ 'x-real-ip': '8.8.8.8' }))).toBe('8.8.8.8')
    expect(clientIp(h({}))).toBe('necunoscut')
  })
})
