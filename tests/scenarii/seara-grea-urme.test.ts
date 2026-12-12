import { describe, expect, it } from 'vitest'
import { briefFacts } from '../../src/domain/control/brief'
import { issuesAt } from '../../src/domain/control/issues'
import { controlState, simRunOf } from '../../src/domain/control/state'
import { takeAction } from '../../src/domain/control/take'
import { controlView } from '../../src/domain/control/view'
import { operationalJournal } from '../../src/domain/journal'
import { sendMessageToPost } from '../../src/domain/mesaje/messages'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn } from '../../src/domain/qm/turn'
import { startPrepared } from '../../src/domain/scenarii/engine'
import { HARD_EVENING_ID, hardEvening, runOf, settleHardEvening, stopHardEvening } from '../../src/domain/scenarii/seara-grea'
import { builtOf, type Store } from '../../src/domain/store'
import { decisionsOf, recordDecision } from '../../src/domain/structura/decisions'
import { decisionRow } from '../../src/domain/structura/decision-view'
import type { Decision } from '../../src/domain/structura/types'
import { terenState } from '../../src/domain/teren/state'
import { controlStore } from '../control/helpers'
import { ALL_SCOPE, SECRET } from '../qm/helpers'

/**
 * UX-002, leak 1: what the prepared hard evening writes carries the mark of its run, and stopping it takes that out of every register. The journal keeps
 * its lines (and the decisions, whole), marked, and the screens that say what happened leave an ended run out.
 */

const T0 = new Date('2026-12-03T10:00:00Z')
const after = (s: number): Date => new Date(T0.getTime() + s * 1000)

const say = (store: Store, text: string, now: Date) => runTurn({ store, scope: ALL_SCOPE, now, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), text, lang: 'en' })

/** Every register of the store as text, key by key. */
const registers = (store: Store): Record<string, Record<string, string>> =>
  Object.fromEntries(Object.entries(builtOf(store)!.maps).map(([name, map]) => [name, Object.fromEntries([...map.entries()].map(([id, v]) => [id, JSON.stringify(v)]))]))

/** The registers whose content is bookkeeping of the run itself, compared on their own below: counters only grow, the two states are compared by what they hold. */
const BOOKKEEPING = ['counters', 'control', 'teren', 'scenarioRuns', 'qmLog']

/** The owner's evening on stage: an action from the room and the three orders given to QM. */
async function playEvening(s: Store): Promise<void> {
  expect((await startPrepared(s, HARD_EVENING_ID, T0)).ok).toBe(true)
  const issue = issuesAt(s, after(20)).find((x) => x.suggested_actions.length > 0 && x.chain.decides && !x.kind.startsWith('factura') && !x.kind.startsWith('buget'))!
  expect(takeAction(s, issue.key, issue.suggested_actions[0].kind, issue.chain.decides!.id, after(20)).ok).toBe(true)
  await say(s, 'QM, send three more people from the gates to help at the northwest gate.', after(30))
  await say(s, 'Send the restock order.', after(40))
  await say(s, 'QM, send security.', after(50))
  settleHardEvening(s, after(900))
}

function screen(store: Store, now: Date) {
  const v = controlView(store, now, ALL_SCOPE, null)
  return { clock: v.clock, totals: v.totals, gates: v.gates, issues: v.issues.map((i) => `${i.key}|${i.severity}|${i.headline}`), placements: v.placements.length, dispatches: v.dispatches.length, timeline: v.timeline.map((l) => l.title), on_duty: v.counters.on_duty.value }
}

describe('seara grea: tot ce scrie poartă marca rulării, iar oprirea nu lasă urme în registre', () => {
  it('cât e pornită: deciziile, sarcinile, mesajele și liniile de jurnal ale camerei poartă marca rulării', async () => {
    const s = controlStore()
    await playEvening(s)
    const run = runOf(hardEvening(s)!)
    expect(run).toBe(`${HARD_EVENING_ID}:${T0.toISOString()}`)
    expect(simRunOf(s)).toBe(run)
    const made = <T extends { created_at?: string; at?: string }>(list: Iterable<T>, when: (x: T) => string) => [...list].filter((x) => Date.parse(when(x)) >= T0.getTime())
    const decisions = made(s.decisions.values(), (d) => d.created_at)
    expect(decisions.length).toBeGreaterThanOrEqual(3)
    expect(decisions.every((d) => d.sim_run === run && d.data_source === 'simulator')).toBe(true)
    const tasks = [...s.tasks.values()].filter((t) => t.id.startsWith('task:control-'))
    expect(tasks.length).toBeGreaterThan(0)
    expect(tasks.every((t) => t.sim_run === run)).toBe(true)
    const messages = made(s.messages.values(), (m) => m.at)
    expect(messages.length).toBeGreaterThan(0)
    expect(messages.every((m) => m.sim_run === run)).toBe(true)
    const lines = s.journal.all().filter((e) => Date.parse(e.at) >= T0.getTime() && /^(control|decision|task|mesaje|teren|qm)\./.test(e.type))
    expect(lines.length).toBeGreaterThan(10)
    expect(lines.filter((e) => e.run !== run).map((e) => e.type)).toEqual([])
    // a line that is not of the room (a ticket sold meanwhile) never takes the mark
    expect(s.journal.all().filter((e) => e.run !== undefined && !/^(control|decision|task|mesaje|teren|qm|financiar\.restock)/.test(e.type))).toEqual([])
  })

  it('oprită: fiecare registru e exact cum era înainte de pornire', async () => {
    const s = controlStore()
    const before = registers(s)
    const control = controlState(s)
    const teren = terenState(s)
    await playEvening(s)
    expect(s.decisions.size).toBeGreaterThan(Object.keys(before.decisions).length)
    expect(stopHardEvening(s, after(1000))).toBe(true)
    const now = registers(s)
    for (const name of Object.keys(before)) {
      if (BOOKKEEPING.includes(name)) continue
      expect(now[name], name).toEqual(before[name])
    }
    expect(controlState(s)).toEqual({ ...control })
    expect(terenState(s)).toEqual({ ...teren })
    expect(simRunOf(s)).toBeUndefined()
  })

  it('jurnalul păstrează tot, marcat: deciziile scoase din registru sunt întregi în el, iar ecranele care spun ce s-a întâmplat nu mai văd rularea încheiată', async () => {
    const s = controlStore()
    await playEvening(s)
    const run = runOf(hardEvening(s)!)
    const taken = [...s.decisions.values()].filter((d) => d.sim_run === run)
    const size = s.journal.all().length
    expect(briefFacts(s, after(950), ALL_SCOPE).happened.decisions_total).toBeGreaterThan(0)
    stopHardEvening(s, after(1000))

    const all = s.journal.all()
    expect(all.length).toBeGreaterThan(size)
    const withdrawn = all.filter((e) => e.type === 'decision.withdrawn')
    expect(withdrawn.map((e) => (e.data.record as Decision).id).sort()).toEqual(taken.map((d) => d.id).sort())
    expect(withdrawn.every((e) => e.run === run)).toBe(true)
    expect(withdrawn[0].data.record).toEqual(taken.find((d) => d.id === withdrawn[0].data.decision_id))
    const stopped = all.find((e) => e.type === 'control.evening_stopped')!
    expect(stopped.run).toBe(run)
    expect(stopped.data.withdrawn).toMatchObject({ decisions: taken.length })
    expect((stopped.data.withdrawn as { tasks: number }).tasks).toBeGreaterThan(0)

    expect(operationalJournal(s).some((e) => e.run === run)).toBe(false)
    expect(operationalJournal(s).length).toBeLessThan(all.length)
    expect(briefFacts(s, after(1010), ALL_SCOPE).happened.decisions_total).toBe(0)
    expect(decisionsOf(s, { limit: 500 }).some((d) => d.sim_run !== undefined)).toBe(false)
  })

  it('pornită din nou după oprire arată același ecran ca prima dată, cu altă marcă', async () => {
    const s = controlStore()
    await playEvening(s)
    const first = runOf(hardEvening(s)!)
    stopHardEvening(s, after(1000))
    const again = after(2000)
    const fresh = controlStore()
    await startPrepared(s, HARD_EVENING_ID, again)
    await startPrepared(fresh, HARD_EVENING_ID, again)
    const look = new Date(again.getTime() + 20_000)
    expect(screen(s, look)).toEqual(screen(fresh, look))
    expect(runOf(hardEvening(s)!)).not.toBe(first)
    expect(s.decisions.size).toBe(fresh.decisions.size)
    expect(s.tasks.size).toBe(fresh.tasks.size)
    expect(s.messages.size).toBe(fresh.messages.size)
    expect(s.threads.size).toBe(fresh.threads.size)
    expect(s.posts.size).toBe(fresh.posts.size)
  })

  it('pornită din nou cât e pornită: rularea dinainte e scoasă la fel, fără oprire', async () => {
    const s = controlStore()
    const decisions = s.decisions.size
    const tasks = s.tasks.size
    await playEvening(s)
    const first = runOf(hardEvening(s)!)
    await startPrepared(s, HARD_EVENING_ID, after(1200))
    expect(s.decisions.size).toBe(decisions)
    expect(s.tasks.size).toBe(tasks)
    expect([...s.messages.values()].some((m) => m.sim_run === first)).toBe(false)
    expect(s.journal.all().filter((e) => e.type === 'decision.withdrawn').every((e) => e.run === first)).toBe(true)
  })

  it('un fir mai vechi decât seara revine la ultimul lui mesaj dinainte, iar nimeni nu rămâne cu „citit până la” peste el', async () => {
    const s = controlStore()
    const posts = [...s.posts.values()]
    const opened = sendMessageToPost(s, ALL_SCOPE, { from_post_id: posts[0].id, post_id: posts[1].id, text: 'Înainte de seară.' }, new Date(T0.getTime() - 60_000))
    expect(opened.ok).toBe(true)
    if (!opened.ok) return
    const thread = opened.value.thread
    await startPrepared(s, HARD_EVENING_ID, T0)
    const reply = sendMessageToPost(s, ALL_SCOPE, { from_post_id: posts[1].id, post_id: posts[0].id, text: 'În timpul serii.', thread_id: thread.id } as never, after(30))
    expect(reply.ok).toBe(true)
    expect(s.threads.get(thread.id)?.message_count).toBe(2)
    s.msgSeen.set('k', { key: 'k', threads: { [thread.id]: 2 } })
    stopHardEvening(s, after(60))
    expect(s.threads.get(thread.id)).toMatchObject({ message_count: 1, last_at: thread.last_at })
    expect([...s.messages.values()].filter((m) => m.thread_id === thread.id)).toHaveLength(1)
    expect(s.msgSeen.get('k')?.threads[thread.id]).toBe(1)
  })

  it('o decizie al cărei efect rămâne după seară (un anunț, o evacuare) stă în registru, marcată ca luată într-o simulare încheiată', async () => {
    const s = controlStore()
    await startPrepared(s, HARD_EVENING_ID, T0)
    const posts = [...s.posts.values()]
    const kept = recordDecision(s, { what: 'Anunț către public', where_work_point_id: 'poarta-1', proposed_by_post_id: posts[0].id, based_on: 'test', options: [{ label: 'Trimite', consequence: '' }], decided_by_post_id: posts[0].id, chosen: 'Trimite', why: 'test', changed: 'Anunț trimis', source: 'anunt', by: 'owner' }, after(10))
    expect(decisionRow(s, kept).sim).toBe('on')
    stopHardEvening(s, after(60))
    const still = s.decisions.get(kept.id)
    expect(still).toBeDefined()
    expect(still?.sim_run).toBe(`${HARD_EVENING_ID}:${T0.toISOString()}`)
    expect(decisionRow(s, still!).sim).toBe('ended')
    expect(decisionRow(s, [...s.decisions.values()].find((d) => d.sim_run === undefined) ?? { ...still!, sim_run: undefined }).sim).toBeNull()
  })
})
