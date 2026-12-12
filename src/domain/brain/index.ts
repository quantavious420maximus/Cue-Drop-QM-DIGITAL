import { controlState } from '../control/state'
import { askedFields, entityOf, type EntityName } from '../dosar/registry'
import { programmeActs } from '../control/programme'
import { DEMO_RATES, NIGHT_SUPPLEMENT_PERCENT, payrollDraft, PAYROLL_STATE } from '../financiar/payroll'
import { productsOf, type StockKind } from '../financiar/stock-profile'
import { formatLei } from '../financiar/money'
import { CONTRACT_STATUS_LABEL, FIRM_KIND_LABEL } from '../financiar/types'
import type { Store } from '../store'
import { LEVEL_LABEL, SHIFT_LABEL } from '../structura/types'
import { zonesOf } from '../structura/zones'

/**
 * „Creierul”: one linked index of everything the store holds about the festival, built on demand from the current store (never a second copy
 * that can go stale: it is cached only while the store has not changed). People, posts, departments, places, firms, contracts, invoices, stock,
 * transports and acts are nodes; who works where, who leads whom, which firm supplies what and which stock sits where are the edges.
 * It answers „what is this linked to” and „who handles this”; it decides nothing about who may see what: the callers do that.
 */

export const NODE_TYPES = ['person', 'post', 'department', 'direction', 'team', 'shift', 'place', 'zone', 'firm', 'contract', 'invoice', 'budget', 'document', 'case', 'stock', 'transport', 'supplier', 'act'] as const
export type NodeType = (typeof NODE_TYPES)[number]

export interface Edge {
  rel: string
  to: string
}

export interface BrainNode {
  id: string
  type: NodeType
  name: string
  /** Other words people use for it (a number, a code, a title). */
  aliases: string[]
  facts: Record<string, string | number>
  links: Edge[]
  /** Only for the owner's export and the money-allowed tools: never shown otherwise. */
  pay?: { rate: string; total: string }
  /** Personal data and pay (a birth date, a work phone, an e-mail, the employment contract, the pay basis): the owner's page and export only, never the organiser's. */
  personal?: Record<string, string>
}

export interface Brain {
  nodes: Map<string, BrainNode>
  /** The edges seen from the other end: who points at this node. */
  back: Map<string, Edge[]>
  counts: Record<NodeType, number>
}

const slug = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Whatever changes the data the index is made of: sizes of the collections and the control state (a cheap version of the store). */
function signature(store: Store): string {
  return [store.posts.size, store.workPoints.size, store.firms.size, store.contracts.size, store.invoices.size, store.departments.size, store.programme.size, store.transports.size, store.counters.get('journal_seq') ?? 0, controlState(store).clock_offset_min, [...store.posts.values()].map((p) => p.holder).join('|').length].join(':')
}

const cache = new WeakMap<Store, { sig: string; brain: Brain }>()

export function brainOf(store: Store): Brain {
  const sig = signature(store)
  const hit = cache.get(store)
  if (hit && hit.sig === sig) return hit.brain
  const brain = build(store)
  cache.set(store, { sig, brain })
  return brain
}

function build(store: Store): Brain {
  const nodes = new Map<string, BrainNode>()
  const add = (n: BrainNode): void => void nodes.set(n.id, n)
  const pay = new Map(payrollDraft(store).map((r) => [r.post_id, r]))
  for (const d of store.directions.values()) add({ id: `direction:${d.id}`, type: 'direction', name: d.name, aliases: [`direcția ${d.nr}`], facts: { nr: d.nr, head: d.head_title }, links: [] })
  for (const d of store.departments.values()) add({ id: `department:${d.id}`, type: 'department', name: d.name, aliases: [d.code, `departamentul ${d.code}`], facts: { code: d.code, head: d.head_title, enabled: d.enabled ? 'da' : 'nu' }, links: [{ rel: 'în direcția', to: `direction:${d.direction_id}` }] })
  for (const t of store.subdepartments.values()) add({ id: `team:${t.id}`, type: 'team', name: t.name, aliases: [], facts: { units: t.units, deployment: t.deployment, lead: t.lead_title }, links: [{ rel: 'în departamentul', to: `department:${t.department_id}` }] })
  for (const sh of Object.keys(SHIFT_LABEL)) add({ id: `shift:${sh}`, type: 'shift', name: `Tura ${sh}`, aliases: [sh], facts: { program: SHIFT_LABEL[sh as keyof typeof SHIFT_LABEL] }, links: [] })
  for (const w of store.workPoints.values()) add({ id: `place:${w.id}`, type: 'place', name: w.display_name, aliases: [w.id, w.name, `${w.kind} ${w.id.split('-').pop()}`], facts: { kind: w.kind, number: Number(w.id.split('-').pop()) || 0 }, links: [] })
  for (const z of zonesOf(store)) if (!store.workPoints.has(z.id)) add({ id: `zone:${z.id}`, type: 'zone', name: z.name, aliases: [z.type], facts: { type: z.type }, links: [] })
  for (const p of store.posts.values()) {
    const r = pay.get(p.id)
    add({ id: `post:${p.id}`, type: 'post', name: p.title, aliases: [p.id], facts: { level: LEVEL_LABEL[p.level], shift: p.shift, employer: p.employer }, links: [
      ...(p.department_id ? [{ rel: 'în departamentul', to: `department:${p.department_id}` }] : [{ rel: 'în direcția', to: `direction:${p.direction_id}` }]),
      ...(p.subdepartment_id ? [{ rel: 'în echipa', to: `team:${p.subdepartment_id}` }] : []),
      { rel: 'lucrează la', to: `place:${p.work_point_id}` },
      { rel: 'în tura', to: `shift:${p.shift}` },
      ...(p.boss_id ? [{ rel: 'răspunde în fața', to: `post:${p.boss_id}` }] : []),
      { rel: 'ocupat de', to: `person:${p.id}` },
      ...(store.firms.size > 0 ? [...store.firms.values()].filter((f) => f.name === p.employer).map((f) => ({ rel: 'angajat de', to: `firm:${f.id}` })) : []),
    ] })
    add({ id: `person:${p.id}`, type: 'person', name: p.holder, aliases: [], facts: { post: p.title }, links: [{ rel: 'ocupă postul', to: `post:${p.id}` }], ...(r ? { pay: { rate: formatLei(r.rate), total: formatLei(r.total) } } : {}) })
  }
  for (const f of store.firms.values()) add({ id: `firm:${f.id}`, type: 'firm', name: f.name, aliases: [f.cui], facts: { kind: FIRM_KIND_LABEL[f.kind], cui: f.cui }, links: [{ rel: 'administrată de', to: `department:${f.department_id}` }, ...f.work_point_ids.map((id) => ({ rel: 'lucrează la', to: `place:${id}` }))] })
  for (const c of store.contracts.values()) add({ id: `contract:${c.id}`, type: 'contract', name: `Contract ${c.id}`, aliases: [c.id, c.subject], facts: { subject: c.subject, status: CONTRACT_STATUS_LABEL[c.status], start: c.start, end: c.end, value: formatLei(c.value), kind: c.kind }, links: [{ rel: 'cu firma', to: `firm:${c.firm_id}` }, { rel: 'pentru departamentul', to: `department:${c.department_id}` }, { rel: 'la locul', to: `place:${c.work_point_id}` }, { rel: 'răspunde', to: `post:${c.owner_post_id}` }] })
  for (const i of store.invoices.values()) add({ id: `invoice:${i.id}`, type: 'invoice', name: `Factura ${i.id.replace('fct-', 'DEMO-')}`, aliases: [i.id], facts: { status: i.status, due: i.due, amount: formatLei(i.amount) }, links: [{ rel: 'pentru contractul', to: `contract:${i.contract_id}` }] })
  const seed = controlState(store).seed
  for (const w of store.workPoints.values()) {
    if (w.kind !== 'bar' && w.kind !== 'stand') continue
    for (const pr of productsOf(w.id, w.kind as StockKind, seed)) add({ id: `stock:${w.id}:${pr.sku}`, type: 'stock', name: `${pr.name} la ${w.display_name}`, aliases: [pr.sku], facts: { capacity: pr.capacity, unit: pr.unit }, links: [{ rel: 'ținut la', to: `place:${w.id}` }] })
  }
  for (const s of store.suppliers.values()) add({ id: `supplier:${s.id}`, type: 'supplier', name: s.name, aliases: [], facts: { kind: s.kind }, links: [] })
  for (const t of store.transports.values()) add({ id: `transport:${t.id}`, type: 'transport', name: t.label, aliases: [], facts: { departs: t.departs_at, from: t.from }, links: [{ rel: 'furnizor', to: `supplier:${t.supplier_id}` }, ...(t.work_point_id ? [{ rel: 'duce la', to: `place:${t.work_point_id}` }] : [])] })
  for (const a of programmeActs(store)) add({ id: `act:${a.id}`, type: 'act', name: a.artist, aliases: [], facts: { day: a.day, start: a.start, stage: a.stage_label }, links: [{ rel: 'cântă la', to: `place:${a.stage_id}` }] })
  enrich(store, nodes)
  // keep only the edges whose end exists, and see every edge from its other end too
  const back = new Map<string, Edge[]>()
  for (const n of nodes.values()) {
    n.links = n.links.filter((e) => nodes.has(e.to))
    for (const e of n.links) back.set(e.to, [...(back.get(e.to) ?? []), { rel: e.rel, to: n.id }])
  }
  const counts = Object.fromEntries(NODE_TYPES.map((t) => [t, 0])) as Record<NodeType, number>
  for (const n of nodes.values()) counts[n.type]++
  return { nodes, back, counts }
}

/** The catalogue's records that are nodes, and which node each one is. */
const NODE_OF: Partial<Record<EntityName, (r: Record<string, unknown>) => string>> = {
  person: (r) => `person:${String(r.post_id)}`,
  post: (r) => `post:${String(r.id)}`,
  department: (r) => `department:${String(r.id)}`,
  subdepartment: (r) => `team:${String(r.id)}`,
  direction: (r) => `direction:${String(r.id)}`,
  firm: (r) => `firm:${String(r.id)}`,
  contract: (r) => `contract:${String(r.id)}`,
  invoice: (r) => `invoice:${String(r.id)}`,
  budget: (r) => `budget:${String(r.department_id)}`,
  legal: (r) => `document:${String(r.id)}`,
  support: (r) => `case:${String(r.id)}`,
  transport: (r) => `transport:${String(r.id)}`,
}

/** The names of the index's own short facts, as a reader says them: Romanian, English. */
const OWN_FACT: Record<string, [string, string]> = {
  nr: ['nr.', 'no.'], head: ['șef', 'head'], code: ['cod', 'code'], enabled: ['activ', 'enabled'], units: ['unități', 'units'], deployment: ['desfășurare', 'deployment'], lead: ['șef de echipă', 'team lead'],
  program: ['program', 'hours'], kind: ['fel', 'kind'], number: ['număr', 'number'], type: ['tip', 'type'], level: ['nivel', 'level'], shift: ['tură', 'shift'], employer: ['angajator', 'employer'], post: ['post', 'post'],
  cui: ['CUI (demo)', 'tax ID (demo)'], subject: ['obiect', 'subject'], status: ['stare', 'status'], start: ['început', 'start'], end: ['sfârșit', 'end'], value: ['valoare', 'value'], due: ['scadență', 'due'], amount: ['sumă', 'amount'],
  capacity: ['capacitate', 'capacity'], unit: ['unitate', 'unit'], departs: ['pleacă', 'departs'], from: ['de la', 'from'], day: ['zi', 'day'], stage: ['scenă', 'stage'], rate: ['tarif', 'rate'], total: ['total', 'total'],
}

/** The catalogue's entities whose fields a node of each type carries (a person carries the payroll row too). */
const ENTITIES_OF: Partial<Record<NodeType, EntityName[]>> = {
  person: ['person', 'payroll'],
  post: ['post'],
  department: ['department'],
  team: ['subdepartment'],
  direction: ['direction'],
  firm: ['firm'],
  contract: ['contract'],
  invoice: ['invoice'],
  budget: ['budget'],
  document: ['legal'],
  case: ['support'],
  transport: ['transport'],
}

/**
 * What a fact of a node is called by a reader, from the same catalogue the fact came from: the label of its field, in Romanian or in English.
 * A fact the catalogue placed beside one the index already had carries the `_dosar` ending; the label is the one of the field. The index's own short facts
 * have their names here. Null when nobody named the key.
 */
export function factLabel(type: NodeType, key: string, lang: 'ro' | 'en'): string | null {
  const own = OWN_FACT[key]
  if (own) return own[lang === 'en' ? 1 : 0]
  const field = key.endsWith('_dosar') ? key.slice(0, -'_dosar'.length) : key
  for (const entity of ENTITIES_OF[type] ?? []) {
    const spec = entityOf(entity).fields[field]
    if (spec !== undefined && spec !== 'internal') return spec.label[lang]
  }
  return null
}

/**
 * The catalogue's fields of the nodes, said in another language than the index's Romanian (the index is searched in Romanian, the page of an
 * English reader shows the same fields as the catalogue says them in English, the way QM does). Records are read once per entity and only
 * the fields of the node asked for are said. Keyed by the field, without the `_dosar` ending.
 */
export function sayerIn(store: Store, lang: 'ro' | 'en'): (node: BrainNode) => Record<string, string> {
  const f = { lang, store, now: new Date(0) }
  const records = new Map<EntityName, Map<string, Record<string, unknown>>>()
  const recordsOf = (entity: EntityName): Map<string, Record<string, unknown>> => {
    let byNode = records.get(entity)
    if (!byNode) {
      byNode = new Map()
      for (const r of entityOf(entity).records(store, f.now)) {
        const id = entity === 'payroll' ? `person:${String(r.post_id)}` : NODE_OF[entity]?.(r)
        if (id) byNode.set(id, r)
      }
      records.set(entity, byNode)
    }
    return byNode
  }
  return (node) => {
    const out: Record<string, string> = {}
    for (const entity of ENTITIES_OF[node.type] ?? []) {
      const r = recordsOf(entity).get(node.id)
      if (!r) continue
      for (const { key, spec } of askedFields(entity)) out[key] ??= spec.text(r, f)
    }
    return out
  }
}

/** The fields that go to the owner's page and export only: what a person's record says about the person (not about the post), the pay, the firm's contact address. */
const PRIVATE_CLASSES = new Set(['work', 'contract', 'personal', 'pay'])
const privateField = (entity: EntityName, cls: string, key: string): boolean => (entity === 'person' ? PRIVATE_CLASSES.has(cls) : entity === 'payroll' ? true : entity === 'firm' ? key === 'contact_email' || key === 'contact_phone' : cls === 'pay')

/**
 * Every field of every record of the catalogue is in the index, said in Romanian: in the node's facts, or, for personal data and pay, in its
 * `personal` part. The same catalogue QM answers from, so the index and QM cannot drift apart.
 */
function enrich(store: Store, nodes: Map<string, BrainNode>): void {
  const f = { lang: 'ro' as const, store, now: new Date(0) }
  const place = (n: BrainNode, entity: EntityName, r: Record<string, unknown>): void => {
    const def = entityOf(entity)
    for (const { key, spec } of askedFields(entity)) {
      const text = spec.text(r, f)
      if (privateField(entity, spec.cls, key)) (n.personal ??= {})[`${key}`] = text
      else n.facts[n.facts[key] === undefined ? key : `${key}_dosar`] = text
    }
    void def
  }
  for (const entity of ['person', 'post', 'department', 'subdepartment', 'direction', 'firm', 'contract', 'invoice', 'budget', 'legal', 'support', 'transport', 'payroll'] as const) {
    const def = entityOf(entity)
    for (const r of def.records(store, f.now)) {
      const id = entity === 'payroll' ? `person:${String(r.post_id)}` : NODE_OF[entity]?.(r)
      if (!id) continue
      let n = nodes.get(id)
      if (!n) {
        if (entity === 'budget') n = { id, type: 'budget', name: `Buget ${String(r.department)}`, aliases: [], facts: {}, links: [{ rel: 'al departamentului', to: `department:${String(r.department_id)}` }] }
        else if (entity === 'legal') n = { id, type: 'document', name: String(r.name), aliases: [], facts: {}, links: [] }
        else if (entity === 'support') n = { id, type: 'case', name: `Caz ${String(r.id)}`, aliases: [], facts: {}, links: [] }
        else continue
        nodes.set(id, n)
      }
      place(n, entity, r)
      if (entity === 'contract' && typeof r.org_signatory_post_id === 'string' && r.org_signatory_post_id !== '') n.links.push({ rel: 'semnat pentru organizator de', to: `person:${r.org_signatory_post_id}` })
    }
  }
}

const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Nodes whose name, aliases or facts contain what was typed, best matches first. */
export function searchBrain(brain: Brain, query: string, limit = 20): BrainNode[] {
  const q = fold(query).trim()
  if (q.length < 2) return []
  const scored: { n: BrainNode; s: number }[] = []
  for (const n of brain.nodes.values()) {
    const name = fold(n.name)
    const s = name === q ? 3 : name.startsWith(q) ? 2.5 : name.includes(q) ? 2 : n.aliases.some((a) => fold(a).includes(q)) ? 1.5 : Object.values(n.facts).some((v) => fold(String(v)).includes(q)) ? 1 : 0
    if (s > 0) scored.push({ n, s })
  }
  return scored.sort((a, b) => b.s - a.s || a.n.name.localeCompare(b.n.name, 'ro')).slice(0, limit).map((x) => x.n)
}

/** What a node points at and what points at it. */
export const linksOf = (brain: Brain, id: string): { out: Edge[]; in: Edge[] } => ({ out: brain.nodes.get(id)?.links ?? [], in: brain.back.get(id) ?? [] })

// ---- routing ---------------------------------------------------------------------------------------------------------

/** Words of an order, to the department that handles it (the ids of the structure). */
export const TOPIC_DEPARTMENTS: { words: RegExp; id: string; label: string }[] = [
  { words: /\b(lumin\w*|lights?|lighting)\b/, id: 'dep-32', label: 'Lumini' },
  { words: /\b(sunet\w*|audio|sound|boxe)\b/, id: 'dep-31', label: 'Audio' },
  { words: /\b(video|led|ecran\w*|screens?)\b/, id: 'dep-33', label: 'Video' },
  { words: /\b(aprovizion\w*|stoc\w*|marfa|restock\w*|supplies|supply|resupply\w*|livr\w*)\b/, id: 'dep-42', label: 'Logistică' },
  { words: /\b(pază|paza|securit\w*|security|guards?)\b/, id: 'dep-46', label: 'Securitate' },
  { words: /\b(crowd|steward\w*|fluxuri|coada|queue)\b/, id: 'dep-47', label: 'Crowd management' },
  { words: /\b(medic\w*|paramedic\w*|ambulan\w*|medical)\b/, id: 'dep-49', label: 'Medical' },
  { words: /\b(curat\w*|clean\w*)\b/, id: 'dep-63', label: 'Curățenie' },
  { words: /\b(toalet\w*|toilets?|dusuri)\b/, id: 'dep-64', label: 'Toalete' },
  { words: /\b(gunoi|deseuri|waste)\b/, id: 'dep-65', label: 'Deșeuri' },
  { words: /\b(bar\w*|barmani|bartend\w*)\b/, id: 'dep-60', label: 'Baruri' },
]

export interface Route {
  department_id: string
  department: string
  head: { id: string; holder: string; title: string } | null
}

/** Who handles a kind of work: the department it belongs to and its head. Null when the words match no department. */
export function routeTopic(store: Store, topic: string): Route | null {
  const t = fold(topic)
  const hit = TOPIC_DEPARTMENTS.find((x) => x.words.test(t))
  const dep = hit ? store.departments.get(hit.id) : undefined
  if (!dep) return null
  const head = [...store.posts.values()].find((p) => p.department_id === dep.id && p.level === 'sef_departament')
  return { department_id: dep.id, department: dep.name, head: head ? { id: head.id, holder: head.holder, title: head.title } : null }
}

// ---- the vault -------------------------------------------------------------------------------------------------------

const FOLDER: Record<NodeType, string> = { person: 'Oameni', post: 'Posturi', department: 'Departamente', direction: 'Directii', team: 'Echipe', shift: 'Ture', place: 'Locuri', zone: 'Zone', firm: 'Firme', contract: 'Contracte', invoice: 'Facturi', budget: 'Bugete', document: 'Documente', case: 'Cazuri', stock: 'Stoc', transport: 'Transporturi', supplier: 'Furnizori', act: 'Acte' }
const fileOf = (n: BrainNode): string => `${FOLDER[n.type]}/${slug(n.name) || 'fara-nume'}-${slug(n.id).slice(-12)}`
const titleOf = (n: BrainNode): string => `${n.name} (${n.id})`

/**
 * The index as Obsidian notes: one Markdown file per entity, YAML front matter, `[[wikilinks]]` between them. Every note says it is demo data.
 * Pay is written only when `includePay` is set (the owner's export). Returns file path to content.
 */
export function vaultFiles(brain: Brain, opts: { includePay: boolean }): Map<string, string> {
  const files = new Map<string, string>()
  const link = (id: string): string => {
    const n = brain.nodes.get(id)
    return n ? `[[${fileOf(n)}|${n.name.replace(/[|\]\[]/g, ' ')}]]` : id
  }
  for (const n of brain.nodes.values()) {
    const out = n.links.map((e) => `- ${e.rel}: ${link(e.to)}`)
    const inn = (brain.back.get(n.id) ?? []).slice(0, 60).map((e) => `- ${link(e.to)} (${e.rel})`)
    const facts = Object.entries(n.facts).map(([k, v]) => `${k}: ${JSON.stringify(String(v))}`)
    if (opts.includePay && n.personal) facts.push(...Object.entries(n.personal).map(([k, v]) => `personal_${k}: ${JSON.stringify(v)}`))
    if (opts.includePay && n.pay) facts.push(`tarif_pe_ora_demo: ${JSON.stringify(n.pay.rate)}`, `total_5_zile_demo: ${JSON.stringify(n.pay.total)}`)
    const body = [
      '---',
      `id: ${JSON.stringify(n.id)}`,
      `tip: ${n.type}`,
      `nume: ${JSON.stringify(n.name)}`,
      'demo: true',
      ...facts,
      '---',
      `# ${n.name}`,
      '',
      '> Date de demo, inventate pentru demonstrație. Nu sunt date reale.',
      '',
      ...(out.length ? ['## Legături', ...out, ''] : []),
      ...(inn.length ? ['## Legat de aici', ...inn, ''] : []),
      ...(opts.includePay && n.pay ? ['## Plată (ciornă de demo)', `Tarif pe oră: ${n.pay.rate}. Total pe 5 zile: ${n.pay.total}. ${PAYROLL_STATE}. Tarifele pe nivel: ${Object.entries(DEMO_RATES).map(([l, v]) => `${LEVEL_LABEL[l as keyof typeof LEVEL_LABEL]} ${formatLei(v)}`).join(', ')}; tura de noapte plus ${NIGHT_SUPPLEMENT_PERCENT}%.`, ''] : []),
    ].join('\n')
    files.set(`${fileOf(n)}.md`, body)
  }
  files.set('LEGENDA.md', `---\ntip: legenda\ndemo: true\n---\n# Creierul Orbit Nibiru (demo)\n\nDeschide acest folder ca seif în Obsidian și alege Graph view. Fiecare fișier e o entitate (${NODE_TYPES.map((t) => `${FOLDER[t]}: ${brain.counts[t]}`).join(', ')}). Toate datele sunt de demo.${opts.includePay ? ' Exportul conține tarife de demo și datele personale de demo ale oamenilor (nașterea, contractul de muncă, telefonul, e-mailul).' : ' Exportul nu conține salarii și nici datele personale ale oamenilor.'}\n`)
  return files
}

// ---- a zip with nothing in it but stored files -----------------------------------------------------------------------

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
const crc32 = (b: Uint8Array): number => {
  let c = 0xffffffff
  for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** The files as a zip (stored, no compression: the notes are small), names in UTF-8. */
export function zipOf(files: Map<string, string>): Uint8Array {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  const u16 = (v: number): number[] => [v & 255, (v >>> 8) & 255]
  const u32 = (v: number): number[] => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]
  for (const [name, text] of files) {
    const nameB = enc.encode(name)
    const data = enc.encode(text)
    const crc = crc32(data)
    const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0), ...nameB])
    parts.push(local, data)
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...nameB]))
    offset += local.length + data.length
  }
  const dirSize = central.reduce((n, c) => n + c.length, 0)
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.size), ...u16(files.size), ...u32(dirSize), ...u32(offset), ...u16(0)])
  const all = [...parts, ...central, end]
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of all) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export { titleOf }
