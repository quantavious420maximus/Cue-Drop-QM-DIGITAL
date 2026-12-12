import { describe, expect, it } from 'vitest'
import { hostOf, parseProofLink } from '../../src/domain/frontrow/proof'
import { codes } from './helpers'

describe('proof link', () => {
  it('accepts http and https addresses and names the network', () => {
    const t = parseProofLink('  https://www.tiktok.com/@ana/video/123 ')
    expect(t.ok && t.value.host).toBe('tiktok')
    const i = parseProofLink('https://instagram.com/reel/abc/')
    expect(i.ok && i.value.host).toBe('instagram')
    const y = parseProofLink('https://youtu.be/xyz')
    expect(y.ok && y.value.host).toBe('youtube')
    const m = parseProofLink('https://m.youtube.com/watch?v=1')
    expect(m.ok && m.value.host).toBe('youtube')
    const o = parseProofLink('http://blog.example.org/post')
    expect(o.ok && o.value.host).toBe('altul')
  })

  it('does not take a look-alike for a network', () => {
    expect(hostOf('nottiktok.com')).toBe('altul')
    expect(hostOf('tiktok.com.evil.example')).toBe('altul')
    expect(hostOf('vm.tiktok.com')).toBe('tiktok')
  })

  it('refuses everything that is not a plain web address', () => {
    expect(codes(parseProofLink(''))).toEqual(['link_empty'])
    expect(codes(parseProofLink('not a link'))).toEqual(['link_invalid'])
    expect(codes(parseProofLink('javascript:alert(1)'))).toEqual(['link_scheme'])
    expect(codes(parseProofLink('ftp://files.example.com/a'))).toEqual(['link_scheme'])
    expect(codes(parseProofLink('data:text/html,hi'))).toEqual(['link_scheme'])
    expect(codes(parseProofLink('https://user:pass@example.com/'))).toEqual(['link_invalid'])
    expect(codes(parseProofLink('https://localhost/post'))).toEqual(['link_invalid'])
    expect(codes(parseProofLink(`https://example.com/${'a'.repeat(600)}`))).toEqual(['link_long'])
  })
})
