import { deployedPosts } from '../../control/deployments'
import { issuesAt } from '../../control/issues'
import { controlClock } from '../../control/state'
import { isOpenStatus } from '../../mesaje/types'
import type { Store } from '../../store'
import { isActive } from '../duty'
import { isOn } from '../synthetic'
import type { Department, Direction, Post, SubDepartment, WorkPoint } from '../types'

/** Something that still points at what would be deleted. */
export interface Blocker {
  code: string
  message: string
}

/** What a deletion would remove. */
export interface DeletionSet {
  posts: Post[]
  subdepartments: SubDepartment[]
  departments: Department[]
  directions: Direction[]
  workPoints: WorkPoint[]
}

const names = (xs: string[], n = 3): string => (xs.length <= n ? xs.join(', ') : `${xs.slice(0, n).join(', ')} și încă ${xs.length - n}`)
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/**
 * Everything that still refers to what a deletion would remove, in words a person can act on: a holder who is on shift now, a post sent somewhere by Event
 * Control, an open issue whose chain names it, an open handoff, an unpaid invoice it approved, a live contract or request it answers for, the messages it
 * wrote, the decisions on record (the register is never edited), the programme on a stage. Reads only. `skipShift`: an undo takes back posts the history itself made, whose holders are only invented. Empty means the deletion leaves nothing dangling.
 */
export function blockersOf(store: Store, set: DeletionSet, now: Date, opts: { skipShift?: boolean } = {}): Blocker[] {
  const out: Blocker[] = []
  const postIds = new Set(set.posts.map((p) => p.id))
  const depIds = new Set(set.departments.map((d) => d.id))
  const wpIds = new Set(set.workPoints.map((w) => w.id))
  const label = (p: Post): string => `${p.title} (${p.holder})`
  const add = (code: string, message: string): number => out.push({ code, message })

  if (postIds.size > 0) {
    const clock = controlClock(store, now)
    const onShift = set.posts.filter((p) => isActive(store, p) && isOn(p.shift, clock))
    if (onShift.length > 0 && !opts.skipShift) add('on_shift', `${plural(onShift.length, 'titular e', 'titulari sunt')} de tură acum (${names(onShift.map(label))}). Așteaptă sfârșitul turei sau mută postul.`)

    const away = deployedPosts(store, now)
    const sent = set.posts.filter((p) => away.has(p.id))
    if (sent.length > 0) add('deployed', `${plural(sent.length, 'post e', 'posturi sunt')} trimise acum de Event Control în altă parte (${names(sent.map(label))}).`)

    const chains = new Set<string>()
    for (const i of issuesAt(store, now)) {
      const c = i.chain
      const people = [c.noticed_by, c.first_responder, c.decides, ...c.coordinates_with, ...c.informed]
      if (people.some((p) => p !== null && postIds.has(p.id))) chains.add(i.key)
    }
    if (chains.size > 0) add('open_issue', `Apare în lanțul a ${plural(chains.size, 'problemă deschisă', 'probleme deschise')} din Event Control.`)

    const handoffs = [...store.handoffs.values()].filter((h) => isOpenStatus(h.status) && ((h.to_post_id && postIds.has(h.to_post_id)) || postIds.has(h.from_post_id)))
    if (handoffs.length > 0) add('open_handoff', `${plural(handoffs.length, 'predare deschisă îl', 'predări deschise îl')} are ca expeditor sau destinatar.`)

    const invoices = [...store.invoices.values()].filter((i) => i.status !== 'platita' && [i.approval_department, i.approval_finance].some((a) => a && postIds.has(a.by_post_id)))
    if (invoices.length > 0) add('unpaid_invoice', `${plural(invoices.length, 'factură neplătită', 'facturi neplătite')} ${invoices.length === 1 ? 'are' : 'au'} aprobarea lui.`)

    const contracts = [...store.contracts.values()].filter((c) => c.status !== 'incheiat' && postIds.has(c.owner_post_id))
    if (contracts.length > 0) add('contract_owner', `Răspunde de ${plural(contracts.length, 'contract activ', 'contracte active')}.`)

    const requests = [...store.stockRequests.values()].filter((r) => r.status === 'ceruta' && postIds.has(r.requested_by_post_id))
    if (requests.length > 0) add('stock_request', `${plural(requests.length, 'cerere de marfă', 'cereri de marfă')} făcute de el ${requests.length === 1 ? 'așteaptă' : 'așteaptă'} un răspuns.`)

    const decisions = [...store.decisions.values()].filter((d) => postIds.has(d.proposed_by_post_id) || (d.decided_by_post_id !== null && postIds.has(d.decided_by_post_id)) || d.informed_post_ids.some((x) => postIds.has(x)))
    if (decisions.length > 0) add('decisions', `Apare în ${plural(decisions.length, 'decizie înregistrată', 'decizii înregistrate')}; registrul nu se șterge, deci postul rămâne.`)

    const written = [...store.messages.values()].filter((m) => postIds.has(m.from_post_id) || m.mentions.some((x) => postIds.has(x)) || (m.to_post_id !== null && postIds.has(m.to_post_id)))
    const threads = [...store.threads.values()].filter((t) => postIds.has(t.created_by_post_id) || t.post_ids.some((x) => postIds.has(x)))
    if (written.length > 0 || threads.length > 0) add('messages', `Apare în istoricul mesajelor (${plural(written.length, 'mesaj', 'mesaje')}, ${plural(threads.length, 'fir', 'fire')}); istoricul nu se rescrie.`)

    const closed = [...store.handoffs.values()].filter((h) => !isOpenStatus(h.status) && ((h.to_post_id && postIds.has(h.to_post_id)) || postIds.has(h.from_post_id) || h.history.some((s) => postIds.has(s.by_post_id))))
    if (closed.length > 0) add('closed_handoffs', `Apare în ${plural(closed.length, 'predare închisă', 'predări închise')} din istoric.`)

    const budgetsPosts = [...store.stockMoves.values()].filter((m) => m.by_post_id !== null && postIds.has(m.by_post_id))
    if (budgetsPosts.length > 0) add('stock_moves', `A făcut ${plural(budgetsPosts.length, 'mișcare de stoc', 'mișcări de stoc')} pe registru.`)
  }

  if (depIds.size > 0) {
    const contracts = [...store.contracts.values()].filter((c) => depIds.has(c.department_id))
    if (contracts.length > 0) add('department_contracts', `${plural(contracts.length, 'contract', 'contracte')} ${contracts.length === 1 ? 'aparține' : 'aparțin'} departamentului.`)
    const firms = [...store.firms.values()].filter((f) => depIds.has(f.department_id))
    if (firms.length > 0) add('department_firms', `${plural(firms.length, 'firmă e administrată', 'firme sunt administrate')} de departament.`)
    const budgets = [...store.budgets.values()].filter((b) => depIds.has(b.department_id))
    if (budgets.length > 0) add('department_budget', 'Departamentul are un buget alocat.')
    const handoffs = [...store.handoffs.values()].filter((h) => isOpenStatus(h.status) && ((h.to_department_id && depIds.has(h.to_department_id)) || (h.from_department_id && depIds.has(h.from_department_id))))
    if (handoffs.length > 0) add('department_handoffs', `${plural(handoffs.length, 'predare deschisă', 'predări deschise')} ${handoffs.length === 1 ? 'privește' : 'privesc'} departamentul.`)
    const threads = [...store.threads.values()].filter((t) => t.department_ids.some((d) => depIds.has(d)))
    if (threads.length > 0) add('department_threads', `${plural(threads.length, 'fir de mesaje', 'fire de mesaje')} ${threads.length === 1 ? 'îl' : 'îl'} are ca participant.`)
  }

  if (wpIds.size > 0) {
    const slots = [...store.slots.values()].filter((s) => s.work_point_id !== undefined && wpIds.has(s.work_point_id))
    if (slots.length > 0) add('programme', `${plural(slots.length, 'act', 'acte')} din program ${slots.length === 1 ? 'cântă' : 'cântă'} pe această scenă.`)
    const decisions = [...store.decisions.values()].filter((d) => wpIds.has(d.where_work_point_id))
    if (decisions.length > 0) add('place_decisions', `Apare în ${plural(decisions.length, 'decizie înregistrată', 'decizii înregistrate')}.`)
    const firms = [...store.firms.values()].filter((f) => f.work_point_ids.some((w) => wpIds.has(w)))
    if (firms.length > 0) add('place_firms', `${plural(firms.length, 'firmă lucrează', 'firme lucrează')} acolo.`)
    const contracts = [...store.contracts.values()].filter((c) => wpIds.has(c.work_point_id) && c.status !== 'incheiat')
    if (contracts.length > 0) add('place_contracts', `${plural(contracts.length, 'contract activ e legat', 'contracte active sunt legate')} de loc.`)
    const stock = [...store.stockMoves.values()].filter((m) => wpIds.has(m.work_point_id)).length + [...store.stockRequests.values()].filter((r) => wpIds.has(r.work_point_id)).length
    if (stock > 0) add('place_stock', 'Are mișcări sau cereri de stoc pe registru.')
  }
  return out
}

/** One line per kind, for a refusal: „Nu se poate șterge: …”. */
export const refusalText = (blockers: readonly Blocker[]): string => `Nu se poate șterge: ${blockers.map((b) => b.message).join(' ')}`

