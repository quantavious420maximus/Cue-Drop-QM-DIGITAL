import { describe, expect, it } from 'vitest'
import { advanceScenarios, currentRun, nextStep, startScenario, waitingReason } from '../../src/domain/scenarii/engine'
import { studioAct } from '../../src/domain/scenarii/studio'
import { readyModels } from '../../src/domain/studio/models'
import { fullStore } from '../integration/helpers'
import { at, countOf, T0 } from './helpers'

const ID = 'de-la-scanare-la-clip-aprobat'

describe('scenariul Studio: nu raportează un pas care nu s-a întâmplat', () => {
  it('pas cu pas, „modelul e gata” nu trece cât timp antrenarea simulată nu s-a terminat, și spune de ce; trece când s-a terminat', async () => {
    const s = fullStore()
    expect(startScenario(s, ID, 'manual', T0).ok).toBe(true)
    // consent, files, approval, the start of training: each is its own step and each can be done at once
    for (let i = 1; i <= 3; i++) expect(await nextStep(s, at(i * 10))).toMatchObject({ ok: true, value: { done_steps: i } })
    // approved at 30 s: the pause is 6 s, so at 31 s the training has not begun
    const early = await nextStep(s, at(31))
    expect(early).toMatchObject({ ok: false, errors: [{ code: 'STEP_WAITING' }] })
    expect(currentRun(s)?.done_steps).toBe(3)
    expect(await nextStep(s, at(40))).toMatchObject({ ok: true, value: { done_steps: 4 } }) // training is going on: this step is true now
    // the next step says the model is ready: it is not (6 s of pause and 45 s of training from the approval)
    const waiting = await nextStep(s, at(50))
    expect(waiting).toMatchObject({ ok: false, errors: [{ code: 'STEP_WAITING', message: expect.stringContaining('se antrenează') }] })
    expect(currentRun(s)?.done_steps).toBe(4)
    expect(waitingReason(s, at(50))).toContain('se antrenează')
    expect(readyModels(s, at(50))).toHaveLength(0)
    expect(await nextStep(s, at(30 + 52))).toMatchObject({ ok: true, value: { done_steps: 5 } })
    expect(readyModels(s, at(82))).toHaveLength(1)
    expect(waitingReason(s, at(82))).toBeNull()
    // the clip is made only now, from a ready model
    expect(await nextStep(s, at(83))).toMatchObject({ ok: true, value: { done_steps: 6 } })
    expect(s.studioClips.size).toBe(1)
    expect(countOf(s, 'scenario.step')).toBe(6)
  })

  it('automat: un ceas care vine târziu la aprobare nu face ca „modelul e gata” să se raporteze înainte să fie gata; scenariul așteaptă și apoi termină', async () => {
    const s = fullStore()
    startScenario(s, ID, 'automat', T0)
    // the poll was late: the first steps ran at 30 s, so the model is ready at 30 + 51 = 81 s, after the 72 s of the step
    await advanceScenarios(s, at(0))
    await advanceScenarios(s, at(8))
    await advanceScenarios(s, at(30)) // approves the scan at 30 s
    expect(currentRun(s)?.done_steps).toBe(3)
    await advanceScenarios(s, at(72)) // time is due for steps 4 and 5; the model is not ready
    expect(currentRun(s)?.done_steps).toBe(4)
    expect(readyModels(s, at(72))).toHaveLength(0)
    expect(s.studioClips.size).toBe(0)
    await advanceScenarios(s, at(74))
    expect(currentRun(s)?.done_steps).toBe(4)
    await advanceScenarios(s, at(76))
    expect(currentRun(s)?.done_steps).toBe(4)
    await advanceScenarios(s, at(82))
    expect(readyModels(s, at(82))).toHaveLength(1)
    await advanceScenarios(s, at(200))
    expect(currentRun(s)).toMatchObject({ status: 'terminat', done_steps: 9 })
    expect([...s.studioClips.values()].map((c) => c.status)).toEqual(['programat'])
  })

  it('dacă un om a făcut deja pasul, scenariul nu se oprește la el', async () => {
    const s = fullStore()
    expect(studioAct(s)).not.toBeNull()
    startScenario(s, ID, 'manual', T0)
    expect(await nextStep(s, at(1))).toMatchObject({ ok: true })
    expect(waitingReason(s, at(1))).toBeNull() // the consent is there: the files can go
  })
})
