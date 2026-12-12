import { describe, expect, it } from 'vitest'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { planFor } from '../../src/domain/qm/engine'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { say } from '../../src/domain/qm/speak'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { postSub } from '../../src/domain/acces/token'
import { activeEvacuation } from '../../src/domain/siguranta/state'
import { terenState } from '../../src/domain/teren/state'
import { ALL_SCOPE, controlStore, ctxFor, NIGHT, scopeFor, SECRET } from '../qm/helpers'

const owner = (store: ReturnType<typeof controlStore>, now = NIGHT): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store) })
const asPost = (store: ReturnType<typeof controlStore>, postId: string): Omit<TurnInput, 'text'> => {
  const p = store.posts.get(postId)!
  return { store, scope: scopeFor(store, postId), now: NIGHT, who: `post:${postSub(postId)}`, actor_label: `${p.title}, ${p.holder}`, secret: SECRET, distance: alleyDistance(store) }
}

describe('QM și siguranța', () => {
  it('„care e densitatea la scena mare?” răspunde cu cifre din date și nu schimbă nimic', async () => {
    const store = controlStore()
    const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
    const plan = planFor('care e densitatea la scena mare?', ctx)
    expect(plan.steps[0]?.tool).toBe('density_of')
    const results = plan.steps.map((s) => runTool(ctx, s.tool, s.input))
    const said = results.map((r, i) => say(plan.steps[i].tool, r)).join(' ')
    expect(said).toMatch(/persoane pe metru pătrat/)
    expect(said).toMatch(/estimat/)
    expect(ungroundedNumbers(said, results.map((r) => r.data)), said).toEqual([])
    const r = await runTurn({ ...owner(store), text: 'care e densitatea la scena mare?' })
    expect(r.pending).toBeNull()
    expect(activeEvacuation(store)).toBeNull()
  })

  it('„ce se întâmplă dacă evacuez zona X?” răspunde cu planul calculat și nu pornește nimic', async () => {
    const store = controlStore()
    const r = await runTurn({ ...owner(store), text: 'ce se întâmplă dacă evacuez zona Beach, Please! Stage?' })
    expect(r.text).toMatch(/Dacă evacuezi/)
    expect(r.text).toMatch(/N-am pornit nimic/)
    expect(r.pending).toBeNull()
    expect(activeEvacuation(store)).toBeNull()
    expect(terenState(store).requests).toHaveLength(0)
    const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
    const plan = planFor('ce se întâmplă dacă evacuez toată incinta', ctx)
    expect(plan.steps[0]).toEqual({ tool: 'evacuation_plan', input: { place: 'toata-incinta' } })
  })

  it('„pornește evacuarea zonei X” nu pornește într-o tură: cere „Confirmi?”, iar abia „Da” o pornește, o singură dată', async () => {
    const store = controlStore()
    const asked = await runTurn({ ...owner(store), text: 'pornește evacuarea zonei Beach, Please! Stage, exercițiu' })
    expect(asked.pending?.prompt).toMatch(/Confirmi\?$/)
    expect(asked.pending?.prompt).toMatch(/^EXERCIȚIU/)
    expect(activeEvacuation(store)).toBeNull()
    expect(asked.did).toEqual([])
    // something else than a yes drops it
    const dropped = await runTurn({ ...owner(store), text: 'nu', pending_token: asked.pending!.token })
    expect(dropped.text).toMatch(/nu fac nimic/)
    expect(activeEvacuation(store)).toBeNull()
    const done = await runTurn({ ...owner(store), text: 'Da', pending_token: asked.pending!.token })
    expect(done.did).toContain('Evacuare pornită')
    const e = activeEvacuation(store)!
    expect(e.exercise).toBe(true)
    expect(store.decisions.get(e.decision_id!)?.why).toMatch(/dat vocal, prin QM/)
    expect(e.started_by).toMatch(/prin QM/)
    // the same confirmation does not start a second one
    const again = await runTurn({ ...owner(store), text: 'Da', pending_token: asked.pending!.token })
    expect(again.text).toMatch(/deja folosită/)
    expect(terenState(store).requests.filter((r) => r.issue_key === `evacuare:${e.id}`).length).toBe(e.plan.moves.length)
  })

  it('o propoziție care doar întreabă nu devine o pornire, nici cu „da” rostit fără întrebare', async () => {
    const store = controlStore()
    for (const q of ['evacuarea zonei Beach, Please! Stage?', 'cât ar dura să evacuăm sectorul Nibiru Arena', 'da']) {
      const r = await runTurn({ ...owner(store), text: q })
      expect(r.pending, q).toBeNull()
    }
    expect(activeEvacuation(store)).toBeNull()
  })

  it('un post de teren nu poate nici planifica, nici porni; șeful crowd management da, dar tot cu confirmare', async () => {
    const store = controlStore()
    const field = [...store.posts.values()].find((p) => p.level === 'executie' && p.department_id === 'dep-47')!
    const a = await runTurn({ ...asPost(store, field.id), text: 'pornește evacuarea zonei Beach, Please! Stage' })
    expect(a.pending).toBeNull()
    expect(a.text).toMatch(/doar organizatorul și șeful siguranței/)
    const b = await runTurn({ ...asPost(store, field.id), text: 'ce se întâmplă dacă evacuez zona Beach, Please! Stage' })
    expect(b.text).toMatch(/doar organizatorul și șeful siguranței/)
    const head = await runTurn({ ...asPost(store, 'F47'), text: 'pornește evacuarea zonei Beach, Please! Stage' })
    expect(head.pending?.prompt).toMatch(/Confirmi\?$/)
    expect(activeEvacuation(store)).toBeNull()
  })

  it('cât timp ecranul privește alt moment, QM nu pornește nimic', async () => {
    const store = controlStore()
    const r = await runTurn({ ...owner(store), view_at: new Date(NIGHT.getTime() - 3_600_000), text: 'pornește evacuarea zonei Beach, Please! Stage' })
    // brought back to now, asks the confirmation an evacuation always needs, starts nothing yet
    expect(r.pending).not.toBeNull()
    expect(r.cursor).toEqual({ at: null })
    expect(r.text).toMatch(/Confirmi/)
    expect(activeEvacuation(store)).toBeNull()
  })
})
