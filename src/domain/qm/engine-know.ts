import { productIn } from './overview'
import { programmeActs } from '../control/programme'
import { fold } from '../oameni/people'
import type { QmContext } from './context'
import { namedPlaces } from './context'
import type { Plan, Step } from './engine'
import { namedHolders } from './engine-orders'
import { findPlace, planFor } from './engine'
import { planRecords } from './engine-records'
import { normalize, resolveDepartment } from './resolve'

/**
 * Questions about everything the app holds, in Romanian and in English, as the read tools of `know-tools.ts`. Fixed phrasings, not a model.
 * A question that goes on from the one before („și cine e șeful lor?”) is worked out from the previous question of the conversation.
 * Null when the sentence is none of these, and the other rules look at it.
 */

const has = (t: string, re: RegExp): boolean => re.test(t)
const one = (tool: string, input: Record<string, unknown> = {}): Plan => ({ steps: [{ tool, input }] })

/** The first tool a sentence of the conversation plans, with its input: what a follow-up goes on from. */
function previousStep(ctx: QmContext): Step | null {
  for (let i = ctx.history.length - 1; i >= 0; i--) {
    const h = ctx.history[i]
    if (h.role !== 'user') continue
    const plan = planFor(h.text, { ...ctx, history: ctx.history.slice(0, i) })
    return plan.steps[0] ?? null
  }
  return null
}

function followUp(t: string, ctx: QmContext): Plan | null {
  const pronoun = has(t, /\b(lor|ei|ele|aceia|acestia|acestea|dintre ele|dintre ei|ceilalti|them|they|their|those|these|which of them|of them)\b/) || has(t, /^(si|dar|and|but|what about|cum ramane)\b/)
  if (!pronoun || ctx.history.length === 0) return null
  const prev = previousStep(ctx)
  if (!prev) return null
  if (has(t, /\b(seful|sefii|seful lor|cine conduce|cui raspund\w*|boss\w*|who leads|who runs|who manages|report to)\b/) && ['people_find', 'who_handles', 'structure_info'].includes(prev.tool)) {
    return one('people_find', { ...(prev.tool === 'people_find' ? prev.input : { department: prev.input.department ?? prev.input.topic ?? '' }), ask: 'boss' })
  }
  if (prev.tool === 'contracts_info') {
    if (has(t, /\b(expira\w*|expire\w*|se termina|end\w*|run out)\b/)) return one('contracts_info', { ...prev.input, expiring: 'month' })
    if (has(t, /\b(nesemnat\w*|unsigned|not signed|ciorn\w*|draft\w*)\b/)) return one('contracts_info', { ...prev.input, status: 'unsigned' })
    if (has(t, /\b(semnat\w*|signed)\b/)) return one('contracts_info', { ...prev.input, status: 'signed' })
  }
  if (prev.tool === 'people_find' && has(t, /\b(nume\w*|cum se numesc|cine sunt|names?|who are)\b/)) return one('people_find', { ...prev.input, ask: 'list' })
  if (['firms_info', 'contracts_info'].includes(prev.tool) && has(t, /\b(contract\w*|clauz\w*)\b/)) return one('contracts_info', prev.input.firm ? { firm: prev.input.firm } : {})
  return null
}

export function planKnowledge(original: string, ctx: QmContext): Plan | null {
  const t = normalize(original.replace(/[’']/g, ''))
  if (t === '') return null
  // Aggregate questions precede single-record resolution ("bar" by itself is ambiguous).
  if (/\b(cea mai (mare|lunga) coada|cele mai (mari|lungi) cozi|coada (cea )?mai (mare|lunga)|longest queues?|longest lines?)\b/.test(t) && !/\b(camera|camere|video)\b/.test(t)) {
    return one('operations_overview',{metric:'queue', ...(/\b(poarta|porti|gate|gates)\b/.test(t) ? {kind:'gate'} : {})})
  }
  if (/\b(finantele|situatia financiara|financial overview|financial summary)\b/.test(t)) {
    return {steps:['budgets_info','accounts_summary','revenue_today'].map(tool=>({tool,input:{}}))}
  }
  if (/\b(bani am facut|bani am incasat|bani au intrat|money have we made|money did we make)\b/.test(t)) return one('revenue_today')
  if (/^(?:(?:ce|cati|care sunt|arata mi|lista cu|toti|which|how many|list|all) )?(?:artisti|artistii|artistilor|artists|line up|lineup)(?: avem| sunt| vin| la festival| do we have| are playing)*$/.test(t)) return one('programme_info')
  const product = productIn(t.replace(/\b(oameni|persoane|participanti|artisti|fani) vin\b/g, '$1'))
  const inventory = /\b(stoc\w*|stock|inventory)\b/.test(t)
  const aggregate = /\b(total\w*|toate|toata|intreg|overall|all|festival|cumula\w*)\b/.test(t)
  const lowest = /\b(cel mai mic|cel mai putin|lowest|least)\b/.test(t)
  if ((inventory && (aggregate || lowest) || product && /\b(cat|cata|cate|cati|how much|how many|total|stoc|stock)\b/.test(t)) &&
      !/\b(trimite|comanda|cere|reaprovizion\w*|restock|send|level|nivel\w*|threshold|prag\w*|capacity|capacitate\w*|cost\w*|pret|price|vandut|sold|incas\w*)\b/.test(t)) {
    const bars = /\b(bar|baruri\w*|bars)\b/.test(t)
    const stands = /\b(stand\w*)\b/.test(t)
    const kind = bars === stands ? undefined : bars ? 'bar' : 'stand'
    const location = /\b(bar\w*|stand\w*) (\d+|vip)\b/.test(t) ? findPlace(original,namedPlaces(ctx.store))?.resolution.chosen : null
    if (location || !/\b(bar\w*|stand\w*) \d+\b/.test(t)) return one('operations_overview', {metric: lowest ? 'lowest':'stock',kind,product,place:location?.id})
  }
  const rec = planRecords(original, ctx)
  if (rec) return rec
  const fu = followUp(t, ctx)
  if (fu) return fu
  const departments = [...ctx.store.departments.values()]
  const places = namedPlaces(ctx.store)
  const found = findPlace(original, places)
  const placeText = found?.resolution.chosen ? found.resolution.chosen.id : ''
  const dep = (text: string): Record<string, unknown> => {
    const d = resolveDepartment(text, departments)
    return d.chosen ? { department: d.chosen.name } : {}
  }
  const rest = found?.rest ?? t
  const holders = namedHolders(original, ctx)
  const q = has(t, /\?\s*$/) || has(t, /\b(cine|cum|cat|cati|cate|care|ce|cand|unde|a fost|au fost|exista|avem|who|what|how|which|when|where|is|are|do|does|did|was|were|have|has|tell me|spune mi|arata mi|list\w*|dami|da mi)\b/)

  // the simulated cameras: where people gather, how crowded, what is seen, a queue, a blocked passage
  const cam = planCameras(original, t, found?.resolution.chosen ? found.resolution.chosen.id : '', Boolean(found?.resolution.ambiguous), original)
  if (cam) return cam
  // who handles a kind of work
  const handles = original.match(/\b(?:cine se ocup[aă] de|cine r[aă]spunde de|cine are grij[aă] de|cine r[aă]spunde pentru|cine face|cine e responsabil de|cine coordoneaz[aă])\s+(.+?)(?:\s+(?:la|de la|pe|[iî]n)\s+(.+))?[?.!]*$/iu)
  if (handles) return one('who_handles', { topic: handles[1], ...(handles[2] ? { place: handles[2] } : {}) })
  const handlesEn = original.match(/\bwho (?:handles|is in charge of|takes care of|is responsible for|looks after|runs|manages)\s+(?:the\s+)?(.+?)(?:\s+(?:at|on|in|for)\s+(.+))?[?.!]*$/i)
  if (handlesEn) return one('who_handles', { topic: handlesEn[1], ...(handlesEn[2] ? { place: handlesEn[2].replace(/^the\s+/i, '') } : {}) })

  // pay
  if (has(t, /\b(salar\w*|tarif\w*|remunerat\w*|retribu\w*|leafa|leafuri|platiti|platite|platit|plata oamenilor|castiga\w*|primesc bani|payroll|salary|salaries|wages?|pay|paid|earn\w*|hourly rate)\b/) && !has(t, /\b(factur\w*|furnizor\w*|restant\w*|buget\w*|invoice\w*)\b/)) {
    return one('pay_info', { ...(holders ? { name: holders } : {}), ...dep(rest) })
  }
  // bosses
  if (has(t, /\b(seful|sefii|cine conduce|cui raspunde|cine e seful|boss\w*|who leads|who is the head|head of|who runs)\b/) && !has(t, /\b(problem\w*|issue\w*)\b/)) {
    return one('people_find', { ...(holders ? { name: holders } : {}), ...(found?.resolution.chosen ? { place: placeText } : {}), ...dep(rest), ask: 'boss' })
  }
  // an artist: when and where
  const artist = programmeActs(ctx.store).find((a) => a.artist.length >= 4 && has(` ${t} `, new RegExp(` ${fold(a.artist).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()} `)))
  if (artist && has(t, /\b(cand|unde|la ce ora|ora|when|where|what time|play\w*|canta\w*|joaca\w*)\b/)) return one('programme_info', { artist: artist.artist })
  // restocks and deliveries: asked as a question, not ordered
  if (has(t, /\b(reaprovizionat\w*|aprovizionat\w*|livrat\w*|livrare|livrarea|a ajuns marfa|a venit marfa|sosit\w*|resupplied|restocked|delivered|delivery|deliveries)\b/) || (has(t, /\b(marfa|stoc\w*|stock\w*|supplies)\b/) && has(t, /\b(au fost|a fost|s a|cand|ultima|ultimele|cine a cerut|last|was|were|when|who asked|requested)\b/) && !has(t, /\b(cat|cate|how much)\b/))) {
    return one('restock_info', found?.resolution.chosen && ['bar', 'stand'].includes(found.resolution.chosen.kind) ? { place: placeText } : {})
  }
  // contracts, firms, invoices, budgets
  if (has(t, /\b(contract\w*|clauz\w*|semnat\w*|nesemnat\w*|signed|unsigned|clauses?)\b/)) {
    const firm = original.match(/\b(?:firm\w*|cu|with|of|la|de la)\s+([A-ZĂÂÎȘȚ][\p{L}0-9&.-]+(?:\s+[A-ZĂÂÎȘȚ][\p{L}0-9&.-]+)*)/u)?.[1]
    return one('contracts_info', { ...(firm ? { firm } : {}), ...(has(t, /\b(nesemnat\w*|unsigned|not signed)\b/) ? { status: 'unsigned' } : has(t, /\b(semnat\w*|signed)\b/) ? { status: 'signed' } : {}), ...(has(t, /\b(expira\w*|expire\w*|se termina|end this)\b/) ? { expiring: 'month' } : {}) })
  }
  if (has(t, /\b(factur\w*|invoice\w*)\b/) && !has(t, /\b(restant\w*|overdue)\b/)) return one('invoices_info', {})
  if (has(t, /\b(buget\w*|budget\w*)\b/)) return one('budgets_info', dep(rest))
  if (has(t, /\b(firme|firmele|firma|furnizori|furnizorii|contractori|companii|companiile|ce firme|firms?|suppliers?|contractors?|companies|vendors?)\b/)) {
    const kind = has(t, /\b(paza|securitate|security)\b/) ? 'paza' : has(t, /\b(curatenie|cleaning)\b/) ? 'curatenie' : has(t, /\b(catering)\b/) ? 'catering' : has(t, /\b(medical)\b/) ? 'medical' : has(t, /\b(transport)\b/) ? 'transport' : has(t, /\b(tehnic\w*|technical)\b/) ? 'tehnic' : ''
    return one('firms_info', kind ? { kind } : {})
  }
  // logistics, decisions, events, shifts, invitations, structure
  if (has(t, /\b(transport\w*|autocar\w*|autobuz\w*|coaches|buses)\b/)) return one('logistics_info', { what: 'transports' })
  if (has(t, /\b(sarcini deschise|sarcinile|open tasks|tasks)\b/)) return one('logistics_info', { what: 'tasks' })
  if (has(t, /\b(decizi\w*|decisions?|decided)\b/)) return one('decisions_info', {})
  if (has(t, /\b(ultimele evenimente|jurnal\w*|latest events|recent events|event log|journal)\b/)) return one('events_info')
  if (has(t, /\b(acreditar\w*|accreditation\w*|badges?)\b/)) return one('people_admin', { what: 'accreditations' })
  if (has(t, /\b(invitati\w*|invitations?|invited)\b/)) return one('people_admin', { what: 'invitations' })
  if (has(t, /\b(ture|turele|turelor|tura|ture de|pontaj\w*|shifts?|clock ?in\w*|sunt la post|at my post|timesheets?)\b/) && !found?.resolution.chosen) return one('shifts_info', dep(rest))
  if (has(t, /\b(departamente|departamentele|organigram\w*|structura|directii|echipele|cate posturi|cate departamente|departments?|org chart|structure|directions|how many posts)\b/) && q) {
    return one('structure_info', dep(rest))
  }
  // areas
  if (has(t, /\b(bilete vandute|vanzari de bilete|cate bilete|bilete emise|tickets sold|ticket sales|how many tickets|orders)\b/)) return one('area_info', { area: 'sales' })
  if (has(t, /\b(juridic\w*|legal|documente)\b/)) return one('area_info', { area: 'legal' })
  if (has(t, /\b(suport|cazuri|support cases?|support)\b/)) return one('area_info', { area: 'support' })
  if (has(t, /\b(anti ?frauda|anti ?fraud|lansare|launch|waiting room)\b/)) return one('area_info', { area: 'antifraud' })
  if (has(t, /\b(clipuri|campanii|bucla|clips|campaigns|loop)\b/)) return one('area_info', { area: 'clips' })
  if (has(t, /\bfrontrow\b/)) return one('area_info', { area: 'frontrow' })
  const whoIs = original.match(/\b(?:cine (?:este|e)|cine sunt|who (?:is|are)|tell me about)\s+(?:the\s+)?([\p{L}][\p{L}'. -]+?)(?:\s+(?:din|from|of|in|la|at)\b.*)?[?.!]*$/iu)
  if (whoIs && !holders && /[A-ZĂÂÎȘȚ]/.test(whoIs[1]) && !has(normalize(whoIs[1]), /\b(acum|cel|cea|de tura|on shift|playing|cantand)\b/)) return one('people_find', { name: whoIs[1].trim() })
  // people: names, lists, who works where
  if (has(t, /\b(nume\w*|cum se numesc|lista de|angajati\w*|personal\w*|colegi\w*|oameni din|oamenii din|cine lucreaza|names?|employees?|staff list|list of (people|staff)|who works|what are the names)\b/) || holders) {
    return one('people_find', { ...(holders ? { name: holders } : {}), ...(found?.resolution.chosen ? { place: placeText } : {}), ...dep(rest) })
  }
  return null
}


const HOUR_RE = /\b(?:la|ora|at|around)\s+(\d{1,2})(?:[:. ]([0-5]\d))?\b/

/** Crowd questions answered through the simulated cameras, in Romanian and in English. */
function planCameras(original: string, t: string, placeId: string, ambiguous: boolean, raw: string): Plan | null {
  const person = has(t, /\b(gaseste|cauta|urmareste|identifica|recunoaste|descrie|find|track|follow|identify|spot|look for|recognise|recognize)\b/) && has(t, /\b(persoan\w*|barbat\w*|femeie\w*|tip\w*|omul|un om|baiat\w*|fata|individ\w*|person|man|woman|guy|someone|individual|girl|boy)\b/)
  if (person) return one('camera_look', { find_person: true, target: raw })
  const named = t.match(/\bcamera(?: nr| number| numarul)? (?:c )?(\d{1,3})\b|\bcamera c (\d{1,3})\b|\bcamera (\d{1,3})\b/)
  const hour = t.match(HOUR_RE)
  const time = hour ? `${hour[1].padStart(2, '0')}:${hour[2] ?? '00'}` : undefined
  const place = placeId ? { place: placeId } : {}
  if (has(t, /\b(compara\w*|compare)\b/)) {
    const m = raw.match(/\b(?:compar[aă]\w*|compare)\s+(.+?)\s+(?:cu|[sș]i|and|with|to|against)\s+(.+?)[?.!]*$/iu)
    if (m) return one('camera_compare', { a: m[1], b: m[2] })
  }
  if (has(t, /\b(cel mai aglomerat|cea mai aglomerata|cel mai dens|cea mai densa|unde e cel mai|most crowded|busiest|densest)\b/)) return one('camera_densest')
  if (has(t, /\b(ce s a schimbat|ce se schimba|what changed|what has changed|changed)\b/) && (placeId || ambiguous)) {
    const mins = t.match(/\b(\d{1,2}) (?:minute|min|minutes)\b/)
    return one('camera_changes', { ...place, ...(mins ? { minutes: Number(mins[1]) } : {}) })
  }
  if (has(t, /\b(camerele|cameras)\b/) && placeId && !named) return one('camera_list', place)
  if (named) return one('camera_look', { camera: named[1] ?? named[2] ?? named[3], ...(time ? { time } : {}) })
  const crowd = has(t, /\b(se aduna|se adun\w*|adunat\w*|aglomerat\w*|aglomeratie|aglomeratia|se vede|se vedea|se vedeau|s a vazut|ce vezi|coada|coada la|cozi|se blocheaza|blocat\w*|incolonat\w*|ingramad\w*|densitate\w* in|gathering|gather|crowded|crowd|queue|queuing|blocked|jammed|what do you see|what could you see|what was visible|what can you see|what s visible|is it busy|packed)\b/) || has(t, /\b(arata mi|arati|show me)\b.*\bcamera\b/)
  if (crowd && !has(t, /\b(problem\w*|issue\w*|evacu\w*|bilete|tickets?|stoc|stock)\b/)) {
    if (placeId) return one('camera_look', { ...place, ...(time ? { time } : {}) })
    if (ambiguous) return null
    const area = raw.match(/\b(?:la|[iî]n zona|zona|near|at|in|around|by)\s+(.+?)[?.!]*$/iu)
    if (area) return one('camera_look', { place: area[1], ...(time ? { time } : {}) })
  }
  return null
}
