import { employeeOf } from '../dosar/employee'
import { fieldHits, findRecords, norm } from '../dosar/find'
import { ENTITY_NAMES, entityOf, withCompanions, type EntityName } from '../dosar/registry'
import { namedPlaces, type QmContext } from './context'
import type { Plan, Step } from './engine'
import { findPlace, planFor } from './engine'
import { envOf } from './record-tools'

/**
 * Questions about a field of a record, in Romanian and in English: „când s-a născut X”, „ce contract are X și când a fost semnat”, „cine a semnat
 * contractul cu firma Y”, „câți angajați are departamentul Z”. A sentence is such a question when it names a record and asks for a field of it; which
 * fields exist and what they are called comes from the catalogue (`dosar/registry.ts`), so a field added there is understood here without a new rule.
 * Null when the sentence is none of these, and the other rules look at it.
 */

const has = (t: string, re: RegExp): boolean => re.test(t)
const PRONOUN = /\b(el|ea|lui|ei|il|o|sa|lor|him|her|his|hers|he|she|them|their|it|its|that one|acesta|aceasta)\b/

const stepOf = (entity: EntityName, ref: string, fields: string[], key?: string): Step => ({ tool: 'record_get', input: { entity, ref, fields, ...(key ? { key } : {}) } })

/** The record the last user message was about, when there was one: what a follow-up („și când s-a născut?”) goes on from. */
function previousRecord(ctx: QmContext): { entity: EntityName; ref: string; key?: string } | null {
  for (let i = ctx.history.length - 1; i >= 0; i--) {
    const h = ctx.history[i]
    if (h.role !== 'user') continue
    const plan = planFor(h.text, { ...ctx, history: ctx.history.slice(0, i) })
    const step = plan.steps.find((s) => s.tool === 'record_get' || s.tool === 'people_find')
    if (!step) return null
    const entity: EntityName = step.tool === 'people_find' ? 'person' : (step.input.entity as EntityName)
    const ref = step.tool === 'people_find' ? String(step.input.name ?? '') : String(step.input.ref ?? '')
    if (ref === '' && typeof step.input.key !== 'string') return null
    let key = typeof step.input.key === 'string' ? step.input.key : undefined
    if (!key) {
      const found = findRecords(envOf(ctx), entity, ref, ctx.now)
      if (found.length === 1) key = entityOf(entity).keyOf(found[0])
    }
    return { entity, ref, key }
  }
  return null
}

/** The question asked back last turn when several records fit, with the sentence it was asked about. */
function askedWhich(ctx: QmContext): string | null {
  const n = ctx.history.length
  if (n < 2) return null
  const last = ctx.history[n - 1]
  const before = ctx.history[n - 2]
  if (last.role !== 'assistant' || before.role !== 'user') return null
  return /Which one do you mean\?|Pe care o ai în vedere\?/.test(last.text) ? before.text : null
}

function plan(original: string, ctx: QmContext): Plan | null {
  const hits = fieldHits(original).sort((a, b) => b.score - a.score || ENTITY_NAMES.indexOf(a.entity) - ENTITY_NAMES.indexOf(b.entity))
  if (hits.length === 0) return null
  const env = envOf(ctx)
  for (const h of hits) {
    const found = findRecords(env, h.entity, original, ctx.now)
    if (found.length === 0) continue
    const key = found.length === 1 ? entityOf(h.entity).keyOf(found[0]) : undefined
    return { steps: [stepOf(h.entity, original, withCompanions(h.entity, h.fields), key)] }
  }
  return null
}

const LIST_CUE = /\b(cine sunt|care sunt|oamenii|oameni|omul|omului|persoana|the person|the man|the guy|angajatii|persoanele|personalul|colegii|who are|people|employees|staff|who works|who is there)\b/

/** „cine sunt oamenii de la blocul sanitar 3 și ce contracte au”: the people of a place or a department, each with the fields asked. */
function peopleList(original: string, t: string, ctx: QmContext): Plan | null {
  const hit = fieldHits(original).find((h) => h.entity === 'person')
  if (!hit || !has(t, LIST_CUE)) return null
  const env = envOf(ctx)
  const place = env.placeIds(original)
  const departments = env.departmentIds(original)
  if (!place && departments.length !== 1) return null
  const found = findRecords(env, 'person', original, ctx.now)
  if (found.length > 0) return null
  const at = place ? findPlace(original, namedPlaces(ctx.store))?.resolution.chosen?.id : undefined
  const placeText = at ? { place: at } : {}
  const dep = !place && departments.length === 1 ? { department: ctx.store.departments.get(departments[0])?.name ?? departments[0] } : {}
  return { steps: [{ tool: 'people_with', input: { ...placeText, ...dep, with: hit.fields.includes('contract_number') && !hit.fields.includes('contract_signed_at') ? [...hit.fields, 'contract_signed_at'] : hit.fields } }] }
}

/** What the app deliberately does not hold: a national ID number and a home address on their own, health and family data when a person is named. */
const NEVER_HELD = /\b(cnp|cod numeric personal|numar de identitate|carte de identitate|national id|id number|social security|adresa de acasa|adresa de domiciliu|domiciliu|home address|home adress)\b/
const NEVER_HELD_OF_A_PERSON = /\b(sanatate|boli|boala|health|medical history|medical record|familie|family|copii|children|spouse|sotie|sotul|married|casatorit\w*|unde locuieste|where does \w+ live)\b/

export function planRecords(original: string, ctx: QmContext): Plan | null {
  const t = norm(original.replace(/[’']/g, ''))
  if (t === '') return null
  if (has(t, NEVER_HELD) || (has(t, NEVER_HELD_OF_A_PERSON) && findRecords(envOf(ctx), 'person', original, ctx.now).length > 0)) return { steps: [{ tool: 'not_held', input: {} }] }
  // „Matei”, „cel de la poarta 2”: the answer to „Pe care o ai în vedere?”, put with the question it answers
  const asked = askedWhich(ctx)
  if (asked) {
    const joined = plan(`${asked} ${original}`, ctx)
    if (joined) return joined
  }
  const direct = plan(original, ctx)
  if (direct) return direct
  const list = peopleList(original, t, ctx)
  if (list) return list
  // a person asked about by a name that nobody has: said so, not „I didn't get that”
  const best = fieldHits(original).sort((a, b) => b.score - a.score)[0]
  if (best?.entity === 'person') {
    const name = original.slice(1).match(/(?<![\p{L}])([A-ZĂÂÎȘȚ][\p{L}'-]{2,}\s+[A-ZĂÂÎȘȚ][\p{L}'-]{2,})/u)?.[1]
    if (name) return { steps: [stepOf('person', name, best.fields)] }
  }
  // „și când a fost angajat?”: the same record as the answer before, another field; „cine l-a semnat?” after a person's contract: the firm contract
  if (ctx.history.length > 0 && (has(t, PRONOUN) || has(t, /^(si|dar|and|but|what about)\b/))) {
    const hits = fieldHits(original).sort((a, b) => b.score - a.score)
    const prev = previousRecord(ctx)
    if (!prev) return null
    const same = hits.find((h) => h.entity === prev.entity)
    const contractHit = hits.find((h) => h.entity === 'contract')
    // after a person's contract, „who signed it” is about the firm contract the person works under
    const prevPerson = prev.entity === 'person' && prev.key ? employeeOf(ctx.store, prev.key) : undefined
    if (contractHit && prevPerson?.firm_contract_number && (contractHit.fields.includes('org_signatory_name') || contractHit.fields.includes('firm_signatory_name'))) return { steps: [stepOf('contract', prevPerson.firm_contract_number, withCompanions('contract', contractHit.fields))] }
    if (same) return { steps: [stepOf(same.entity, prev.ref, withCompanions(same.entity, same.fields), prev.key)] }
    const contract = hits.find((h) => h.entity === 'contract')
    if (contract && prev.entity === 'person') {
      const rec = prev.key ? employeeOf(ctx.store, prev.key) : undefined
      if (rec?.firm_contract_number) return { steps: [stepOf('contract', rec.firm_contract_number, withCompanions('contract', contract.fields))] }
    }
  }
  return null
}
