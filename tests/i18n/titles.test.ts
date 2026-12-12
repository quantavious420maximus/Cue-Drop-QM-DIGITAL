import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { knownTitle } from '../../src/lib/i18n/titles'

const pages = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? pages(p) : n === 'page.tsx' ? [p] : []
  })

describe('titlurile paginilor, în ambele limbi', () => {
  const files = pages('src/app')
  it('fiecare pagină își ia titlul prin pageTitle, cu engleză', () => {
    const missing: string[] = []
    for (const f of files) {
      const s = readFileSync(f, 'utf8')
      const m = /pageTitle\('((?:[^'\\]|\\.)+)'\)/.exec(s)
      if (m && !knownTitle(m[1].replace(/\\'/g, "'"))) missing.push(`${f}: ${m[1]}`)
      if (/export const metadata = \{ title: '[^']* · Orbit Nibiru' \}/.test(s)) missing.push(`${f}: titlu fix, doar în română`)
    }
    expect(missing).toEqual([])
  })
})
