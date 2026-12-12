import { describe, expect, it } from 'vitest'
import { ALLOWED_HREFS, PITCH_STEPS } from '../../src/domain/prezentare/steps'
import { STUDIO_DEMO } from '../../src/domain/fanstudio/templates'

describe('Studioul pe scenă', () => {
  it('pasul „clipul” are un buton care deschide studioul cu un clip făcut pe loc; pașii rămân 20', () => {
    expect(PITCH_STEPS).toHaveLength(20)
    const clip = PITCH_STEPS.find((s) => s.id === 'clipul')!
    expect(clip.actions.map((a) => a.id)).toEqual(['explodeaza', 'organizator', 'studio'])
    expect(clip.actions.find((a) => a.id === 'studio')).toMatchObject({ kind: 'open', href: STUDIO_DEMO })
    expect(STUDIO_DEMO).toBe('/consola/studio/fani/vertical?demo=1')
    expect(ALLOWED_HREFS.has(STUDIO_DEMO)).toBe(true)
  })
})
