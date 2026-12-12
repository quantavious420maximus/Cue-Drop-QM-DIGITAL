/**
 * What QM says aloud, in English: the display text turned into words the voice reads correctly. Pure. The display text is never changed (digits and units stay
 * on the screen); only the spoken copy is expanded. Romanian number formatting (dot for thousands, comma for decimals) and English formatting are both read right:
 * „0,50 L” and „0.50 L” are both „zero point five liters”, „880.000 lei” is „eight hundred eighty thousand lei”, never „eight hundred eighty point zero zero zero”.
 */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const ORD_ONES = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth']

function below1000(n: number): string {
  const parts: string[] = []
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`)
    n %= 100
  }
  if (n >= 20) {
    const t = TENS[Math.floor(n / 10)]
    parts.push(n % 10 === 0 ? t : `${t}-${ONES[n % 10]}`)
  } else if (n > 0 || parts.length === 0) parts.push(ONES[n])
  return parts.join(' ')
}

/** A whole number in words, up to the trillions. */
export function words(n: number): string {
  if (!Number.isFinite(n)) return ''
  if (n < 0) return `minus ${words(-n)}`
  n = Math.floor(n)
  if (n < 1000) return below1000(n)
  const scales: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]
  const parts: string[] = []
  let rest = n
  for (const [size, name] of scales) {
    if (rest >= size) {
      parts.push(`${below1000(Math.floor(rest / size))} ${name}`)
      rest %= size
    }
  }
  if (rest > 0) parts.push(below1000(rest))
  return parts.join(' ')
}

/** 1 → first, 30 → thirtieth, 21 → twenty-first. */
export function ordinal(n: number): string {
  if (n < 20) return ORD_ONES[n]
  if (n % 10 === 0) return `${TENS[n / 10].slice(0, -1)}ieth`
  return `${TENS[Math.floor(n / 10)]}-${ORD_ONES[n % 10]}`
}

/** 2026 → twenty twenty-six, 2005 → two thousand five, 2000 → two thousand. */
export function yearWords(y: number): string {
  if (y >= 2000 && y < 2010) return y === 2000 ? 'two thousand' : `two thousand ${ONES[y - 2000]}`
  if (y >= 1100 && y < 2100) {
    const hi = Math.floor(y / 100)
    const lo = y % 100
    return `${words(hi)} ${lo === 0 ? 'hundred' : lo < 10 ? `oh ${ONES[lo]}` : words(lo)}`
  }
  return words(y)
}

const digitsWords = (d: string): string => d.split('').map((c) => ONES[Number(c)]).join(' ')

/** A piece of an address as it is dictated: dots, dashes and underscores said, letters as they are, digits one by one. */
const dictate = (s: string): string => s.replace(/[.]/g, ' dot ').replace(/-/g, ' dash ').replace(/_/g, ' underscore ').replace(/\d+/g, (d) => ` ${digitsWords(d)} `).replace(/\s+/g, ' ').trim()

/** A decimal number written with a comma or a point, in words: 0.5 → zero point five, trailing zeros dropped. Digits after the point are read one by one. */
function numberWords(int: string, frac: string | undefined): string {
  const f = (frac ?? '').replace(/0+$/, '')
  const whole = words(Number(int))
  return f === '' ? whole : `${whole} point ${digitsWords(f)}`
}

/**
 * The value of a number token as written in Romanian or English: `{ int, frac }` digits, or null when it is not one number.
 * „880.000”, „880 000” and „880,000” are thousands; „1,5”, „0,50”, „0.5” and „57.150,00” / „57,150.00” are decimals with the last separator as the point.
 */
export function parseNumber(token: string): { int: string; frac: string | undefined } | null {
  const t = token.replace(/[\u00a0\u202f ]/g, ' ')
  if (/^\d+$/.test(t)) return { int: t, frac: undefined }
  // groups of three separated by spaces: 880 000
  if (/^\d{1,3}( \d{3})+$/.test(t)) return { int: t.replace(/ /g, ''), frac: undefined }
  // one kind of separator, repeated: thousands (1.200.000, 1,200,000)
  if (/^\d{1,3}(?:\.\d{3}){2,}$/.test(t) || /^\d{1,3}(?:,\d{3}){2,}$/.test(t)) return { int: t.replace(/[.,]/g, ''), frac: undefined }
  const both = /^(\d{1,3}(?:[.,]\d{3})+)([.,])(\d+)$/.exec(t.replace(/ /g, ''))
  if (both) return { int: both[1].replace(/[.,]/g, ''), frac: both[3] }
  const spaced = /^(\d{1,3}(?: \d{3})+)[.,](\d+)$/.exec(t)
  if (spaced) return { int: spaced[1].replace(/ /g, ''), frac: spaced[2] }
  const one = /^(\d+)[.,](\d+)$/.exec(t)
  if (one) {
    const [, left, right] = one
    // a single group of exactly three digits after a non-zero head of up to three digits is thousands (880.000, 1,500); anything else is a decimal (0,500, 1,5, 12.25)
    if (right.length === 3 && left.length <= 3 && Number(left) > 0 && !left.startsWith('0')) return { int: left + right, frac: undefined }
    return { int: left, frac: right }
  }
  return null
}

const NUM = String.raw`\d+(?:[.,]\d+)*(?: \d{3})*`

interface Unit {
  one: string
  many: string
  /** Read after the number as a count, not a measure (lei, pieces). */
}

const UNITS: Record<string, Unit> = {
  l: { one: 'liter', many: 'liters' },
  litri: { one: 'liter', many: 'liters' },
  litru: { one: 'liter', many: 'liters' },
  ml: { one: 'milliliter', many: 'milliliters' },
  cl: { one: 'centiliter', many: 'centiliters' },
  dl: { one: 'deciliter', many: 'deciliters' },
  kg: { one: 'kilogram', many: 'kilograms' },
  g: { one: 'gram', many: 'grams' },
  mg: { one: 'milligram', many: 'milligrams' },
  t: { one: 'ton', many: 'tons' },
  km: { one: 'kilometer', many: 'kilometers' },
  m: { one: 'meter', many: 'meters' },
  cm: { one: 'centimeter', many: 'centimeters' },
  mm: { one: 'millimeter', many: 'millimeters' },
  'm²': { one: 'square meter', many: 'square meters' },
  m2: { one: 'square meter', many: 'square meters' },
  'km²': { one: 'square kilometer', many: 'square kilometers' },
  mp: { one: 'square meter', many: 'square meters' },
  min: { one: 'minute', many: 'minutes' },
  h: { one: 'hour', many: 'hours' },
  s: { one: 'second', many: 'seconds' },
  sec: { one: 'second', many: 'seconds' },
  '°c': { one: 'degree Celsius', many: 'degrees Celsius' },
  '°': { one: 'degree', many: 'degrees' },
  '%': { one: 'percent', many: 'percent' },
  buc: { one: 'piece', many: 'pieces' },
  pcs: { one: 'piece', many: 'pieces' },
  pers: { one: 'person', many: 'people' },
  ppl: { one: 'person', many: 'people' },
  lei: { one: 'lei', many: 'lei' },
  leu: { one: 'leu', many: 'lei' },
  ron: { one: 'lei', many: 'lei' },
  eur: { one: 'euro', many: 'euros' },
  euro: { one: 'euro', many: 'euros' },
  '€': { one: 'euro', many: 'euros' },
  '$': { one: 'dollar', many: 'dollars' },
  usd: { one: 'dollar', many: 'dollars' },
}

const UNIT_KEYS = Object.keys(UNITS).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const UNIT_RE = `(?:${UNIT_KEYS.join('|')})`
const NUMBER_UNIT = new RegExp(String.raw`(?<![\p{L}\d.,/:-])(${NUM})(?:\s?(${UNIT_RE})(?![\p{L}\d]))?`, 'giu')

/** More than ninety minutes are said as hours and minutes. */
function minutesWords(total: number): string {
  if (total <= 90) return `${words(total)} ${total === 1 ? 'minute' : 'minutes'}`
  const h = Math.floor(total / 60)
  const m = total % 60
  const hours = `${words(h)} ${h === 1 ? 'hour' : 'hours'}`
  return m === 0 ? hours : `${hours} and ${words(m)} ${m === 1 ? 'minute' : 'minutes'}`
}

function withUnit(token: string, unitRaw: string | undefined): string {
  const n = parseNumber(token.trim())
  if (!n) return token
  const value = Number(`${n.int}.${(n.frac ?? '').replace(/0+$/, '') || '0'}`)
  const text = numberWords(n.int, n.frac)
  if (!unitRaw) return text
  const key = unitRaw.toLowerCase()
  const u = UNITS[key] ?? UNITS[unitRaw]
  if (!u) return `${text} ${unitRaw}`
  if (key === 'min' && n.frac === undefined) return minutesWords(Number(n.int))
  if (key === 'h' && n.frac === undefined) return `${text} ${Number(n.int) === 1 ? 'hour' : 'hours'}`
  const singular = value === 1
  return `${text} ${singular ? u.one : u.many}`
}

const MONTHS: Record<string, number> = {
  ianuarie: 1, februarie: 2, martie: 3, aprilie: 4, mai: 5, iunie: 6, iulie: 7, august: 8, septembrie: 9, octombrie: 10, noiembrie: 11, decembrie: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, september: 9, october: 10, november: 11, december: 12,
}
const MONTH_EN = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const dateWords = (y: number | null, m: number, d: number): string => `${MONTH_EN[m]} ${ordinal(d)}${y === null ? '' : `, ${yearWords(y)}`}`

/** 17:30 → five thirty PM, 08:05 → eight oh five AM, 00:00 → midnight, 12:00 → noon. */
export function timeWords(h: number, m: number): string {
  if (h === 0 && m === 0) return 'midnight'
  if (h === 12 && m === 0) return 'noon'
  const suffix = h < 12 ? 'AM' : 'PM'
  const hh = h % 12 === 0 ? 12 : h % 12
  const mins = m === 0 ? '' : m < 10 ? ` oh ${ONES[m]}` : ` ${words(m)}`
  return `${words(hh)}${mins} ${suffix}`
}

const LETTER = (c: string): string => c.toUpperCase()

/** A code group read letter by letter, digits as numbers (leading zeros dropped when the digits stand alone). */
function spellGroup(g: string): string {
  const parts = g.match(/[A-Za-z]|\d+/g) ?? []
  return parts.map((p) => (/^\d+$/.test(p) ? (p.replace(/^0+(?=\d)/, '').length <= 9 ? words(Number(p)) : digitsWords(p)) : LETTER(p))).join(' ')
}

const ABBREV_WORDS = new Set(['DEMO', 'LED', 'LIVE', 'OK', 'WIFI', 'NATO', 'VAT'])

const SYMBOLS: [RegExp, string][] = [
  [/[±~≈]/g, ' about '],
  [/→|->|=>/g, ' to '],
  [/&/g, ' and '],
  [/[·•|]/g, ', '],
  [/…/g, '.'],
  [/[„”“"«»`]/g, ''],
  [/(?<!\p{L})['’]|['’](?!\p{L})/gu, ''],
]

/** The text the voice reads, in English. */
export function speechEnglish(input: string): string {
  let t = input
  // the demo addresses of the people (the reserved test domain) are read out, the way a person would dictate them; any other address is never spelled
  t = t.replace(/\b([A-Za-z0-9._-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)\.test\b/g, (_m, local: string, host: string) => `${dictate(local)} at ${dictate(host)} dot test`)
  // a demo phone number is read digit by digit
  t = t.replace(/\btel\. demo (\d+)/gi, (_m, d: string) => `demo phone ${digitsWords(d)}`)
  // markdown and links: nothing of them is read, and an address is never spelled out
  t = t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\bhttps?:\/\/\S+/gi, '').replace(/\bwww\.\S+/gi, '').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '')
  t = t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '').replace(/[*_`#]{1,3}(?=\S)/g, '').replace(/(?<=\S)[*_`]{1,3}/g, '')
  t = t.replace(/\s+/g, ' ')
  // a label in brackets is said once: „(simulat)” the first time, never again
  let labelled = false
  t = t.replace(/\s*\((simulat[ăa]?|simulated|demo|estimare|estimate|live)\)/gi, (_m, w: string) => {
    if (labelled) return ''
    labelled = true
    return /demo/i.test(w) ? ' demo' : /live/i.test(w) ? ' live' : /estim/i.test(w) ? ' estimated' : ' simulated'
  })
  // dates: 2026-11-30, 2026-11-30T17:30:00Z, 30 noiembrie 2026, 30 November
  t = t.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?Z?)?\b/g, (_m, y: string, mo: string, d: string, hh?: string, mm?: string) => `${dateWords(Number(y), Number(mo), Number(d))}${hh ? `, ${timeWords(Number(hh), Number(mm))}` : ''}`)
  t = t.replace(new RegExp(String.raw`\b(\d{1,2})\s+(${Object.keys(MONTHS).join('|')})(?:\s+(\d{4}))?\b`, 'gi'), (m, d: string, mo: string, y?: string) => (Number(d) >= 1 && Number(d) <= 31 ? dateWords(y ? Number(y) : null, MONTHS[mo.toLowerCase()], Number(d)) : m))
  t = t.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, (_m, d: string, mo: string, y: string) => dateWords(Number(y), Number(mo), Number(d)))
  // hours: 17:30 → five thirty PM
  t = t.replace(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/g, (_m, h: string, m: string) => timeWords(Number(h), Number(m)))
  // times, counts and ranges that use symbols
  t = t.replace(/\b(AM|PM|noon|midnight)\s?[-–]\s?(?=\w)/g, '$1 to ')
  t = t.replace(/[×✕]\s?(\d+)/g, ' times $1').replace(/\b(\d+)\s?[×✕]/g, '$1 times ')
  t = t.replace(/(?<![\d/])\b(\d{1,4})\/(\d{1,4})\b(?![\d/])/g, (_m, a: string, b: string) => `${words(Number(a))} of ${words(Number(b))}`)
  // a range: 30-70 lei → thirty to seventy lei
  t = t.replace(new RegExp(String.raw`(?<![\p{L}\d.,/-])(${NUM})\s?[-–]\s?(${NUM})(?:\s?(${UNIT_RE})(?![\p{L}\d]))?`, 'giu'), (_m, a: string, b: string, u?: string) => `${withUnit(a, undefined)} to ${withUnit(b, u)}`)
  // the numbers of contracts and invoices: CTR-2026-033, CIM-2025-00001, DEMO-0007: letters, the year as a year, the number digit by digit
  t = t.replace(/\b(CTR|CIM)-(\d{4})-(\d{3,5})\b/g, (_m, kind: string, y: string, n: string) => `${kind.split('').join(' ')}, ${yearWords(Number(y))}, ${digitsWords(n)}`)
  t = t.replace(/\bDEMO-(\d{4})\b/g, (_m, n: string) => `demo, ${digitsWords(n)}`)
  // codes: ACR-FQST-E8ZR-REC6, C-14, SCN-000002, DEMO-0007
  t = t.replace(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g, (m) => {
    const groups = m.split('-')
    return groups.map(spellGroup).join(groups.length > 2 ? ', ' : ' ')
  })
  // „3D”
  t = t.replace(/\b3D\b/g, 'three D')
  // numbers with their units, then every number left
  t = t.replace(NUMBER_UNIT, (_m, n: string, u?: string) => withUnit(n, u))
  // letters-and-digits words like „E8ZR” or „bar6”
  t = t.replace(/\b([A-Za-z]+)(\d+)\b/g, (_m, l: string, d: string) => `${l} ${words(Number(d))}`)
  // abbreviations in capitals: spelled, unless they are read as words
  t = t.replace(/\b[A-Z]{2,5}\b/g, (m) => (ABBREV_WORDS.has(m) ? m.toLowerCase() : m.split('').join(' ')))
  // symbols
  for (const [re, to] of SYMBOLS) t = t.replace(re, to)
  t = t.replace(/\+(?=\s?\w)/g, ' plus ').replace(/#\s?(?=\w)/g, 'number ').replace(/%/g, ' percent').replace(/€/g, ' euros').replace(/°C/g, ' degrees Celsius')
  t = t.replace(/\(([^)]*)\)/g, ', $1,').replace(/[()[\]{}<>*_^=\\]/g, ' ').replace(/\//g, ' ').replace(/\s*;\s*/g, '; ')
  t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/,\s*;/g, ';').replace(/,\s*,/g, ',').replace(/,\s*([.!?])/g, '$1').replace(/\s+/g, ' ').trim()
  return t.replace(/^,\s*/, '')
}
