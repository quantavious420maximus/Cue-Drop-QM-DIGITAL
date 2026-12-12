import { minutesText } from '../incident/types'
import { listReports } from '../incident/report'
import { accountNetworks } from '../antifrauda/networks'
import { getLaunch, launchActive } from '../antifrauda/launch'
import { detectConflicts } from '../juridic/conflicts'
import { pendingRules } from '../juridic/ingest'
import { launchReadiness } from '../lansare/readiness'
import { listDrafts } from '../lansare/prepare'
import { listTasks } from '../logistica/program'
import { sentNotices } from '../logistica/notify'
import { addDays, dayOf, showDue, showSlotTime } from '../logistica/time'
import { unsoldStock } from '../recomandari/stats'
import type { Store } from '../store'
import { slotWorkPointId, taskWorkPointId } from '../structura/where'
import type { Severity, Signal } from './types'

const DAY_MS = 24 * 60 * 60 * 1000

/** The wall-clock time the programme uses (`YYYY-MM-DDTHH:MM`), taken from `now` as it is, with no time zone. */
const localNow = (now: Date): string => now.toISOString().slice(0, 16)

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

function contradictions(store: Store): Signal[] {
  // Only the invented documents: the real ones are a test of extraction, not something to show on stage.
  return detectConflicts(store, { dataset: 'inventat' }).map((c) => ({
    id: `juridic:conflict:${c.id}`,
    source: 'juridic',
    severity: 3,
    title: `Contradicție la „${c.key}”`,
    detail: c.rules.map((r) => `${r.value} în ${r.document}`).join(' și '),
    due_at: null,
    href: '/consola/juridic',
    rule_key: c.key,
  }))
}

function pendingConfirmation(store: Store): Signal[] {
  const dataset = new Map([...store.documents.values()].map((d) => [d.name, d.dataset]))
  const byDocument = new Map<string, number>()
  // The rules of a launch regulation are counted in its own checklist.
  for (const r of pendingRules(store)) if (dataset.get(r.document) !== 'lansare') byDocument.set(r.document, (byDocument.get(r.document) ?? 0) + 1)
  return [...byDocument].map(([document, n]) => ({
    id: `juridic:pending:${document}`,
    source: 'juridic',
    severity: 1,
    title: `Reguli de confirmat în „${document}”`,
    detail: `${plural(n, 'regulă așteaptă', 'reguli așteaptă')} confirmarea unui om. Până atunci nu se aplică.`,
    due_at: null,
    href: '/consola/juridic',
  }))
}

function openCases(store: Store): Signal[] {
  return [...store.cases.values()]
    .filter((c) => c.status === 'open')
    .map((c) => ({
      id: `suport:case:${c.id}`,
      source: 'suport' as const,
      severity: (c.reason === 'conflict' ? 3 : 2) as Severity,
      title: `Caz de suport deschis: „${clip(c.question, 70)}”`,
      detail:
        c.reason === 'conflict'
          ? 'Regulile se contrazic, deci răspunsul nu poate fi dat din regulament. Îl hotărăște un om.'
          : c.reason === 'no_rule'
            ? 'Nu există o regulă confirmată pentru această întrebare.'
            : 'Întrebarea cere un om.',
      due_at: null,
      href: '/consola/suport',
    }))
}

function clipsToModerate(store: Store): Signal[] {
  const byCampaign = new Map<string, number>()
  for (const c of store.clips.values()) if (c.moderation === 'flagged') byCampaign.set(c.campaign_id, (byCampaign.get(c.campaign_id) ?? 0) + 1)
  return [...byCampaign].map(([campaignId, n]) => ({
    id: `clipuri:moderare:${campaignId}`,
    count: n,
    source: 'clipuri',
    severity: 2,
    title: `${plural(n, 'clip așteaptă', 'clipuri așteaptă')} moderarea`,
    detail: `Campania „${store.campaigns.get(campaignId)?.title ?? campaignId}”: clipurile marcate nu intră în clasament până nu le verifică un om.`,
    due_at: null,
    href: `/consola/clipuri?c=${encodeURIComponent(campaignId)}`,
  }))
}

function stoppedInLaunch(store: Store): Signal[] {
  if (!launchActive(store)) return []
  const since = getLaunch(store).started_at ?? ''
  const stopped = [...store.attempts.values()].filter((r) => r.decision !== 'trece' && !r.cleared && r.scored_at >= since).length
  if (stopped === 0) return []
  return [
    {
      id: 'antifrauda:lansare-oprite',
      source: 'antifrauda',
      severity: 2,
      title: `Lansare în desfășurare: ${plural(stopped, 'încercare oprită', 'încercări oprite')}`,
      detail: 'Încercările au primit un pas în plus sau au mers în coada lentă. Un om poate debloca un cont.',
      due_at: null,
      href: '/consola/anti-frauda',
    },
  ]
}

function networks(store: Store): Signal[] {
  return accountNetworks(store).map((n) => ({
    id: `antifrauda:retea:${n.id}`,
    source: 'antifrauda',
    severity: 2,
    title: `Rețea de ${n.members.length} conturi legate între ele`,
    detail: n.explanation,
    due_at: null,
    href: '/consola/anti-frauda',
  }))
}

function tasks(store: Store, now: Date): Signal[] {
  const today = localNow(now)
  const soon = `${addDays(dayOf(today), 3)}${today.slice(10)}`
  const out: Signal[] = []
  for (const t of listTasks(store)) {
    if (t.status !== 'de_facut' || t.due_at > soon) continue
    const late = t.due_at < today
    const place = taskWorkPointId(store, t)
    out.push({
      id: `logistica:sarcina:${t.id}`,
      source: 'logistica',
      severity: late ? 3 : 2,
      title: `${late ? 'Sarcină întârziată' : 'Sarcină în următoarele 3 zile'}: ${clip(t.title, 80)}`,
      detail: `Responsabil: ${t.owner}. Termen: ${showDue(t.due_at)}.`,
      due_at: t.due_at,
      href: '/consola/logistica',
      ...(place ? { work_point_id: place } : {}),
    })
  }
  return out
}

function draftsNotReady(store: Store): Signal[] {
  const out: Signal[] = []
  for (const d of listDrafts(store)) {
    if (d.status !== 'pregatit') continue
    const r = launchReadiness(store, d.id)
    if (!r.ok || r.value.ready) continue
    out.push({
      id: `lansare:pregatire:${d.id}`,
      source: 'lansare',
      severity: 1,
      title: `Lansarea „${d.event}” nu e pregătită`,
      detail: `De rezolvat: ${r.value.open.map((o) => o.label.toLowerCase()).join(', ')}.`,
      due_at: null,
      // the launch page opens the draft the address names (`?cod=`, the id without its prefix)
      href: `/consola/lansare?cod=${encodeURIComponent(d.id.replace(/^launch:/, ''))}`,
    })
  }
  return out
}

function unsold(store: Store): Signal[] {
  const rows = unsoldStock(store)
  if (rows.length === 0) return []
  const names = rows.slice(0, 3).map((r) => r.title).join(', ')
  return [
    {
      id: 'recomandari:stoc-fara-oferte',
      count: rows.length,
      source: 'recomandari',
      severity: 1,
      title: `${plural(rows.length, 'articol are', 'articole au')} stoc și nicio ofertă acceptată`,
      detail: `${names}${rows.length > 3 ? ' și altele' : ''}.`,
      due_at: null,
      href: '/consola/recomandari',
    },
  ]
}

function movedProgramme(store: Store, now: Date): Signal[] {
  const since = now.getTime() - DAY_MS
  const told = new Map<string, number>()
  for (const n of sentNotices(store)) told.set(`${n.slot_id}|${n.at}`, n.fans)
  return store.journal
    .all()
    .filter((e) => e.type === 'slot.moved' && Date.parse(e.at) > since && Date.parse(e.at) <= now.getTime())
    .map((e) => {
      const slotId = e.subject.replace(/^slot:/, '')
      const fans = told.get(`${slotId}|${e.at}`) ?? 0
      const place = slotWorkPointId(store, store.slots.get(slotId))
      return {
        id: `logistica:mutat:${e.id}`,
        source: 'logistica' as const,
        severity: 1 as const,
        title: `Program mutat: ${String(e.data.act)}`,
        detail: `De la ${showSlotTime(String(e.data.from))} la ${showSlotTime(String(e.data.to))}. ${plural(fans, 'fan anunțat', 'fani anunțați')}.`,
        due_at: null,
        href: '/consola/suport',
        ...(place ? { work_point_id: place } : {}),
      }
    })
}

/** What artists told the organiser: a new message is the top signal; one the teams are working on stays until every task is done. */
function artistReports(store: Store): Signal[] {
  const out: Signal[] = []
  for (const r of listReports(store)) {
    if (r.status === 'rezolvat') continue
    const href = `/consola/incident/${r.id}`
    const place = slotWorkPointId(store, store.slots.get(r.slot_id))
    const where = place ? { work_point_id: place } : {}
    if (r.status === 'nou') {
      out.push({
        id: `incident:${r.id}`,
        source: 'logistica',
        severity: 3,
        pinned: true,
        title: r.kind === 'anulare' ? `${r.act_name} nu mai poate ajunge` : `${r.act_name} întârzie ${minutesText(r.minutes ?? 0)}`,
        detail: 'Artistul a anunțat organizatorul și așteaptă un răspuns. Hotărăște ce se întâmplă mai departe.',
        due_at: null,
        href,
        ...where,
      })
    } else {
      const tasks = [...store.teamTasks.values()].filter((t) => t.report_id === r.id)
      out.push({
        id: `incident:${r.id}`,
        source: 'logistica',
        severity: 2,
        title: `Incident în lucru: ${r.act_name}`,
        detail: `${tasks.filter((t) => t.status === 'gata').length} din ${plural(tasks.length, 'sarcină', 'sarcini')} sunt gata.`,
        due_at: null,
        href,
        ...where,
      })
    }
  }
  return out
}

/** Most urgent first; then the nearest deadline (those without one last); then by title. */
export function compareSignals(a: Signal, b: Signal): number {
  if (a.severity !== b.severity) return b.severity - a.severity
  if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1
  if (a.due_at !== b.due_at) {
    if (a.due_at === null) return 1
    if (b.due_at === null) return -1
    return a.due_at.localeCompare(b.due_at)
  }
  return a.title.localeCompare(b.title, 'ro') || a.id.localeCompare(b.id)
}

/** What needs an organiser today, worked out now from the other features' own functions. Nothing is stored. */
export function signalsToday(store: Store, now: Date): Signal[] {
  return [
    ...contradictions(store),
    ...pendingConfirmation(store),
    ...openCases(store),
    ...clipsToModerate(store),
    ...stoppedInLaunch(store),
    ...networks(store),
    ...tasks(store, now),
    ...draftsNotReady(store),
    ...unsold(store),
    ...movedProgramme(store, now),
    ...artistReports(store),
  ].sort(compareSignals)
}
