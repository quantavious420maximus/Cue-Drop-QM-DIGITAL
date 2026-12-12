import { describe, expect, it } from 'vitest'
import { DEFAULT_MINUTE, lightingAt, minuteOfClock } from '../../src/components/harta3d/daylight'

const at = (h: number, m = 0) => lightingAt(h * 60 + m)

describe('lumina după ora ceasului simulat', () => {
  it('zi înainte de 19:00, apus seara, noapte după 22:00', () => {
    for (const [h, m] of [[7, 0], [12, 0], [16, 30], [18, 59]]) expect(at(h, m).phase, `${h}:${m}`).toBe('zi')
    for (const [h, m] of [[19, 45], [20, 0], [20, 30], [21, 0]]) expect(at(h, m).phase, `${h}:${m}`).toBe('apus')
    for (const [h, m] of [[22, 30], [23, 30], [1, 0], [3, 0], [4, 30]]) expect(at(h, m).phase, `${h}:${m}`).toBe('noapte')
  })

  it('ziua e luminoasă și fără stele, noaptea e întunecată cu stele, apusul e între ele', () => {
    const day = at(13)
    const dusk = at(20, 15)
    const night = at(23, 45)
    expect(day.stars).toBe(0)
    expect(night.stars).toBe(1)
    expect(day.hemiIntensity).toBeGreaterThan(dusk.hemiIntensity)
    expect(dusk.hemiIntensity).toBeGreaterThan(night.hemiIntensity)
    expect(day.dark).toBeLessThan(dusk.dark)
    expect(dusk.dark).toBeLessThan(night.dark)
    // soarele coboară spre orizont la apus și nu mai e aproape deloc noaptea
    expect(day.sunPosition[1]).toBeGreaterThan(dusk.sunPosition[1])
    expect(day.sunIntensity).toBeGreaterThan(night.sunIntensity)
    expect(dusk.skyHorizon).not.toBe(day.skyHorizon)
  })

  it('trecerile sunt line: nicio săritură mare de la un minut la altul', () => {
    let prev = at(0)
    for (let m = 1; m < 1440; m++) {
      const l = lightingAt(m)
      expect(Math.abs(l.hemiIntensity - prev.hemiIntensity)).toBeLessThan(0.08)
      expect(Math.abs(l.dark - prev.dark)).toBeLessThan(0.08)
      prev = l
    }
  })

  it('citește ora din ceasul de pe ecran și se întoarce pe apus fără ceas', () => {
    expect(minuteOfClock('20:21')).toBe(20 * 60 + 21)
    expect(minuteOfClock('7:05')).toBe(7 * 60 + 5)
    expect(minuteOfClock('25:00')).toBeNull()
    expect(minuteOfClock(undefined)).toBeNull()
    expect(lightingAt(DEFAULT_MINUTE).phase).toBe('apus')
  })
})
