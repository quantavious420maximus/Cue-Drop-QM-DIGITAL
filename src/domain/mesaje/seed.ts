import { sectorOf } from '../control/ground'
import { issueKey } from '../control/issues'
import { ALL_ACCOUNTS } from '../financiar/access'
import { REFERENCE_DAY } from '../financiar/seed'
import { invoiceRows } from '../financiar/views'
import type { Store } from '../store'
import type { Level, Post } from '../structura/types'
import { objectLabel } from './access'
import { HANDOFF_STATUS_LABEL, type Handoff, type HandoffStatus, type Message, type ObjectRef, type Thread } from './types'

export const MESAJE_SEED_KEY = 'mesaje_seed_version'
export const MESAJE_SEED_VERSION = 1

/** A post as the story names it: the department's number, the level, and (for a team or an execution post) the place it stands at. */
type Ref = [dep: string, level: 'sef' | 'echipa' | 'exec', place?: string]

const LEVELS: Record<Ref[1], Level> = { sef: 'sef_departament', echipa: 'sef_echipa', exec: 'executie' }

/** Where an object points: a place of the ground, an issue, or one of the accounts. */
type Obj = ObjectRef | null

interface Line {
  from: Ref
  /** Minutes after the start of the story. */
  at: number
  text: string
  /** Posts picked as mentions, by reference. */
  mention?: Ref[]
}

interface Story {
  subject?: string
  object: (store: Store) => Obj
  /** A thread between two departments (both), or to the department/post the first line names. */
  to: { department?: string; post?: Ref }
  /** The hour of the first line, as `HH:MM` on the reference day. */
  start: string
  lines: Line[]
}

interface HandoffStory {
  from: Ref
  to: { department: string } | { post: Ref }
  subject: string
  detail: string
  /** Hours from the first line to the term. */
  term: number
  start: string
  /** The path the handoff has taken so far, each step by the recipient. */
  path: { step: Exclude<HandoffStatus, 'trimisa'>; after: number; by?: Ref; reason?: string }[]
  object?: (store: Store) => Obj
  /** What the two sides said in between, besides the opening and the steps. */
  talk?: Line[]
}

const REF = (dep: string, level: Ref[1], place?: string): Ref => (place ? [dep, level, place] : [dep, level])

const wp = (place: string): ((store: Store) => Obj) => (store) => (store.workPoints.has(place) ? { kind: 'loc', id: place } : null)

/** The crowd of the sector in front of the big stage; the story hangs on the issue the control room already raises there. */
const sectorIssue = (store: Store): Obj => ({ kind: 'problema', id: issueKey('sector_aglomerat', sectorOf(store, 'scena-1')?.id ?? 'sector-1') })

const STORIES: Story[] = [
  {
    subject: 'Sectorul din fața scenei mari: cine acoperă bariera',
    object: sectorIssue,
    to: { department: '46' },
    start: '21:50',
    lines: [
      { from: REF('47', 'sef'), at: 0, text: 'Sectorul din fața scenei mari urcă repede și trece de 85% în câteva minute. Aveți oameni liberi pentru bariera din față?' },
      { from: REF('46', 'sef'), at: 3, text: 'Avem patru agenți de perimetru liberi. Îi trimit la bariera din față, plus doi la coridorul de evacuare.' },
      { from: REF('47', 'echipa', 'sector-1'), at: 5, text: 'Din sector se vede că lumea se strânge dinspre intrarea din Sector 2. Ar ajuta un om acolo.', mention: [REF('46', 'echipa')] },
      { from: REF('46', 'echipa'), at: 8, text: 'Am trimis un agent la intrarea din Sector 2. Ceilalți patru sunt la bariera din față.' },
      { from: REF('46', 'sef'), at: 15, text: 'Rămân acolo până dați voi semnalul. Predarea de mai jos rămâne scrisă ca să știm cine ce a preluat.' },
    ],
  },
  {
    subject: 'Bar 3: reaprovizionare înainte de final',
    object: wp('bar-3'),
    to: { department: '42' },
    start: '20:40',
    lines: [
      { from: REF('60', 'echipa', 'bar-3'), at: 0, text: 'La Bar 3 mai avem bere pentru cam o oră, apa e aproape gata. Cu aglomerația asta nu ajungem până la final.' },
      { from: REF('60', 'sef'), at: 2, text: 'Am cerut reaprovizionare. Ne spuneți când poate pleca o livrare spre Bar 3?', mention: [REF('42', 'sef')] },
      { from: REF('42', 'sef'), at: 6, text: 'Avem o paletă de bere și două de apă pregătite. Poarta 2 e liberă, deci ajung în jumătate de oră.' },
      { from: REF('42', 'echipa'), at: 40, text: 'Livrarea a plecat. Șoferul ajunge pe la 21:25.' },
      { from: REF('60', 'echipa', 'bar-3'), at: 45, text: 'Am primit marfa. Stocul urcă, mulțumim.' },
    ],
  },
  {
    subject: 'Bugetul Crowd management a trecut peste alocare',
    object: () => ({ kind: 'problema', id: 'buget_depasit:dep-47' }),
    to: { department: '47' },
    start: '10:15',
    lines: [
      { from: REF('13', 'sef'), at: 0, text: 'Contractele active ale departamentului Crowd management depășesc bugetul alocat. Sumele sunt de demo, dar ordinul de mărime contează.' },
      { from: REF('47', 'sef'), at: 12, text: 'Știm. Contractul de stewarzi a crescut după ce am adăugat sectoarele. Pregătesc o justificare.' },
      { from: REF('13', 'echipa'), at: 20, text: 'Controllerul poate propune o realocare din bugetul de rezervă. Aveți nevoie de aprobarea Financiar.' },
      { from: REF('47', 'sef'), at: 35, text: 'Trimit justificarea până la prânz. Predarea e mai jos.' },
    ],
  },
  {
    subject: 'Bloc sanitar indisponibil: curățenie și service',
    object: wp('bloc-sanitar-3'),
    to: { department: '63' },
    start: '19:05',
    lines: [
      { from: REF('64', 'echipa', 'bloc-sanitar-3'), at: 0, text: 'Blocul sanitar 3 s-a oprit, nu mai merge apa. Lumea a început să se aglomereze la Blocul 2.' },
      { from: REF('64', 'sef'), at: 3, text: 'Chem service-ul. Pentru coada de la Blocul 2 am nevoie de curățenie mai deasă acolo.' },
      { from: REF('63', 'sef'), at: 6, text: 'Trimit o echipă la Blocul 2 și una să ajute la Blocul 3 după reparație.' },
      { from: REF('64', 'echipa', 'bloc-sanitar-3'), at: 55, text: 'Service-ul a pornit apa. Blocul 3 e din nou în funcțiune.' },
    ],
  },
  {
    subject: 'Coada de la Poarta 2 și cotele de bilete',
    object: wp('poarta-2'),
    to: { department: '52' },
    start: '17:30',
    lines: [
      { from: REF('54', 'echipa', 'poarta-2'), at: 0, text: 'La Poarta 2 se adună oameni cu bilete de o zi pe care scannerul nu le recunoaște la prima citire.' },
      { from: REF('54', 'sef'), at: 4, text: 'Putem verifica din partea voastră dacă e o problemă de cote sau doar de citire?' },
      { from: REF('52', 'sef'), at: 11, text: 'Cotele sunt în regulă. Se pare că biletele tipărite acasă se citesc greu. Recomandăm să le scanați de pe telefon.' },
      { from: REF('54', 'echipa', 'poarta-2'), at: 14, text: 'Am pus un agent să ajute lumea să afișeze codul pe telefon. Coada scade.' },
    ],
  },
  {
    subject: 'Punctul medical din Sector 2: acces pentru ambulanță',
    object: wp('sector-2'),
    to: { department: '49' },
    start: '22:10',
    lines: [
      { from: REF('47', 'echipa', 'sector-2'), at: 0, text: 'Culoarul spre punctul medical din Sector 2 s-a îngustat. Dacă e nevoie de ambulanță, trecerea e greu de ținut liberă.' },
      { from: REF('49', 'sef'), at: 3, text: 'Ne trebuie un culoar de trei metri liber, cu doi stewarzi la capete. Putem conta pe asta?' },
      { from: REF('47', 'echipa', 'sector-2'), at: 5, text: 'Da, pun doi stewarzi acolo acum și îi las până la sfârșit.' },
    ],
  },
]

const HANDOFFS: HandoffStory[] = [
  { from: REF('47', 'sef'), to: { department: '46' }, subject: 'Doi agenți la intrarea din Sector 2', detail: 'Pentru ca fluxul să nu se strângă la intrare în timpul setului de seară.', term: 1, start: '21:58', object: sectorIssue, path: [{ step: 'primita', after: 3 }, { step: 'inchisa', after: 40 }] },
  { from: REF('46', 'sef'), to: { department: '47' }, subject: 'Raport despre fluxul de la bariera din față', detail: 'Un rezumat scurt cu orele la care s-a aglomerat și când a fost nevoie de agenți în plus.', term: 5, start: '22:30', object: sectorIssue, path: [] },
  { from: REF('60', 'sef'), to: { department: '42' }, subject: 'Reaprovizionare Bar 3: bere și apă', detail: 'O paletă de bere și două de apă, înainte de finalul serii.', term: 1, start: '20:45', object: wp('bar-3'), path: [{ step: 'primita', after: 5 }, { step: 'in_lucru', after: 8 }] },
  { from: REF('42', 'sef'), to: { department: '60' }, subject: 'Confirmați ora de primire pentru livrarea de mâine', detail: 'Ca să programăm șoferul fără să blocăm accesul clienților.', term: 18, start: '23:05', path: [] },
  { from: REF('60', 'sef'), to: { department: '63' }, subject: 'Curățenie la zona barurilor, tura de noapte', detail: 'Gunoiul se strânge repede în jurul Barurilor 1 până la 4.', term: 3, start: '23:20', path: [{ step: 'primita', after: 10 }] },
  { from: REF('64', 'sef'), to: { post: REF('64', 'echipa', 'bloc-sanitar-3') }, subject: 'Repornește apa la Blocul sanitar 3 împreună cu service-ul', detail: 'Rămâi la fața locului până se verifică presiunea.', term: 2, start: '19:10', object: wp('bloc-sanitar-3'), path: [{ step: 'primita', after: 4 }, { step: 'inchisa', after: 55 }] },
  { from: REF('63', 'sef'), to: { department: '64' }, subject: 'Consumabile sanitare pentru Blocul 2', detail: 'Hârtie și săpun, pentru coada mai mare de la Blocul 2.', term: 2, start: '19:25', object: wp('bloc-sanitar-2'), path: [{ step: 'primita', after: 6 }] },
  { from: REF('54', 'sef'), to: { department: '52' }, subject: 'Lista biletelor cu probleme de citire la Poarta 2', detail: 'Cu seriile, ca să le putem verifica la sursă.', term: 4, start: '17:40', object: wp('poarta-2'), path: [{ step: 'refuzata', after: 12, reason: 'Nu ținem lista seriilor în sistemul de bilete. Cereți-o din scannerul porții, noi nu o avem.' }] },
  { from: REF('52', 'sef'), to: { department: '54' }, subject: 'Mutați un agent de ajutor la scanarea de pe telefon', detail: 'La Poarta 2, între 17:30 și 19:00.', term: 1, start: '17:50', object: wp('poarta-2'), path: [{ step: 'primita', after: 4 }, { step: 'inchisa', after: 70 }] },
  { from: REF('05', 'sef'), to: { department: '29' }, subject: 'Pregătiți Scena 3 pentru actul mutat', detail: 'Doar dacă întârzierea de pe Scena 2 depășește 40 de minute.', term: 1, start: '18:30', object: wp('scena-2'), path: [{ step: 'primita', after: 8 }] },
  { from: REF('49', 'sef'), to: { department: '47' }, subject: 'Doi stewarzi la capetele culoarului medical', detail: 'Culoar de trei metri liber spre punctul medical din Sector 2.', term: 1, start: '22:15', object: wp('sector-2'), path: [{ step: 'primita', after: 2 }, { step: 'in_lucru', after: 4 }] },
  { from: REF('13', 'sef'), to: { department: '47' }, subject: 'Justificarea depășirii de buget', detail: 'Un paragraf cu motivul și ce anume a crescut, ca să o putem aproba.', term: 6, start: '10:30', object: () => ({ kind: 'problema', id: 'buget_depasit:dep-47' }), path: [{ step: 'primita', after: 15 }] },
  { from: REF('14', 'sef'), to: { department: '60' }, subject: 'Aprobați factura restantă a furnizorului de băuturi', detail: 'Prima aprobare e a șefului departamentului. Fără ea Financiar nu poate plăti.', term: 4, start: '09:40', object: () => ({ kind: 'problema', id: 'factura_restanta:dep-60' }), path: [] },
  { from: REF('14', 'sef'), to: { department: '63' }, subject: 'Confirmați prestația din factura de curățenie', detail: 'Lipsește confirmarea că echipele au lucrat în zilele facturate.', term: 4, start: '09:55', object: () => ({ kind: 'problema', id: 'factura_restanta:dep-63' }), path: [{ step: 'primita', after: 20 }] },
  { from: REF('61', 'sef'), to: { department: '14' }, subject: 'Încasarea concesiunii de la standurile 1 până la 5', detail: 'Trezoreria să confirme când intră taxa fixă, ca să putem închide dosarul.', term: 8, start: '11:10', object: () => ({ kind: 'problema', id: 'factura_restanta:dep-61' }), path: [{ step: 'refuzata', after: 25, reason: 'Încasările de concesiune se confirmă de Facturare și încasări, nu de Trezorerie. Trimiteți către ei.' }] },
]

const AT = (hhmm: string, plusMin = 0): string => new Date(Date.parse(`${REFERENCE_DAY}T${hhmm}:00.000Z`) + plusMin * 60_000).toISOString()

/** The first post of a department of that level (at that place), by id order: the same one every time. */
function postOf(store: Store, [dep, level, place]: Ref): Post | null {
  const id = `dep-${dep}`
  const found = [...store.posts.values()]
    .filter((p) => p.department_id === id && p.level === LEVELS[level] && (!place || p.work_point_id === place))
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  return found[0] ?? null
}

const pad = (n: number): string => String(n).padStart(4, '0')

/**
 * Seeds the conversations of the demo: about 60 messages in about two dozen threads and 15 handoffs, around the issues the control room already
 * raises (the crowd in front of the big stage, a bar's restock, a late invoice, a budget over its allocation, a sanitary block out). Versioned like the
 * rest: a store at this version is left as it is (what people wrote stays), an older or empty one gets the set. Needs the structure. Everything is demo
 * and says nothing about real people: the posts are the structure's, the names are invented. Writes no journal lines: the messages written by people do.
 */
export function seedMesaje(store: Store): void {
  if (store.posts.size === 0 || (store.counters.get(MESAJE_SEED_KEY) ?? 0) >= MESAJE_SEED_VERSION) return
  for (const c of [store.threads, store.messages, store.handoffs]) for (const [key] of [...c.entries()]) c.delete(key)
  let threadN = 0
  let messageN = 0
  let handoffN = 0

  const addThread = (subject: string, object: Obj, start: string, head: Post, to: { department?: string; post?: Post }, handoffId: string | null): Thread => {
    const departments = [...new Set([head.department_id && to.department ? head.department_id : null, to.department ? `dep-${to.department}` : null].filter((x): x is string => x !== null))]
    const thread: Thread = {
      id: `fir-${pad(++threadN)}`,
      kind: object ? 'obiect' : departments.length > 1 ? 'departamente' : 'directa',
      subject: subject.slice(0, 140),
      object,
      department_ids: departments,
      post_ids: [...new Set([head.id, ...(to.post ? [to.post.id] : [])])],
      created_by_post_id: head.id,
      created_at: AT(start),
      last_at: AT(start),
      message_count: 0,
      handoff_id: handoffId,
    }
    store.threads.set(thread.id, thread)
    return thread
  }
  const addMessage = (threadId: string, from: Post, minutes: number, start: string, text: string, mentions: Post[] = [], toDepartment: string | null = null, toPost: string | null = null): void => {
    const thread = store.threads.get(threadId)!
    const n = thread.message_count + 1
    const message: Message = { id: `msg-${pad(++messageN)}`, thread_id: threadId, n, from_post_id: from.id, at: AT(start, minutes), text, mentions: mentions.map((p) => p.id), to_department_id: toDepartment, to_post_id: toPost }
    store.messages.set(message.id, message)
    store.threads.set(threadId, { ...thread, message_count: n, last_at: message.at, post_ids: [...new Set([...thread.post_ids, from.id, ...message.mentions, ...(toPost ? [toPost] : [])])] })
  }

  for (const story of STORIES) {
    const lines = story.lines.map((l) => ({ ...l, post: postOf(store, l.from), mentions: (l.mention ?? []).map((m) => postOf(store, m)).filter((p): p is Post => !!p) }))
    const first = lines[0]
    const toPost = story.to.post ? postOf(store, story.to.post) : null
    if (!first.post || (!story.to.department && !toPost) || (story.to.department && !store.departments.has(`dep-${story.to.department}`))) continue
    const object = story.object(store)
    const thread = addThread(story.subject ?? (object ? objectLabel(store, object) : 'Conversație'), object, story.start, first.post, { department: story.to.department, post: toPost ?? undefined }, null)
    for (const l of lines) if (l.post) addMessage(thread.id, l.post, l.at, story.start, l.text, l.mentions, l === first ? (story.to.department ? `dep-${story.to.department}` : null) : null, l === first && toPost ? toPost.id : null)
  }

  for (const h of HANDOFFS) {
    const from = postOf(store, h.from)
    const toPost = 'post' in h.to ? postOf(store, h.to.post) : null
    const toDepartment = 'department' in h.to ? `dep-${h.to.department}` : (toPost?.department_id ?? null)
    if (!from || (!toPost && !store.departments.has(toDepartment ?? ''))) continue
    const object = h.object ? h.object(store) : null
    const id = `pre-${pad(++handoffN)}`
    const dueAt = AT(h.start, h.term * 60)
    const thread = addThread(h.subject, object, h.start, from, { department: 'department' in h.to ? h.to.department : undefined, post: toPost ?? undefined }, id)
    const toName = toPost ? toPost.title : (store.departments.get(toDepartment ?? '')?.name ?? '')
    addMessage(thread.id, from, 0, h.start, `Predare către ${toName}: ${h.subject}. Termen: ${dueAt.slice(0, 16).replace('T', ' ')}.\n${h.detail}`, [], toDepartment, toPost?.id ?? null)
    const history: Handoff['history'] = [{ status: 'trimisa', at: AT(h.start), by_post_id: from.id }]
    let status: HandoffStatus = 'trimisa'
    let reason: string | null = null
    const events = [...h.path.map((p) => ({ at: p.after, step: p })), ...(h.talk ?? []).map((l) => ({ at: l.at, line: l }))].sort((a, b) => a.at - b.at)
    for (const e of events) {
      if ('step' in e) {
        const by = e.step.by ? postOf(store, e.step.by) : toPost ?? (toDepartment ? postOf(store, [toDepartment.slice(4), 'sef']) : null)
        if (!by) continue
        status = e.step.step
        reason = e.step.reason ?? reason
        history.push({ status, at: AT(h.start, e.step.after), by_post_id: by.id, ...(e.step.reason ? { reason: e.step.reason } : {}) })
        addMessage(thread.id, by, e.step.after, h.start, `${HANDOFF_STATUS_LABEL[status]}: ${h.subject}.${e.step.reason ? ` Motiv: ${e.step.reason}` : ''}`)
      } else {
        const by = postOf(store, e.line.from)
        if (by) addMessage(thread.id, by, e.line.at, h.start, e.line.text)
      }
    }
    const handoff: Handoff = { id, kind: toPost ? 'atribuire' : 'predare', thread_id: thread.id, subject: h.subject, detail: h.detail, object, from_post_id: from.id, from_department_id: from.department_id, to_department_id: toDepartment, to_post_id: toPost?.id ?? null, due: dueAt, status, refuse_reason: reason, created_at: AT(h.start), updated_at: history[history.length - 1].at, history }
    store.handoffs.set(id, handoff)
  }

  // the late invoices: the oldest of the first departments with one gets its own thread between the department and Financiar
  const late = invoiceRows(store, ALL_ACCOUNTS, new Date(`${REFERENCE_DAY}T12:00:00Z`)).filter((r) => r.status === 'restanta')
  const seen = new Set<string>()
  const finance = postOf(store, ['14', 'sef'])
  let told = 0
  for (const r of late) {
    if (told >= 2 || seen.has(r.department_id) || !finance) continue
    const head = postOf(store, [r.department_id.slice(4), 'sef'])
    if (!head || head.id === finance.id) continue
    seen.add(r.department_id)
    told++
    const object: ObjectRef = { kind: 'factura', id: r.invoice.id }
    const start = `${String(11 + told).padStart(2, '0')}:00`
    const thread = addThread(`Factura ${r.number} a ${r.firm}, restantă`, object, start, finance, { department: r.department_id.slice(4) }, null)
    addMessage(thread.id, finance, 0, start, `Factura ${r.number} a ${r.firm} e restantă de ${r.days_late} de zile. Nu o putem plăti până nu are prima aprobare din partea departamentului.`, [], r.department_id, null)
    addMessage(thread.id, head, 18, start, 'Verific cu cine a recepționat prestația și revin cu aprobarea. Valorile sunt de demo, dar fluxul e cel real.')
    addMessage(thread.id, finance, 25, start, 'Bine. După prima aprobare o putem plăti în aceeași zi, dacă a doua aprobare e dată.')
  }

  store.counters.set('thread_seq', threadN)
  store.counters.set('message_seq', messageN)
  store.counters.set('handoff_seq', handoffN)
  store.counters.set(MESAJE_SEED_KEY, MESAJE_SEED_VERSION)
}
