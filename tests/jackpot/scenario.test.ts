import { describe, expect, it, vi } from 'vitest'
import { advanceScenarios, currentRun, startScenario } from '../../src/domain/scenarii/engine'
import { clipsFor } from '../../src/domain/studio/views'
import { countOf, runAuto } from '../scenarii/helpers'
import { newStore, readyModel, whoOwner } from '../studio/helpers'

const ID = 'jackpot-de-la-piesa-la-sase-clipuri-aprobate'

describe('scenariul „Jackpot: de la piesă la șase clipuri aprobate”', () => {
  it('rulează automat de la acord la șase clipuri programate, fără cereri în afară și fără model', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('fără rețea în scenariu'))
    try {
      const s = newStore()
      await runAuto(s, ID, 300)
      expect(currentRun(s)).toMatchObject({ status: 'terminat', done_steps: 9 })
      const clips = [...s.studioClips.values()]
      expect(clips).toHaveLength(6)
      expect(clips.every((c) => c.kind === 'jackpot' && c.status === 'programat' && c.jackpot?.brain === 'local' && c.decision_id)).toBe(true)
      expect(new Set(clips.map((c) => c.jackpot?.style_id)).size).toBe(5)
      expect(clips[0].jackpot?.edit_note).toMatch(/Editat de .*hook/)
      expect(countOf(s, 'studio.clip_decided')).toBe(6)
      expect(countOf(s, 'studio.clip_scheduled')).toBe(6)
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      fetchSpy.mockRestore()
    }
  })
  it('folosește un model deja gata, fără să refacă acordul', async () => {
    const s = newStore()
    const r = readyModel(s)
    const T = new Date(r.ready_at.getTime() + 10_000)
    startScenario(s, ID, 'automat', T)
    for (let sec = 0; sec <= 200; sec++) await advanceScenarios(s, new Date(T.getTime() + sec * 1000))
    expect(s.studioConsents.size).toBe(1)
    expect(clipsFor(s, whoOwner(s), new Date(T.getTime() + 200_000)).filter((c) => c.jackpot)).toHaveLength(6)
  })
  it('un pas dat prea devreme nu inventează nimic', async () => {
    const s = newStore()
    startScenario(s, ID, 'manual', new Date())
    expect(s.studioClips.size).toBe(0)
  })
})
