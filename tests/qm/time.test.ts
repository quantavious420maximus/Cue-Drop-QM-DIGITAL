import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { clockOf } from '../../src/domain/control/cursor'
import { controlState } from '../../src/domain/control/state'
import { writeIngest } from '../../src/domain/ingest/config'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { planFor } from '../../src/domain/qm/engine'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { say } from '../../src/domain/qm/speak'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { ALL_SCOPE, at, controlStore, ctxFor, postOf, scopeFor, SECRET, stateKey } from './helpers'

const NOW = at(21, 0)
const store = controlStore()
const owner = (s = store, extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store: s, scope: ALL_SCOPE, now: NOW, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(s), ...extra })

describe('QM înțelege timpul', () => {
  const ctx = ctxFor(store, ALL_SCOPE, NOW)
  it.each([
    ['ce urmează în următoarea oră', 'forecast'],
    ['ce prognoză ai pentru sectorul 1', 'forecast'],
    ['ce s-a întâmplat la poarta de nord între 20 și 21', 'place_history'],
    ['arată-mi cum a fost la 19:00', 'go_to_time'],
    ['cum era la ora 18', 'state_at'],
    ['înapoi la acum', 'back_to_now'],
    ['revino în prezent', 'back_to_now'],
  ])('„%s” este %s', (q, tool) => {
    expect(planFor(q, ctx).steps[0]?.tool).toBe(tool)
  })

  it('ce cântă și ce urmează pe scenă rămâne programul, nu prognoza', () => {
    expect(planFor('ce urmează la scena mare', ctx).steps[0]?.tool).toBe('now_playing')
    expect(planFor('cine cântă acum la scena mare', ctx).steps[0]?.tool).toBe('now_playing')
  })

  it('intervalul și locul ajung în unealtă', () => {
    const s = planFor('ce s-a întâmplat la poarta de nord între 20 și 21', ctx).steps[0]
    expect(s.input).toMatchObject({ place: 'poarta-1', from: '20:00', to: '21:00' })
  })

  it('„arată-mi cum a fost la 19:00” mută cursorul: efectul vine din unealtă, ca focusul hărții', async () => {
    const r = await runTurn({ ...owner(), text: 'arată-mi cum a fost la 19:00' })
    expect(r.cursor?.at).toBe(at(19, 0).toISOString())
    expect(r.text).toMatch(/Am mutat harta la 19:00/)
    expect(ungroundedNumbers(r.text, [runTool(ctxFor(store, ALL_SCOPE, NOW), 'go_to_time', { time: '19:00' }).data])).toEqual([])
  })

  it('„înapoi la acum” întoarce cursorul', async () => {
    const r = await runTurn({ ...owner(), text: 'înapoi la acum' })
    expect(r.cursor).toEqual({ at: null })
  })

  it('o întrebare fără efect pe cursor nu-l mișcă', async () => {
    expect((await runTurn({ ...owner(), text: 'ce probleme avem' })).cursor).toBeNull()
    expect((await runTurn({ ...owner(), text: 'cum era la ora 18' })).cursor).toBeNull()
  })

  it('cifrele din răspuns vin din unelte, pentru toate cele cinci', () => {
    for (const [tool, input] of [
      ['state_at', { time: '18:00' }],
      ['forecast', {}],
      ['forecast', { place: 'sectorul 1' }],
      ['place_history', { place: 'poarta de nord', from: '20:00', to: '21:00' }],
      ['go_to_time', { time: '22:00' }],
    ] as const) {
      const r = runTool(ctxFor(store, ALL_SCOPE, NOW), tool, input)
      expect(r.ok, `${tool} ${JSON.stringify(input)} ${r.error}`).toBe(true)
      const said = say(tool, r)
      expect(said.length).toBeGreaterThan(10)
      expect(ungroundedNumbers(said, [r.data]), said).toEqual([])
    }
  })

  it('o oră în afara zilei de festival sau neînțeleasă primește un refuz clar', () => {
    const c = ctxFor(store, ALL_SCOPE, NOW)
    expect(runTool(c, 'state_at', { time: '09:00' }).error).toMatch(/12:00 la 06:00/)
    expect(runTool(c, 'state_at', { time: 'cândva' }).ok).toBe(false)
  })
})

describe('cursorul în afara lui „acum”: QM citește la acel moment, iar o comandă îl face prezent', () => {
  const owed = (s: ReturnType<typeof controlStore>, extra: Partial<TurnInput> = {}) => owner(s, { view_at: at(19, 0), ...extra })

  it('o comandă cât privești alt moment: momentul devine prezentul, comanda se face acolo, răspunsul o spune primul', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owed(s), text: 'trimite 2 oameni la sectorul 1' })
    expect(r.text).toMatch(/^Am făcut din 19:00 prezentul\./)
    expect(r.text).not.toMatch(/adus înapoi la acum/)
    expect(r.cursor).toEqual({ at: null })
    expect(r.pending).toBeNull()
    expect(r.did).toContain('Oameni trimiși')
    expect(controlState(s).clock_offset_min).toBe(-120)
    // the people were dispatched on the new present: they are deployed, and the clock the screens follow reads 19:00 now
    expect(controlState(s).deployments.length).toBeGreaterThan(0)
    expect(clockOf(s, NOW)).toBe('19:00')
  })

  it('în engleză: „I made 19:00 the present.”', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owed(s, { lang: 'en' }), text: 'send 2 people to sector 1' })
    expect(r.text).toMatch(/^I made 19:00 the present\./)
    expect(r.cursor).toEqual({ at: null })
  })

  it('o comandă grea: momentul devine prezent, apoi așteaptă un singur „Da”; „Da” nu mută ceasul din nou', async () => {
    const s = controlStore()
    const heavy = await runTurn({ ...owed(s), text: 'redu volumul la scena mare' })
    expect(heavy.text).toMatch(/^Am făcut din 19:00 prezentul\./)
    expect(heavy.pending).not.toBeNull()
    expect(heavy.cursor).toEqual({ at: null })
    expect(controlState(s).clock_offset_min).toBe(-120)
    expect(controlState(s).levers).toEqual([])
    // the screen has dropped its cursor: the „Da” comes from „acum”, which is 19:00 now; even with a stale cursor it does not anchor again
    for (const stale of [null, at(18, 0)]) {
      const t = controlStore()
      const ask = await runTurn({ ...owed(t), text: 'redu volumul la scena mare' })
      const yes = await runTurn({ ...owner(t, { view_at: stale }), text: 'da', pending_token: ask.pending!.token })
      expect(yes.did).toContain('Volum redus')
      expect(yes.text).not.toMatch(/Am făcut din/)
      expect(yes.cursor).toBeNull()
      expect(controlState(t).clock_offset_min).toBe(-120)
    }
  })

  it('mai multe comenzi într-un mesaj: momentul devine prezent, apoi un singur „Da” pentru toate', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owed(s), text: 'trimite 2 oameni la sectorul 1 și redu volumul la scena mare' })
    expect(r.text).toMatch(/^Am făcut din 19:00 prezentul\./)
    expect(r.text).not.toMatch(/adus ecranul/)
    expect(r.pending).not.toBeNull()
    expect(r.cursor).toEqual({ at: null })
    expect(controlState(s).deployments).toEqual([])
    const yes = await runTurn({ ...owner(s), text: 'da', pending_token: r.pending!.token })
    expect(yes.did).toEqual(expect.arrayContaining(['Oameni trimiși', 'Volum redus']))
    expect(controlState(s).clock_offset_min).toBe(-120)
  })

  it('o întrebare despre alt moment nu mută ceasul', async () => {
    const s = controlStore()
    const r = await runTurn({ ...owed(s), text: 'cât de plin e sectorul 1' })
    expect(r.cursor).toBeNull()
    expect(r.text).not.toMatch(/Am făcut din/)
    expect(controlState(s).clock_offset_min).toBe(0)
  })

  it('o sesiune care nu poate muta ceasul: ca până acum, ecranul revine la acum și comanda așteaptă „Da”', async () => {
    const s = controlStore()
    const before = stateKey(s)
    const r = await runTurn({ ...owed(s, { may_set_clock: false }), text: 'trimite 2 oameni la sectorul 1' })
    expect(r.text).toMatch(/Ecranul era la 19:00; l-am adus înapoi la acum/)
    expect(r.cursor).toEqual({ at: null })
    expect(r.pending).not.toBeNull()
    expect(r.did).toEqual([])
    expect(stateKey(s)).toBe(before)
    expect(controlState(s).clock_offset_min).toBe(0)
    const heavy = await runTurn({ ...owed(s, { may_set_clock: false }), text: 'redu volumul la scena mare' })
    expect(heavy.pending).not.toBeNull()
    expect(heavy.cursor).toEqual({ at: null })
    expect(stateKey(s)).toBe(before)
    const yes = await runTurn({ ...owed(s, { may_set_clock: false }), text: 'da', pending_token: r.pending!.token })
    expect(yes.did).toContain('Oameni trimiși')
    expect(controlState(s).clock_offset_min).toBe(0)
  })

  it('cu sursa live trecutul rămâne istoric: ca până acum, nimic nu se mută', async () => {
    const s = controlStore()
    writeIngest(s, { source: 'live' })
    const before = stateKey(s)
    const r = await runTurn({ ...owed(s), text: 'trimite 2 oameni la sectorul 1' })
    expect(r.text).toMatch(/Ecranul era la 19:00; l-am adus înapoi la acum/)
    expect(r.pending).not.toBeNull()
    expect(stateKey(s)).toBe(before)
    expect(controlState(s).clock_offset_min).toBe(0)
  })

  it('o citire răspunde pentru momentul privit', async () => {
    const asked = await runTurn({ ...owner(store, { view_at: at(18, 0) }), text: 'cât de plin e sectorul 1' })
    const direct = runTool(ctxFor(store, ALL_SCOPE, at(18, 0)), 'zone_status', { place: 'sector-1' })
    expect(asked.text).toContain(`${(direct.data as { fill_pct: number }).fill_pct}%`)
  })

  it('modelul cu aceleași unelte: o comandă cât privești trecutul face momentul prezent și se execută acolo', async () => {
    const s = controlStore()
    const claude: ClaudeLike = {
      messages: {
        create: async (body: Anthropic.MessageCreateParamsNonStreaming) => {
          const last = body.messages[body.messages.length - 1]
          const done = Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result')
          return done
            ? ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Am trimis.' }] } as unknown as Anthropic.Message)
            : ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'send_people', input: { place: 'sector-1', count: 2 } }] } as unknown as Anthropic.Message)
        },
      },
    }
    const r = await runTurn({ ...owner(s, { view_at: at(19, 0), claude }), text: 'trimite 2 oameni la sectorul 1' })
    expect(r.text).toMatch(/^Am făcut din 19:00 prezentul\./)
    expect(r.cursor).toEqual({ at: null })
    expect(r.did).toContain('Oameni trimiși')
    expect(controlState(s).clock_offset_min).toBe(-120)
  })

  it('modelul, o sesiune care nu poate muta ceasul: ca până acum, comanda așteaptă „Da”', async () => {
    const s = controlStore()
    const before = stateKey(s)
    const claude: ClaudeLike = {
      messages: {
        create: async (body: Anthropic.MessageCreateParamsNonStreaming) => {
          const last = body.messages[body.messages.length - 1]
          const done = Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result')
          return done
            ? ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Nu pot acum.' }] } as unknown as Anthropic.Message)
            : ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'send_people', input: { place: 'sector-1', count: 2 } }] } as unknown as Anthropic.Message)
        },
      },
    }
    const r = await runTurn({ ...owner(s, { view_at: at(19, 0), claude, may_set_clock: false }), text: 'trimite 2 oameni la sectorul 1' })
    expect(r.did).toEqual([])
    expect(r.pending).not.toBeNull()
    expect(stateKey(s)).toBe(before)
  })
})

describe('aceleași reguli de scop', () => {
  it('un post vede în istoricul unui loc doar problemele și deciziile lui', () => {
    const s = controlStore()
    const bars = scopeFor(s, 'F60')
    const ctx = ctxFor(s, bars, NOW, `post:F60`, 'Șef baruri')
    void postOf
    const r = runTool(ctx, 'place_history', { place: 'sectorul 1', from: '19:00', to: '20:30' })
    expect(r.ok).toBe(true)
    expect((r.data as { issues: unknown[]; decisions: unknown[] }).decisions).toEqual([])
  })

  it('prognoza unui post: doar locurile lui', () => {
    const s = controlStore()
    const ctx = ctxFor(s, scopeFor(s, 'F60'), NOW, 'post:F60', 'Șef baruri')
    const r = runTool(ctx, 'forecast', { place: 'sectorul 1' })
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/partea ta/)
  })
})

describe('Live: viitorul nu există', () => {
  const live = controlStore()
  writeIngest(live, { source: 'live' })
  it('state_at în viitor, go_to_time în viitor și istoricul în viitor sunt refuzate', () => {
    const ctx = ctxFor(live, ALL_SCOPE, NOW)
    for (const [tool, input] of [['state_at', { time: '23:00' }], ['go_to_time', { time: '23:00' }], ['place_history', { place: 'poarta de nord', from: '22:00', to: '23:00' }]] as const) {
      const r = runTool(ctx, tool, input)
      expect(r.ok, tool).toBe(false)
    }
  })
  it('prognoza merge și în Live (estimare din istoric și program)', () => {
    const r = runTool(ctxFor(live, ALL_SCOPE, NOW), 'forecast', {})
    expect(r.ok).toBe(true)
    expect(r.data.estimate).toBe(true)
  })
})
