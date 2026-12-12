import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { NAV } from '../../src/lib/nav'
import { activeIndex, BRIGHTNESS_FLOOR, flameStep, lanternTarget, REACH_ROWS, rowBrightness, rowBrightnesses, STEPS } from '../../src/lib/lantern'

const H = 36

describe('luminozitatea rândurilor', () => {
  it('este 1 la flacără', () => {
    expect(rowBrightness(100, 100, H)).toBe(1)
  })

  it('scade monoton cu distanța și nu coboară sub prag', () => {
    let prev = 1
    for (let d = 0; d <= H * 6; d += 1) {
      const b = rowBrightness(100 + d, 100, H)
      expect(b).toBeLessThanOrEqual(prev)
      expect(b).toBeGreaterThanOrEqual(BRIGHTNESS_FLOOR)
      prev = b
    }
    expect(prev).toBe(BRIGHTNESS_FLOOR)
    expect(BRIGHTNESS_FLOOR).toBeGreaterThanOrEqual(0.38)
    // the dimmest row is still readable: text #f6efe6 at the floor over the panel #0e0a07 reaches WCAG AA (4.5:1)
    const lum = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const panel = [0x0e, 0x0a, 0x07]
    const text = [0xf6, 0xef, 0xe6].map((v, i) => v * BRIGHTNESS_FLOOR + panel[i] * (1 - BRIGHTNESS_FLOOR))
    expect((lum(text) + 0.05) / (lum(panel) + 0.05)).toBeGreaterThanOrEqual(4.5)
  })

  it('este simetrică față de flacără', () => {
    expect(rowBrightness(100 - 50, 100, H)).toBe(rowBrightness(100 + 50, 100, H))
  })

  it('merge în pași de 1/40', () => {
    for (let d = 0; d <= H * REACH_ROWS; d += 0.7) {
      const b = rowBrightness(d, 0, H)
      expect(Math.abs(b * STEPS - Math.round(b * STEPS))).toBeLessThan(1e-9)
    }
  })

  it('urmează formula: la o jumătate de întindere, 1 - 0,5^1,5 rotunjit la 1/40', () => {
    const half = (H * REACH_ROWS) / 2
    expect(rowBrightness(half, 0, H)).toBe(Math.round((1 - 0.5 ** 1.5) * 40) / 40)
  })

  it('rândurile vecine flăcării sunt mai luminoase decât cele îndepărtate', () => {
    const centres = Array.from({ length: 15 }, (_, i) => i * H + H / 2)
    const bs = rowBrightnesses(centres, centres[7], H)
    expect(bs[7]).toBe(1)
    expect(bs[6]).toBeGreaterThan(bs[4])
    expect(bs[0]).toBe(BRIGHTNESS_FLOOR)
    expect(bs[14]).toBe(BRIGHTNESS_FLOOR)
  })
})

describe('ținta felinarului', () => {
  it('rândul de sub cursor câștigă, apoi cel cu focus, apoi cel activ', () => {
    expect(lanternTarget(3, 5, 1)).toBe(3)
    expect(lanternTarget(null, 5, 1)).toBe(5)
    expect(lanternTarget(null, null, 1)).toBe(1)
    expect(lanternTarget(0, null, 4)).toBe(0)
    expect(lanternTarget(null, null, null)).toBeNull()
  })

  it('rândul activ este cea mai lungă legătură potrivită; Event Control se potrivește pe ea însăși și pe ce urmează', () => {
    const hrefs = NAV.map((n) => n.href)
    expect(activeIndex(hrefs, '/control')).toBe(0)
    expect(activeIndex(hrefs, '/control/ceva')).toBe(0)
    expect(activeIndex(hrefs, '/consola')).toBeNull()
    const reports = hrefs.indexOf('/consola/raport')
    expect(reports).toBeGreaterThan(0)
    expect(activeIndex(hrefs, '/consola/raport')).toBe(reports)
    expect(activeIndex(hrefs, '/consola/raport/contradictii')).toBe(reports)
    expect(activeIndex(hrefs, '/consola/departament/x')).toBeNull()
    expect(activeIndex(hrefs, '/altceva')).toBeNull()
  })

  it('flacăra se apropie de țintă fără să o depășească', () => {
    let y = 0
    for (let i = 0; i < 60; i++) {
      const next = flameStep(y, 100, 16)
      expect(next).toBeGreaterThanOrEqual(y)
      expect(next).toBeLessThanOrEqual(100)
      y = next
    }
    expect(y).toBeGreaterThan(99)
  })
})

describe('consola: un singur meniu', () => {
  it('o singură zonă pentru toate paginile organizatorului, folosită de ambele layouturi', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
      const p = join(dir, n)
      return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(n) ? [p] : []
    })
    const hits = walk(join(process.cwd(), 'src')).sort().filter((f) => /data-zona/.test(readFileSync(f, 'utf8')))
    expect(hits.map((f) => f.replace(`${process.cwd()}/`, ''))).toEqual(['src/components/shell/console-shell.tsx'])
  })

  it('fără em sau en dash scrise de noi', () => {
    for (const f of ['src/lib/lantern.ts', 'src/components/shell/console-shell.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })
})
