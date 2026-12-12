import { toCsv, type Cell } from '../bani/csv'
import { feedTotals } from './feed'
import { rankArtist } from './leaderboard'
import { missionState, type MissionState } from './missions'
import { missionResults } from './queries'
import type { FrontrowState, JournalEntry, MissionType } from './state'

/** The tables of the Rezultate view that can be downloaded: per mission and per artist. */
export const FRONTROW_TABLES = ['pe-misiune', 'pe-artist'] as const
export type FrontrowTable = (typeof FRONTROW_TABLES)[number]
export const isFrontrowTable = (v: unknown): v is FrontrowTable => typeof v === 'string' && (FRONTROW_TABLES as readonly string[]).includes(v)

/** Said on every row of every file: the views are a model and the data is demo. */
export const FRONTROW_NOTE = 'Date demo: fani, postări și vizualizări de test. Vizualizările sunt un model, nu o măsurătoare din vreo rețea.'
const VIEWS_HEAD = 'Vizualizări (MODEL, nu măsurate)'
/** The columns added on 1 December, always after the older ones: replies confirmed in the feed (a simulated check) and the points they gave. */
const REPLIES_HEAD = 'Răspunsuri în feed (verificare simulată)'
const REPLY_POINTS_HEAD = 'Puncte din răspunsuri în feed'
const TICKET_HEAD = 'Au bilet (aceiași fani, da/nu)'
/** How many of the most active fans a row names. */
export const TOP_FANS = 3

const TYPE_WORD: Record<MissionType, string> = { creare: 'creare', interactiune: 'interacțiune', invitatie: 'invitație' }
const STATE_WORD: Record<MissionState, string> = { open: 'deschisă', closed: 'închisă', expired: 'expirată', proposed: 'propusă', declined: 'refuzată', retired: 'scoasă' }

/**
 * A text cell that a spreadsheet must never run as a formula. Names and titles are typed by people, so every text that starts with `=`, `+`, `-`
 * or `@` (or a tab or carriage return) gets a leading apostrophe, digits after a minus sign included (`-1+1` is a formula too).
 */
export const safeText = (text: string): string => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text)

/** The mission a journal line counts for: points of a post (approval, views), of a reaction to it (the old like and comment) and of a reply to it in the feed. Null for referrals, bonuses, spending and adjustments. */
function missionOfEntry(state: FrontrowState, e: JournalEntry): string | null {
  let submissionId: string | undefined
  if (e.reason === 'submission_approved' || e.reason === 'views') submissionId = e.ref.split('#')[0]
  else if (e.reason === 'like' || e.reason === 'comment') submissionId = state.reactions.find((r) => r.id === e.ref)?.submissionId
  else if (e.reason === 'feed_reply') submissionId = state.replies.find((r) => r.id === e.ref)?.postId // an artist's post is no submission: it finds no mission
  return submissionId ? (state.submissions.find((s) => s.id === submissionId)?.missionId ?? null) : null
}

/** Points given (only what was added to a fan's balance, never what was spent) and the fans who earned the most, per mission. */
function pointsPerMission(state: FrontrowState): Map<string, { total: number; fans: Map<string, number> }> {
  const out = new Map<string, { total: number; fans: Map<string, number> }>()
  for (const e of state.journal) {
    if (e.delta <= 0) continue
    const missionId = missionOfEntry(state, e)
    if (!missionId) continue
    const row = out.get(missionId) ?? { total: 0, fans: new Map<string, number>() }
    row.total += e.delta
    row.fans.set(e.fanId, (row.fans.get(e.fanId) ?? 0) + e.delta)
    out.set(missionId, row)
  }
  return out
}

const idNo = (id: string): number => Number(id.slice(2)) || 0

/** The best `TOP_FANS` fans of one mission by points given, the older fan first on a tie (what the console's Rezultate view lists and the file's „Cei mai activi fani” column names). */
export function missionTopFans(state: FrontrowState, missionId: string): { fanId: string; name: string; points: number }[] {
  const fans = pointsPerMission(state).get(missionId)?.fans ?? new Map<string, number>()
  return [...fans.entries()]
    .sort((a, b) => b[1] - a[1] || idNo(a[0]) - idNo(b[0]))
    .slice(0, TOP_FANS)
    .map(([fanId, points]) => ({ fanId, name: state.fans.find((f) => f.id === fanId)?.name ?? fanId, points }))
}

/** „Corina D. (da), Radu M. (nu)”: the same fans in the same order, and only whether each holds a ticket (worked out from the orders). Never an e-mail. */
function ticketText(state: FrontrowState, fans: ReadonlyMap<string, number>, holders: ReadonlyMap<string, boolean>): string {
  return [...fans.entries()]
    .sort((a, b) => b[1] - a[1] || idNo(a[0]) - idNo(b[0]))
    .slice(0, TOP_FANS)
    .map(([id]) => `${state.fans.find((f) => f.id === id)?.name ?? id} (${holders.get(id) ? 'da' : 'nu'})`)
    .join(', ')
}

/** „Corina D. (100 p), Radu M. (20 p)”: the best `TOP_FANS`, the older fan first on a tie, empty when nobody has points. */
function fansText(state: FrontrowState, fans: ReadonlyMap<string, number>): string {
  return [...fans.entries()]
    .sort((a, b) => b[1] - a[1] || idNo(a[0]) - idNo(b[0]))
    .slice(0, TOP_FANS)
    .map(([id, p]) => `${state.fans.find((f) => f.id === id)?.name ?? id} (${p} p)`)
    .join(', ')
}

/**
 * One table of the Rezultate view as a file (`;` between fields, UTF-8 with a BOM, formulas neutralised). Every row carries the note that the views are a
 * model and the data is demo; the column of views says MODEL in its own header.
 */
export function frontrowCsv(state: FrontrowState, table: FrontrowTable, now: Date, holders: ReadonlyMap<string, boolean> = new Map()): { filename: string; body: string } {
  const filename = `scena-frontrow-${table}.csv`
  const earned = pointsPerMission(state)
  const results = missionResults(state)
  if (table === 'pe-misiune') {
    const rows = results.map((r): Cell[] => [
      safeText(r.mission.title),
      safeText(r.artist?.name ?? ''),
      TYPE_WORD[r.mission.type],
      STATE_WORD[missionState(r.mission, now)],
      r.mission.deadline.slice(0, 10),
      r.submissions,
      r.approved,
      r.pending,
      r.rejected,
      r.modelViews,
      earned.get(r.mission.id)?.total ?? 0,
      safeText(fansText(state, earned.get(r.mission.id)?.fans ?? new Map())),
      safeText(ticketText(state, earned.get(r.mission.id)?.fans ?? new Map(), holders)),
      FRONTROW_NOTE,
      r.feedReplies,
      r.feedPoints,
    ])
    return { filename, body: toCsv(['Misiune', 'Artist', 'Tip', 'Stare', 'Termen', 'Postări', 'Aprobate', 'De aprobat', 'Respinse', VIEWS_HEAD, 'Puncte date', 'Cei mai activi fani', TICKET_HEAD, 'Nota', REPLIES_HEAD, REPLY_POINTS_HEAD], rows) }
  }
  const rows = state.artists.map((a): Cell[] => {
    const own = results.filter((r) => r.mission.artistId === a.id)
    const fans = new Map<string, number>()
    let given = 0
    for (const r of own) {
      const m = earned.get(r.mission.id)
      if (!m) continue
      given += m.total
    }
    // the same ranking the artist's board shows: only points earned for this artist count
    for (const f of rankArtist(state, a.id, { kind: 'total' })) fans.set(f.fanId, f.points)
    const feed = feedTotals(state, a.id)
    const bonus = state.journal.filter((e) => e.reason === 'bonus' && e.ref.startsWith(`${a.id}:`)).reduce((n, e) => n + e.delta, 0)
    return [
      safeText(a.name),
      own.length,
      own.reduce((n, r) => n + r.submissions, 0),
      own.reduce((n, r) => n + r.approved, 0),
      own.reduce((n, r) => n + r.pending, 0),
      own.reduce((n, r) => n + r.rejected, 0),
      own.reduce((n, r) => n + r.modelViews, 0),
      given,
      bonus,
      safeText(fansText(state, fans)),
      safeText(ticketText(state, fans, holders)),
      FRONTROW_NOTE,
      feed.replies,
      feed.points,
      feed.posts,
    ]
  })
  return { filename, body: toCsv(['Artist', 'Misiuni aprobate', 'Postări', 'Aprobate', 'De aprobat', 'Respinse', VIEWS_HEAD, 'Puncte date (din misiuni)', 'Bonus de săptămână acordat', 'Cei mai activi fani', TICKET_HEAD, 'Nota', REPLIES_HEAD, REPLY_POINTS_HEAD, 'Postări ale artistului în feed'], rows) }
}
