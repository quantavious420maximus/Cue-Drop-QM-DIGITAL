import { append } from '../journal'
import { recordDecision } from '../structura/decisions'
import { postIdOf } from '../structura/roles'
import { slotWorkPointId } from '../structura/where'
import { getFan } from '../spine/fans'
import { actSlug } from '../logistica/acts'
import { applyMove, dayTickets } from '../logistica/move'
import { showSlotTime, shiftLocal } from '../logistica/time'
import type { Notification, Slot } from '../logistica/types'
import type { Store } from '../store'
import { incidentOptions, type IncidentOption } from './options'
import { getReport } from './report'
import { incidentNotice } from './texts'
import { CHOICE_LABEL, FAN_CHOICES, minutesText, REASON_LABEL, TEAMS, type ArtistReport, type Decision, type FanChoiceKind, type Result, type Team, type TeamTask } from './types'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export interface DecideInput {
  option: string
  fan_choices: string[]
  by: string
}

export interface Decided {
  report: ArtistReport
  option: IncidentOption
  tasks: TeamTask[]
  notified: number
}

/** The tasks of the decision: at least one for each of the four teams, with titles built from the facts. */
function taskTitles(store: Store, option: IncidentOption, before: Slot, after: Slot, choices: FanChoiceKind[], tickets: number): Record<Team, string[]> {
  const act = before.act
  const transports = option.impact.transports
  const transport: string[] = transports.map((t) =>
    option.kind === 'anuleaza'
      ? `Anulează sau reprogramează „${t.label}”: concertul „${act}” nu mai are loc`
      : option.kind === 'inlocuieste'
        ? `Verifică „${t.label}” pentru „${after.act}”, care cântă în locul lui „${act}”`
        : `Reprogramează „${t.label}” la ${showSlotTime(shiftLocal(t.departs_at, option.impact.shift_minutes))}`,
  )
  if (transport.length === 0) transport.push(`Confirmă furnizorului de transport că pentru „${act}” nu e nimic de schimbat`)

  const tehnic: string[] =
    option.kind === 'anuleaza'
      ? [`Scoate „${act}” din planul de scenă și de sunet, scena ${before.stage}`]
      : option.kind === 'inlocuieste'
        ? [`Pregătește scena ${before.stage} pentru „${after.act}” (cerințe tehnice noi)`]
        : [`Mută proba de sunet și lumina pentru „${act}” la ${showSlotTime(after.starts_at)}`]

  const materials = option.impact.materials.length
  const comunicare: string[] =
    option.kind === 'anuleaza'
      ? [`Publică anularea concertului „${act}” și actualizează programul public`]
      : option.kind === 'inlocuieste'
        ? [`Anunță că „${after.act}” cântă în locul lui „${act}”`]
        : [`Anunță noua oră a lui „${act}” pe canalele festivalului`]
  if (materials > 0) comunicare.push(`Actualizează ${plural(materials, 'materialul de campanie legat', 'materialele de campanie legate')} de „${act}”`)

  const suport = [`Răspunde fanilor cu bilet de o zi pentru ${before.day}: ${plural(tickets, 'bilet anunțat', 'bilete anunțate')}`]
  if (choices.includes('rambursare')) suport.push('Analizează cererile de rambursare: le hotărăște un om, nimic nu se rambursează automat')
  return { transport, tehnic, comunicare, suport }
}

/** Changes the programme as the option says. For a move this also shifts the transports and the open tasks of the slot. */
function applyOption(store: Store, option: IncidentOption, by: string, now: Date): Result<{ before: Slot; after: Slot }> {
  const before = store.slots.get(option.slot_id) as Slot
  if (option.kind === 'muta' || option.kind === 'alt_interval') {
    const moved = applyMove(store, before.id, option.new_starts_at as string, by, now, { notify: false })
    return moved.ok ? { ok: true, value: { before, after: moved.value.slot } } : moved
  }
  if (option.kind === 'inlocuieste' && option.replacement) {
    const swap = (text: string) => text.split(before.act).join(option.replacement?.name ?? before.act)
    const after: Slot = { ...before, act: option.replacement.name, change: { kind: 'inlocuit', at: now.toISOString(), from_act: before.act } }
    store.slots.set(after.id, after)
    for (const t of option.impact.transports) store.transports.set(t.id, { ...t, label: swap(t.label) })
    for (const t of option.impact.tasks) store.tasks.set(t.id, { ...t, title: swap(t.title) })
    append(store, { type: 'slot.replaced', actor: by, subject: `slot:${after.id}`, data: { from_act: before.act, act: after.act }, synthetic: true }, now)
    return { ok: true, value: { before, after } }
  }
  const after: Slot = { ...before, change: { kind: 'anulat', at: now.toISOString() } }
  store.slots.set(after.id, after)
  append(store, { type: 'slot.cancelled', actor: by, subject: `slot:${after.id}`, data: { act: before.act, starts_at: before.starts_at }, synthetic: true }, now)
  return { ok: true, value: { before, after } }
}

/**
 * The organiser picks one option and ticks what the one-day ticket holders may choose. Applies the programme change,
 * makes the teams' tasks, tells every affected ticket (with the choices), marks the report „în lucru” and writes
 * `incident.decided` and one `team.task_created` per task. A cancellation needs at least one choice for the fans.
 */
export function decideIncident(store: Store, reportId: string, input: DecideInput, now: Date): Result<Decided> {
  const report = getReport(store, reportId)
  if (!report) return fail({ code: 'REPORT_NOT_FOUND', message: `Anunțul ${reportId} nu există.` })
  if (report.status !== 'nou') return fail({ code: 'ALREADY_DECIDED', message: 'Pentru anunțul acesta s-a hotărât deja.' })
  const all = incidentOptions(store, reportId, now)
  const option = all.find((o) => o.id === input.option)
  if (!option) return fail({ code: 'OPTION_NOT_FOUND', message: 'Varianta aleasă nu mai e valabilă. Reîncarcă pagina și alege din nou.' })
  const unknown = input.fan_choices.filter((c) => !(FAN_CHOICES as readonly string[]).includes(c))
  if (unknown.length > 0) return fail({ code: 'BAD_FAN_CHOICE', message: 'Alegerile pentru fani pot fi: altă zi, beneficiu sau rambursare.' })
  const choices = FAN_CHOICES.filter((c) => input.fan_choices.includes(c))
  if (report.kind === 'anulare' && choices.length === 0) return fail({ code: 'FAN_CHOICE_REQUIRED', message: 'Bifează cel puțin o alegere pentru fanii cu bilet: altă zi, beneficiu sau rambursare.' })

  const applied = applyOption(store, option, input.by, now)
  if (!applied.ok) return applied
  const { before, after } = applied.value

  // every one-day ticket for the day of the slot, as it was before the change
  const tickets = dayTickets(store, before.day)
  const text = incidentNotice(option.kind, after, before, choices)
  for (const t of tickets) {
    const n: Notification = {
      id: `notification:${crypto.randomUUID()}`,
      fan_id: getFan(store, t.customer_email)?.id ?? t.customer_email,
      barcode: t.barcode,
      text,
      created_at: now.toISOString(),
      read: false,
      ...(choices.length > 0 ? { incident: { report_id: report.id, choices } } : {}),
    }
    store.notifications.set(n.id, n)
    append(store, { type: 'incident.notified', actor: input.by, subject: `ticket:${t.barcode}`, data: { report_id: report.id, act_name: before.act, choices }, synthetic: true }, now)
  }
  if ((option.kind === 'muta' || option.kind === 'alt_interval') && tickets.length > 0) {
    append(store, { type: 'support.notice', actor: input.by, subject: `slot:${after.id}`, data: { act: after.act, from: before.starts_at, to: after.starts_at, fans: new Set(tickets.map((t) => t.customer_email)).size, tickets: tickets.length }, synthetic: true }, now)
  }

  const titles = taskTitles(store, option, before, after, choices, tickets.length)
  const tasks: TeamTask[] = []
  for (const team of TEAMS) {
    titles[team].forEach((title, i) => {
      const task: TeamTask = { id: `teamtask:${report.id}:${team}:${i + 1}`, report_id: report.id, team, title, status: 'de_facut', taken_by: null, created_at: now.toISOString(), done_at: null }
      store.teamTasks.set(task.id, task)
      tasks.push(task)
      append(store, { type: 'team.task_created', actor: input.by, subject: `team:${team}`, data: { task_id: task.id, report_id: report.id, team, title }, synthetic: true }, now)
    })
  }

  const decision: Decision = { option: option.id, option_kind: option.kind, option_label: option.label, fan_choices: choices, by: input.by, at: now.toISOString(), tickets_notified: tickets.length }
  const next: ArtistReport = { ...report, status: 'in_lucru', decision }
  store.reports.set(report.id, next)
  append(
    store,
    { type: 'incident.decided', actor: input.by, subject: `report:${report.id}`, data: { report_id: report.id, act: actSlug(report.act_name), act_name: report.act_name, kind: option.kind, option: option.id, option_label: option.label, fan_choices: choices, tasks: tasks.length, tickets: tickets.length }, synthetic: true },
    now,
  )
  recordDecision(
    store,
    {
      what: report.kind === 'anulare' ? `${report.act_name}: artistul a anunțat că nu mai poate ajunge` : `${report.act_name}: artistul a anunțat o întârziere de ${minutesText(report.minutes ?? 0)}`,
      where_work_point_id: slotWorkPointId(store, before) ?? 'central',
      proposed_by_post_id: postIdOf(store, 'Artist liaison', '23a.1.1.1'),
      based_on: `Anunțul artistului ${report.id}${report.reason ? `, motiv: ${REASON_LABEL[report.reason]}` : ''}.`,
      options: all.map((o) => ({ label: o.label, consequence: o.sentence })),
      decided_by_post_id: postIdOf(store, 'Director artistic', 'F20'),
      chosen: option.label,
      why: choices.length > 0 ? `Hotărât de organizator în consolă, cu alegeri pentru fani: ${choices.map((c) => CHOICE_LABEL[c]).join(', ')}.` : 'Hotărât de organizator în consolă.',
      informed_post_ids: [postIdOf(store, 'Artist Transport Manager', 'F25'), postIdOf(store, 'Director tehnic', 'F28'), postIdOf(store, 'Director comunicare', 'F75'), postIdOf(store, 'Guest Services Manager', 'F56')],
      tasks: tasks.map((t) => t.title),
      changed: `${option.label}. ${plural(tickets.length, 'bilet anunțat', 'bilete anunțate')}, ${plural(tasks.length, 'sarcină', 'sarcini')} pentru echipe.`,
      source: 'incident',
      by: input.by,
    },
    now,
  )
  return { ok: true, value: { report: next, option, tasks, notified: tickets.length } }
}
