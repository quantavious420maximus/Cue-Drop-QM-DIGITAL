import type { QmContext } from './context'
import { impliedPlace } from './base-tools'
import { countIn, normalize, resolveDepartment } from './resolve'
import type { Plan } from './engine'

/**
 * The orders that move people, said in Romanian or in English: send, move, reinforce until an hour, recall, undo. Not a model: fixed
 * phrasings that turn into the tools of `order-tools.ts`. Null when the sentence is none of these (the other rules then look at it).
 */

const has = (t: string, re: RegExp): boolean => re.test(t)

const PEOPLE_RO = /\b(oameni|oameni|agenti|paznici|stewarzi|steward|paramedici|medici|barmani|operatori|colegi|echipa|echipe|lume|persoane|om|omul)\b/
const PEOPLE_EN = /\b(people|person|guys|guards|security|stewards|medics|paramedics|bartenders|staff|agents|team|someone|somebody|men|officers|workers)\b/

/** The text after the first of these markers in the sentence as spoken, and the sentence without it. */
function cutAt(original: string, marker: RegExp): { head: string; tail: string } {
  const m = original.match(marker)
  if (!m || m.index === undefined) return { head: original, tail: '' }
  // „to help with the queue”: the purpose keeps its own words, only the „to” goes
  const keep = /^to (help|guard|watch|check|cover|stand|assist|support|keep|handle|monitor)/i.test(m[0]) ? 3 : m[0].length
  return { head: original.slice(0, m.index).trim(), tail: original.slice(m.index + keep).replace(/^[\s:,.-]+/, '').replace(/[.?!]+$/, '').trim() }
}

/** The people named in a sentence: the holders of posts whose full name appears in it. */
export function namedHolders(original: string, ctx: QmContext): string {
  const said = ` ${normalize(original)} `
  const hits: string[] = []
  for (const p of ctx.store.posts.values()) {
    const name = normalize(p.holder)
    if (name.length >= 5 && name.includes(' ') && said.includes(` ${name} `) && !hits.includes(p.holder)) hits.push(p.holder)
  }
  return hits.join(', ')
}

/** A list of words as a pattern that respects Romanian letters (`\b` does not). */
const W = (alts: string): RegExp => new RegExp(`(?<![\\p{L}])(?:${alts})(?![\\p{L}])`, 'iu')

const PURPOSE_RO = W('care s[aă]|pentru a|pentru ca|pentru|ca s[aă]|cu scopul|s[aă] (?:ajute|stea|p[aă]zeasc[aă]|verifice|supravegheze|preia)')
const PREP_RO = W('la|spre|c[aă]tre|[iî]n|p[aâ]n[aă] la|l[aâ]ng[aă]')
const PURPOSE_EN = W('to help(?: with)?|so that|because|in order to|to (?:guard|watch|check|cover|stand|assist|support|keep|handle|monitor)')
const PREP_EN = W('to|at|towards|into|over to')

const MIN_RE = /\b(\d{1,3})\s*(?:de\s+)?(?:minute|minutes|min)\b/

/** „poarta de lângă scena 2” stays as one phrase for the tool to resolve; any other place is taken from the sentence as said. */
function destinationOf(head: string, preps: RegExp): string {
  const parts = head.split(preps)
  return (parts.length > 1 ? parts[parts.length - 1] : '').replace(/[.?!]+$/, '').trim()
}

export function planOrdersRo(original: string, ctx: QmContext): Plan | null {
  const t = normalize(original)
  if (t === '') return null
  const departments = [...ctx.store.departments.values()]
  const roleOf = (text: string): Record<string, unknown> => {
    const d = resolveDepartment(text, departments)
    return d.chosen ? { department: d.chosen.name } : {}
  }
  // undo the last order
  if (has(t, /\b(anuleaza|anulati|revoca|desfa|desfaceti)\b.*\b(ultima|ultimul|comanda|comanda|ce ai facut|ordinul|asta|aia)\b|^(anuleaza|desfa)( tot| ultima comanda)?$/) && !has(t, /\bevacu/)) return { steps: [{ tool: 'undo_last_order', input: {} }] }
  // recall people to their posts
  const peopleBack = has(t, /\binapoi\b/) && has(t, /\b(oamen\w*|ei|lor|paznic\w*|agenti|echipa|colegi\w*|posturile|postul|post)\b|\bi\b/) && has(t, /\b(cheama|chemati|trimite|trimiteti|intoarce|intoarceti|du|duceti|adu|aduceti|pune|puneti|rechem\w*)\b/)
  if (has(t, /\b(rechem\w*|retrag\w*|recheama\w*)\b/) || peopleBack || has(t, /\b(la|pe) (posturile|locurile) (lor|lui|ei)\b/)) {
    const { head } = cutAt(original, PURPOSE_RO)
    const place = destinationOf(head.replace(W('[iî]napoi'), ''), W('de la|din|de pe')).replace(/\s+(?:la|spre)\s+(?:posturile|locurile|postul)\b.*$/iu, '')
    const person = namedHolders(original, ctx)
    return { steps: [{ tool: 'recall_people', input: { ...(place && !has(normalize(place), /^(posturile|locurile|postul|post)\b/) ? { place } : {}), ...(person ? { person } : {}), ...roleOf(t) } }] }
  }
  // move from one place to another
  const mv = original.match(/\b(?:mut[aă]\w*|transfer\w*)\b[^]*?\b(?:de la|din|de pe)\s+(.+?)\s+(?:la|spre|c[aă]tre|[iî]n|p[aâ]n[aă] la)\s+(.+?)(?:\s+(?:pentru|ca s[aă])\b.*)?[.?!]*$/i)
  if (mv) {
    const { tail } = cutAt(original, PURPOSE_RO)
    const minutes = t.match(MIN_RE)
    return { steps: [{ tool: 'move_people', input: { from: mv[1].trim(), place: mv[2].trim(), count: countIn(t.replace(normalize(mv[1]), '').replace(normalize(mv[2]), '')) ?? 2, ...roleOf(t.replace(normalize(mv[1]), '').replace(normalize(mv[2]), '')), ...(tail ? { purpose: tail } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}) } }] }
  }
  // „trimite încă trei oameni de la porți să ajute la poarta de nord-vest”: people taken from every other place of a kind
  const fromKindRo = original.match(/(?<![\p{L}])de la\s+((?:celelalte\s+|alte\s+)?(?:por[tț]i(?:le)?|intr[aă]ri(?:le)?|baruri(?:le)?|standuri(?:le)?))(?![\p{L}])/iu)
  if (fromKindRo && has(t, /\b(trimite|trimiteti|du|duceti|adu|aduceti|muta|mutati|ia|luati|vreau)\b/)) {
    const rest = original.replace(fromKindRo[0], ' ')
    const { head, tail } = cutAt(rest, PURPOSE_RO)
    const place = destinationOf(head, PREP_RO) || (tail.match(/(?<![\p{L}])(?:la|spre|c[aă]tre)\s+(.+)$/iu)?.[1] ?? '').trim()
    if (place) return { steps: [{ tool: 'send_people', input: { place, from: fromKindRo[1].trim(), count: countIn(normalize(rest).replace(normalize(place), '')) ?? 2, ...(tail ? { purpose: tail } : {}) } }] }
  }
  // reinforce a place until an hour
  if (has(t, /\b(intareste|intariti|intaresc|intarim|consolideaza|suplimenteaza|suplimentati|ranforseaza|ranforsati)\b/)) {
    const { head, tail } = cutAt(original, PURPOSE_RO)
    const place = destinationOf(head.replace(/\s+p[aâ]n[aă] la\s+.*$/iu, '').replace(/(?<![\p{L}])(?:[iî]nt[aă]re\w*|consolid\w*|suplimen\w*|ranfors\w*)/iu, ' la '), W('la|[iî]n|spre|pe')) || head.replace(/^.*?(?:[iî]nt[aă]re\w*|consolid\w*|suplimen\w*|ranfors\w*)\s+/iu, '')
    const until = original.match(/\b(?:p[aâ]n[aă] la|pân[aă] la|pana la)\s+(?:ora\s+)?(\d{1,2}(?:[:.]\d{2})?)\b/i)
    const minutes = t.match(MIN_RE)
    const cleanPlace = place.replace(/\s*\b(?:cu|p[aâ]n[aă])\b.*$/i, '').trim()
    return { steps: [{ tool: 'reinforce_place', input: { place: cleanPlace, count: countIn(t.replace(normalize(cleanPlace), '')) ?? 2, ...roleOf(t.replace(normalize(cleanPlace), '')), ...(until ? { until: until[1].replace('.', ':') } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}), ...(tail ? { purpose: tail } : {}) } }] }
  }
  // send people (to any place, by count, by role or by name)
  const verb = has(t, /\b(trimite|trimiteti|trimit|du|duceti|adu|aduceti|pune|puneti|baga|bagati|cheama|chemati|dispecereaza|directioneaza|redirectioneaza|mobilizeaza|repartizeaza|aloca|alocati|vreau)\b/)
  const teamRo = has(t, /\b(echipa|echipe|grup|oameni|agenti|paznici|persoane|colegi)\b/)
  if (verb && !has(t, /\b(mesaj\w*|anunt\w*|predare|predari|raport|email|sms)\b/) && (teamRo || !has(t, /\b(marfa|stoc\w*|reaprovizion\w*|cerere de)\b/))) {
    const { head, tail } = cutAt(original, PURPOSE_RO)
    const person = namedHolders(head, ctx)
    const dest = destinationOf(head, PREP_RO)
    const nearForm = /\b(?:de\s+)?l[aâ]ng[aă]\b|\bapoape de\b|\baproape de\b/i.test(head)
    const hasPlaceWord = /\b(poarta|poarta|poarta|scena|sector\w*|bar\w*|stand\w*|toalet\w*|wc|intrar\w*|zona|food|camping|parcar\w*|heliport|spital|magazin\w*|info|vip|nord|sud|est|vest|central\w*|comand\w*)\b/i.test(head)
    // „trimite securitatea”: no place, but who should go, and exactly one incident reported from the ground: they go there
    if (!dest && !hasPlaceWord && !person && roleOf(t).department) {
      const incident = impliedPlace(ctx, 'incident')
      if (incident) return { steps: [{ tool: 'send_people', input: { place: incident.id, ...(countIn(t) !== null ? { count: countIn(t) } : {}), ...roleOf(t) } }] }
    }
    if (!dest && !hasPlaceWord) return null
    if (!person && !PEOPLE_RO.test(t) && !has(t, /\b\d+\b/) && !roleOf(t).department) return null
    const minutes = t.match(MIN_RE)
    let place = nearForm ? head.replace(/^.*?\b(?:la|spre|c[aă]tre|[iî]n)\s+/i, '') : dest
    if (!place) place = head
    place = place.replace(/\s+(?:pentru|ca s[aă])\b.*$/i, '').trim()
    return { steps: [{ tool: 'send_people', input: { place, count: countIn(t.replace(normalize(place), '')) ?? (person ? undefined : teamRo && has(t, /\b(echipa|echipe)\b/) ? 3 : 2), ...(person ? { person } : roleOf(t.replace(normalize(place), ''))), ...(tail ? { purpose: tail, topic: tail } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}) } }] }
  }
  return null
}

export function planOrdersEn(original: string, ctx: QmContext): Plan | null {
  const t = normalize(original.replace(/[’']/g, ''))
  if (t === '') return null
  const departments = [...ctx.store.departments.values()]
  const roleOf = (text: string): Record<string, unknown> => {
    const d = resolveDepartment(text, departments)
    return d.chosen ? { department: d.chosen.name } : {}
  }
  if (has(t, /\b(undo|cancel|take back|revert|reverse)\b.*\b(last|previous|that|order|command|it)\b|^undo$/) && !has(t, /\bevacuat/)) return { steps: [{ tool: 'undo_last_order', input: {} }] }
  const back = has(t, /\b(recall|call back|bring back|send back|pull back|withdraw|return)\b/) && (PEOPLE_EN.test(t) || has(t, /\b(them|him|her|everyone|all of them)\b/))
  if (back || has(t, /\b(recall)\b/)) {
    const m = original.match(/\b(?:from|at)\s+(.+?)(?:\s+(?:back|to their|to his|to her)\b.*)?[.?!]*$/i)
    const person = namedHolders(original, ctx)
    const place = m && !/^(their|the) posts?$/i.test(m[1].trim()) ? m[1].replace(/\s+back$/i, '').trim() : ''
    return { steps: [{ tool: 'recall_people', input: { ...(place ? { place } : {}), ...(person ? { person } : {}), ...roleOf(t) } }] }
  }
  const mv = original.match(/\b(?:move|transfer|redeploy|shift)\b[^]*?\bfrom\s+(.+?)\s+to\s+(.+?)(?:\s+(?:to help|so that|because|for)\b.*)?[.?!]*$/i)
  if (mv) {
    const { tail } = cutAt(original, PURPOSE_EN)
    const minutes = t.match(MIN_RE)
    const rest = t.replace(normalize(mv[1]), '').replace(normalize(mv[2]), '')
    return { steps: [{ tool: 'move_people', input: { from: mv[1].trim(), place: mv[2].trim(), count: countIn(rest) ?? 2, ...roleOf(rest), ...(tail ? { purpose: tail } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}) } }] }
  }
  // “send three more people from the gates to help at the northwest gate”: people taken from every other place of a kind
  const fromKind = original.match(/\bfrom\s+((?:the\s+)?(?:other\s+)?(?:gates|entrances|bars|stands|stages))\b/i)
  if (fromKind && has(t, /\b(send|dispatch|get|bring|take|move|pull|need|want)\b/)) {
    const rest = original.replace(fromKind[0], ' ')
    const { head, tail } = cutAt(rest, PURPOSE_EN)
    const place = (destinationOf(head, PREP_EN) || (tail.match(/\b(?:at|to|in)\s+(.+)$/i)?.[1] ?? '')).replace(/^the\s+/i, '').trim()
    if (place) return { steps: [{ tool: 'send_people', input: { place, from: fromKind[1].trim(), count: countIn(normalize(rest).replace(normalize(place), '')) ?? 2, ...(tail ? { purpose: tail } : {}) } }] }
  }
  if (has(t, /\b(reinforce|strengthen|beef up|bolster|add more people|more people)\b/)) {
    const { head, tail } = cutAt(original, PURPOSE_EN)
    const until = original.match(/\b(?:until|till|by)\s+(\d{1,2}(?:[:.]\d{2})?)\b/i)
    const minutes = t.match(MIN_RE)
    const place = (head.match(/\b(?:reinforce|strengthen|bolster|beef up)\s+(?:the\s+)?(.+?)(?:\s+(?:with|until|till|by|for)\b.*)?$/i)?.[1] ?? destinationOf(head, /\b(?:at|to|on|in)\b/i)).trim()
    const rest = t.replace(normalize(place), '')
    return { steps: [{ tool: 'reinforce_place', input: { place, count: countIn(rest) ?? 2, ...roleOf(rest), ...(until ? { until: until[1].replace('.', ':') } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}), ...(tail ? { purpose: tail } : {}) } }] }
  }
  const verb = has(t, /\b(send|dispatch|get|bring|take|put|station|assign|deploy|post|move|need|want)\b/)
  const teamEn = has(t, /\b(team|crew|group|people|guards|staff|agents|stewards|colleagues)\b/)
  if (verb && !has(t, /\b(message|announcement|announce|handoff|email|sms)\b/) && (teamEn || !has(t, /\b(stock|restock|supplies)\b/))) {
    const { head, tail } = cutAt(original, PURPOSE_EN)
    const person = namedHolders(head, ctx)
    const dest = destinationOf(head, PREP_EN)
    const hasPlaceWord = /\b(gate|gates|stage|bar|stand|sector|toilet\w*|block|entrance|zone|food|camping|parking|car park|heliport|hospital|shop|info|vip|north|south|east|west|central|command)\b/i.test(head)
    // “send security”: no place, but who should go, and exactly one incident reported from the ground: they go there
    if (!dest && !hasPlaceWord && !person && roleOf(t).department) {
      const incident = impliedPlace(ctx, 'incident')
      if (incident) return { steps: [{ tool: 'send_people', input: { place: incident.id, ...(countIn(t) !== null ? { count: countIn(t) } : {}), ...roleOf(t) } }] }
    }
    if (!dest && !hasPlaceWord) return null
    if (!person && !PEOPLE_EN.test(t) && !has(t, /\b\d+\b/) && !roleOf(t).department) return null
    const minutes = t.match(MIN_RE)
    const place = (dest || head).replace(/\s+(?:for|until|till)\b.*$/i, '').trim()
    return { steps: [{ tool: 'send_people', input: { place, count: countIn(t.replace(normalize(place), '')) ?? (person ? undefined : teamEn && has(t, /\b(team|crew)\b/) ? 3 : 2), ...(person ? { person } : roleOf(t.replace(normalize(place), ''))), ...(tail ? { purpose: tail, topic: tail } : {}), ...(minutes ? { minutes: Number(minutes[1]) } : {}) } }] }
  }
  return null
}
