import { describe, expect, it } from 'vitest'
import { clipsWithoutLink, createMissingLinks, linkOfClip } from '../../src/domain/bucla/links'
import { newStore, whoCreator } from '../studio/helpers'
import { at, clipOf, modelOf, whoHead, whoOrganizer } from './helpers'

/** Two approved clips whose links are removed, as if they had been approved before tracked links existed, and one clip still waiting. */
function world() {
  const s = newStore()
  const model = modelOf(s, 0)
  const a = clipOf(s, model, 'Veche 1')
  const b = clipOf(s, model, 'Veche 2', { start: 200 })
  clipOf(s, model, 'În așteptare', { approve: false, start: 300 })
  for (const code of [...s.buclaLinks.values()].map((l) => l.code)) s.buclaLinks.delete(code)
  s.journal.clear()
  return { s, a, b }
}

describe('linkurile clipurilor aprobate înainte să existe linkuri urmărite', () => {
  it('le găsește: doar clipurile aprobate care nu au link', () => {
    const { s, a, b } = world()
    expect(clipsWithoutLink(s).sort()).toEqual([a, b].sort())
  })

  it('șeful Social sau organizatorul le face, o dată fiecare, cu o linie de jurnal pe link și una de sumar; a doua rulare nu face nimic', () => {
    const { s, a, b } = world()
    const first = createMissingLinks(s, whoHead(s), at(900))
    expect(first).toEqual({ ok: true, value: { created: 2 } })
    expect(linkOfClip(s, a)).not.toBeNull()
    expect(linkOfClip(s, b)).not.toBeNull()
    expect(s.buclaLinks.size).toBe(2)
    expect(s.journal.all().filter((e) => e.type === 'bucla.link_created')).toHaveLength(2)
    expect(s.journal.all().filter((e) => e.type === 'bucla.links_backfilled')).toHaveLength(1)
    const codes = [...s.buclaLinks.values()].map((l) => l.code).sort()
    const journal = s.journal.all().length
    const again = createMissingLinks(s, whoOrganizer(s), at(901))
    expect(again).toEqual({ ok: true, value: { created: 0 } })
    expect([...s.buclaLinks.values()].map((l) => l.code).sort()).toEqual(codes)
    expect(s.journal.all()).toHaveLength(journal)
    expect(clipsWithoutLink(s)).toEqual([])
  })

  it('un creator simplu nu poate, iar un clip oprit sau neaprobat nu primește link', () => {
    const { s, a } = world()
    expect(createMissingLinks(s, whoCreator(s), at(900)).ok).toBe(false)
    expect(s.buclaLinks.size).toBe(0)
    s.studioClips.set(a, { ...s.studioClips.get(a)!, status: 'oprit', stopped_reason: 'oprit' })
    expect(createMissingLinks(s, whoHead(s), at(900))).toEqual({ ok: true, value: { created: 1 } })
    expect(linkOfClip(s, a)).toBeNull()
  })
})
