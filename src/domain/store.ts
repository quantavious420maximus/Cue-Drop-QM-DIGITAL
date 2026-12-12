import type { Campaign, Clip, ConnectedAccount, Participant, ViewSnapshot } from './clipuri/types'
import type { AttemptRecord, LaunchState, QueueEntry, RiskRule, Thresholds } from './antifrauda/types'
import type { Document } from './juridic/types'
import type { LaunchDraft } from './lansare/types'
import type { Notification, Slot, Supplier, Task, Transport } from './logistica/types'
import type { ArtistReport, FanChoice, TeamTask } from './incident/types'
import type { Offer, Priority } from './recomandari/types'
import type { ProgrammeSet } from './control/programme'
import type { ControlState } from './control/types'
import type { LocationRecord } from './locatie/consent'
import type { Budget, Contract, Firm, Invoice, RestockRequest, StockMove } from './financiar/types'
import type { Handoff, Message, MessageSeen, Thread } from './mesaje/types'
import type { TerenState } from './teren/types'
import type { SigurantaState } from './siguranta/types'
import type { OameniState } from './oameni/types'
import type { EventRecord } from './evenimente/types'
import type { ClipLink, LinkOpen, PerkRecord } from './bucla/types'
import type { FrontrowRecord } from './frontrow/state'
import type { QmLog } from './qm/log'
import type { ArtistModel, Clip as StudioClip, Scan as StudioScan, StudioConsent } from './studio/types'
import type { StructureSnapshot } from './structura/builder/apply'
import type { StructureDraft } from './structura/builder/draft'
import type { Decision, Department, Direction, LiveProcedure, Post, SubDepartment, WorkPoint } from './structura/types'
import type { ScenarioRun } from './scenarii/types'
import type { OpsRecord } from './ops/types'
import type { MesajRecord } from './mesaj-artist/types'
import type { PitchState } from './prezentare/state'
import type { CreatieRecord } from './creatie/types'
import type { StudioRecord } from './fanstudio/types'
import type { Benefit, Cart, FanProfile, InstallmentPlan, JournalEvent, Order, HandoffSeen, OutboxIntent, PlatformJournalEntry, PlatformRecord, Product, Rule, SupportCase, Ticket } from './types'

/** The slice of Map a Store collection needs. A Postgres store implements the same shape. */
export interface Collection<V> {
  get(key: string): V | undefined
  set(key: string, value: V): unknown
  has(key: string): boolean
  delete(key: string): boolean
  entries(): IterableIterator<[string, V]>
  values(): IterableIterator<V>
  readonly size: number
}

export interface Store {
  /** Set only on the view of one prepared event (`ev1`): the ids of its phone links start with it, so a link says which event it belongs to. Absent on the real store. */
  readonly eventId?: string
  /** keyed by sku */
  products: Collection<Product>
  /** keyed by cart id */
  carts: Collection<Cart>
  /** keyed by order number */
  orders: Collection<Order>
  /** keyed by barcode */
  tickets: Collection<Ticket>
  /** keyed by fan id */
  fans: Collection<FanProfile>
  /** keyed by rule id */
  rules: Collection<Rule>
  /** keyed by benefit id */
  benefits: Collection<Benefit>
  /** keyed by document id */
  documents: Collection<Document>
  /** keyed by upper-cased coupon code; value is the owner (e.g. a fan id) */
  coupons: Collection<string>
  /** keyed by plan id */
  installmentPlans: Collection<InstallmentPlan>
  /** keyed by case id */
  cases: Collection<SupportCase>
  /** keyed by campaign id */
  campaigns: Collection<Campaign>
  /** keyed by `<campaign id>|<fan id>` */
  participants: Collection<Participant>
  /** keyed by account id (`<platform>:<external id>`, so one external account cannot be stored twice) */
  accounts: Collection<ConnectedAccount>
  /** keyed by gap */
  priorities: Collection<Priority>
  /** keyed by offer id (fan, gap and item) */
  offers: Collection<Offer>
  /** keyed by clip id */
  clips: Collection<Clip>
  /** keyed by `<clip id>#<sequence>`; only ever added to */
  snapshots: Collection<ViewSnapshot>
  /** keyed by `state`: the launch switch */
  launch: Collection<LaunchState>
  /** keyed by session id */
  queue: Collection<QueueEntry>
  /** keyed by name (`ticks`, `seq`) */
  counters: Collection<number>
  /** keyed by rule id; only rules an organiser changed are stored, the rest come from the defaults */
  riskRules: Collection<RiskRule>
  /** keyed by `thresholds` */
  riskConfig: Collection<Thresholds>
  /** keyed by cart id */
  attempts: Collection<AttemptRecord>
  /** keyed by slot id */
  slots: Collection<Slot>
  /** keyed by supplier id */
  suppliers: Collection<Supplier>
  /** keyed by transport id */
  transports: Collection<Transport>
  /** keyed by task id */
  tasks: Collection<Task>
  /** keyed by notification id */
  notifications: Collection<Notification>
  /** keyed by draft id (`launch:<store code>`) */
  drafts: Collection<LaunchDraft>
  /** keyed by report id: what an artist told the organiser */
  reports: Collection<ArtistReport>
  /** keyed by task id: what the organiser's decision asked of the teams */
  teamTasks: Collection<TeamTask>
  /** keyed by `<report id>|<barcode>`: a ticket's answer to a notice */
  choices: Collection<FanChoice>
  /** keyed by `current`: the scenario that is running or ran last */
  scenarioRuns: Collection<ScenarioRun>
  /** keyed by direction id */
  directions: Collection<Direction>
  /** keyed by department id */
  departments: Collection<Department>
  /** keyed by sub-department id */
  subdepartments: Collection<SubDepartment>
  /** keyed by post id */
  posts: Collection<Post>
  /** keyed by work point id */
  workPoints: Collection<WorkPoint>
  /** keyed by procedure id */
  procedures: Collection<LiveProcedure>
  /** keyed by decision id; only ever added to */
  decisions: Collection<Decision>
  /** keyed by `state`: Event Control's small set of modifiers (surges, people sent, levers, refills). Absent until somebody acts. */
  control: Collection<ControlState>
  /** keyed by set id: the real programme of the festival (stage, artist, start), seeded from the press. Ends are derived, never stored. */
  programme: Collection<ProgrammeSet>
  /** keyed by the buyer's address: what a participant agreed to about their location, their friend code and the codes they added. Never a position. */
  locatie: Collection<LocationRecord>
  /** keyed by firm id: the contractors (invented, `DEMO-` tax numbers). */
  firms: Collection<Firm>
  /** keyed by contract id. */
  contracts: Collection<Contract>
  /** keyed by invoice id. */
  invoices: Collection<Invoice>
  /** keyed by department id: what the department may spend. Committed, paid and left are worked out. */
  budgets: Collection<Budget>
  /** keyed by move id; only ever added to. Deliveries, corrections and losses of stock at a bar or a stand. */
  stockMoves: Collection<StockMove>
  /** keyed by request id: asks for more stock, each with its recorded decision. */
  stockRequests: Collection<RestockRequest>
  /** keyed by thread id: a conversation tied to an object (an issue, a place, a contract, an invoice, a post) or between departments. Messages are kept apart. */
  threads: Collection<Thread>
  /** keyed by message id; only ever added to. Plain text, at most 2000 characters. */
  messages: Collection<Message>
  /** keyed by handoff id: a task one department hands to another (or assigns to a post), with its status and what was said. */
  handoffs: Collection<Handoff>
  /** keyed by who reads (`post:<id>`, `all`, `department:<id>`): which message of each thread they have read. Written only when somebody opens or marks a thread, never by a poll. */
  msgSeen: Collection<MessageSeen>
  /** keyed by draft id: a structure for another event, kept as a template and a list of edits (never as a second full copy). */
  structureDrafts: Collection<StructureDraft>
  /** The structure as it was before the last draft was applied (one record, `latest`), so the demo can go back. */
  structureSnapshots: Collection<StructureSnapshot>
  /** keyed by consent id: what an artist agreed to for Studio (purpose, exact text, version, dates). Never changed, only withdrawn. */
  studioConsents: Collection<StudioConsent>
  /** keyed by scan id: file names, sizes and hashes, never image bytes. */
  studioScans: Collection<StudioScan>
  /** keyed by model id: an identifier and a name; the engine's own path stays in here. */
  studioModels: Collection<ArtistModel>
  /** keyed by clip id: the description of a mock-up clip and its trail. */
  studioClips: Collection<StudioClip>
  /** keyed by `state`: the people on the ground (requests sent to them and their answers, presence marks, field reports, announcements to participants, the links of the QR codes of posts). Small and pruned. */
  teren: Collection<TerenState>
  /** keyed by `state`: evacuations (the one in force and the ones before) and the density thresholds the organiser set. Small. */
  siguranta: Collection<SigurantaState>
  /** keyed by `state`: the people the organiser brought in (by hand or by CSV) and the invitations made for them. Small, one row, never written by a poll. */
  oameni: Collection<OameniState>
  /** keyed by event id (`ev1`): the events the organiser prepared besides the active demo event. Each holds its own template, people, invitations and phone links; the demo event's collections are never touched by them. Small, written only by an organiser's action. */
  evenimente: Collection<EventRecord>
  /** keyed by link code: the tracked link of an approved clip (and, for a participant, the one that is theirs). Written when a clip is approved or a participant asks for theirs; never by a visit. */
  buclaLinks: Collection<ClipLink>
  /** keyed by open id (`o-0001`): one counted open of a tracked link. Capped; a repeat inside the hour is never written. */
  buclaOpens: Collection<LinkOpen>
  /** keyed by fan id: what a human decided about the demo perk of a fan who brought orders. Nothing is ever written here by itself. */
  buclaPerks: Collection<PerkRecord>
  /** keyed by `<kind>:<id>` (`mission:m-1`, `submission:s-4`, `fan:f-2`, `artist:a-1`, `journal:j-7`) and `meta`: Frontrow, the fan missions with points. Invented artists and fans; the points journal is only ever added to. Read and written only through `domain/frontrow/store.ts`. */
  frontrow: Collection<FrontrowRecord>
  /** keyed by `log`: what people asked QM and what it did (the latest 500; the oldest are dropped). One row, never the e-mail of anybody. */
  qmLog: Collection<QmLog>
  /** keyed by `switch:<id>`: the kill switches of the stage (model off, voice off, emitter off, clock paused, read only), each with who flipped it and when. Survives a reset and a restore. */
  ops: Collection<OpsRecord>
  /** keyed by `order:<order_ref>` and `ticket:<ticket_ref>`: the mirror of what the organiser's ticketing platform told Scena through the ingest contract. Written only by `domain/platform/mirror.ts`. */
  platform: Collection<PlatformRecord>
  /** keyed by event id; only ever added to: the events of the ticketing contract that were taken in, so a replay changes nothing. Written only by `domain/platform/mirror.ts`. */
  platformJournal: Collection<PlatformJournalEntry>
  /** keyed by `<type>:<decision>`; only ever added to: what Scena would ask the platform to do (a prize ticket, a coupon, a refund case). Nothing delivers it today. Written only by `domain/platform/outbox.ts`. */
  outbox: Collection<OutboxIntent>
  /** keyed by `<issuer>:<jti>`; the hand-off tokens already used, each dropped once it has expired. Written only by `domain/acces/handoff.ts`; a reset leaves it alone. */
  handoffSeen: Collection<HandoffSeen>
  /** keyed by `profile:<artist>`, `clip:<id>`, `pick:<barcode>` and `usage:<day>`: the artist's message for buyers (the recorded consent, the references a video service gave back, the text, the organiser's decision, the clip jobs and how many generations each day used). Never image bytes, never a playback address. Read and written only through `domain/mesaj-artist`. */
  mesajArtist: Collection<MesajRecord>
  /** keyed by `state`: where the pitch is, as the owner's phone left it (the step, what the stage screen should show, the sentence relayed to QM). One small row, read by the stage's poll and written only by a press on the remote. Read and written only through `domain/prezentare`. */
  prezentare: Collection<PitchState>
  /** keyed by `sub:<id>`, `quota:<fanId>:<day>` and `settings`: the studio's clips sent by fans for approval, their daily counts and the organiser's settings. Read and written only through `domain/fanstudio`. */
  fanStudio: Collection<StudioRecord>
  /** keyed by `run:<id>`, `item:<id>`, `request:<id>` and `delegate:<department>`: Creație's runs on the RunPod GPU, the gallery saved from them (files live in storage, never here), the requests to start the GPU and who may start it in a department. Read and written only through `domain/creatie`. */
  creatie: Collection<CreatieRecord>
  journal: { append(e: JournalEvent): void; all(): JournalEvent[]; /** Empties the journal (only a reset to the starting data does this). */ clear(): void }
}

/** A Map that tells the owner after every change. */
class ObservedMap<V> extends Map<string, V> {
  constructor(private readonly onChange: () => void) {
    super()
  }
  override set(key: string, value: V): this {
    super.set(key, value)
    this.onChange()
    return this
  }
  override delete(key: string): boolean {
    const had = super.delete(key)
    if (had) this.onChange()
    return had
  }
  /** Fill without notifying (used when loading a snapshot). */
  load(entries: [string, V][]): void {
    for (const [k, v] of entries) super.set(k, v)
  }
  /** Empty without notifying (used before loading a snapshot over what is there). */
  reset(): void {
    super.clear()
  }
}

export const COLLECTION_NAMES = [
  'products',
  'carts',
  'orders',
  'tickets',
  'fans',
  'rules',
  'benefits',
  'documents',
  'coupons',
  'installmentPlans',
  'cases',
  'campaigns',
  'participants',
  'accounts',
  'clips',
  'snapshots',
  'priorities',
  'offers',
  'launch',
  'queue',
  'counters',
  'riskRules',
  'riskConfig',
  'attempts',
  'slots',
  'suppliers',
  'transports',
  'tasks',
  'notifications',
  'drafts',
  'reports',
  'teamTasks',
  'choices',
  'scenarioRuns',
  'directions',
  'departments',
  'subdepartments',
  'posts',
  'workPoints',
  'procedures',
  'decisions',
  'control',
  'programme',
  'locatie',
  'firms',
  'contracts',
  'invoices',
  'budgets',
  'stockMoves',
  'stockRequests',
  'threads',
  'messages',
  'handoffs',
  'msgSeen',
  'structureDrafts',
  'structureSnapshots',
  'studioConsents',
  'studioScans',
  'studioModels',
  'studioClips',
  'teren',
  'siguranta',
  'oameni',
  'evenimente',
  'buclaLinks',
  'buclaOpens',
  'buclaPerks',
  'frontrow',
  'qmLog',
  'ops',
  'platform',
  'platformJournal',
  'outbox',
  'handoffSeen',
  'mesajArtist',
  'prezentare',
  'fanStudio',
  'creatie',
] as const

/** One short job on the store. A server passes `withStore` (which holds the store for the length of the job and may run it twice); the tests pass a plain call over a store. Nothing slow (a model, a voice service) may wait inside one. */
export type StoreRun = <T>(job: (store: Store) => T) => Promise<T>

export type BuiltStore = { store: Store; /** Tells the store's owner that something changed without it being a change of one entry (after a restore): the file store saves, the remote store marks itself unsaved. */ touch(): void; maps: Record<string, { load(e: [string, unknown][]): void; reset(): void; entries(): IterableIterator<[string, unknown]> }>; events: JournalEvent[] }

/** Every store built here, so a snapshot (backup, restore, size) can be taken of any `Store` without the caller keeping the builder's other half. */
// kept on globalThis: Next bundles a server action and a route separately, each with its own copy of this module, and a store built in one must be known to the other
const REGISTRY = Symbol.for('scena.store.registry')
type Registry = { built: WeakMap<Store, BuiltStore>; changes: WeakMap<Store, number> }
const registry = (): Registry => {
  const g = globalThis as typeof globalThis & { [REGISTRY]?: Registry }
  return (g[REGISTRY] ??= { built: new WeakMap(), changes: new WeakMap() })
}

/** The builder's other half (the maps and the journal array) of a store made by `buildStore`, or undefined for any other object. */
export const builtOf = (store: Store): BuiltStore | undefined => registry().built.get(store)

/** How many changes the store has seen since it was built. Two equal numbers around a piece of work mean it wrote nothing. */
export const changesOf = (store: Store): number => registry().changes.get(store) ?? 0

/** Builds a store whose every mutation calls `onChange`. The memory store is the case where nothing listens. */
export function buildStore(onChangeOuter: () => void): BuiltStore {
  const events: JournalEvent[] = []
  let changes = 0
  let self: Store | null = null
  const onChange = () => {
    changes++
    if (self) registry().changes.set(self, changes)
    onChangeOuter()
  }
  const maps = {
    products: new ObservedMap<Product>(onChange),
    carts: new ObservedMap<Cart>(onChange),
    orders: new ObservedMap<Order>(onChange),
    tickets: new ObservedMap<Ticket>(onChange),
    fans: new ObservedMap<FanProfile>(onChange),
    rules: new ObservedMap<Rule>(onChange),
    benefits: new ObservedMap<Benefit>(onChange),
    documents: new ObservedMap<Document>(onChange),
    coupons: new ObservedMap<string>(onChange),
    installmentPlans: new ObservedMap<InstallmentPlan>(onChange),
    cases: new ObservedMap<SupportCase>(onChange),
    campaigns: new ObservedMap<Campaign>(onChange),
    participants: new ObservedMap<Participant>(onChange),
    accounts: new ObservedMap<ConnectedAccount>(onChange),
    clips: new ObservedMap<Clip>(onChange),
    snapshots: new ObservedMap<ViewSnapshot>(onChange),
    priorities: new ObservedMap<Priority>(onChange),
    offers: new ObservedMap<Offer>(onChange),
    launch: new ObservedMap<LaunchState>(onChange),
    queue: new ObservedMap<QueueEntry>(onChange),
    counters: new ObservedMap<number>(onChange),
    riskRules: new ObservedMap<RiskRule>(onChange),
    riskConfig: new ObservedMap<Thresholds>(onChange),
    attempts: new ObservedMap<AttemptRecord>(onChange),
    slots: new ObservedMap<Slot>(onChange),
    suppliers: new ObservedMap<Supplier>(onChange),
    transports: new ObservedMap<Transport>(onChange),
    tasks: new ObservedMap<Task>(onChange),
    notifications: new ObservedMap<Notification>(onChange),
    drafts: new ObservedMap<LaunchDraft>(onChange),
    reports: new ObservedMap<ArtistReport>(onChange),
    teamTasks: new ObservedMap<TeamTask>(onChange),
    choices: new ObservedMap<FanChoice>(onChange),
    scenarioRuns: new ObservedMap<ScenarioRun>(onChange),
    directions: new ObservedMap<Direction>(onChange),
    departments: new ObservedMap<Department>(onChange),
    subdepartments: new ObservedMap<SubDepartment>(onChange),
    posts: new ObservedMap<Post>(onChange),
    workPoints: new ObservedMap<WorkPoint>(onChange),
    procedures: new ObservedMap<LiveProcedure>(onChange),
    decisions: new ObservedMap<Decision>(onChange),
    control: new ObservedMap<ControlState>(onChange),
    programme: new ObservedMap<ProgrammeSet>(onChange),
    locatie: new ObservedMap<LocationRecord>(onChange),
    firms: new ObservedMap<Firm>(onChange),
    contracts: new ObservedMap<Contract>(onChange),
    invoices: new ObservedMap<Invoice>(onChange),
    budgets: new ObservedMap<Budget>(onChange),
    stockMoves: new ObservedMap<StockMove>(onChange),
    stockRequests: new ObservedMap<RestockRequest>(onChange),
    threads: new ObservedMap<Thread>(onChange),
    messages: new ObservedMap<Message>(onChange),
    handoffs: new ObservedMap<Handoff>(onChange),
    msgSeen: new ObservedMap<MessageSeen>(onChange),
    structureDrafts: new ObservedMap<StructureDraft>(onChange),
    structureSnapshots: new ObservedMap<StructureSnapshot>(onChange),
    studioConsents: new ObservedMap<StudioConsent>(onChange),
    studioScans: new ObservedMap<StudioScan>(onChange),
    studioModels: new ObservedMap<ArtistModel>(onChange),
    studioClips: new ObservedMap<StudioClip>(onChange),
    teren: new ObservedMap<TerenState>(onChange),
    siguranta: new ObservedMap<SigurantaState>(onChange),
    oameni: new ObservedMap<OameniState>(onChange),
    evenimente: new ObservedMap<EventRecord>(onChange),
    buclaLinks: new ObservedMap<ClipLink>(onChange),
    buclaOpens: new ObservedMap<LinkOpen>(onChange),
    buclaPerks: new ObservedMap<PerkRecord>(onChange),
    frontrow: new ObservedMap<FrontrowRecord>(onChange),
    qmLog: new ObservedMap<QmLog>(onChange),
    ops: new ObservedMap<OpsRecord>(onChange),
    platform: new ObservedMap<PlatformRecord>(onChange),
    platformJournal: new ObservedMap<PlatformJournalEntry>(onChange),
    outbox: new ObservedMap<OutboxIntent>(onChange),
    handoffSeen: new ObservedMap<HandoffSeen>(onChange),
    mesajArtist: new ObservedMap<MesajRecord>(onChange),
    prezentare: new ObservedMap<PitchState>(onChange),
    fanStudio: new ObservedMap<StudioRecord>(onChange),
    creatie: new ObservedMap<CreatieRecord>(onChange),
  }
  const store: Store = {
    ...maps,
    journal: {
      append: (e) => {
        events.push(e)
        onChange()
      },
      all: () => [...events],
      clear: () => {
        events.length = 0
        onChange()
      },
    },
  }
  self = store
  const built: BuiltStore = { store, touch: onChangeOuter, maps: maps as never, events }
  registry().built.set(store, built)
  return built
}

export function createMemoryStore(): Store {
  return buildStore(() => {}).store
}
