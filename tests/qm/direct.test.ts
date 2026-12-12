import { describe, expect, it } from 'vitest'
import { deployedPosts } from '../../src/domain/control/deployments'
import { controlClock, controlState } from '../../src/domain/control/state'
import { showEvent } from '../../src/domain/live/format'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { ALWAYS_CONFIRMED, DIRECT_FOR_OWNER, runsDirect } from '../../src/domain/qm/direct'
import { planFor } from '../../src/domain/qm/engine'
import { SYSTEM_PROMPT, SYSTEM_PROMPT_EN } from '../../src/domain/qm/claude'
import { isHeavy, toolByName, TOOL_SPECS } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { startPrepared } from '../../src/domain/scenarii/engine'
import { HARD_EVENING, HARD_EVENING_ID } from '../../src/domain/scenarii/seara-grea'
import type { Store } from '../../src/domain/store'
import { peopleOnGround } from '../../src/domain/structura/duty'
import { PITCH_STEPS } from '../../src/domain/prezentare/steps'
import { known, tr } from '../../src/lib/i18n/glossary-control'
import { script, text, toolUse } from './fake-model'
import { ALL_SCOPE, controlStore, ctxFor, SECRET } from './helpers'

const T0 = new Date('2026-12-03T10:00:00Z')
const after = (seconds: number): Date => new Date(T0.getTime() + seconds * 1000)
const E = HARD_EVENING

/** The four sentences the phone relays, exactly as the pitch has them. */
const [GATE, BAR, RESTOCK, SECURITY] = PITCH_STEPS.flatMap((s) => s.actions.flatMap((a) => (a.kind === 'say' ? [a.text] : [])))

async function evening(): Promise<Store> {
  const s = controlStore()
  await startPrepared(s, HARD_EVENING_ID, T0)
  return s
}

const as = (store: Store, who: string, now: Date, extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now, who, actor_label: who === 'owner' ? 'Proprietar' : 'Organizator', secret: SECRET, distance: alleyDistance(store), lang: 'en', ...extra })
const directLines = (store: Store) => store.journal.all().filter((e) => e.type === 'qm.direct')

describe('regula: ce execută QM direct pentru proprietar', () => {
  it('doar proprietarul, doar o comandă completă, doar comenzile care mută oamenii și marfa festivalului', () => {
    for (const tool of DIRECT_FOR_OWNER) {
      expect(runsDirect({ who: 'owner', tool, complete: true }), tool).toBe(true)
      expect(runsDirect({ who: 'owner', tool, complete: false }), tool).toBe(false)
      expect(runsDirect({ who: 'organizator:-', tool, complete: true }), tool).toBe(false)
      expect(runsDirect({ who: 'post:F47', tool, complete: true }), tool).toBe(false)
      expect(toolByName(tool)?.writes, tool).toBe(true)
      expect(isHeavy(tool), tool).toBe(false)
    }
    expect([...DIRECT_FOR_OWNER]).toEqual(['send_people', 'move_people', 'reinforce_place', 'recall_people', 'request_restock'])
  })

  it('evacuarea și anunțurile nu sunt niciodată directe, nici pentru proprietar; nici celelalte acțiuni grele', () => {
    for (const tool of ALWAYS_CONFIRMED) {
      expect(runsDirect({ who: 'owner', tool, complete: true }), tool).toBe(false)
      expect(isHeavy(tool), tool).toBe(true)
      expect(DIRECT_FOR_OWNER).not.toContain(tool)
    }
    expect([...ALWAYS_CONFIRMED]).toEqual(expect.arrayContaining(['start_evacuation', 'end_evacuation', 'announce_participants', 'announce']))
    for (const tool of ['reduce_volume', 'passage', 'send_message', 'create_handoff', 'undo_last_order', 'nu_exista']) expect(runsDirect({ who: 'owner', tool, complete: true }), tool).toBe(false)
  })

  it('proprietarul: evacuarea și anunțul către participanți cer „Confirm?” și nu schimbă nimic', async () => {
    const s = await evening()
    const before = JSON.stringify(controlState(s))
    for (const q of ['Start the evacuation of the main stage', 'Announce to the participants that the north gate is busy']) {
      const r = await runTurn({ ...as(s, 'owner', after(10)), text: q })
      expect(r.pending?.prompt, q).toMatch(/Confirm\?$/)
      expect(r.did, q).toEqual([])
    }
    expect(JSON.stringify(controlState(s))).toBe(before)
    expect(directLines(s)).toEqual([])
  })

  it('o comandă incompletă primește o întrebare, nu o execuție', async () => {
    // no evening: nothing was reported from the ground, so „send security” names no place
    const s = controlStore()
    const now = new Date(Date.UTC(2026, 6, 9, 22, 30))
    for (const q of ['QM, send security.', 'Send the restock order.', 'Send three people']) {
      const r = await runTurn({ ...as(s, 'owner', now), text: q })
      expect(r.text, q).toMatch(/\?$/)
      expect(r.did, q).toEqual([])
      expect(r.pending, q).toBeNull()
    }
    expect(controlState(s).deployments).toEqual([])
    expect(directLines(s)).toEqual([])
  })
})

describe('seara grea, fără model: cele patru propoziții de pe telefon', () => {
  it('poarta: trei oameni liberi de la celelalte porți, niciodată ultimul de la o poartă, fără „Confirm?”, cu nume, acceptare și drum', async () => {
    const s = await evening()
    const r = await runTurn({ ...as(s, 'owner', after(10)), text: GATE })
    expect(r.pending).toBeNull()
    expect(r.did).toEqual(['People sent'])
    expect(r.focus).toBe(E.gate_id)
    expect(r.brain).toBe('local')
    const sent = controlState(s).deployments
    expect(sent).toHaveLength(3)
    expect(sent.every((d) => d.to_work_point_id === E.gate_id)).toBe(true)
    const from = sent.map((d) => d.from_work_point_id)
    expect(from.every((id) => id.startsWith('poarta-') && id !== E.gate_id)).toBe(true)
    // each of the other gates keeps somebody
    const t = after(100)
    const ground = peopleOnGround(s, controlClock(s, t), { real_now: t })
    for (const gate of ['poarta-2', 'poarta-3', 'poarta-4']) expect(ground.filter((p) => p.work_point_id === gate).length, gate).toBeGreaterThanOrEqual(1)
    expect(ground.filter((p) => p.work_point_id === E.gate_id)).toHaveLength(6)
    const names = sent.map((d) => s.posts.get(d.post_ids[0])!.holder)
    for (const name of names) expect(r.text).toContain(name)
    expect(r.text).toMatch(/from the other gates at Intrarea de nord-vest/)
    expect(r.text).toMatch(/were notified and accepted, a simulated answer\./)
    expect(r.text).toMatch(/The longest way takes about one minute and \d+ seconds\./)
    expect(r.replies).toHaveLength(3)
    expect(directLines(s)).toHaveLength(1)
    expect(directLines(s)[0].data).toMatchObject({ tool: 'send_people', work_point_id: E.gate_id })
    // the record line is said to nobody; the action already has its notice
    expect(showEvent(s, directLines(s)[0], 'organizator', undefined)).toBeNull()
  })

  it('aceeași comandă de la organizator rămâne exact ca până acum: se face, dar nu e a regulii proprietarului', async () => {
    const s = await evening()
    const r = await runTurn({ ...as(s, 'organizator:-', after(10)), text: GATE })
    expect(r.did).toEqual(['People sent'])
    expect(controlState(s).deployments).toHaveLength(3)
    expect(directLines(s)).toEqual([])
    expect(r.text).toMatch(/They answer within \d+ seconds, a simulated answer/)
    expect(r.text).not.toMatch(/notified and accepted/)
  })

  it('barul 6: stocul, câte minute ajunge în ritmul de acum și câți oameni sunt în față, din model', async () => {
    const s = await evening()
    const r = await runTurn({ ...as(s, 'owner', after(10)), text: BAR })
    expect(r.did).toEqual([])
    expect(r.focus).toBe(E.bar_id)
    expect(r.text).toMatch(/^Bar 6 has 14% of its stock left, enough for about \d+ minutes at the current rate\. \d+ people are waiting in front\. Simulated data\. Shall I send the restock order\?$/)
    expect(planFor(BAR, { ...ctxFor(s, ALL_SCOPE, after(10)), lang: 'en' }).steps).toEqual([{ tool: 'issue_detail', input: { place: E.bar_id } }])
  })

  it('comanda de aprovizionare: fără loc spus, merge la barul despre care tocmai s-a vorbit; cererea e pusă și apare notificarea de sus', async () => {
    const s = await evening()
    const asked = await runTurn({ ...as(s, 'owner', after(10)), text: BAR })
    const r = await runTurn({ ...as(s, 'owner', after(20), { history: [{ role: 'user', text: BAR }, { role: 'assistant', text: asked.text }] }), text: RESTOCK })
    expect(r.pending).toBeNull()
    expect(r.did).toEqual(['Stock requested'])
    expect(r.focus).toBe(E.bar_id)
    expect([...s.stockRequests.values()]).toMatchObject([{ work_point_id: E.bar_id, status: 'ceruta' }])
    const notice = s.journal.all().filter((e) => e.type === 'control.restock_ordered')
    expect(notice).toHaveLength(1)
    const shown = showEvent(s, notice[0], 'organizator', undefined)
    expect(shown).toMatchObject({ title: 'Comanda de aprovizionare a fost trimisă', detail: 'Bar 6: marfa ajunge în cel mult 30 de minute de la aprobare.', href: '/control' })
    expect(known('Comanda de aprovizionare a fost trimisă')).toBe(true)
    expect(tr('en', 'Bar 6: marfa ajunge în cel mult 30 de minute de la aprobare.')).toBe('Bar 6: the stock arrives within 30 minutes of approval.')
    expect(directLines(s).map((e) => e.data.tool)).toEqual(['request_restock'])
    // with no conversation behind it, the one bar that is running low is the one meant
    const alone = await evening()
    const direct = await runTurn({ ...as(alone, 'owner', after(10)), text: RESTOCK })
    expect(direct.focus).toBe(E.bar_id)
    expect(direct.did).toEqual(['Stock requested'])
  })

  it('securitatea: fără loc spus, merge la incidentul raportat de pe teren; cea mai apropiată echipă liberă de cinci, cu nume și drum', async () => {
    const s = await evening()
    const r = await runTurn({ ...as(s, 'owner', after(10)), text: SECURITY })
    expect(r.pending).toBeNull()
    expect(r.did).toEqual(['People sent'])
    expect(r.focus).toBe(E.incident_at)
    const sent = controlState(s).deployments
    expect(sent).toHaveLength(5)
    expect(sent.every((d) => d.to_work_point_id === E.incident_at && s.posts.get(d.post_ids[0])?.department_id === 'dep-46')).toBe(true)
    for (const d of sent) expect(r.text).toContain(s.posts.get(d.post_ids[0])!.holder)
    expect(r.text).toMatch(/I asked for 5 people \(Securitate și pază\) at Zona Beach, Please! Stage\./)
    expect(r.text).toMatch(/were notified and accepted, a simulated answer\. The longest way takes about \d+ seconds\./)
    expect(deployedPosts(s, after(20)).size).toBe(5)
    expect(directLines(s)).toHaveLength(1)
  })

  it('aceleași patru propoziții merg și când QM e setat pe română', async () => {
    const s = await evening()
    const ro = (text: string, seconds: number, history: TurnInput['history'] = []) => runTurn({ ...as(s, 'owner', after(seconds), { lang: 'ro', history }), text })
    const gate = await ro(GATE, 10)
    expect(gate.did).toEqual(['Oameni trimiși'])
    expect(gate.text).toMatch(/de la celelalte porți la Intrarea de nord-vest/)
    expect(gate.text).toMatch(/au primit notificarea și au acceptat, răspuns simulat\. Drumul cel mai lung durează aproximativ un minut și \d+ (de )?secunde\./)
    const bar = await ro(BAR, 20)
    expect(bar.text).toMatch(/^Bar 6 mai are 14% din stoc, cât pentru aproximativ \d+ de minute în ritmul de acum\. În față așteaptă \d+ de oameni\. Date simulate\. Trimit comanda de aprovizionare\?$/)
    const restock = await ro(RESTOCK, 30, [{ role: 'assistant', text: bar.text }])
    expect(restock.did).toEqual(['Marfă cerută'])
    const security = await ro(SECURITY, 40)
    expect(security.did).toEqual(['Oameni trimiși'])
    expect(controlState(s).deployments.filter((d) => d.to_work_point_id === E.incident_at)).toHaveLength(5)
    // and the Romanian way of saying the gate order is understood as well
    const again = await evening()
    const said = await runTurn({ ...as(again, 'owner', after(10), { lang: 'ro' }), text: 'QM, trimite încă trei oameni de la porți să ajute la poarta de nord-vest.' })
    expect(said.did).toEqual(['Oameni trimiși'])
    expect(controlState(again).deployments.map((d) => d.to_work_point_id)).toEqual([E.gate_id, E.gate_id, E.gate_id])
  })

  it('cu modelul: aceleași unelte, aceeași regulă; comanda completă a proprietarului se execută, evacuarea cerută prin model tot întreabă', async () => {
    const s = await evening()
    const gate = script([toolUse('send_people', { place: 'the northwest gate', from: 'the gates', count: 3, purpose: 'help at the gate' }), text('Right away.')])
    const r = await runTurn({ ...as(s, 'owner', after(10)), text: GATE, claude: gate.client })
    expect(r.brain).toBe('claude')
    expect(r.pending).toBeNull()
    expect(r.did).toEqual(['People sent'])
    expect(controlState(s).deployments.filter((d) => d.to_work_point_id === E.gate_id)).toHaveLength(3)
    expect(directLines(s).map((e) => e.data.tool)).toEqual(['send_people'])

    // the model names only who should go: the tool takes them to the incident reported from the ground
    const security = script([toolUse('send_people', { department: 'security' }), text('Right away.')])
    const sent = await runTurn({ ...as(s, 'owner', after(20)), text: SECURITY, claude: security.client })
    expect(sent.did).toEqual(['People sent'])
    expect(controlState(s).deployments.filter((d) => d.to_work_point_id === E.incident_at)).toHaveLength(5)

    // the restock with no place: the bar the conversation was about
    const restock = script([toolUse('request_restock', {}), text('Right away.')])
    const asked = await runTurn({ ...as(s, 'owner', after(30), { history: [{ role: 'assistant', text: 'Bar 6 has 14% of its stock left.' }] }), text: RESTOCK, claude: restock.client })
    expect(asked.did).toEqual(['Stock requested'])
    expect([...s.stockRequests.values()].map((x) => x.work_point_id)).toEqual([E.bar_id])
    expect(directLines(s)).toHaveLength(3)

    const before = JSON.stringify(controlState(s))
    const evac = script([toolUse('start_evacuation', { place: 'scena 1', reason: 'securitate' }), text('Done.')])
    const e = await runTurn({ ...as(s, 'owner', after(40)), text: 'Evacuate the main stage now', claude: evac.client })
    expect(e.pending?.prompt).toMatch(/Confirm\?$/)
    expect(e.did).toEqual([])
    expect(JSON.stringify(controlState(s))).toBe(before)
    expect(directLines(s)).toHaveLength(3)
  })
})

describe('cu model prezent, motorul de reguli e încercat primul', () => {
  /** A model that must not be asked: every call is counted, and answers nothing useful. */
  const untouched = () => script([text('The model was asked.')])

  it('cele patru propoziții pregătite sunt rezolvate de motor, iar modelul NU e chemat', async () => {
    const s = await evening()
    const model = untouched()
    const first = (text: string, seconds: number, history: TurnInput['history'] = []) => runTurn({ ...as(s, 'owner', after(seconds), { history, claude: model.client, engine_first: true }), text })

    const gate = await first(GATE, 10)
    expect(gate).toMatchObject({ brain: 'local', model_calls: 0, pending: null, did: ['People sent'], focus: E.gate_id })
    expect(controlState(s).deployments.filter((d) => d.to_work_point_id === E.gate_id)).toHaveLength(3)

    const bar = await first(BAR, 20)
    expect(bar).toMatchObject({ brain: 'local', model_calls: 0, did: [], focus: E.bar_id })
    expect(bar.text).toMatch(/^Bar 6 has 14% of its stock left/)

    const restock = await first(RESTOCK, 30, [{ role: 'user', text: BAR }, { role: 'assistant', text: bar.text }])
    expect(restock).toMatchObject({ brain: 'local', model_calls: 0, pending: null, did: ['Stock requested'], focus: E.bar_id })

    const security = await first(SECURITY, 40)
    expect(security).toMatchObject({ brain: 'local', model_calls: 0, pending: null, did: ['People sent'], focus: E.incident_at })
    expect(controlState(s).deployments.filter((d) => d.to_work_point_id === E.incident_at)).toHaveLength(5)

    expect(model.calls).toHaveLength(0)
    expect(directLines(s).map((e) => e.data.tool)).toEqual(['send_people', 'request_restock', 'send_people'])
  })

  it('o propoziție pe care motorul nu o știe ajunge la model', async () => {
    const s = await evening()
    const model = script([text('Good evening. What do you need?')])
    const r = await runTurn({ ...as(s, 'owner', after(10), { claude: model.client, engine_first: true }), text: 'Good evening QM, are you awake tonight?' })
    expect(model.calls).toHaveLength(1)
    expect(r).toMatchObject({ brain: 'claude', text: 'Good evening. What do you need?', model_calls: 1 })
  })

  it('o comandă incompletă (motorul ar întreba înapoi) merge la model, care are aceleași unelte; nimic nu se face de două ori', async () => {
    // no evening and no place said, so the engine alone would ask
    const s = controlStore()
    const now = new Date(Date.UTC(2026, 6, 9, 22, 30))
    const model = script([toolUse('send_people', { place: 'poarta 1', count: 2, department: 'crowd management' }), text('Right away.')])
    const r = await runTurn({ ...as(s, 'owner', now, { claude: model.client, engine_first: true }), text: 'Send three people' })
    expect(model.calls.length).toBeGreaterThanOrEqual(1)
    expect(r.brain).toBe('claude')
    expect(controlState(s).deployments).toHaveLength(2)
  })

  it('fără comutator, drumul modelului rămâne cel dinainte; evacuarea rămâne cu „Confirm?” și când o rezolvă motorul', async () => {
    const s = await evening()
    const model = untouched()
    const before = JSON.stringify(controlState(s))
    const e = await runTurn({ ...as(s, 'owner', after(10), { claude: model.client, engine_first: true }), text: 'Start the evacuation of the main stage' })
    expect(e.pending?.prompt).toMatch(/Confirm\?$/)
    expect(e.did).toEqual([])
    expect(JSON.stringify(controlState(s))).toBe(before)
    expect(model.calls).toHaveLength(0)
    const asked = script([text('Hello.')])
    await runTurn({ ...as(s, 'owner', after(20), { claude: asked.client }), text: BAR })
    expect(asked.calls).toHaveLength(1)
  })

  it('textul pentru model spune că un departament nu e cerut când propoziția spune „de la porți”', () => {
    expect(SYSTEM_PROMPT).toMatch(/A department or a role is never required to send people/)
    expect(SYSTEM_PROMPT_EN).toMatch(/pass it as “from” and call send_people without a department/)
    const spec = TOOL_SPECS.find((t) => t.name === 'send_people') as { input_schema: { properties: Record<string, { description: string }>; required?: string[] } }
    expect(spec.input_schema.required ?? []).not.toContain('department')
    expect(spec.input_schema.properties.department.description).toMatch(/^Optional\./)
    expect(spec.input_schema.properties.from.description).toMatch(/no department/)
  })
})
