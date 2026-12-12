import { describe, expect, it } from 'vitest'
import { EVENT_COOKIE, eventAwarePath, eventIdText, resolveActive, safePath } from '../../src/domain/evenimente/active'
import { NOW, ORGANIZER, OWNER, postAccess, roleAccess, withEvent } from './helpers'

describe('evenimentul în care lucrezi', () => {
  it('fără cookie rămâne evenimentul de demo, care e implicit', () => {
    const { real } = withEvent()
    expect(resolveActive(real, ORGANIZER, undefined)).toEqual({ kind: 'demo' })
    expect(resolveActive(real, OWNER, '')).toEqual({ kind: 'demo' })
  })
  it('organizatorul și proprietarul trec la evenimentul din cookie și se întorc când cookie-ul dispare', () => {
    const { real, event } = withEvent()
    for (const who of [ORGANIZER, OWNER]) {
      const there = resolveActive(real, who, event.id)
      expect(there.kind).toBe('event')
      expect(there.kind === 'event' && there.event.id).toBe(event.id)
      expect(resolveActive(real, who, undefined)).toEqual({ kind: 'demo' })
    }
  })
  it('un cookie spre un eveniment care nu există, sau scris greșit, e tot demo', () => {
    const { real } = withEvent()
    for (const c of ['ev9', 'EV1', 'ev1;x', '../ev1', 'demo', 42, null, {}]) expect(resolveActive(real, ORGANIZER, c)).toEqual({ kind: 'demo' })
  })
  it('nimeni altcineva nu ajunge în eveniment, nici cu cookie-ul în mână', () => {
    const { real, event, view } = withEvent()
    const head = [...real.posts.values()].find((p) => p.level === 'sef_departament')!
    for (const who of [postAccess(head.id), roleAccess({ role: 'client', sub: '-' }), roleAccess({ role: 'artist', sub: 'x' }), roleAccess({ role: 'echipa', sub: '-' }), null]) {
      expect(resolveActive(real, who, event.id)).toEqual({ kind: 'demo' })
    }
    expect(view.posts.size).toBeGreaterThan(0)
  })
  it('înțelege doar identificatori de eveniment', () => {
    expect(eventIdText('ev1')).toBe('ev1')
    expect(eventIdText('ev12')).toBe('ev12')
    expect(eventIdText('ev')).toBeNull()
    expect(eventIdText(undefined)).toBeNull()
    expect(EVENT_COOKIE).toBe('scena_eveniment')
    expect(NOW).toBeTruthy()
  })
})

describe('paginile care știu de mai multe evenimente', () => {
  it.each(['/consola/oameni', '/consola/oameni/', '/consola/acreditari', '/consola/evenimente', '/consola/evenimente/ev1', '/consola/evenimente/nou'])('%s se arată', (p) => expect(eventAwarePath(p)).toBe(true))
  it.each(['/control', '/consola', '/consola/venituri', '/consola/structura', '/consola/oameni-altceva', '/consola/evenimente-x', '/regie', '/qr', '/consola/poarta', '/%E0%A4%A'])('%s arată doar evenimentul de demo', (p) => expect(eventAwarePath(p)).toBe(false))
})

describe('unde duce întoarcerea după o comutare', () => {
  it.each(['/control', '/consola/oameni', '/consola/evenimente/ev1', '/consola/venituri'])('%s e un drum bun', (p) => expect(safePath(p, '/x')).toBe(p))
  it.each(['//evil.example', 'https://evil.example', '/a/../b', '/a?x=1', '/a b', 'consola', '', undefined, 5, '/\\evil'])('%j nu e, și se întoarce la lista de evenimente', (p) => expect(safePath(p, '/x')).toBe('/x'))
})
