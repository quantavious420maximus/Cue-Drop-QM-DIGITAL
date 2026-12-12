import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Every colour, easing and duration of the interface comes from the tokens (src/styles/tokens.css). Nothing under src/app or
 * src/components may carry a raw hex colour, a cubic-bezier() or a duration in milliseconds on a transition or animation.
 * Out of scope: src/styles (where the tokens live) and the 3D scene (src/components/harta3d), whose materials are lit and tinted
 * in the renderer, not styled. A line that must keep a literal says why with `ds-allow-raw: reason` in a comment on the same line.
 */
const ROOTS = ['src/app', 'src/components']
const SKIP_DIRS = new Set([join('src', 'components', 'harta3d')])

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return SKIP_DIRS.has(path) ? [] : walk(path)
    return /\.(tsx?|css)$/.test(name) ? [path] : []
  })
}

const HEX = /(?<![&\w])#[0-9a-fA-F]{3,8}\b(?![-\w])/
const BEZIER = /cubic-bezier\(/
const MS = /\b\d+(?:\.\d+)?ms\b/
const TIMED = /transition|animation|duration|delay/
const TAILWIND_TIMING = /\b(?:duration|delay)-\d+\b|\bease-\[/

function violations(path: string): string[] {
  const found: string[] = []
  readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
    if (line.includes('ds-allow-raw')) return
    const where = `${path}:${i + 1}`
    if (HEX.test(line)) found.push(`${where} raw hex colour: ${line.trim().slice(0, 100)}`)
    if (BEZIER.test(line)) found.push(`${where} raw cubic-bezier: ${line.trim().slice(0, 100)}`)
    if (MS.test(line) && TIMED.test(line)) found.push(`${where} raw millisecond duration: ${line.trim().slice(0, 100)}`)
    if (TAILWIND_TIMING.test(line)) found.push(`${where} raw tailwind duration or easing: ${line.trim().slice(0, 100)}`)
  })
  return found
}

describe('fără valori brute în afara tokenilor', () => {
  const files = ROOTS.flatMap(walk)

  it('verifică fișierele din src/app și src/components, fără scena 3D', () => {
    expect(files.length).toBeGreaterThan(100)
    expect(files.some((f) => f.includes('harta3d'))).toBe(false)
  })

  it('niciun hex, niciun cubic-bezier, nicio durată în ms pe o tranziție sau animație', () => {
    expect(files.flatMap(violations)).toEqual([])
  })

  it('detectorul prinde ce trebuie', () => {
    const bad = ['color: #2c99d6;', 'transition: opacity 200ms ease;', 'ease: cubic-bezier(0.2, 0, 0, 1)', 'className="duration-300"']
    for (const line of bad) {
      const hit = HEX.test(line) || BEZIER.test(line) || (MS.test(line) && TIMED.test(line)) || TAILWIND_TIMING.test(line)
      expect(hit, line).toBe(true)
    }
    const fine = ['color: var(--ds-brand);', 'href="#main"', 'transition: transform var(--ds-dur-move) var(--ds-ease-smooth);', '&#8217;']
    for (const line of fine) expect(HEX.test(line) || BEZIER.test(line) || (MS.test(line) && TIMED.test(line)) || TAILWIND_TIMING.test(line), line).toBe(false)
  })
})
