import { formatRon } from '../suport/templates'
import type { Bani } from '../types'
import type { Gap } from './types'

const FRIENDS = ['', 'un prieten', 'doi prieteni', 'trei prieteni', 'patru prieteni', 'cinci prieteni', 'șase prieteni', 'șapte prieteni', 'opt prieteni', 'nouă prieteni', 'zece prieteni']

/** „un prieten”, „trei prieteni”, „12 prieteni”, „25 de prieteni”. */
export function friends(n: number): string {
  if (n >= 1 && n <= 10) return FRIENDS[n]
  return n < 20 ? `${n} prieteni` : `${n} de prieteni`
}

function places(n: number): string {
  if (n === 1) return 'mai e 1 loc'
  return `mai sunt ${n} ${n < 20 ? 'locuri' : 'de locuri'}`
}

export interface ReasonFacts {
  gap: Gap
  city: string | null
  /** Tickets in the fan's largest order. */
  group: number
  title: string
  /** Places left, only when the stock is real or labelled as an example. */
  places_left: number | null
  /** Upgrade: the target ticket and the price per ticket. */
  upgrade_to?: string
  upgrade_price?: Bani
}

function who(city: string | null, group: number): string {
  if (city) return group > 1 ? `Vii din ${city} cu încă ${friends(group - 1)}` : `Vii din ${city}`
  return group > 1 ? `Ai bilete pentru ${group} persoane` : 'Ai un bilet'
}

/** The sentence a fan reads. Only facts: city if known, group size, places left, the upgrade price. */
export function reasonText(f: ReasonFacts): string {
  const lead = who(f.city, f.group)
  switch (f.gap) {
    case 'transport':
      return f.places_left !== null ? `${lead}: ${places(f.places_left)} în autocar.` : `${lead}: iată un autocar din orașul tău.`
    case 'cazare':
      return `${lead} și nu ai încă un loc de dormit: ${f.title}${f.places_left !== null ? `, ${places(f.places_left)}` : ''}.`
    case 'fast_lane':
      return `${lead}: ${f.group > 1 ? 'intrați' : 'intri'} mai repede cu fast lane${f.places_left !== null ? `, ${places(f.places_left)}` : ''}.`
    case 'upgrade':
      return `${lead}: biletul poate urca la ${f.upgrade_to ?? f.title}, cu ${formatRon(f.upgrade_price ?? 0)} în plus pe bilet.`
  }
}

/** Every run of digits in `text`. */
function digitRuns(text: string): string[] {
  return text.match(/\d+/g) ?? []
}

/** The facts as plain strings, for the writer and for the check on what it wrote. */
export function factStrings(f: ReasonFacts): string[] {
  const out = [f.title, `${f.group}`]
  if (f.group > 1) out.push(`${f.group - 1}`)
  if (f.city) out.push(f.city)
  if (f.places_left !== null) out.push(`${f.places_left}`)
  if (f.upgrade_to) out.push(f.upgrade_to)
  if (f.upgrade_price !== undefined) out.push(formatRon(f.upgrade_price))
  return out
}

/** True when each number in `candidate` also appears in the facts, like the Suport writer. */
export function numbersInFacts(candidate: string, facts: string[]): boolean {
  const allowed = new Set(digitRuns(facts.join(' ')))
  return digitRuns(candidate).every((n) => allowed.has(n))
}
