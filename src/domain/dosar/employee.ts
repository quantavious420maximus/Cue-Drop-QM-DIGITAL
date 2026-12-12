import { payrollDraft } from '../financiar/payroll'
import { REFERENCE_DAY } from '../financiar/seed'
import type { Bani, Contract } from '../financiar/types'
import type { Store } from '../store'
import type { Level, Post, Shift } from '../structura/types'
import { ORGANIZER } from '../structura/synthetic'
import { contractNumber, signedAt } from './contracts'
import { dayBetween, dayOfYmd, intOf, shiftDay, unitOf } from './seed'

/** How a person works for the organiser (or does not: a person of a supplier firm works through the firm). */
export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'seasonal', 'contractor_via_firm'] as const
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

/** The address every demo e-mail is on: a name that is reserved for tests, so it can never reach a real mailbox. */
export const DEMO_MAIL_DOMAIN = 'example.test'

/**
 * What the app holds about the person who holds a post. Invented from the post (never real), the same on every run, labelled demo wherever it is shown.
 * Deliberately NOT held: a national ID number, a home address, health or family data. The organiser's own staff have an employment contract;
 * a person who works through a supplier firm has the firm and its commercial contract instead (the employment fields are then null).
 */
export interface EmployeeRecord {
  /** The post the person holds: the record's own key. */
  post_id: string
  name: string
  post_title: string
  department_id: string | null
  direction_id: string
  work_point_id: string
  shift: Shift
  /** The organiser, or the firm the person works through. */
  employer: string
  /** The person the post answers to, null for the general director. */
  manager: { post_id: string; name: string; title: string } | null
  /** `YYYY-MM-DD`. An adult at the day the demo is built around. */
  date_of_birth: string
  employment_type: EmploymentType
  /** Null for a person of a supplier firm: the firm hired them. */
  hire_date: string | null
  contract_number: string | null
  contract_signed_at: string | null
  contract_start: string | null
  /** Null for a contract with no end date (full time, part time). */
  contract_end: string | null
  /** What the contract states about pay: the demo hourly rate of the post, the same figure the payroll draft uses. */
  pay_basis: { rate: Bani; night_supplement: boolean; level: Level; hours_per_day: number }
  work_phone: string
  work_email: string
  /** For a person of a supplier firm: the firm's commercial contract that covers their department. */
  firm_contract_number: string | null
  firm_contract_signed_at: string | null
}

const slug = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** The age range, in years at the reference day, of the people of each level. */
const AGE: Record<Level, [number, number]> = { directie_generala: [50, 58], director_directie: [44, 56], sef_departament: [36, 52], sef_echipa: [28, 48], executie: [19, 52] }

function dateOfBirth(post: Post): string {
  const [lo, hi] = AGE[post.level]
  const skew = post.level === 'executie' ? unitOf(`age:${post.id}`) ** 1.4 : unitOf(`age:${post.id}`)
  const age = lo + Math.floor(skew * (hi - lo + 1))
  return dayOfYmd(Number(REFERENCE_DAY.slice(0, 4)) - age, intOf(`bm:${post.id}`, 1, 12), intOf(`bd:${post.id}`, 1, 28))
}

function typeOf(post: Post): EmploymentType {
  if (post.employer !== ORGANIZER) return 'contractor_via_firm'
  if (post.level !== 'executie') return post.level === 'sef_echipa' && unitOf(`type:${post.id}`) < 0.2 ? 'part_time' : 'full_time'
  const u = unitOf(`type:${post.id}`)
  return u < 0.55 ? 'seasonal' : u < 0.7 ? 'part_time' : 'full_time'
}

/** The oldest hire dates are the seniors'. */
const HIRE_FROM: Record<Level, string> = { directie_generala: '2016-02-01', director_directie: '2017-03-01', sef_departament: '2018-03-01', sef_echipa: '2020-01-15', executie: '2021-01-15' }

/** The demo hourly rate of a post, from the payroll draft (the only place pay is worked out). */
function payOf(store: Store): Map<string, EmployeeRecord['pay_basis']> {
  return new Map(payrollDraft(store).map((r) => [r.post_id, { rate: r.rate, night_supplement: r.shift === 'C', level: r.level, hours_per_day: r.hours / r.days }]))
}

/** The commercial contract of a supplier firm that covers a post: the firm's contract of the post's department, else its first signed one. */
export function firmContractFor(store: Store, post: Post): Contract | null {
  const firm = [...store.firms.values()].find((f) => f.name === post.employer)
  if (!firm) return null
  const mine = [...store.contracts.values()].filter((c) => c.firm_id === firm.id).sort((a, b) => a.id.localeCompare(b.id))
  const live = mine.filter((c) => c.status !== 'ciorna')
  return live.find((c) => c.department_id === post.department_id) ?? live[0] ?? mine[0] ?? null
}

/** The mail of the organiser's staff, or of the firm's, on the reserved demo domain. */
function mailOf(post: Post, store: Store): string {
  const [first = '', ...rest] = post.holder.split(' ')
  const local = `${slug(first)}.${slug(rest.join(' '))}`
  if (post.employer === ORGANIZER) return `${local}@scena-demo.${DEMO_MAIL_DOMAIN}`
  const firm = [...store.firms.values()].find((f) => f.name === post.employer)
  const host = firm ? (firm.contact.email.split('@')[1] ?? `firma.${DEMO_MAIL_DOMAIN}`) : `${slug(post.employer.replace(/\s+SRL$/i, ''))}.${DEMO_MAIL_DOMAIN}`
  return `${local}@${host}`
}

/** Every record, numbered the way the organiser numbers employment contracts: by order of the posts. */
export function employeeRecords(store: Store): Map<string, EmployeeRecord> {
  const pay = payOf(store)
  const posts = [...store.posts.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const out = new Map<string, EmployeeRecord>()
  let seq = 0
  posts.forEach((post, index) => {
    const type = typeOf(post)
    const own = type !== 'contractor_via_firm'
    let hire: string | null = null
    let signed: string | null = null
    let end: string | null = null
    if (own) {
      if (type === 'seasonal') {
        hire = dayBetween(`hire:${post.id}`, '2026-10-01', '2026-11-09')
        end = shiftDay(REFERENCE_DAY, intOf(`end:${post.id}`, 10, 17))
      } else if (type === 'part_time') hire = dayBetween(`hire:${post.id}`, '2024-02-01', '2026-05-30')
      else hire = dayBetween(`hire:${post.id}`, HIRE_FROM[post.level], post.level === 'executie' ? '2026-03-31' : '2025-09-30')
      signed = shiftDay(hire, -intOf(`sign:${post.id}`, 0, type === 'seasonal' ? 20 : 6))
    }
    const number = own ? `CIM-${(signed as string).slice(0, 4)}-${String(++seq).padStart(5, '0')}` : null
    const boss = post.boss_id ? store.posts.get(post.boss_id) : undefined
    const firmContract = own ? null : firmContractFor(store, post)
    out.set(post.id, {
      post_id: post.id,
      name: post.holder,
      post_title: post.title,
      department_id: post.department_id,
      direction_id: post.direction_id,
      work_point_id: post.work_point_id,
      shift: post.shift,
      employer: post.employer,
      manager: boss ? { post_id: boss.id, name: boss.holder, title: boss.title } : null,
      date_of_birth: dateOfBirth(post),
      employment_type: type,
      hire_date: hire,
      contract_number: number,
      contract_signed_at: signed,
      contract_start: hire,
      contract_end: end,
      pay_basis: pay.get(post.id) ?? { rate: 0, night_supplement: false, level: post.level, hours_per_day: 0 },
      work_phone: `tel. demo ${String(100 + index + 1).padStart(4, '0')}`,
      work_email: mailOf(post, store),
      firm_contract_number: firmContract ? contractNumber(firmContract) : null,
      firm_contract_signed_at: firmContract ? signedAt(firmContract) : null,
    })
  })
  return out
}

const cache = new WeakMap<Store, { sig: string; records: Map<string, EmployeeRecord> }>()

/** Every record, kept while the structure and the accounts do not change. */
export function employeeBook(store: Store): Map<string, EmployeeRecord> {
  const sig = [store.posts.size, store.contracts.size, store.firms.size, [...store.posts.values()].reduce((n, p) => n + p.holder.length + p.employer.length, 0)].join(':')
  const hit = cache.get(store)
  if (hit && hit.sig === sig) return hit.records
  const records = employeeRecords(store)
  cache.set(store, { sig, records })
  return records
}

export const employeeOf = (store: Store, postId: string): EmployeeRecord | undefined => employeeBook(store).get(postId)
