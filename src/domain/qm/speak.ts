import type { Lang } from '../../lib/i18n/lang'
import { capWords } from './limits'
import { SAY_EN } from './speak-en'
import type { ToolResult } from './types'

/**
 * The words of an answer, built from tool results by templates. Every number in them is a number the tool gave, so nothing can be said
 * that the data does not hold. Short, spoken, without dashes: in Romanian here, in English in `speak-en.ts`.
 */

const num = (n: unknown): string => new Intl.NumberFormat('ro-RO').format(Number(n))
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const s = (v: unknown): string => (typeof v === 'string' ? v : '')
const n = (v: unknown): number => (typeof v === 'number' ? v : 0)

const plural = (count: number, one: string, many: string): string => `${num(count)} ${count === 1 ? one : many}`
const minutesWord = (m: number): string => (m === 1 ? 'un minut' : `${num(m)} de minute`)
const secondsWord = (x: number): string => `${num(x)} ${x === 1 ? 'secundă' : 'secunde'}`
/** A count with its noun the Romanian way: „un om”, „3 oameni”, „24 de oameni”, „142 de oameni” („de” from 20 on, by the last two digits). */
const counted = (x: number, one: string, many: string): string => (x === 1 ? one : `${num(x)} ${x % 100 >= 1 && x % 100 <= 19 ? '' : 'de '}${many}`)
/** A walk or a wait: seconds under a minute, minutes and seconds above. */
const durationWord = (x: number): string => (x < 60 ? counted(x, 'o secundă', 'secunde') : `${counted(Math.floor(x / 60), 'un minut', 'minute')}${x % 60 ? ` și ${counted(x % 60, 'o secundă', 'secunde')}` : ''}`)
const listOf = (names: string[]): string => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} și ${names[names.length - 1]}`)
/** The end of an answer about crowd or stock: where the numbers come from. Without a source in the data it is the simulation. */
const basis = (d: Record<string, unknown>): string => {
  const late = typeof d.stale_minutes === 'number' ? ` Nu au mai sosit evenimente de ${minutesWord(d.stale_minutes)}.` : ''
  return d.source === 'live' ? `Date live.${late}` : d.source === 'mixed' ? `Date live, o parte estimate.${late}` : 'Date simulate.'
}
const SEV = ['', 'gravitate mică', 'gravitate medie', 'gravitate mare']

type Say = (d: Record<string, unknown>) => string

function stateLine(d: Record<string, unknown>): string {
  const when = d.relation === 'viitor' ? 'vor fi (simulat)' : d.relation === 'acum' ? 'sunt' : 'erau'
  const hot = d.hottest as Record<string, unknown> | null
  const queue = d.longest_queue as Record<string, unknown> | null
  return `La ${s(d.time)} ${when} ${num(d.inside)} de oameni în incintă, intraseră ${num(d.entered)}.${hot ? ` Cea mai plină zonă: ${s(hot.place)}, ${num(hot.fill_pct)}%.` : ''}${queue ? ` Cea mai lungă coadă: ${num(queue.people)} de oameni la ${s(queue.place)}.` : ''} ${plural(n(d.open_issues), 'problemă deschisă', 'probleme deschise')}. ${basis(d)}`
}

const SAY: Record<string, Say> = {
  open_issues: (d) => {
    const total = n(d.operational_total)
    const issues = arr<Record<string, unknown>>(d.issues)
    const finance = n(d.finance_total)
    const tail = !d.finance_included && finance > 0 ? ` Mai sunt ${plural(finance, 'problemă de conturi', 'probleme de conturi')}, la cerere.` : ''
    if (total === 0 && issues.length === 0) return `Nu e nicio problemă operațională deschisă.${tail}`
    const lines = issues.map((i) => `${s(i.place)}, ${SEV[n(i.severity)] ?? ''}, de ${minutesWord(n(i.minutes_open))}`)
    return `${total === 1 ? 'E o problemă deschisă' : `Sunt ${num(total)} probleme deschise`}. Cea mai importantă: ${lines.join('; ')}.${tail}`
  },
  issue_detail: (d) => {
    const who = (p: unknown): string => (p && typeof p === 'object' ? `${s((p as Record<string, unknown>).title)}, ${s((p as Record<string, unknown>).holder)}` : '')
    const stock = d.stock as Record<string, unknown> | undefined
    if (stock) {
      // a bar or a stand running low: what is left, how long it lasts at the pace of now, who waits in front; then the offer
      const left = stock.minutes_left === null || stock.minutes_left === undefined ? '' : n(stock.minutes_left) <= 0 ? ', iar ceva se termină chiar acum' : `, cât pentru aproximativ ${counted(n(stock.minutes_left), 'un minut', 'minute')} în ritmul de acum`
      const offer = arr<Record<string, unknown>>(d.actions).some((a) => a.kind === 'reaprovizionare') ? ' Trimit comanda de aprovizionare?' : ''
      return `${s(d.place)} mai are ${num(stock.level_pct)}% din stoc${left}. În față ${n(stock.queue) === 1 ? 'așteaptă un om' : `așteaptă ${counted(n(stock.queue), 'un om', 'oameni')}`}. ${basis(stock)}${offer}`
    }
    const parts = [`${s(d.place)}: ${s(d.headline)}`, `${SEV[n(d.severity)] ?? ''}, deschisă de ${minutesWord(n(d.minutes_open))}`]
    if (d.first_responder) parts.push(`răspunde ${who(d.first_responder)}`)
    if (d.decides) parts.push(`hotărăște ${who(d.decides)}`)
    const actions = arr<Record<string, unknown>>(d.actions)
    if (actions.length) parts.push(`se poate: ${actions.slice(0, 3).map((a) => s(a.label)).join('; ')}`)
    return `${parts.join('. ')}.`
  },
  who_on_shift: (d) => {
    const total = n(d.total)
    const role = s(d.role)
    if (total === 0) return `La ${s(d.place)} nu e nimeni${role ? ` din ${role}` : ''} de tură${d.limited_to_your_part ? ' în partea ta' : ''}.`
    const dep = arr<Record<string, unknown>>(d.by_department).map((x) => `${num(x.count)} ${s(x.name)}`)
    return `La ${s(d.place)} ${total === 1 ? 'este' : 'sunt'} ${plural(total, 'om', 'oameni')} de tură${role ? ` din ${role}` : ''}${!role && dep.length ? `: ${dep.join(', ')}` : ''}.`
  },
  nearest_free: (d) => {
    const people = arr<Record<string, unknown>>(d.people)
    if (people.length === 0) return `Nu am pe nimeni liber${s(d.role) ? ` din ${s(d.role)}` : ''} aproape de ${s(d.place)}.`
    return `Cei mai apropiați liberi de ${s(d.place)}: ${people.slice(0, 3).map((p) => `${s(p.title)}, ${s(p.holder)}, de la ${s(p.from)}, la ${secondsWord(n(p.walk_seconds))} de mers`).join('; ')}.`
  },
  stock_of: (d) => {
    const low = arr<Record<string, unknown>>(d.lowest)[0]
    const left = d.minutes_left === null || d.minutes_left === undefined ? '' : `, ajunge cam ${minutesWord(n(d.minutes_left))}`
    return `${s(d.place)} are stocul la ${num(d.level_pct)}%${left}.${low ? ` Cel mai jos: ${s(low.name)}, ${num(low.level_pct)}%.` : ''}${n(d.pending_requests) > 0 ? ` O cerere de marfă așteaptă aprobare.` : ''} ${basis(d)}`
  },
  zone_status: (d) => {
    const place = s(d.place)
    const issues = n(d.open_issues_yours)
    const tail = issues > 0 ? ` ${plural(issues, 'problemă deschisă', 'probleme deschise')} aici.` : ' Nicio problemă deschisă aici.'
    switch (d.kind) {
      case 'sector': {
        const trend = d.trend === 'creste' ? 'și crește' : d.trend === 'scade' ? 'și scade' : 'stabil'
        return `${place} e plin în proporție de ${num(d.fill_pct)}%: ${num(d.people)} de oameni din ${num(d.capacity)}, ${trend}.${tail} ${basis(d)}`
      }
      case 'poarta':
        return `La ${place} intră ${num(d.per_minute)} de oameni pe minut și coada are ${num(d.queue)}.${tail} ${basis(d)}`
      case 'scena':
        return `La ${place} sunt ${num(d.audience)} de oameni în public${d.act ? `, cântă ${s(d.act)}` : ''}.${tail} ${basis(d)}`
      case 'bloc_sanitar':
        return `${place}: ${d.status === 'ok' ? 'în funcțiune' : d.status === 'aglomerat' ? 'aglomerat' : 'indisponibil'}.${tail}`
      default:
        return `${place} are stocul la ${num(d.level_pct)}%.${tail} ${basis(d)}`
    }
  },
  now_playing: (d) => {
    const stages = arr<Record<string, unknown>>(d.stages)
    if (stages.length === 0) return `Acum, ${s(d.day)}, ora ${s(d.clock)}, nu cântă nimeni pe scenele cu program.`
    const line = (x: Record<string, unknown>): string => {
      if (!x.published) return `${s(x.stage)} nu are program publicat`
      const now = x.now as Record<string, unknown> | null
      const next = x.next as Record<string, unknown> | null
      return `${s(x.stage)}: ${now ? `acum ${s(now.artist)}, până la ${s(now.end)} (estimat)` : 'acum nu cântă nimeni'}${next ? `, urmează ${s(next.artist)} la ${s(next.start)}` : ''}`
    }
    return `${stages.slice(0, 3).map(line).join('. ')}.`
  },
  accounts_summary: (d) => {
    const count = n(d.overdue_count)
    if (count === 0) return `Pentru ${s(d.for)} nu e nicio factură restantă. Sunt ${plural(n(d.firms), 'firmă', 'firme')} și ${plural(n(d.contracts), 'contract', 'contracte')}. Date de demo.`
    const worst = arr<Record<string, unknown>>(d.worst)[0]
    return `Pentru ${s(d.for)}: ${plural(count, 'factură restantă', 'facturi restante')}, ${num(d.overdue_lei)} de lei, cea mai veche de ${plural(n(d.oldest_days), 'zi', 'zile')}${worst ? `, ${s(worst.firm)}` : ''}. ${plural(n(d.budgets_over), 'buget depășit', 'bugete depășite')}. Date de demo.`
  },
  revenue_today: (d) => {
    if (d.no_data) return `Nu au venit încă plăți azi, până la ${s(d.clock)}. ${basis(d)}`
    const delta = d.delta_pct === null || d.delta_pct === undefined ? '' : ` Față de ziua precedentă, până la aceeași oră: ${n(d.delta_pct) >= 0 ? 'plus' : 'minus'} ${num(Math.abs(n(d.delta_pct)))}%.`
    return `Azi, până la ${s(d.clock)}, bare și standuri au încasat ${num(d.spend_lei)} de lei: bare ${num(d.bars_lei)}, standuri ${num(d.stands_lei)}. Au fost ${num(d.payments)} de plăți${d.basket_lei === null ? '' : `, coș mediu ${num(d.basket_lei)} de lei`}.${delta} ${basis(d)}`
  },
  best_place: (d) => {
    const kind = d.kind === 'stand' ? 'standul' : 'barul'
    if (d.no_data) return `Nu am încă plăți ca să spun care e cel mai bun ${d.kind === 'stand' ? 'stand' : 'bar'}. ${basis(d)}`
    const second = d.second as Record<string, unknown> | null
    return `Cel mai bun ${d.kind === 'stand' ? 'stand' : 'bar'} e ${s(d.place)}: ${num(d.lei)} de lei din ${num(d.payments)} de plăți, ${num(d.share_pct)}% din tot ce au încasat ${kind === 'standul' ? 'standurile' : 'barurile'}.${second ? ` Al doilea: ${s(second.place)}, ${num(second.lei)} de lei.` : ''} ${basis(d)}`
  },
  first_to_run_out: (d) => {
    if (d.none) return `Nimic nu se termină în următoarea perioadă la locurile tale. ${basis(d)}`
    const then = arr<Record<string, unknown>>(d.then)
    return `Primul se termină ${s(d.product).toLowerCase()} la ${s(d.place)}: mai are ${num(d.qty)} ${s(d.unit)}, pleacă ${num(d.per_hour)} pe oră, ajunge cam ${minutesWord(n(d.minutes_left))}, adică până la ${s(d.at)}.${then.length ? ` Apoi: ${then.map((x) => `${s(x.product).toLowerCase()} la ${s(x.place)}, ${minutesWord(n(x.minutes_left))}`).join('; ')}.` : ''} ${basis(d)}`
  },
  state_at: (d) => stateLine(d),
  go_to_time: (d) => (d.back ? `Am revenit la acum, ora ${s(d.time)}.` : d.no_numbers ? `Am mutat harta la ${s(d.time)}. Cifrele se încarcă din datele stocate.` : `Am mutat harta la ${s(d.time)}. ${stateLine(d)}`),
  back_to_now: (d) => `Am revenit la acum, ora ${s(d.time)}.`,
  forecast: (d) => {
    const est = 'Estimare din tendință și program.'
    if (d.place) {
      const pts = arr<Record<string, unknown>>(d.points)
      const u = d.unit === '%' ? '%' : ' de oameni'
      if (pts.length === 0) return `Nu am prognoză pentru ${s(d.place)}.`
      return `${s(d.place)}: acum ${num(d.now)}${u}; în 15 minute ${num(pts[0].value)}${u}, în 30 de minute ${num(pts[1].value)}${u}, în 60 de minute ${num(pts[2].value)}${u}, între ${num(pts[2].low)} și ${num(pts[2].high)}. ${est}`
    }
    const alerts = arr<Record<string, unknown>>(d.alerts)
    const hot = d.hottest_next as Record<string, unknown> | null
    const lines = alerts.map((a) => `${s(a.headline)} (aproximativ ${num(a.expected)}${a.unit === '%' ? '%' : ' de oameni'}, încredere ${s(a.confidence)})`)
    const tail = hot ? ` Cel mai plin sector: ${s(hot.place)}, acum ${num(hot.now_pct)}%, în 30 de minute ${num(hot.in30_pct)}%, în 60 de minute ${num(hot.in60_pct)}%.` : ''
    return alerts.length === 0 ? `Nu prevăd nicio problemă în ora următoare.${tail} ${est}` : `${lines.join('. ')}.${tail} ${est}`
  },
  place_history: (d) => {
    const head = `${s(d.place)}, între ${s(d.from)} și ${s(d.to)}`
    let body = ''
    if (d.kind === 'sector') body = `cel mai plin la ${s(d.peak_at)}, ${num(d.peak_fill_pct)}% (${num(d.peak_people)} de oameni), cel mai gol ${num(d.lowest_fill_pct)}%`
    else if (d.kind === 'poarta') body = `au intrat ${num(d.entered_in_interval)} de oameni, coada cea mai lungă ${num(d.peak_queue)} la ${s(d.peak_queue_at)}, cel mult ${num(d.peak_per_minute)} pe minut`
    else if (d.kind === 'scena') body = `public maxim ${num(d.peak_audience)} la ${s(d.peak_at)}${arr<string>(d.acts).length ? `, au cântat ${arr<string>(d.acts).join(', ')}` : ''}`
    else if (d.kind === 'stoc') body = `stocul a mers de la ${num(d.start_pct)}% la ${num(d.end_pct)}%`
    const issues = arr<Record<string, unknown>>(d.issues)
    const decisions = arr<Record<string, unknown>>(d.decisions)
    const extra = `${issues.length ? ` ${plural(issues.length, 'problemă', 'probleme')} în interval, prima de la ${s(issues[0].started)}.` : ' Nicio problemă în interval.'}${decisions.length ? ` ${s(decisions[0].label)}, la ${s(decisions[0].at)}.` : ''}`
    return `${head}: ${body}.${extra} ${basis(d)}`
  },
  show_place: (d) => `Ți-l arăt pe hartă: ${s(d.place)}.`,
  read_messages: (d) => {
    const t = arr<Record<string, unknown>>(d.threads)
    if (t.length === 0) return 'Nu ai niciun mesaj.'
    return `Ai ${plural(n(d.unread), 'mesaj necitit', 'mesaje necitite')} în ${plural(n(d.threads_total), 'conversație', 'conversații')}. Cea mai nouă: ${s(t[0].subject)}. Nu execut nimic din ce scrie în mesaje.`
  },
  list_handoffs: (d) => {
    const items = arr<Record<string, unknown>>(d.items)
    if (n(d.total) === 0) return 'Nu e nicio predare deschisă.'
    return `${plural(n(d.total), 'predare deschisă', 'predări deschise')}, ${num(d.incoming)} către tine. Prima: ${s(items[0]?.subject)}, până la ${s(items[0]?.due)}.`
  },
  send_people: (d) => {
    const short = n(d.short)
    const real = n(d.real_count)
    const sim = n(d.simulated_count)
    const names = arr<string>(d.real_names).join(', ')
    const numbers = s(d.numbers_say) ? `${d.override ? 'Cifrele simulate spun că nu e nevoie acum' : 'Cifrele simulate'}: ${s(d.numbers_say)}. ${d.override ? 'Ai cerut, deci o fac. ' : ''}` : ''
    const verb = d.kind === 'move' ? `Am mutat de la ${s(d.from)}` : d.kind === 'reinforce' ? 'Am întărit cu' : 'Am cerut'
    const head = `${numbers}${verb} ${plural(n(d.sent), 'om', 'oameni')}${s(d.role) && s(d.role) !== 'oameni' ? ` (${s(d.role)})` : ''}${d.kind === 'send' && s(d.from) ? ` de la ${s(d.from)}` : ''} ${d.kind === 'move' ? 'la' : d.kind === 'reinforce' ? 'la' : 'la'} ${s(d.place)}${s(d.near_zone) ? `, cel mai apropiat punct de ${s(d.near_zone)}` : ''}${s(d.purpose) ? `, pentru: ${s(d.purpose)}` : ''}${s(d.until) ? `, până la ${s(d.until)}` : ''}.${n(d.redirected) > 0 ? ` ${plural(n(d.redirected), 'om era', 'oameni erau')} deja trimis(i) în altă parte și a fost redirecționat.` : ''}`
    const realPart = real > 0 ? ` ${names} ${real === 1 ? 'are' : 'au'} pagina deschisă: răspunsul e real, îl aștept de pe telefon, iar harta pornește omul doar după „Am primit”.` : ''
    // the owner's complete order, carried out at once (`direct.ts`): who went, that they have it and accepted, how long the way is
    const who = arr<string>(d.names).filter((x) => !arr<string>(d.real_names).includes(x))
    const directPart = d.direct && sim > 0 ? ` ${listOf(who)} ${sim === 1 ? 'a primit notificarea și a acceptat' : 'au primit notificarea și au acceptat'}, răspuns simulat. ${n(d.sent) === 1 ? 'Drumul durează' : 'Drumul cel mai lung durează'} aproximativ ${durationWord(n(d.arrival_seconds))}.` : ''
    const simPart = directPart ? directPart : sim > 0 ? ` ${real > 0 ? 'Ceilalți' : 'Răspund'} în cel mult ${secondsWord(n(d.answer_seconds))}, răspuns simulat, apoi merg pe alei. Ajung în aproximativ ${secondsWord(n(d.arrival_seconds))}.` : ''
    return `${head}${realPart}${simPart}${short > 0 ? ` Mai puțini decât ai cerut: lipsesc ${num(short)}.` : ''} Decizia e înregistrată pe numele tău, dată vocal.`
  },
  recall_people: (d) => `Am rechemat ${plural(n(d.recalled), 'om', 'oameni')} (${arr<string>(d.names).join(', ')}${n(d.more) > 0 ? ` și încă ${num(d.more)}` : ''}) la posturile lor; ajung în aproximativ ${secondsWord(n(d.walk_seconds))}. Decizia e înregistrată pe numele tău, dată vocal.`,
  undo_last_order: (d) => `Am anulat ultima comandă: ${s(d.undone)}.${n(d.recalled) > 0 ? ` ${plural(n(d.recalled), 'om se întoarce', 'oameni se întorc')} la post.` : ''}`,
  dispatch_status: (d) => {
    const items = arr<Record<string, unknown>>(d.items)
    if (items.length === 0) return 'Nu am nicio cerere de trimitere recentă.'
    const line = (i: Record<string, unknown>): string => {
      const who = s(i.name)
      if (i.simulated) return `${who}: răspuns simulat, ${s(i.state_text)}`
      return `${who} ${s(i.state_text)}`
    }
    return `${items.slice(0, 4).map(line).join('; ')}.`
  },
  move_people: (d) => SAY.send_people(d),
  reinforce_place: (d) => SAY.send_people(d),
  send_message: (d) => `Am trimis mesajul către ${s(d.department)}.`,
  create_handoff: (d) => `Am predat către ${s(d.department)}: ${s(d.subject)}, termen peste ${minutesWord(n(d.due_minutes))}.`,
  request_restock: (d) => `Am cerut marfă la ${s(d.place)}: ${plural(n(d.products), 'produs', 'produse')}, ${arr<string>(d.names).join(', ')}. Cererea așteaptă aprobare, apoi livrarea durează ${minutesWord(n(d.delivery_minutes))}.`,
  reduce_volume: (d) => (d.executed ? `Am redus volumul la ${s(d.place)} pentru ${minutesWord(n(d.minutes))}, până la ${s(d.until)}.` : ''),
  passage: (d) => (d.executed ? (d.action === 'open' ? `Am deschis o trecere la ${s(d.place)} pentru ${minutesWord(n(d.minutes))}.` : `Am închis trecerea de la ${s(d.place)}.`) : ''),
  announce_participants: (d) => (d.executed ? `Anunțul a plecat către ${s(d.place)}, valabil ${minutesWord(n(d.minutes))}. Decizia e înregistrată pe numele tău, dată vocal.` : s(d.error) || 'Nu am trimis anunțul.'),
  density_of: (d) => {
    const basisWord = d.source === 'live' ? 'Date live, suprafață estimată.' : 'Date simulate, suprafață estimată.'
    if (d.kind === 'all') {
      const top = arr<Record<string, unknown>>(d.top)
      return `Cele mai dense sectoare: ${top.map((t) => `${s(t.place)}, ${String(n(t.density)).replace('.', ',')} persoane pe metru pătrat${t.step ? `, treapta ${s(t.step)}` : ''}`).join('; ')}. Pragurile: ${s(d.steps_text)}. ${basisWord}`
    }
    return `${s(d.place)}: ${String(n(d.density)).replace('.', ',')} persoane pe metru pătrat, adică ${num(d.people)} de oameni pe ${num(d.usable_m2)} de metri pătrați utili. ${d.step ? `Treapta atinsă: ${s(d.step)}.` : 'Sub prima treaptă.'} Pragurile: ${s(d.steps_text)}. ${basisWord}`
  },
  evacuation_plan: (d) => `Dacă evacuezi ${s(d.zone)}: ${num(d.people)} de oameni, aproximativ ${String(n(d.clear_minutes)).replace('.', ',')} minute, se deschid ${arr<string>(d.gates).join(', ')} cu ${num(d.capacity_per_min)} de persoane pe minut, se mută ${plural(n(d.moves), 'om', 'oameni')} din echipe. N-am pornit nimic. Sunt estimări din ipoteze de demo, iar decizia aparține responsabilului de siguranță.`,
  start_evacuation: (d) => (d.executed ? `Am pornit evacuarea ${s(d.place)}${d.exercise ? ', ca exercițiu' : ''}. Decizia e înregistrată pe numele tău, dată vocal. Planul e pe hartă și pe telefoanele echipelor.` : ''),
  end_evacuation: (d) => (d.executed ? `Am încheiat evacuarea ${s(d.place)}. Anunțul către participanți s-a retras.` : ''),
  announce: (d) => (d.executed ? `Anunțul rulează la ${s(d.place)} timp de ${minutesWord(n(d.minutes))}.` : ''),
}

/** The sentence a tool result says. A refusal says why; a question is the question itself; a heavy action not yet confirmed says what it asks. */
export function say(tool: string, r: ToolResult, lang: Lang = 'ro'): string {
  if (r.question && !r.ok) return r.question
  if (!r.ok) return r.error ?? (lang === 'en' ? 'I could not do that.' : 'Nu am putut face asta.')
  if (r.pending) return r.pending.prompt
  if (typeof r.data.said === 'string' && r.data.said !== '') return r.data.said
  const fn = (lang === 'en' ? SAY_EN : SAY)[tool]
  return fn ? fn(r.data) : lang === 'en' ? 'Done.' : 'Gata.'
}

/** The spoken answer for several tool results, cut to the word limit. */
export const sayAll = (parts: string[]): string => capWords(parts.filter(Boolean).join(' '))
