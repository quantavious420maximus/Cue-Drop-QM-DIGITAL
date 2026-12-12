import { describe, expect, it } from 'vitest'
import { controlState } from '../../src/domain/control/state'
import { issuesAt } from '../../src/domain/control/issues'
import { takeAction } from '../../src/domain/control/take'
import { advanceScenarios, currentRun, nextStep, startScenario } from '../../src/domain/scenarii/engine'
import { wallState } from '../../src/domain/scenarii/wall'
import { decisionsOf } from '../../src/domain/structura/decisions'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { fullStore } from '../integration/helpers'
import { at, countOf, runAuto, T0 } from './helpers'

const ID = 'sectorul-din-fata-scenei-se-aglomereaza'
const KEY = 'sector_aglomerat:sector-1'

describe('scenariul „Sectorul din fața scenei mari se aglomerează”', () => {
  it('automat: pune ceasul seara, porneste un șuvoi, vede problema, trimite echipa o singură dată, apoi o rezolvă', async () => {
    const s = fullStore()
    await runAuto(s, ID)
    expect(currentRun(s)?.status).toBe('terminat')
    expect(controlState(s).surges).toHaveLength(1)
    expect(controlState(s).clock_offset_min).not.toBe(0)
    expect(countOf(s, 'control.action_taken')).toBe(1)
    expect(decisionsOf(s)).toHaveLength(1)
    const d = decisionsOf(s)[0]
    expect(d.what).toMatch(/Zona Beach, Please! Stage/)
    expect(d.chosen).toMatch(/Trimite \d+ oameni/)
    expect(controlState(s).deployments.length).toBeGreaterThan(0)
    // după câteva minute de timp simulat problema nu mai e în listă
    const later = at(75 + 12 * 60)
    expect(issuesAt(s, later).some((i) => i.key === KEY)).toBe(false)
    expect(telemetryAt(s, later).sectors.find((x) => x.id === 'sector-1')!.fill).toBeLessThan(0.85)
  })

  it('manual: pas cu pas, la fel', async () => {
    const s = fullStore()
    startScenario(s, ID, 'manual', T0)
    for (let i = 0; i < 5; i++) await nextStep(s, at(i * 10))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(countOf(s, 'control.action_taken')).toBe(1)
    expect(decisionsOf(s)).toHaveLength(1)
  })

  it('dacă un om a acționat deja, scenariul nu repetă acțiunea', async () => {
    const s = fullStore()
    startScenario(s, ID, 'automat', T0)
    await advanceScenarios(s, T0)
    const t = at(12)
    const issue = issuesAt(s, t).find((i) => i.key === KEY)
    expect(issue, 'problema apare după șuvoi').toBeDefined()
    const human = takeAction(s, KEY, 'anunt', issue!.chain.decides!.id, t)
    expect(human.ok).toBe(true)
    for (let sec = 13; sec <= 90; sec++) await advanceScenarios(s, at(sec))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(countOf(s, 'control.action_taken')).toBe(1)
    expect(decisionsOf(s)).toHaveLength(1)
    expect(controlState(s).deployments).toHaveLength(0)
  })

  it('se joacă a doua oară fără să strice nimic și apare pe perete cu trei panouri', async () => {
    const s = fullStore()
    const wall = wallState(s, T0, { scenario: ID })
    expect(wall.panes.map((p) => p.href)).toEqual(['/control', '/control?ca=F47', '/program'])
    expect(wall.scenario?.steps).toBe(5)
    await runAuto(s, ID)
    expect(startScenario(s, ID, 'automat', at(300)).ok).toBe(true)
  })
})
