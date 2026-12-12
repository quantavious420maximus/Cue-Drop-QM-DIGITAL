import { append, journalSize } from './journal'
import { ARCHIVE_COUNTERS, archiveOf } from './journal-archive'
import { frontrowAccreditationCount } from './frontrow/accreditation'
import { hashText } from './studio/engine'
import { COLLECTION_NAMES, createMemoryStore, type Store } from './store'
import { createSeededStore, seedEverything } from './demo-data'

/** The collections a reset never touches: the switches of the stage are the owner's choice, not demo data; the hand-off tokens already used must stay remembered, or a reset would let a link be used again. */
const KEPT = new Set<string>(['ops', 'handoffSeen'])

/** Empties every collection and the journal, except the switches. */
function wipe(store: Store): void {
  for (const name of COLLECTION_NAMES) {
    if (KEPT.has(name)) continue
    const collection = store[name] as { entries(): IterableIterator<[string, unknown]>; delete(key: string): boolean }
    for (const [key] of [...collection.entries()]) collection.delete(key)
  }
  store.journal.clear()
}

/**
 * Puts the store back to the starting data: the shop catalogue, the invented documents, the three demo buyers, the clip campaign, the example
 * coaches, the test programme, the structure, the contractors and the conversations. Everything anybody did since is gone, the journal too, and so
 * are the prepared events and the Bucla collections (links, opens, perks). What is left is what a fresh start builds.
 */
export function resetDemoData(store: Store, now: Date): void {
  wipe(store)
  createSeededStore(store, now)
  seedEverything(store, now)
}

/** A fresh starting store, built the way a fresh start builds it. */
export function freshStore(now: Date): Store {
  const store = createSeededStore(createMemoryStore(), now)
  seedEverything(store, now)
  return store
}

/** Canonical text of a value: object keys sorted, so two equal records give the same text whatever order they were built in. */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v) ?? 'null'
}

/**
 * What differs from one fresh start to the next without meaning anything: the random ids and codes the seeds make (uuids, ticket codes, coupon
 * codes) and the instants they are made at. Masked on both sides before two states are compared, so „the same starting data” means the same
 * records, the same values and the same links between them, whatever their ids were drawn as.
 */
const MASKS: [RegExp, string][] = [
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>'],
  [/\b[0-9A-F]{16}\b/g, '<code>'],
  [/\b[A-Z]{3,8}\d{2}\b/g, '<coupon>'],
  [/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z?/g, '<time>'],
]
const mask = (text: string): string => MASKS.reduce((t, [re, to]) => t.replace(re, to), text)

/** Every collection as a sorted list of its masked records, and the journal as a list of its masked events (their ids dropped). */
export function stateOf(store: Store): { collections: Record<string, string[]>; journal: string[] } {
  const collections: Record<string, string[]> = {}
  for (const name of COLLECTION_NAMES) {
    if (KEPT.has(name)) continue
    const rows: string[] = []
    // the journal's own sequence number is not a record: the journal is compared by what is in it
    for (const [key, value] of (store[name] as { entries(): IterableIterator<[string, unknown]> }).entries()) if (!(name === 'counters' && (key === 'journal_seq' || ARCHIVE_COUNTERS.has(key)))) rows.push(mask(`${key} => ${canon(value)}`))
    collections[name] = rows.sort()
  }
  const journal = store.journal.all().map((e) => mask(canon({ ...e, id: null })))
  return { collections, journal }
}

/** What the reset does to the records of one group of collections. */
export interface ResetRow {
  /** The group, for the label on the screen. */
  group: ResetGroup
  /** Records that exist now and are not in the starting data, new ones and changed ones (a changed record counts here and in `restored`): they are erased. */
  erased: number
  /** Records of the starting data that are missing now or changed: they come back as they were. */
  restored: number
}

/**
 * The groups of the preview. Each collection belongs to exactly one, so the list adds up to everything the reset can touch; a collection that is
 * not named here would be listed under „other” and a test keeps that group empty.
 */
export const GROUPS = {
  orders: ['carts', 'orders', 'tickets', 'fans', 'coupons', 'installmentPlans', 'attempts', 'queue', 'launch', 'drafts', 'riskRules', 'riskConfig', 'products', 'platform', 'platformJournal'],
  support: ['cases', 'documents', 'rules', 'benefits', 'notifications', 'reports', 'teamTasks', 'choices', 'offers', 'priorities'],
  campaigns: ['campaigns', 'participants', 'accounts', 'clips', 'snapshots'],
  studio: ['studioConsents', 'studioScans', 'studioModels', 'studioClips', 'mesajArtist', 'fanStudio', 'creatie'],
  bucla: ['buclaLinks', 'buclaOpens', 'buclaPerks'],
  frontrow: ['frontrow', 'outbox'],
  events: ['evenimente'],
  people: ['oameni', 'locatie'],
  structure: ['directions', 'departments', 'subdepartments', 'posts', 'workPoints', 'procedures', 'decisions', 'structureDrafts', 'structureSnapshots'],
  control: ['control', 'programme', 'teren', 'siguranta', 'qmLog'],
  logistics: ['slots', 'suppliers', 'transports', 'tasks'],
  money: ['firms', 'contracts', 'invoices', 'budgets', 'stockMoves', 'stockRequests'],
  messages: ['threads', 'messages', 'handoffs', 'msgSeen'],
  scenarios: ['scenarioRuns', 'prezentare'],
  counters: ['counters'],
  switches: ['ops', 'handoffSeen'],
} as const satisfies Record<string, readonly (typeof COLLECTION_NAMES)[number][]>

export type ResetGroup = keyof typeof GROUPS | 'journal' | 'other'

const GROUP_OF = new Map<string, ResetGroup>()
for (const [group, names] of Object.entries(GROUPS)) for (const n of names) GROUP_OF.set(n, group as ResetGroup)

export interface ResetPreview {
  rows: ResetRow[]
  /** The events of the journal now and at the start; the reset empties the journal and the starting events come back, then one line says the reset was made. */
  journal: { now: number; start: number }
  /** The demo accreditations Frontrow rewards made: they sit in the people's record (one row), so the table cannot count them; the reset erases them with the Frontrow data and the list says how many. */
  frontrowAccreditations: number
  /** A short number that changes with anything the list says, so a confirmation can only be given for the list the person saw. */
  digest: string
  /** True when there is nothing to undo: the data is already as at the start. */
  clean: boolean
}

/** What a reset would do to this store, worked out against a fresh start. Reads only: nothing is written and nothing is reset. */
export function previewReset(store: Store, now: Date): ResetPreview {
  const now_ = stateOf(store)
  const start = stateOf(freshStore(now))
  const rows = new Map<ResetGroup, ResetRow>()
  const row = (group: ResetGroup): ResetRow => {
    let r = rows.get(group)
    if (!r) rows.set(group, (r = { group, erased: 0, restored: 0 }))
    return r
  }
  for (const name of COLLECTION_NAMES) {
    if (KEPT.has(name)) continue
    const group = GROUP_OF.get(name) ?? 'other'
    const left = new Map<string, number>()
    for (const r of now_.collections[name]) left.set(r, (left.get(r) ?? 0) + 1)
    for (const r of start.collections[name]) {
      const n = left.get(r) ?? 0
      if (n > 0) left.set(r, n - 1)
      else row(group).restored++
    }
    for (const n of left.values()) if (n > 0) row(group).erased += n
  }
  const list = [...rows.values()].filter((r) => r.erased + r.restored > 0)
  const journal = { now: journalSize(store), start: start.journal.length }
  // the line a reset itself writes is not something to undo
  const sinceStart = now_.journal.filter((e) => !e.includes('"type":"demo.reset"'))
  const clean = list.length === 0 && archiveOf(store).archived === 0 && sinceStart.length === start.journal.length && sinceStart.every((e, i) => e === start.journal[i])
  const frontrowAccreditations = frontrowAccreditationCount(store)
  const digest = hashText(canon({ list, journal, frontrowAccreditations })).toString(36)
  return { rows: list, journal, frontrowAccreditations, digest, clean }
}

export type ResetOutcome = { ok: true; preview: ResetPreview } | { ok: false; code: 'NOT_CONFIRMED' | 'STALE'; message: string }

/** The first half of a reset: the digest of the list the person saw must be the digest of the data now. Reads only. */
export function confirmReset(store: Store, digest: string | null | undefined, now: Date): { ok: true; preview: ResetPreview } | { ok: false; code: 'NOT_CONFIRMED' | 'STALE'; message: string } {
  if (!digest) return { ok: false, code: 'NOT_CONFIRMED', message: 'Confirmă mai întâi lista a ceea ce se șterge.' }
  const preview = previewReset(store, now)
  if (preview.digest !== digest) return { ok: false, code: 'STALE', message: 'Datele s-au schimbat de când ai citit lista. Citește-o din nou.' }
  return { ok: true, preview }
}

/** The second half: brings the store back to a fresh start and writes the one line that says who did it. Whoever calls it has kept a copy first. */
export function performReset(store: Store, by: string, preview: ResetPreview, now: Date): void {
  resetDemoData(store, now)
  const erased = preview.rows.reduce((n, r) => n + r.erased, 0)
  const restored = preview.rows.reduce((n, r) => n + r.restored, 0)
  append(store, { type: 'demo.reset', actor: by, subject: 'demo', data: { erased, restored, journal_before: preview.journal.now }, synthetic: true }, now)
}

/**
 * The reset an organiser asks for. It needs the digest of the list the person saw: if the data changed since, it does nothing and says so. It
 * brings the store back to a fresh start and writes one line in the new journal (who, when, how many records went), so the reset itself is
 * recorded; that line is the only difference from a fresh start. (The server actions keep a copy between the two halves; this one is for code that does not.)
 */
export function resetDemo(store: Store, by: string, digest: string | null | undefined, now: Date): ResetOutcome {
  const confirmed = confirmReset(store, digest, now)
  if (!confirmed.ok) return confirmed
  performReset(store, by, confirmed.preview, now)
  return { ok: true, preview: confirmed.preview }
}
