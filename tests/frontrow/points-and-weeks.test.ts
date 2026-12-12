import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GrantBonus } from '../../src/components/frontrow/reward-forms'
import { weekKeyOf, weekRange } from '../../src/domain/frontrow/periods'
import { LangProvider } from '../../src/lib/i18n/client'
import { DICT, translate } from '../../src/lib/i18n'
import { pointsLabel } from '../../src/lib/i18n/plural'
import { formatWeek } from '../../src/lib/i18n/week'

const nbsp = (s: string) => s.replace(/ | /g, ' ')

describe('punctele, la singular și plural', () => {
  it('română: 1 punct, 2 puncte, 20 de puncte', () => {
    const ro = (n: number) => nbsp(pointsLabel('ro', n))
    expect(ro(0)).toBe('0 puncte')
    expect(ro(1)).toBe('1 punct')
    expect(ro(2)).toBe('2 puncte')
    expect(ro(3)).toBe('3 puncte')
    expect(ro(19)).toBe('19 puncte')
    expect(ro(20)).toBe('20 de puncte')
    expect(ro(21)).toBe('21 de puncte')
    expect(ro(99)).toBe('99 de puncte')
    expect(ro(100)).toBe('100 de puncte')
    expect(ro(101)).toBe('101 puncte')
    expect(ro(111)).toBe('111 puncte')
    expect(ro(119)).toBe('119 puncte')
    expect(ro(120)).toBe('120 de puncte')
    expect(ro(500)).toBe('500 de puncte')
  })

  it('engleză: 1 point, otherwise points', () => {
    const en = (n: number) => pointsLabel('en', n)
    expect(en(0)).toBe('0 points')
    expect(en(1)).toBe('1 point')
    expect(en(2)).toBe('2 points')
    expect(en(1000)).toBe('1,000 points')
  })

  it('a negative or odd count reads by its size', () => {
    expect(nbsp(pointsLabel('ro', -1))).toMatch(/punct$/)
    expect(nbsp(pointsLabel('ro', -20))).toMatch(/de puncte$/)
    expect(nbsp(pointsLabel('ro', 2.4))).toBe('2 puncte')
  })

  it('the dictionary writes a count of points through the helper, in both languages', () => {
    const slots = { check: 'c', sim: 's' }
    expect(nbsp(translate('ro', 'fr.feed.gave', { n: 1, ...slots }))).toBe('Răspuns confirmat (c). Ai primit 1 punct (s).')
    expect(nbsp(translate('ro', 'fr.feed.gave', { n: 5, ...slots }))).toBe('Răspuns confirmat (c). Ai primit 5 puncte (s).')
    expect(nbsp(translate('ro', 'fr.feed.gave', { n: 20, ...slots }))).toBe('Răspuns confirmat (c). Ai primit 20 de puncte (s).')
    expect(translate('en', 'fr.feed.gave', { n: 1, ...slots })).toBe('Reply confirmed (c). You got 1 point (s).')
    expect(translate('en', 'fr.feed.gave', { n: 5, ...slots })).toBe('Reply confirmed (c). You got 5 points (s).')
    expect(nbsp(translate('ro', 'fr.me.toNext', { n: 1, level: 'Superfan' }))).toBe('Încă 1 punct până la Superfan')
    expect(nbsp(translate('ro', 'fr.shop.cost', { n: 120 }))).toBe('120 de puncte')
    expect(nbsp(translate('ro', 'fr.me.rankLine', { rank: 2, n: 9, points: 21 }))).toBe('Locul 2 din 9, cu 21 de puncte')
    expect(nbsp(translate('ro', 'af.points', { n: 1 }))).toBe('(1 punct)')
  })

  it('no text puts a number straight in front of a fixed "puncte" or "points" (it would be wrong for 1 and for 20)', () => {
    for (const lang of ['ro', 'en'] as const) {
      for (const [key, text] of Object.entries(DICT[lang])) {
        if (!key.startsWith('fr.') && !key.startsWith('af.')) continue
        expect(text, `${lang} ${key}`).not.toMatch(/\{\w+\} (de )?(puncte|points?)\b/)
      }
    }
  })
})

describe('săptămâna, ca interval de zile', () => {
  it('the ISO week of 30 November 2026 reads as its days', () => {
    expect(weekKeyOf(new Date('2026-12-02T10:00:00Z'))).toBe('2026-W49')
    expect(weekRange('2026-W49')).toEqual({ from: '2026-11-30', to: '2026-12-06' })
    expect(formatWeek('ro', '2026-W49')).toBe('30 nov. - 6 dec. 2026')
    expect(formatWeek('en', '2026-W49')).toBe('30 Nov - 6 Dec 2026')
  })

  it('a week inside one month names the month once; one across New Year repeats the year', () => {
    expect(formatWeek('ro', '2026-W50')).toBe('7 - 13 dec. 2026')
    expect(formatWeek('en', '2026-W50')).toBe('7 - 13 Dec 2026')
    expect(weekRange('2026-W53')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
    expect(formatWeek('ro', '2026-W53')).toBe('28 dec. 2026 - 3 ian. 2027')
    expect(formatWeek('en', '2026-W53')).toBe('28 Dec 2026 - 3 Jan 2027')
    expect(formatWeek('ro', '2027-W01')).toBe('4 - 10 ian. 2027')
  })

  it('every day of two years falls inside the range of its own week key, Monday to Sunday', () => {
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 86_400_000) {
      const at = new Date(t + 12 * 3_600_000)
      const range = weekRange(weekKeyOf(at))!
      const day = at.toISOString().slice(0, 10)
      expect(day >= range.from && day <= range.to, day).toBe(true)
      expect(new Date(`${range.from}T00:00:00Z`).getUTCDay()).toBe(1)
      expect(new Date(`${range.to}T00:00:00Z`).getUTCDay()).toBe(0)
    }
  })

  it('never writes a dash, and a key that is not a week comes back as it was', () => {
    for (const lang of ['ro', 'en'] as const) expect(formatWeek(lang, '2026-W49')).not.toMatch(/[‒-―−]/)
    expect(formatWeek('ro', 'azi')).toBe('azi')
    expect(weekRange('2026-W54')).toBeNull()
  })
})

describe('„Acordă bonusul”: formularul rămâne după acordare, ca mesajul să se vadă', () => {
  const render = (granted: boolean) => renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as { lang: 'ro'; children: ReactElement }, createElement(GrantBonus, { artistId: 'a1', week: '2026-W49', granted })))
  it('before the grant the button is there; after it the form is still there without the button', () => {
    expect(render(false)).toContain('Acordă bonusul')
    const after = render(true)
    expect(after).toContain('<form')
    expect(after).toContain('name="week"')
    expect(after).not.toContain('Acordă bonusul')
  })
})
