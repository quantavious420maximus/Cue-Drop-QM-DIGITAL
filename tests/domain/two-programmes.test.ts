import { describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { PROGRAMME_2026 } from '../../src/domain/control/programme-data'
import { FESTIVAL_DAYS, PROGRAMME_SOURCE_LINE } from '../../src/domain/control/programme-constants'
import { SLOTS } from '../../src/domain/logistica/seed'
import { translate } from '../../src/lib/i18n'

/**
 * The app has two programmes and says so: the real one of the 2026 edition (Event Control, from the press) and an invented demo one for the
 * 2027 edition, the one the shop sells. These tests keep them apart: no invented act under a real artist's name, no real set on a 2027 date,
 * the demo days inside the dates of the pass the shop sells, and every page that shows one of them names its edition.
 */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

describe('cele două programe, ținute separat și etichetate', () => {
  it('the real programme is all in the 2026 edition and the demo slots are all in the 2027 edition', () => {
    expect(PROGRAMME_2026.every((s) => s.day.startsWith('2026-07-'))).toBe(true)
    expect([...FESTIVAL_DAYS].every((d) => d.startsWith('2026-'))).toBe(true)
    expect(SLOTS.every((s) => s.day.startsWith('2027-07-'))).toBe(true)
  })

  it('the demo days fall inside the dates of the 2027 pass the shop sells', () => {
    const pass = seed.products.find((p) => p.sku === 'BEACHPLEASE_2027_GA')!
    for (const s of SLOTS) {
      expect(s.day >= (pass.access_right_date_start as string)).toBe(true)
      expect(s.day <= (pass.access_right_date_end as string)).toBe(true)
    }
  })

  it('no invented act carries the name of a real artist of the published programme', () => {
    const real = new Set(PROGRAMME_2026.map((s) => norm(s.artist)))
    for (const s of SLOTS) expect(real.has(norm(s.act)), s.act).toBe(false)
  })

  it('every page that shows a programme names its edition and, for the demo one, that its acts are made up', () => {
    expect(PROGRAMME_SOURCE_LINE).toContain('ediția 2026')
    for (const lang of ['ro', 'en'] as const) {
      expect(translate(lang, 'pg.prog.sub')).toContain('2027')
      expect(translate(lang, 'ar.edition')).toContain('2027')
      expect(translate(lang, 'ar.edition')).toContain('2026')
      expect(translate(lang, 'pg.prog.demo')).not.toBe('')
      expect(translate(lang, 'ctl.clock.replay')).toContain('2026')
    }
    expect(translate('en', 'pg.prog.demo')).not.toBe(translate('ro', 'pg.prog.demo'))
  })
})
