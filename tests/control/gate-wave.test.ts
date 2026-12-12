import { expect, it } from 'vitest'
import { toScene } from '../../src/components/harta3d/adapter'
import { crowdInputOf, graphOf } from '../../src/components/harta3d/crowd/input'
import { planCrowd } from '../../src/components/harta3d/crowd/plan'
import { packPlan } from '../../src/components/harta3d/crowd/pack'
import { hashText } from '../../src/components/harta3d/coords'
import { simulateIncident } from '../../src/domain/control/drill'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { mapData } from '../../src/domain/structura/map-data'
import { decorOf } from '../../src/domain/structura/layouts'
import { at, controlStore, setControl } from './helpers'

it('turns the report into an exterior line, arrivals and a lane through the scanner', () => {
  const store = controlStore()
  const now = at(23)
  const data = mapData(store, now)
  const model = toScene(data)
  const decor = decorOf(data.layout)
  const before = controlView(store, now, ALL_SCOPE, null)
  expect(simulateIncident(store, 'coada', now)).toBe('added')
  const view = controlView(store, now, ALL_SCOPE, null)
  expect(view.totals).toEqual(before.totals)
  const input = crowdInputOf(view, model, decor, graphOf(decor), 5000)
  const plan = planCrowd(input)
  const queue = plan.tasks.find((t) => t.id === 'queue:poarta-2')
  expect(queue).toMatchObject({ type: 'walk', outside: true, people: 150 })
  expect(plan.tasks.find((t) => t.id === 'wave:poarta-2')).toMatchObject({ people: 120, outside: true })
  expect(plan.tasks.find((t) => t.id === 'gate:poarta-2')?.people).toBeGreaterThan(0)
  const packed = packPlan(plan, null, 0, false)
  expect(packed.task.filter((id) => id === hashText('queue:poarta-2')).length).toBeGreaterThan(0)
})

it('accounts for the finite group, including travel before reinforcements can scan', () => {
  const store = controlStore()
  const baseline = controlStore()
  simulateIncident(store, 'coada', at(23))
  function read(min: number) {
    const gate = (s: typeof store) => controlView(s, at(23, min), ALL_SCOPE, null).gates.find((g) => g.id === 'poarta-2')!
    const a = gate(store)
    const b = gate(baseline)
    return { waiting: a.queue - b.queue, inside: a.entered_total - b.entered_total }
  }
  expect(read(-1)).toEqual({ waiting: 0, inside: 0 })
  expect(read(2)).toEqual({ waiting: 258, inside: 12 })
  const before = read(8)
  setControl(store, { deployments: [{ id: 'help', from_work_point_id: 'bar-3', to_work_point_id: 'poarta-2', post_ids: ['a','b','c','d'], started_at: at(23, 2).toISOString(), until: at(23, 22).toISOString() }] })
  expect(read(2).waiting).toBe(258)
  const after = read(8)
  expect(after.waiting).toBeLessThan(before.waiting)
  expect(after.waiting + after.inside).toBe(270)
  expect(read(24)).toEqual({ waiting: 0, inside: 270 })
})

it('allows a line outside a closed gate without admitting anyone', () => {
  const store = controlStore()
  simulateIncident(store, 'coada', at(11))
  const view = controlView(store, at(11, 1), ALL_SCOPE, null)
  expect(view.gates.find((g) => g.id === 'poarta-2')).toMatchObject({ queue: 210, entered_total: 0, per_minute: 0 })
})
