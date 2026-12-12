import { append } from '../journal'
import type { Store } from '../store'
import type { Post } from '../structura/types'
import { parseCsv, readPeopleTable, type PeopleRow } from './csv'
import { ERROR_TEXT, type RowErrorCode } from './errors'
import { fold, matchCode, matchName, occupiedPosts, postIndex, type PostMatch } from './people'
import { homeDepartment, type PeopleScope } from './scope'
import { nextOameniId, oameniState, patchOameni, plain } from './state'
import { EMAIL_MAX, FIRM_MAX, MAX_IMPORT_ROWS, MAX_PEOPLE, NAME_MAX, PHONE_MAX, fail, type Person, type Result } from './types'

/** One row of a file as the preview shows it: what was read, the post it landed on, and every reason it would be skipped. */
export interface PlannedRow {
  /** The line of the file, from 1 (the header is line 1). */
  line: number
  name: string
  email: string | null
  phone: string | null
  firm: string | null
  /** What the row said about the post, as written. */
  post_ref: string
  post_id: string | null
  post_title: string | null
  /** The department the new person would answer to. */
  department_id: string | null
  errors: RowErrorCode[]
  /** The posts a name fits when it fits several: at most five ids. */
  candidates: string[]
}

export interface Plan {
  rows: PlannedRow[]
  /** The columns of the file that mean nothing to us. */
  ignored: string[]
  add: number
  skip: number
  reasons: Partial<Record<RowErrorCode, number>>
}

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/
const PHONE = /^\+?[0-9][0-9 ().-]*$/

const phoneOk = (v: string): boolean => PHONE.test(v) && v.replace(/\D/g, '').length >= 6 && v.length <= PHONE_MAX

const keyOf = (name: string, email: string | null, firm: string | null): string => (email ? `e:${email}` : `n:${fold(name)}|${fold(firm ?? '')}`)


const mismatch = { post: null, errors: ['POST_MISMATCH'] as RowErrorCode[], candidates: [] as string[] }

/**
 * What the code column and the post column of a row say, together. A good code decides; a name beside it may only agree with it (or fit several posts,
 * the code being one of them). A bad code is the error, whatever the name says. With no code, the name alone: one post, or none, or several.
 */
function combine(byCode: PostMatch, byName: PostMatch): { post: Post | null; errors: RowErrorCode[]; candidates: string[] } {
  const none = { post: null, errors: [] as RowErrorCode[], candidates: [] as string[] }
  if (byCode.kind === 'ok') {
    const post = byCode.post
    const agrees = byName.kind === 'none' || (byName.kind === 'ok' && byName.post.id === post.id) || (byName.kind === 'ambiguous' && byName.candidates.some((p) => p.id === post.id))
    return agrees ? { post, errors: [], candidates: [] } : mismatch
  }
  if (byCode.kind === 'unknown') return { ...none, errors: ['POST_UNKNOWN'] }
  if (byCode.kind === 'out') return { ...none, errors: ['POST_OUT_OF_SCOPE'] }
  switch (byName.kind) {
    case 'ok':
      return { post: byName.post, errors: [], candidates: [] }
    case 'unknown':
      return { ...none, errors: ['POST_UNKNOWN'] }
    case 'out':
      return { ...none, errors: ['POST_OUT_OF_SCOPE'] }
    case 'ambiguous':
      return { ...none, errors: ['POST_AMBIGUOUS'], candidates: byName.candidates.slice(0, 5).map((p) => p.id) }
    default:
      return none
  }
}

/** Checks every row against the people already there, the earlier rows of the same file, the posts and what the scope may do. Reads only. */
export function planRows(store: Store, scope: PeopleScope, input: PeopleRow[], ignored: string[] = []): Plan {
  const state = oameniState(store)
  const index = postIndex(store)
  const taken = occupiedPosts(state)
  const known = new Set(state.people.map((p) => keyOf(p.name, p.email, p.firm)))
  const seen = new Set<string>()
  const home = homeDepartment(scope)
  let room = MAX_PEOPLE - state.people.length
  const reasons: Plan['reasons'] = {}
  const rows = input.map((r): PlannedRow => {
    const errors: RowErrorCode[] = []
    const name = r.name
    const email = r.email === '' ? null : r.email.toLowerCase()
    const phone = r.phone === '' ? null : r.phone
    const firm = r.firm === '' ? null : r.firm
    if (name === '') errors.push('NAME_MISSING')
    else if (name.length > NAME_MAX) errors.push('NAME_LONG')
    if (email !== null && (email.length > EMAIL_MAX || !EMAIL.test(email))) errors.push('EMAIL_BAD')
    if (phone !== null && !phoneOk(phone)) errors.push('PHONE_BAD')
    if (firm !== null && firm.length > FIRM_MAX) errors.push('FIRM_LONG')

    const found = combine(matchCode(store, scope, r.post_code), matchName(store, scope, index, r.post_name))
    const post = found.post
    errors.push(...found.errors)
    const asked = r.post_code !== '' || r.post_name !== ''
    if (!asked && home === null && !scope.all) errors.push('POST_REQUIRED')
    if (post && taken.has(post.id)) errors.push('POST_TAKEN')

    const key = name === '' ? null : keyOf(name, email, firm)
    if (key && known.has(key)) errors.push('DUPLICATE')
    else if (key && seen.has(key)) errors.push('DUPLICATE_IN_FILE')
    if (errors.length === 0 && room <= 0) errors.push('LIMIT_PEOPLE')

    if (errors.length === 0) {
      room--
      if (key) seen.add(key)
      if (post) taken.add(post.id)
    }
    for (const e of errors) reasons[e] = (reasons[e] ?? 0) + 1
    const department_id = post ? (post.department_id ?? null) : home
    return { line: r.line, name, email, phone, firm, post_ref: r.post_code || r.post_name, post_id: post?.id ?? null, post_title: post?.title ?? null, department_id, errors, candidates: found.candidates }
  })
  const add = rows.filter((x) => x.errors.length === 0).length
  return { rows, ignored, add, skip: rows.length - add, reasons }
}

/** A CSV file or a pasted table, read and checked, with nothing written. */
export function planImport(store: Store, scope: PeopleScope, text: string): Result<Plan> {
  const parsed = parseCsv(text)
  if (!parsed.ok) return parsed
  const table = readPeopleTable(parsed.value.rows)
  if (!table.ok) return table
  if (table.value.rows.length === 0) return fail('CSV_EMPTY', ERROR_TEXT.CSV_EMPTY)
  if (table.value.rows.length > MAX_IMPORT_ROWS) return fail('TOO_MANY_ROWS', `Cel mult ${MAX_IMPORT_ROWS} de rânduri într-un import.`)
  return { ok: true, value: planRows(store, scope, table.value.rows, table.value.ignored) }
}

export interface ImportReport {
  added: number
  skipped: number
  reasons: Plan['reasons']
  person_ids: string[]
  /** The skipped rows, for the report: the line, the name and why. */
  skipped_rows: { line: number; name: string; errors: RowErrorCode[] }[]
}

function write(store: Store, scope: PeopleScope, plan: Plan, source: Person['source'], now: Date): ImportReport {
  const state = oameniState(store)
  const added: Person[] = plan.rows
    .filter((r) => r.errors.length === 0)
    .map((r) => ({ id: nextOameniId(store, 'om'), name: r.name, email: r.email, phone: r.phone, firm: r.firm, post_id: r.post_id, department_id: r.department_id, added_at: now.toISOString(), added_by: scope.by, source, revoked_at: null, revoked_by: null }))
  if (added.length > 0) patchOameni(store, { people: [...state.people, ...added] })
  const skipped_rows = plan.rows.filter((r) => r.errors.length > 0).map((r) => ({ line: r.line, name: r.name, errors: r.errors }))
  const person_ids = added.map((p) => p.id)
  // the journal keeps counts and ids, never a name, an address or a number
  append(store, { type: source === 'csv' ? 'oameni.import' : 'oameni.person_added', actor: null, subject: `oameni:${source}`, data: { added: added.length, skipped: skipped_rows.length, person_ids, by: scope.by, reasons: plan.reasons }, synthetic: true }, now)
  return { added: added.length, skipped: skipped_rows.length, reasons: plan.reasons, person_ids, skipped_rows }
}

/** Confirms an import: the file is checked again against what is there now, and only the rows that still pass are written. */
export function commitImport(store: Store, scope: PeopleScope, text: string, now: Date): Result<ImportReport> {
  const plan = planImport(store, scope, text)
  if (!plan.ok) return plan
  return { ok: true, value: write(store, scope, plan.value, 'csv', now) }
}

export interface NewPerson {
  name: string
  email?: string
  phone?: string
  firm?: string
  /** A code or a title. */
  post?: string
}

/** One person by hand, through the same checks as a row of a file. */
export function addPerson(store: Store, scope: PeopleScope, input: NewPerson, now: Date): Result<Person> {
  const row: PeopleRow = { line: 1, name: plain(input.name).slice(0, 200), email: plain(input.email).slice(0, 200), phone: plain(input.phone).slice(0, 200), firm: plain(input.firm).slice(0, 200), post_code: '', post_name: plain(input.post).slice(0, 200) }
  const plan = planRows(store, scope, [row])
  const first = plan.rows[0]
  if (first.errors.length > 0) return { ok: false, errors: first.errors.map((code) => ({ code, message: ERROR_TEXT[code] })) }
  const report = write(store, scope, plan, 'manual', now)
  const person = oameniState(store).people.find((p) => p.id === report.person_ids[0])
  return person ? { ok: true, value: person } : fail('PERSON_NOT_FOUND', ERROR_TEXT.PERSON_NOT_FOUND)
}
