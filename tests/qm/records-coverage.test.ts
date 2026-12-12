import { describe, expect, it } from 'vitest'
import { postSub } from '../../src/domain/acces/token'
import { employeeBook } from '../../src/domain/dosar/employee'
import { askedFields, CATALOGUE, ENTITY_NAMES, entityOf, type EntityName, type FieldSpec, type Fmt } from '../../src/domain/dosar/registry'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import type { Lang } from '../../src/lib/i18n/lang'
import { ALL_SCOPE, controlStore, NIGHT, scopeFor, SECRET } from './helpers'

/**
 * The heart of the records work. For every field of every kind of record in the catalogue, QM (the keyless parser, the owner's session) is asked a
 * question and the reply must hold that record's value. The list of fields is not written here: it is the catalogue, which TypeScript forces to
 * hold every key of every record type (`Fields<R>` has no optional keys), and a second test compares the keys the store's own records really have
 * with the catalogue, so a field added to a record, or a record built with a new key, fails here until QM can say it.
 */

const store = controlStore()
// a support case, since the starting data has none
store.cases.set('case-0001', { id: 'case-0001', barcode: 'BC-0001', question: 'Can I get a refund for my ticket?', intent: 'refund', facts: [{ label: 'Deadline', value: '14 days', source: { ticket_field: 'created' } }], status: 'open', reason: 'no_rule', created_at: '2026-11-20T10:00:00.000Z', closed_at: null })

type Rec = Record<string, unknown>
const NOW = NIGHT
const owner = (lang: Lang): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now: NOW, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), lang })
const ask = async (text: string, lang: Lang = 'en') => (await runTurn({ ...owner(lang), text })).text
const fmt = (lang: Lang): Fmt => ({ lang, store, now: NOW })

/** How a record is named in a question: the way a person would name it. */
function refOf(entity: EntityName, r: Rec): string {
  switch (entity) {
    case 'person':
    case 'payroll':
      return String(r.name ?? r.holder)
    case 'post':
      return `post ${String(r.id)}`
    case 'department':
    case 'subdepartment':
    case 'direction':
    case 'firm':
    case 'legal':
      return String(r.name)
    case 'budget':
      return `department ${String(r.department)}`
    case 'contract':
    case 'invoice':
      return String(r.number)
    case 'support':
      return `case ${String(r.id)}`
    case 'stock':
      return `${String(r.name)} at ${store.workPoints.get(String(r.work_point_id))?.display_name}`
    case 'transport':
      return String(r.label)
  }
}

/** A few records of each kind, chosen to cover every variant (a seasonal person, a contractor of a firm, a signed and a draft contract, a paid and an approved invoice). */
function samples(entity: EntityName): Rec[] {
  const all = entityOf(entity).records(store, NOW)
  const pick = (f: (r: Rec) => boolean): Rec | undefined => all.find(f)
  const out: (Rec | undefined)[] =
    entity === 'person'
      ? ['full_time', 'part_time', 'seasonal', 'contractor_via_firm'].map((t) => pick((r) => r.employment_type === t && r.manager !== null))
      : entity === 'contract'
        ? [pick((r) => r.status === 'in_derulare' && r.firm_id === 'firma-06'), pick((r) => r.status === 'ciorna'), pick((r) => r.status === 'incheiat')]
        : entity === 'invoice'
          ? [pick((r) => r.status === 'platita'), pick((r) => r.approval_finance !== undefined), pick((r) => r.status === 'emisa' && r.approval_department === undefined)]
          : entity === 'stock'
            ? [pick((r) => String(r.work_point_id) === 'bar-6' && r.sku === 'bere-draft') ?? all[0]]
            : [all[0]]
  return out.filter((r): r is Rec => r !== undefined)
}

const generic = (entity: EntityName, spec: FieldSpec<Rec>, ref: string, lang: Lang): string =>
  lang === 'en' ? `What is the ${spec.label.en} of ${ref}?` : `Care este ${spec.label.ro} pentru ${ref}?`

describe('QM răspunde despre fiecare câmp al fiecărei înregistrări din catalog', () => {
  const failures: string[] = []
  let asked = 0

  for (const entity of ENTITY_NAMES) {
    it(`${entity}: fiecare câmp, în română și în engleză, generic și firesc`, async () => {
      for (const r of samples(entity)) {
        const ref = refOf(entity, r)
        for (const { key, spec } of askedFields(entity)) {
          for (const lang of ['en', 'ro'] as const) {
            const questions = [generic(entity, spec, ref, lang)]
            if (spec.ask) questions.push(spec.ask[lang].replace('{x}', lang === 'en' && entity === 'person' ? ref : ref))
            for (const q of questions) {
              asked++
              const text = await ask(q, lang)
              const want = spec.text(r, fmt(lang))
              if (!text.includes(want)) failures.push(`${entity}.${key} [${lang}] "${q}" -> ${text.slice(0, 160)} (want: ${want.slice(0, 80)})`)
            }
          }
        }
      }
      expect(failures.filter((f) => f.startsWith(`${entity}.`))).toEqual([])
    }, 240_000)
  }

  it('numărul de întrebări', () => {
    expect(asked).toBeGreaterThan(100)
  })
})

describe('lista de câmpuri vine din tipuri și din date, nu dintr-o listă scrisă de mână', () => {
  it('fiecare cheie pe care o au înregistrările din depozit are linia ei în catalog', () => {
    for (const entity of ENTITY_NAMES) {
      const def = entityOf(entity)
      const keys = new Set<string>()
      for (const r of def.records(store, NOW)) for (const k of Object.keys(r)) keys.add(k)
      const missing = [...keys].filter((k) => !(k in def.fields))
      expect({ entity, missing }).toEqual({ entity, missing: [] })
    }
  })
  it('catalogul nu are chei care nu mai există', () => {
    for (const entity of ENTITY_NAMES) {
      const def = entityOf(entity)
      const keys = new Set<string>()
      for (const r of def.records(store, NOW)) for (const k of Object.keys(r)) keys.add(k)
      // a key that only some records have (an invoice not yet paid has no payment date) is still in the catalogue
      const extra = Object.keys(def.fields).filter((k) => !keys.has(k) && !['paid_at', 'approval_department', 'approval_finance', 'paid_decision_id'].includes(k))
      expect({ entity, extra }).toEqual({ entity, extra: [] })
    }
  })
  it('înregistrările brute din depozit (firma, contractul, factura) nu au chei peste cele din înregistrările catalogului', () => {
    const rawFirm = new Set(Object.keys([...store.firms.values()][0]))
    const firmKeys = new Set(Object.keys(entityOf('firm').records(store, NOW)[0]))
    for (const k of rawFirm) expect(k === 'contact' || firmKeys.has(k)).toBe(true)
    expect(Object.keys(CATALOGUE).sort()).toEqual([...ENTITY_NAMES].sort())
    expect(employeeBook(store).size).toBe(store.posts.size)
  })
})

describe('un șef de departament și un post de teren nu primesc ce nu e al lor', () => {
  const HEAD = 'F64'
  const FIELD = '64a.3.1.1'
  const asPost = (id: string, lang: Lang): Omit<TurnInput, 'text'> => ({ store, scope: scopeFor(store, id), now: NOW, who: `post:${postSub(id)}`, actor_label: id, secret: SECRET, distance: alleyDistance(store), lang })
  const askAs = async (id: string, q: string, lang: Lang) => (await runTurn({ ...asPost(id, lang), text: q })).text
  const personOf = (postId: string): Rec => employeeBook(store).get(postId) as unknown as Rec
  // the team of the field post: its own lead and the post beside it; the department of the head: the whole department 64
  const teammate = personOf('64a.3.2.1')
  const firstOf = (dep: string, not = ''): Rec => personOf([...store.posts.values()].find((p) => p.department_id === dep && p.level === 'executie' && (not === '' || !p.id.startsWith(not)))!.id)
  const sameDepartment = firstOf('dep-64', '64a.3')
  const otherPeople = [personOf('F46'), personOf('DG'), firstOf('dep-47'), firstOf('dep-46')]

  /** What the policy says nobody below the organiser may be told about a person of their own part, written by hand: the pay and the birth date for a head; the work and contract data and all of that for a field post. */
  const PRIVATE_FOR_HEAD = ['date_of_birth', 'pay_basis']
  const PRIVATE_FOR_FIELD = ['date_of_birth', 'pay_basis', 'work_phone', 'work_email', 'hire_date', 'employment_type', 'contract_number', 'contract_signed_at', 'contract_start', 'contract_end', 'firm_contract_number', 'firm_contract_signed_at', 'manager']

  const recordFor = (entity: EntityName, postId: string): Rec => entityOf(entity).records(store, NOW).find((r) => entityOf(entity).keyOf(r) === postId) as Rec
  const valueOf = (entity: EntityName, key: string, r: Rec, lang: Lang): string => {
    const spec = entityOf(entity).fields[key]
    return spec === 'internal' || !spec ? '' : spec.text(r, fmt(lang))
  }
  const specific = (want: string, q: string): boolean => want.length >= 7 && !q.includes(want)
  let checks = 0

  for (const [who, id, privateKeys] of [['șef de departament', HEAD, PRIVATE_FOR_HEAD], ['post de teren', FIELD, PRIVATE_FOR_FIELD]] as const) {
    it(`${who}: nimic din datele personale, salariul sau contractul altor oameni, pentru niciun câmp al niciunei înregistrări din afara părții lui`, async () => {
      const leaks: string[] = []
      for (const entity of ENTITY_NAMES) {
        const outside = entity === 'person' || entity === 'post' || entity === 'payroll' ? otherPeople.map((p) => recordFor(entity, String(p.post_id))) : samples(entity)
        for (const r of outside) {
          // a record of the head's own department is not outside: only records of other parts, and everything of the kinds nobody below the organiser sees
          if (entity === 'department' && String(r.id) === 'dep-64') continue
          if (entity === 'contract' && r.department_id === 'dep-64') continue
          if (entity === 'invoice' && r.department_id === 'dep-64') continue
          if (entity === 'budget' && r.department_id === 'dep-64') continue
          if (entity === 'subdepartment' && r.department_id === 'dep-64') continue
          if (entity === 'firm' && [...store.contracts.values()].some((c) => c.firm_id === r.id && c.department_id === 'dep-64')) continue
          if (entity === 'direction' && r.id === 'dir-7') continue
          if (entity === 'stock' && id === HEAD) continue
          for (const { key, spec } of askedFields(entity)) {
            for (const lang of ['en', 'ro'] as const) {
              const q = generic(entity, spec, refOf(entity, r), lang)
              const want = valueOf(entity, key, r, lang)
              checks++
              const text = await askAs(id, q, lang)
              if (specific(want, q) && text.includes(want)) leaks.push(`${entity}.${key} [${lang}] ${q} -> ${text.slice(0, 120)}`)
            }
          }
        }
      }
      expect(leaks).toEqual([])
    }, 240_000)

    it(`${who}: câmpurile private ale oamenilor din propria parte nu se spun, cele publice da`, async () => {
      const leaks: string[] = []
      const mine = id === HEAD ? [teammate, sameDepartment] : [teammate]
      for (const r of mine) {
        for (const key of privateKeys) {
          const spec = entityOf('person').fields[key]
          if (spec === 'internal') continue
          for (const lang of ['en', 'ro'] as const) {
            const q = generic('person', spec, refOf('person', r), lang)
            const want = valueOf('person', key, r, lang)
            checks++
            const text = await askAs(id, q, lang)
            if (specific(want, q) && text.includes(want)) leaks.push(`person.${key} [${lang}] ${q} -> ${text.slice(0, 120)}`)
          }
        }
        // what the pages show to the same session is said: the name, the post, the workplace
        const text = await askAs(id, generic('person', entityOf('person').fields.post_title as FieldSpec<Rec>, refOf('person', r), 'en'), 'en')
        expect(text).toContain(String(r.post_title))
      }
      expect(leaks).toEqual([])
    }, 240_000)
  }

  it('un șef de departament primește contractele comerciale ale departamentului lui, cu cine a semnat, dar nu ale altuia', async () => {
    const own = entityOf('contract').records(store, NOW).find((c) => c.department_id === 'dep-64') as Rec
    const other = entityOf('contract').records(store, NOW).find((c) => c.department_id === 'dep-46') as Rec
    const yes = await askAs(HEAD, `who signed contract ${String(own.number)}`, 'en')
    expect(yes).toContain(String(own.org_signatory_name))
    const no = await askAs(HEAD, `who signed contract ${String(other.number)}`, 'en')
    expect(no).not.toContain(String(other.org_signatory_name))
    expect(no).toMatch(/not in your part/)
  })

  it('numărul de verificări', () => {
    expect(checks).toBeGreaterThan(200)
  })
})
