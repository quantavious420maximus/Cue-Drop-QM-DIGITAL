import { describe, expect, it } from 'vitest'
import { deployedPosts } from '../../src/domain/control/deployments'
import { controlState } from '../../src/domain/control/state'
import { advanceScenarios, currentRun, nextStep, startScenario } from '../../src/domain/scenarii/engine'
import { wallState } from '../../src/domain/scenarii/wall'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { incidentLog, incidentRows } from '../../src/domain/siguranta/incident-log'
import { activeEvacuation, evacuationAt, sigurantaState } from '../../src/domain/siguranta/state'
import { announcementsFor } from '../../src/domain/teren/announcements'
import { terenState } from '../../src/domain/teren/state'
import { fullStore } from '../integration/helpers'
import { T0 } from '../scenarii/helpers'

const ID = 'evacuare-partiala-a-sectorului-scenei-mari'
const sec = (n: number) => new Date(T0.getTime() + n * 1000)

describe('exercițiul „Evacuare parțială a sectorului scenei mari”', () => {
  it('pas cu pas: evacuarea e marcată exercițiu pe fiecare ecran, rulează accelerat și după ultimul pas nu rămâne nimic activ', async () => {
    const s = fullStore()
    const clockBefore = controlState(s).clock_offset_min
    expect(startScenario(s, ID, 'manual', T0).ok).toBe(true)
    await nextStep(s, T0) // the plan is worked out: nothing is started
    expect(activeEvacuation(s)).toBeNull()
    await nextStep(s, sec(10)) // confirmed
    const e = activeEvacuation(s)!
    expect(e.exercise).toBe(true)
    expect(e.time_scale).toBe(15)
    expect(e.plan.sector_ids).toEqual(['sector-1'])
    expect(store(s).decisions.get(e.decision_id!)?.what).toMatch(/^EXERCIȚIU/)
    // the wall, the participants and the journal all say exercise
    expect(wallState(s, sec(30)).evacuation?.exercise).toBe(true)
    const note = announcementsFor(s, null, sec(30)).list[0]
    expect(note.title).toMatch(/^EXERCIȚIU/)
    expect(terenState(s).requests.every((r) => r.by_label.includes('EXERCIȚIU') || r.issue_key !== `evacuare:${e.id}`)).toBe(true)
    expect(incidentRows(s, sec(30), ALL_SCOPE).find((r) => r.key.startsWith('evacuare:'))?.title).toMatch(/^EXERCIȚIU/)
    expect(deployedPosts(s, sec(40)).size).toBeGreaterThan(0)
    await nextStep(s, sec(22))
    await nextStep(s, sec(45))
    await nextStep(s, sec(70)) // ended in two steps
    expect(activeEvacuation(s)).toBeNull()
    await nextStep(s, sec(82))
    expect(currentRun(s)?.status).toBe('terminat')
    const after = sec(83)
    // nothing of it is left active
    expect(evacuationAt(s, after)).toBeNull()
    expect(wallState(s, after).evacuation).toBeNull()
    expect(announcementsFor(s, null, after).list).toEqual([])
    expect(terenState(s).announcements.filter((a) => Date.parse(a.valid_until) > after.getTime())).toEqual([])
    expect(deployedPosts(s, new Date(after.getTime() + 60 * 60_000)).size).toBe(0)
    expect(controlState(s).clock_offset_min).toBe(clockBefore)
    // the journal keeps it all
    const ev = sigurantaState(s).evacuations[0]
    const log = incidentLog(s, after, ALL_SCOPE, `evacuare:${ev.id}`)
    if (!log.ok) throw new Error('log')
    expect(log.value.exercise).toBe(true)
    expect(log.value.closed_at).not.toBeNull()
    expect(log.value.entries.some((x) => x.kind === 'inchis')).toBe(true)
  })

  it('automat, de la început la sfârșit', async () => {
    const s = fullStore()
    expect(startScenario(s, ID, 'automat', T0).ok).toBe(true)
    await advanceScenarios(s, sec(90))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(activeEvacuation(s)).toBeNull()
    expect(sigurantaState(s).evacuations).toHaveLength(1)
  })

  it('nu pornește cât o evacuare e în curs', async () => {
    const s = fullStore()
    startScenario(s, ID, 'manual', T0)
    await nextStep(s, T0)
    await nextStep(s, sec(10))
    // a second run is refused while the first is going
    expect(startScenario(s, ID, 'manual', sec(11)).ok).toBe(false)
  })
})

const store = (s: ReturnType<typeof fullStore>) => s
