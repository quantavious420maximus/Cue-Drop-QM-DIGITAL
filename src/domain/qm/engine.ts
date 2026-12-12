import { namedPlaces, type QmContext } from './context'
import { impliedPlace } from './base-tools'
import type { Lang } from '../../lib/i18n/lang'
import { planKnowledge } from './engine-know'
import { planRecords } from './engine-records'
import { planOrdersEn, planOrdersRo } from './engine-orders'
import { countIn, normalize, resolveDepartment, resolvePlace, whichOne, type Named, type Resolution } from './resolve'

export interface Step {
  tool: string
  input: Record<string, unknown>
}

export interface Plan {
  steps: Step[]
  /** Parts of a long message that were not understood, said back so the person knows which one was skipped. */
  skipped?: string[]
  /** A short question to ask back instead of doing anything. */
  question?: string
  /** What was not understood. */
  unknown?: boolean
}

interface Found {
  resolution: Resolution
  /** The words of the sentence left when the place's own words are taken out. */
  rest: string
  said: string
}

const WINDOW = 6
const ZONE_WORDS = new Set(['zona', 'zonei', 'sector', 'sectorul', 'sectorului'])

/** The place mentioned in a sentence: the window of words that names one best. */
export function findPlace(text: string, places: readonly Named[]): Found | null {
  const words = normalize(text).split(' ').filter(Boolean)
  let best: { r: Resolution; from: number; to: number; score: number } | null = null
  for (let from = 0; from < words.length; from++) {
    for (let to = from + 1; to <= Math.min(words.length, from + WINDOW); to++) {
      const r = resolvePlace(words.slice(from, to).join(' '), places)
      const top = r.candidates[0]
      if (!top || (!r.chosen && !r.ambiguous)) continue
      // „zona Essence” is the sector: a stage's one-word nickname does not count right after zona / sectorul
      if (from > 0 && ZONE_WORDS.has(words[from - 1]) && r.chosen?.kind === 'scena' && !/\b(scena|stage)\b/.test(words.slice(from, to).join(' '))) continue
      const score = top.score - 0.001 * (to - from)
      if (!best || score > best.score) best = { r, from, to, score }
    }
  }
  if (!best) return null
  return { resolution: best.r, rest: [...words.slice(0, best.from), ...words.slice(best.to)].join(' '), said: words.slice(best.from, best.to).join(' ') }
}

const has = (t: string, re: RegExp): boolean => re.test(t)

/** The hours in a normalized sentence, as `HH:MM` („23 00”, „ora 21”, „20”): the numbers that follow a word like la, ora, intre, pana or si. */
export function hoursIn(t: string): string[] {
  const out: string[] = []
  for (const m of t.matchAll(/\b(?:la|ora|orele|intre|pana|si|de la|dupa)\s+(\d{1,2})(?:\s+([0-5]\d))?\b/g)) {
    const h = Number(m[1])
    if (h <= 23) out.push(`${String(h).padStart(2, '0')}:${m[2] ?? '00'}`)
  }
  return out
}

/** The text after the first of these markers, from the original sentence (kept as spoken, with its diacritics). */
function after(original: string, markers: RegExp): string {
  const m = original.match(markers)
  return m && m.index !== undefined ? original.slice(m.index + m[0].length).replace(/^[\s:,.-]+/, '').trim() : ''
}

/** What a sentence asks for, as tools to run. A fixed set of phrasings, not a model: anything else is `unknown` and says what can be asked. In English the English phrasings are tried first, then the Romanian ones (a Romanian sentence still works); every question asked back is in the language of the turn. */
/** The words that begin a request of their own (an order or a question), in Romanian and English. */
const STARTS = /^(?:te rog |please |vreau sa |vreau |spune mi |spune ti |zi mi |arata mi |tell me |show me |let me know )*(?:trimite\w*|du|duceti|adu|aduceti|pune|puneti|muta\w*|intareste|intariti|rechem\w*|retrag\w*|cheama|chemati|cere|cereti|fa|faceti|redu|reduci|deschide|inchide|anunta\w*|anunt|preda|predati|porneste|opreste|anuleaza|aproviz\w*|cine|cat|cati|cate|ce|care|unde|cand|cum|sunt|este|e|exista|avem|send|move|bring|take|put|get|reinforce|recall|call|ask|open|close|make|announce|start|stop|undo|cancel|who|what|how|which|where|when|is|are|do|does|have|can|restock|order)\b/
/** After an order, a part that is only a team or a number of people (without its own verb) goes on with the same verb: „trimite o echipă la X și o echipă care să …”. */
const ELLIPSIS = /^(?:o|un|doua|doi|trei|patru|cinci|\d+|a|an|two|three|four|five|another|inca|alta|alt)\s+(?:echipa|echipe|om|oameni|persoane|paznici|agenti|team|crew|people|person|guards|stewards|medics|another team)\b/

/** Splits one message into its requests: at „și”, commas, „apoi”, „and”, „then”, but only where what follows is a request; a place name with a comma or „și” stays whole. */
export function splitRequests(original: string): string[] {
  const parts = original.split(/\s*(?:,\s*(?:și|si|iar|apoi|and|then)\s+|,\s+|;\s*|\s+(?:și|si|apoi|iar|în același timp|in acelasi timp|totodată|totodata|plus|and then|and|then|also|at the same time|meanwhile)\s+)/iu).map((x) => x.trim()).filter(Boolean)
  const out: string[] = []
  for (const part of parts) {
    const n = normalize(part)
    const starts = STARTS.test(n) || ELLIPSIS.test(n)
    if (out.length === 0 || !starts) {
      out[out.length ? out.length - 1 : 0] = out.length ? `${out[out.length - 1]}, ${part}` : part
      continue
    }
    out.push(part)
  }
  return out
}

export function planFor(raw: string, ctx: QmContext): Plan {
  // „QM, spune-mi…”: the name the person calls QM by is not part of the request
  const original = raw.replace(/^\s*(?:hei |hey |salut |ok |bun[aă] |hello )?qm\s*[,:.!-]\s*/i, '')
  const clauses = splitRequests(original)
  if (clauses.length < 2) return planOne(original, ctx)
  // „ce contract are X și când a fost semnat”: one question about one record, not two requests (unless an order is in it)
  if (!planOrdersRo(original, ctx) && !planOrdersEn(original, ctx)) {
    const whole = planRecords(original, ctx)
    if (whole) return whole
  }
  const steps: Step[] = []
  const skipped: string[] = []
  let lastVerb = ''
  for (const raw of clauses) {
    const n = normalize(raw)
    // „o echipă care să …” after an order is another „trimite o echipă …”
    const text = ELLIPSIS.test(n) && lastVerb ? `${lastVerb} ${raw}` : raw.replace(/^(?:te rog |please |spune mi |spune ti |zi mi |tell me |let me know )+/i, '').replace(/^(?:spune-mi|spune-ți|zi-mi)\s+/i, '')
    const plan = planOne(text, ctx)
    if (plan.question && plan.steps.length === 0) {
      skipped.push(`${raw}: ${plan.question}`)
      continue
    }
    if (plan.unknown || plan.steps.length === 0) {
      skipped.push(raw)
      continue
    }
    if (plan.steps.some((s) => ['send_people', 'move_people', 'reinforce_place'].includes(s.tool))) lastVerb = ctx.lang === 'en' ? 'send' : 'trimite'
    steps.push(...plan.steps)
  }
  if (steps.length === 0) return planOne(original, ctx)
  return { steps, ...(skipped.length ? { skipped } : {}) }
}

function planOne(original: string, ctx: QmContext): Plan {
  const t0 = normalize(original.replace(/[’']/g, ''))
  if (/^(inapoi|innapoi|revino|intoarce te|back|go back|come back|return|back please|inapoi te rog)( acum| la acum| now| to now| in timp real)?$/.test(t0)) return { steps: [{ tool: 'back_to_now', input: {} }] }
  // QM answers in one language but hears both: the phrasings of the language of the turn first, then the other's (an English order to a QM set to Romanian still works)
  const orders = ctx.lang === 'en' ? (planOrdersEn(original, ctx) ?? planOrdersRo(original, ctx)) : (planOrdersRo(original, ctx) ?? (ENGLISH.test(t0) ? planOrdersEn(original, ctx) : null))
  if (orders) return orders
  const know = planKnowledge(original, ctx)
  if (know) return know
  return planBase(original, ctx)
}

/** Words that say a sentence is English: only used to give an English sentence its English phrasings when QM is set to Romanian and the Romanian ones found nothing. */
const ENGLISH = /\b(the|send|what|which|who|how|is|are|people|order|please|show|there)\b/

function planBase(original: string, ctx: QmContext): Plan {
  if (ctx.lang === 'en') {
    const plan = planForEn(original, ctx)
    if (!plan.unknown) return plan
  }
  const ro = planBaseRo(original, ctx)
  if (ctx.lang !== 'en' && (ro.unknown || (ro.steps.length === 0 && ro.question)) && ENGLISH.test(normalize(original.replace(/[’']/g, '')))) {
    const plan = planForEn(original, ctx)
    if (!plan.unknown && plan.steps.length > 0) return plan
  }
  return ro
}

function planBaseRo(original: string, ctx: QmContext): Plan {
  const en = ctx.lang === 'en'
  const Q = (ro: string, english: string): string => (en ? english : ro)
  const t = normalize(original)
  const places = namedPlaces(ctx.store)
  const departments = [...ctx.store.departments.values()]
  const found = findPlace(en ? withoutFiller(original) : original, places)
  const rest = found?.rest ?? t
  const role = (): Record<string, unknown> => {
    const d = resolveDepartment(rest, departments)
    return d.chosen ? { department: d.chosen.name } : {}
  }
  const which = (r: Resolution): string => whichOne(r.candidates, 'la', ctx.lang)
  const needPlace = (what: string, whatEn: string): Plan | null => {
    if (found?.resolution.chosen) return null
    if (found?.resolution.ambiguous) return { steps: [], question: which(found.resolution) }
    return { steps: [], question: Q(`La ce loc ${what}?`, `Which place ${whatEn}?`) }
  }
  const placeText = found?.resolution.chosen ? found.resolution.chosen.id : (found?.said ?? '')

  // time: back to now, the forecast, what happened at a place between two hours, how it was at an hour
  const hours = hoursIn(t)
  if (has(t, /\b(inapoi|revino|intoarce|intoarcete|reintoarce|reia)\b/) && has(t, /\b(acum|prezent|prezentul|live)\b/)) return { steps: [{ tool: 'back_to_now', input: {} }] }
  if (has(t, /\b(prognoz\w*|previziun\w*|se prevede|prevezi)\b|\burmeaz\w* (in|pentru|peste)\b.*\b(ora|ore|minute|zi)\b|\b(urmatoarea|urmatoarele|ultima|peste) (\d+ )?(ora|ore|minute|o ora)\b.*\b(urmeaza|va|vor|se)\b|\bce urmeaza\b.*\b(ora|minute)\b|\bva (fi|trece|ajunge)\b/) && !has(t, /\b(cant\w*|joaca|artist\w*|program\w*)\b/)) {
    return { steps: [{ tool: 'forecast', input: found?.resolution.chosen ? { place: placeText } : {} }] }
  }
  if (hours.length >= 2 && has(t, /\b(intre|de la)\b/) && (found?.resolution.chosen || has(t, /\b(intamplat|fost|facut|decis)\w*/))) {
    return needPlace('te referi', 'do you mean') ?? { steps: [{ tool: 'place_history', input: { place: placeText, from: hours[0], to: hours[1] } }] }
  }
  if (found?.resolution.chosen && has(t, /\bce s a intamplat\b|\bce s a petrecut\b/) && has(t, /\bultima ora\b|\bultimele (\d+ )?(minute|ore)\b/)) {
    return { steps: [{ tool: 'place_history', input: { place: placeText, from: '-60', to: '+0' } }] }
  }
  if (hours.length >= 1 && has(t, /\b(arata|arati|du ma|dute|mergi|muta|mutati|deschide|vreau sa vad|sa vad)\b/)) return { steps: [{ tool: 'go_to_time', input: { time: hours[0] } }] }
  if (hours.length >= 1 && has(t, /\b(cum a fost|cum era|cum erau|cati oameni erau|cum stateam|cum aratam|situatia|cum va fi|cati vor fi)\b/)) return { steps: [{ tool: 'state_at', input: { time: hours[0] } }] }

  // money: what was taken today, the best bar, what runs out first (before the stock and the accounts rules, which would take them)
  if (has(t, /\b(incasat|incasari|incasarile|venituri|veniturile|am castigat|am vandut|vanzari|vanzarile)\b/) && !has(t, /\b(factur|restant|buget)\w*/)) return { steps: [{ tool: 'revenue_today', input: {} }] }
  if (has(t, /\b(cel mai bun|cea mai buna|cel mai vandut|care vinde mai mult)\b.*\b(bar|baruri|stand|standuri|loc)\b|\b(care|ce) (bar|stand)\b.*\b(incaseaza|vinde)\b/)) return { steps: [{ tool: 'best_place', input: { kind: has(t, /\bstand/) ? 'stand' : 'bar' } }] }
  if (has(t, /\b(ce|care) (produs|marfa|bautura)\b.*\b(termina|epuizeaza|se sfarseste|se goleste)\b|\bse termina primul\b|\bce se termina\b/)) return { steps: [{ tool: 'first_to_run_out', input: {} }] }
  if (has(t, /\b(au confirmat|a confirmat|confirmat|au raspuns|a raspuns|cine a confirmat|cei trimisi|oamenii trimisi)\b/) && !has(t, /\b(factur|buget)\b/)) return { steps: [{ tool: 'dispatch_status', input: {} }] }
  // safety: a question about an evacuation is answered with the plan and changes nothing; only a clear order starts it, and then only after „Confirmi?”
  if (has(t, /\bevacu\w*/)) {
    const wholeSite = has(t, /\b(toata|intreaga|intregul|tot)\b.*\b(incinta|festival\w*)\b|\bincinta\b/)
    const place = wholeSite ? 'toata-incinta' : placeText
    const reason = has(t, /\bexercit\w*/) ? 'exercitiu' : has(t, /\b(incendiu|foc|fum)\b/) ? 'incendiu' : has(t, /\bfurtun\w*/) ? 'furtuna' : has(t, /\bamenint\w*|\bbomba\b/) ? 'securitate' : has(t, /\baglomer\w*/) ? 'aglomeratie' : ''
    const asking = has(t, /\b(ce se intampla|ce s ar intampla|ce urmeaza|cum (ar )?(fi|merge)|cat (ar )?dura|cat dureaza|simuleaza|arata mi planul|planul de|daca)\b|\?\s*$/) || original.trim().endsWith('?')
    if (has(t, /\b(opreste|opriti|inchide|inchideti|incheie|incheiati|termina|anuleaza)\b.*\bevacu\w*/) && !asking) return { steps: [{ tool: 'end_evacuation', input: {} }] }
    if (asking && !has(t, /\b(porneste|porniti|declanseaza|initiaza)\b/)) return !wholeSite && !found?.resolution.chosen ? (found?.resolution.ambiguous ? { steps: [], question: which(found.resolution) } : { steps: [], question: Q('Ce zonă să evacuez?', WHICH_ZONE) }) : { steps: [{ tool: 'evacuation_plan', input: { place } }] }
    if (has(t, /\b(porneste|porniti|declanseaza|initiaza|incepe|incepeti|fa|faceti|da|dati|executa)\b/)) {
      return !wholeSite && !found?.resolution.chosen ? { steps: [], question: Q('Ce zonă să evacuez?', WHICH_ZONE) } : { steps: [{ tool: 'start_evacuation', input: { place, ...(reason ? { reason } : {}) } }] }
    }
  }
  if (has(t, /\bdensitat\w*|\b(persoane|oameni) pe (m|mp|metru)\b/)) return { steps: [{ tool: 'density_of', input: found?.resolution.chosen ? { place: placeText } : {} }] }
  // heavy actions first: they name a stage or a sector and a verb that is unmistakable
  if (has(t, /\b(redu|reduci|reduce|scade|scadeti|micsoreaza|micsora)\b.*\b(volum|volumul|sunet|sunetul)\b|\bvolum(ul)? (redus|mai mic|mai incet)\b|\bda(ti)? mai incet\b/)) {
    return { steps: [{ tool: 'reduce_volume', input: { stage: placeText } }] }
  }
  if (has(t, /\b(deschide|deschideti|deschid|inchide|inchideti|inchid)\b.*\b(trecere|trecerea|culoar|culoarul|trecerii)\b/)) {
    const closing = has(t, /\b(inchide|inchideti|inchid)\b/)
    return needPlace('să schimb trecerea', 'should I change the passage at') ?? { steps: [{ tool: 'passage', input: { place: placeText, action: closing ? 'close' : 'open' } }] }
  }
  if (has(t, /\banunt\w*\s+(participantii|publicul|vizitatorii|spectatorii)\b|\b(trimite|transmite)\w*\s+(un )?anunt\w*\s+(la|catre)\s+(participanti|public)\w*/)) {
    const text = after(original, /\b(?:c[aă]|:|spunand|care spune)\s*/i)
    if (text === original || text === '') return { steps: [], question: Q('Ce să spună anunțul pentru participanți?', WHAT_ANNOUNCEMENT) }
    return { steps: [{ tool: 'announce_participants', input: { text, place: found?.resolution.chosen ? found.resolution.chosen.id : '', severity: has(t, /\burgent\w*\b/) ? 'urgent' : 'info' } }] }
  }
  // „anunță securitatea că…” is a message to a department; „fă un anunț” is the announcement on screens
  const toDept = original.match(/\banun[tț](?:a|ă|ați|ati)\s+(.+?)\s+c[aă]\s+(.+)$/i)
  if (toDept) {
    const d = resolveDepartment(toDept[1], departments)
    if (d.chosen) return { steps: [{ tool: 'send_message', input: { department: d.chosen.name, text: toDept[2] } }] }
    if (d.ambiguous) return { steps: [], question: Q('Care departament?', 'Which department?') }
  }
  if (has(t, /\b(fa|face|da|dati|pune|puneti)\b.*\banunt\b|\banunt (general|pe ecrane)\b|\banunt\b/) && !has(t, /\bmesaj\b/)) {
    const text = after(original, /\banun[tț]\w*\s*(?:general|pe ecrane|la \S+(?: \S+)?)?\s*[:,-]?\s*/i)
    return { steps: [{ tool: 'announce', input: { place: found?.resolution.chosen ? found.resolution.chosen.id : '', text: text === original ? '' : text } }] }
  }
  if (has(t, /\b(cere|cereti|comanda|aduceti|trimite)\b.*\b(marfa|reaprovizionare|reaprovizionarea|stoc)\b|\breaprovizion/)) {
    // no place said: the bar or stand the conversation was just about, else the one place that is running low
    const implied = found?.resolution.chosen ? null : impliedPlace(ctx, 'stock')
    if (implied) return { steps: [{ tool: 'request_restock', input: { place: implied.id } }] }
    return needPlace('cer marfă', 'should I ask for stock at') ?? { steps: [{ tool: 'request_restock', input: { place: placeText } }] }
  }
  if (has(t, /\b(trimite|trimiteti|scrie|scrieti)\b.*\bmesaj/) || has(t, /\b(scrie|scrieti)\b.*\b(la|catre|lui)\b/)) {
    const d = resolveDepartment(t, departments)
    const text = after(original, /\b(?:c[aă]|:|spunand|care spune)\s*/i) || after(original, /\bmesaj\w*\s+(?:c[aă]t[rț]e|la)\s+\S+(?:\s+\S+)?\s*/i)
    if (d.chosen) return { steps: [{ tool: 'send_message', input: { department: d.chosen.name, text } }] }
    return { steps: [], question: Q('Cui să scriu, ce departament?', WHO_TO_WRITE) }
  }
  if (has(t, /\b(trimite|trimiteti|suplimenteaza|suplimentati|mai trimite|baga|aduceti|adu|muta|mutati)\b/) && (found || has(t, /\b\d+\b/) || has(t, /\b(oameni|agenti|paznici|stewarzi|paramedici|barmani|operatori)\b/))) {
    const q = needPlace('trimit oamenii', 'should I send the people to')
    if (q) return q
    const count = countIn(rest) ?? 2
    return { steps: [{ tool: 'send_people', input: { place: placeText, count, ...role() } }] }
  }
  if (has(t, /\b(preda|predati|predare|predari|predarea)\b/)) {
    if (has(t, /\b(ce|cate|cat|deschise|avem|lista|cum stam|astepta)\b/)) return { steps: [{ tool: 'list_handoffs', input: {} }] }
    const d = resolveDepartment(t, departments)
    const subject = after(original, /\bpred\w*\s+(?:c[aă]tre\s+\S+(?:\s+\S+)?\s+)?(?:sarcina|ceva|:)?\s*/i)
    if (d.chosen && subject) return { steps: [{ tool: 'create_handoff', input: { department: d.chosen.name, subject } }] }
    return { steps: [], question: Q('Cui predau și ce?', WHAT_HANDOFF) }
  }
  if (has(t, /\b(citeste|citesti|citeste-mi|mesaje|mesajele|mesajelor|inbox)\b/) && !has(t, /\bproblem/)) return { steps: [{ tool: 'read_messages', input: {} }] }
  if (has(t, /\b(factur|restant|contract|firme|firma|buget|bugete|conturi)/)) {
    return { steps: [{ tool: 'accounts_summary', input: { ...(found?.resolution.chosen ? { place: found.resolution.chosen.id } : role()) } }] }
  }
  if (has(t, /\b(cine|ce|care)\b.*\b(canta|cant|joaca|urmeaza|program)\b|\burmeaza\b|\bprogramul\b|\bce canta\b/)) {
    return { steps: [{ tool: 'now_playing', input: { stage: found?.resolution.chosen?.kind === 'scena' ? found.resolution.chosen.id : '' } }] }
  }
  if (has(t, /\b(liberi|liber|disponibili|apropiati|cel mai aproape|apropiat)\b/) && found?.resolution.chosen) {
    return { steps: [{ tool: 'nearest_free', input: { place: placeText, count: countIn(rest) ?? 3, ...role() } }] }
  }
  if (has(t, /\b(cine|cati|cate)\b.*\b(tura|operatori|oameni|e la|sunt la|este la|lucreaza|sunt|angajati|personal)\b|\bde tura\b|\bcati operatori\b/)) {
    const q = needPlace('te referi', 'do you mean')
    if (q) return q
    return { steps: [{ tool: 'who_on_shift', input: { place: placeText, ...role() } }] }
  }
  if (has(t, /\b(stoc|stocul|marfa|bauturi|ce mai are|mai are|a ramas)\b/)) {
    const q = needPlace('te referi', 'do you mean')
    if (q) return q
    return { steps: [{ tool: 'stock_of', input: { place: placeText } }] }
  }
  if (has(t, /\bproblem/) && has(t, /\b(detal|lant|cine|despre|explica|cum)\b|cea mai (mare|importanta|grava)|cel mai grav/)) {
    return { steps: [{ tool: 'issue_detail', input: found?.resolution.chosen ? { place: found.resolution.chosen.id } : {} }] }
  }
  if (has(t, /cea mai mare atentie|cea mai importanta|cea mai grava|cel mai grav|ce cere cel mai mult/)) return { steps: [{ tool: 'issue_detail', input: {} }] }
  if (has(t, /\b(probleme|problema|ce arde|atentie|urgent|urgente|ce se intampla|ce avem)\b/)) {
    if (found?.resolution.chosen && has(t, /\bproblem/)) return { steps: [{ tool: 'issue_detail', input: { place: found.resolution.chosen.id } }] }
    return { steps: [{ tool: 'open_issues', input: { include_finance: has(t, /\b(financ|factur|buget|restant|conturi|bani)/) } }] }
  }
  if (has(t, /\b(cat de|plin|plina|aglomerat|aglomerata|umplere|ocupat|coada|cozi|cati oameni|situatia|cum e|cum stam|cum arata|status)\b/)) {
    const q = needPlace('te referi', 'do you mean')
    if (q) return q
    return { steps: [{ tool: 'zone_status', input: { place: placeText } }] }
  }
  if (found?.resolution.chosen && has(t, /\b(arata|arati|vezi|du ma|dute|mergi|deschide|zoom|harta)\b/)) return { steps: [{ tool: 'show_place', input: { place: placeText } }] }
  if (found?.resolution.ambiguous) return { steps: [], question: which(found.resolution) }
  return { steps: [], unknown: true }
}

/** What can be asked, when the sentence was not understood. */
export const HELP_TEXT = 'Nu am înțeles. Mă poți întreba ce probleme avem, cine e de tură la un loc, cât stoc are un bar, cine cântă acum, cât de plin e un sector. Sau îmi poți cere să trimit oameni la un loc.'
export const HELP_TEXT_EN = "I didn't get that. You can ask me what problems we have, who is on shift at a place, how much stock a bar has, who is playing now, or how full a sector is. Or ask me to send people to a place."
export const helpText = (lang: Lang): string => (lang === 'en' ? HELP_TEXT_EN : HELP_TEXT)

const WHICH_ZONE = 'Which zone should I evacuate?'
const WHAT_ANNOUNCEMENT = 'What should the announcement to participants say?'
const WHO_TO_WRITE = 'Who should I write to, which department?'
const WHAT_HANDOFF = 'Who should I hand over to, and what?'

/** Words an English sentence carries around a place's name: left out before the name is looked for, so „the” does not name „The Bus”. */
const EN_FILLER = new Set(['the', 'a', 'an', 'at', 'on', 'in', 'of', 'to', 'is', 'are', 'was', 'were', 'be', 'who', 'whos', 'what', 'whats', 'how', 'which', 'where', 'now', 'right', 'do', 'does', 'did', 'we', 'have', 'has', 'there', 'theres', 's', 'me', 'my', 'us', 'our', 'much', 'many', 'it', 'its', 'by', 'for', 'from', 'with', 'and', 'or', 'playing', 'play', 'plays', 'currently', 'today', 'tell', 'please', 'can', 'you', 'i', 'should', 'would', 'will', 'if', 'out', 'any', 'some'])
const withoutFiller = (text: string): string => normalize(text.replace(/[’']/g, '')).split(' ').filter((w) => !EN_FILLER.has(w)).join(' ')

/** The hours in a normalized English sentence, as `HH:MM`: the numbers after at, between, from, until, and or to. */
export function hoursInEn(t: string): string[] {
  const found = new Map<number, string>()
  const add = (at: number, h: number, mm: string | undefined): void => {
    if (h <= 23 && !found.has(at)) found.set(at, `${String(h).padStart(2, '0')}:${mm ?? '00'}`)
  }
  // „at 23”, „between 21 and 23”, and a clock said anywhere („show me 21:00”, normalized to „21 00”)
  for (const m of t.matchAll(/\b(?:at|between|from|until|till|and|to|after|around)\s+(\d{1,2})(?:\s+([0-5]\d))?\b/g)) add((m.index ?? 0) + m[0].length - m[0].replace(/^\D+/, '').length, Number(m[1]), m[2])
  for (const m of t.matchAll(/\b(\d{1,2}) ([0-5]\d)\b/g)) add(m.index ?? 0, Number(m[1]), m[2])
  return [...found.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v)
}

/** The English phrasings of the same plans: the five quick questions and the usual requests. Unknown sends the sentence on to the Romanian ones. */
function planForEn(original: string, ctx: QmContext): Plan {
  const t = normalize(original.replace(/[’']/g, ''))
  const places = namedPlaces(ctx.store)
  const departments = [...ctx.store.departments.values()]
  const found = findPlace(withoutFiller(original), places)
  const rest = found?.rest ?? t
  const chosen = found?.resolution.chosen ?? null
  const placeText = chosen ? chosen.id : (found?.said ?? '')
  const role = (): Record<string, unknown> => {
    const d = resolveDepartment(rest, departments)
    return d.chosen ? { department: d.chosen.name } : {}
  }
  const needPlace = (what: string): Plan | null => {
    if (chosen) return null
    if (found?.resolution.ambiguous) return { steps: [], question: whichOne(found.resolution.candidates, 'la', 'en') }
    return { steps: [], question: `Which place ${what}?` }
  }
  const hours = hoursInEn(t)
  const asks = original.trim().endsWith('?')

  // time
  if (has(t, /\b(back|return|go back|come back)\b/) && has(t, /\b(now|present|live)\b/)) return { steps: [{ tool: 'back_to_now', input: {} }] }
  if (has(t, /\b(forecast\w*|predict\w*|prediction|expected|expect)\b|\bnext hour\b|\bin the next \d* ?(minutes|hour|hours)\b|\bwill (be|get|reach|go|run)\b/) && !has(t, /\b(play\w*|artist\w*|programme|program|lineup|perform\w*)\b/)) {
    return { steps: [{ tool: 'forecast', input: chosen ? { place: placeText } : {} }] }
  }
  if (hours.length >= 2 && has(t, /\b(between|from)\b/) && (chosen || has(t, /\b(happened|decided|done)\b/))) {
    return needPlace('do you mean') ?? { steps: [{ tool: 'place_history', input: { place: placeText, from: hours[0], to: hours[1] } }] }
  }
  if (chosen && has(t, /\bwhat happened\b/) && has(t, /\b(last hour|last \d+ (minutes|hours))\b/)) return { steps: [{ tool: 'place_history', input: { place: placeText, from: '-60', to: '+0' } }] }
  if (hours.length >= 1 && has(t, /\b(show|take me|go to|move|open|jump to)\b/)) return { steps: [{ tool: 'go_to_time', input: { time: hours[0] } }] }
  if (hours.length >= 1 && has(t, /\b(how was|how were|how many people were|what was it like|how did it look|situation|how will|how many will)\b/)) return { steps: [{ tool: 'state_at', input: { time: hours[0] } }] }

  // money
  if (has(t, /\b(revenue\w*|takings|income|earned|sales|sold)\b|\bhow much (did|have) we (take|taken|make|made|earn|earned|sell|sold)\b|\b(did we take|we took|taken today)\b/) && !has(t, /\b(invoice\w*|overdue|budget\w*)\b/)) return { steps: [{ tool: 'revenue_today', input: {} }] }
  if (has(t, /\b(best|top|best selling|sells the most|selling the most)\b.*\b(bar|bars|stand|stands)\b|\b(which|what) (bar|stand)\b.*\b(sells|takes|took|makes)\b/)) return { steps: [{ tool: 'best_place', input: { kind: has(t, /\bstands?\b/) ? 'stand' : 'bar' } }] }
  if (has(t, /\b(run|runs|running) out\b/)) return { steps: [{ tool: 'first_to_run_out', input: {} }] }
  if (has(t, /\b(confirmed|answered|replied|responded)\b|\b(people|those) (i|we) sent\b/)) return { steps: [{ tool: 'dispatch_status', input: {} }] }

  // safety: a question about an evacuation is answered with the plan and changes nothing; only a clear order starts it, and then only after the confirmation
  if (has(t, /\bevacuat\w*/)) {
    const wholeSite = has(t, /\b(whole|entire|all|full)\b.*\b(site|festival|venue|grounds|area)\b|\bwhole site\b/)
    const place = wholeSite ? 'toata-incinta' : placeText
    const reason = has(t, /\b(drill|exercise|practice)\b/) ? 'exercitiu' : has(t, /\b(fire|smoke)\b/) ? 'incendiu' : has(t, /\bstorm\w*/) ? 'furtuna' : has(t, /\b(threat|bomb|security)\b/) ? 'securitate' : has(t, /\b(crowd\w*|crush|overcrowd\w*)\b/) ? 'aglomeratie' : ''
    const asking = asks || has(t, /\b(what (would )?happens?|what if|how long|plan|simulate|if we|if i|would)\b/)
    if (has(t, /\b(stop|end|finish|cancel|close|call off)\b.*\bevacuat\w*/) && !asking) return { steps: [{ tool: 'end_evacuation', input: {} }] }
    const ordered = has(t, /\b(start|begin|trigger|launch|initiate|order|run)\b/) || /^evacuate\b/.test(t)
    if (asking && !has(t, /\b(start|begin|trigger|launch|initiate)\b/)) return !wholeSite && !chosen ? (found?.resolution.ambiguous ? { steps: [], question: whichOne(found.resolution.candidates, 'la', 'en') } : { steps: [], question: WHICH_ZONE }) : { steps: [{ tool: 'evacuation_plan', input: { place } }] }
    if (ordered) return !wholeSite && !chosen ? { steps: [], question: WHICH_ZONE } : { steps: [{ tool: 'start_evacuation', input: { place, ...(reason ? { reason } : {}) } }] }
  }
  if (has(t, /\bdensit\w*|\b(people|persons) per (m|m2|sqm|square)\b/)) return { steps: [{ tool: 'density_of', input: chosen ? { place: placeText } : {} }] }

  // heavy actions
  if (has(t, /\b(reduce|lower|turn down|bring down|cut)\b.*\b(volume|sound|music)\b|\bturn (it|the music|the sound) down\b/)) return { steps: [{ tool: 'reduce_volume', input: { stage: placeText } }] }
  if (has(t, /\b(open|close|shut)\b.*\b(passage|corridor)\b/)) {
    const closing = has(t, /\b(close|shut)\b/)
    return needPlace('should I change the passage at') ?? { steps: [{ tool: 'passage', input: { place: placeText, action: closing ? 'close' : 'open' } }] }
  }
  if (has(t, /\b(announce|announcement|message|tell)\b.*\b(participants|audience|public|visitors|festivalgoers|attendees|everyone)\b/)) {
    const text = after(original, /\b(?:that|saying|:)\s*/i)
    if (text === original || text === '') return { steps: [], question: WHAT_ANNOUNCEMENT }
    return { steps: [{ tool: 'announce_participants', input: { text, place: chosen ? chosen.id : '', severity: has(t, /\burgent\w*\b/) ? 'urgent' : 'info' } }] }
  }
  // „tell security that…” is a message to a department; „make an announcement” is the announcement on screens
  const toDept = original.match(/^\s*(?:please\s+)?(?:tell|inform|notify|warn)\s+(.+?)\s+that\s+(.+)$/i)
  if (toDept) {
    const d = resolveDepartment(toDept[1], departments)
    if (d.chosen) return { steps: [{ tool: 'send_message', input: { department: d.chosen.name, text: toDept[2] } }] }
    if (d.ambiguous) return { steps: [], question: 'Which department?' }
  }
  if (has(t, /\b(make|do|put out|run|give)\b.*\bannouncement\b|\bannouncement\b|\bannounce\b/) && !has(t, /\bmessage\b/)) {
    const text = after(original, /\bannounce(?:ment)?\s*(?:on (?:the )?screens|at \S+(?: \S+)?)?\s*[:,-]?\s*/i)
    return { steps: [{ tool: 'announce', input: { place: chosen ? chosen.id : '', text: text === original ? '' : text } }] }
  }
  if (has(t, /\b(restock|resupply|replenish)\w*|\b(order|request|ask for|send)\b.*\b(more stock|stock|supplies)\b/)) {
    // no place said: the bar or stand the conversation was just about, else the one place that is running low
    const implied = chosen ? null : impliedPlace(ctx, 'stock')
    if (implied) return { steps: [{ tool: 'request_restock', input: { place: implied.id } }] }
    return needPlace('should I ask for stock at') ?? { steps: [{ tool: 'request_restock', input: { place: placeText } }] }
  }
  if (has(t, /\b(send|write)\b.*\bmessage\b|\bmessage (to )?\b/) && !has(t, /\b(read|my messages|any messages|new messages)\b/)) {
    const d = resolveDepartment(t, departments)
    const text = after(original, /\b(?:that|saying|:)\s*/i)
    if (d.chosen) return { steps: [{ tool: 'send_message', input: { department: d.chosen.name, text: text === original ? '' : text } }] }
    return { steps: [], question: WHO_TO_WRITE }
  }
  if (has(t, /\b(send|dispatch|move|get|bring)\b/) && (found || has(t, /\b\d+\b/) || has(t, /\b(people|stewards|guards|security|medics|paramedics|bartenders|staff|agents|team|someone)\b/))) {
    const q = needPlace('should I send the people to')
    if (q) return q
    return { steps: [{ tool: 'send_people', input: { place: placeText, count: countIn(rest) ?? 2, ...role() } }] }
  }
  if (has(t, /\bhand ?offs?\b|\bhand(ed)? over\b/)) {
    if (has(t, /\b(what|how many|open|list|any|pending|waiting)\b/)) return { steps: [{ tool: 'list_handoffs', input: {} }] }
    const d = resolveDepartment(t, departments)
    const subject = after(original, /\bhand(?:ed)?\s*over\s+(?:to\s+\S+(?:\s+\S+)?\s+)?(?:the task\s+)?:?\s*/i)
    if (d.chosen && subject && subject !== original) return { steps: [{ tool: 'create_handoff', input: { department: d.chosen.name, subject } }] }
    return { steps: [], question: WHAT_HANDOFF }
  }
  if (has(t, /\b(read|messages|inbox)\b/) && !has(t, /\b(problem|issue)\w*/)) return { steps: [{ tool: 'read_messages', input: {} }] }
  if (has(t, /\b(invoice\w*|overdue|contracts?|firms?|suppliers?|budgets?|accounts)\b/)) {
    return { steps: [{ tool: 'accounts_summary', input: { ...(chosen ? { place: chosen.id } : role()) } }] }
  }
  // reads
  if (has(t, /\b(free|available|nearest|closest)\b/) && chosen) return { steps: [{ tool: 'nearest_free', input: { place: placeText, count: countIn(rest) ?? 3, ...role() } }] }
  if (has(t, /\b(on shift|on duty|working|staff|operators|crew|employees)\b|\bhow many people (are|work)\b/) && !has(t, /\b(play\w*|perform\w*)\b/)) {
    const q = needPlace('do you mean')
    if (q) return q
    return { steps: [{ tool: 'who_on_shift', input: { place: placeText, ...role() } }] }
  }
  if (has(t, /\b(who|what)\b.*\b(playing|plays|play|performing|on stage|next|lineup|programme|program|schedule)\b|\bwho s on\b|\bwho is on\b|\bnow playing\b/)) {
    return { steps: [{ tool: 'now_playing', input: { stage: chosen?.kind === 'scena' ? chosen.id : '' } }] }
  }
  if (has(t, /\b(stock|stocks|supplies|inventory|left|drinks)\b/)) {
    const q = needPlace('do you mean')
    if (q) return q
    return { steps: [{ tool: 'stock_of', input: { place: placeText } }] }
  }
  if (has(t, /\b(problem|issue)\w*/) && has(t, /\b(detail\w*|chain|who|about|explain|how|biggest|worst|main|most important|most serious)\b/)) {
    return { steps: [{ tool: 'issue_detail', input: chosen ? { place: chosen.id } : {} }] }
  }
  if (has(t, /\bmost attention\b|\bmost urgent\b|\bmost important\b|\bmost serious\b|\bworst\b|\bbiggest\b|\bneeds the most\b/)) return { steps: [{ tool: 'issue_detail', input: {} }] }
  if (has(t, /\b(problems?|issues?|wrong|urgent|attention|going on|on fire|happening)\b/)) {
    if (chosen && has(t, /\b(problem|issue)\w*/)) return { steps: [{ tool: 'issue_detail', input: { place: chosen.id } }] }
    return { steps: [{ tool: 'open_issues', input: { include_finance: has(t, /\b(financ\w*|invoice\w*|budget\w*|overdue|accounts|money)\b/) } }] }
  }
  if (has(t, /\b(full|crowded|busy|packed|capacity|queue|queues|how many people|situation|status|how is|how s|how are things|looking)\b/)) {
    const q = needPlace('do you mean')
    if (q) return q
    return { steps: [{ tool: 'zone_status', input: { place: placeText } }] }
  }
  if (chosen && has(t, /\b(show|see|take me|go to|zoom|map|where is)\b/)) return { steps: [{ tool: 'show_place', input: { place: placeText } }] }
  if (found?.resolution.ambiguous) return { steps: [], question: whichOne(found.resolution.candidates, 'la', 'en') }
  return { steps: [], unknown: true }
}

// Only reuse a read intent. A short place name can never repeat a previous order.
const placeReads = new Set(['zone_status', 'stock_of', 'who_on_shift', 'show_place', 'density_of'])

export function planWithHistory(text: string, ctx: QmContext, history: readonly { role: string; text: string }[] = []): Plan {
  const direct = planFor(text, ctx)
  if (direct.steps.length || !history.length) return direct
  const place = findPlace(text, namedPlaces(ctx.store))
  if (!place?.resolution.chosen || place.rest.split(' ').some((word) => word && !/^(si|dar|iar|la|in|pentru|and|what|how|about|at|the|for)$/.test(word))) return direct
  for (const turn of history.slice(-6).reverse()) {
    if (turn.role !== 'user') continue
    const previous = planFor(turn.text, ctx)
    if (!previous.steps.length) {
      const earlier = findPlace(turn.text, namedPlaces(ctx.store))
      if (earlier?.resolution.chosen && /^(si|dar|iar|and|what about|how about)?( la)?$/.test(earlier.rest)) continue
      return direct
    }
    const step = previous.steps[0]
    if (previous.steps.length !== 1 || previous.skipped?.length || !placeReads.has(step.tool)) return direct
    return { steps: [{ tool: step.tool, input: { ...step.input, place: place.resolution.chosen.id } }] }
  }
  return direct
}
