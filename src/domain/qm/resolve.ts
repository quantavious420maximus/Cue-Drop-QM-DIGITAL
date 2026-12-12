/**
 * Names the way a person says them: places, departments and roles resolved tolerantly (no diacritics, synonyms, „nord-vest” for the
 * north entrance). Pure: the candidates come in, ranked candidates come out. When two are too close, the caller asks one short question.
 */

export interface Named {
  id: string
  name: string
  /** `scena`, `bar`, `poarta`, `sector`, `zona`... */
  kind: string
}

export interface Candidate<T extends Named = Named> {
  item: T
  score: number
}

export interface Resolution<T extends Named = Named> {
  /** The one it is, when there is one that is clearly the best. */
  chosen: T | null
  /** Every plausible candidate, best first (at most 4). */
  candidates: Candidate<T>[]
  /** True when more than one is plausible and none is clearly the best: ask. */
  ambiguous: boolean
}

/** Lower case, no diacritics, only letters and digits, single spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ș|ş/g, 's')
    .replace(/ț|ţ/g, 't')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const STOP = new Set(['de', 'la', 'din', 'spre', 'pe', 'cu', 'in', 'si', 'a', 'al', 'ale', 'un', 'o', 'sa', 'catre', 'lui', 'unei', 'unui', 'cel', 'cea', 'ul', 'le', 'i'])
const tokens = (text: string): string[] => normalize(text).split(' ').filter((t) => t !== '' && !STOP.has(t))

/** Lower than this a name is not a match at all. */
const MIN_SCORE = 0.55
/** The best must beat the second by this much, else it is a question. */
const MARGIN = 0.06

/** How the words of a kind are said, and what the number after them means. */
const KIND_WORDS: Record<string, string[]> = {
  scena: ['scena', 'scene', 'stage'],
  bar: ['bar', 'barul', 'baruri', 'barului'],
  poarta: ['poarta', 'poarte', 'porti', 'intrarea', 'intrare', 'gate', 'entrance'],
  sector: ['sector', 'sectorul'],
  stand: ['stand', 'standul', 'standuri'],
  bloc_sanitar: ['toaleta', 'toalete', 'wc', 'bloc', 'blocul', 'sanitar', 'sanitare', 'sanitary', 'block', 'toilet', 'toilets'],
  punct_info: ['info'],
  magazin: ['magazin', 'magazinul', 'shop'],
}

/** The kind of place a phrase names by its words alone („poarta”, „un bar”, „the gate”), null when it names none. */
export function kindOfWords(text: string): string | null {
  const words = normalize(text).split(' ')
  for (const [kind, said] of Object.entries(KIND_WORDS)) if (words.some((w) => said.includes(w))) return kind
  return null
}

/** „the gates”, „porțile”, „celelalte baruri”: every place of one kind, said in the plural with no name and no number. Null when the words name anything else. */
export function kindOfPlural(text: string): string | null {
  const words = normalize(text).split(' ').filter((w) => !['the', 'other', 'others', 'all', 'de', 'la', 'din', 'toate', 'alte', 'celelalte', 'from'].includes(w))
  if (words.length !== 1) return null
  const plural: Record<string, string> = { gates: 'poarta', entrances: 'poarta', porti: 'poarta', portile: 'poarta', intrari: 'poarta', intrarile: 'poarta', bars: 'bar', baruri: 'bar', barurile: 'bar', stands: 'stand', standuri: 'stand', standurile: 'stand', stages: 'scena', scene: 'scena', scenele: 'scena' }
  return plural[words[0]] ?? null
}

/** „poarta de langa scena 2”: the kind asked for and the place it stands near. Null when the phrase is not of that shape. */
export function nearPhrase(text: string): { kind: string; anchor: string } | null {
  const m = normalize(text).match(/^(.+?) (?:de )?(?:langa|near|next to|close to|beside|aproape de|nearest to|closest to|by) (.+)$/)
  if (!m) return null
  const kind = kindOfWords(m[1])
  return kind ? { kind, anchor: m[2] } : null
}

/** How the four main stages are said by people: the one list the model's tool descriptions and prompt are built from. */
export const STAGE_SYNONYMS =
  'Stage 1 (Beach, Please! Stage) is also “scena mare”, “scena principală”, “main stage”, “scena 1”. Stage 2 (Essence Stage) is also “essence”. Stage 3 (Nibiru Arena) is also “arena”. Stage 4 (The Fool Stand-up Comedy) is also “stand-up”, “comedy”.'

/** Phrases that mean one particular place whatever its name says. Checked on the normalized text. */
const PLACE_ALIASES: { phrase: string; id: string; not?: string; exact?: boolean }[] = [
  { phrase: 'nord vest', id: 'poarta-1', not: 'fast' },
  { phrase: 'intrarea de nord', id: 'poarta-1', not: 'fast' },
  { phrase: 'intrare nord', id: 'poarta-1', not: 'fast' },
  { phrase: 'poarta de nord', id: 'poarta-1', not: 'fast' },
  { phrase: 'poarta nord', id: 'poarta-1', not: 'fast' },
  { phrase: 'nord', id: 'poarta-1', not: 'fast' },
  // the same gates as an English speaker names them
  { phrase: 'north west', id: 'poarta-1', not: 'fast' },
  { phrase: 'northwest', id: 'poarta-1', not: 'fast' },
  { phrase: 'southeast', id: 'poarta-3', not: 'fast' },
  { phrase: 'nordvest', id: 'poarta-1', not: 'fast' },
  { phrase: 'sudest', id: 'poarta-3', not: 'fast' },
  { phrase: 'north gate', id: 'poarta-1', not: 'fast' },
  { phrase: 'north entrance', id: 'poarta-1', not: 'fast' },
  { phrase: 'north', id: 'poarta-1', not: 'fast' },
  { phrase: 'south east', id: 'poarta-3', not: 'fast' },
  { phrase: 'south gate', id: 'poarta-3', not: 'fast' },
  { phrase: 'south entrance', id: 'poarta-3', not: 'fast' },
  { phrase: 'fast lane north', id: 'poarta-2' },
  { phrase: 'fast lane south', id: 'poarta-4' },
  { phrase: 'sud est', id: 'poarta-3', not: 'fast' },
  { phrase: 'intrarea de sud', id: 'poarta-3', not: 'fast' },
  { phrase: 'poarta de sud', id: 'poarta-3', not: 'fast' },
  { phrase: 'fast lane nord', id: 'poarta-2' },
  { phrase: 'fast lane sud', id: 'poarta-4' },
  { phrase: 'scena mare', id: 'scena-1' },
  { phrase: 'main stage', id: 'scena-1' },
  { phrase: 'prima scena', id: 'scena-1' },
  { phrase: 'scena principala', id: 'scena-1' },
  { phrase: 'big stage', id: 'scena-1' },
  { phrase: 'first stage', id: 'scena-1' },
  { phrase: 'scena cea mare', id: 'scena-1' },
  { phrase: 'scenei mari', id: 'scena-1' },
  { phrase: 'scenei principale', id: 'scena-1' },
  // one word names the stage only when it is the whole phrase: „zona Essence” is a sector, not the stage
  { phrase: 'essence', id: 'scena-2', exact: true },
  { phrase: 'arena', id: 'scena-3', exact: true },
  { phrase: 'stand up', id: 'scena-4', exact: true },
  { phrase: 'comedy', id: 'scena-4', exact: true },
  { phrase: 'beach please', id: 'scena-1' },
  { phrase: 'comanda', id: 'central' },
  { phrase: 'centrul de comanda', id: 'central' },
]

/** The numbers from one to ten as they are said after the name of a kind of place. „o”, „un” and „nouă” are left out: they are words of their own. */
const SPOKEN_NUMBERS: Record<string, number> = { unu: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, zece: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }

const hasPhrase = (text: string, phrase: string): boolean => ` ${text} `.includes(` ${phrase} `)

/** „bar 3”, „scena 2”, „poarta 1”: a kind word followed by a number names that one place, by the number at the end of its id. */
function byNumber<T extends Named>(text: string, places: readonly T[]): T[] {
  const words = text.split(' ')
  const out: T[] = []
  for (let i = 0; i < words.length - 1; i++) {
    // „bar six”, „poarta doi”: a number said as a word, right after the kind word
    const n = /^\d{1,3}$/.test(words[i + 1]) ? words[i + 1] : String(SPOKEN_NUMBERS[words[i + 1]] ?? '')
    if (n === '') continue
    for (const [kind, said] of Object.entries(KIND_WORDS)) {
      if (!said.includes(words[i])) continue
      const hit = places.find((p) => p.kind === kind && new RegExp(`-${Number(n)}$`).test(p.id))
      if (hit && !out.includes(hit)) out.push(hit)
    }
  }
  return out
}

/** Finds the place a person means in a piece of speech. The places are given; nothing is invented. */
export function resolvePlace<T extends Named>(text: string, places: readonly T[]): Resolution<T> {
  // „barul numărul 6”, „bar nr. 6”, „bar number 6”: the word for „number” only says that a number follows
  const said = normalize(text).replace(/\b(numarul|numar|nr|number|no)\b/g, ' ').replace(/\s+/g, ' ').trim()
  if (said === '') return { chosen: null, candidates: [], ambiguous: false }
  const numbered = byNumber(said, places)
  if (numbered.length > 0) {
    const c = numbered.map((item): Candidate<T> => ({ item, score: 1 }))
    return { chosen: numbered.length === 1 ? numbered[0] : null, candidates: c.slice(0, 4), ambiguous: numbered.length > 1 }
  }
  for (const a of PLACE_ALIASES) {
    if ((a.exact ? said === a.phrase : hasPhrase(said, a.phrase)) && !(a.not && hasPhrase(said, a.not))) {
      const hit = places.find((p) => p.id === a.id)
      if (hit) return { chosen: hit, candidates: [{ item: hit, score: 1 }], ambiguous: false }
    }
  }
  const q = tokens(said)
  if (q.length === 0) return { chosen: null, candidates: [], ambiguous: false }
  const scored: Candidate<T>[] = []
  for (const item of places) {
    const n = tokens(item.name)
    if (n.length === 0) continue
    const matched = q.filter((t) => n.some((x) => x === t || (t.length >= 4 && (x.startsWith(t) || t.startsWith(x) && x.length >= 4))))
    if (matched.length === 0) continue
    const coverage = matched.length / q.length
    const share = n.filter((x) => q.some((t) => x === t || (t.length >= 4 && (x.startsWith(t) || t.startsWith(x) && x.length >= 4)))).length / n.length
    scored.push({ item, score: 0.7 * coverage + 0.3 * share })
  }
  scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id, 'en', { numeric: true }))
  const good = scored.filter((c) => c.score >= MIN_SCORE)
  if (good.length === 0) return { chosen: null, candidates: scored.slice(0, 4), ambiguous: false }
  const [best, second] = good
  const clear = !second || best.score - second.score >= MARGIN
  return { chosen: clear ? best.item : null, candidates: good.slice(0, 4), ambiguous: !clear }
}

/** Words for departments, as people say them, to the department ids they mean. */
export const DEPARTMENT_WORDS: { words: string[]; id: string }[] = [
  { words: ['securitate', 'paza', 'agenti de paza', 'agenti securitate', 'paznici', 'security', 'guards', 'security guards'], id: 'dep-46' },
  { words: ['crowd', 'crowd management', 'steward', 'stewarzi', 'stewards', 'fluxuri'], id: 'dep-47' },
  { words: ['medical', 'medici', 'paramedici', 'ambulanta', 'salvare', 'medics', 'paramedics', 'doctors', 'ambulance'], id: 'dep-49' },
  { words: ['incendii', 'pompieri', 'urgente', 'isu', 'fire', 'firefighters', 'fire brigade'], id: 'dep-48' },
  { words: ['baruri', 'barmani', 'barmanii', 'barista', 'bartenders', 'bar staff'], id: 'dep-60' },
  { words: ['food', 'food court', 'mancare'], id: 'dep-61' },
  { words: ['curatenie', 'curatenia', 'menaj', 'cleaning', 'cleaners'], id: 'dep-63' },
  { words: ['toalete', 'dusuri', 'toilets', 'showers'], id: 'dep-64' },
  { words: ['deseuri', 'gunoi', 'waste', 'rubbish'], id: 'dep-65' },
  { words: ['porti', 'operatiuni porti', 'acces', 'gate operations', 'gate staff'], id: 'dep-54' },
  { words: ['ticketing', 'bilete', 'box office', 'tickets'], id: 'dep-52' },
  { words: ['guest', 'guest services', 'info'], id: 'dep-56' },
  { words: ['audio', 'sunet', 'sound'], id: 'dep-31' },
  { words: ['lumini', 'lights', 'lighting'], id: 'dep-32' },
  { words: ['video', 'led'], id: 'dep-33' },
  { words: ['logistica', 'marfa', 'logistics'], id: 'dep-42' },
  { words: ['event control', 'dispecerat'], id: 'dep-05' },
  { words: ['radio', 'comunicatii', 'communications'], id: 'dep-81' },
  { words: ['it', 'retea', 'retele', 'network'], id: 'dep-80' },
  { words: ['juridic', 'legal'], id: 'dep-07' },
  { words: ['finante', 'financiar', 'controlling', 'finance'], id: 'dep-13' },
  { words: ['voluntari', 'workforce', 'volunteers'], id: 'dep-78' },
]

export interface DepartmentLike {
  id: string
  code: string
  name: string
}

/** The department a person means: by the words people use, then by the words of its name. */
export function resolveDepartment<T extends DepartmentLike>(text: string, departments: readonly T[]): Resolution<T & Named> {
  const said = normalize(text)
  const named = departments.map((d): T & Named => ({ ...d, kind: 'departament' }))
  if (said === '') return { chosen: null, candidates: [], ambiguous: false }
  const byCode = said.match(/\bdep(?:artamentul)? (\d{1,2})\b/)
  if (byCode) {
    const hit = named.find((d) => d.id === `dep-${byCode[1].padStart(2, '0')}`)
    if (hit) return { chosen: hit, candidates: [{ item: hit, score: 1 }], ambiguous: false }
  }
  const hits = new Map<string, number>()
  for (const w of DEPARTMENT_WORDS) {
    for (const phrase of w.words) if (hasPhrase(said, normalize(phrase))) hits.set(w.id, Math.max(hits.get(w.id) ?? 0, 0.8 + Math.min(0.2, phrase.length / 100)))
  }
  if (hits.size > 0) {
    const out = [...hits.entries()]
      .map(([id, score]) => ({ item: named.find((d) => d.id === id), score }))
      .filter((c): c is Candidate<T & Named> => c.item !== undefined)
      .sort((a, b) => b.score - a.score)
    if (out.length > 0) {
      const clear = out.length === 1 || out[0].score - out[1].score >= MARGIN
      return { chosen: clear ? out[0].item : null, candidates: out.slice(0, 4), ambiguous: !clear }
    }
  }
  return resolvePlace(text, named) as Resolution<T & Named>
}

/** The title a person asks for („paramedic”, „agent de pază”) matched against the titles that exist; the exact words, tolerant of case and diacritics. */
export function matchTitles(text: string, titles: readonly string[]): string[] {
  const q = tokens(text).filter((t) => t.length >= 4)
  if (q.length === 0) return []
  return titles.filter((title) => {
    const n = tokens(title)
    return q.every((t) => n.some((x) => x.startsWith(t.slice(0, Math.max(4, t.length - 2))) || t.startsWith(x.slice(0, Math.max(4, x.length - 2)))))
  })
}

const WORD_NUMBERS: Record<string, number> = { un: 1, unu: 1, o: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }

/** A count from speech: digits, or the words from one to ten. Null when there is none. */
export function countIn(text: string): number | null {
  const said = normalize(text)
  const digits = said.match(/\b(\d{1,3})\b/)
  if (digits) return Number(digits[1])
  for (const w of said.split(' ')) if (w in WORD_NUMBERS && w !== 'o' && w !== 'un' && w !== 'noua') return WORD_NUMBERS[w]
  return null
}

/** A short question that asks which one, from the candidates, in words: „Te referi la Zona Nibiru Arena, Nibiru Arena sau Nibiru Merch Store?” */
export function whichOne(candidates: readonly Candidate[], noun = 'la', lang: 'ro' | 'en' = 'ro'): string {
  const names = candidates.slice(0, 3).map((c) => c.item.name)
  if (lang === 'en') {
    if (names.length === 0) return 'I did not catch the place. Tell me its name.'
    const what = noun === 'la' ? '' : 'the department '
    return names.length === 1 ? `Do you mean ${what}${names[0]}?` : `Do you mean ${what}${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}?`
  }
  if (names.length === 0) return 'Nu am înțeles locul. Spune-mi numele lui.'
  if (names.length === 1) return `Te referi ${noun} ${names[0]}?`
  return `Te referi ${noun} ${names.slice(0, -1).join(', ')} sau ${names[names.length - 1]}?`
}
