import { readFileSync } from 'node:fs'
import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/control' }))

import { LiveBar } from '../../src/components/live/live-bar'
import { DICT } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'

describe('the language reaches every client component the same on the server and in the browser', () => {
  it('each streamed boundary of the console shell carries the language as its own value', () => {
    const src = readFileSync('src/components/shell/console-shell.tsx', 'utf8')
    const boundaries = src.match(/async function \w+\(/g) ?? []
    const providers = src.match(/<LangProvider lang=\{lang\}>/g) ?? []
    expect(boundaries.length).toBeGreaterThan(1)
    expect(providers.length).toBe(boundaries.length)
  })

  it('the live badge draws the same text for the language it is given, in both languages', () => {
    for (const lang of ['ro', 'en'] as const) {
      const html = renderToStaticMarkup(createElement(LangProvider, { lang } as ComponentProps<typeof LangProvider>, createElement(LiveBar, { role: 'organizator' })))
      expect(html).toContain(`title="${DICT[lang]['live.on']}"`)
    }
  })
})
