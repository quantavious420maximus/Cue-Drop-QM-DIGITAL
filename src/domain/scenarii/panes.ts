import { listCampaigns } from '../clipuri/campaign'
import { participantRows } from '../clipuri/leaderboard'
import { listReports } from '../incident/report'
import { slotsOfAct } from '../logistica/acts'
import { dayTickets } from '../logistica/move'
import type { Store } from '../store'
import { slotWorkPointId } from '../structura/where'
import { currentRun } from './state'
import type { Pane } from './types'
import { ticketing } from '../platform'

export const HEADLINER = 'trupa-nisipul-canta'
export const COACH_FANS = 8

/** The campaign that is running now, or null. */
export const liveCampaign = (store: Store) => listCampaigns(store).find((c) => c.status === 'live') ?? null

/** The newest report of the headliner, whatever state it is in. */
const headlinerReport = (store: Store) => listReports(store).find((r) => r.act === HEADLINER) ?? null

/** The first ticket of the data, by its number: the same one the question scenarios ask with first. */
const firstTicket = (store: Store): string | null => ticketing(store).tickets().sort((a, b) => a.entity_id - b.entity_id)[0]?.barcode ?? null

/** The first holder of a one-day ticket for 8 July (the day of the headliner). New buyers come after it, so the address stays put. */
const firstDayTicket = (store: Store): string | null => dayTickets(store, '2027-07-08')[0]?.barcode ?? null

const ticketPath = (barcode: string | null): string => (barcode ? `/bilet/${barcode}` : '/bilete')

/** The invented buyers from Timișoara of the coach scenario, in the order they accept. */
export function coachFans(store: Store) {
  return [...store.fans.values()]
    .filter((f) => f.city === 'Timișoara' && f.synthetic && f.email.endsWith('@example.test'))
    .sort((a, b) => a.email.localeCompare(b.email, 'ro', { numeric: true }))
    .slice(-COACH_FANS)
}

/** The participant just under the Top 10: the one whose clip climbs in „Un clip explodează”. */
export function climbTarget(store: Store, campaignId: string, now: Date) {
  const ranked = participantRows(store, campaignId, now).filter((r) => r.rank !== null && !r.held)
  return ranked.find((r) => r.rank !== null && r.rank > 10) ?? ranked[ranked.length - 1]
}

const artist: Pane = { id: 'artist', role: 'artist', title: 'Pagina artistului', path: () => `/artist/${HEADLINER}` }
const incidentOrConsole: Pane = {
  id: 'organizator',
  role: 'organizator',
  title: 'Consola organizatorului',
  path: (store) => {
    const report = headlinerReport(store)
    if (report) return `/consola/incident/${report.id}`
    // no incident page yet: the map, open on the stage of the act, so the pin that will pulse is already in view
    const place = slotWorkPointId(store, slotsOfAct(store, HEADLINER)[0])
    return place ? `/control?punct=${encodeURIComponent(place)}` : '/control'
  },
}
const team: Pane = { id: 'echipa', role: 'echipa', title: 'Echipele', path: () => '/echipa' }
const dayFan: Pane = { id: 'client', role: 'client', title: 'Biletul unui fan', path: (store) => ticketPath(firstDayTicket(store)) }
const signals: Pane = { id: 'semnale', role: 'organizator', title: 'Ce arde azi', path: () => '/consola/semnale' }
const firstFan: Pane = { id: 'client', role: 'client', title: 'Biletul unui fan', path: (store) => ticketPath(firstTicket(store)) }

/** Both artist scenarios play with the same four windows. */
export const ARTIST_CAST: Pane[] = [artist, incidentOrConsole, team, dayFan]

export const LAUNCH_CAST: Pane[] = [
  { id: 'organizator', role: 'organizator', title: 'Anti-fraudă', path: () => '/consola/anti-frauda' },
  signals,
  { id: 'public', role: 'public', title: 'Sala de așteptare', path: () => '/lansare' },
]

export const CLIP_CAST: Pane[] = [
  { id: 'public', role: 'public', title: 'Clasamentul campaniei', path: (store) => { const c = liveCampaign(store); return c ? `/campanii/${encodeURIComponent(c.id)}` : '/consola/clipuri' } },
  { id: 'organizator', role: 'organizator', title: 'Clipuri', path: () => '/consola/clipuri' },
  {
    id: 'client',
    role: 'client',
    title: 'Pagina participantului',
    path: (store, now) => {
      const campaign = liveCampaign(store)
      if (!campaign) return '/consola/clipuri'
      const fan = currentRun(store)?.data?.fan ?? climbTarget(store, campaign.id, now)?.fan_id
      return fan ? `/campanii/${encodeURIComponent(campaign.id)}/participant/${encodeURIComponent(fan)}` : `/campanii/${encodeURIComponent(campaign.id)}`
    },
  },
]

export const RULE_CAST: Pane[] = [
  { id: 'juridic', role: 'organizator', title: 'Juridic', path: () => '/consola/juridic' },
  { id: 'suport', role: 'organizator', title: 'Suport', path: () => '/consola/suport' },
  firstFan,
]

export const COACH_CAST: Pane[] = [
  { id: 'organizator', role: 'organizator', title: 'Recomandări', path: () => '/consola/recomandari' },
  {
    id: 'client',
    role: 'client',
    title: 'Fanul din Timișoara',
    // the fan who has just acted; before the fans exist, the list of tickets
    path: (store) => {
      const fans = coachFans(store)
      const done = currentRun(store)?.done_steps ?? 0
      const fan = fans[Math.min(Math.max(done - 2, 0), Math.max(fans.length - 1, 0))]
      const barcode = fan ? ticketing(store).tickets().find((t) => t.customer_email === fan.email)?.barcode ?? null : null
      return ticketPath(barcode)
    },
  },
  signals,
]

export const QUESTION_CAST: Pane[] = [{ id: 'suport', role: 'organizator', title: 'Suport', path: () => '/consola/suport' }, signals, firstFan]
