import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** The tokens of the design system, read from the one file that defines them (the one block: FrontRow, the only theme). */
const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8')
const themeBlock = css.slice(css.indexOf(':root,'), css.indexOf('@supports'))
const raw = new Map<string, string>()
for (const m of themeBlock.matchAll(/(--ds-[a-z0-9-]+):\s*([^;]+);/g)) raw.set(m[1], m[2].trim())

type Rgb = [number, number, number]
type Rgba = [number, number, number, number]

/** A token as a colour: a hex, an rgb(r g b / a) or a var() of another token. */
function colour(name: string): Rgba {
  const v = raw.get(name)
  if (v === undefined) throw new Error(`token ${name} is not defined`)
  const ref = /^var\((--ds-[a-z0-9-]+)\)$/.exec(v)
  if (ref) return colour(ref[1])
  const hex = /^#([0-9a-f]{6})$/i.exec(v)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return [n >> 16, (n >> 8) & 255, n & 255, 1]
  }
  const fn = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+))?\)$/.exec(v)
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3]), fn[4] === undefined ? 1 : Number(fn[4])]
  throw new Error(`token ${name} is not a colour: ${v}`)
}

const over = (top: Rgba, back: Rgb): Rgb => [0, 1, 2].map((i) => top[i] * top[3] + back[i] * (1 - top[3])) as Rgb
/** A token as an opaque colour: one with alpha is laid over `back` (the ground of the app unless a test says otherwise). */
const opaque = (name: string, back: Rgb = [0x0e, 0x0d, 0x12]): Rgb => over(colour(name), back)

const lin = (v: number): number => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]: Rgb): number => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export const contrast = (a: Rgb, b: Rgb): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const ratio = (fg: string, bg: string): number => contrast(opaque(fg, opaque(bg)), opaque(bg))

/** [text token, background token]: every pair a component sets text on. Small text needs 4.5:1. */
const SEMANTIC_PAIRS: [string, string][] = [
  ['--ds-ink', '--ds-canvas'], ['--ds-ink', '--ds-surface'], ['--ds-ink', '--ds-sunken'], ['--ds-ink', '--ds-hover'],
  ['--ds-ink-2', '--ds-canvas'], ['--ds-ink-2', '--ds-surface'], ['--ds-ink-2', '--ds-sunken'], ['--ds-ink-2', '--ds-hover'],
  ['--ds-ink-3', '--ds-canvas'], ['--ds-ink-3', '--ds-surface'], ['--ds-ink-3', '--ds-sunken'], ['--ds-ink-3', '--ds-hover'],
  ['--ds-ink', '--ds-raised'], ['--ds-ink-2', '--ds-raised'], ['--ds-ink-3', '--ds-raised'], ['--ds-brand-ink', '--ds-raised'], ['--ds-scarlet-ink', '--ds-raised'], ['--ds-ok-ink', '--ds-raised'], ['--ds-warn-ink', '--ds-raised'],
  ['--ds-brand-ink', '--ds-canvas'], ['--ds-brand-ink', '--ds-surface'], ['--ds-brand-ink', '--ds-brand-tint'], ['--ds-brand-ink', '--ds-brand-tint-2'],
  ['--ds-brand-ink', '--ds-sunken'], ['--ds-brand-ink', '--ds-hover'],
  ['--ds-on-strong', '--ds-brand-strong'], ['--ds-on-strong', '--ds-brand-press'],
  ['--ds-on-brand', '--ds-brand'],
  ['--ds-on-strong', '--ds-scarlet-strong'], ['--ds-on-strong', '--ds-scarlet-press'],
  ['--ds-scarlet-ink', '--ds-surface'], ['--ds-scarlet-ink', '--ds-canvas'], ['--ds-scarlet-ink', '--ds-scarlet-tint'], ['--ds-scarlet-ink', '--ds-sunken'],
  ['--ds-ok-ink', '--ds-surface'], ['--ds-ok-ink', '--ds-canvas'], ['--ds-ok-ink', '--ds-ok-tint'], ['--ds-ok-ink', '--ds-sunken'],
  ['--ds-warn-ink', '--ds-surface'], ['--ds-warn-ink', '--ds-canvas'], ['--ds-warn-ink', '--ds-warn-tint'], ['--ds-warn-ink', '--ds-sunken'],
]

/** [mark, background]: large type (18 px and up, or 14 px bold), icons, borders, bars, focus rings: 3:1. Brand and scarlet keep their exact hexes here. */
const GRAPHIC_PAIRS: [string, string][] = [
  ['--ds-brand', '--ds-surface'], ['--ds-brand', '--ds-canvas'], ['--ds-brand-strong', '--ds-surface'],
  ['--ds-scarlet', '--ds-surface'], ['--ds-scarlet', '--ds-canvas'], ['--ds-scarlet-strong', '--ds-surface'],
  ['--ds-ok', '--ds-surface'], ['--ds-warn', '--ds-surface'], ['--ds-warn', '--ds-canvas'],
  ['--ds-ink-3', '--ds-surface'], ['--ds-control-edge', '--ds-surface'], ['--ds-control-edge', '--ds-canvas'],
]

describe('contrast of the design tokens (WCAG AA)', () => {
  it('the colours are the exact hexes of the FrontRow board', () => {
    expect(opaque('--ds-canvas')).toEqual([0x0e, 0x0d, 0x12])
    expect(opaque('--ds-surface')).toEqual([0x1b, 0x19, 0x22])
    expect(opaque('--ds-raised')).toEqual([0x24, 0x21, 0x2c])
    expect(opaque('--ds-card-border')).toEqual([0x39, 0x34, 0x41])
    expect(opaque('--ds-brand')).toEqual([0xff, 0xb5, 0x47])
    expect(opaque('--ds-ok')).toEqual([0x66, 0xd6, 0xaa])
    expect(opaque('--ds-warn')).toEqual([0xf1, 0xbe, 0x72])
    expect(opaque('--ds-scarlet')).toEqual([0xff, 0x74, 0x7d])
    expect(opaque('--ds-ink')).toEqual([0xf5, 0xf2, 0xea])
    expect(opaque('--ds-ink-3')).toEqual([0xaa, 0xa3, 0xb4])
  })

  it('white fails 4.5:1 on the amber fill and the card border fails 3:1 as a control edge, which is why the dark label and --ds-control-edge exist', () => {
    expect(contrast([255, 255, 255], opaque('--ds-brand'))).toBeLessThan(4.5)
    expect(ratio('--ds-card-border', '--ds-surface')).toBeLessThan(3)
  })

  it('the paper of a QR code stays light with dark modules, whatever the theme', () => {
    expect(ratio('--ds-paper-ink', '--ds-paper')).toBeGreaterThanOrEqual(7)
    expect(lum(opaque('--ds-paper'))).toBeGreaterThan(0.9)
  })

  for (const [fg, bg] of SEMANTIC_PAIRS) {
    it(`${fg} on ${bg} is at least 4.5:1`, () => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5)
    })
  }

  for (const [fg, bg] of GRAPHIC_PAIRS) {
    it(`${fg} against ${bg} is at least 3:1 (large text, icons, borders, bars)`, () => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(3)
    })
  }

  it('warning is told apart from scarlet: amber hue, not red', () => {
    const [r, g] = opaque('--ds-warn')
    expect(g / r).toBeGreaterThan(0.55)
    expect(opaque('--ds-warn-tint')).not.toEqual(opaque('--ds-scarlet-tint'))
  })

  // The FrontRow pages (waves D2 and D3) set text on surfaces mixed from two tokens (an inset tile, a tinted button, a row of a panel).
  // Each pair below is one the stylesheets really use: src/styles/ds.css, components/control/acum.css, components/console/titanium-b.css.
  const mix = (a: string, pct: number, b: string): Rgb => {
    const [x, y] = [opaque(a), opaque(b)]
    return [0, 1, 2].map((i) => (x[i] * pct + y[i] * (100 - pct)) / 100) as Rgb
  }
  const MIXED: [string[], string, number, string][] = [
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3', '--ds-brand-ink'], '--ds-sunken', 55, '--ds-surface'],
    [['--ds-ink', '--ds-ink-3', '--ds-brand-ink'], '--ds-sunken', 45, '--ds-surface'],
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3'], '--ds-canvas', 70, '--ds-surface'],
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3'], '--ds-canvas', 45, '--ds-surface'],
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3'], '--ds-canvas', 40, '--ds-surface'],
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3'], '--ds-canvas', 28, '--ds-surface'],
    [['--ds-ink', '--ds-ink-3'], '--ds-canvas', 22, '--ds-surface'],
    [['--ds-ink', '--ds-ink-2', '--ds-ink-3'], '--ds-raised', 55, '--ds-surface'],
    [['--ds-brand-ink'], '--ds-brand', 9, '--ds-surface'],
    [['--ds-brand-ink', '--ds-ink'], '--ds-brand', 12, '--ds-surface'],
    [['--ds-brand-ink'], '--ds-brand', 18, '--ds-surface'],
    [['--ds-brand-ink'], '--ds-brand', 22, '--ds-surface'],
    [['--ds-ink', '--ds-scarlet-ink'], '--ds-scarlet', 12, '--ds-surface'],
    [['--ds-scarlet-ink'], '--ds-scarlet', 24, '--ds-surface'],
    [['--ds-ink', '--ds-ok-ink'], '--ds-ok', 12, '--ds-surface'],
  ]
  for (const [texts, a, pct, b] of MIXED) {
    for (const text of texts) {
      it(`${text} on ${a} ${pct}% over ${b} (a mixed surface of a page) is at least 4.5:1`, () => {
        expect(contrast(opaque(text), mix(a, pct, b))).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
  it('the amber outline of a selected item and the amber and red edges of a tinted card are at least 3:1 on a card', () => {
    for (const edge of ['--ds-brand', '--ds-warn', '--ds-scarlet', '--ds-ok']) expect(contrast(opaque(edge), opaque('--ds-surface')), edge).toBeGreaterThanOrEqual(3)
  })

  // text on a translucent material over the worst backdrop: the darkest the map can be (the night scene is close to black) and the lightest
  const BACKDROPS: [string, Rgb][] = [['night map', [8, 12, 26]], ['pure black', [0, 0, 0]], ['day map', [150, 190, 140]], ['white', [255, 255, 255]]]
  const MATERIALS: [string, string[]][] = [
    ['--ds-mat-thin', ['--ds-ink']],
    ['--ds-mat-regular', ['--ds-ink', '--ds-ink-2']],
    ['--ds-mat-chrome', ['--ds-ink', '--ds-ink-2']],
    ['--ds-mat-thick', ['--ds-ink', '--ds-ink-2', '--ds-ink-3', '--ds-brand-ink', '--ds-scarlet-ink']],
    ['--ds-pill-fill', ['--ds-ink', '--ds-ink-2']],
  ]
  for (const [mat, texts] of MATERIALS) {
    for (const [bname, back] of BACKDROPS) {
      for (const text of texts) {
        it(`${text} on ${mat} over the ${bname} is at least 4.5:1`, () => {
          const bg = over(colour(mat), back)
          expect(contrast(opaque(text), bg)).toBeGreaterThanOrEqual(4.5)
        })
      }
    }
  }
})
