import { inScope, verdict } from '../dosar/access'
import type { ContractRecord } from '../dosar/contracts'
import { askedFields, dmy, ENTITY_NAMES, entityOf, NOT_HELD, signedSentence, type EntityName, type FieldSpec, type Fmt } from '../dosar/registry'
import { findRecords, type FindEnv } from '../dosar/find'
import { employeeBook } from '../dosar/employee'
import { namedPlaces, workPointIdsOf, type QmContext } from './context'
import { findPlace } from './engine'
import { resolveDepartment } from './resolve'
import { clip, groundPeople, L, num, obj, placeOf, roleOf, S, str, type Tool } from './base-tools'
import type { ToolResult } from './types'

/**
 * The records of the app, asked field by field: one tool for every kind of record in the catalogue (`dosar/registry.ts`), so that what QM can say
 * is exactly what the catalogue holds, and every field has its words in both languages. Who may know a field is decided by `dosar/access.ts`,
 * the rule the pages use, so QM never says more than a page shows to the same session.
 */

type Rec = Record<string, unknown>
const SHOWN = 4
const SIGNING = ['org_signatory_name', 'org_signatory_role', 'firm_signatory_name', 'firm_signatory_role', 'signed_at']

export function envOf(ctx: QmContext): FindEnv {
  const departments = [...ctx.store.departments.values()]
  return {
    store: ctx.store,
    placeIds: (text) => {
      const found = findPlace(text, namedPlaces(ctx.store))
      return found?.resolution.chosen ? workPointIdsOf(ctx.store, found.resolution.chosen.id) : null
    },
    departmentIds: (text) => {
      const r = resolveDepartment(text, departments)
      return r.chosen ? [r.chosen.id] : r.ambiguous ? r.candidates.map((c) => c.item.id) : []
    },
  }
}

const fmtOf = (ctx: QmContext): Fmt => ({ lang: ctx.lang, store: ctx.store, now: ctx.now })
const isEntity = (v: unknown): v is EntityName => typeof v === 'string' && (ENTITY_NAMES as readonly string[]).includes(v)
const ok = (said: string, data: Record<string, unknown>, extra: Partial<ToolResult> = {}): ToolResult => ({ ok: true, data: { said, ...data }, ...extra })

const DEMO = (ctx: QmContext): string => L(ctx, ' Date de demo.', ' Demo data.')

/** Who may know a kind of field, to follow „only by” / „decât de”. */
function whoMayKnow(ctx: QmContext, spec: FieldSpec<Rec>): string {
  switch (spec.cls) {
    case 'personal':
    case 'pay':
      return L(ctx, 'proprietar și organizator', 'the owner and the organiser')
    case 'work':
    case 'contract':
      return L(ctx, 'proprietar, organizator și șeful departamentului sau directorul direcției, pentru oamenii din partea lui', 'the owner, the organiser, and the head of the department or the director of the direction, for the people of their own part')
    default:
      return L(ctx, 'cei care au partea aceea în grijă', 'those who look after that part')
  }
}

const cap = (t: string): string => `${t.charAt(0).toUpperCase()}${t.slice(1)}`

/** One short line to choose from: the title and where the record is. */
function chooseLine(ctx: QmContext, entity: EntityName, r: Rec): string {
  const def = entityOf(entity)
  const f = fmtOf(ctx)
  if (entity === 'person' || entity === 'post' || entity === 'payroll') {
    const post = ctx.store.posts.get(String(r.post_id ?? r.id))
    return post ? `${post.holder}, ${post.title}, ${ctx.store.workPoints.get(post.work_point_id)?.display_name ?? post.work_point_id}` : def.title(r, f)
  }
  return def.title(r, f)
}

/** The question asked back when several records fit. */
function whichOne(ctx: QmContext, entity: EntityName, found: Rec[]): ToolResult {
  const lines = found.slice(0, SHOWN).map((r) => chooseLine(ctx, entity, r))
  const more = found.length - lines.length
  const list = `${lines.join('; ')}${more > 0 ? L(ctx, `; și încă ${num(more)}`, `; and ${num(more)} more`) : ''}`
  return {
    ok: false,
    data: { ambiguous: true, candidates: found.length },
    question: L(ctx, `Am găsit ${num(found.length)} potriviri (${list}). Pe care o ai în vedere? Spune-mi numele întreg sau locul.`, `I found ${num(found.length)} matches (${list}). Which one do you mean? Tell me the full name or the place.`),
  }
}

/** The keys asked for: what was passed, or the first fields of the kind that the session may see. */
function keysOf(entity: EntityName, wanted: unknown): string[] {
  const asked = askedFields(entity).map((x) => x.key)
  const given = Array.isArray(wanted) ? wanted.filter((k): k is string => typeof k === 'string' && asked.includes(k)) : []
  const keys = given.length > 0 ? given : asked.slice(0, 5)
  return asked.filter((k) => keys.includes(k))
}

function recordGet(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  if (!isEntity(input.entity)) return { ok: false, data: {}, error: L(ctx, 'Nu știu ce fel de înregistrare cauți.', 'I do not know what kind of record you mean.'), nodata: true }
  const entity = input.entity
  const def = entityOf(entity)
  const f = fmtOf(ctx)
  const ref = str(input.ref)
  const key = str(input.key)
  const all = key !== '' ? def.records(ctx.store, ctx.now).filter((r) => def.keyOf(r) === key) : ref !== '' ? findRecords(envOf(ctx), entity, ref, ctx.now) : []
  if (all.length === 0) return { ok: false, data: {}, error: L(ctx, `Nu găsesc ${def.noun.ro} „${clip(ref || key, 50)}”.`, `I find no ${def.noun.en} “${clip(ref || key, 50)}”.`), nodata: true }
  // a record out of the session's reach is answered as if it were not there to be shown: the session is told it is not in its part
  const seen = all.filter((r) => inScope(ctx.store, ctx.scope, entity, r))
  if (seen.length === 0) return { ok: false, data: {}, error: L(ctx, `${def.noun.ro[0].toUpperCase()}${def.noun.ro.slice(1)} aceasta nu ține de partea ta din organizație.`, `That ${def.noun.en} is not in your part of the organisation.`), denied: true }
  // several records fit: a firm with several contracts is answered for each (the first three); anything else asks which one
  if (seen.length > 1 && entity !== 'contract') return whichOne(ctx, entity, seen)
  const shown = entity === 'contract' ? seen.slice(0, 3) : seen
  const keys = keysOf(entity, input.fields)
  const parts: string[] = []
  const refused: { label: string; cls: FieldSpec<Rec> }[] = []
  const items: { record: string; values: Record<string, string> }[] = []
  let personal = false
  for (const r of shown) {
    const values: Record<string, string> = {}
    const lines: string[] = []
    // who signed a contract is one sentence: when, and for each side who and in what capacity
    const sentence = entity === 'contract' && SIGNING.every((k) => keys.includes(k)) && verdict(ctx.store, ctx.scope, entity, r, 'accounts') === 'ok'
    if (sentence) {
      const text = signedSentence(r as unknown as ContractRecord, f)
      for (const k of SIGNING) values[k] = text
      lines.push(text)
      personal = true
    }
    for (const k of keys) {
      if (sentence && SIGNING.includes(k)) continue
      const spec = def.fields[k]
      if (!spec || spec === 'internal') continue
      const v = verdict(ctx.store, ctx.scope, entity, r, spec.cls)
      if (v !== 'ok') {
        refused.push({ label: f.lang === 'en' ? spec.label.en : spec.label.ro, cls: spec })
        continue
      }
      const text = spec.text(r, f)
      values[k] = text
      if (spec.personal) personal = true
      lines.push(`${f.lang === 'en' ? spec.label.en : spec.label.ro}: ${text}`)
    }
    if (lines.length > 0) parts.push(`${def.title(r, f)}, ${lines.join('; ')}`)
    items.push({ record: def.keyOf(r), values })
  }
  if (parts.length === 0) {
    const first = refused[0]
    return { ok: false, data: {}, error: L(ctx, `${cap(first.label)} nu poate fi văzută decât de ${whoMayKnow(ctx, first.cls)}. Pot să-ți spun în schimb ce vezi în partea ta.`, `The ${first.label} can be seen only by ${whoMayKnow(ctx, first.cls)}. I can tell you what you do see in your part instead.`), denied: true }
  }
  const extra = seen.length > shown.length ? L(ctx, ` Mai sunt încă ${num(seen.length - shown.length)}, spune-mi numărul sau obiectul.`, ` There are ${num(seen.length - shown.length)} more, tell me the number or the subject.`) : ''
  const hidden = refused.length > 0 ? L(ctx, ` Nu ți le spun, nu sunt pentru rolul tău: ${[...new Set(refused.map((x) => x.label))].join(', ')}.`, ` I am not giving you these, they are not for your role: ${[...new Set(refused.map((x) => x.label))].join(', ')}.`) : ''
  return ok(`${parts.join('. ')}.${extra}${hidden}${DEMO(ctx)}`, { entity, items, ...(personal ? { personal: true } : {}) }, personal ? { personal: true } : {})
}

/** People of a place, a department or a name, each with the fields asked for (the contract by default). */
function peopleWith(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const f = fmtOf(ctx)
  const def = entityOf('person')
  const role = roleOf(ctx, input.department, input.role)
  if ('result' in role) return role.result
  let ids: Set<string> | null = null
  let where = ''
  if (str(input.place) !== '') {
    const p = placeOf(ctx, input.place)
    if ('result' in p) return p.result
    ids = new Set(workPointIdsOf(ctx.store, p.place.id))
    where = p.place.name
  }
  const titles = role.titles ? new Set(role.titles) : null
  const book = [...employeeBook(ctx.store).values()].filter((r) => (!ids || ids.has(r.work_point_id)) && (!role.department_id || r.department_id === role.department_id) && (!titles || titles.has(r.post_title)))
  const mine = book.filter((r) => inScope(ctx.store, ctx.scope, 'person', r as unknown as Rec))
  if (mine.length === 0) return { ok: false, data: {}, error: L(ctx, `Nu găsesc pe nimeni${where ? ` la ${where}` : ''} în partea ta.`, `I find nobody${where ? ` at ${where}` : ''} in your part.`), nodata: true }
  const wanted = (Array.isArray(input.with) ? input.with : ['contract_number', 'contract_signed_at']).filter((k): k is string => typeof k === 'string' && askedFields('person').some((x) => x.key === k))
  const keys = askedFields('person').map((x) => x.key).filter((k) => (wanted.length > 0 ? wanted : ['contract_number', 'contract_signed_at']).includes(k))
  let personal = false
  let blocked = false
  // what each shown person is told (key and words); a person of a firm has the firm's contract, said short
  const shownPeople = mine.slice(0, SHOWN)
  const rows = shownPeople.map((r) => {
    const rec = r as unknown as Rec
    const bits: { key: string; text: string }[] = []
    for (const k of keys) {
      const spec = def.fields[k]
      if (!spec || spec === 'internal') continue
      if (verdict(ctx.store, ctx.scope, 'person', rec, spec.cls) !== 'ok') {
        blocked = true
        continue
      }
      if (spec.personal) personal = true
      const viaFirm = r.employment_type === 'contractor_via_firm' && r.firm_contract_number !== null
      if (viaFirm && k === 'contract_number') bits.push({ key: k, text: L(ctx, `contract comercial ${r.firm_contract_number}, prin ${r.employer}`, `firm contract ${r.firm_contract_number}, through ${r.employer}`) })
      else if (viaFirm && k === 'contract_signed_at') {
        if (r.firm_contract_signed_at) bits.push({ key: k, text: L(ctx, `semnat ${dmy(ctx.lang, r.firm_contract_signed_at)}`, `signed ${dmy(ctx.lang, r.firm_contract_signed_at)}`) })
      } else bits.push({ key: k, text: spec.text(rec, f) })
    }
    return { r, bits }
  })
  // what every shown person has in the same words (the firm contract of a whole team) is said once, not once per person
  const shared = rows.length > 1 ? keys.filter((k) => rows.every((x) => x.bits.some((b) => b.key === k)) && new Set(rows.map((x) => x.bits.find((b) => b.key === k)?.text)).size === 1) : []
  const sharedText = shared.map((k) => rows[0].bits.find((b) => b.key === k)?.text ?? '').filter(Boolean)
  const lines = rows.map(({ r, bits }) => {
    const own = bits.filter((b) => !shared.includes(b.key)).map((b) => b.text)
    return `${r.name}, ${r.post_title}${own.length > 0 ? `: ${own.join(', ')}` : ''}`
  })
  const more = mine.length - lines.length
  // one count: the people who hold a post here, and how many of them are on shift now (the number „who is on shift” gives for the same place)
  const onGround = new Set(groundPeople(ctx).map((g) => g.post_id))
  const onShift = ids ? mine.filter((r) => onGround.has(r.post_id)).length : null
  const countRo = `${num(mine.length)} ${mine.length === 1 ? 'persoană' : 'persoane'}${where ? ` la ${where}` : ''}${onShift !== null ? ` (${num(onShift)} de tură acum)` : ''}`
  const countEn = `${num(mine.length)} ${mine.length === 1 ? 'person' : 'people'}${where ? ` at ${where}` : ''}${onShift !== null ? ` (${num(onShift)} on shift now)` : ''}`
  const sharedRo = sharedText.length > 0 ? ` Toți ${num(rows.length)}: ${sharedText.join(', ')}.` : ''
  const sharedEn = sharedText.length > 0 ? ` All ${num(rows.length)}: ${sharedText.join(', ')}.` : ''
  const note = blocked ? L(ctx, ' Detaliile contractelor le văd doar proprietarul, organizatorul și șeful departamentului, pentru oamenii din partea lui.', ' The contract details are seen only by the owner, the organiser and the head of the department, for the people of their own part.') : ''
  const tailRo = more > 0 ? ` Numesc primii ${num(lines.length)}; mai sunt ${num(more)}, spune-mi locul, departamentul sau un nume.` : ''
  const tailEn = more > 0 ? ` I name the first ${num(lines.length)}; ${num(more)} more are not read out, ask by place, department or name.` : ''
  return ok(L(ctx, `${countRo}.${sharedRo} ${lines.join('; ')}.${tailRo}${note}${DEMO(ctx)}`, `${countEn}.${sharedEn} ${lines.join('; ')}.${tailEn}${note}${DEMO(ctx)}`), { total: mine.length, shown: lines.length, on_shift: onShift, shared: sharedText }, personal ? { personal: true } : {})
}

/** „Ce CNP are X?”: the app deliberately holds no national ID number, home address, health or family data, and says so. */
function notHeld(ctx: QmContext): ToolResult {
  return ok(NOT_HELD[ctx.lang], { not_held: true })
}

const fieldsDoc = (): string =>
  ENTITY_NAMES.map((e) => `${e}: ${askedFields(e).map((x) => x.key).join(', ')}`).join('. ')

export const RECORD_TOOLS: Tool[] = [
  {
    name: 'record_get',
    description: `Any field of any record the app holds: a person (date of birth, hire date, employment contract number and signing date, type, pay basis, work phone and e-mail, manager), a post, a department (headcount, payroll fund), a team, a direction, a firm, a commercial contract (number, signing date, who signed for each side), an invoice, a budget, a payroll line, a legal document, a support case, a stock item, a transport. Give the entity, and either the words the person used to name the record (ref: a name, a post code, a contract number, a firm) or its exact key; and the fields wanted (keys). When several records fit, the tool asks which one: ask the person. It enforces who may see what and says so. Fields by entity: ${fieldsDoc()}.`,
    input_schema: obj({ entity: { type: 'string', enum: [...ENTITY_NAMES] }, ref: S('The words that name the record, as the person said them.'), key: S('The exact key of the record, when known.'), fields: { type: 'array', items: { type: 'string' }, description: 'The keys of the fields wanted.' } }, ['entity']),
    run: recordGet,
  },
  {
    name: 'not_held',
    description: 'For a question about a national ID number (CNP), a home address, health data or family data of a person: the app deliberately holds none of these. Call it, and say what it says.',
    input_schema: obj({}),
    run: (ctx) => notHeld(ctx),
  },
  {
    name: 'people_with',
    description: 'The people of a place, a department or a role, each with fields of their record (by default the employment contract number and its signing date). Cut to the people the session may know about; the contract details only for the owner, the organiser and the head of the department for their own people.',
    input_schema: obj({ place: S('A place.'), department: S('A department.'), role: S('A role title.'), with: { type: 'array', items: { type: 'string' }, description: 'Person field keys, for example contract_number, contract_signed_at, hire_date, date_of_birth, work_phone.' } }),
    run: peopleWith,
  },
]
