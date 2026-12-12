import { operationalJournal } from '../journal'
import { deployedPosts, travelMs } from '../control/deployments'
import { EFFECTS } from '../control/effects'
import { routeTopic } from '../brain'
import { isAll } from '../control/scope'
import { controlState, writeControl } from '../control/state'
import { leverActive } from '../control/effects'
import { isFinanceIssue } from '../financiar/issues'
import { sendMessageToPost, writeMessage } from '../mesaje/messages'
import { fold } from '../oameni/people'
import { createRequests, pendingPosts } from '../teren/dispatch'
import { recallPosts } from '../teren/recall'
import type { WorkPoint } from '../structura/types'
import { workPointsIn, zonesOf } from '../structura/zones'
import { workPointIdsOf, mayActAt, type QmContext } from './context'
import { answerDelaySeconds, pickNearestFree, slowestAnswer, type Sendable } from './dispatch'
import {
  addTask, ask, blockedAfterReading, clip, fail, gate, groundPeople, impliedPlace, int, journal, L, nameOf, NOTE, num, obj, openIssueAt, personLine, placeOf, record, roleOf, S, N, str, toSendable, type Tool,
} from './base-tools'
import { kindOfPlural } from './resolve'
import { instantOfSaid } from './time'
import type { ToolResult } from './types'

/** The most people one order moves. */
export const MAX_ORDER_PEOPLE = 40
const PURPOSE_MAX = 140
const MIN = 60_000

/** How many go when security is sent to an incident reported from the ground and no number was said: one intervention team. */
export const INCIDENT_TEAM = 5
const SECURITY = 'dep-46'

/** The department whose people usually go to a kind of place, when the person did not say which. */
const DEFAULT_DEPARTMENT: Record<string, string> = { bar: 'dep-60', stand: 'dep-61', bloc_sanitar: 'dep-64', poarta: 'dep-54', sector: 'dep-47' }

type Target = { wp: WorkPoint; near_zone: string | null } | { result: ToolResult }

/** The work point an order goes to. A work point is itself; a sector is its centre; any other area (Food Corner, camping, a car park) is the work point that stands closest to its middle. */
function targetOf(ctx: QmContext, text: unknown): Target {
  const p = placeOf(ctx, text)
  if ('result' in p) return p
  const own = ctx.store.workPoints.get(p.place.id)
  if (own) return { wp: own, near_zone: null }
  const zone = zonesOf(ctx.store).find((z) => z.id === p.place.id)
  if (!zone || zone.polygon.length === 0) return { result: fail(L(ctx, `Nu pot trimite oameni la ${p.place.name}: nu are un punct pe hartă.`, `I cannot send people to ${p.place.name}: it has no point on the map.`)) }
  const cx = zone.polygon.reduce((n, q) => n + q[0], 0) / zone.polygon.length
  const cz = zone.polygon.reduce((n, q) => n + q[1], 0) / zone.polygon.length
  const inside = workPointsIn(ctx.store, zone).filter((w) => w.kind !== 'central')
  const pool = inside.length > 0 ? inside : [...ctx.store.workPoints.values()].filter((w) => w.kind !== 'central')
  const best = [...pool].sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz) || a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
  return best ? { wp: best, near_zone: zone.name } : { result: fail(L(ctx, `Nu am un punct pe hartă lângă ${p.place.name}.`, `I have no map point near ${p.place.name}.`)) }
}

/** What the numbers say about a place now, in one sentence, and whether any problem is open there. */
function numbersAt(ctx: QmContext, id: string): { text: string; open: number } {
  const t = ctx.trace()[ctx.trace().length - 1]
  const ids = workPointIdsOf(ctx.store, id)
  const open = ctx.issues().filter((i) => ids.includes(i.work_point_id) && !isFinanceIssue(i.kind)).length
  const name = nameOf(ctx.store, id)
  const sector = t.sectors.find((s) => s.id === id)
  const gateRow = t.gates.find((g) => g.id === id)
  const stage = t.stages.find((s) => s.id === id)
  const fig = sector
    ? L(ctx, `umplut ${Math.round(sector.fill * 100)}%`, `${Math.round(sector.fill * 100)}% full`)
    : gateRow
      ? L(ctx, `coadă de ${num(gateRow.queue)} de oameni`, `a queue of ${num(gateRow.queue)} people`)
      : stage
        ? L(ctx, `${num(stage.audience)} de oameni în public`, `${num(stage.audience)} people in the audience`)
        : null
  const issues = open === 0 ? L(ctx, 'nicio problemă deschisă', 'no open problem') : L(ctx, `${open} probleme deschise`, `${open} open problems`)
  const text = L(ctx, `La ${name}: ${fig ? `${fig}, ` : ''}${issues}`, `At ${name}: ${fig ? `${fig}, ` : ''}${issues}`)
  return { text, open }
}

/** People named one by one („Ion Popescu și Maria Dinu”): the ground people of the session whose holder matches, or the question / refusal to say. */
function peopleNamed(ctx: QmContext, said: string): { found: Sendable[] } | { result: ToolResult } {
  const parts = said.split(/\s*(?:,|;|\bși\b|\bsi\b|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean)
  const ground = groundPeople(ctx)
  const out: Sendable[] = []
  for (const part of parts) {
    const q = fold(part)
    const hits = ground.filter((g) => fold(g.post.holder).includes(q) || q.split(' ').every((w) => fold(g.post.holder).split(' ').includes(w)))
    if (hits.length === 1) {
      out.push(toSendable(hits[0]))
      continue
    }
    if (hits.length > 1) return { result: ask(L(ctx, `Te referi la ${hits.slice(0, 3).map((h) => `${h.post.holder} (${h.post.title})`).join(' sau la ')}?`, `Do you mean ${hits.slice(0, 3).map((h) => `${h.post.holder} (${h.post.title})`).join(' or ')}?`)) }
    const exists = [...ctx.store.posts.values()].find((p) => fold(p.holder).includes(q) && (isAll(ctx.scope) || ctx.scope.post_ids.has(p.id)))
    return { result: fail(exists ? L(ctx, `${exists.holder} nu e de tură acum, așa că nu-l pot trimite nicăieri.`, `${exists.holder} is not on shift now, so I cannot send them anywhere.`) : L(ctx, `Nu găsesc pe nimeni numit „${clip(part, 40)}” în partea ta.`, `I can't find anyone called “${clip(part, 40)}” in your part.`)) }
  }
  return { found: out }
}

interface Picked {
  chosen: Sendable[]
  short: number
  redirected: number
}

/**
 * The people an order takes. Free people first, nearest first. In the simulation, when too few are free, people already sent elsewhere are
 * taken too (the operator's order wins and they are redirected); in Live only free people are taken.
 */
function pickFor(ctx: QmContext, input: { target: string; count: number; department_id: string | null; titles: string[] | null; people?: Sendable[]; from_ids?: string[]; keep_one?: boolean }): Picked {
  if (input.people) {
    const chosen = input.people.filter((p) => p.at_work_point_id !== input.target)
    return { chosen, short: input.people.length - chosen.length, redirected: chosen.filter((c) => deployedPosts(ctx.store, ctx.now).has(c.post_id)).length }
  }
  const all = groundPeople(ctx).map(toSendable).filter((p) => !input.from_ids || input.from_ids.includes(p.at_work_point_id))
  const away = deployedPosts(ctx.store, ctx.now)
  const base = { target_id: input.target, department_id: input.department_id, titles: input.titles, distance: ctx.distance }
  const busy = new Set([...away.keys(), ...pendingPosts(ctx.store, ctx.now)])
  if (input.keep_one) {
    // taken from every place of a kind („from the gates”): free people only, nearest first, and never the last person standing at a place
    const standing = new Map<string, number>()
    for (const p of groundPeople(ctx)) if (!busy.has(p.post_id)) standing.set(p.at, (standing.get(p.at) ?? 0) + 1)
    const order = pickNearestFree({ ...base, people: all, busy, count: all.length }).chosen
    const taken = new Map<string, number>()
    const chosen: Sendable[] = []
    for (const p of order) {
      if (chosen.length >= input.count) break
      const n = taken.get(p.at_work_point_id) ?? 0
      if (n + 1 >= (standing.get(p.at_work_point_id) ?? 0)) continue
      taken.set(p.at_work_point_id, n + 1)
      chosen.push(p)
    }
    return { chosen, short: input.count - chosen.length, redirected: 0 }
  }
  const free = pickNearestFree({ ...base, people: all, busy, count: input.count })
  if (free.short === 0 || ctx.live) return { chosen: free.chosen, short: free.short, redirected: 0 }
  const taken = new Set(free.chosen.map((c) => c.post_id))
  const more = pickNearestFree({ ...base, people: all.filter((p) => !taken.has(p.post_id)), busy: new Set(), count: free.short })
  return { chosen: [...free.chosen, ...more.chosen], short: more.short, redirected: more.chosen.length }
}

/** How „from the gates” is said back. */
const FROM_KIND: Record<string, { ro: string; en: string }> = { poarta: { ro: 'celelalte porți', en: 'the other gates' }, bar: { ro: 'celelalte baruri', en: 'the other bars' }, stand: { ro: 'celelalte standuri', en: 'the other stands' }, scena: { ro: 'celelalte scene', en: 'the other stages' } }

type Kind = 'send' | 'move' | 'reinforce'

interface Order {
  kind: Kind
  target: WorkPoint
  near_zone: string | null
  picked: Picked
  label: string
  purpose: string
  minutes: number
  until: string | null
  from_name: string | null
  wanted: number
}

const ACTION: Record<Kind, string> = { send: 'trimite_oameni', move: 'muta_oameni', reinforce: 'intareste_loc' }

function sentence(ctx: QmContext, o: Order): string {
  const n = o.picked.chosen.length
  const what = n === 1 ? L(ctx, '1 om', '1 person') : L(ctx, `${n} oameni`, `${n} people`)
  const role = o.label && o.label !== 'oameni' && o.label !== 'people' ? ` (${o.label})` : ''
  const to = o.target.display_name
  const why = o.purpose ? `: ${clip(o.purpose, 60)}` : ''
  if (o.kind === 'move') return L(ctx, `Mut ${what}${role} de la ${o.from_name ?? '?'} la ${to}${why}`, `I'll move ${what}${role} from ${o.from_name ?? '?'} to ${to}${why}`)
  if (o.kind === 'reinforce') return L(ctx, `Întăresc ${to} cu ${what}${role}${o.until ? `, până la ${o.until}` : ''}${why}`, `I'll reinforce ${to} with ${what}${role}${o.until ? `, until ${o.until}` : ''}${why}`)
  return L(ctx, `Trimit ${what}${role}${o.from_name ? ` de la ${o.from_name}` : ''} la ${to}${why}`, `I'll send ${what}${role}${o.from_name ? ` from ${o.from_name}` : ''} to ${to}${why}`)
}

/** Does the order: the requests, the tasks, the decision under the name of the one who ordered, the journal, the notes to the people, the simulated answers. */
function execute(ctx: QmContext, o: Order): ToolResult {
  const { target, picked } = o
  const issueKey = openIssueAt(ctx, target.id)
  const requests = createRequests(ctx.store, { people: picked.chosen.map((s) => ({ post_id: s.post_id, from_work_point_id: s.at_work_point_id })), to_work_point_id: target.id, ...(issueKey ? { issue_key: issueKey } : {}), by_post_id: ctx.actor_post_id, by_label: ctx.actor_label, minutes: o.minutes }, ctx.now)
  const requestOf = new Map(requests.map((r) => [r.post_id, r]))
  const lines = picked.chosen.map((s) => personLine(ctx, s, target.id))
  const why = o.purpose ? `: ${o.purpose}` : ''
  const taskIds = picked.chosen.map((s) => addTask(ctx, `Mergi la ${target.display_name}${why} (dat vocal, prin QM)`, `${s.title}, ${ctx.store.posts.get(s.post_id)?.holder ?? ''}`, target.id, o.minutes))
  const n = picked.chosen.length
  const verb = o.kind === 'move' ? `Mută ${n} oameni (${o.label}) de la ${o.from_name ?? '?'} la ${target.display_name}` : o.kind === 'reinforce' ? `Întărește ${target.display_name} cu ${n} oameni (${o.label})${o.until ? ` până la ${o.until}` : ''}` : `Trimite ${n} oameni (${o.label}) la ${target.display_name}`
  const label = `${verb}${why}`
  const decision = record(ctx, {
    what: label,
    where: target.id,
    label,
    consequence: 'Oamenii primesc cererea, răspund și pleacă pe alei spre loc (cei cu pagina deschisă răspund ei înșiși, ceilalți au răspuns simulat). Locul lor obișnuit rămâne descoperit cât sunt plecați.',
    changed: `${n} oameni trimiși la ${target.display_name}`,
    tasks: taskIds,
    informed: picked.chosen.map((s) => s.post_id),
  })
  journal(ctx, ACTION[o.kind], label, 'Oamenii pleacă după ce răspund, pe alei.', decision, [...new Set([target.id, ...picked.chosen.map((s) => s.at_work_point_id)])], n, { post_ids: picked.chosen.map((s) => s.post_id), purpose: o.purpose || null, simulation_override: ctx.live ? false : o.picked.redirected > 0 })
  const replies: { name: string; seconds: number; text: string }[] = []
  const messaged: string[] = []
  if (ctx.actor_post_id) {
    for (const s of picked.chosen) {
      const sent = sendMessageToPost(ctx.store, ctx.scope, { from_post_id: ctx.actor_post_id, post_id: s.post_id, text: `QM: mergi acum la ${target.display_name}${why}. Cerut de ${ctx.actor_label}, ${NOTE}.` }, ctx.now)
      if (!sent.ok) continue
      messaged.push(s.post_id)
      if (requestOf.get(s.post_id)?.mode !== 'simulat') continue
      const text = 'Primit, plec acum. (răspuns simulat)'
      writeMessage(ctx.store, sent.value.thread, { from_post_id: s.post_id, text, mentions: [], to_department_id: null, to_post_id: ctx.actor_post_id }, new Date(requestOf.get(s.post_id)!.expires_at))
      replies.push({ name: ctx.store.posts.get(s.post_id)?.holder ?? s.title, seconds: answerDelaySeconds(s.post_id), text: L(ctx, text, 'Got it, on my way. (simulated answer)') })
    }
  }
  const slow = slowestAnswer(picked.chosen.map((s) => s.post_id))
  const walk = Math.max(...lines.map((l) => l.walk_seconds))
  return {
    ok: true,
    wrote: true,
    focus: { id: target.id },
    data: {
      kind: o.kind,
      place: target.display_name,
      place_id: target.id,
      near_zone: o.near_zone,
      from: o.from_name,
      role: o.label,
      sent: n,
      wanted: o.wanted,
      short: picked.short,
      redirected: picked.redirected,
      people: lines.slice(0, 6),
      names: lines.map((l) => l.holder),
      notified: messaged.length,
      answer_seconds: Math.ceil(slow),
      walk_seconds: walk,
      arrival_seconds: Math.ceil(slow) + walk,
      decision_id: decision,
      simulated: requests.some((r) => r.mode === 'simulat'),
      real_count: requests.filter((r) => r.mode === 'real').length,
      real_names: requests.filter((r) => r.mode === 'real').map((r) => ctx.store.posts.get(r.post_id)?.holder ?? r.post_id).slice(0, 3),
      simulated_count: requests.filter((r) => r.mode === 'simulat').length,
      purpose: o.purpose || null,
      until: o.until,
      note: NOTE,
      numbers_say: ctx.live ? null : numbersAt(ctx, target.id).text,
      override: !ctx.live && numbersAt(ctx, target.id).open === 0,
    },
    _replies: replies,
  } as ToolResult & { _replies: typeof replies }
}

/** The common path of the three orders that send people: resolve, pick, check the scope, wait for the one „Da” when the screen was brought back, do. */
function dispatchOrder(ctx: QmContext, kind: Kind, input: Record<string, unknown>): ToolResult {
  const blocked = blockedAfterReading(ctx)
  if (blocked) return blocked
  // no place said, but who should go: the people of a department sent „somewhere” go to the one incident reported from the ground, when there is exactly one
  const placeSaid = str(input.place ?? input.to) !== ''
  const incident = !placeSaid && kind === 'send' && (str(input.department) !== '' || str(input.role) !== '') ? impliedPlace(ctx, 'incident') : null
  const t = targetOf(ctx, incident ? incident.id : (input.place ?? input.to))
  if ('result' in t) return t.result
  const target = t.wp
  if (!mayActAt(ctx, target.id)) return fail(L(ctx, `${target.display_name} nu ține de partea ta, așa că nu trimit oameni acolo.`, `${target.display_name} is not in your part, so I am not sending people there.`))
  let role = roleOf(ctx, input.department, input.role)
  if ('result' in role) return role.result
  // no department said: the brain routes the kind of work in the purpose to its department, else the kind of place (a bar's staff to a bar)
  let routed: string | null = null
  if (!role.department_id && !role.titles && str(input.person) === '') {
    const byTopic = str(input.topic) !== '' ? routeTopic(ctx.store, str(input.topic)) : null
    const dep = byTopic?.department_id ?? DEFAULT_DEPARTMENT[target.kind] ?? null
    if (dep && ctx.store.departments.has(dep)) {
      role = { department_id: dep, titles: null, label: ctx.store.departments.get(dep)?.name ?? dep }
      routed = dep
    }
  }
  const purpose = clip(str(input.purpose), PURPOSE_MAX)
  // security sent to the incident reported from the ground, with no number said, is one intervention team
  const toIncident = role.department_id === SECURITY && int(input.count) === null && impliedPlace(ctx, 'incident')?.id === target.id
  const wanted = Math.max(1, Math.min(MAX_ORDER_PEOPLE, int(input.count) ?? (toIncident ? INCIDENT_TEAM : 2)))
  let fromIds: string[] | undefined
  let fromName: string | null = null
  let keepOne = false
  // „from the gates”: every other place of that kind, and no place is left without anybody
  const fromKind = str(input.from) !== '' ? kindOfPlural(str(input.from)) : null
  if (fromKind) {
    fromIds = [...ctx.store.workPoints.values()].filter((w) => w.kind === fromKind && w.id !== target.id).map((w) => w.id)
    fromName = L(ctx, FROM_KIND[fromKind]?.ro ?? str(input.from), FROM_KIND[fromKind]?.en ?? str(input.from))
    keepOne = true
    if (fromIds.length === 0) return fail(L(ctx, `Nu am alt loc de felul acesta în afară de ${target.display_name}.`, `There is no other place of that kind besides ${target.display_name}.`))
  } else if (kind === 'move' || str(input.from) !== '') {
    const f = placeOf(ctx, input.from)
    if ('result' in f) return f.result
    fromIds = workPointIdsOf(ctx.store, f.place.id)
    fromName = f.place.name
    if (fromIds.includes(target.id) && fromIds.length === 1) return fail(L(ctx, 'Locul de plecare și cel de sosire sunt același.', 'The place of departure and the place of arrival are the same.'))
  }
  let people: Sendable[] | undefined
  const named = str(input.person)
  if (named !== '') {
    const n = peopleNamed(ctx, named)
    if ('result' in n) return n.result
    people = n.found
  }
  let minutes = Math.max(5, Math.min(12 * 60, int(input.minutes) ?? EFFECTS.deployment.minutes))
  let until: string | null = null
  if (kind === 'reinforce' && str(input.until) !== '') {
    const when = instantOfSaid(ctx, input.until)
    if ('error' in when) return fail(when.error)
    const left = Math.round((when.at.getTime() - ctx.now.getTime()) / MIN)
    if (left < 5) return fail(L(ctx, 'Ora aceea a trecut sau e prea aproape. Spune-mi o oră mai târziu.', 'That hour has passed or is too close. Tell me a later hour.'))
    minutes = Math.min(12 * 60, left)
    until = new Intl.DateTimeFormat('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ctx.now.getTime() + minutes * MIN))
  }
  let picked = pickFor(ctx, { target: target.id, count: wanted, department_id: role.department_id, titles: role.titles, ...(people ? { people } : {}), ...(fromIds ? { from_ids: fromIds } : {}), keep_one: keepOne })
  if (picked.chosen.length === 0 && routed && str(input.topic) === '') {
    // the usual department for this kind of place has nobody free: anybody near will do, and the answer says so
    role = { department_id: null, titles: null, label: L(ctx, 'oameni', 'people') }
    picked = pickFor(ctx, { target: target.id, count: wanted, department_id: null, titles: null, ...(fromIds ? { from_ids: fromIds } : {}), keep_one: keepOne })
  }
  if (picked.chosen.length === 0) {
    const where = fromName ? L(ctx, `la ${fromName}`, `at ${fromName}`) : L(ctx, `aproape de ${target.display_name}`, `near ${target.display_name}`)
    return fail(
      people
        ? L(ctx, `${people.map((p) => ctx.store.posts.get(p.post_id)?.holder).join(', ')} e deja la ${target.display_name}.`, `${people.map((p) => ctx.store.posts.get(p.post_id)?.holder).join(', ')} is already at ${target.display_name}.`)
        : isAll(ctx.scope)
          ? L(ctx, `Nu am pe nimeni liber din ${role.label} ${where}.`, `Nobody from ${role.label} is free ${where}.`)
          : L(ctx, `Nu ai oameni liberi din ${role.label} în partea ta pe care să-i trimit.`, `You have nobody free from ${role.label} in your part to send.`),
    )
  }
  const order: Order = { kind, target, near_zone: t.near_zone, picked, label: role.label, purpose, minutes, until, from_name: fromName, wanted }
  const gated = gate(ctx, `${sentence(ctx, order)}. ${L(ctx, 'Confirmi?', 'Confirm?')}`, target.id)
  if (gated) return gated
  return execute(ctx, order)
}

// ---- recall and undo -------------------------------------------------------------------------------------------------

/** The posts that Event Control sent somewhere and that are still at the new place or walking to it, cut to what the session commands. */
function awayPosts(ctx: QmContext): { post_id: string; at: string }[] {
  return [...deployedPosts(ctx.store, ctx.now).values()]
    .filter((p) => (isAll(ctx.scope) || ctx.scope.post_ids.has(p.post_id)) && ctx.store.posts.get(p.post_id) !== undefined && p.work_point_id !== ctx.store.posts.get(p.post_id)?.work_point_id)
    .map((p) => ({ post_id: p.post_id, at: p.work_point_id }))
}

function recall(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const blocked = blockedAfterReading(ctx)
  if (blocked) return blocked
  let away = awayPosts(ctx)
  let scopeText = L(ctx, 'toți cei trimiși', 'everyone who was sent')
  let focus: string | undefined
  if (str(input.place) !== '') {
    const p = placeOf(ctx, input.place)
    if ('result' in p) return p.result
    const ids = workPointIdsOf(ctx.store, p.place.id)
    away = away.filter((a) => ids.includes(a.at))
    scopeText = L(ctx, `cei de la ${p.place.name}`, `those at ${p.place.name}`)
    focus = p.place.id
  }
  if (str(input.person) !== '') {
    const q = fold(str(input.person))
    away = away.filter((a) => fold(ctx.store.posts.get(a.post_id)?.holder ?? '').includes(q))
    scopeText = str(input.person)
  }
  const role = roleOf(ctx, input.department, input.role)
  if (!('result' in role) && (role.department_id || role.titles)) {
    const titles = role.titles ? new Set(role.titles) : null
    away = away.filter((a) => {
      const post = ctx.store.posts.get(a.post_id)
      return post !== undefined && (!role.department_id || post.department_id === role.department_id) && (!titles || titles.has(post.title))
    })
    scopeText = role.label
  }
  if (away.length === 0) return fail(L(ctx, 'Nu e nimeni trimis de Event Control care să fie încă plecat de la post, deci nu am pe cine rechema.', 'Nobody sent by Event Control is still away from their post, so there is nobody to recall.'))
  const names = away.slice(0, 3).map((a) => ctx.store.posts.get(a.post_id)?.holder ?? a.post_id)
  const gated = gate(ctx, L(ctx, `Rechem ${away.length === 1 ? '1 om' : `${away.length} oameni`} la posturile lor (${scopeText}). Confirmi?`, `I'll recall ${away.length === 1 ? '1 person' : `${away.length} people`} to their posts (${scopeText}). Confirm?`), focus ?? away[0].at)
  if (gated) return gated
  const back = recallPosts(ctx.store, away.map((a) => a.post_id), ctx.now)
  if (back.length === 0) return fail(L(ctx, 'Nu mai e nimeni plecat.', 'Nobody is away any more.'))
  const placeIds = [...new Set(away.map((a) => a.at))]
  const label = `Rechemă ${back.length} oameni la posturile lor`
  const decision = record(ctx, { what: label, where: placeIds[0], label, consequence: 'Oamenii se întorc pe alei la postul lor; postul lor nu mai rămâne descoperit.', changed: `${back.length} oameni rechemați`, informed: back })
  journal(ctx, 'recheama_oameni', label, 'Oamenii se întorc la posturile lor.', decision, placeIds, back.length, { post_ids: back })
  const walk = Math.max(...back.map((id) => Math.ceil(travelMs(ctx.store, awayAt(ctx, id), ctx.store.posts.get(id)?.work_point_id ?? '') / 1000)))
  return { ok: true, wrote: true, ...(focus ? { focus: { id: focus } } : {}), data: { recalled: back.length, names, more: Math.max(0, back.length - names.length), scope: scopeText, walk_seconds: walk, decision_id: decision, note: NOTE } }
}

const awayAt = (ctx: QmContext, postId: string): string => deployedPosts(ctx.store, ctx.now).get(postId)?.work_point_id ?? ctx.store.posts.get(postId)?.work_point_id ?? ''

/** The last order QM carried out (people, volume, passage, announcement), taken back: the people recalled, the lever ended. */
function undoLast(ctx: QmContext): ToolResult {
  const blocked = blockedAfterReading(ctx)
  if (blocked) return blocked
  const last = [...operationalJournal(ctx.store)].reverse().find((e) => e.type === 'control.action_taken' && (e.data as Record<string, unknown>).kind === 'qm' && !['recheama_oameni', 'anuleaza_comanda'].includes(String((e.data as Record<string, unknown>).action)) && (isAll(ctx.scope) || e.actor === ctx.actor_post_id))
  if (!last) return fail(L(ctx, 'Nu am nicio comandă dată prin QM pe care s-o pot anula.', 'I have no order given through QM that I can undo.'))
  const d = last.data as Record<string, unknown>
  const action = String(d.action)
  const label = typeof d.label === 'string' ? d.label : action
  if (['trimite_oameni', 'muta_oameni', 'intareste_loc'].includes(action)) {
    const ids = Array.isArray(d.post_ids) ? (d.post_ids as unknown[]).filter((x): x is string => typeof x === 'string') : []
    const gated = gate(ctx, L(ctx, `Anulez ultima comandă: ${clip(label, 90)}. Oamenii se întorc la posturi. Confirmi?`, `I'll undo the last order: ${clip(label, 90)}. The people go back to their posts. Confirm?`), String(d.work_point_id ?? 'central'))
    if (gated) return gated
    const back = recallPosts(ctx.store, ids, ctx.now)
    if (back.length === 0) return fail(L(ctx, `Ultima comandă (${clip(label, 70)}) nu mai are pe nimeni plecat.`, `The last order (${clip(label, 70)}) has nobody away any more.`))
    const decision = record(ctx, { what: `Anulează: ${label}`, where: String(d.work_point_id ?? 'central'), label: `Anulează: ${label}`, consequence: 'Oamenii se întorc la posturile lor.', changed: `${back.length} oameni rechemați`, informed: back })
    journal(ctx, 'anuleaza_comanda', `Anulează: ${label}`, 'Oamenii se întorc la posturile lor.', decision, [String(d.work_point_id ?? 'central')], back.length, { post_ids: back })
    return { ok: true, wrote: true, data: { undone: label, recalled: back.length, decision_id: decision } }
  }
  const lever = typeof d.lever_id === 'string' ? d.lever_id : null
  if (lever) {
    const state = controlState(ctx.store)
    const live = state.levers.find((l) => l.id === lever && leverActive(l, ctx.now.getTime()))
    if (!live) return fail(L(ctx, `Ultima comandă (${clip(label, 70)}) s-a încheiat deja.`, `The last order (${clip(label, 70)}) has already ended.`))
    const gated = gate(ctx, L(ctx, `Anulez ultima comandă: ${clip(label, 90)}. Confirmi?`, `I'll undo the last order: ${clip(label, 90)}. Confirm?`), live.work_point_id)
    if (gated) return gated
    writeControl(ctx.store, { ...state, levers: state.levers.map((l) => (l.id === lever ? { ...l, until: ctx.now.toISOString() } : l)) })
    const decision = record(ctx, { what: `Anulează: ${label}`, where: live.work_point_id, label: `Anulează: ${label}`, consequence: 'Efectul se oprește.', changed: 'comandă anulată' })
    journal(ctx, 'anuleaza_comanda', `Anulează: ${label}`, 'Efectul se oprește.', decision, [live.work_point_id], 0)
    return { ok: true, wrote: true, focus: { id: live.work_point_id }, data: { undone: label, recalled: 0, decision_id: decision } }
  }
  return fail(L(ctx, `Ultima comandă (${clip(label, 70)}) nu se poate anula: nu las nicio urmă care să se poată retrage.`, `The last order (${clip(label, 70)}) cannot be undone: it left nothing that can be withdrawn.`))
}

// ---- the set -----------------------------------------------------------------------------------------------------------

const PURPOSE = S('Why, in the person’s own words (free text, for the people sent and the record), for example “to help with the queue”.')
const WHO = { department: S('Optional. Department or role as said (security, medics, stewards, bartenders...). Leave out when the person named none: the tool then takes the people who usually work at that kind of place, or the ones standing where “from” says. Never a reason to ask the person.'), role: S('A role title, when not a department.'), person: S('One or more people by name, instead of a count of a department.') }

export const ORDER_TOOLS: Tool[] = [
  {
    name: 'send_people',
    description: 'Sends people to ANY place of the map (gate, stage, bar, stand, sector, toilet block, Food Corner, camping, car park...), also the “one near X”. By count of a department or role, or by name, with a free-text purpose. In the simulation the order is carried out even when the numbers say it is not needed (the answer says what the numbers say first). Only when the person asked in this turn. The people walk the alleys; their own posts show the gap until they are recalled.',
    input_schema: obj({ place: S('The destination, as said (also “the gate near stage 2”). Leave out only when the person named none and said who should go (“send security”): the tool then goes to the one incident reported from the ground, or asks.'), from: S('Where to take the people from, only when the person said it: a place, or every place of a kind (“the gates”, “the bars”). “Three more people from the gates” needs nothing else: no department. From a kind, nobody is taken who is the last person at a place.'), count: N('How many people.'), ...WHO, purpose: PURPOSE, topic: S('The kind of work, to route to the right department when no department is given (for example “restock supplies”).'), minutes: N('How long they stay, minutes.') }),
    run: (ctx, i) => dispatchOrder(ctx, 'send', i),
    writes: true,
  },
  {
    name: 'move_people',
    description: 'Moves people from one place to another: the nearest of the given department or role who stand at the first place walk to the second.',
    input_schema: obj({ from: S('Where they stand now.'), place: S('Where they go.'), count: N('How many.'), ...WHO, purpose: PURPOSE }, ['from', 'place']),
    run: (ctx, i) => dispatchOrder(ctx, 'move', i),
    writes: true,
  },
  {
    name: 'reinforce_place',
    description: 'Reinforces a place with more people until an hour (or for some minutes).',
    input_schema: obj({ place: S('The place.'), count: N('How many.'), ...WHO, until: S('The hour they stay until, like “22:00”.'), minutes: N('Or for how many minutes.'), purpose: PURPOSE }, ['place']),
    run: (ctx, i) => dispatchOrder(ctx, 'reinforce', i),
    writes: true,
  },
  {
    name: 'recall_people',
    description: 'Calls back to their own posts the people Event Control sent away: all of them, or those at a place, of a department, or one by name. They walk back; their post is covered again.',
    input_schema: obj({ place: S('Where they are now.'), ...WHO }),
    run: recall,
    writes: true,
  },
  {
    name: 'undo_last_order',
    description: 'Takes back the last order QM carried out: the people sent are recalled, a lowered volume or an opened passage or an announcement is ended.',
    input_schema: obj({}),
    run: (ctx) => undoLast(ctx),
    writes: true,
  },
]

