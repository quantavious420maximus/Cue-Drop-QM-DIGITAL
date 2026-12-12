import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (p: string) => readFileSync(p, 'utf8')

describe('Event Control is exactly as tall as the window', () => {
  const css = read('src/components/control/control.css')
  const room = read('src/components/control/control-room.tsx')
  const map = read('src/components/control/control-map.tsx')
  it('lets every flex ancestor of the room shrink, so a tall list cannot push the page past the window', () => {
    expect(css).toMatch(/html\[data-control-room\] body \.ds-page \{ min-height: 0; \}/)
    expect(css).toMatch(/html\[data-control-room\] body \.control-zone > main \{[^}]*min-height: 0/)
    expect(css).toMatch(/html\[data-control-room\] body \{ height: 100dvh; overflow: hidden; \}/)
  })
  it('gives the grid of the room a bounded row, and the map fills its frame without its own content height', () => {
    expect(room).toContain('lg:grid-rows-[minmax(0,1fr)]')
    expect(map).toContain('className="map-surface absolute inset-0"')
  })
  it('still locks the page to the window only on a wide and tall screen: a short window scrolls', () => {
    expect(css).toMatch(/@media \(min-width: 1024px\) and \(min-height: 860px\) \{\s*html\[data-control-room\] body \{ height: 100dvh; overflow: hidden; \}/)
    // the only other thing that stops the page scrolling is the full screen, which is the window and nothing more
    const screen = read('src/components/control/map-screen.css')
    expect(screen.match(/body:has\([^)]*\) \{ overflow: hidden; \}/g)).toEqual(["html[data-control-room] body:has(.control-room[data-full='true']) { overflow: hidden; }"].map((r) => r.replace('html[data-control-room] ', '')))
    expect(screen).toContain("html[data-control-room] body:has(.control-room[data-full='true']) { overflow: hidden; }")
  })
  it('switches the page lock on only while the room is on screen: a page left mounted but hidden does not lock the next pages', () => {
    // the mark is set by an effect of the room (effects are cleaned up while a page is hidden), never by body:has(.control-room)
    expect(room).toMatch(/html\.setAttribute\('data-control-room', ''\)/)
    expect(room).toMatch(/return \(\) => html\.removeAttribute\('data-control-room'\)/)
    for (const f of ['src/components/control/control.css', 'src/components/control/map-screen.css', 'src/app/globals.css', 'src/styles/ds.css', 'src/components/tour/tour.css']) {
      for (const line of read(f).split('\n').filter((l) => l.includes(':has(.control-room'))) expect(line, f).toContain('[data-control-room]')
    }
  })
})
