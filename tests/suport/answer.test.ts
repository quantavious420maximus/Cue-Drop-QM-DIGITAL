import { beforeEach, describe, expect, it } from 'vitest'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { list } from '../../src/domain/journal'
import type { Store } from '../../src/domain/store'
import { answerQuestion } from '../../src/domain/suport/answer'
import { closeCase, intentCounts, openCases } from '../../src/domain/suport/cases'
import { keywordClassifier } from '../../src/domain/suport/classifier'
import { addsNoNumbers, ESCALATION_NOTICE, formatRon, showDate } from '../../src/domain/suport/templates'
import type { Answer, Writer } from '../../src/domain/suport/types'
import type { Ticket } from '../../src/domain/types'
import { createSeededStore } from '../../src/twin/context'
import { FAQ } from './faq'

const now = new Date('2026-11-26T12:00:00Z')
const FESTIVAL = 'Regulamentul Festivalului Marea Albastră 2027'
const CAMPANIE = 'Regulamentul campaniei Valul de Vară'
const deps = { classifier: keywordClassifier }

let store: Store
const ticketOf = (email: string): Ticket => [...store.tickets.values()].find((t) => t.customer_email === email) as Ticket

async function ask(question: string, email = 'ioana.vasilescu@example.test', d: Parameters<typeof answerQuestion>[2] = deps): Promise<Answer> {
  const r = await answerQuestion(store, { barcode: ticketOf(email).barcode, question }, d, now)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

/** Drops the campaign's rules for `key`, so only the festival regulation speaks. */
function dropCampaignRule(key: string) {
  for (const r of [...store.rules.values()]) if (r.key === key && r.document === CAMPANIE) store.rules.delete(r.id)
}

beforeEach(() => {
  store = createSeededStore()
  seedDemoBuyers(store)
})

describe('suport: intenții din FAQ', () => {
  it.each(FAQ)('„%s” se clasifică și primește un răspuns', async (q, intent) => {
    const a = await ask(q)
    expect(a.intent).toBe(intent)
    expect(a.text.length).toBeGreaterThan(10)
  })

  it('textul șabloanelor nu conține linii de dialog lungi sau medii', async () => {
    for (const q of ['Am scris pe mail și încă nu am primit răspuns. Ce fac?', 'Care este limita de vârstă?', 'Ce meniu e la bar?']) {
      expect((await ask(q)).text).not.toMatch(/[—–]/)
    }
  })
})

describe('suport: răspunsul se calculează', () => {
  it('rambursarea citează valoarea regulii și sursa ei', async () => {
    dropCampaignRule('refund.deadline')
    const a = await ask('Ce fac dacă rambursarea durează mai mult?')
    expect(a.escalated).toBe(false)
    const f = a.facts.find((x) => x.label === 'Termenul de rambursare')!
    expect(f.value).toBe('14 zile')
    expect(f.source).toEqual({ document: FESTIVAL, sentence: 'Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.' })
    expect(a.text).toContain('14 zile')
    expect(a.text).toContain(FESTIVAL)
    expect(a.text).toContain('„Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.”')
  })

  it('poarta de contradicție: rambursarea contrazisă arată ambele valori și deschide exact un caz', async () => {
    const a = await ask('Ce fac dacă rambursarea durează mai mult?')
    expect(a.escalated).toBe(true)
    expect(a.escalation_reason).toBe('conflict')
    expect(a.facts.map((f) => f.value).sort()).toEqual(['14 zile', '30 zile'])
    expect(a.facts.map((f) => 'document' in f.source && f.source.document).sort()).toEqual([FESTIVAL, CAMPANIE])
    expect(a.text).toContain('14 zile')
    expect(a.text).toContain('30 zile')
    expect(a.text).toContain('nu aleg eu')
    expect(openCases(store)).toHaveLength(1)
    const c = openCases(store)[0]
    expect(c.id).toBe(a.case_id)
    expect(c.reason).toBe('conflict')
    expect(c.intent).toBe('refund')
    expect(c.facts).toEqual(a.facts)
    // the same question again does not pile up a second case
    await ask('Ce fac dacă rambursarea durează mai mult?')
    expect(openCases(store)).toHaveLength(1)
  })

  it('contradicțiile din seed prind și check-in, personalizare și vârstă', async () => {
    for (const [q, values] of [
      ['Cât costă taxa de check-in?', ['50 RON', '75 RON']],
      ['Până când îmi pot personaliza biletul?', ['2027-05-28', '2027-06-12']],
      ['Care este limita de vârstă?', ['16', '18']],
    ] as const) {
      const a = await ask(q)
      expect(a.escalation_reason).toBe('conflict')
      expect(a.facts.map((f) => f.value).sort()).toEqual([...values])
    }
    expect(openCases(store)).toHaveLength(3)
  })

  it('o regulă neconfirmată sau expirată nu intră în răspuns', async () => {
    dropCampaignRule('age')
    for (const r of store.rules.values()) if (r.key === 'age') store.rules.set(r.id, { ...r, confirmed_by: null })
    const noRule = await ask('Care este limita de vârstă?')
    expect(noRule.escalation_reason).toBe('no_rule')
    expect(noRule.facts).toEqual([])
    for (const r of store.rules.values()) if (r.key === 'age') store.rules.set(r.id, { ...r, confirmed_by: 'jurist:demo', valid_to: '2026-01-01' })
    expect((await ask('Care este limita de vârstă?')).escalation_reason).toBe('no_rule')
    for (const r of store.rules.values()) if (r.key === 'age') store.rules.set(r.id, { ...r, valid_to: null })
    const live = await ask('Care este limita de vârstă?')
    expect(live.escalated).toBe(false)
    expect(live.facts[0].value).toBe('16')
  })

  it('termenul de check-in vine din bilet', async () => {
    const t = ticketOf('ioana.vasilescu@example.test')
    const a = await ask('Până când pot face check-in?')
    expect(a.escalated).toBe(false)
    expect(a.facts[0]).toEqual({ label: 'Termenul de check-in', value: t.checkin_deadline, source: { ticket_field: 'checkin_deadline' } })
    expect(a.text).toContain(showDate(t.checkin_deadline as string))
    expect(a.facts[1].value).toBe('nefăcut')
  })

  it('biletul pierdut se descarcă din ecran, fără escaladare', async () => {
    const a = await ask('Ce fac dacă mi-am pierdut biletul sau nu îl găsesc în email?')
    expect(a.escalated).toBe(false)
    expect(a.text).toContain('descărca')
    expect(openCases(store)).toHaveLength(0)
  })

  it('upgrade-urile și prețurile vin din bilet', async () => {
    const t = ticketOf('ioana.vasilescu@example.test')
    const a = await ask('Pot face upgrade la bilet?')
    expect(a.facts).toHaveLength(t.available_upgrades.length)
    expect(a.facts[0].value).toBe(formatRon(t.available_upgrades[0].upgrade_price))
    expect(a.escalated).toBe(false)
  })

  it('ratele vin din planul cumpărătorului', async () => {
    const a = await ask('Câte rate mai am de plătit?', 'sara.popescu@example.test')
    expect(a.facts.find((f) => f.label === 'Rate plătite')?.value).toBe('1 din 8')
    expect(a.facts.some((f) => f.label === 'Următoarea rată' && f.value.includes('scadentă pe 10 decembrie 2026'))).toBe(true)
    const none = await ask('Câte rate mai am de plătit?')
    expect(none.facts[0].value).toBe('comanda nu este plătită în rate')
  })

  it('soldul brățării vine din fixture; fără brățară cazul merge la un om', async () => {
    const a = await ask('Care este soldul brățării mele?')
    expect(a.facts.find((f) => f.label.startsWith('Soldul'))?.value).toBe('168 RON')
    expect(a.escalated).toBe(false)
    const other = await ask('Care este soldul brățării mele?', 'sara.popescu@example.test')
    expect(other.escalation_reason).toBe('needs_human')
  })

  it('anulare, transfer, lipsă de răspuns și „altceva” merg la un om cu ce se știe', async () => {
    for (const q of ['Ce se întâmplă dacă un eveniment este anulat?', 'Pot transfera biletul altcuiva?', 'Am scris pe mail și încă nu am primit răspuns. Ce fac?', 'Ce meniu e la bar?']) {
      const a = await ask(q)
      expect(a.escalated).toBe(true)
      expect(a.escalation_reason).toBe('needs_human')
      expect(a.case_id).not.toBeNull()
    }
    expect(openCases(store)).toHaveLength(4)
    expect(ESCALATION_NOTICE).toBe('Am trimis întrebarea ta unui coleg, cu tot contextul.')
  })
})

describe('suport: erori și jurnal', () => {
  it('cod de bilet necunoscut dă o eroare, fără caz și fără eveniment', async () => {
    const r = await answerQuestion(store, { barcode: 'NU-EXISTA', question: 'Care este limita de vârstă?' }, deps, now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('TICKET_NOT_FOUND')
    expect(store.cases.size).toBe(0)
    expect(list(store, { type: 'support.asked' })).toHaveLength(0)
  })

  it('întrebare goală sau prea lungă dă eroare', async () => {
    const barcode = ticketOf('ioana.vasilescu@example.test').barcode
    for (const question of ['   ', 'a'.repeat(501)]) {
      const r = await answerQuestion(store, { barcode, question }, deps, now)
      expect(r.ok).toBe(false)
    }
  })

  it('un clasificator care aruncă dă „other”, nu o excepție', async () => {
    const boom = { classify: async () => { throw new Error('căzut') } }
    expect((await ask('orice', undefined, { classifier: boom })).intent).toBe('other')
  })

  it('scrie asked, answered, escalated și case_closed', async () => {
    const a = await ask('Ce fac dacă rambursarea durează mai mult?')
    expect(list(store, { type: 'support.asked' })).toHaveLength(1)
    expect(list(store, { type: 'support.answered' })[0].data).toMatchObject({ intent: 'refund', escalated: true, reason: 'conflict' })
    expect(list(store, { type: 'support.escalated' })).toHaveLength(1)
    const closed = closeCase(store, a.case_id as string, 'organizator:demo', now)
    expect(closed.ok && closed.value.status).toBe('closed')
    expect(closed.ok && closed.value.closed_at).toBe(now.toISOString())
    expect(openCases(store)).toHaveLength(0)
    expect(list(store, { type: 'support.case_closed' })).toHaveLength(1)
    closeCase(store, a.case_id as string, 'organizator:demo', now)
    expect(list(store, { type: 'support.case_closed' })).toHaveLength(1)
  })

  it('închiderea unui caz necunoscut dă eroare', () => {
    const r = closeCase(store, 'nu-exista', 'x', now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('CASE_NOT_FOUND')
  })

  it('numără întrebările pe intenție de la o dată încolo', async () => {
    await ask('Care este limita de vârstă?')
    await ask('Care este limita de vârstă?')
    await ask('Pot face upgrade la bilet?')
    expect(intentCounts(store, new Date('2026-11-26T00:00:00Z'))).toEqual([{ intent: 'age', count: 2 }, { intent: 'upgrade', count: 1 }])
    expect(intentCounts(store, new Date('2026-11-27T00:00:00Z'))).toEqual([])
  })
})

describe('suport: scriitorul nu poate adăuga numere', () => {
  const writer = (out: string): Writer => ({ write: async () => out })

  it('un text cu un număr inventat este respins în favoarea șablonului', async () => {
    dropCampaignRule('refund.deadline')
    const template = await ask('Cum cer rambursarea?')
    const invented = await ask('Cum cer rambursarea?', undefined, { classifier: keywordClassifier, writer: writer('Ai 99 de zile ca să ceri rambursarea.') })
    expect(invented.text).toBe(template.text)
    expect(invented.text).not.toContain('99')
  })

  it('un text care folosește doar numerele din fapte este acceptat', async () => {
    dropCampaignRule('refund.deadline')
    const ok = await ask('Cum cer rambursarea?', undefined, { classifier: keywordClassifier, writer: writer('Ai 14 zile de la cumpărare ca să ceri rambursarea.') })
    expect(ok.text).toBe('Ai 14 zile de la cumpărare ca să ceri rambursarea.')
  })

  it('un scriitor care aruncă sau întoarce gol lasă șablonul', async () => {
    dropCampaignRule('refund.deadline')
    const template = await ask('Cum cer rambursarea?')
    const boom: Writer = { write: async () => { throw new Error('căzut') } }
    expect((await ask('Cum cer rambursarea?', undefined, { classifier: keywordClassifier, writer: boom })).text).toBe(template.text)
    expect((await ask('Cum cer rambursarea?', undefined, { classifier: keywordClassifier, writer: writer('  ') })).text).toBe(template.text)
  })

  it('într-o contradicție scriitorul nu e folosit', async () => {
    const a = await ask('Cum cer rambursarea?', undefined, { classifier: keywordClassifier, writer: writer('Ai 14 zile.') })
    expect(a.text).not.toBe('Ai 14 zile.')
    expect(a.text).toContain('30 zile')
  })

  it('addsNoNumbers verifică fiecare număr', () => {
    const facts = [{ label: 'Taxa', value: '75 RON', source: { ticket_field: 'x' } }]
    expect(addsNoNumbers('Costă 75 RON.', facts)).toBe(true)
    expect(addsNoNumbers('Costă 76 RON.', facts)).toBe(false)
    expect(addsNoNumbers('Fără cifre.', facts)).toBe(true)
  })
})
