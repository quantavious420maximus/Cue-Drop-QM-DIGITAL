import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { currentRun } from '../../src/domain/scenarii/engine'
import { createTwinYoga } from '../../src/twin/yoga'
import { fullStore, NOW } from '../integration/helpers'

const role = (r: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role: r, sub } })

function setup() {
  const store = fullStore()
  const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
  const run = async (access: Access | null, query: string) => {
    const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access })
    return (await res.json()) as { data: Record<string, { user_errors?: { code: string }[]; run?: { status: string } | null }>; errors?: unknown }
  }
  return { store, run }
}

const start = 'mutation { scena_startScenario(id: "lansare-cu-boti", mode: "manual") { run { status } user_errors { code } } }'
const next = 'mutation { scena_nextScenarioStep { run { done_steps } user_errors { code } } }'
const stop = 'mutation { scena_stopScenario { run { status } user_errors { code } } }'

describe('comenzile regizorului sunt doar ale organizatorului', () => {
  it('clientul, artistul, echipa și lipsa sesiunii sunt refuzate', async () => {
    const { store, run } = setup()
    for (const who of [role('client'), role('artist', 'trupa-nisipul-canta'), role('echipa'), null]) {
      for (const [q, key] of [[start, 'scena_startScenario'], [next, 'scena_nextScenarioStep'], [stop, 'scena_stopScenario']] as const) {
        const out = await run(who, q)
        expect(out.errors).toBeUndefined()
        expect(out.data[key].user_errors).toEqual([{ code: 'NEAUTORIZAT' }])
      }
      const list = await run(who, '{ scena_scenarios { id } scena_scenarioRun { status } }')
      expect(list.data.scena_scenarios).toEqual([])
      expect(list.data.scena_scenarioRun).toBeNull()
    }
    expect(currentRun(store)).toBeNull()
  })

  it('organizatorul și proprietarul le pot folosi', async () => {
    const a = setup()
    expect((await a.run(role('organizator'), start)).data.scena_startScenario.run).toEqual({ status: 'in_curs' })
    expect((await a.run(role('organizator'), next)).data.scena_nextScenarioStep.run).toEqual({ done_steps: 1 })
    expect((await a.run(role('organizator'), stop)).data.scena_stopScenario.run).toEqual({ status: 'oprit' })
    const b = setup()
    expect((await b.run(OWNER, start)).data.scena_startScenario.run).toEqual({ status: 'in_curs' })
    const list = await b.run(role('organizator'), '{ scena_scenarios { id steps { label } } }')
    expect((list.data.scena_scenarios as unknown as unknown[]).length).toBe(19)
  })

  it('interogarea live a oricărui rol mută un scenariu automat', async () => {
    const { store, run } = setup()
    await run(OWNER, 'mutation { scena_startScenario(id: "lansare-cu-boti", mode: "automat") { run { status } } }')
    await run(role('client'), '{ scena_live(since: -1, role: "client") { seq } }')
    expect(currentRun(store)?.done_steps).toBeGreaterThanOrEqual(1) // pasul de la secunda zero e scadent, ceasul de proba e NOW
  })
})
