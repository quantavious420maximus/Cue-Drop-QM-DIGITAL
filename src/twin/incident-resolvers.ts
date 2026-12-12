import { allows, NOT_AUTHORIZED, ownsTicket } from '../domain/acces/access'
import { decideIncident } from '../domain/incident/decide'
import { chooseFanOption, fanChoiceCounts } from '../domain/incident/fan-choice'
import { incidentOptions } from '../domain/incident/options'
import { getReport, listReports, reportFromArtist } from '../domain/incident/report'
import { finishTeamTask, listTeamTasks, takeTeamTask } from '../domain/incident/team'
import { TEAMS, type ArtistReport, type TeamTask } from '../domain/incident/types'
import type { Store } from '../domain/store'
import type { Result } from '../domain/types'
import { accessOf, type TwinContext } from './live-resolvers'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)
const refused = [NOT_AUTHORIZED]

/** Who acts in the demo when the session is the owner's. */
const DEMO_ORGANIZER = 'organizator:demo'
const DEMO_TEAM = 'echipa:demo'

export function mapReport(r: ArtistReport) {
  return { ...r }
}

const mapTask = (t: TeamTask) => ({ ...t })

/**
 * Thin resolvers for the artist's report, the organiser's decision, the fans' choices and the teams' tasks.
 * Every one checks the session again, whatever the route did before: an artist only for its own act, a client only on
 * its own ticket, the organiser (or the owner) for the decision, the team or the organiser for the tasks.
 */
export function createIncidentResolvers(store: Store, now: () => Date) {
  const actor = (ctx: TwinContext | undefined, fallback: string) => {
    const a = accessOf(ctx)
    return a?.kind === 'role' ? `${a.claim.role}:demo` : fallback
  }
  const view = (reportId: string) => {
    const report = getReport(store, reportId)
    return report
      ? {
          report: mapReport(report),
          options: incidentOptions(store, reportId, now()).map((o) => ({ id: o.id, kind: o.kind, label: o.label, new_starts_at: o.new_starts_at, replacement: o.replacement?.name ?? null, sentence: o.sentence, transports: o.impact.transports.length, tasks: o.impact.tasks.length, day_tickets: o.impact.day_tickets, materials: o.impact.materials.length })),
          counts: fanChoiceCounts(store, reportId),
          tasks: listTeamTasks(store, { report_id: reportId }).map(mapTask),
        }
      : null
  }
  return {
    Query: {
      scena_incidents: (_: unknown, __: unknown, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? listReports(store).map(mapReport) : []),
      scena_incident: (_: unknown, a: { id: string }, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? view(a.id) : null),
      scena_teamTasks: (_: unknown, a: { team?: string | null }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'echipa', 'organizator')) return []
        const team = TEAMS.find((t) => t === a.team)
        return listTeamTasks(store, team ? { team } : {}).map(mapTask)
      },
    },
    Mutation: {
      scena_reportFromArtist: (_: unknown, a: { act: string; kind: string; minutes?: number | null; reason?: string | null; note?: string | null }, ctx?: TwinContext) => {
        const access = accessOf(ctx)
        const mine = access?.kind === 'owner' || (access?.kind === 'role' && access.claim.role === 'artist' && access.claim.sub === a.act)
        if (!mine) return { report: null, user_errors: refused }
        const r = reportFromArtist(store, { act: a.act, kind: a.kind, minutes: a.minutes, reason: a.reason, note: a.note }, now())
        return { report: r.ok ? mapReport(r.value) : null, user_errors: errorsOf(r) }
      },
      scena_decideIncident: (_: unknown, a: { reportId: string; option: string; fanChoices: string[] }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'organizator')) return { report: null, tasks: [], notified: 0, user_errors: refused }
        const r = decideIncident(store, a.reportId, { option: a.option, fan_choices: a.fanChoices, by: actor(ctx, DEMO_ORGANIZER) }, now())
        return r.ok ? { report: mapReport(r.value.report), tasks: r.value.tasks.map(mapTask), notified: r.value.notified, user_errors: [] } : { report: null, tasks: [], notified: 0, user_errors: r.errors }
      },
      scena_chooseFanOption: (_: unknown, a: { barcode: string; choice: string; detail?: string | null }, ctx?: TwinContext) => {
        if (!ownsTicket(store, accessOf(ctx), a.barcode)) return { choice: null, case_id: null, user_errors: refused }
        const r = chooseFanOption(store, a.barcode, a.choice, a.detail ?? '', now())
        return r.ok ? { choice: r.value.choice, case_id: r.value.case_id, user_errors: [] } : { choice: null, case_id: null, user_errors: r.errors }
      },
      scena_takeTeamTask: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'echipa', 'organizator')) return { task: null, user_errors: refused }
        const r = takeTeamTask(store, a.id, actor(ctx, DEMO_TEAM), now())
        return { task: r.ok ? mapTask(r.value) : null, user_errors: errorsOf(r) }
      },
      scena_finishTeamTask: (_: unknown, a: { id: string }, ctx?: TwinContext) => {
        if (!allows(accessOf(ctx), 'echipa', 'organizator')) return { task: null, user_errors: refused }
        const r = finishTeamTask(store, a.id, actor(ctx, DEMO_TEAM), now())
        return { task: r.ok ? mapTask(r.value) : null, user_errors: errorsOf(r) }
      },
    },
  }
}

