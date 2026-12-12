import { describe, expect, it, vi } from 'vitest'
import { advanceScenarios, currentRun, nextStep, startScenario } from '../../src/domain/scenarii/engine'
import { studioAct } from '../../src/domain/scenarii/studio'
import { liveSince } from '../../src/domain/live/since'
import { decideScan, liveScanOf } from '../../src/domain/studio/scans'
import { clipsFor } from '../../src/domain/studio/views'
import { countOf, runAuto } from '../scenarii/helpers'
import { newStore, whoOrganizer, whoOwner } from './helpers'

describe('scenariul „De la scanare la clip aprobat”', () => {
  it('rulează automat de la acord la clip programat, prin aceleași funcții, fără nicio cerere în afară', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Studio nu face cereri în afară'))
    try {
      const s = newStore()
      await runAuto(s, 'de-la-scanare-la-clip-aprobat', 200)
      expect(currentRun(s)).toMatchObject({ status: 'terminat', done_steps: 9 })
      const act = studioAct(s)!
      expect([...s.studioConsents.values()]).toHaveLength(1)
      expect([...s.studioScans.values()][0]).toMatchObject({ act: act.slug, status: 'aprobata' })
      const [clip] = [...s.studioClips.values()]
      expect(clip).toMatchObject({ status: 'programat', act: act.slug })
      expect(clip.decision_id).not.toBeNull()
      expect(countOf(s, 'studio.scan_decided')).toBe(1)
      expect(countOf(s, 'studio.clip_decided')).toBe(1)
      expect(countOf(s, 'studio.clip_scheduled')).toBe(1)
      // two recorded decisions: the organiser's on the scan, the head's on the clip
      expect([...s.decisions.values()].filter((d) => d.what.startsWith('Studio:'))).toHaveLength(2)
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      fetchSpy.mockRestore()
    }
  })

  it('ce face un om înaintea scenariului nu se repetă: organizatorul a aprobat deja scanarea', async () => {
    const s = newStore()
    startScenario(s, 'de-la-scanare-la-clip-aprobat', 'automat', new Date('2026-11-26T12:00:00Z'))
    const t = (sec: number) => new Date(Date.parse('2026-11-26T12:00:00Z') + sec * 1000)
    await advanceScenarios(s, t(0))
    await advanceScenarios(s, t(8))
    const scan = [...s.studioScans.values()][0]
    expect(decideScan(s, whoOrganizer(s), { scan_id: scan.id, approve: true }, t(10)).ok).toBe(true)
    for (let sec = 11; sec <= 200; sec++) await advanceScenarios(s, t(sec))
    expect(countOf(s, 'studio.scan_decided')).toBe(1)
    expect(liveSince(s, 0, 'organizator', undefined).events.length).toBeGreaterThan(0)
    expect(clipsFor(s, whoOwner(s), t(200))).toHaveLength(1)
  })

  it('pornește pe datele de început', () => {
    const s = newStore()
    expect(startScenario(s, 'de-la-scanare-la-clip-aprobat', 'manual', new Date()).ok).toBe(true)
  })

  it('pas cu pas, într-un ritm prea grăbit, nu raportează pașii care nu s-au întâmplat: scenariul așteaptă modelul și nu inventează niciun clip', async () => {
    const s = newStore()
    const T = new Date('2026-11-26T12:00:00Z')
    startScenario(s, 'de-la-scanare-la-clip-aprobat', 'manual', T)
    const results = []
    for (let i = 0; i < 9; i++) results.push(await nextStep(s, new Date(T.getTime() + i * 1000)))
    expect(results.filter((r) => r.ok).length).toBeLessThan(9)
    expect(currentRun(s)?.status).toBe('in_curs')
    expect(currentRun(s)?.done_steps).toBeLessThan(5) // „the model is ready” was never reported
    expect(s.studioClips.size).toBe(0) // the model was not ready yet: nothing invented
    expect(liveScanOf(s, studioAct(s)!.slug)?.status).toBe('aprobata')
  })

  it('un act cu acord deja dat blochează pornirea', async () => {
    const s = newStore()
    await runAuto(s, 'de-la-scanare-la-clip-aprobat', 200)
    expect(startScenario(s, 'de-la-scanare-la-clip-aprobat', 'manual', new Date('2026-11-26T13:00:00Z'))).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED' }] })
  })
})
