import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decideGate } from '../src/lib/gate'

const decision = (pathname: string, method: string) => decideGate({
  pathname, method, cookie: undefined, now: new Date(),
  env: { NODE_ENV: 'production', SCENA_PASSWORD: 'test', SCENA_SESSION_SECRET: 'test-secret-for-crossing' },
})

describe('Crossing Point public assets', () => {
  it.each(readdirSync('public/crossing'))('serves %s before login, read-only', async name => {
    const path = '/crossing/' + name
    for (const method of ['GET', 'HEAD']) expect((await decision(path, method)).action).toBe('allow')
    expect((await decision(path, 'POST')).action).toBe('redirect')
  })

  it.each(['/crossing/other.svg', '/crossing/icon-512.png/extra', '/crossing/sub/mark.svg', '/control', '/consola/studio'])('keeps %s private', async path => {
    expect((await decision(path, 'GET')).action).toBe('redirect')
  })

  it('ships both small icon sizes in the browser favicon', () => {
    const ico = readFileSync('src/app/favicon.ico')
    expect(ico.readUInt16LE(2)).toBe(1)
    expect(ico.readUInt16LE(4)).toBe(2)
    expect([ico[6], ico[7], ico[22], ico[23]]).toEqual([16, 16, 32, 32])
  })
})
