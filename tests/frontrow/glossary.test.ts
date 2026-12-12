import { describe, expect, it } from 'vitest'
import { knownFrontrow, trFrontrow } from '../../src/lib/i18n/glossary-frontrow'
import { DICT } from '../../src/lib/i18n'
import { seed } from './helpers'

const EM = String.fromCharCode(0x2014)

describe('the seed in English', () => {
  const s = seed()
  const texts = [...s.missions.flatMap((m) => [m.title, m.description]), ...s.submissions.flatMap((x) => (x.rejectReason ? [x.rejectReason] : [])), ...s.rewards.flatMap((r) => [r.name, r.description]), ...s.feedPosts.map((p) => p.caption)]

  it('every title, description, reward and comment of the seed has an English text, different from the Romanian (a name that is the same in both languages is the exception)', () => {
    for (const text of texts) {
      expect(knownFrontrow(text), text).toBe(true)
      if (text !== 'Meet and greet (demo)') expect(trFrontrow('en', text), text).not.toBe(text)
      expect(trFrontrow('ro', text)).toBe(text)
    }
  })

  it('the English has no em dash, and what a person typed comes back as it is', () => {
    for (const text of texts) expect(trFrontrow('en', text).includes(EM)).toBe(false)
    expect(trFrontrow('en', 'Fă un duet cu mine')).toBe('Fă un duet cu mine')
  })

  it('has the Frontrow entries of the menu and of the reset list in both languages', () => {
    for (const lang of ['ro', 'en'] as const) for (const key of ['nav.frontrow', 'rs.g.frontrow'] as const) expect(DICT[lang][key].length).toBeGreaterThan(0)
  })
})
