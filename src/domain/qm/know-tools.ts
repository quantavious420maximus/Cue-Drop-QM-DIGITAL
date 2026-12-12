import { overview } from './overview'
import { accreditationRows } from '../acreditari/view'
import { contractNumber, contractRecord, signedAt } from '../dosar/contracts'
import { brainOf, routeTopic } from '../brain'
import { getLaunch } from '../antifrauda/launch'
import { listCampaigns } from '../clipuri/campaign'
import { deployedPosts } from '../control/deployments'
import { programmeActs } from '../control/programme'
import { isAll } from '../control/scope'
import { controlClock } from '../control/state'
import { moneyScope } from '../bani/access'
import { revenueView } from '../bani/revenue'
import { financeNow } from '../financiar/clock'
import { finViewOf } from '../financiar/access'
import { formatLei } from '../financiar/money'
import { DEMO_RATES, NIGHT_SUPPLEMENT_PERCENT, payrollDraft, totalsByDepartment } from '../financiar/payroll'
import { budgetRows, contractRows, firmRows, invoiceRows, dayOf } from '../financiar/views'
import { CONTRACT_STATUS_LABEL, FIRM_KIND_LABEL } from '../financiar/types'
import { newestFirst, operationalJournal } from '../journal'
import { invitationRows } from '../oameni/invitations'
import { fold } from '../oameni/people'
import type { PeopleScope } from '../oameni/scope'
import { oameniState } from '../oameni/state'
import { decisionsOf } from '../structura/decisions'
import { peopleOnGround } from '../structura/duty'
import { LEVEL_LABEL, SHIFT_LABEL, type Post } from '../structura/types'
import { terenState } from '../teren/state'
import { pickNearestFree } from './dispatch'
import { workPointIdsOf, mayActAt, type QmContext } from './context'
import { clip, groundPeople, L, nameOf, num, obj, placeOf, roleOf, S, str, type Tool } from './base-tools'
import type { ToolResult } from './types'
import { ticketing } from '../platform'

/**
 * What QM may be asked about everything the app holds: people and posts, structure, pay, shifts, invitations and accreditations, firms,
 * contracts, invoices, budgets, restocks, logistics, the programme, decisions, events, and who handles a kind of work. Every tool reads
 * through the same domain functions and the same access rules as the pages, and says exactly what it does not hold.
 */

const SHOWN = 4

/** „A; B; C, și încă 7”: the lines, and how many were left out, said so. */
function listed(ctx: QmContext, lines: string[], total: number): string {
  const more = total - lines.length
  return `${lines.join('; ')}${more > 0 ? L(ctx, `, și încă ${num(more)}`, `, and ${num(more)} more`) : ''}`
}

const ok = (ctx: QmContext, said: string, data: Record<string, unknown>, extra: Partial<ToolResult> = {}): ToolResult => ({ ok: true, data: { said, ...data }, ...extra })
const none = (ctx: QmContext, ro: string, en: string, extra: Partial<ToolResult> = {}): ToolResult => ({ ok: false, data: {}, error: L(ctx, ro, en), nodata: true, ...extra })
const denied = (ctx: QmContext, ro: string, en: string): ToolResult => ({ ok: false, data: {}, error: L(ctx, ro, en), denied: true })

const visible = (ctx: QmContext, p: Post): boolean => isAll(ctx.scope) || ctx.scope.post_ids.has(p.id)
const depName = (ctx: QmContext, id: string | null): string => (id ? (ctx.store.departments.get(id)?.name ?? id) : L(ctx, 'fără departament', 'no department'))
const place = (ctx: QmContext, id: string): string => nameOf(ctx.store, id)
const MONTHS_RO = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** A date said so that no dot breaks the sentence: „12 decembrie 2026”. */
const dmy = (ctx: QmContext, iso: string): string => `${Number(iso.slice(8, 10))} ${(ctx.lang === 'en' ? MONTHS_EN : MONTHS_RO)[Number(iso.slice(5, 7)) - 1] ?? ''} ${iso.slice(0, 4)}`
const hm = (iso: string): string => iso.slice(11, 16)
const lei = (bani: number): string => `${num(Math.round(bani / 100))} lei`

/** A scope for the people pages, made from the scope QM works in: everything, or the people of a head of department or direction. Null for any other post. */
function peopleScopeOf(ctx: QmContext): PeopleScope | null {
  if (isAll(ctx.scope)) return { all: true, by: 'qm', post_id: null, department_ids: new Set(), post_ids: new Set() }
  const me = ctx.scope.post_id ? ctx.store.posts.get(ctx.scope.post_id) : undefined
  if (!me || (me.level !== 'sef_departament' && me.level !== 'director_directie')) return null
  return { all: false, by: `post:${me.id}`, post_id: me.id, department_ids: ctx.scope.department_ids, post_ids: ctx.scope.post_ids }
}

// ---- people and posts ------------------------------------------------------------------------------------------------

function peopleFind(ctx: QmContext, input: Record<string, unknown>): ToolResult {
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
  const name = fold(str(input.name))
  const employer = fold(str(input.employer))
  const titles = role.titles ? new Set(role.titles) : null
  const all = [...ctx.store.posts.values()].filter((p) => visible(ctx, p))
  const hits = all.filter((p) => (!name || fold(p.holder).includes(name) || fold(p.title).includes(name)) && (!role.department_id || p.department_id === role.department_id) && (!titles || titles.has(p.title)) && (!ids || ids.has(p.work_point_id)) && (!employer || fold(p.employer).includes(employer)))
  const label = [role.department_id || role.titles ? role.label : '', where ? L(ctx, `la ${where}`, `at ${where}`) : '', employer ? str(input.employer) : ''].filter(Boolean).join(' ')
  if (hits.length === 0) return none(ctx, `Nu găsesc pe nimeni${label ? ` pentru „${clip(label, 50)}”` : ''} în partea ta.`, `I find nobody${label ? ` for “${clip(label, 50)}”` : ''} in your part.`)
  const sorted = [...hits].sort((a, b) => a.level.localeCompare(b.level) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  const boss = (p: Post): { holder: string; title: string; seen: boolean } | null => {
    const b = p.boss_id ? ctx.store.posts.get(p.boss_id) : undefined
    return b ? { holder: b.holder, title: b.title, seen: visible(ctx, b) } : null
  }
  if (input.ask === 'boss') {
    const groups = new Map<string, { b: NonNullable<ReturnType<typeof boss>>; n: number }>()
    for (const p of hits) {
      const b = boss(p)
      if (!b) continue
      const g = groups.get(`${b.holder}|${b.title}`) ?? { b, n: 0 }
      groups.set(`${b.holder}|${b.title}`, { b, n: g.n + 1 })
    }
    const lines = [...groups.values()].sort((a, c) => c.n - a.n).slice(0, SHOWN).map((g) => (g.b.seen ? `${g.b.holder}, ${g.b.title}` : g.b.title) + L(ctx, ` (pentru ${g.n})`, ` (for ${g.n})`))
    return ok(ctx, L(ctx, `Șefii celor ${num(hits.length)}${label ? ` (${label})` : ''}: ${listed(ctx, lines, groups.size)}.`, `The bosses of the ${num(hits.length)}${label ? ` (${label})` : ''}: ${listed(ctx, lines, groups.size)}.`), { total: hits.length, bosses: lines })
  }
  const line = (p: Post): string => L(ctx, `${p.holder}, ${p.title}, ${depName(ctx, p.department_id)}, la ${place(ctx, p.work_point_id)}, tura ${p.shift}`, `${p.holder}, ${p.title}, ${depName(ctx, p.department_id)}, at ${place(ctx, p.work_point_id)}, shift ${p.shift}`)
  const items = sorted.slice(0, SHOWN)
  return ok(ctx, L(ctx, `${num(hits.length)} ${hits.length === 1 ? 'persoană' : 'persoane'}${label ? ` (${label})` : ''}: ${listed(ctx, items.map(line), hits.length)}. Nume de demo.`, `${num(hits.length)} ${hits.length === 1 ? 'person' : 'people'}${label ? ` (${label})` : ''}: ${listed(ctx, items.map(line), hits.length)}. Demo names.`), { total: hits.length, shown: items.length, items: items.map((p) => ({ holder: p.holder, title: p.title, department: depName(ctx, p.department_id), place: place(ctx, p.work_point_id), shift: p.shift, employer: p.employer, boss: boss(p)?.title ?? null })) })
}

function structureInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const s = ctx.store
  const mine = isAll(ctx.scope) ? [...s.departments.values()] : [...s.departments.values()].filter((d) => ctx.scope.department_ids.has(d.id) || [...s.posts.values()].some((p) => p.department_id === d.id && ctx.scope.post_ids.has(p.id)))
  if (str(input.department) !== '') {
    const role = roleOf(ctx, input.department, undefined)
    if ('result' in role) return role.result
    const d = mine.find((x) => x.id === role.department_id)
    if (!d) return denied(ctx, 'Departamentul acesta nu ține de partea ta din organizație.', 'This department is not in your part of the organisation.')
    const posts = [...s.posts.values()].filter((p) => p.department_id === d.id)
    const head = posts.find((p) => p.level === 'sef_departament')
    const teams = [...s.subdepartments.values()].filter((t) => t.department_id === d.id)
    return ok(ctx, L(ctx, `${d.name}: ${num(posts.length)} posturi în ${num(teams.length)} echipe${head ? `, șef ${visible(ctx, head) ? `${head.holder}, ` : ''}${head.title}` : ''}${d.enabled ? '' : ', oprit'}. Date de demo.`, `${d.name}: ${num(posts.length)} posts in ${num(teams.length)} teams${head ? `, head ${visible(ctx, head) ? `${head.holder}, ` : ''}${head.title}` : ''}${d.enabled ? '' : ', switched off'}. Demo data.`), { department: d.name, posts: posts.length, teams: teams.length, head: head ? (visible(ctx, head) ? head.holder : head.title) : null })
  }
  const posts = [...s.posts.values()].filter((p) => visible(ctx, p))
  const top = mine.slice(0, SHOWN).map((d) => d.name)
  return ok(ctx, L(ctx, `${num(s.directions.size)} direcții, ${num(mine.length)} departamente${isAll(ctx.scope) ? '' : ' în partea ta'}, ${num(posts.length)} posturi. Primele departamente: ${listed(ctx, top, mine.length)}. Date de demo.`, `${num(s.directions.size)} directions, ${num(mine.length)} departments${isAll(ctx.scope) ? '' : ' in your part'}, ${num(posts.length)} posts. The first departments: ${listed(ctx, top, mine.length)}. Demo data.`), { directions: s.directions.size, departments: mine.length, posts: posts.length })
}

function payInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  if (!isAll(ctx.scope)) return denied(ctx, 'Salariile le văd doar organizatorul și proprietarul, în pagina Salarizare. Pot să-ți spun în schimb cine lucrează în partea ta și în ce tură.', 'Pay is seen only by the organiser and the owner, on the Payroll page. I can tell you instead who works in your part and on which shift.')
  const rows = payrollDraft(ctx.store)
  const demo = L(ctx, 'Sume demo, ciornă.', 'Demo figures, a draft.')
  const name = fold(str(input.name))
  const role = roleOf(ctx, input.department, input.role)
  if ('result' in role) return role.result
  const titles = role.titles ? new Set(role.titles) : null
  const sel = rows.filter((r) => (!name || fold(r.holder).includes(name)) && (!role.department_id || r.department_id === role.department_id) && (!titles || titles.has(r.title)))
  if (sel.length === 0) return none(ctx, 'Nu găsesc pe nimeni cu criteriul acela în salarizare.', 'I find nobody with that criterion in the payroll.')
  const rate = (b: number): string => `${formatLei(b)}`
  if (name || sel.length <= 3) {
    const lines = sel.map((r) => L(ctx, `${r.holder}, ${r.title}: ${rate(r.rate)} pe oră, ${num(r.hours)} ore în ${num(r.days)} zile, total ${formatLei(r.total)}`, `${r.holder}, ${r.title}: ${rate(r.rate)} an hour, ${num(r.hours)} hours over ${num(r.days)} days, total ${formatLei(r.total)}`))
    // the pay of named people is personal data: the log marks the answer
    return ok(ctx, `${demo} ${lines.join('; ')}.`, { demo: true, items: sel.map((r) => ({ holder: r.holder, title: r.title, rate: r.rate, total: r.total })) }, { personal: true })
  }
  if (role.department_id || titles) {
    const total = sel.reduce((n, r) => n + r.total, 0)
    return ok(ctx, L(ctx, `${demo} ${role.label}: ${num(sel.length)} posturi, de la ${rate(Math.min(...sel.map((r) => r.rate)))} la ${rate(Math.max(...sel.map((r) => r.rate)))} pe oră, total pe 5 zile ${formatLei(total)}.`, `${demo} ${role.label}: ${num(sel.length)} posts, from ${rate(Math.min(...sel.map((r) => r.rate)))} to ${rate(Math.max(...sel.map((r) => r.rate)))} an hour, total over 5 days ${formatLei(total)}.`), { demo: true, people: sel.length, total })
  }
  const total = rows.reduce((n, r) => n + r.total, 0)
  const scale = Object.entries(DEMO_RATES).map(([l, v]) => `${LEVEL_LABEL[l as keyof typeof LEVEL_LABEL]} ${formatLei(v)}`)
  const top = totalsByDepartment(rows).slice(0, 2).map((t) => `${t.name} ${formatLei(t.total)}`)
  return ok(ctx, L(ctx, `${demo} Tarifele pe oră pe nivel: ${scale.join(', ')}; tura de noapte cu ${NIGHT_SUPPLEMENT_PERCENT}% mai mult. Total pe 5 zile pentru ${num(rows.length)} posturi: ${formatLei(total)}. Cele mai mari: ${top.join(', ')}.`, `${demo} Hourly rates by level: ${scale.join(', ')}; the night shift pays ${NIGHT_SUPPLEMENT_PERCENT}% more. Total over 5 days for ${num(rows.length)} posts: ${formatLei(total)}. Largest: ${top.join(', ')}.`), { demo: true, posts: rows.length, total, rates: DEMO_RATES })
}

function shiftsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const ground = groundPeople(ctx)
  const role = roleOf(ctx, input.department, input.role)
  if ('result' in role) return role.result
  const sel = ground.filter((g) => !role.department_id || g.post.department_id === role.department_id)
  const sched = Object.values(SHIFT_LABEL).slice(0, 3).join('; ')
  const checks = terenState(ctx.store).presence
  const cutoff = ctx.now.getTime() - 60 * 60_000
  const checked = [...ctx.store.posts.values()].filter((p) => visible(ctx, p) && checks[p.id]?.checkin && Date.parse(checks[p.id].checkin as string) >= cutoff)
  const last = checked.sort((a, b) => (checks[b.id].checkin as string).localeCompare(checks[a.id].checkin as string))[0]
  return ok(ctx, L(ctx, `${sched}. Acum sunt de tură ${num(sel.length)} oameni${role.department_id ? ` din ${role.label}` : ''}. „Sunt la post” în ultima oră: ${num(checked.length)}${last ? `, ultimul ${last.holder} la ${hm(checks[last.id].checkin as string)}` : ''}.`, `${sched}. Now ${num(sel.length)} people are on shift${role.department_id ? ` from ${role.label}` : ''}. “At my post” in the last hour: ${num(checked.length)}${last ? `, the last ${last.holder} at ${hm(checks[last.id].checkin as string)}` : ''}.`), { on_shift: sel.length, checked_in_last_hour: checked.length })
}

function peopleAdmin(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const scope = peopleScopeOf(ctx)
  if (!scope) return denied(ctx, 'Invitațiile și acreditările le văd organizatorul, proprietarul și șefii de departament, în partea lor.', 'Invitations and accreditations are seen by the organiser, the owner and department heads, in their part.')
  const state = oameniState(ctx.store)
  const what = str(input.what)
  if (what === 'accreditations') {
    const rows = accreditationRows(ctx.store, scope, ctx.now)
    if (rows.length === 0) return none(ctx, 'Nu e nicio acreditare emisă în partea ta.', 'No accreditation has been issued in your part.')
    const by = new Map<string, number>()
    for (const r of rows) by.set(r.state, (by.get(r.state) ?? 0) + 1)
    const words: Record<string, string> = { activa: 'active', retrasa: 'retrase', expirata: 'expirate', inca_nevalabila: 'încă nevalabile' }
    const en: Record<string, string> = { activa: 'active', retrasa: 'withdrawn', expirata: 'expired', inca_nevalabila: 'not yet valid' }
    const parts = [...by.entries()].map(([k, v]) => `${num(v)} ${(ctx.lang === 'en' ? en : words)[k] ?? k}`)
    const newest = rows.slice(0, 2).map((r) => `${r.person}, ${r.post}`)
    return ok(ctx, L(ctx, `${num(rows.length)} acreditări: ${parts.join(', ')}. Cele mai noi: ${newest.join('; ')}.`, `${num(rows.length)} accreditations: ${parts.join(', ')}. The newest: ${newest.join('; ')}.`), { total: rows.length })
  }
  const inv = invitationRows(ctx.store, scope, ctx.now)
  const by = new Map<string, number>()
  for (const r of inv) by.set(r.state, (by.get(r.state) ?? 0) + 1)
  const roWord: Record<string, string> = { trimisa: 'trimise', acceptata: 'acceptate', expirata: 'expirate', revocata: 'retrase' }
  const enWord: Record<string, string> = { trimisa: 'sent', acceptata: 'accepted', expirata: 'expired', revocata: 'withdrawn' }
  const parts = [...by.entries()].map(([k, v]) => `${num(v)} ${(ctx.lang === 'en' ? enWord : roWord)[k] ?? k}`)
  const people = state.people.filter((p) => scope.all || (p.post_id && scope.post_ids.has(p.post_id)) || (p.department_id && scope.department_ids.has(p.department_id)))
  return ok(ctx, L(ctx, `${num(people.length)} persoane aduse de organizator, ${num(inv.length)} invitații${parts.length ? `: ${parts.join(', ')}` : ''}.`, `${num(people.length)} people brought in by the organiser, ${num(inv.length)} invitations${parts.length ? `: ${parts.join(', ')}` : ''}.`), { people: people.length, invitations: inv.length })
}

// ---- firms, contracts, invoices, budgets -----------------------------------------------------------------------------

function accountsView(ctx: QmContext): ReturnType<typeof finViewOf> | ToolResult {
  const view = finViewOf(ctx.scope)
  if (!view.all && view.departments.size === 0) return denied(ctx, 'Firmele, contractele și facturile nu țin de partea ta din organizație.', 'The firms, contracts and invoices are not in your part of the organisation.')
  return view
}
const isDenied = (v: unknown): v is ToolResult => typeof v === 'object' && v !== null && 'ok' in v

function firmsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const view = accountsView(ctx)
  if (isDenied(view)) return view
  const name = fold(str(input.name))
  const kind = fold(str(input.kind))
  const rows = firmRows(ctx.store, view).filter((r) => (!name || fold(r.firm.name).includes(name)) && (!kind || fold(FIRM_KIND_LABEL[r.firm.kind]).includes(kind) || r.firm.kind.includes(kind)))
  if (rows.length === 0) return none(ctx, 'Nu găsesc nicio firmă cu criteriul acela.', 'I find no firm with that criterion.')
  const line = (r: (typeof rows)[number]): string => L(ctx, `${r.firm.name} (${FIRM_KIND_LABEL[r.firm.kind]}, ${r.contracts} contracte, ${num(r.people)} oameni)`, `${r.firm.name} (${FIRM_KIND_LABEL[r.firm.kind]}, ${r.contracts} contracts, ${num(r.people)} people)`)
  const items = rows.slice(0, SHOWN)
  return ok(ctx, L(ctx, `${num(rows.length)} firme: ${listed(ctx, items.map(line), rows.length)}. Firme de demo.`, `${num(rows.length)} firms: ${listed(ctx, items.map(line), rows.length)}. Demo firms.`), { total: rows.length, items: items.map((r) => ({ firm: r.firm.name, kind: r.firm.kind, contracts: r.contracts })) })
}

const SIGNED = new Set(['semnat', 'in_derulare', 'incheiat'])

/** How many contracts „contracts” reads out: the offer for the rest says this number. */
export const CONTRACTS_READ_OUT = 2

function contractsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const view = accountsView(ctx)
  if (isDenied(view)) return view
  const today = dayOf(financeNow(ctx.store, ctx.now))
  const name = fold(str(input.firm))
  const status = str(input.status)
  const monthEnd = dayOf(new Date(Date.parse(`${today}T00:00:00Z`) + 31 * 86_400_000))
  let rows = contractRows(ctx.store, view).filter((r) => !name || fold(r.firm).includes(name) || fold(r.contract.subject).includes(name))
  const all = rows
  if (status === 'signed') rows = rows.filter((r) => SIGNED.has(r.contract.status))
  else if (status === 'unsigned') rows = rows.filter((r) => !SIGNED.has(r.contract.status))
  if (str(input.expiring) === 'month') rows = rows.filter((r) => r.contract.end >= today && r.contract.end <= monthEnd)
  const by = (s: string): number => all.filter((r) => r.contract.status === s).length
  if (rows.length === 0) return none(ctx, str(input.expiring) === 'month' ? 'Niciun contract nu expiră în următoarea lună.' : 'Nu găsesc niciun contract cu criteriul acela.', str(input.expiring) === 'month' ? 'No contract expires in the next month.' : 'I find no contract with that criterion.')
  const oneFirm = name !== '' && new Set(rows.map((r) => r.firm)).size === 1
  const line = (r: (typeof rows)[number]): string => {
    const c = contractRecord(ctx.store, r.contract)
    const label = CONTRACT_STATUS_LABEL[c.status]
    const signed = c.signed_at ? L(ctx, `semnat ${dmy(ctx, c.signed_at)} de ${c.org_signatory_name} și ${c.firm_signatory_name}`, `signed ${dmy(ctx, c.signed_at)} by ${c.org_signatory_name} and ${c.firm_signatory_name}`) : L(ctx, 'nesemnat încă', 'not signed yet')
    return L(ctx, `${c.number}, ${oneFirm ? '' : `${r.firm}, `}${c.subject}, ${label}, ${signed}, ${dmy(ctx, c.start)} până la ${dmy(ctx, c.end)}, ${lei(c.value)}`, `${c.number}, ${oneFirm ? '' : `${r.firm}, `}${c.subject}, ${label}, ${signed}, ${dmy(ctx, c.start)} to ${dmy(ctx, c.end)}, ${lei(c.value)}`)
  }
  const items = rows.slice(0, CONTRACTS_READ_OUT)
  const firmOf = oneFirm ? rows[0].firm : ''
  const head = L(ctx, `${num(rows.length)} contracte${firmOf ? ` cu ${firmOf}` : ''} (din ${num(all.length)}; ${num(by('semnat') + by('in_derulare') + by('incheiat'))} semnate, ${num(by('ciorna'))} ciorne)`, `${num(rows.length)} contracts${firmOf ? ` with ${firmOf}` : ''} (of ${num(all.length)}; ${num(by('semnat') + by('in_derulare') + by('incheiat'))} signed, ${num(by('ciorna'))} drafts)`)
  // the offer for the rest says how many are read out, how many are not, and what to ask: a number or a subject is answered by the record tool, the filters by this one
  const rest = rows.length - items.length
  const offer = rest > 0 ? L(ctx, ` Citesc primele ${num(items.length)}; celelalte ${num(rest)} nu le citesc. Spune-mi numărul sau obiectul unuia, sau cere doar cele semnate, nesemnate sau care expiră luna asta.`, ` I read out the first ${num(items.length)}; the other ${num(rest)} I do not read out. Give me the number or the subject of one, or ask only for the signed, the unsigned or those that expire this month.`) : ''
  const terms = items[0]?.contract.terms.slice(0, 1).map((t) => `${t.label} (${dmy(ctx, t.due)})`) ?? []
  const clauses = terms.length ? L(ctx, ` Clauză la primul: ${terms.join(', ')}.`, ` Clause of the first: ${terms.join(', ')}.`) : ''
  const note = L(ctx, ' Sume demo.', ' Demo amounts.')
  return ok(ctx, `${head}: ${items.map(line).join('; ')}.${offer}${clauses}${note}`, { total: rows.length, of: all.length, signed: by('semnat') + by('in_derulare') + by('incheiat'), drafts: by('ciorna'), items: items.map((r) => ({ number: contractNumber(r.contract), firm: r.firm, subject: r.contract.subject, status: r.contract.status, signed_at: signedAt(r.contract), start: r.contract.start, end: r.contract.end })) })
}

function invoicesInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const view = accountsView(ctx)
  if (isDenied(view)) return view
  const at = financeNow(ctx.store, ctx.now)
  const name = fold(str(input.firm))
  const rows = invoiceRows(ctx.store, view, at).filter((r) => !name || fold(r.firm).includes(name))
  if (rows.length === 0) return none(ctx, 'Nu găsesc nicio factură cu criteriul acela.', 'I find no invoice with that criterion.')
  const count = (s: string): number => rows.filter((r) => r.status === s).length
  const late = rows.filter((r) => r.status === 'restanta')
  const worst = late[0]
  return ok(ctx, L(ctx, `${num(rows.length)} facturi: ${num(count('platita'))} plătite, ${num(count('aprobata'))} aprobate, ${num(count('emisa'))} emise, ${num(late.length)} restante${worst ? `; cea mai veche ${worst.firm}, ${num(worst.days_late)} zile întârziere, ${lei(worst.invoice.amount)}` : ''}. Sume de demo.`, `${num(rows.length)} invoices: ${num(count('platita'))} paid, ${num(count('aprobata'))} approved, ${num(count('emisa'))} issued, ${num(late.length)} overdue${worst ? `; the oldest ${worst.firm}, ${num(worst.days_late)} days late, ${lei(worst.invoice.amount)}` : ''}. Demo amounts.`), { total: rows.length, overdue: late.length })
}

function budgetsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const view = accountsView(ctx)
  if (isDenied(view)) return view
  const dep = str(input.department) !== '' ? roleOf(ctx, input.department, undefined) : null
  if (dep && 'result' in dep) return dep.result
  const rows = budgetRows(ctx.store, view).filter((b) => !dep?.department_id || b.department_id === dep.department_id)
  if (rows.length === 0) return none(ctx, 'Nu am niciun buget în partea ta.', 'There is no budget in your part.')
  const over = rows.filter((b) => b.over)
  const allocated = rows.reduce((sum,b)=>sum+b.allocated,0)
  const committed = rows.reduce((sum,b)=>sum+b.committed,0)
  const balance = rows.reduce((sum,b)=>sum+b.left,0)
  const first = rows.slice(0, 3).map((b) => L(ctx, `${b.department}: alocat ${lei(b.allocated)}, angajat ${lei(b.committed)}, rămas ${lei(b.left)}`, `${b.department}: allocated ${lei(b.allocated)}, committed ${lei(b.committed)}, left ${lei(b.left)}`))
  return ok(ctx, L(ctx, `${num(rows.length)} bugete, ${num(over.length)} depășite. Total alocat ${lei(allocated)}, angajat ${lei(committed)}, rămas ${lei(balance)}. ${listed(ctx, first, rows.length)}. Sume de demo.`, `${num(rows.length)} budgets, ${num(over.length)} over. Total allocated ${lei(allocated)}, committed ${lei(committed)}, left ${lei(balance)}. ${listed(ctx, first, rows.length)}. Demo amounts.`), { total: rows.length, over: over.length, allocated, committed, balance })
}

// ---- restocks, logistics, programme, decisions, events ---------------------------------------------------------------

function restockInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  let ids: Set<string> | null = null
  let where = ''
  if (str(input.place) !== '') {
    const p = placeOf(ctx, input.place)
    if ('result' in p) return p.result
    if (!mayActAt(ctx, p.place.id)) return denied(ctx, `${p.place.name} nu ține de partea ta.`, `${p.place.name} is not in your part.`)
    ids = new Set([p.place.id])
    where = p.place.name
  }
  const reqs = [...ctx.store.stockRequests.values()].filter((r) => (ids ? ids.has(r.work_point_id) : mayActAt(ctx, r.work_point_id))).sort((a, b) => b.requested_at.localeCompare(a.requested_at))
  const moves = [...ctx.store.stockMoves.values()].filter((m) => m.kind === 'livrare' && (ids ? ids.has(m.work_point_id) : mayActAt(ctx, m.work_point_id)))
  const nowIso = ctx.now.toISOString()
  const delivered = moves.filter((m) => m.at <= nowIso).sort((a, b) => b.at.localeCompare(a.at))[0]
  const upcoming = moves.filter((m) => m.at > nowIso).sort((a, b) => a.at.localeCompare(b.at))[0]
  const who = (id: string | null): string => {
    const p = id ? ctx.store.posts.get(id) : undefined
    return !p ? '' : visible(ctx, p) ? `${p.holder}, ${p.title}` : p.title
  }
  const lastReq = reqs[0]
  if (!lastReq && !delivered) return none(ctx, `${where ? `La ${where} nu` : 'Nu'} am nicio cerere de marfă și nicio livrare înregistrată.`, `${where ? `At ${where} there is` : 'There is'} no stock request and no delivery on record.`, { focus: where && ids ? { id: [...ids][0] } : undefined })
  const parts: string[] = []
  if (delivered) {
    const req = delivered.request_id ? ctx.store.stockRequests.get(delivered.request_id) : undefined
    parts.push(L(ctx, `Ultima livrare${where ? ` la ${where}` : ` la ${place(ctx, delivered.work_point_id)}`}: ${dmy(ctx, delivered.at)} la ${hm(delivered.at)}${req ? `, cerută de ${who(req.requested_by_post_id)}, aprobată de ${who(req.decided_by_post_id)}` : ''}`, `Last delivery${where ? ` at ${where}` : ` at ${place(ctx, delivered.work_point_id)}`}: ${dmy(ctx, delivered.at)} at ${hm(delivered.at)}${req ? `, asked by ${who(req.requested_by_post_id)}, approved by ${who(req.decided_by_post_id)}` : ''}`))
  } else parts.push(L(ctx, 'Nicio livrare nu a ajuns încă', 'No delivery has arrived yet'))
  if (upcoming) parts.push(L(ctx, `urmează o livrare la ${dmy(ctx, upcoming.at)}, ${hm(upcoming.at)}`, `a delivery is due on ${dmy(ctx, upcoming.at)} at ${hm(upcoming.at)}`))
  if (lastReq) parts.push(L(ctx, `ultima cerere: ${dmy(ctx, lastReq.requested_at)}, ${lastReq.status === 'ceruta' ? 'așteaptă aprobare' : lastReq.status === 'aprobata' ? 'aprobată' : 'refuzată'}, cerută de ${who(lastReq.requested_by_post_id)}`, `last request: ${dmy(ctx, lastReq.requested_at)}, ${lastReq.status === 'ceruta' ? 'waiting for approval' : lastReq.status === 'aprobata' ? 'approved' : 'refused'}, asked by ${who(lastReq.requested_by_post_id)}`))
  parts.push(L(ctx, `${num(reqs.length)} cereri în total`, `${num(reqs.length)} requests in all`))
  return ok(ctx, `${parts.join('; ')}.`, { requests: reqs.length, delivered: delivered ? delivered.at : null }, ids ? { focus: { id: [...ids][0] } } : {})
}

function logisticsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  if (!isAll(ctx.scope)) return denied(ctx, 'Logistica o văd organizatorul și proprietarul.', 'Logistics is seen by the organiser and the owner.')
  const s = ctx.store
  const what = str(input.what)
  if (what === 'suppliers') {
    const l = [...s.suppliers.values()].map((x) => `${x.name} (${x.kind})`)
    return ok(ctx, L(ctx, `${num(l.length)} furnizori: ${listed(ctx, l.slice(0, SHOWN), l.length)}. Demo.`, `${num(l.length)} suppliers: ${listed(ctx, l.slice(0, SHOWN), l.length)}. Demo.`), { total: l.length })
  }
  if (what === 'tasks') {
    const open = [...s.tasks.values()].filter((t) => t.status === 'de_facut')
    return ok(ctx, L(ctx, `${num(open.length)} sarcini deschise din ${num(s.tasks.size)}${open[0] ? `; prima: ${open[0].title}, până la ${dmy(ctx, open[0].due_at)}` : ''}.`, `${num(open.length)} open tasks of ${num(s.tasks.size)}${open[0] ? `; the first: ${open[0].title}, due ${dmy(ctx, open[0].due_at)}` : ''}.`), { open: open.length })
  }
  const l = [...s.transports.values()].sort((a, b) => a.departs_at.localeCompare(b.departs_at))
  return ok(ctx, L(ctx, `${num(l.length)} transporturi${l[0] ? `; primul: ${l[0].label}, din ${l[0].from}, pleacă ${dmy(ctx, l[0].departs_at)} la ${hm(l[0].departs_at)}` : ''}. Demo.`, `${num(l.length)} transports${l[0] ? `; the first: ${l[0].label}, from ${l[0].from}, leaves ${dmy(ctx, l[0].departs_at)} at ${hm(l[0].departs_at)}` : ''}. Demo.`), { total: l.length })
}

function programmeInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const acts = programmeActs(ctx.store)
  const artist = fold(str(input.artist))
  let stageId: string | null = null
  if (str(input.stage) !== '') {
    const p = placeOf(ctx, input.stage)
    if ('result' in p) return p.result
    stageId = p.place.id
  }
  const sel = acts.filter((a) => (!artist || fold(a.artist).includes(artist)) && (!stageId || a.stage_id === stageId))
  if (sel.length === 0) return none(ctx, 'Nu găsesc niciun act cu criteriul acela în programul de presă.', 'I find no act with that criterion in the press programme.')
  const items = sel.slice(0, 3).map((a) => L(ctx, `${a.artist}, ${a.stage_label}, ${dmy(ctx, a.day)} la ${a.start}`, `${a.artist}, ${a.stage_label}, ${dmy(ctx, a.day)} at ${a.start}`))
  return ok(ctx, L(ctx, `${num(sel.length)} acte: ${listed(ctx, items, sel.length)}. Programul vine din presă.`, `${num(sel.length)} acts: ${listed(ctx, items, sel.length)}. The programme comes from the press.`), { total: sel.length })
}

function decisionsInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const sel = decisionsOf(ctx.store, { limit: 300 }).filter((d) => isAll(ctx.scope) || ctx.scope.post_ids.has(d.proposed_by_post_id) || (d.decided_by_post_id !== null && ctx.scope.post_ids.has(d.decided_by_post_id)) || ctx.scope.work_point_ids.has(d.where_work_point_id))
  const q = fold(str(input.about))
  const rows = sel.filter((d) => !q || fold(d.what).includes(q))
  if (rows.length === 0) return none(ctx, 'Nu e nicio decizie în partea ta cu criteriul acela.', 'There is no decision in your part with that criterion.')
  const line = (d: (typeof rows)[number]): string => {
    const by = d.decided_by_post_id ? ctx.store.posts.get(d.decided_by_post_id) : undefined
    return `${clip(d.what, 70)} (${by ? `${visible(ctx, by) ? by.holder : by.title}, ` : ''}${dmy(ctx, d.created_at)})`
  }
  return ok(ctx, L(ctx, `${num(rows.length)} decizii; cele mai noi: ${listed(ctx, rows.slice(0, 3).map(line), rows.length)}.`, `${num(rows.length)} decisions; the newest: ${listed(ctx, rows.slice(0, 3).map(line), rows.length)}.`), { total: rows.length })
}

function eventsInfo(ctx: QmContext): ToolResult {
  const ev = newestFirst(operationalJournal(ctx.store)).filter((e) => {
    if (isAll(ctx.scope)) return true
    const ids = (e.data as { work_point_ids?: string[] }).work_point_ids ?? []
    return ids.some((i) => ctx.scope.work_point_ids.has(i)) || (e.actor !== null && ctx.scope.post_ids.has(e.actor))
  })
  if (ev.length === 0) return none(ctx, 'Nu e niciun eveniment în jurnal în partea ta.', 'There is no event in the journal in your part.')
  const items = ev.slice(0, 3).map((e) => `${typeof (e.data as { label?: unknown }).label === 'string' ? clip((e.data as { label: string }).label, 80) : e.type}, ${dmy(ctx, e.at)} ${hm(e.at)}`)
  return ok(ctx, L(ctx, `Ultimele evenimente: ${items.join('; ')}.`, `Latest events: ${items.join('; ')}.`), { total: ev.length })
}

/** „Cine se ocupă de lumini la scena X”: the brain routes a kind of work to its department, its head, the people there and the nearest free ones. */
function whoHandles(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const topic = str(input.topic)
  const route = routeTopic(ctx.store, topic)
  if (!route) return none(ctx, `Nu știu cărui departament îi ține „${clip(topic, 40)}”.`, `I don't know which department “${clip(topic, 40)}” belongs to.`)
  let at: { id: string; name: string } | null = null
  if (str(input.place) !== '') {
    const p = placeOf(ctx, input.place)
    if ('result' in p) return p.result
    // a place that is not the session's own is not described
    if (!mayActAt(ctx, p.place.id)) return denied(ctx, `${p.place.name} nu ține de partea ta, așa că nu-ți spun cine lucrează acolo.`, `${p.place.name} is not in your part, so I am not telling you who works there.`)
    at = { id: p.place.id, name: p.place.name }
  }
  void brainOf(ctx.store)
  // names only for posts the session may see; for the others, a count and the title
  const seen = (id: string): boolean => isAll(ctx.scope) || ctx.scope.post_ids.has(id)
  const posts = [...ctx.store.posts.values()].filter((p) => p.department_id === route.department_id)
  const there = (at ? posts.filter((p) => workPointIdsOf(ctx.store, at!.id).includes(p.work_point_id)) : posts).filter((p) => seen(p.id))
  const hiddenThere = (at ? posts.filter((p) => workPointIdsOf(ctx.store, at!.id).includes(p.work_point_id)) : posts).length - there.length
  const head = route.head
  const ground = peopleOnGround(ctx.store, controlClock(ctx.store, ctx.now), { real_now: ctx.now }).filter((g) => g.post.department_id === route.department_id)
  const away = deployedPosts(ctx.store, ctx.now)
  const target = at ? workPointIdsOf(ctx.store, at.id)[0] : undefined
  const free = target ? pickNearestFree({ people: ground.map((g) => ({ post_id: g.post.id, department_id: g.post.department_id, title: g.post.title, level: g.post.level, at_work_point_id: g.work_point_id })), busy: new Set(away.keys()), target_id: target, count: 2, department_id: route.department_id, distance: ctx.distance }).chosen : []
  const names = there.slice(0, 3).map((p) => `${p.holder}, ${p.title}`)
  const freeText = free.map((f) => (seen(f.post_id) ? (ctx.store.posts.get(f.post_id)?.holder ?? f.title) : f.title))
  const headText = head ? (seen(head.id) ? `${head.holder}, ${head.title}` : head.title) : L(ctx, 'fără șef numit', 'no named head')
  const more = hiddenThere > 0 ? L(ctx, ` Alți ${num(hiddenThere)} nu țin de partea ta.`, ` ${num(hiddenThere)} others are not in your part.`) : ''
  return ok(
    ctx,
    L(ctx, `${route.department}${at ? ` la ${at.name}` : ''}: șef ${headText}. ${there.length > 0 ? `Oamenii de acolo: ${listed(ctx, names, there.length)}.` : ''}${more} ${num(ground.length)} sunt de tură acum${freeText.length ? `; cei mai apropiați liberi: ${freeText.join(', ')}` : ''}.`, `${route.department}${at ? ` at ${at.name}` : ''}: head ${headText}. ${there.length > 0 ? `The people there: ${listed(ctx, names, there.length)}.` : ''}${more} ${num(ground.length)} are on shift now${freeText.length ? `; the nearest free: ${freeText.join(', ')}` : ''}.`),
    { department: route.department, head: head ? (seen(head.id) ? head.holder : head.title) : null, on_shift: ground.length },
    at ? { focus: { id: at.id } } : {},
  )
}

// ---- the rest of the app, as counts ----------------------------------------------------------------------------------

function areaInfo(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const s = ctx.store
  const area = str(input.area)
  if (area === 'sales') {
    if (!moneyScope(ctx.scope)) return denied(ctx, 'Vânzările de bilete le văd organizatorul, proprietarul și șefii financiari.', 'Ticket sales are seen by the organiser, the owner and the finance heads.')
    const v = revenueView(s, ctx.now)
    return ok(ctx, L(ctx, `Bilete: ${num(v.tickets.orders)} comenzi, ${formatLei(v.tickets.total)}${v.tickets.average !== null ? `, medie ${formatLei(v.tickets.average)}` : ''}; ${num(ticketing(s).ticketCount())} bilete emise, ${num(ticketing(s).productCount())} produse în magazin. Cifre ${v.label}.`, `Tickets: ${num(v.tickets.orders)} orders, ${formatLei(v.tickets.total)}${v.tickets.average !== null ? `, average ${formatLei(v.tickets.average)}` : ''}; ${num(ticketing(s).ticketCount())} tickets issued, ${num(ticketing(s).productCount())} products in the shop. Figures are ${v.label}.`), { orders: v.tickets.orders })
  }
  if (!isAll(ctx.scope)) return denied(ctx, 'Zona asta o văd organizatorul și proprietarul.', 'This area is seen by the organiser and the owner.')
  if (area === 'legal') return ok(ctx, L(ctx, `Juridic: ${num(s.documents.size)} documente, ${num(s.rules.size)} reguli confirmate. Demo.`, `Legal: ${num(s.documents.size)} documents, ${num(s.rules.size)} confirmed rules. Demo.`), { documents: s.documents.size })
  if (area === 'support') {
    const open = [...s.cases.values()].filter((c) => c.status === 'open').length
    return ok(ctx, L(ctx, `Suport: ${num(s.cases.size)} cazuri, ${num(open)} deschise, ${num(s.cases.size - open)} închise.`, `Support: ${num(s.cases.size)} cases, ${num(open)} open, ${num(s.cases.size - open)} closed.`), { cases: s.cases.size })
  }
  if (area === 'antifraud') {
    const l = getLaunch(s)
    const blocked = [...s.attempts.values()].filter((a) => a.decision !== 'trece').length
    return ok(ctx, L(ctx, `Anti-fraudă: lansarea ${l.active ? 'e pornită' : 'e oprită'}, ${num(s.queue.size)} sesiuni în coadă, ${num(s.attempts.size)} încercări notate, ${num(blocked)} oprite sau verificate. Demo.`, `Anti-fraud: the launch is ${l.active ? 'on' : 'off'}, ${num(s.queue.size)} sessions in the queue, ${num(s.attempts.size)} attempts scored, ${num(blocked)} stopped or checked. Demo.`), { attempts: s.attempts.size })
  }
  if (area === 'clips') {
    const c = listCampaigns(s)
    return ok(ctx, L(ctx, `Clipuri: ${num(c.length)} campanii, ${num(s.clips.size)} clipuri, ${num(s.participants.size)} participanți; Bucla: ${num(s.buclaLinks.size)} linkuri urmărite, ${num(s.buclaOpens.size)} deschideri. Demo.`, `Clips: ${num(c.length)} campaigns, ${num(s.clips.size)} clips, ${num(s.participants.size)} participants; Loop: ${num(s.buclaLinks.size)} tracked links, ${num(s.buclaOpens.size)} opens. Demo.`), { clips: s.clips.size })
  }
  if (area === 'frontrow') {
    const by = new Map<string, number>()
    for (const [k] of s.frontrow.entries()) by.set(k.split(':')[0], (by.get(k.split(':')[0]) ?? 0) + 1)
    const n = (k: string) => num(by.get(k) ?? 0)
    return ok(
      ctx,
      L(
        ctx,
        `Frontrow: ${n('fan')} fani, ${n('mission')} misiuni, ${n('submission')} trimiteri; în feed ${n('feedpost')} postări ale artiștilor (linkuri spre TikTok, Instagram, YouTube) și ${n('reply')} răspunsuri confirmate, 5 puncte pe postare, cel mult 10 postări pe zi; se verifică doar răspunsul, iar verificarea și legarea contului sunt simulate în demo. Demo.`,
        `Frontrow: ${n('fan')} fans, ${n('mission')} missions, ${n('submission')} submissions; in the feed ${n('feedpost')} artist posts (links to TikTok, Instagram, YouTube) and ${n('reply')} confirmed replies, 5 points a post, at most 10 posts a day; only the reply is checked, and the check and the account link are simulated in the demo. Demo.`,
      ),
      {},
    )
  }
  return none(ctx, 'Nu știu zona aceea.', 'I do not know that area.')
}

const FILTER = { department: S('A department or role as said.'), role: S('A role title.') }

export const KNOW_TOOLS: Tool[] = [
  { name: 'operations_overview', description: 'Total stock by unit or product, lowest stock or longest queue within authorised locations.', input_schema: obj({ metric: { type:'string', enum:['stock','lowest','queue'] }, kind: { type:'string', enum:['bar','stand','gate'] }, product: S('Product name'), place: S('Exact work point id') }, ['metric']), run: overview },
  { name: 'people_find', description: 'People (names, posts) by name, department, role, place or employer; with ask=boss it gives their bosses. Demo names. Cut to what the session may see; says how many more there are.', input_schema: obj({ name: S('A name or part of it.'), ...FILTER, place: S('A place.'), employer: S('The employing firm.'), ask: { type: 'string', enum: ['list', 'boss'] } }), run: peopleFind },
  { name: 'structure_info', description: 'The structure: directions, departments, teams, posts; or one department with its head.', input_schema: obj({ department: S('One department.') }), run: structureInfo },
  { name: 'pay_info', description: 'Demo pay: hourly rates by level, one person, a department or the total. Only the owner and the organiser; always demo.', input_schema: obj({ name: S('A person.'), ...FILTER }), run: payInfo },
  { name: 'shifts_info', description: 'The shifts, how many are on shift now, and who gave “at my post” lately.', input_schema: obj({ ...FILTER }), run: shiftsInfo },
  { name: 'people_admin', description: 'Invitations (what=invitations) or accreditations (what=accreditations) in the part the session sees.', input_schema: obj({ what: { type: 'string', enum: ['invitations', 'accreditations'] } }), run: peopleAdmin },
  { name: 'firms_info', description: 'The contractor firms: names, kinds, contracts, people. Demo firms.', input_schema: obj({ name: S('A firm.'), kind: S('A kind: security, cleaning, catering, technical, medical, transport.') }), run: firmsInfo },
  { name: 'contracts_info', description: 'Contracts with their status, period, value and clauses; status=signed or unsigned; expiring=month for the ones that end within a month. Demo.', input_schema: obj({ firm: S('A firm or a subject.'), status: { type: 'string', enum: ['signed', 'unsigned'] }, expiring: { type: 'string', enum: ['month'] } }), run: contractsInfo },
  { name: 'invoices_info', description: 'Invoices by status, the overdue ones and the oldest. Demo.', input_schema: obj({ firm: S('A firm.') }), run: invoicesInfo },
  { name: 'budgets_info', description: 'Budgets by department: allocated, committed, left. Demo.', input_schema: obj({ department: S('A department.') }), run: budgetsInfo },
  { name: 'restock_info', description: 'Whether stock was resupplied: the last delivery with its date, who asked and who approved, pending requests; for a place or for everything the session sees.', input_schema: obj({ place: S('A bar or a stand.') }), run: restockInfo },
  { name: 'logistics_info', description: 'Transports, suppliers or open tasks (what=transports, suppliers, tasks). Organiser and owner only.', input_schema: obj({ what: { type: 'string', enum: ['transports', 'suppliers', 'tasks'] } }), run: logisticsInfo },
  { name: 'programme_info', description: 'When and where an artist plays, or the acts at a stage, from the press programme.', input_schema: obj({ artist: S('An artist.'), stage: S('A stage.') }), run: programmeInfo },
  { name: 'decisions_info', description: 'The recorded decisions (who decided, when), about a subject when given.', input_schema: obj({ about: S('A word in the decision.') }), run: decisionsInfo },
  { name: 'events_info', description: 'The latest events of the journal (“Ultimele evenimente”).', input_schema: obj({}), run: (ctx) => eventsInfo(ctx) },
  { name: 'who_handles', description: 'Who handles a kind of work (lights, sound, security, medical, cleaning, stock supply...), optionally at a place: the department, its head, the people there, the number on shift and the nearest free ones.', input_schema: obj({ topic: S('The kind of work as said.'), place: S('A place or a stage, optional.') }, ['topic']), run: whoHandles },
  { name: 'area_info', description: 'Counts for other areas of the app: sales (tickets, orders), legal, support, antifraud, clips (and Bucla), frontrow.', input_schema: obj({ area: { type: 'string', enum: ['sales', 'legal', 'support', 'antifraud', 'clips', 'frontrow'] } }, ['area']), run: areaInfo },
]

