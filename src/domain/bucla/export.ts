import { lei, toCsv, type Cell } from '../bani/csv'
import type { Block, BuclaView, ClipFigures, Conversion, GroupFigures, Series } from './figures'
import type { FanRank } from './rank'

/** The tables of the Loop page that can be downloaded: the same ones the page draws. */
export const BUCLA_TABLES = ['pas-cu-pas', 'pe-clip', 'pe-piesa', 'pe-artist', 'pe-campanie', 'clasament'] as const
export type BuclaTable = (typeof BUCLA_TABLES)[number]
export const isBuclaTable = (v: unknown): v is BuclaTable => typeof v === 'string' && (BUCLA_TABLES as readonly string[]).includes(v)

/** Said on every row: where the figure comes from. `urmărit`: opens, add-to-carts and orders the app counted through the links. `seed demo`: demo history, never clicked. */
export const SOURCE_WORD: Record<Series, string> = { urmarit: 'urmărit în aplicație', seed: 'seed demo (nu sunt clicuri reale)' }
const COUNTED = 'număr din înregistrările aplicației (date de test)'
const COMPUTED = 'calculat din cifrele de mai sus'

const pct = (r: number | null): number | null => (r === null ? null : Math.round(r * 1000) / 10)
const NO_CAMPAIGN = 'fără campanie'

const STEP_WORD: Record<Conversion['key'], [string, string]> = {
  holders_joined: ['Posesori de bilet', 'Înscriși într-o campanie'],
  made_approved: ['Clipuri făcute', 'Clipuri aprobate'],
  approved_opened: ['Clipuri aprobate și active', 'Clipuri deschise măcar o dată'],
  open_cart: ['Deschideri', 'Adăugări în coș'],
  cart_order: ['Adăugări în coș', 'Comenzi'],
  open_order: ['Deschideri', 'Comenzi'],
}

function steps(b: Block): Cell[][] {
  const kind = (k: Conversion['key']): string => (k === 'open_cart' || k === 'cart_order' || k === 'open_order' ? SOURCE_WORD[b.origin] : b.origin === 'seed' ? SOURCE_WORD.seed : COUNTED)
  return b.conversions.map((c): Cell[] => [STEP_WORD[c.key][0], c.from, STEP_WORD[c.key][1], c.to, pct(c.rate), b.origin === 'seed' ? SOURCE_WORD.seed : kind(c.key), COMPUTED])
}

const clipRow = (r: ClipFigures): Cell[] => [r.clip_id, r.song, r.artist, r.campaign ?? NO_CAMPAIGN, r.live ? 'da' : 'nu', r.opens, r.carts, r.orders, lei(r.value), pct(r.opens > 0 ? r.carts / r.opens : null), pct(r.carts > 0 ? r.orders / r.carts : null), SOURCE_WORD[r.origin]]
const groupRow = (r: GroupFigures, withSub: boolean, withParticipants: boolean): Cell[] => [
  r.label ?? NO_CAMPAIGN,
  ...(withSub ? [r.sub] : []),
  ...(withParticipants ? [r.participants] : []),
  r.clips,
  r.opens,
  r.carts,
  r.orders,
  lei(r.value),
  pct(r.open_to_cart),
  pct(r.cart_to_order),
  SOURCE_WORD[r.origin],
]

const COUNTS = ['Deschideri', 'Adăugări în coș', 'Comenzi', 'Valoarea comenzilor (lei)', 'Deschidere → coș (%)', 'Coș → comandă (%)', 'Sursa cifrelor']

/**
 * One table of the Loop page as a file (`;` between fields, UTF-8 with a BOM). Every row says where its figure comes from; the seeded series, when asked
 * for, is a set of rows of its own with its own label, never added into a tracked row.
 */
export function buclaCsv(view: BuclaView, ranking: FanRank[], table: BuclaTable): { filename: string; body: string } {
  const filename = `scena-bucla-${table}.csv`
  const blocks = [view.tracked, ...(view.seeded ? [view.seeded] : [])]
  switch (table) {
    case 'pas-cu-pas':
      return { filename, body: toCsv(['De la', 'Număr', 'La', 'Număr', 'Conversie (%)', 'Sursa cifrelor', 'Cum e calculat'], blocks.flatMap(steps)) }
    case 'pe-clip':
      return { filename, body: toCsv(['Clip', 'Piesa', 'Artist', 'Campania', 'Activ', ...COUNTS], blocks.flatMap((b) => b.by_clip.map(clipRow))) }
    case 'pe-piesa':
      return { filename, body: toCsv(['Piesa', 'Artist', 'Clipuri active', ...COUNTS], blocks.flatMap((b) => b.by_song.map((r) => groupRow(r, true, false)))) }
    case 'pe-artist':
      return { filename, body: toCsv(['Artist', 'Clipuri active', ...COUNTS], blocks.flatMap((b) => b.by_artist.map((r) => groupRow(r, false, false)))) }
    case 'pe-campanie':
      return { filename, body: toCsv(['Campania', 'Înscriși', 'Clipuri active', ...COUNTS], blocks.flatMap((b) => b.by_campaign.map((r) => groupRow(r, false, true)))) }
    case 'clasament':
      return {
        filename,
        body: toCsv(
          ['Loc', 'Fan', 'Comenzi aduse', 'Valoarea comenzilor (lei)', 'Clipuri', 'Avantaj propus', 'Decizie', 'Decis de', 'Sursa cifrelor'],
          ranking.map((f): Cell[] => [f.rank, f.name, f.orders, lei(f.value), f.clips, f.proposed ? 'da' : 'nu', f.perk ? (f.perk.status === 'acordat' ? 'acordat' : 'refuzat') : 'în așteptare', f.perk?.decided_by ?? null, SOURCE_WORD.urmarit]),
        ),
      }
  }
}
