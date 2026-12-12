import { toBani } from '../money'
import type { Benefit } from '../types'
import type { BenefitDraft, LineError, ProductDraft } from './types'

const MAX_NAME = 120

/** Romanian decimal: `199,50`, `1.250,5`, `199.5` or `199`, at most two decimals. null when it is not a number. */
export function parseDecimal(raw: string): number | null {
  let s = raw.trim().replace(/\s+/g, '')
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replaceAll('.', '')
  s = s.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

const wholeNumber = (raw: string): number | null => (/^\d+$/.test(raw.trim()) ? Number(raw.trim()) : null)

/** A real calendar day written `YYYY-MM-DD`. */
export function isRealDay(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return false
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3])
}

/** The non-empty lines with their 1-based numbers. Lines starting with `#` are comments. */
function linesOf(text: string): { line: number; fields: string[] }[] {
  return text
    .split(/\r?\n/)
    .map((raw, i) => ({ line: i + 1, raw: raw.trim() }))
    .filter((l) => l.raw !== '' && !l.raw.startsWith('#'))
    .map((l) => ({ line: l.line, fields: l.raw.split(';').map((f) => f.trim()) }))
}

const TICKET_FORMAT = 'nume; preț RON; taxă RON; stoc; zile; rate maxime (poate lipsi); data de început'

/** One ticket per line: nume; preț RON; taxă RON; stoc; zile; rate maxime (optional); data de început (AAAA-LL-ZZ). */
export function parseTicketList(text: string): { products: ProductDraft[]; errors: LineError[] } {
  const products: ProductDraft[] = []
  const errors: LineError[] = []
  const seen = new Map<string, number>()
  for (const { line, fields } of linesOf(text)) {
    if (fields.length < 6 || fields.length > 7) {
      errors.push({ line, message: `Linia are ${fields.length} câmpuri, iar un bilet se scrie așa: ${TICKET_FORMAT}.` })
      continue
    }
    const [name, priceRaw, feeRaw, stockRaw, daysRaw] = fields
    const rateRaw = fields.length === 7 ? fields[5] : ''
    const dateRaw = fields[fields.length - 1]
    const problems: string[] = []
    const price = parseDecimal(priceRaw)
    const fee = parseDecimal(feeRaw)
    const stock = wholeNumber(stockRaw)
    const days = wholeNumber(daysRaw)
    const rate = rateRaw === '' ? null : wholeNumber(rateRaw)
    if (name === '' || name.length > MAX_NAME) problems.push('Numele biletului lipsește sau e prea lung.')
    if (price === null || price <= 0) problems.push('Prețul trebuie să fie un număr mai mare ca 0, în RON, de exemplu 199,50.')
    if (fee === null) problems.push('Taxa trebuie să fie un număr în RON, zero sau mai mare, de exemplu 7,50.')
    if (stock === null) problems.push('Stocul trebuie să fie un număr întreg, zero sau mai mare.')
    if (days === null || days < 1 || days > 14) problems.push('Numărul de zile trebuie să fie un număr întreg între 1 și 14.')
    if (rateRaw !== '' && (rate === null || rate < 2 || rate > 12)) problems.push('Ratele maxime trebuie să fie un număr întreg între 2 și 12, sau câmpul rămâne gol.')
    if (!isRealDay(dateRaw)) problems.push('Data de început trebuie scrisă AAAA-LL-ZZ, de exemplu 2027-07-08.')
    const key = name.toLowerCase()
    if (name !== '' && seen.has(key)) problems.push(`Biletul „${name}” apare și pe linia ${seen.get(key)}.`)
    if (problems.length > 0 || price === null || fee === null || stock === null || days === null) {
      errors.push({ line, message: problems.join(' ') })
      continue
    }
    seen.set(key, line)
    products.push({ line, name, price: toBani(price), fee_amount: fee, stock, nr_of_days: days, installments_max_count: rate, starts_on: dateRaw })
  }
  return { products, errors }
}

const KINDS: Record<string, Benefit['kind']> = { transport: 'transport', cazare: 'accommodation', fast_lane: 'fast_lane', merch: 'merch' }

/** Lines `nume; tip; preț RON; stoc`, where tip is transport, cazare, fast_lane or merch. */
export function parseProductList(text: string): { benefits: BenefitDraft[]; errors: LineError[] } {
  const benefits: BenefitDraft[] = []
  const errors: LineError[] = []
  for (const { line, fields } of linesOf(text)) {
    if (fields.length !== 4) {
      errors.push({ line, message: `Linia are ${fields.length} câmpuri, iar un produs se scrie așa: nume; tip; preț RON; stoc.` })
      continue
    }
    const [name, tip, priceRaw, stockRaw] = fields
    const problems: string[] = []
    const kind = KINDS[tip.toLowerCase()]
    const price = parseDecimal(priceRaw)
    const stock = wholeNumber(stockRaw)
    if (name === '' || name.length > MAX_NAME) problems.push('Numele produsului lipsește sau e prea lung.')
    if (!kind) problems.push(`Tipul „${tip}” nu există. Alege unul dintre: ${Object.keys(KINDS).join(', ')}.`)
    if (price === null) problems.push('Prețul trebuie să fie un număr în RON, de exemplu 150 sau 150,50.')
    if (stock === null) problems.push('Stocul trebuie să fie un număr întreg, zero sau mai mare.')
    if (problems.length > 0 || !kind || price === null || stock === null) {
      errors.push({ line, message: problems.join(' ') })
      continue
    }
    benefits.push({ line, name, kind, value: toBani(price), stock })
  }
  return { benefits, errors }
}
