import type { Access } from '../acces/access'
import { append } from '../journal'
import { ALL_SCOPE } from '../control/scope'
import { controlState, prune, writeControl } from '../control/state'
import { actAs } from '../mesaje/views'
import { CONFIRM_TTL_MS, readPending, remember, signPending, usedKey } from '../qm/confirm'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import type { Result } from '../structura/types'
import { sendAnnouncement } from '../teren/announcements'
import { createRequests } from '../teren/dispatch'
import { patchTeren, terenState } from '../teren/state'
import { evacuationProgress } from './progress'
import { mayEvacuate, whoOf } from './access'
import { computePlan } from './plan'
import { activeEvacuation, nextId, patchSiguranta, sigurantaState } from './state'
import { EVACUATION_REASONS, isReason, type Evacuation, type EvacuationPlan, type EvacuationReason, type PostInstruction } from './types'

const MIN = 60_000
const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })
const NOT_ALLOWED = 'Doar proprietarul, organizatorul și șeful siguranței pot porni sau opri o evacuare.'

export interface EvacuationAsk {
  target: string
  reason: string
  reason_text?: string
}

/** Who is named in the records of an evacuation. */
export interface Named {
  /** How the session is named: „Organizator”, or a post's title and holder (with „dat vocal, prin QM” when QM took it). */
  label: string
  post_id: string | null
}

export interface Actor extends Named {
  access: Access
}

const START = 'evacuare_start'
const END = 'evacuare_end'

const clean = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '')

/**
 * Step one of starting: checks who asks and what, works the plan out, and gives back the signed „Confirmi?” token with the plain question.
 * Nothing is started. The asking itself is written to the journal.
 */
export async function askStart(store: Store, input: EvacuationAsk, actor: Actor, secret: string, now: Date): Promise<Result<{ token: string; prompt: string; plan: EvacuationPlan; exercise: boolean }>> {
  if (!mayEvacuate(store, actor.access, now)) return fail('NEAUTORIZAT', NOT_ALLOWED)
  if (!isReason(input.reason)) return fail('BAD_REASON', 'Alege un motiv din listă.')
  const reason_text = clean(input.reason_text, 160)
  if (input.reason === 'altul' && reason_text === '') return fail('REASON_TEXT_REQUIRED', 'Scrie motivul.')
  if (activeEvacuation(store)) return fail('ALREADY_ACTIVE', 'O evacuare este deja în curs. Oprește-o întâi.')
  const plan = computePlan(store, input.target, now)
  if (!plan.ok) return plan
  const exercise = input.reason === 'exercitiu'
  const prompt = `${exercise ? 'EXERCIȚIU. ' : ''}Confirmi evacuarea „${plan.value.zone}”, motiv: ${EVACUATION_REASONS[input.reason]}? Se mută ${plan.value.people.toLocaleString('ro-RO')} de oameni (estimare ${plan.value.people_basis === 'live' ? 'din Live' : 'simulată'}), timp estimat ${String(plan.value.clear_minutes).replace('.', ',')} minute. Decizia aparține responsabilului de siguranță.`
  const token = await signPending(secret, { who: whoOf(actor.access), tool: START, input: { target: input.target, reason: input.reason, reason_text }, prompt, exp: now.getTime() + CONFIRM_TTL_MS })
  append(store, { type: 'siguranta.evacuation_asked', actor: actor.post_id, subject: `evacuare:${input.target}`, data: { zone: plan.value.zone, reason: input.reason, exercise, by: actor.label, label: `${exercise ? 'Exercițiu: ' : ''}evacuarea „${plan.value.zone}” a fost cerută, în așteptarea confirmării` }, synthetic: true }, now)
  return { ok: true, value: { token, prompt, plan: plan.value, exercise } }
}

const desk = (store: Store, actor: Named): string | null => actor.post_id ?? actAs(store, ALL_SCOPE)

/** Step two: the token is genuine, unexpired, made for this session and not used before; then the evacuation starts. */
export async function confirmStart(store: Store, token: string, actor: Actor, secret: string, now: Date): Promise<Result<Evacuation>> {
  if (!mayEvacuate(store, actor.access, now)) return fail('NEAUTORIZAT', NOT_ALLOWED)
  const pending = await readPending(secret, token, whoOf(actor.access), now.getTime())
  if (!pending || pending.tool !== START) return fail('CONFIRMARE_INVALIDA', 'Confirmarea nu mai e valabilă. Cere din nou planul.')
  if (store.counters.has(usedKey(pending.sig))) return fail('CONFIRMARE_FOLOSITA', 'Confirmarea asta a fost deja folosită.')
  const started = startNow(store, { target: String(pending.input.target ?? ''), reason: String(pending.input.reason ?? ''), reason_text: String(pending.input.reason_text ?? '') }, actor, now)
  if (started.ok) remember(store.counters, usedKey(pending.sig), now.getTime())
  return started
}

/**
 * Starts the evacuation: the decision, the announcement, the people asked to move, the state and the journal. Whoever calls it has already had
 * the person's confirmation (the signed token above, or QM's own „Confirmi?” turn) and has checked who may.
 */
export function startNow(store: Store, input: EvacuationAsk, actor: Named, now: Date): Result<Evacuation> {
  const target = input.target
  const reason = input.reason
  if (!isReason(reason)) return fail('BAD_REASON', 'Alege un motiv din listă.')
  if (activeEvacuation(store)) return fail('ALREADY_ACTIVE', 'O evacuare este deja în curs.')
  const planned = computePlan(store, target, now)
  if (!planned.ok) return planned
  const plan = planned.value
  const reason_text = clean(input.reason_text, 160)
  const exercise = reason === 'exercitiu'
  const id = nextId(store, 'evacuare')
  const tag = exercise ? 'EXERCIȚIU: ' : ''
  const where = store.workPoints.has(plan.sector_ids[0]) ? plan.sector_ids[0] : [...store.workPoints.values()][0].id
  const post = desk(store, actor)
  let decision_id: string | null = null
  if (post) {
    const label = `${tag}Evacuare: ${plan.zone}`
    decision_id = recordDecision(store, {
      what: label,
      where_work_point_id: where,
      proposed_by_post_id: post,
      based_on: `Motiv: ${EVACUATION_REASONS[reason]}${reason_text ? `, ${reason_text}` : ''}. Plan calculat de platformă: ${plan.people} oameni, ${plan.routes.length} trasee, ${String(plan.clear_minutes).replace('.', ',')} minute (ipoteze de demo).`,
      options: [{ label, consequence: `Se deschid ${plan.gates_open.filter((g) => g.opens).length} porți, se mută ${plan.moves.length} oameni, participanții primesc un anunț.` }, { label: 'Nu evacua', consequence: 'Nu se schimbă nimic; zona rămâne cu publicul în ea.' }],
      decided_by_post_id: post,
      chosen: label,
      why: `Pornită de ${actor.label}${reason_text ? `: ${reason_text}` : ''}. Hotărârea aparține responsabilului de siguranță.`,
      tasks: plan.moves.map((m) => `${m.holder}: ${m.task}`).slice(0, 20),
      changed: 'evacuare pornită',
      source: 'evacuare',
      by: actor.label,
    }, now).id
  }
  const title = `${exercise ? 'EXERCIȚIU · ' : ''}Evacuare${plan.whole_site ? '' : `: ${plan.zone}`}`.slice(0, 60)
  const text = exercise
    ? `Aceasta este o simulare, nu o urgență reală. Se exersează evacuarea: ${plan.zone}.`
    : `Evacuare în curs. Urmează indicațiile echipelor și mergi calm spre ieșirea indicată, fără să alergi.`
  const announced = sendAnnouncement(store, { title, text, target: plan.whole_site ? 'all' : plan.sector_ids[0], severity: 'urgent', minutes: 60 }, { label: actor.label, post_id: actor.post_id, via: 'ecran' }, now)
  const request_ids: string[] = []
  const byTarget = new Map<string, { post_id: string; from_work_point_id: string }[]>()
  for (const m of plan.moves) byTarget.set(m.to_id, [...(byTarget.get(m.to_id) ?? []), { post_id: m.post_id, from_work_point_id: m.from_id }])
  for (const [to, people] of byTarget) {
    for (const r of createRequests(store, { people, to_work_point_id: to, issue_key: `evacuare:${id}`, by_post_id: actor.post_id, by_label: `${tag}${actor.label}`, minutes: Math.ceil(plan.clear_minutes) + 5 }, now)) request_ids.push(r.id)
  }
  const evacuation: Evacuation = { id, zone_id: target, zone: plan.zone, reason, reason_text, exercise, started_at: now.toISOString(), ended_at: null, started_by: actor.label, ended_by: null, decision_id, end_decision_id: null, announcement_id: announced.ok ? announced.value.id : null, plan, request_ids }
  patchSiguranta(store, { evacuations: [...sigurantaState(store).evacuations, evacuation].slice(-12) })
  append(store, { type: 'siguranta.evacuation_started', actor: actor.post_id, subject: `evacuare:${id}`, data: { evacuation_id: id, zone: plan.zone, reason, exercise, people: plan.people, clear_minutes: plan.clear_minutes, by: actor.label, decision_id, work_point_ids: plan.sector_ids, label: `${tag}Evacuare pornită: ${plan.zone}` }, synthetic: true }, now)
  return { ok: true, value: evacuation }
}

/** Step one of ending: the question and its signed token. */
export async function askEnd(store: Store, actor: Actor, secret: string, now: Date): Promise<Result<{ token: string; prompt: string }>> {
  if (!mayEvacuate(store, actor.access, now)) return fail('NEAUTORIZAT', NOT_ALLOWED)
  const e = activeEvacuation(store)
  if (!e) return fail('NOT_ACTIVE', 'Nicio evacuare nu e în curs.')
  const prompt = `${e.exercise ? 'EXERCIȚIU. ' : ''}Confirmi încheierea evacuării „${e.zone}”? Zona se consideră sigură, iar anunțul către participanți se retrage.`
  const token = await signPending(secret, { who: whoOf(actor.access), tool: END, input: { id: e.id }, prompt, exp: now.getTime() + CONFIRM_TTL_MS })
  append(store, { type: 'siguranta.evacuation_asked', actor: actor.post_id, subject: `evacuare:${e.id}`, data: { evacuation_id: e.id, zone: e.zone, exercise: e.exercise, by: actor.label, label: `${e.exercise ? 'Exercițiu: ' : ''}încheierea evacuării „${e.zone}” a fost cerută, în așteptarea confirmării` }, synthetic: true }, now)
  return { ok: true, value: { token, prompt } }
}

/** Closes what the start opened: the people sent go back, the requests stop, the announcement is withdrawn. Nothing of the evacuation stays active. */
function closeEffects(store: Store, e: Evacuation, now: Date): void {
  const key = `evacuare:${e.id}`
  const state = prune(controlState(store), now)
  writeControl(store, { ...state, deployments: state.deployments.map((d) => (d.issue_key === key && Date.parse(d.until) > now.getTime() ? { ...d, until: now.toISOString() } : d)) })
  const t = terenState(store)
  patchTeren(store, {
    requests: t.requests.map((r) => {
      if (r.issue_key !== key) return r
      if (!r.answer) return { ...r, expires_at: Date.parse(r.expires_at) > now.getTime() ? now.toISOString() : r.expires_at }
      const spent = Math.max(0, Math.ceil((now.getTime() - Date.parse(r.answer.at)) / MIN))
      return r.answer.kind === 'primit' && spent < r.minutes ? { ...r, minutes: Math.max(1, spent) } : r
    }),
    announcements: t.announcements.map((a) => (a.id === e.announcement_id && Date.parse(a.valid_until) > now.getTime() ? { ...a, valid_until: now.toISOString() } : a)),
  })
}

export async function confirmEnd(store: Store, token: string, actor: Actor, secret: string, now: Date): Promise<Result<Evacuation>> {
  if (!mayEvacuate(store, actor.access, now)) return fail('NEAUTORIZAT', NOT_ALLOWED)
  const pending = await readPending(secret, token, whoOf(actor.access), now.getTime())
  if (!pending || pending.tool !== END) return fail('CONFIRMARE_INVALIDA', 'Confirmarea nu mai e valabilă. Cere din nou.')
  if (store.counters.has(usedKey(pending.sig))) return fail('CONFIRMARE_FOLOSITA', 'Confirmarea asta a fost deja folosită.')
  const ended = endNow(store, actor, now, String(pending.input.id ?? ''))
  if (ended.ok) remember(store.counters, usedKey(pending.sig), now.getTime())
  return ended
}

/** Ends the evacuation in force (the one with this id, when an id is given). The confirmation and the right to do it are the caller's. */
export function endNow(store: Store, actor: Named, now: Date, id?: string): Result<Evacuation> {
  const e = activeEvacuation(store)
  if (!e || (id !== undefined && id !== '' && e.id !== id)) return fail('NOT_ACTIVE', 'Evacuarea asta nu mai e în curs.')
  const post = desk(store, actor)
  let end_decision_id: string | null = null
  if (post) {
    const tag = e.exercise ? 'EXERCIȚIU: ' : ''
    const label = `${tag}Încheiere evacuare: ${e.zone}`
    end_decision_id = recordDecision(store, { what: label, where_work_point_id: store.workPoints.has(e.plan.sector_ids[0]) ? e.plan.sector_ids[0] : [...store.workPoints.values()][0].id, proposed_by_post_id: post, based_on: `Evacuarea a ținut ${Math.round((now.getTime() - Date.parse(e.started_at)) / MIN)} minute.`, options: [{ label, consequence: 'Zona se consideră sigură; echipele se întorc la posturi; anunțul se retrage.' }, { label: 'Continuă evacuarea', consequence: 'Evacuarea rămâne în curs.' }], decided_by_post_id: post, chosen: label, why: `Încheiată de ${actor.label}.`, changed: 'evacuare încheiată', source: 'evacuare', by: actor.label }, now).id
  }
  closeEffects(store, e, now)
  const ended: Evacuation = { ...e, ended_at: now.toISOString(), ended_by: actor.label, end_decision_id }
  patchSiguranta(store, { evacuations: sigurantaState(store).evacuations.map((x) => (x.id === e.id ? ended : x)) })
  // a real evacuation tells participants it is over; an exercise leaves nothing behind
  if (!e.exercise) sendAnnouncement(store, { title: 'Evacuarea s-a încheiat', text: 'Zona e din nou sigură. Poți reveni la program.', target: e.plan.whole_site ? 'all' : e.plan.sector_ids[0], severity: 'info', minutes: 15 }, { label: actor.label, post_id: actor.post_id, via: 'ecran' }, now)
  append(store, { type: 'siguranta.evacuation_ended', actor: actor.post_id, subject: `evacuare:${e.id}`, data: { evacuation_id: e.id, zone: e.zone, exercise: e.exercise, by: actor.label, decision_id: end_decision_id, work_point_ids: e.plan.sector_ids, label: `${e.exercise ? 'EXERCIȚIU: ' : ''}Evacuare încheiată: ${e.zone}` }, synthetic: true }, now)
  return { ok: true, value: ended }
}

/** What one post is told: where to stand and what to open. Pure; the move, the gate or the sector of the post decides. */
export function instructionFor(store: Store, e: Evacuation, postId: string): PostInstruction {
  const tag = e.exercise ? 'EXERCIȚIU. ' : ''
  const move = e.plan.moves.find((m) => m.post_id === postId)
  if (move) return { post_id: postId, headline: `${tag}Mergi la ${move.to}`, text: `${move.task}. Pleci de la ${move.from}.`, to_work_point_id: move.to_id }
  const post = store.posts.get(postId)
  const at = post?.work_point_id ?? ''
  const gate = e.plan.gates_open.find((g) => g.id === at)
  if (gate) return { post_id: postId, headline: `${tag}Deschide ${gate.name}`, text: gate.opens ? `Deschide poarta ca ieșire și ține culoarul liber. Debit planificat: ${gate.capacity_per_min} persoane pe minut.` : 'Poarta rămâne pregătită; nu primește oameni din planul acesta.', to_work_point_id: gate.id }
  const here = store.workPoints.get(at)
  const inZone = e.plan.whole_site || e.plan.sector_ids.includes(at) || (here ? e.plan.sector_ids.some((id) => {
    const r = store.workPoints.get(id)?.rect
    return !!r && here.x >= r.x0 && here.x <= r.x1 && here.z >= r.z0 && here.z <= r.z1
  }) : false)
  if (inZone) {
    const route = [...e.plan.routes].sort((a, b) => b.people - a.people)[0]
    return { post_id: postId, headline: `${tag}Ghidează publicul spre ieșire`, text: route ? `Rămâi la postul tău și îndrumă oamenii calm spre ${route.exit}. Nu opri fluxul.` : 'Rămâi la postul tău și îndrumă oamenii calm spre ieșiri.', to_work_point_id: route?.exit_id ?? null }
  }
  return { post_id: postId, headline: `${tag}Rămâi la postul tău`, text: 'Nu ai o sarcină în planul de evacuare. Fii gata să primești indicații noi.', to_work_point_id: null }
}

export interface EvacuationView {
  id: string
  zone_id: string
  zone: string
  reason: EvacuationReason
  reason_label: string
  reason_text: string
  exercise: boolean
  started_at: string
  ended_at: string | null
  started_by: string
  plan: EvacuationPlan
  progress: ReturnType<typeof evacuationProgress>
  banner: string
  note: string
  /** More than 1: an exercise run accelerated for the demo; every screen says so. */
  time_scale: number
}

/** The evacuation as a screen shows it at one instant (the present or a moment the time cursor looks at). Moves are left out for a session that does not command: it sees its own instruction elsewhere. */
export function evacuationView(e: Evacuation, at: Date, withMoves: boolean): EvacuationView {
  const elapsed = Math.max(0, ((at.getTime() - Date.parse(e.started_at)) / MIN) * (e.time_scale ?? 1))
  const progress = evacuationProgress(e.plan, elapsed)
  return {
    id: e.id,
    zone_id: e.zone_id,
    zone: e.zone,
    reason: e.reason,
    reason_label: EVACUATION_REASONS[e.reason],
    reason_text: e.reason_text,
    exercise: e.exercise,
    started_at: e.started_at,
    ended_at: e.ended_at,
    started_by: e.started_by,
    plan: withMoves ? e.plan : { ...e.plan, moves: [] },
    progress,
    banner: `${e.exercise ? 'EXERCIȚIU · ' : ''}Evacuare în curs: ${e.zone}`,
    note: 'Plan de demo: decizia aparține responsabilului de siguranță, platforma doar calculează și propune.',
    time_scale: e.time_scale ?? 1,
  }
}

/** Runs the exercise in force faster than real time, for a demo: its progress, on every screen, follows the plan's minutes. Only an exercise may be accelerated. */
export function accelerate(store: Store, id: string, scale: number): Result<Evacuation> {
  const e = sigurantaState(store).evacuations.find((x) => x.id === id)
  if (!e) return fail('NOT_ACTIVE', 'Evacuarea nu există.')
  if (!e.exercise) return fail('NOT_EXERCISE', 'Doar un exercițiu poate rula accelerat.')
  const next = { ...e, time_scale: Math.min(30, Math.max(1, scale)) }
  patchSiguranta(store, { evacuations: sigurantaState(store).evacuations.map((x) => (x.id === id ? next : x)) })
  return { ok: true, value: next }
}
