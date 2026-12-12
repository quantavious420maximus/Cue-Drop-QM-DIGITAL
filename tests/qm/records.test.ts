import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { postSub, ROLE_COOKIE, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { RecordRows } from '../../src/components/dosar/record-rows'
import { contractRecords } from '../../src/domain/dosar/contracts'
import { payrollDraft } from '../../src/domain/financiar/payroll'
import { employeeBook, EMPLOYMENT_TYPES } from '../../src/domain/dosar/employee'
import { dmy } from '../../src/domain/dosar/registry'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { readLog } from '../../src/domain/qm/log'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { handleAsk, newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { resetRuntime, runtime } from '../../src/lib/ops-runtime'
import { ALL_SCOPE, controlStore, NIGHT, scopeFor, SECRET } from './helpers'

const store = controlStore()
const book = employeeBook(store)
const ask = async (text: string, extra: Partial<TurnInput> = {}) => runTurn({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), lang: 'en', ...extra, text })

describe('înregistrările oamenilor: demo, deterministe, verosimile', () => {
  it('fiecare titular de post are una, cu toate câmpurile și numai date de demo', () => {
    expect(book.size).toBe(959)
    for (const r of book.values()) {
      expect(r.date_of_birth).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(r.work_email.endsWith('.example.test')).toBe(true)
      expect(r.work_phone).toMatch(/^tel\. demo \d{4}$/)
      // an adult at the day the demo is built around
      expect(Date.parse('2026-11-26') - Date.parse(r.date_of_birth)).toBeGreaterThan(18 * 365.25 * 86_400_000)
      expect(EMPLOYMENT_TYPES).toContain(r.employment_type)
      if (r.employment_type === 'contractor_via_firm') {
        expect([r.contract_number, r.hire_date, r.contract_signed_at]).toEqual([null, null, null])
        expect(r.firm_contract_number).toMatch(/^CTR-2026-\d{3}$/)
      } else {
        expect(r.contract_number).toMatch(/^CIM-\d{4}-\d{5}$/)
        expect((r.contract_signed_at as string) <= (r.contract_start as string)).toBe(true)
        expect((r.contract_start as string) < '2026-11-26' || r.employment_type !== 'seasonal').toBe(true)
      }
    }
    // the four kinds of employment all exist, and the numbers are all different
    expect(new Set([...book.values()].map((r) => r.employment_type)).size).toBe(4)
    const numbers = [...book.values()].map((r) => r.contract_number).filter(Boolean)
    expect(new Set(numbers).size).toBe(numbers.length)
  })
  it('aceeași în două magazine, la fel după o repornire', () => {
    const again = controlStore()
    expect(JSON.stringify([...employeeBook(again).values()])).toBe(JSON.stringify([...book.values()]))
    expect(JSON.stringify(contractRecords(again))).toBe(JSON.stringify(contractRecords(store)))
  })
  it('pay basis is the payroll draft rate, not a second figure; contracts keep their ids and values; no national ID, address, health or family field', () => {
    const rec = book.get('64a.3.1.1')!
    expect(rec.pay_basis.rate).toBe(payrollDraft(store).find((r) => r.post_id === '64a.3.1.1')?.rate)
    expect(Object.keys(rec).join(' ')).not.toMatch(/cnp|national|address|adres|health|family|sanat/i)
    const c = contractRecords(store)
    expect(c.map((x) => x.id).slice(0, 3)).toEqual(['ctr-001', 'ctr-002', 'ctr-003'])
    expect(c[0].value).toBe(88_000_000)
    expect(c.filter((x) => x.status === 'ciorna').every((x) => x.signed_at === null)).toBe(true)
    expect(c.filter((x) => x.status !== 'ciorna').every((x) => x.signed_at !== null && x.signed_at < x.start)).toBe(true)
  })
})

describe('întrebările din cerere, în română, cu răspuns în engleză', () => {
  const paula = book.get('64a.3')!
  const nelu = book.get('64a.3.1.1')!
  it('„când s-a născut X de la blocul sanitar 3”', async () => {
    const r = await ask('când s-a născut Paula de la blocul sanitar 3')
    expect(r.text).toContain(dmy('en', paula.date_of_birth))
    expect(r.text).toContain('Paula Tărâmescu')
    expect(r.meta.personal).toBe(true)
  })
  it('„ce contract are X și când a fost semnat”: pentru cine lucrează prin firmă, contractul comercial al firmei', async () => {
    const r = await ask('ce contract are Nelu Scânteieru și când a fost semnat')
    expect(r.text).toContain(nelu.firm_contract_number)
    expect(r.text).toContain(dmy('en', nelu.firm_contract_signed_at as string))
  })
  it('pentru un angajat al organizatorului: numărul contractului de muncă și data semnării', async () => {
    const e = [...book.values()].find((x) => x.employment_type === 'full_time' && x.manager)!
    const r = await ask(`ce contract are ${e.name} și când a fost semnat`)
    expect(r.text).toContain(e.contract_number)
    expect(r.text).toContain(dmy('en', e.contract_signed_at as string))
  })
  it('„cine a semnat contractul cu firma Y și la ce dată” și „numărul contractului cu Y”', async () => {
    const c = contractRecords(store).find((x) => x.number === 'CTR-2026-033')!
    const r = await ask('cine a semnat contractul cu firma Sanitar Demo Șase și la ce dată')
    for (const k of [c.org_signatory_name, c.firm_signatory_name, dmy('en', c.signed_at as string), c.number]) expect(r.text).toContain(k)
    const n = await ask('numărul contractului cu Sanitar Demo Șase')
    expect(n.text).toContain('CTR-2026-033')
    expect(n.text).toContain('CTR-2026-034')
  })
  it('„când a fost angajat X”, „cine sunt oamenii de la blocul sanitar 3 și ce contracte au”', async () => {
    const e = [...book.values()].find((x) => x.employment_type === 'part_time')!
    expect((await ask(`când a fost angajat ${e.name}`)).text).toContain(dmy('en', e.hire_date as string))
    const list = await ask('cine sunt oamenii de la blocul sanitar 3 și ce contracte au')
    expect(list.text).toContain('Paula Tărâmescu')
    expect(list.text).toContain('Nelu Scânteieru')
    expect(list.text).toContain('CTR-2026-033')
  })
  it('„câți angajați are departamentul Z și care e fondul de salarii”', async () => {
    const r = await ask('câți angajați are departamentul Toalete și care e fondul de salarii')
    expect(r.text).toMatch(/headcount: 28 posts/)
    expect(r.text).toMatch(/payroll fund: [\d.]+,\d\d lei/)
  })
  it('„ce contracte expiră luna asta” dă numerele și semnarea', async () => {
    const r = await ask('ce contracte expiră luna asta')
    expect(r.text).toMatch(/CTR-2026-\d{3}/)
    expect(r.text).toMatch(/signed \d+ \w+ 2026/)
    expect(r.text).not.toMatch(/signing date is not kept/)
  })
  it('în română răspunde în română', async () => {
    const r = await ask('când s-a născut Paula de la blocul sanitar 3', { lang: 'ro' })
    expect(r.text).toContain(dmy('ro', paula.date_of_birth))
    expect(r.text).toContain('data nașterii')
  })
  it('când sunt mai mulți, întreabă care; răspunsul îl alege; pronumele continuă', async () => {
    const q = await ask('când s-a născut Paula')
    expect(q.text).toMatch(/I found 24 matches .*Which one do you mean\?/)
    expect(q.meta.personal).toBe(false)
    const history = [{ role: 'user' as const, text: 'când s-a născut Paula' }, { role: 'assistant' as const, text: q.text }]
    const pick = await ask('cea de la blocul sanitar 3', { history })
    expect(pick.text).toContain(dmy('en', paula.date_of_birth))
    const next = await ask('și când a fost angajată?', { history: [...history, { role: 'user', text: 'cea de la blocul sanitar 3' }, { role: 'assistant', text: pick.text }] })
    expect(next.text).toContain('Paula Tărâmescu')
    expect(next.text).toMatch(/hire date/)
  })
  it('un om după post și loc; un nume care nu există', async () => {
    const r = await ask('cine are numărul de telefon al agentului de igienizare de la blocul sanitar 3')
    expect(r.text).toContain(nelu.work_phone)
    expect((await ask('când a fost angajat Matei Pufulescu')).text).toMatch(/I find no person/)
  })
  it('CNP, adresă, sănătate, familie: spune că nu le ține', async () => {
    for (const q of ['ce CNP are Nelu Scânteieru', 'what is the home address of Nelu Scânteieru', 'ce boli are Nelu Scânteieru']) expect((await ask(q)).text).toMatch(/deliberately holds no national ID number/)
  })
  it('o înregistrare cu mai multe contracte se spune pentru primele trei', async () => {
    const r = await ask('cine a semnat contractul cu firma Paza Demo Unu')
    expect(r.text).toMatch(/There are 3 more/)
  })
})

describe('Claude primește aceleași unelte, cu câmpurile din catalog', () => {
  it('record_get și people_with sunt în lista de unelte, iar descrierea numește fiecare câmp al fiecărui fel de înregistrare', async () => {
    const { TOOL_SPECS } = await import('../../src/domain/qm/tools')
    const { askedFields, ENTITY_NAMES } = await import('../../src/domain/dosar/registry')
    const get = TOOL_SPECS.find((t) => t.name === 'record_get')
    expect(get).toBeDefined()
    expect(TOOL_SPECS.some((t) => t.name === 'people_with')).toBe(true)
    for (const e of ENTITY_NAMES) for (const { key } of askedFields(e)) expect(get?.description, `${e}.${key}`).toContain(key)
  })
  it('plata unui om numit e date personale în jurnal', async () => {
    expect((await ask('cu cât e plătit Nelu Scânteieru')).meta.personal).toBe(true)
    expect((await ask('cu cât sunt plătiți în general')).meta.personal).toBe(false)
  })
})

describe('un șef de departament cere despre un om din afara părții lui, sau despre salariu', () => {
  const asHead = (id: string): Partial<TurnInput> => ({ scope: scopeFor(store, id), who: `post:${postSub(id)}`, actor_label: id })
  it('refuză, și nu spune nimic din înregistrare', async () => {
    const other = book.get('F46')!
    const r = await ask(`când s-a născut ${other.name}`, asHead('F64'))
    expect(r.text).toMatch(/not in your part/)
    expect(r.text).not.toContain(dmy('en', other.date_of_birth))
    expect(r.meta.personal).toBe(false)
  })
  it('pentru unul dintre ai lui: contractul da, data nașterii și plata nu', async () => {
    const nelu = book.get('64a.3.1.1')!
    expect((await ask('ce contract are Nelu Scânteieru', asHead('F64'))).text).toContain(nelu.firm_contract_number)
    expect((await ask('când s-a născut Nelu Scânteieru', asHead('F64'))).text).toMatch(/can be seen only by the owner and the organiser/)
    expect((await ask('care e baza de plată a lui Nelu Scânteieru', asHead('F64'))).text).not.toMatch(/lei/)
  })
})

describe('jurnalul QM: răspunsurile cu date personale poartă marcajul „date personale”, cu cine a întrebat', () => {
  const env: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: 'o-cheie-de-sesiune-destul-de-lunga' }
  const exp = Math.floor(NIGHT.getTime() / 1000) + 3600
  beforeEach(() => {
    resetRuntime()
    runtime().qm_lang = 'en'
  })
  const deps = (): QmDeps => ({ env, now: () => NIGHT, withStore: (job) => Promise.resolve(job(store)), readStore: () => Promise.resolve(store), claudeFor: () => ({ messages: { create: () => Promise.reject(new Error('fără rețea')) } }) as never, fetch: (() => Promise.reject(new Error('fără rețea'))) as typeof fetch, limiters: newLimiters() })
  const post = async (cookie: string, text: string) => handleAsk(new Request('http://localhost/api/qm/ask', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ text }) }), deps())
  it('marcajul stă pe schimbul cu date personale, nu pe cel fără', async () => {
    const owner = `${GATE_COOKIE}=${await signSession(env.SCENA_SESSION_SECRET as string, exp)}`
    const claim: RoleClaim = { role: 'post', sub: postSub('F64') }
    const head = `${ROLE_COOKIE}=${await signRoleSession(env.SCENA_SESSION_SECRET as string, claim, exp)}`
    const before = readLog(store).entries.length
    expect((await post(owner, 'când s-a născut Paula de la blocul sanitar 3')).status).toBe(200)
    expect((await post(owner, 'ce firme avem')).status).toBe(200)
    expect((await post(head, 'ce telefon are Nelu Scânteieru')).status).toBe(200)
    const entries = readLog(store).entries.slice(before)
    expect(entries.map((e) => [e.who, e.personal === true])).toEqual([['Proprietar', true], ['Proprietar', false], ['Manager facilități sanitare', true]])
  })
})

describe('paginile arată aceleași câmpuri, doar celor care au voie', () => {
  const rec = book.get('64a.3.1.1') as unknown as Record<string, unknown>
  const html = (scope: typeof ALL_SCOPE, lang: 'ro' | 'en' = 'ro') => renderToStaticMarkup(createElement(RecordRows, { entity: 'person', record: rec, store, scope, now: NIGHT, lang }))
  it('proprietarul și organizatorul văd toate câmpurile, cu data ca dată', () => {
    const h = html(ALL_SCOPE)
    for (const k of ['date_of_birth', 'hire_date', 'contract_number', 'pay_basis', 'work_phone', 'work_email', 'manager']) expect(h, k).toContain(`data-field="${k}"`)
    expect(h).toContain(`<time dateTime="${book.get('64a.3.1.1')!.date_of_birth}">`)
  })
  it('un șef de departament nu vede nașterea și plata; un post de teren nu vede nimic al altuia', () => {
    const head = html(scopeFor(store, 'F64'))
    expect(head).toContain('data-field="work_phone"')
    expect(head).not.toContain('data-field="date_of_birth"')
    expect(head).not.toContain('data-field="pay_basis"')
    const field = html(scopeFor(store, '64a.3.2.1'))
    expect(field).toContain('data-field="post_title"')
    for (const k of ['date_of_birth', 'work_phone', 'contract_number', 'pay_basis', 'manager']) expect(field, k).not.toContain(`data-field="${k}"`)
  })
  it('în engleză, aceleași câmpuri cu numele englezești', () => {
    expect(html(ALL_SCOPE, 'en')).toContain('Date of birth')
  })
})
