import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { stockAt } from '../../src/domain/financiar/stock'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { modelTurn, SYSTEM_PROMPT, SYSTEM_PROMPT_EN, systemPrompt, type ClaudeLike } from '../../src/domain/qm/claude'
import { answerTo } from '../../src/domain/qm/confirm'
import { helpText, HELP_TEXT, hoursInEn, planFor } from '../../src/domain/qm/engine'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { say } from '../../src/domain/qm/speak'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { buildContext } from '../../src/domain/qm/context'
import { namedPlaces } from '../../src/domain/qm/context'
import type { Store } from '../../src/domain/store'
import { translate } from '../../src/lib/i18n'
import { langOf } from '../../src/lib/qm-server'
import { QUICK_KEYS, QUICK_QUESTIONS } from '../../src/components/control/qm-bubble'
import { ALL_SCOPE, controlStore, LATE, NIGHT, SECRET } from '../qm/helpers'

const base = (store: Store, now = NIGHT, lang: 'ro' | 'en' = 'en'): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), lang })
const ctxEn = (store: Store, now = NIGHT) => buildContext({ store, scope: ALL_SCOPE, now, who: 'owner', actor_label: 'Proprietar', distance: alleyDistance(store), lang: 'en' })

/** Every name the data holds (places, departments, posts and holders, products, firms): what an English answer keeps as written. */
function namesOf(store: Store): string[] {
  const out = new Set<string>()
  for (const p of namedPlaces(store)) out.add(p.name)
  for (const d of store.departments.values()) out.add(d.name)
  for (const p of store.posts.values()) {
    out.add(p.title)
    if (p.holder) out.add(p.holder)
  }
  for (const s of stockAt(store, LATE)) for (const r of s.rows) out.add(r.name)
  for (const f of store.firms.values()) out.add((f as { name: string }).name)
  return [...out].filter(Boolean).sort((a, b) => b.length - a.length)
}

const RO_WORDS = /\b(și|sau|de|la|cu|în|nu|sunt|este|oameni|acum|probleme|problemă|ore|tură|stoc|Confirmi|deschisă|simulat|simulate|ziua|până|pentru|evacuarea)\b/i

/** What is left of Romanian in an answer once the names are taken out. Empty means the answer is English. */
function romanianIn(text: string, names: string[]): string[] {
  let rest = text
  for (const n of names) rest = rest.split(n).join(' ')
  const hits: string[] = []
  const letters = rest.match(/[ăâîșțĂÂÎȘȚ„]/g)
  if (letters) hits.push(...letters)
  const word = rest.match(RO_WORDS)
  if (word) hits.push(word[0])
  return hits
}

describe('QM in English: the deterministic engine understands English and never answers in Romanian', () => {
  const store = controlStore()
  const names = namesOf(store)

  it('the five quick questions are the bubble’s own, sent as typed, and each becomes tools', () => {
    expect(QUICK_QUESTIONS).toEqual(QUICK_KEYS.map((k) => translate('ro', k)))
    const ctx = ctxEn(store)
    for (const k of QUICK_KEYS) {
      const q = translate('en', k)
      const plan = planFor(q, ctx)
      expect(plan.steps.length, q).toBeGreaterThan(0)
    }
  })

  const QUESTIONS: [string, string][] = [
    ['What problems do we have?', 'open_issues'],
    ['Which one needs the most attention?', 'issue_detail'],
    ['Who is playing on the main stage now?', 'now_playing'],
    ['Who is on shift at the north gate?', 'who_on_shift'],
    ['How full is sector 1?', 'zone_status'],
    ['How much stock does bar 6 have?', 'stock_of'],
    ['Who is free near stage 2?', 'nearest_free'],
    ['Who are the nearest free stewards to the north gate?', 'nearest_free'],
    ["What's the forecast?", 'forecast'],
    ['Forecast for sector 1', 'forecast'],
    ['Back to now', 'back_to_now'],
    ['What happens if we evacuate sector 1?', 'evacuation_plan'],
    ['What would happen if we evacuated the whole site?', 'evacuation_plan'],
    ['How much did we take today?', 'revenue_today'],
    ['Which bar sells the most?', 'best_place'],
    ['What runs out first?', 'first_to_run_out'],
    ['Show me 21:00', 'go_to_time'],
    ['How was it at 20:00?', 'state_at'],
    ['What happened at sector 1 between 20 and 21?', 'place_history'],
    ['What is the density?', 'density_of'],
    ['Density of sector 1', 'density_of'],
    ['Any overdue invoices?', 'accounts_summary'],
    ['Who is on duty at stage 2?', 'who_on_shift'],
    ['Who confirmed?', 'dispatch_status'],
  ]
  it.each(QUESTIONS)('„%s” plans %s and the answer is English, with every number from a tool', (q, tool) => {
    const ctx = ctxEn(store, tool === 'stock_of' ? LATE : NIGHT)
    const plan = planFor(q, ctx)
    expect(plan.steps.map((s) => s.tool), q).toEqual([tool])
    const results = plan.steps.map((s) => runTool(ctx, s.tool, s.input))
    const said = results.map((r, i) => say(plan.steps[i].tool, r, 'en')).join(' ')
    expect(said.length).toBeGreaterThan(10)
    expect(romanianIn(said, names), said).toEqual([])
    expect(ungroundedNumbers(said, results.map((r) => r.data)), said).toEqual([])
  })

  it('the north gate, the main stage and sector 1 are the places a Romanian speaker means by the same words', () => {
    const ctx = ctxEn(store)
    expect(planFor('Who is on shift at the north gate?', ctx).steps[0].input).toMatchObject({ place: 'poarta-1' })
    expect(planFor('Who is playing on the main stage now?', ctx).steps[0].input).toMatchObject({ stage: 'scena-1' })
    expect(planFor('How full is sector 1?', ctx).steps[0].input).toMatchObject({ place: 'sector-1' })
    // „the” is not „The Bus”
    expect(planFor('Which one needs the most attention?', ctx).steps[0].input).toEqual({})
  })

  it('a clock said in English is an hour, and two of them keep their order', () => {
    expect(hoursInEn('show me 21 00')).toEqual(['21:00'])
    expect(hoursInEn('what happened at sector 1 between 20 and 21')).toEqual(['20:00', '21:00'])
    expect(hoursInEn('how was it at 22 30')).toEqual(['22:30'])
  })

  it('a sentence it does not know gets the English help, without a number', async () => {
    const r = await runTurn({ ...base(store), text: 'blah blah blah' })
    expect(r.text).toBe(helpText('en'))
    expect(r.text).not.toBe(HELP_TEXT)
    expect(ungroundedNumbers(r.text, [])).toEqual([])
  })

  it('a Romanian sentence typed on the English screen is still understood, and answered in English', async () => {
    const r = await runTurn({ ...base(store), text: 'cine e de tură la intrarea de nord' })
    expect(r.text).toMatch(/^There (is|are) \d+ (person|people) on shift at Intrarea de nord-vest/)
  })

  it('a place it cannot tell apart is one short English question', async () => {
    const r = await runTurn({ ...base(controlStore()), text: 'Send 2 people to Nibiru' })
    expect(r.text).toMatch(/^Do you mean .+ or .+\?$/)
  })

  it('an empty turn is said in English', async () => {
    expect((await runTurn({ ...base(store), text: '   ' })).text).toMatch(/^I didn't hear anything/)
  })
})

describe('actions in English: sending people, the two-turn confirmation and the simulated replies', () => {
  it('send people: English answer, English „done” line and English simulated replies', async () => {
    const store = controlStore()
    const names = namesOf(store)
    const r = await runTurn({ ...base(store), text: 'Send 2 stewards to the north gate' })
    expect(r.did).toEqual(['People sent'])
    expect(r.focus).toBe('poarta-1')
    expect(r.text).toMatch(/I asked for 2 people \(Crowd management\) at Intrarea de nord-vest\./)
    expect(r.text).toMatch(/simulated/)
    expect(romanianIn(r.text, names)).toEqual([])
    expect(r.replies).toHaveLength(2)
    for (const x of r.replies) expect(x.text).toBe('Got it, on my way. (simulated answer)')
  })

  it('a heavy action asks „Confirm?” in English and runs on „Yes”', async () => {
    const store = controlStore()
    const b = base(store)
    const asked = await runTurn({ ...b, text: 'Lower the volume on the main stage' })
    expect(asked.pending).not.toBeNull()
    expect(asked.text).toBe('I\'ll lower the volume at Beach, Please! Stage for 15 minutes. Confirm?')
    const done = await runTurn({ ...b, text: 'Yes', pending_token: asked.pending!.token })
    expect(done.did).toEqual(['Volume lowered'])
    expect(done.text).toMatch(/^Done\. I lowered the volume at Beach, Please! Stage for 15 minutes, until \d\d:\d\d\.$/)
  })

  it('an evacuation is never started in the asking turn: a drill says DRILL, and „No” changes nothing', async () => {
    const store = controlStore()
    const b = base(store)
    const asked = await runTurn({ ...b, text: 'Start an evacuation drill of sector 1' })
    expect(asked.pending).not.toBeNull()
    expect(asked.did).toEqual([])
    expect(asked.text).toMatch(/^DRILL\. Starting the evacuation of “Zona Beach, Please! Stage”, reason: drill\. [\d,]+ people move/)
    expect(asked.text).toMatch(/demo estimates, and the decision belongs to the safety officer\. Confirm\?$/)
    expect(romanianIn(asked.text, namesOf(store))).toEqual([])
    const no = await runTurn({ ...b, text: 'No', pending_token: asked.pending!.token })
    expect(no.text).toBe("OK, I won't do anything.")
  })

  it('a question about an evacuation of the whole site answers with the plan and starts nothing', async () => {
    const store = controlStore()
    const r = await runTurn({ ...base(store), text: 'What would happen if we evacuated the whole site?' })
    expect(r.pending).toBeNull()
    expect(r.text).toMatch(/^If you evacuate the whole site: [\d,]+ people/)
    expect(r.text).toMatch(/Nothing has started\./)
  })

  it('the answers of the confirmation in English', () => {
    for (const yes of ['Yes', 'yes please', 'confirm', 'go ahead', 'sure']) expect(answerTo(yes), yes).toBe('da')
    for (const no of ['No', 'cancel', "don't", 'no thanks']) expect(answerTo(no), no).toBe('nu')
    expect(answerTo('yes but not now please really')).toBe('altceva')
  })
})

describe('Romanian stays exactly as it was', () => {
  it('the same question without a language and with Romanian gives the same Romanian answer', async () => {
    const a = await runTurn({ ...base(controlStore(), NIGHT, 'ro'), text: 'ce probleme avem' })
    const { lang: _l, ...noLang } = base(controlStore(), NIGHT, 'ro')
    const b = await runTurn({ ...noLang, text: 'ce probleme avem' })
    expect(a.text).toBe(b.text)
    expect(a.text).toMatch(/probleme deschise|problemă deschisă/)
  })
  it('an English sentence on the Romanian screen gets the Romanian help', async () => {
    const r = await runTurn({ ...base(controlStore(), NIGHT, 'ro'), text: 'blah blah' })
    expect(r.text).toBe(HELP_TEXT)
  })
})

describe('the model answers in the language of the person', () => {
  it('the English prompt says English, keeps every rule, and has no Romanian instruction left', () => {
    expect(systemPrompt('ro')).toBe(SYSTEM_PROMPT)
    expect(systemPrompt('en')).toBe(SYSTEM_PROMPT_EN)
    expect(SYSTEM_PROMPT_EN).toMatch(/You speak English/)
    expect(SYSTEM_PROMPT_EN).toMatch(/Never answer in Romanian/)
    expect(SYSTEM_PROMPT_EN).toMatch(/back to now/)
    expect(SYSTEM_PROMPT_EN).not.toMatch(/You speak Romanian|înapoi la acum|“estimare”|parțial estimate/)
    // the rule about numbers is the same in both
    expect(SYSTEM_PROMPT_EN).toMatch(/Write numbers as digits, copied from the tool results/)
  })

  it('the turn hands the English prompt to the model and keeps an English reply whose numbers came from the tools', async () => {
    const store = controlStore()
    const seen: string[] = []
    let step = 0
    const fake: ClaudeLike = {
      messages: {
        create: async (body) => {
          seen.push(String(body.system))
          step++
          if (step === 1) return { id: 'm1', type: 'message', role: 'assistant', model: 'x', stop_reason: 'tool_use', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'tool_use', id: 't1', name: 'zone_status', input: { place: 'sector 1' } }] } as unknown as Anthropic.Message
          return { id: 'm2', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'Sector 1 is about 73% full. Simulated data.' }] } as unknown as Anthropic.Message
        },
      },
    }
    const r = await runTurn({ ...base(store), text: 'How full is sector 1?', claude: fake })
    expect(seen.every((s) => s === SYSTEM_PROMPT_EN)).toBe(true)
    expect(r.brain).toBe('claude')
    expect(r.text).toBe('Sector 1 is about 73% full. Simulated data.')
  })

  it('an English reply with a number no tool gave is replaced by the English templates', async () => {
    const store = controlStore()
    let step = 0
    const fake: ClaudeLike = {
      messages: {
        create: async () => {
          step++
          if (step === 1) return { id: 'm1', type: 'message', role: 'assistant', model: 'x', stop_reason: 'tool_use', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'tool_use', id: 't1', name: 'zone_status', input: { place: 'sector 1' } }] } as unknown as Anthropic.Message
          return { id: 'm2', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'Sector 1 has nine hundred thousand people.' }] } as unknown as Anthropic.Message
        },
      },
    }
    const r = await runTurn({ ...base(store), text: 'How full is sector 1?', claude: fake })
    expect(r.text).toMatch(/^Zona Beach, Please! Stage is \d+% full/)
  })

  it('English number words count as numbers for the grounding check', () => {
    expect(ungroundedNumbers('About twelve people.', [{ n: 5 }])).toEqual(['12'])
    expect(ungroundedNumbers('There are 1,234 people.', [{ n: 1234 }])).toEqual([])
    expect(ungroundedNumbers('One gate is open.', [])).toEqual([])
  })

  it('modelTurn without a language still sends the Romanian prompt', async () => {
    const seen: string[] = []
    const fake: ClaudeLike = { messages: { create: async (body) => (seen.push(String(body.system)), { id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'Bună.' }] } as unknown as Anthropic.Message) } }
    await modelTurn(fake, async () => ({ ok: true, data: {} }), [], 'salut')
    expect(seen).toEqual([SYSTEM_PROMPT])
  })
})

describe('the language reaches the server only from the cookie', () => {
  const req = (cookie: string) => new Request('http://localhost/api/qm/ask', { headers: { cookie } })
  it('en and ro, nothing else', () => {
    expect(langOf(req('scena_lang=en'))).toBe('en')
    expect(langOf(req('a=b; scena_lang=ro'))).toBe('ro')
    expect(langOf(req('scena_lang=fr'))).toBe('ro')
    expect(langOf(req('scena_lang=en%3Cscript'))).toBe('ro')
    expect(langOf(req(''))).toBe('ro')
  })
})
