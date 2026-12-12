import { countBy } from './util'
import { stockAt } from '../financiar/stock'
import { formatLei } from '../financiar/money'
import { payrollDraft, NIGHT_SUPPLEMENT_PERCENT, type PayrollRow } from '../financiar/payroll'
import { budgetRows, type BudgetRow } from '../financiar/views'
import { ALL_ACCOUNTS } from '../financiar/access'
import { CONTRACT_STATUS_LABEL, FIRM_KIND_LABEL, type Approval } from '../financiar/types'
import type { Document } from '../juridic/types'
import type { Store } from '../store'
import { LEVEL_LABEL, LEVELS, SHIFT_LABEL, type Department, type Direction, type Post, type SubDepartment } from '../structura/types'
import type { SupportCase } from '../types'
import type { Transport } from '../logistica/types'
import { contractRecords, invoiceRecords, type ContractRecord, type InvoiceRecord } from './contracts'
import { employeeBook, type EmployeeRecord, type EmploymentType } from './employee'

/**
 * The catalogue of everything QM can be asked about: for every kind of record (a person, a post, a department, a firm, a contract...) the fields
 * it holds, what each is called in Romanian and in English, how to say it, and who may know it. The fields are typed by the record itself, so a
 * field added to a record without a line here does not compile, and the coverage test asks QM about every field in this catalogue.
 *
 * Deliberately NOT held anywhere in the app: a national ID number, a home address, health or family data.
 */

export type Lang = 'ro' | 'en'

/** What the app deliberately does not hold about anybody, said on the person's page and by QM when asked. */
export const NOT_HELD: Record<Lang, string> = {
  ro: 'Aplicația nu ține, în mod intenționat, CNP-ul sau alt număr de identitate, adresa de acasă, date despre sănătate sau despre familie. Toate datele de aici sunt de demo, inventate.',
  en: 'The app deliberately holds no national ID number, home address, health data or family data. Everything here is invented demo data.',
}

/** Who may know a field. `public`: what the structure pages show to a scope. `work` and `contract`: the owner and the organiser, and the head of a department or a director of a direction for the people of their own part. `personal` and `pay`: the owner and the organiser. `accounts`: the accounts view of the session (Financiar sees all, a head the department's own). */
export type FieldClass = 'public' | 'work' | 'contract' | 'personal' | 'pay' | 'accounts'

export interface Fmt {
  lang: Lang
  store: Store
  now: Date
}

export interface FieldSpec<R> {
  label: { ro: string; en: string }
  /** Other words that ask for it, in either language. */
  also?: string[]
  /** A question as a person would say it, `{x}` being the record. When absent, the question is built from the label. */
  ask?: { ro: string; en: string }
  cls: FieldClass
  /** An answer with this field is personal data: it is marked in the log. */
  personal?: boolean
  text(r: R, f: Fmt): string
}

/** A field is either asked about, or `internal`: a key that only holds the record together (an id, a flag). */
export type Fields<R> = { [K in keyof Required<R>]: FieldSpec<R> | 'internal' }

export const ENTITY_NAMES = ['person', 'post', 'department', 'subdepartment', 'direction', 'firm', 'contract', 'invoice', 'budget', 'payroll', 'legal', 'support', 'stock', 'transport'] as const
export type EntityName = (typeof ENTITY_NAMES)[number]

export interface EntityDef<R> {
  name: EntityName
  noun: { ro: string; en: string }
  records(store: Store, now: Date): R[]
  keyOf(r: R): string
  title(r: R, f: Fmt): string
  fields: Fields<R>
}

// ---- how a value is said ---------------------------------------------------------------------------------------------

const MONTHS_RO = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** A date said so that no dot breaks the sentence: `12 March 1990`. */
export const dmy = (lang: Lang, iso: string): string => `${Number(iso.slice(8, 10))} ${(lang === 'en' ? MONTHS_EN : MONTHS_RO)[Number(iso.slice(5, 7)) - 1] ?? ''} ${iso.slice(0, 4)}`
const hm = (iso: string): string => iso.slice(11, 16)
/** A date, with the hour when it has one. */
const when = (lang: Lang, iso: string): string => (iso.length > 10 ? `${dmy(lang, iso)}, ${hm(iso)}` : dmy(lang, iso))
const L = (f: Fmt, ro: string, en: string): string => (f.lang === 'en' ? en : ro)
const lei = (bani: number): string => `${new Intl.NumberFormat('ro-RO').format(Math.round(bani / 100))} lei`
const yes = (f: Fmt, v: boolean): string => (v ? L(f, 'da', 'yes') : L(f, 'nu', 'no'))
const NONE = (f: Fmt): string => L(f, 'nu este ținut', 'not held')

const depName = (f: Fmt, id: string | null): string => (id ? (f.store.departments.get(id)?.name ?? id) : L(f, 'fără departament', 'no department'))
const dirName = (f: Fmt, id: string): string => f.store.directions.get(id)?.name ?? id
const teamName = (f: Fmt, id: string | null): string => (id ? (f.store.subdepartments.get(id)?.name ?? id) : L(f, 'fără echipă', 'no team'))
const placeName = (f: Fmt, id: string): string => f.store.workPoints.get(id)?.display_name ?? id
const firmName = (f: Fmt, id: string): string => f.store.firms.get(id)?.name ?? id
const postLine = (f: Fmt, id: string | null): string => {
  const p = id ? f.store.posts.get(id) : undefined
  return p ? `${p.holder}, ${p.title}` : L(f, 'nimeni', 'nobody')
}
const shiftWord = (f: Fmt, s: keyof typeof SHIFT_LABEL): string => (f.lang === 'en' ? { A: 'shift A, 07:00 to 15:00', B: 'shift B, 15:00 to 23:00', C: 'shift C, 23:00 to 07:00', birou: 'office hours, 09:00 to 18:00' }[s] : SHIFT_LABEL[s])
const LEVEL_EN: Record<keyof typeof LEVEL_LABEL, string> = { directie_generala: 'General management', director_directie: 'Director of a direction', sef_departament: 'Head of department', sef_echipa: 'Team lead', executie: 'Execution' }
const levelWord = (f: Fmt, l: keyof typeof LEVEL_LABEL): string => (f.lang === 'en' ? LEVEL_EN[l] : LEVEL_LABEL[l])
const KIND_EN: Record<string, string> = { paza: 'Security', curatenie: 'Cleaning and sanitation', catering: 'Catering', tehnic: 'Technical', medical: 'Medical', transport: 'Transport' }
const kindWord = (f: Fmt, k: keyof typeof FIRM_KIND_LABEL): string => (f.lang === 'en' ? (KIND_EN[k] ?? k) : FIRM_KIND_LABEL[k])
const STATUS_EN: Record<string, string> = { ciorna: 'Draft', semnat: 'Signed', in_derulare: 'In progress', incheiat: 'Finished' }
const statusWord = (f: Fmt, s: keyof typeof CONTRACT_STATUS_LABEL): string => (f.lang === 'en' ? STATUS_EN[s] : CONTRACT_STATUS_LABEL[s])
const INV_RO: Record<string, string> = { emisa: 'emisă', aprobata: 'aprobată', platita: 'plătită', restanta: 'restantă' }
const INV_EN: Record<string, string> = { emisa: 'issued', aprobata: 'approved', platita: 'paid', restanta: 'overdue' }
const EMP_RO: Record<EmploymentType, string> = { full_time: 'normă întreagă', part_time: 'jumătate de normă', seasonal: 'sezonier', contractor_via_firm: 'prin firmă (contractor)' }
const EMP_EN: Record<EmploymentType, string> = { full_time: 'full time', part_time: 'part time', seasonal: 'seasonal', contractor_via_firm: 'contractor via a firm' }

/** Builds a field: a class, the two names, how it is said, and the optional extras. */
function field<R>(cls: FieldClass, ro: string, en: string, text: (r: R, f: Fmt) => string, extra: Partial<Pick<FieldSpec<R>, 'also' | 'ask' | 'personal'>> = {}): FieldSpec<R> {
  return { cls, label: { ro, en }, text, ...extra }
}

// ---- person ----------------------------------------------------------------------------------------------------------

const personFields: Fields<EmployeeRecord> = {
  post_id: field('public', 'codul postului', 'post code', (r) => r.post_id, { also: ['cod post', 'post id'], ask: { ro: 'care e codul postului lui {x}', en: 'what is the post code of {x}' } }),
  name: 'internal',
  post_title: field('public', 'postul', 'post', (r) => r.post_title, { also: ['ocupa', 'hold', 'job', 'role', 'functia'], ask: { ro: 'ce post ocupă {x}', en: 'what post does {x} hold' } }),
  department_id: field('public', 'departamentul', 'department', (r, f) => depName(f, r.department_id), { ask: { ro: 'în ce departament lucrează {x}', en: 'which department is {x} in' } }),
  direction_id: field('public', 'direcția', 'direction', (r, f) => dirName(f, r.direction_id), { ask: { ro: 'din ce direcție face parte {x}', en: 'which direction is {x} part of' } }),
  work_point_id: field('public', 'locul de muncă', 'workplace', (r, f) => placeName(f, r.work_point_id), { also: ['lucreaza', 'work', 'where does'], ask: { ro: 'unde lucrează {x}', en: 'where does {x} work' } }),
  shift: field('public', 'tura', 'shift', (r, f) => shiftWord(f, r.shift), { ask: { ro: 'în ce tură e {x}', en: 'which shift is {x} on' } }),
  employer: field('public', 'angajatorul', 'employer', (r) => r.employer, { also: ['firma la care lucreaza', 'who employs'], ask: { ro: 'cine e angajatorul lui {x}', en: 'who is the employer of {x}' } }),
  manager: field('work', 'șeful direct', 'direct manager', (r, f) => (r.manager ? `${r.manager.name}, ${r.manager.title}` : L(f, 'nu are, e postul de la vârf', 'none, this is the top post')), { also: ['seful lui', 'reports to', 'raspunde in fata', 'who is the boss of', 'cui raspunde'], ask: { ro: 'cine e șeful direct al lui {x}', en: 'who is the direct manager of {x}' } }),
  date_of_birth: field('personal', 'data nașterii', 'date of birth', (r, f) => dmy(f.lang, r.date_of_birth), { also: ['born', 'nascut', 'nascuta', 'birthday', 'birth date', 'ziua de nastere', 'data de nastere'], personal: true, ask: { ro: 'când s-a născut {x}', en: 'when was {x} born' } }),
  employment_type: field('work', 'tipul de angajare', 'employment type', (r, f) => (f.lang === 'en' ? EMP_EN : EMP_RO)[r.employment_type], { also: ['type of employment', 'tip de angajare', 'tip angajare', 'full time', 'part time', 'seasonal', 'sezonier', 'norma intreaga', 'type of contract', 'tipul contractului'], ask: { ro: 'ce tip de angajare are {x}', en: 'what type of employment does {x} have' } }),
  hire_date: field('work', 'data angajării', 'hire date', (r, f) => (r.hire_date ? dmy(f.lang, r.hire_date) : L(f, `nu e angajat al organizatorului, lucrează prin ${r.employer}`, `not hired by the organiser, works through ${r.employer}`)), { also: ['hired', 'angajat', 'angajata', 'angajarii', 'start date', 'joined'], personal: true, ask: { ro: 'când a fost angajat {x}', en: 'when was {x} hired' } }),
  contract_number: field('contract', 'numărul contractului de muncă', 'employment contract number', (r, f) => (r.contract_number ?? L(f, `fără contract de muncă cu organizatorul, lucrează prin ${r.employer}, contract comercial ${r.firm_contract_number ?? '-'}`, `no employment contract with the organiser, works through ${r.employer} under firm contract ${r.firm_contract_number ?? '-'}`)), { also: ['contract does', 'contract are', 'contract has', 'ce contract', 'contract number of', 'contractul lui', 'contractul de munca'], personal: true, ask: { ro: 'ce contract are {x}', en: 'what contract does {x} have' } }),
  contract_signed_at: field('contract', 'data semnării contractului de muncă', 'employment contract signing date', (r, f) => (r.contract_signed_at ? dmy(f.lang, r.contract_signed_at) : L(f, `contractul comercial al firmei a fost semnat pe ${r.firm_contract_signed_at ? dmy('ro', r.firm_contract_signed_at) : '-'}`, `the firm contract was signed on ${r.firm_contract_signed_at ? dmy('en', r.firm_contract_signed_at) : '-'}`)), { also: ['signed', 'semnat', 'cand a fost semnat', 'when was signed', 'signing date'], personal: true, ask: { ro: 'când a fost semnat contractul lui {x}', en: 'when was the contract of {x} signed' } }),
  contract_start: field('contract', 'începutul contractului', 'contract start', (r, f) => (r.contract_start ? dmy(f.lang, r.contract_start) : NONE(f)), { also: ['contract incepe', 'contract starts', 'start of the contract'], personal: true, ask: { ro: 'de când are contractul {x}', en: 'when does the contract of {x} start' } }),
  contract_end: field('contract', 'sfârșitul contractului', 'contract end', (r, f) => (r.contract_end ? dmy(f.lang, r.contract_end) : r.contract_start ? L(f, 'fără dată de sfârșit, pe durată nedeterminată', 'no end date, open-ended') : NONE(f)), { also: ['contract se termina', 'contract expira', 'contract ends', 'contract expires', 'end of the contract', 'pana cand'], personal: true, ask: { ro: 'când se termină contractul lui {x}', en: 'when does the contract of {x} end' } }),
  pay_basis: field('pay', 'baza de plată', 'pay basis', (r, f) => L(f, `${formatLei(r.pay_basis.rate)} pe oră, tariful de demo al nivelului ${LEVEL_LABEL[r.pay_basis.level]}${r.pay_basis.night_supplement ? `, cu sporul de noapte de ${NIGHT_SUPPLEMENT_PERCENT}%` : ''}, ${r.pay_basis.hours_per_day} ore pe zi`, `${formatLei(r.pay_basis.rate)} an hour, the demo rate of the level ${LEVEL_EN[r.pay_basis.level]}${r.pay_basis.night_supplement ? `, with the night supplement of ${NIGHT_SUPPLEMENT_PERCENT}%` : ''}, ${r.pay_basis.hours_per_day} hours a day`), { also: ['paid on what basis', 'pe ce baza e platit', 'ce prevede contractul despre plata', 'what the contract says about pay'], personal: true, ask: { ro: 'care e baza de plată a lui {x}', en: 'what is the pay basis of {x}' } }),
  work_phone: field('work', 'telefonul de serviciu', 'work phone', (r) => r.work_phone, { also: ['telefon', 'phone number', 'numarul de telefon', 'phone', 'sun pe'], personal: true, ask: { ro: 'care e telefonul de serviciu al lui {x}', en: 'what is the work phone of {x}' } }),
  work_email: field('work', 'e-mailul de serviciu', 'work e-mail', (r) => r.work_email, { also: ['email', 'mail', 'e mail', 'adresa de email', 'email address'], personal: true, ask: { ro: 'care e e-mailul de serviciu al lui {x}', en: 'what is the work e-mail of {x}' } }),
  firm_contract_number: field('contract', 'numărul contractului firmei', 'firm contract number', (r, f) => r.firm_contract_number ?? L(f, 'nu lucrează prin firmă', 'does not work through a firm'), { also: ['contractul comercial al firmei', 'commercial contract of the firm'], personal: true, ask: { ro: 'prin ce contract comercial lucrează {x}', en: 'through which commercial contract does {x} work' } }),
  firm_contract_signed_at: field('contract', 'data semnării contractului firmei', 'firm contract signing date', (r, f) => (r.firm_contract_signed_at ? dmy(f.lang, r.firm_contract_signed_at) : L(f, 'nu lucrează prin firmă', 'does not work through a firm')), { also: ['cand a fost semnat contractul firmei', 'when was the firm contract signed'], personal: true, ask: { ro: 'când a fost semnat contractul comercial prin care lucrează {x}', en: 'when was the firm contract of {x} signed' } }),
}

const person: EntityDef<EmployeeRecord> = {
  name: 'person',
  noun: { ro: 'persoana', en: 'person' },
  records: (store) => [...employeeBook(store).values()],
  keyOf: (r) => r.post_id,
  title: (r) => r.name,
  fields: personFields,
}

// ---- post ------------------------------------------------------------------------------------------------------------

const postFields: Fields<Post> = {
  id: field('public', 'codul postului', 'post code', (r) => r.id, { also: ['cod', 'post id'] }),
  title: field('public', 'denumirea postului', 'post title', (r) => r.title, { also: ['titlul postului', 'job title'] }),
  boss_id: field('public', 'postul superior', 'boss post', (r, f) => postLine(f, r.boss_id), { also: ['superior post', 'postul de deasupra', 'boss of the post'] }),
  reports_to: field('public', 'raportează către', 'reports to', (r) => r.reports_to, { also: ['raporteaza catre', 'who does the post report to'] }),
  direction_id: field('public', 'direcția postului', 'direction of the post', (r, f) => dirName(f, r.direction_id), { also: ['direction of post'] }),
  department_id: field('public', 'departamentul postului', 'department of the post', (r, f) => depName(f, r.department_id), { also: ['department of post'] }),
  subdepartment_id: field('public', 'echipa postului', 'team of the post', (r, f) => teamName(f, r.subdepartment_id), { also: ['team of post', 'echipa din care face parte postul'] }),
  level: field('public', 'nivelul postului', 'post level', (r, f) => levelWord(f, r.level), { also: ['level of the post', 'nivel'] }),
  work_point_id: field('public', 'punctul de lucru al postului', 'work point of the post', (r, f) => placeName(f, r.work_point_id), { also: ['work point of post'] }),
  responsibility: field('public', 'responsabilitatea postului', 'responsibility of the post', (r) => r.responsibility, { also: ['responsibility', 'responsabilitate', 'what does the post do', 'ce face postul'] }),
  reports_when: field('public', 'când raportează postul', 'when the post reports', (r) => r.reports_when, { also: ['cand raporteaza', 'when does the post report'] }),
  escalate_situation: field('public', 'situația de escaladat', 'situation to escalate', (r) => r.escalate_situation, { also: ['ce escaladeaza', 'what does the post escalate', 'situation to escalate'] }),
  escalate_to: field('public', 'cui escaladează postul', 'who the post escalates to', (r) => r.escalate_to, { also: ['cui escaladeaza', 'who does the post escalate to', 'escalates to'] }),
  holder: field('public', 'titularul postului', 'holder of the post', (r) => r.holder, { also: ['titularul', 'who holds the post', 'cine ocupa postul'] }),
  substitute: field('public', 'înlocuitorul', 'substitute', (r, f) => r.substitute ?? L(f, 'execuția nu are înlocuitor numit', 'execution posts have no named substitute'), { also: ['inlocuitor', 'who replaces', 'cine inlocuieste'] }),
  employer: field('public', 'angajatorul postului', 'employer of the post', (r) => r.employer, { also: ['employer of post'] }),
  shift: field('public', 'tura postului', 'shift of the post', (r, f) => shiftWord(f, r.shift), { also: ['shift of post'] }),
  synthetic: 'internal',
}

const post: EntityDef<Post> = {
  name: 'post',
  noun: { ro: 'postul', en: 'post' },
  records: (store) => [...store.posts.values()],
  keyOf: (r) => r.id,
  title: (r) => `${r.title} (${r.id})`,
  fields: postFields,
}

// ---- department, team, direction -------------------------------------------------------------------------------------

export interface DepartmentRecord extends Department {
  head: string
  headcount: number
  teams: number
  /** Integer bani: the demo draft of the pay of the department's posts for the five days. */
  payroll_fund: number
}

const departmentFields: Fields<DepartmentRecord> = {
  id: 'internal',
  direction_id: field('public', 'direcția', 'direction', (r, f) => dirName(f, r.direction_id), { also: ['din ce directie face parte', 'which direction is the department in'] }),
  code: field('public', 'codul departamentului', 'department code', (r) => r.code, { also: ['cod departament', 'code of the department'] }),
  name: 'internal',
  head_title: field('public', 'titlul șefului', 'title of the head', (r) => r.head_title, { also: ['titlul sefului', 'head title'] }),
  reports_to: field('public', 'cui raportează departamentul', 'who the department reports to', (r) => r.reports_to, { also: ['cui raporteaza departamentul', 'department reports to'] }),
  enabled: field('public', 'dacă e pornit', 'whether it is switched on', (r, f) => yes(f, r.enabled), { also: ['enabled', 'pornit', 'switched on', 'active'] }),
  head: field('public', 'șeful departamentului', 'head of the department', (r) => r.head, { also: ['seful departamentului', 'who heads the department', 'cine conduce departamentul'] }),
  headcount: field('public', 'numărul de angajați', 'headcount', (r, f) => `${r.headcount} ${L(f, r.headcount === 1 ? 'post' : 'posturi', r.headcount === 1 ? 'post' : 'posts')}`, { also: ['cati angajati', 'how many employees', 'how many people', 'cati oameni', 'number of employees', 'angajati are'] }),
  teams: field('public', 'numărul de echipe', 'number of teams', (r, f) => `${r.teams} ${L(f, 'echipe', 'teams')}`, { also: ['cate echipe', 'how many teams'] }),
  payroll_fund: field('pay', 'fondul de salarii', 'payroll fund', (r, f) => `${formatLei(r.payroll_fund)} ${L(f, 'pe 5 zile, ciornă de demo', 'over 5 days, a demo draft')}`, { also: ['fond de salarii', 'payroll', 'salary fund', 'cat costa salariile', 'wage bill'], personal: true }),
}

const department: EntityDef<DepartmentRecord> = {
  name: 'department',
  noun: { ro: 'departamentul', en: 'department' },
  records: (store) => {
    const rows = payrollDraft(store)
    const posts = countBy([...store.posts.values()], (p) => p.department_id ?? '')
    const fund = new Map<string, number>()
    for (const r of rows) if (r.department_id) fund.set(r.department_id, (fund.get(r.department_id) ?? 0) + r.total)
    const teams = countBy([...store.subdepartments.values()], (t) => t.department_id)
    return [...store.departments.values()].map((d) => {
      const top = [...store.posts.values()].filter((p) => p.department_id === d.id).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
      return { ...d, head: top ? top.holder : '-', headcount: posts.get(d.id) ?? 0, teams: teams.get(d.id) ?? 0, payroll_fund: fund.get(d.id) ?? 0 }
    })
  },
  keyOf: (r) => r.id,
  title: (r) => r.name,
  fields: departmentFields,
}

const subdepartmentFields: Fields<SubDepartment> = {
  id: 'internal',
  department_id: field('public', 'departamentul echipei', 'department of the team', (r, f) => depName(f, r.department_id), { also: ['din ce departament face parte echipa', 'which department is the team in'] }),
  name: 'internal',
  lead_title: field('public', 'titlul șefului de echipă', 'title of the team lead', (r) => r.lead_title, { also: ['seful echipei', 'team lead', 'who leads the team'] }),
  post_a: field('public', 'primul post al echipei', 'first post of the team', (r) => r.post_a, { also: ['post a', 'first post'] }),
  post_b: field('public', 'al doilea post al echipei', 'second post of the team', (r) => r.post_b, { also: ['post b', 'second post'] }),
  deployment: field('public', 'unde e postată echipa', 'where the team is posted', (r) => r.deployment, { also: ['unde e postata echipa', 'deployment', 'where is the team posted'] }),
  units: field('public', 'numărul de oameni din echipă', 'team size', (r, f) => `${r.units} ${L(f, r.units === 1 ? 'unitate' : 'unități', r.units === 1 ? 'unit' : 'units')}`, { also: ['cati oameni are echipa', 'how many people in the team', 'units', 'marimea echipei'] }),
  escalates_when: field('public', 'când escaladează echipa', 'when the team escalates', (r) => r.escalates_when, { also: ['cand escaladeaza echipa', 'when does the team escalate'] }),
  escalation_target: field('public', 'cui escaladează echipa', 'who the team escalates to', (r) => r.escalation_target, { also: ['cui escaladeaza echipa', 'who does the team escalate to'] }),
}

const subdepartment: EntityDef<SubDepartment> = {
  name: 'subdepartment',
  noun: { ro: 'echipa', en: 'team' },
  records: (store) => [...store.subdepartments.values()],
  keyOf: (r) => r.id,
  title: (r) => r.name,
  fields: subdepartmentFields,
}

export interface DirectionRecord extends Direction {
  departments: number
  headcount: number
}

const directionFields: Fields<DirectionRecord> = {
  id: 'internal',
  nr: field('public', 'numărul direcției', 'direction number', (r) => String(r.nr), { also: ['numarul directiei', 'number of the direction'] }),
  name: 'internal',
  head_title: field('public', 'titlul directorului', 'title of the director', (r) => r.head_title, { also: ['directorul directiei', 'director of the direction', 'who directs the direction'] }),
  mandate: field('public', 'mandatul direcției', 'mandate of the direction', (r) => r.mandate, { also: ['mandatul directiei', 'mandate', 'ce face directia', 'what does the direction do'] }),
  departments: field('public', 'numărul de departamente', 'number of departments', (r, f) => `${r.departments} ${L(f, 'departamente', 'departments')}`, { also: ['cate departamente are directia', 'how many departments does the direction have'] }),
  headcount: field('public', 'numărul de angajați din direcție', 'headcount of the direction', (r, f) => `${r.headcount} ${L(f, 'posturi', 'posts')}`, { also: ['cati angajati are directia', 'how many people in the direction', 'how many employees does the direction have'] }),
}

const direction: EntityDef<DirectionRecord> = {
  name: 'direction',
  noun: { ro: 'direcția', en: 'direction' },
  records: (store) => {
    const posts = countBy([...store.posts.values()], (p) => p.direction_id)
    const deps = countBy([...store.departments.values()], (d) => d.direction_id)
    return [...store.directions.values()].map((d) => ({ ...d, departments: deps.get(d.id) ?? 0, headcount: posts.get(d.id) ?? 0 }))
  },
  keyOf: (r) => r.id,
  title: (r) => r.name,
  fields: directionFields,
}

// ---- firm, contract, invoice, budget ---------------------------------------------------------------------------------

export interface FirmRecord {
  id: string
  name: string
  kind: keyof typeof FIRM_KIND_LABEL
  cui: string
  contact_name: string
  contact_role: string
  contact_email: string
  contact_phone: string
  department_id: string
  work_point_ids: string[]
  synthetic: true
  contracts: number
  people: number
}

const firmFields: Fields<FirmRecord> = {
  id: 'internal',
  name: 'internal',
  kind: field('accounts', 'tipul firmei', 'kind of firm', (r, f) => kindWord(f, r.kind), { also: ['ce face firma', 'what does the firm do', 'domeniul'] }),
  cui: field('accounts', 'CUI-ul', 'tax number', (r) => r.cui, { also: ['cui', 'cod fiscal', 'tax id', 'tax number', 'vat number'], ask: { ro: 'care e CUI-ul firmei {x}', en: 'what is the tax number of {x}' } }),
  contact_name: field('accounts', 'persoana de contact', 'contact person', (r) => r.contact_name, { also: ['contact', 'cine e contactul', 'who is the contact'] }),
  contact_role: field('accounts', 'funcția persoanei de contact', 'role of the contact person', (r) => r.contact_role, { also: ['functia contactului', 'role of the contact'] }),
  contact_email: field('accounts', 'e-mailul firmei', 'firm e-mail', (r) => r.contact_email, { also: ['email firma', 'email', 'mail', 'e mail'], personal: true }),
  contact_phone: field('accounts', 'telefonul firmei', 'firm phone', (r) => r.contact_phone, { also: ['telefon firma', 'phone', 'telefon'], personal: true }),
  department_id: field('accounts', 'departamentul care o administrează', 'managing department', (r, f) => depName(f, r.department_id), { also: ['departamentul care administreaza firma', 'who manages the firm', 'department that manages'] }),
  work_point_ids: field('accounts', 'locurile unde lucrează', 'places where it works', (r, f) => r.work_point_ids.map((id) => placeName(f, id)).join(', ') || NONE(f), { also: ['locurile firmei', 'unde lucreaza firma', 'where does the firm work'] }),
  synthetic: 'internal',
  contracts: field('accounts', 'numărul de contracte', 'number of contracts', (r, f) => `${r.contracts} ${L(f, 'contracte', 'contracts')}`, { also: ['cate contracte are firma', 'how many contracts does the firm have'] }),
  people: field('accounts', 'numărul de oameni', 'number of people', (r, f) => `${r.people} ${L(f, 'oameni', 'people')}`, { also: ['cati oameni are firma', 'how many people does the firm have', 'cati angajati are firma'] }),
}

const firm: EntityDef<FirmRecord> = {
  name: 'firm',
  noun: { ro: 'firma', en: 'firm' },
  records: (store) => {
    const employers = countBy([...store.posts.values()], (p) => p.employer)
    const contracts = countBy([...store.contracts.values()], (c) => c.firm_id)
    return [...store.firms.values()].map(({ contact, ...rest }) => ({ ...rest, contact_name: contact.name, contact_role: contact.role, contact_email: contact.email, contact_phone: contact.phone, contracts: contracts.get(rest.id) ?? 0, people: employers.get(rest.name) ?? 0 }))
  },
  keyOf: (r) => r.id,
  title: (r) => r.name,
  fields: firmFields,
}

/** The fixed names of a contract's terms in English: the same words the contracts list uses (`glossary-pages`). A name a person wrote stays as written. */
const TERM_EN: Readonly<Record<string, string>> = { Avans: 'Advance', 'Livrare și montaj': 'Delivery and set-up', 'Recepție și închidere': 'Acceptance and closing' }
const termsText = (r: ContractRecord, f: Fmt): string => r.terms.map((t) => `${f.lang === 'en' ? (TERM_EN[t.label] ?? t.label) : t.label} ${dmy(f.lang, t.due)}`).join(', ') || NONE(f)

const contractFields: Fields<ContractRecord> = {
  id: 'internal',
  firm_id: field('accounts', 'firma contractului', 'firm of the contract', (r, f) => firmName(f, r.firm_id), { also: ['with whom is the contract', 'which firm is the contract with', 'with which firm', 'cu ce firma', 'ce firma e in contract'] }),
  kind: field('accounts', 'felul contractului', 'kind of contract', (r, f) => (r.kind === 'concesiune' ? L(f, 'concesiune', 'concession') : L(f, 'prestări', 'services')), { also: ['prestari', 'concesiune', 'concession', 'type of contract', 'tipul contractului comercial'] }),
  department_id: field('accounts', 'departamentul contractului', 'department of the contract', (r, f) => depName(f, r.department_id), { also: ['department of contract', 'ce departament are contractul'] }),
  subject: field('accounts', 'obiectul contractului', 'subject of the contract', (r) => r.subject, { also: ['obiectul', 'subject', 'despre ce e contractul', 'what is the contract about'] }),
  value: field('accounts', 'valoarea contractului', 'contract value', (r) => lei(r.value), { also: ['valoarea', 'value', 'cat costa', 'how much is the contract', 'suma contractului', 'amount of the contract'] }),
  start: field('accounts', 'începutul contractului comercial', 'start of the commercial contract', (r, f) => dmy(f.lang, r.start), { also: ['cand incepe contractul', 'when does the contract start', 'start date of the contract'] }),
  end: field('accounts', 'sfârșitul contractului comercial', 'end of the commercial contract', (r, f) => dmy(f.lang, r.end), { also: ['cand se termina contractul', 'cand expira contractul', 'when does the contract end', 'when does the contract expire', 'expiry'] }),
  status: field('accounts', 'starea contractului', 'contract status', (r, f) => statusWord(f, r.status), { also: ['status', 'este semnat', 'is it signed', 'in ce stare'] }),
  owner_post_id: field('accounts', 'responsabilul contractului', 'contract owner', (r, f) => postLine(f, r.owner_post_id), { also: ['responsabil', 'cine raspunde de contract', 'who is responsible for the contract'] }),
  work_point_id: field('accounts', 'locul contractului', 'place of the contract', (r, f) => placeName(f, r.work_point_id), { also: ['place of contract', 'unde se aplica contractul'] }),
  terms: field('accounts', 'termenele contractului', 'contract terms', termsText, { also: ['clauze', 'clauzele', 'clauses', 'terms', 'termene'] }),
  number: field('accounts', 'numărul contractului', 'contract number', (r) => r.number, { also: ['numarul contractului', 'number of the contract', 'contract no', 'nr contractului'], ask: { ro: 'care e numărul contractului {x}', en: 'what is the number of the contract {x}' } }),
  signed_at: field('accounts', 'data semnării', 'signing date', (r, f) => (r.signed_at ? dmy(f.lang, r.signed_at) : L(f, 'nesemnat încă, e ciornă', 'not signed yet, it is a draft')), { also: ['cand a fost semnat', 'cand s a semnat', 'cand a fost semnat contractul', 'la ce data', 'la ce data a fost semnat', 'in ce data', 'what date', 'on what date', 'what date was it signed', 'when was it signed', 'when was signed', 'signed on', 'data semnarii', 'date signed'], ask: { ro: 'la ce dată a fost semnat contractul {x}', en: 'on what date was the contract {x} signed' } }),
  org_signatory_post_id: 'internal',
  org_signatory_name: field('accounts', 'cine a semnat pentru organizator', 'who signed for the organiser', (r) => r.org_signatory_name, { also: ['cine a semnat', 'who signed', 'semnatar organizator', 'organiser signatory', 'signed by the organiser'], personal: true, ask: { ro: 'cine a semnat contractul {x} pentru organizator', en: 'who signed the contract {x} for the organiser' } }),
  org_signatory_role: field('accounts', 'funcția semnatarului organizatorului', 'role of the organiser signatory', (r) => r.org_signatory_role, { also: ['in ce functie a semnat organizatorul', 'what role signed for the organiser'] }),
  firm_signatory_name: field('accounts', 'cine a semnat pentru firmă', 'who signed for the firm', (r) => r.firm_signatory_name, { also: ['semnatar firma', 'firm signatory', 'signed by the firm', 'cine a semnat din partea firmei'], personal: true, ask: { ro: 'cine a semnat contractul {x} din partea firmei', en: 'who signed the contract {x} for the firm' } }),
  firm_signatory_role: field('accounts', 'funcția semnatarului firmei', 'role of the firm signatory', (r) => r.firm_signatory_role, { also: ['in ce functie a semnat firma', 'what role signed for the firm'] }),
}

const contract: EntityDef<ContractRecord> = {
  name: 'contract',
  noun: { ro: 'contractul', en: 'contract' },
  records: (store) => contractRecords(store),
  keyOf: (r) => r.id,
  title: (r, f) => `${L(f, 'Contractul', 'Contract')} ${r.number} ${L(f, 'cu', 'with')} ${firmName(f, r.firm_id)}`,
  fields: contractFields,
}

const approvalText = (a: Approval | undefined, f: Fmt): string => (a ? `${postLine(f, a.by_post_id)}, ${dmy(f.lang, a.at.slice(0, 10))}` : L(f, 'încă nu', 'not yet'))

const invoiceFields: Fields<InvoiceRecord> = {
  id: 'internal',
  contract_id: field('accounts', 'contractul facturii', 'contract of the invoice', (r, f) => `${r.contract_number}, ${firmName(f, f.store.contracts.get(r.contract_id)?.firm_id ?? '')}`, { also: ['contractul', 'contract', 'din ce contract', 'which contract'] }),
  issued: field('accounts', 'data emiterii', 'issue date', (r, f) => dmy(f.lang, r.issued), { also: ['emisa', 'cand a fost emisa', 'when was it issued', 'issued on', 'issued'] }),
  due: field('accounts', 'scadența', 'due date', (r, f) => dmy(f.lang, r.due), { also: ['scadenta', 'due', 'cand scade', 'when is it due', 'termen de plata'] }),
  amount: field('accounts', 'suma facturii', 'invoice amount', (r) => lei(r.amount), { also: ['suma', 'amount', 'cat este factura', 'how much is the invoice', 'valoarea facturii'] }),
  status: field('accounts', 'starea facturii', 'invoice status', (r, f) => (f.lang === 'en' ? INV_EN : INV_RO)[r.status] ?? r.status, { also: ['status', 'este platita', 'is it paid', 'stare'] }),
  approval_department: field('accounts', 'aprobarea șefului de departament', 'department head approval', (r, f) => approvalText(r.approval_department, f), { also: ['aprobata de seful departamentului', 'approved by the department head', 'cine a aprobat', 'who approved'] }),
  approval_finance: field('accounts', 'aprobarea Financiar', 'finance approval', (r, f) => approvalText(r.approval_finance, f), { also: ['aprobata de financiar', 'approved by finance', 'finance approved'] }),
  paid_at: field('accounts', 'data plății', 'payment date', (r, f) => (r.paid_at ? dmy(f.lang, r.paid_at.slice(0, 10)) : L(f, 'încă neplătită', 'not paid yet')), { also: ['cand a fost platita', 'when was it paid', 'paid on', 'data platii', 'plata'] }),
  paid_decision_id: 'internal',
  number: field('accounts', 'numărul facturii', 'invoice number', (r) => r.number, { also: ['numarul facturii', 'number of the invoice', 'invoice no'] }),
  contract_number: field('accounts', 'numărul contractului facturii', 'contract number of the invoice', (r) => r.contract_number, { also: ['numarul contractului din factura', 'contract number on the invoice'] }),
  department_id: field('accounts', 'departamentul facturii', 'department of the invoice', (r, f) => depName(f, r.department_id), { also: ['department of the invoice', 'al cui departament e factura'] }),
}

const invoice: EntityDef<InvoiceRecord> = {
  name: 'invoice',
  noun: { ro: 'factura', en: 'invoice' },
  records: (store) => invoiceRecords(store),
  keyOf: (r) => r.id,
  title: (r, f) => `${L(f, 'factura', 'invoice')} ${r.number}`,
  fields: invoiceFields,
}

const budgetFields: Fields<BudgetRow> = {
  department_id: 'internal',
  department: 'internal',
  allocated: field('accounts', 'suma alocată', 'allocated amount', (r) => lei(r.allocated), { also: ['alocat', 'alocata', 'allocated', 'how much is allocated', 'bugetul alocat', 'buget'] }),
  committed: field('accounts', 'suma angajată', 'committed amount', (r) => lei(r.committed), { also: ['angajat', 'angajata', 'committed', 'how much is committed'] }),
  paid: field('accounts', 'suma plătită', 'paid amount', (r) => lei(r.paid), { also: ['platit', 'platita', 'paid', 'how much was paid'] }),
  left: field('accounts', 'suma rămasă', 'amount left', (r) => lei(r.left), { also: ['ramas', 'ramasa', 'left', 'remaining', 'how much is left'] }),
  over: field('accounts', 'dacă e depășit', 'whether it is over', (r, f) => yes(f, r.over), { also: ['depasit', 'over budget', 'is it over', 'overspent'] }),
}

const budget: EntityDef<BudgetRow> = {
  name: 'budget',
  noun: { ro: 'bugetul', en: 'budget' },
  records: (store) => budgetRows(store, ALL_ACCOUNTS),
  keyOf: (r) => r.department_id,
  title: (r, f) => `${L(f, 'bugetul', 'budget')} ${r.department}`,
  fields: budgetFields,
}

// ---- payroll line ----------------------------------------------------------------------------------------------------

const payrollFields: Fields<PayrollRow> = {
  post_id: field('pay', 'codul postului din salarizare', 'payroll post code', (r) => r.post_id, { also: ['cod post salarizare'] }),
  title: field('pay', 'postul din salarizare', 'payroll post', (r) => r.title, { also: ['post salarizare'] }),
  holder: 'internal',
  level: field('pay', 'nivelul din salarizare', 'payroll level', (r, f) => levelWord(f, r.level), { also: ['nivel salarizare', 'payroll level'] }),
  department_id: 'internal',
  department: field('pay', 'departamentul din salarizare', 'payroll department', (r) => r.department, { also: ['departament salarizare'] }),
  employer: field('pay', 'angajatorul din salarizare', 'payroll employer', (r) => r.employer, { also: ['angajator salarizare'] }),
  shift: field('pay', 'tura din salarizare', 'payroll shift', (r, f) => shiftWord(f, r.shift), { also: ['tura salarizare'] }),
  days: field('pay', 'zilele plătite', 'paid days', (r, f) => `${r.days} ${L(f, 'zile', 'days')}`, { also: ['cate zile e platit', 'how many days is paid', 'zile platite'] }),
  hours: field('pay', 'orele plătite', 'paid hours', (r, f) => `${r.hours} ${L(f, 'ore', 'hours')}`, { also: ['cate ore', 'how many hours', 'ore platite'] }),
  rate: field('pay', 'tariful pe oră', 'hourly rate', (r) => formatLei(r.rate), { also: ['tarif', 'cat e platit pe ora', 'how much per hour', 'rate per hour', 'hourly pay'] }),
  total: field('pay', 'totalul de plată', 'total pay', (r) => formatLei(r.total), { also: ['total', 'cat primeste', 'how much does earn', 'salariul', 'salary', 'cat castiga', 'how much is paid in total'] }),
}

const payroll: EntityDef<PayrollRow> = {
  name: 'payroll',
  noun: { ro: 'linia de salarizare', en: 'payroll line' },
  records: (store) => payrollDraft(store),
  keyOf: (r) => r.post_id,
  title: (r) => r.holder,
  fields: payrollFields,
}

// ---- legal document, support case, stock item, transport -------------------------------------------------------------

const legalFields: Fields<Document> = {
  id: 'internal',
  name: 'internal',
  text: field('public', 'textul documentului', 'text of the document', (r) => { const t = r.text.replace(/\s+/g, ' ').trim(); return t.length > 140 ? `${t.slice(0, 139)}…` : t }, { also: ['ce spune documentul', 'what does the document say', 'content of the document', 'continutul'] }),
  dataset: field('public', 'tipul de date al documentului', 'dataset of the document', (r) => r.dataset, { also: ['setul de date', 'dataset', 'real or invented'] }),
  uploaded_at: field('public', 'data încărcării documentului', 'upload date of the document', (r, f) => when(f.lang, r.uploaded_at), { also: ['cand a fost incarcat', 'when was the document uploaded', 'uploaded'] }),
}

const legal: EntityDef<Document> = {
  name: 'legal',
  noun: { ro: 'documentul', en: 'document' },
  records: (store) => [...store.documents.values()],
  keyOf: (r) => r.id,
  title: (r) => r.name,
  fields: legalFields,
}

const supportFields: Fields<SupportCase> = {
  id: 'internal',
  barcode: field('public', 'biletul cazului', 'ticket of the case', (r) => r.barcode, { also: ['ticket of the case', 'barcode'] }),
  question: field('public', 'întrebarea cazului', 'question of the case', (r) => r.question, { also: ['ce a intrebat', 'what was asked', 'question'] }),
  intent: field('public', 'subiectul cazului', 'topic of the case', (r) => r.intent, { also: ['subiectul', 'topic', 'intent', 'despre ce e cazul'] }),
  facts: field('public', 'faptele cazului', 'facts of the case', (r, f) => r.facts.map((x) => `${x.label} ${x.value}`).join('; ') || NONE(f), { also: ['facts', 'faptele'] }),
  status: field('public', 'starea cazului', 'status of the case', (r, f) => (r.status === 'open' ? L(f, 'deschis', 'open') : L(f, 'închis', 'closed')), { also: ['case status', 'e deschis', 'is it open'] }),
  reason: field('public', 'motivul escaladării', 'reason for escalation', (r) => r.reason, { also: ['motivul', 'reason', 'de ce a fost escaladat', 'why was it escalated'] }),
  created_at: field('public', 'data deschiderii cazului', 'case opened', (r, f) => when(f.lang, r.created_at), { also: ['cand a fost deschis', 'when was the case opened', 'opened'] }),
  closed_at: field('public', 'data închiderii cazului', 'case closed', (r, f) => (r.closed_at ? when(f.lang, r.closed_at) : L(f, 'încă deschis', 'still open')), { also: ['cand a fost inchis', 'when was the case closed', 'closed'] }),
}

const support: EntityDef<SupportCase> = {
  name: 'support',
  noun: { ro: 'cazul de suport', en: 'support case' },
  records: (store) => [...store.cases.values()],
  keyOf: (r) => r.id,
  title: (r, f) => `${L(f, 'cazul', 'case')} ${r.id}`,
  fields: supportFields,
}

export interface StockRecord {
  work_point_id: string
  sku: string
  name: string
  unit: string
  qty: number
  capacity: number
  threshold: number
  /** Per cent of the capacity on the shelf. */
  level: number
  low: boolean
  per_hour: number
  minutes_left: number | null
}

const stockFields: Fields<StockRecord> = {
  work_point_id: field('public', 'locul stocului', 'place of the stock', (r, f) => placeName(f, r.work_point_id), { also: ['unde e stocul', 'where is the stock'] }),
  sku: 'internal',
  name: 'internal',
  unit: field('public', 'unitatea de măsură', 'unit', (r) => r.unit, { also: ['unitate', 'unit of measure', 'in ce se masoara'] }),
  qty: field('public', 'cantitatea', 'quantity on the shelf', (r) => `${r.qty} ${r.unit}`, { also: ['cate sunt', 'cantitate', 'how many are there', 'how much is there', 'quantity', 'in stoc'] }),
  capacity: field('public', 'capacitatea', 'capacity', (r) => `${r.capacity} ${r.unit}`, { also: ['capacitate', 'cat incape', 'how much fits'] }),
  threshold: field('public', 'pragul de alertă', 'low threshold', (r) => `${r.threshold} ${r.unit}`, { also: ['prag', 'threshold', 'cand e putin', 'running low at'] }),
  level: field('public', 'nivelul stocului', 'stock level', (r) => `${r.level}%`, { also: ['nivel stoc', 'level', 'cat la suta'] }),
  low: field('public', 'dacă e pe terminate', 'whether it is running low', (r, f) => yes(f, r.low), { also: ['pe terminate', 'running low', 'is it low', 'e putin'] }),
  per_hour: field('public', 'consumul pe oră', 'use per hour', (r) => `${r.per_hour} ${r.unit}`, { also: ['consum', 'consumption', 'how fast', 'cat se consuma pe ora', 'per hour'] }),
  minutes_left: field('public', 'minutele rămase', 'minutes left', (r, f) => (r.minutes_left === null ? L(f, 'nu se consumă', 'nothing goes') : `${r.minutes_left} ${L(f, 'minute', 'minutes')}`), { also: ['cat mai ajunge', 'how long will it last', 'cat dureaza', 'minute ramase', 'minutes left', 'last'] }),
}

const stock: EntityDef<StockRecord> = {
  name: 'stock',
  noun: { ro: 'produsul din stoc', en: 'stock item' },
  records: (store, now) =>
    stockAt(store, now).flatMap((p) => p.rows.map((r) => ({ work_point_id: p.work_point_id, sku: r.sku, name: r.name, unit: r.unit, qty: r.qty, capacity: r.capacity, threshold: r.threshold, level: Math.round(r.level * 100), low: r.low, per_hour: r.per_hour, minutes_left: r.minutes_left }))),
  keyOf: (r) => `${r.work_point_id}:${r.sku}`,
  title: (r, f) => `${r.name} ${L(f, 'la', 'at')} ${placeName(f, r.work_point_id)}`,
  fields: stockFields,
}

const transportFields: Fields<Transport & { supplier: string }> = {
  id: 'internal',
  label: 'internal',
  from: field('public', 'de unde pleacă', 'where it leaves from', (r) => r.from, { also: ['de unde pleaca', 'from where', 'pleaca din', 'where does it leave from', 'plecare din'] }),
  departs_at: field('public', 'ora plecării', 'departure time', (r, f) => when(f.lang, r.departs_at), { also: ['cand pleaca', 'when does it leave', 'departs', 'ora plecarii', 'plecarea'] }),
  serves_slot_id: field('public', 'intervalul servit', 'slot served', (r, f) => r.serves_slot_id ?? NONE(f), { also: ['slot', 'ce interval serveste', 'which slot'] }),
  supplier_id: field('public', 'furnizorul transportului', 'transport supplier', (r) => r.supplier, { also: ['furnizor', 'supplier', 'cine face transportul', 'who runs the transport', 'operator'] }),
  work_point_id: field('public', 'locul servit de transport', 'place served by the transport', (r, f) => (r.work_point_id ? placeName(f, r.work_point_id) : NONE(f)), { also: ['unde duce', 'where does it go', 'destinatia', 'destination'] }),
  supplier: 'internal',
}

const transport: EntityDef<Transport & { supplier: string }> = {
  name: 'transport',
  noun: { ro: 'transportul', en: 'transport' },
  records: (store) => [...store.transports.values()].map((t) => ({ ...t, supplier: store.suppliers.get(t.supplier_id)?.name ?? t.supplier_id })),
  keyOf: (r) => r.id,
  title: (r) => r.label,
  fields: transportFields,
}

// ---- the catalogue ---------------------------------------------------------------------------------------------------

export type Catalogue = {
  person: EntityDef<EmployeeRecord>
  post: EntityDef<Post>
  department: EntityDef<DepartmentRecord>
  subdepartment: EntityDef<SubDepartment>
  direction: EntityDef<DirectionRecord>
  firm: EntityDef<FirmRecord>
  contract: EntityDef<ContractRecord>
  invoice: EntityDef<InvoiceRecord>
  budget: EntityDef<BudgetRow>
  payroll: EntityDef<PayrollRow>
  legal: EntityDef<Document>
  support: EntityDef<SupportCase>
  stock: EntityDef<StockRecord>
  transport: EntityDef<Transport & { supplier: string }>
}

export const CATALOGUE: Catalogue = { person, post, department, subdepartment, direction, firm, contract, invoice, budget, payroll, legal, support, stock, transport }

/** Who signed a contract, in one sentence: when, and for each side who and in what capacity. The five fields that say it are said together. */
export function signedSentence(r: ContractRecord, f: Fmt): string {
  if (!r.signed_at) return L(f, `nesemnat încă, e ciornă; vor semna ${r.org_signatory_name}, ${r.org_signatory_role}, pentru organizator, și ${r.firm_signatory_name}, ${r.firm_signatory_role}, pentru firmă`, `not signed yet, it is a draft; the signatories will be ${r.org_signatory_name}, ${r.org_signatory_role}, for the organiser, and ${r.firm_signatory_name}, ${r.firm_signatory_role}, for the firm`)
  return L(f, `semnat pe ${dmy('ro', r.signed_at)} de ${r.org_signatory_name}, ${r.org_signatory_role}, pentru organizator, și de ${r.firm_signatory_name}, ${r.firm_signatory_role}, pentru firmă`, `signed on ${dmy('en', r.signed_at)} by ${r.org_signatory_name}, ${r.org_signatory_role}, for the organiser, and by ${r.firm_signatory_name}, ${r.firm_signatory_role}, for the firm`)
}

/** A catalogue entry with its record type forgotten, for the code that works the same on every kind of record. */
export interface AnyEntity {
  name: EntityName
  noun: { ro: string; en: string }
  records(store: Store, now: Date): Record<string, unknown>[]
  keyOf(r: Record<string, unknown>): string
  title(r: Record<string, unknown>, f: Fmt): string
  fields: Record<string, FieldSpec<Record<string, unknown>> | 'internal'>
}

export const entityOf = (name: EntityName): AnyEntity => CATALOGUE[name] as unknown as AnyEntity

/** Fields that are always said together: whoever asks who signed a contract is told for both sides, with the role and the day. */
export const TOGETHER: Partial<Record<EntityName, string[][]>> = {
  contract: [['org_signatory_name', 'org_signatory_role', 'firm_signatory_name', 'firm_signatory_role', 'signed_at']],
}

/** The keys with the ones that go with them added. */
export function withCompanions(entity: EntityName, keys: string[]): string[] {
  const out = [...keys]
  for (const group of TOGETHER[entity] ?? []) if (group.some((k) => keys.includes(k) && k !== 'signed_at')) for (const k of group) if (!out.includes(k)) out.push(k)
  return out
}

/** The fields that are asked about (the internal ones left out), with their keys. */
export function askedFields(name: EntityName): { key: string; spec: FieldSpec<Record<string, unknown>> }[] {
  return Object.entries(entityOf(name).fields).flatMap(([key, spec]) => (spec === 'internal' ? [] : [{ key, spec }]))
}

/** Whether a field of a record is a number of people's pay or personal data: said so in the log. */
export const isPersonalField = (name: EntityName, key: string): boolean => {
  const spec = entityOf(name).fields[key]
  return spec !== undefined && spec !== 'internal' && spec.personal === true
}
