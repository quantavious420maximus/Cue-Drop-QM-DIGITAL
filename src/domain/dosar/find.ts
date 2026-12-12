import type { Store } from '../store'
import { ENTITY_NAMES, entityOf, type EntityName } from './registry'

/**
 * How a sentence says which record it means, and which field of it it asks for. Pure text work on the catalogue: the same words are used by the
 * parser that works without a model and by the tool the model calls. No store is changed, nothing is guessed: what matches nothing is not a hit.
 */

/** Lower case, no diacritics, only letters and digits, single spaces. */
export function norm(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ș|ş/g, 's')
    .replace(/ț|ţ/g, 't')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const STOP = new Set(['de', 'la', 'din', 'cu', 'in', 'si', 'a', 'al', 'ale', 'un', 'o', 'lui', 'the', 'of', 'is', 'to', 'for', 'and', 'on', 'at', 'an', 'what', 'which', 'care', 'este', 'e', 'sa', 'se'])

const ENDINGS = ['ului', 'lui', 'ilor', 'elor', 'ile', 'ele', 'ul', 'ii', 'ei', 'le', 'ing', 'ed', 'es', 'i', 'e', 'a', 's', 'd']

/** The word without its ending: `contractului` and `contracte` are `contract`, `nasterii` and `nastere` are `naster`, `hired` and `hire` are `hire`. */
function stem(w: string): string {
  if (w.length < 5) return w
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 4) return w.slice(0, -e.length)
  return w
}

/** Whether a word of the sentence is the word of a phrase: the same, or the same up to an ending. */
function sameWord(said: string, phrase: string): boolean {
  return said === phrase || (said.length >= 5 && phrase.length >= 5 && stem(said) === stem(phrase))
}

interface Phrase {
  entity: EntityName
  key: string
  words: string[]
}

const phraseWords = (p: string): string[] => norm(p).split(' ').filter((w) => w !== '' && !STOP.has(w))

let PHRASES: Phrase[] | null = null

function phrases(): Phrase[] {
  if (PHRASES) return PHRASES
  const out: Phrase[] = []
  for (const name of ENTITY_NAMES) {
    for (const [key, spec] of Object.entries(entityOf(name).fields)) {
      if (spec === 'internal') continue
      for (const p of [spec.label.ro, spec.label.en, ...(spec.also ?? []), ...(spec.ask ? [spec.ask.ro.replace('{x}', ' '), spec.ask.en.replace('{x}', ' ')] : [])]) {
        const words = phraseWords(p)
        if (words.length > 0) out.push({ entity: name, key, words })
      }
    }
  }
  PHRASES = out
  return out
}

/** Where the phrase's words stand in the sentence, in order and close together (at most two other words between), or null. */
function spanOf(said: string[], words: string[]): [number, number] | null {
  for (let i = 0; i < said.length; i++) {
    if (!sameWord(said[i], words[0])) continue
    let at = i
    let ok = true
    for (let k = 1; k < words.length; k++) {
      let found = -1
      for (let j = at + 1; j <= Math.min(said.length - 1, at + 8); j++) if (sameWord(said[j], words[k])) { found = j; break }
      if (found < 0) { ok = false; break }
      at = found
    }
    if (ok) return [i, at]
  }
  return null
}

export interface FieldHit {
  entity: EntityName
  fields: string[]
  /** How much of the sentence the fields explain: the entity with the most is the one asked about. */
  score: number
}

/** The fields each kind of record is asked for in a sentence: longer phrases first, a word is explained once per record kind. */
export function fieldHits(text: string): FieldHit[] {
  const said = norm(text).split(' ')
  const per = new Map<EntityName, { key: string; from: number; to: number; score: number }[]>()
  for (const p of phrases()) {
    const span = spanOf(said, p.words)
    if (!span) continue
    const score = p.words.reduce((n, w) => n + 6 + (said.includes(w) ? 4 : 0), 0)
    per.set(p.entity, [...(per.get(p.entity) ?? []), { key: p.key, from: span[0], to: span[1], score }])
  }
  const out: FieldHit[] = []
  for (const [entity, hits] of per) {
    const taken: { from: number; to: number }[] = []
    const keys: string[] = []
    let total = 0
    for (const h of hits.sort((a, b) => b.score - a.score || a.from - b.from)) {
      if (taken.some((t) => h.from <= t.to && h.to >= t.from)) continue
      taken.push(h)
      if (!keys.includes(h.key)) keys.push(h.key)
      total += h.score
    }
    out.push({ entity, fields: keys, score: total })
  }
  return out
}

// ---- which record --------------------------------------------------------------------------------------------------

type Rec = Record<string, unknown>

interface NameIndex {
  tokens: Map<string, Set<string>>
}
const nameCache = new WeakMap<Store, { sig: string; index: NameIndex }>()

function nameIndex(store: Store): NameIndex {
  const sig = `${store.posts.size}:${[...store.posts.values()].reduce((n, p) => n + p.holder.length, 0)}`
  const hit = nameCache.get(store)
  if (hit && hit.sig === sig) return hit.index
  const tokens = new Map<string, Set<string>>()
  for (const p of store.posts.values()) for (const t of norm(p.holder).split(' ')) tokens.set(t, (tokens.get(t) ?? new Set()).add(p.id))
  const index = { tokens }
  nameCache.set(store, { sig, index })
  return index
}

const byId = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true })

/** The posts whose holder's name the sentence says, wholly or in part. Several when only a first or a last name is said. */
export function postsNamed(store: Store, text: string): string[] {
  const { tokens } = nameIndex(store)
  const said = norm(text).split(' ').filter((w) => w.length >= 3)
  const sets: Set<string>[] = []
  for (const w of said) {
    const set = tokens.get(w) ?? (w.length >= 5 ? (tokens.get(w.slice(0, -1)) ?? tokens.get(w.slice(0, -2))) : undefined)
    if (set) sets.push(set)
  }
  if (sets.length === 0) return []
  const first = [...sets[0]]
  return first.filter((id) => sets.every((s) => s.has(id))).sort(byId)
}

/** The post ids written in the sentence (`64a.3.1.1`, `DG`): exact ids only. */
export function postCodesIn(store: Store, text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*/g)) {
    const id = [...[m[0], m[0].toLowerCase(), m[0].toUpperCase()]].find((x) => store.posts.has(x))
    if (id && (/\d/.test(id) || id === 'DG') && !out.includes(id)) out.push(id)
  }
  return out
}

/** Ids of the posts whose title a sentence names ("the cleaning agent": every word of the title is there, up to an ending); the title with most words wins. */
function postsTitled(store: Store, text: string): string[] {
  const said = norm(text).split(' ')
  let best: string[] = []
  let bestWords = 0
  const titles = new Map<string, string[]>()
  for (const p of store.posts.values()) titles.set(p.title, [...(titles.get(p.title) ?? []), p.id])
  for (const [title, ids] of titles) {
    const w = norm(title).split(' ').filter((x) => x.length >= 3 && !STOP.has(x))
    if (w.length === 0 || (w.length === 1 && w[0].length < 6)) continue
    if (w.every((x) => said.some((s) => sameWord(s, x))) && w.length >= bestWords) {
      best = w.length > bestWords ? ids : [...best, ...ids]
      bestWords = w.length
    }
  }
  return best.sort(byId)
}

export interface FindEnv {
  store: Store
  /** The work points a place named in the sentence stands for, or null when it names none. */
  placeIds(text: string): string[] | null
  /** The departments the sentence names (ids). */
  departmentIds(text: string): string[]
}

/** The departments a sentence names: by the whole name first (the longest), else by the words people use for them. */
function departmentsIn(env: FindEnv, text: string): string[] {
  const said = ` ${norm(text)} `
  let best: string[] = []
  let len = 0
  for (const d of env.store.departments.values()) {
    const n = norm(d.name)
    if (n.length >= 4 && said.includes(` ${n} `) && n.length > len) {
      best = [d.id]
      len = n.length
    }
  }
  return best.length > 0 ? best : env.departmentIds(text)
}

/** Posts for a person: by name, by code, by title; narrowed to the place the sentence names when only part of a name or a title was said. */
function peopleIn(env: FindEnv, text: string): string[] {
  const named = postsNamed(env.store, text)
  let ids = named.length > 0 ? named : postCodesIn(env.store, text).length > 0 ? [] : postsTitled(env.store, text)
  if (ids.length > 1) {
    const at = env.placeIds(text)
    if (at) {
      const near = ids.filter((id) => at.includes(env.store.posts.get(id)?.work_point_id ?? ''))
      if (near.length > 0) ids = near
    }
  }
  return ids
}

const words = (t: string): Set<string> => new Set(norm(t).split(' ').filter((w) => w.length >= 3 && !STOP.has(w)))

/** Firms the sentence names: every distinctive word of the name is said ("Paza Demo Unu" says only the first of the two Paza firms). */
function firmsIn(store: Store, text: string): Rec[] {
  const said = words(text)
  const hits = [...store.firms.values()].filter((f) => {
    const own = [...words(f.name)].filter((w) => w !== 'demo' && w !== 'srl')
    return own.length > 0 && own.every((w) => said.has(w) || [...said].some((s) => sameWord(s, w) && w.length >= 5))
  })
  // when one firm's name says all of another's, the longer name is the one meant
  const longest = Math.max(0, ...hits.map((f) => words(f.name).size))
  return hits.filter((f) => words(f.name).size === longest) as unknown as Rec[]
}

const CODE_RE = /ctr[-\s]?(\d{4})[-\s]?(\d{1,3})\b/gi

/** Commercial contracts the sentence names: by number, by firm (all of the firm's), by subject. */
function contractsIn(env: FindEnv, text: string): Rec[] {
  const all = entityOf('contract').records(env.store, new Date(0))
  const byNumber = [...text.matchAll(CODE_RE)].flatMap((m) => all.filter((c) => c.number === `CTR-${m[1]}-${m[2].padStart(3, '0')}`))
  if (byNumber.length > 0) return byNumber
  const idMatch = [...text.matchAll(/\bctr-(\d{3})\b/gi)].flatMap((m) => all.filter((c) => c.id === `ctr-${m[1]}`))
  if (idMatch.length > 0) return idMatch
  const firms = firmsIn(env.store, text)
  let mine = firms.length > 0 ? all.filter((c) => firms.some((f) => f.id === c.firm_id)) : all
  const said = norm(text)
  const bySubject = mine.filter((c) => said.includes(norm(String(c.subject))))
  if (bySubject.length > 0) return bySubject
  if (firms.length > 0) {
    // a few distinctive words of the subject narrow it ("the contract with Paza Demo Unu for the perimeter")
    const cue = words(text)
    const narrowed = mine.filter((c) => {
      const w = [...words(String(c.subject))].filter((x) => x.length >= 5)
      return w.length > 0 && w.filter((x) => [...cue].some((s) => sameWord(s, x))).length >= Math.min(2, w.length)
    })
    if (narrowed.length > 0) mine = narrowed
    return mine
  }
  // no firm: a subject said in part ("the stage contract")
  const cue = words(text)
  return all.filter((c) => {
    const w = [...words(String(c.subject))].filter((x) => x.length >= 5)
    return w.length >= 2 && w.filter((x) => [...cue].some((s) => sameWord(s, x))).length >= Math.min(3, w.length)
  })
}

/** The records of a kind that a sentence names. May be several (a first name, a firm with many contracts); empty when it names none. */
export function findRecords(env: FindEnv, entity: EntityName, text: string, now: Date): Rec[] {
  const { store } = env
  const records = entityOf(entity).records(store, now)
  const key = entityOf(entity).keyOf
  switch (entity) {
    case 'person':
      return peopleIn(env, text).flatMap((id) => records.filter((r) => key(r) === id))
    case 'post': {
      const codes = postCodesIn(store, text)
      const ids = codes.length > 0 ? codes : peopleIn(env, text)
      return ids.flatMap((id) => records.filter((r) => key(r) === id))
    }
    case 'payroll': {
      const codes = postCodesIn(store, text)
      const ids = codes.length > 0 ? codes : peopleIn(env, text)
      return ids.flatMap((id) => records.filter((r) => key(r) === id))
    }
    case 'department': {
      const ids = departmentsIn(env, text)
      return records.filter((r) => ids.includes(String(r.id)))
    }
    case 'budget': {
      const ids = departmentsIn(env, text)
      return records.filter((r) => ids.includes(String(r.department_id)))
    }
    case 'subdepartment': {
      const said = ` ${norm(text)} `
      const byCode = [...text.matchAll(/\bsub-[0-9]+[a-z]\b/gi)].map((m) => m[0].toLowerCase())
      return records.filter((r) => byCode.includes(String(r.id)) || said.includes(` ${norm(String(r.name))} `))
    }
    case 'direction': {
      const said = ` ${norm(text)} `
      const m = norm(text).match(/\b(?:directia|directiei|direction|dir)\s+(\d{1,2})\b/)
      return records.filter((r) => (m && Number(m[1]) === r.nr) || said.includes(` ${norm(String(r.name))} `))
    }
    case 'firm': {
      const ids = firmsIn(store, text).map((f) => f.id)
      return records.filter((r) => ids.includes(r.id))
    }
    case 'contract':
      return contractsIn(env, text)
    case 'invoice': {
      const nums = [...text.matchAll(/\b(?:demo|fct)[-\s]?(\d{4})\b/gi)].map((m) => `DEMO-${m[1]}`)
      return records.filter((r) => nums.includes(String(r.number)))
    }
    case 'legal': {
      const cue = words(text)
      return records.filter((r) => {
        const w = [...words(String(r.name))].filter((x) => x.length >= 4)
        return w.length > 0 && w.filter((x) => cue.has(x)).length / w.length >= 0.6
      })
    }
    case 'support': {
      const said = norm(text)
      return records.filter((r) => said.includes(norm(String(r.id))))
    }
    case 'stock': {
      const at = env.placeIds(text)
      const cue = words(text)
      const scored = records
        .map((r) => {
          const w = [...words(String(r.name))].filter((x) => x !== 'buc')
          return { r, score: w.length === 0 ? 0 : w.filter((x) => [...cue].some((s) => sameWord(s, x))).length / w.length }
        })
        .filter((x) => x.score >= 0.66)
      const best = Math.max(0, ...scored.map((x) => x.score))
      const hit = scored.filter((x) => x.score === best).map((x) => x.r)
      return at ? hit.filter((r) => at.includes(String(r.work_point_id))) : hit
    }
    case 'transport': {
      const cue = words(text)
      return records.filter((r) => {
        const w = [...words(String(r.label))].filter((x) => x.length >= 4)
        return w.length > 0 && w.filter((x) => cue.has(x)).length >= Math.min(3, w.length)
      })
    }
  }
}
