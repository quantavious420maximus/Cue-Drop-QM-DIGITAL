import { PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'
import { MAX_BOOST, personBoost } from '../../src/components/harta3d/people'

describe('oamenii se citesc și de departe', () => {
  const camera = new PerspectiveCamera(38)

  it('de aproape au mărimea lor, de departe cresc până la o limită', () => {
    expect(personBoost(camera, 20, 800)).toBe(1)
    const far = personBoost(camera, 190, 800)
    expect(far).toBeGreaterThan(2)
    expect(far).toBeLessThanOrEqual(MAX_BOOST)
    expect(personBoost(camera, 5000, 800)).toBe(MAX_BOOST)
  })

  it('cu cât vederea e mai largă, cu atât sunt mai mari, și un ecran mai înalt îi face mai mici pe ecran la aceeași depărtare', () => {
    expect(personBoost(camera, 150, 800)).toBeLessThan(personBoost(camera, 220, 800))
    expect(personBoost(camera, 190, 1600)).toBeLessThan(personBoost(camera, 190, 600))
  })
})
