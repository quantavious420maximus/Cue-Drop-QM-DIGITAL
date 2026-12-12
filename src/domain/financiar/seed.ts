import type { Store } from '../store'
import { inventedName } from '../structura/names'
import type { Post } from '../structura/types'
import type { Budget, Contract, ContractStatus, Firm, FirmKind, Invoice } from './types'

export const FINANCIAR_SEED_KEY = 'financiar_seed_version'
export const FINANCIAR_SEED_VERSION = 1

/** The day the demo data is built around: the plan's date. Invoices are dated before and after it, so some are paid, some late and some not yet due. */
export const REFERENCE_DAY = '2026-11-26'

const DAY = 86_400_000
export const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

interface FirmRow {
  name: string
  kind: FirmKind
  department: string
  places: string[]
  role: string
}

const range = (name: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`)

/** Fifteen invented contractors. The first six are the employers the posts of the structure already name; the others have no posts of their own. */
const FIRMS: FirmRow[] = [
  { name: 'Paza Demo Unu SRL', kind: 'paza', department: '47', places: [...range('sector', 4), 'central'], role: 'Coordonator contract' },
  { name: 'Medic Demo Doi SRL', kind: 'medical', department: '49', places: ['sector-2', 'sector-3', 'punct-info-1', 'central'], role: 'Medic coordonator' },
  { name: 'Scena Demo Trei SRL', kind: 'tehnic', department: '29', places: range('scena', 6), role: 'Șef producție' },
  { name: 'Gustări Demo Patru SRL', kind: 'catering', department: '61', places: range('stand', 10), role: 'Manager food' },
  { name: 'Curat Demo Cinci SRL', kind: 'curatenie', department: '63', places: range('sector', 4), role: 'Șef echipă curățenie' },
  { name: 'Sanitar Demo Șase SRL', kind: 'curatenie', department: '64', places: range('bloc-sanitar', 8), role: 'Coordonator sanitar' },
  { name: 'Paza Demo Nord SRL', kind: 'paza', department: '54', places: range('poarta', 4), role: 'Șef de tură porți' },
  { name: 'Lumini Demo Alfa SRL', kind: 'tehnic', department: '32', places: ['scena-1', 'scena-2', 'scena-3'], role: 'Designer lumini' },
  { name: 'Structuri Demo Beta SRL', kind: 'tehnic', department: '34', places: ['scena-1', 'scena-2', 'scena-3', 'scena-4'], role: 'Șef montaj' },
  { name: 'Energie Demo Gamma SRL', kind: 'tehnic', department: '39', places: ['central', 'scena-1', 'scena-2'], role: 'Inginer de energie' },
  { name: 'Catering Demo Delta SRL', kind: 'catering', department: '61', places: ['stand-6', 'stand-7', 'stand-8', 'stand-9', 'stand-10'], role: 'Manager de cont' },
  { name: 'Băuturi Demo Eta SRL', kind: 'catering', department: '60', places: range('bar', 8), role: 'Manager de cont' },
  { name: 'Deșeuri Demo Epsilon SRL', kind: 'curatenie', department: '65', places: ['sector-3', 'sector-4', 'poarta-2'], role: 'Coordonator deșeuri' },
  { name: 'Transport Demo Șapte SRL', kind: 'transport', department: '55', places: ['poarta-2', 'poarta-3'], role: 'Dispecer' },
  { name: 'Navetă Demo Opt SRL', kind: 'transport', department: '25', places: ['central'], role: 'Dispecer' },
]

type Code = 'c' | 's' | 'd' | 'i'
const STATUS: Record<Code, ContractStatus> = { c: 'ciorna', s: 'semnat', d: 'in_derulare', i: 'incheiat' }

/** firm number (1 to 15), department code, kind (p: services the organiser pays for, c: concession the firm pays for), subject, value in lei, start, end, status, place. */
type ContractRow = [number, string, 'p' | 'c', string, number, string, string, Code, string]

const CONTRACTS: ContractRow[] = [
  [1, '47', 'p', 'Stewarzi și crowd control în sectoare', 880_000, '2026-05-01', '2026-12-20', 'd', 'sector-1'],
  [1, '47', 'p', 'Pază fronturi de scenă', 540_000, '2026-05-01', '2026-12-20', 'd', 'scena-1'],
  [1, '46', 'p', 'Pază perimetru și patrulare', 640_000, '2026-04-15', '2026-10-15', 'i', 'central'],
  [1, '46', 'p', 'Pază depozite și marfă', 210_000, '2026-04-15', '2026-12-31', 'd', 'central'],
  [1, '47', 'p', 'Echipă de intervenție rapidă', 180_000, '2026-12-01', '2027-01-15', 's', 'sector-3'],
  [2, '49', 'p', 'Puncte medicale în sectoare', 520_000, '2026-05-10', '2026-12-31', 'd', 'sector-2'],
  [2, '49', 'p', 'Ambulanță de gardă, 5 zile', 260_000, '2026-06-01', '2026-10-20', 'i', 'central'],
  [2, '49', 'p', 'Cabinet medical mobil', 150_000, '2026-12-05', '2027-01-10', 'c', 'punct-info-1'],
  [3, '29', 'p', 'Scenă principală, structură și pardoseală', 1_450_000, '2026-04-01', '2026-11-30', 'd', 'scena-1'],
  [3, '29', 'p', 'Scene secundare 2 și 3', 980_000, '2026-04-01', '2026-11-30', 'd', 'scena-2'],
  [3, '29', 'p', 'Scene mici 4, 5 și 6', 460_000, '2026-04-01', '2026-10-31', 'i', 'scena-4'],
  [3, '29', 'p', 'Sistem de acoperire pentru scena 3', 220_000, '2026-12-01', '2027-01-31', 's', 'scena-3'],
  [8, '32', 'p', 'Lumini scenă principală', 690_000, '2026-05-15', '2026-12-15', 'd', 'scena-1'],
  [8, '32', 'p', 'Lumini scene 2 și 3', 410_000, '2026-05-15', '2026-10-31', 'i', 'scena-2'],
  [8, '32', 'p', 'Efecte speciale de seară', 120_000, '2026-12-10', '2027-01-20', 'c', 'scena-1'],
  [9, '34', 'p', 'Rigging și structuri suspendate', 760_000, '2026-05-01', '2026-12-31', 'd', 'scena-1'],
  [9, '34', 'p', 'Turn de comandă și platforme de public', 340_000, '2026-05-01', '2026-10-15', 'i', 'central'],
  [10, '39', 'p', 'Generatoare și distribuție de energie', 820_000, '2026-04-20', '2026-12-20', 'd', 'central'],
  [10, '39', 'p', 'Combustibil pentru generatoare', 390_000, '2026-04-20', '2026-12-20', 'd', 'central'],
  [4, '61', 'p', 'Aprovizionare standuri food, marfă de bază', 560_000, '2026-05-20', '2026-12-31', 'd', 'stand-3'],
  [4, '61', 'p', 'Echipamente de gătit și frigidere', 230_000, '2026-05-20', '2026-10-31', 'i', 'stand-1'],
  [4, '61', 'c', 'Concesiune standuri 1 până la 5, taxă fixă', 300_000, '2026-06-01', '2026-12-31', 'd', 'stand-2'],
  [11, '61', 'c', 'Concesiune standuri 6 până la 10, taxă fixă', 360_000, '2026-06-01', '2026-12-31', 'd', 'stand-8'],
  [11, '61', 'p', 'Livrări de produse proaspete', 270_000, '2026-06-10', '2026-12-20', 'd', 'stand-7'],
  [12, '60', 'p', 'Aprovizionare băuturi pentru 8 baruri', 1_250_000, '2026-05-25', '2026-12-31', 'd', 'bar-3'],
  [12, '60', 'p', 'Dozatoare, frigidere și gheață', 310_000, '2026-05-25', '2026-10-20', 'i', 'bar-1'],
  [12, '60', 'c', 'Drept de vânzare băuturi, taxă de locație', 420_000, '2026-06-01', '2026-12-31', 'd', 'bar-5'],
  [12, '60', 'p', 'Barmani și personal de servire', 640_000, '2026-06-15', '2026-12-31', 'd', 'bar-2'],
  [5, '63', 'p', 'Curățenie sectoare, ture de zi și noapte', 470_000, '2026-05-01', '2026-12-31', 'd', 'sector-2'],
  [5, '63', 'p', 'Curățenie după eveniment și predare teren', 180_000, '2026-12-14', '2027-01-15', 's', 'sector-1'],
  [13, '65', 'p', 'Colectare și sortare deșeuri', 330_000, '2026-05-01', '2026-12-20', 'd', 'sector-4'],
  [13, '65', 'p', 'Containere și recipiente de reciclare', 140_000, '2026-04-25', '2026-10-31', 'i', 'sector-3'],
  [6, '64', 'p', 'Blocuri sanitare, închiriere și service', 710_000, '2026-05-01', '2026-12-31', 'd', 'bloc-sanitar-1'],
  [6, '64', 'p', 'Dușuri și toalete pentru camping', 230_000, '2026-06-01', '2026-10-31', 'i', 'bloc-sanitar-5'],
  [6, '64', 'p', 'Golire și igienizare cu cisterne', 150_000, '2026-05-01', '2026-12-31', 'd', 'bloc-sanitar-3'],
  [7, '54', 'p', 'Control acces la porți', 590_000, '2026-05-01', '2026-12-20', 'd', 'poarta-1'],
  [7, '54', 'p', 'Percheziții și detecție la intrare', 270_000, '2026-05-01', '2026-10-15', 'i', 'poarta-2'],
  [7, '54', 'p', 'Gestionarea cozilor și culoare dedicate', 120_000, '2026-12-01', '2027-01-10', 's', 'poarta-3'],
  [14, '55', 'p', 'Autobuze de legătură, parcări și drop-off', 480_000, '2026-06-01', '2026-12-20', 'd', 'poarta-2'],
  [14, '55', 'p', 'Dirijare trafic și parcare păzită', 240_000, '2026-06-01', '2026-10-31', 'i', 'poarta-3'],
  [15, '25', 'p', 'Transport artiști, aeroport și hotel', 330_000, '2026-06-01', '2026-12-20', 'd', 'central'],
  [15, '25', 'p', 'Vehicule de rezervă pentru backstage', 90_000, '2026-12-01', '2027-01-15', 'c', 'central'],
  [2, '49', 'p', 'Stoc de medicamente și consumabile', 110_000, '2026-05-10', '2026-12-31', 'd', 'punct-info-1'],
  [3, '31', 'p', 'Sisteme audio pentru scena principală', 880_000, '2026-04-10', '2026-12-10', 'd', 'scena-1'],
  [3, '33', 'p', 'Ecrane LED și proiecție', 770_000, '2026-04-10', '2026-12-10', 'd', 'scena-1'],
  [8, '33', 'p', 'Cabluri video și comandă de imagine', 130_000, '2026-04-10', '2026-10-25', 'i', 'scena-2'],
  [9, '38', 'p', 'Garduri, porți și împrejmuiri temporare', 410_000, '2026-04-25', '2026-12-31', 'd', 'poarta-1'],
  [10, '41', 'p', 'Iluminat de amplasament și turnuri', 290_000, '2026-05-05', '2026-12-31', 'd', 'sector-3'],
  [5, '63', 'p', 'Consumabile și echipament de curățenie', 95_000, '2026-05-01', '2026-10-31', 'i', 'sector-4'],
  [1, '46', 'p', 'Sisteme de supraveghere video', 260_000, '2026-04-15', '2026-12-31', 'd', 'central'],
  [7, '54', 'p', 'Detectoare și echipament de verificare', 85_000, '2026-04-20', '2026-09-30', 'i', 'poarta-4'],
]

const TERMS: [string, number][] = [
  ['Avans', 0],
  ['Livrare și montaj', 30],
  ['Recepție și închidere', 90],
]

/** The numbers of the departments of the contracts the budgets cover, with the share of their commitments the allocation is: a few are over. */
const BUDGET_SHARE: Record<string, number> = { '47': 0.9, '63': 0.94, '61': 0.97, '29': 1.18, '60': 1.15, '49': 1.25, '64': 1.3, '54': 1.2, '46': 1.35 }
const ADMIN_BUDGET = 12_000_000

const dep = (code: string): string => `dep-${code}`
const numeric = (a: Post, b: Post): number => a.id.localeCompare(b.id, 'en', { numeric: true })

/** The post that answers for a department's contracts: its first team lead, else its head. */
function ownerOf(store: Store, departmentId: string): Post | null {
  const posts = [...store.posts.values()].filter((p) => p.department_id === departmentId).sort(numeric)
  return posts.find((p) => p.level === 'sef_echipa') ?? posts.find((p) => p.level === 'sef_departament') ?? null
}

export const headOf = (store: Store, departmentId: string): Post | null => [...store.posts.values()].find((p) => p.department_id === departmentId && p.level === 'sef_departament') ?? null

const pad = (n: number, w: number): string => String(n).padStart(w, '0')

/** Invoices of a contract: it is billed in equal parts over its running time, up to the reference day. */
function invoicesOf(c: Contract, index: number, next: () => number, store: Store): Invoice[] {
  if (c.status === 'ciorna' || c.status === 'semnat') return []
  const parts = c.kind === 'concesiune' ? 3 : 2 + (index % 4)
  const last = c.end < REFERENCE_DAY ? c.end : REFERENCE_DAY
  const span = Math.max(1, Math.round((Date.parse(`${last}T00:00:00Z`) - Date.parse(`${c.start}T00:00:00Z`)) / DAY))
  const each = Math.floor(c.value / (c.status === 'incheiat' ? parts : parts + 1) / 10_000) * 10_000
  const out: Invoice[] = []
  for (let k = 0; k < parts; k++) {
    const issued = addDays(c.start, Math.floor((span * (k + 1)) / (parts + (c.status === 'incheiat' ? 0 : 1))))
    const due = addDays(issued, 30)
    const id = `fct-${pad(next(), 4)}`
    const amount = c.status === 'incheiat' && k === parts - 1 ? c.value - each * (parts - 1) : each
    // what is paid: everything due more than five days before the reference day, except about one in thirteen in the last two months, which stays open and so is late
    const stuck = (index * 7 + k) % 13 === 0 && due >= addDays(REFERENCE_DAY, -60) && due < addDays(REFERENCE_DAY, -5)
    const paid = due < addDays(REFERENCE_DAY, -5) && !stuck
    const head = headOf(store, c.department_id)
    const finance = headOf(store, dep('14'))
    if (paid) out.push({ id, contract_id: c.id, issued, due, amount, status: 'platita', paid_at: `${addDays(due, -3)}T09:00:00.000Z`, paid_decision_id: null })
    else if (!stuck && due >= REFERENCE_DAY && (index + k) % 3 === 0 && head && finance) {
      out.push({ id, contract_id: c.id, issued, due, amount, status: 'aprobata', approval_department: { by_post_id: head.id, at: `${issued}T10:00:00.000Z`, decision_id: null }, approval_finance: { by_post_id: finance.id, at: `${addDays(issued, 1)}T10:00:00.000Z`, decision_id: null } })
    } else if (due >= REFERENCE_DAY && (index + k) % 3 === 1 && head) {
      out.push({ id, contract_id: c.id, issued, due, amount, status: 'emisa', approval_department: { by_post_id: head.id, at: `${addDays(issued, 1)}T10:00:00.000Z`, decision_id: null } })
    } else out.push({ id, contract_id: c.id, issued, due, amount, status: 'emisa' })
  }
  return out
}

/** The firms, contracts, invoices and budgets as data. Pure given the structure: the same store always gets the same ones. */
export function buildFinanciar(store: Store): { firms: Firm[]; contracts: Contract[]; invoices: Invoice[]; budgets: Budget[] } {
  const firms: Firm[] = FIRMS.map((f, i) => {
    const slug = f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-srl$/, '').replace(/^-|-$/g, '')
    return {
      id: `firma-${pad(i + 1, 2)}`,
      name: f.name,
      kind: f.kind,
      cui: `DEMO-${pad(i + 1, 4)}`,
      contact: { name: inventedName(1500 + i), role: f.role, email: `contact@${slug}.example.test`, phone: `tel. demo ${pad(i + 1, 3)}` },
      department_id: dep(f.department),
      work_point_ids: f.places.filter((p) => store.workPoints.has(p)),
      synthetic: true,
    }
  })
  const contracts: Contract[] = []
  CONTRACTS.forEach(([firmNo, depCode, kind, subject, lei, start, end, code, place], i) => {
    const owner = ownerOf(store, dep(depCode))
    if (!owner) return
    contracts.push({
      id: `ctr-${pad(i + 1, 3)}`,
      firm_id: `firma-${pad(firmNo, 2)}`,
      kind: kind === 'p' ? 'prestari' : 'concesiune',
      department_id: dep(depCode),
      subject,
      value: lei * 100,
      start,
      end,
      status: STATUS[code],
      owner_post_id: owner.id,
      work_point_id: store.workPoints.has(place) ? place : 'central',
      terms: TERMS.map(([label, offset]) => ({ label, due: addDays(start, offset) })).filter((t) => t.due <= end),
    })
  })
  let n = 0
  const invoices = contracts.flatMap((c, i) => invoicesOf(c, i, () => ++n, store))

  const committed = new Map<string, number>()
  for (const c of contracts) if (c.kind === 'prestari' && c.status !== 'ciorna') committed.set(c.department_id, (committed.get(c.department_id) ?? 0) + c.value)
  const budgets: Budget[] = [...committed.entries()].map(([department_id, sum]) => ({ department_id, allocated: Math.round((sum * (BUDGET_SHARE[department_id.slice(4)] ?? 1.2)) / 10_000) * 10_000 }))
  for (const code of ['13', '14', '15', '16', '17', '18', '19']) budgets.push({ department_id: dep(code), allocated: ADMIN_BUDGET })
  return { firms, contracts, invoices, budgets }
}

/**
 * Seeds the contractors, their contracts and invoices and the budgets of the departments. Versioned like the programme: a store at this
 * version is left as it is (what was approved or paid stays), an older or empty one gets the whole set. Needs the structure (posts and places).
 * The stock movements and requests are not part of it: they are what people did.
 */
export function seedFinanciar(store: Store): void {
  if (store.posts.size === 0 || (store.counters.get(FINANCIAR_SEED_KEY) ?? 0) >= FINANCIAR_SEED_VERSION) return
  for (const c of [store.firms, store.contracts, store.invoices, store.budgets]) for (const [key] of [...c.entries()]) c.delete(key)
  const built = buildFinanciar(store)
  for (const f of built.firms) store.firms.set(f.id, f)
  for (const c of built.contracts) store.contracts.set(c.id, c)
  for (const i of built.invoices) store.invoices.set(i.id, i)
  for (const b of built.budgets) store.budgets.set(b.department_id, b)
  store.counters.set(FINANCIAR_SEED_KEY, FINANCIAR_SEED_VERSION)
}
