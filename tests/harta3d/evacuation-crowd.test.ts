import { describe, expect, it } from 'vitest'
import { toScene } from '../../src/components/harta3d/adapter'
import { crowdInputOf, graphOf } from '../../src/components/harta3d/crowd/input'
import { planCrowd } from '../../src/components/harta3d/crowd/plan'
import { toWorldFree } from '../../src/components/harta3d/coords'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { askStart, confirmStart } from '../../src/domain/siguranta/evacuation'
import { activeEvacuation, sigurantaState } from '../../src/domain/siguranta/state'
import { OWNER } from '../../src/domain/acces/access'
import { decorOf } from '../../src/domain/structura/layouts'
import { mapData } from '../../src/domain/structura/map-data'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)

async function started() {
  const store = controlStore()
  const actor = { access: OWNER, label: 'Proprietar', post_id: null }
  const ask = await askStart(store, { target: 'sector-1', reason: 'aglomeratie' }, actor, 's-de-test', NOW)
  if (!ask.ok) throw new Error('ask')
  const r = await confirmStart(store, ask.value.token, actor, 's-de-test', NOW)
  if (!r.ok) throw new Error('start')
  return store
}

const inputAt = (store: ReturnType<typeof controlStore>, minutesAfter: number, cap = 20_000) => {
  const t = new Date(NOW.getTime() + minutesAfter * 60_000)
  const data = mapData(store, t)
  const decor = decorOf(data.layout)
  return crowdInputOf(controlView(store, t, ALL_SCOPE, null), toScene(data), decor, graphOf(decor), cap)
}

describe('mulțimea în timpul unei evacuări', () => {
  it('înainte de pornire planul nu are evacuare, apoi zona se golește treptat și oamenii merg pe traseele planului', async () => {
    const store = await started()
    expect(activeEvacuation(store)).not.toBeNull()
    const e = sigurantaState(store).evacuations[0]
    const sector = (i: ReturnType<typeof inputAt>) => i.sectors.find((s) => s.id === 'sector-1')!.people
    const start = inputAt(store, 0.1)
    expect(start.evacuation).toBeTruthy()
    const mid = inputAt(store, e.plan.clear_minutes * 0.6)
    const end = inputAt(store, e.plan.clear_minutes + 1)
    const peopleOf = (i: ReturnType<typeof inputAt>) => planCrowd(i).tasks.filter((t) => t.id.startsWith('evac:')).reduce((n, t) => n + t.people, 0)
    expect(peopleOf(start)).toBe(0)
    expect(peopleOf(mid)).toBeGreaterThan(0)
    expect(peopleOf(end)).toBe(0)
    // the people of the sector in the crowd model shrink to nothing, and the people who left stop counting inside
    const base = planCrowd(inputAt(store, 0.1))
    const after = planCrowd(end)
    expect(sector(applied(end))).toBe(0)
    expect(after.accounting.inside).toBeLessThan(base.accounting.inside)
    // the walkers follow the routes the domain worked out
    const routeStart = toWorldFree(e.plan.routes[0].path[0][0], e.plan.routes[0].path[0][1])
    const walk = planCrowd(mid).tasks.find((t) => t.type === 'walk' && t.id.startsWith('evac:'))
    expect(walk && walk.type === 'walk' ? Math.hypot(walk.route[0].x - routeStart.x, walk.route[0].z - routeStart.z) : 99).toBeLessThan(40)
  })

  it('oamenii se păstrează: ce e numărat înăuntru nu depășește telemetria, iar planul nu are mai multe figuri decât plafonul', async () => {
    const store = await started()
    const e = sigurantaState(store).evacuations[0]
    for (const f of [0.2, 0.5, 0.8]) {
      const input = inputAt(store, e.plan.clear_minutes * f, 3000)
      const plan = planCrowd(input)
      const slack = plan.perFigure * plan.tasks.length * 0.5 + input.inside * 0.01
      expect(Math.abs(plan.accounting.insideCounted - plan.accounting.inside)).toBeLessThanOrEqual(slack)
      expect(plan.figures).toBeLessThanOrEqual(3000 + plan.tasks.length)
    }
  })
})

/** The input as the plan sees it after the evacuation is applied. */
function applied(i: ReturnType<typeof inputAt>) {
  const e = i.evacuation!
  const set = new Set(e.sector_ids)
  return { ...i, sectors: i.sectors.map((s) => (set.has(s.id) ? { ...s, people: Math.round(s.people * e.progress.in_zone) } : s)) }
}
