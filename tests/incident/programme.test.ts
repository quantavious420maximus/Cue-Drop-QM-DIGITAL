import { describe, expect, it } from 'vitest'
import { decideIncident } from '../../src/domain/incident/decide'
import { programmeDays } from '../../src/domain/incident/programme'
import { reportFromArtist } from '../../src/domain/incident/report'
import { applyMove } from '../../src/domain/logistica/move'
import { genericStore as fullStore, NOW } from '../integration/helpers'

const find = (s: ReturnType<typeof fullStore>, id: string) => programmeDays(s).flatMap((d) => d.stages.flatMap((st) => st.slots.map((x) => ({ ...x, day: d.day, stage: st.stage })))).find((x) => x.id === id)

describe('programul public', () => {
  it('trei zile, patru scene, actele în ordinea timpului, fără nimic marcat la început', () => {
    const days = programmeDays(fullStore())
    expect(days.map((d) => d.day)).toEqual(['2027-07-07', '2027-07-08', '2027-07-09'])
    expect(days[0].stages.map((s) => s.stage)).toEqual(['Scenă 1', 'Scenă 2'])
    expect(new Set(days.flatMap((d) => d.stages.map((s) => s.stage)))).toEqual(new Set(['Scenă 1', 'Scenă 2', 'Scenă 3', 'Scenă 4']))
    expect(days.flatMap((d) => d.stages.flatMap((s) => s.slots)).every((s) => s.status === 'normal' && s.note === null)).toBe(true)
  })

  it('un concert mutat e „modificat”, cu ora de dinainte; unul anulat e anulat', () => {
    const s = fullStore()
    applyMove(s, 'slot:2027-07-08-mare-nisip', '2027-07-08T22:00', 'test', NOW)
    expect(find(s, 'slot:2027-07-08-mare-nisip')).toMatchObject({ status: 'modificat', start: '22:00', note: 'Înainte începea pe 8 iulie, 21:30.' })
    const r = reportFromArtist(s, { act: 'valurile-de-hartie', kind: 'anulare', reason: 'tehnic' }, NOW)
    if (!r.ok) throw new Error('r')
    expect(decideIncident(s, r.value.id, { option: 'anuleaza', fan_choices: ['alta_zi'], by: 'x' }, NOW).ok).toBe(true)
    expect(find(s, 'slot:2027-07-08-mica-valuri')).toMatchObject({ status: 'anulat', note: 'Concertul nu mai are loc.' })
  })

  it('un act înlocuit rămâne în același loc, cu numele nou și marcat', () => {
    const s = fullStore()
    const r = reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'altul' }, NOW)
    if (!r.ok) throw new Error('r')
    const d = decideIncident(s, r.value.id, { option: 'inlocuieste:duo-umbrela-rosie', fan_choices: ['alta_zi'], by: 'x' }, NOW)
    if (!d.ok) throw new Error('d')
    expect(find(s, 'slot:2027-07-08-mare-nisip')).toMatchObject({ act: 'Duo Umbrela Roșie', status: 'modificat', day: '2027-07-08' })
  })
})
