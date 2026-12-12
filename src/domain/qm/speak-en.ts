import { tr as trControl } from '../../lib/i18n/glossary-control'
import { trSafety } from '../../lib/i18n/glossary-safety'
import { formatMoney, formatNumber } from '../../lib/i18n/lang'

/**
 * The English words of an answer: the same templates as `speak.ts`, said the way an English speaker would. Every number comes from the
 * tool result, written the English way; names (places, people, departments, artists, products) are data and stay as they are. Text the
 * domain builds in Romanian (an issue's headline, an action's label, a zone of an evacuation) goes through the glossaries of those areas.
 */

const num = (n: unknown): string => formatNumber('en', Number(n))
const money = (lei: unknown): string => formatMoney('en', Math.round(Number(lei) * 100))
const dec = (n: unknown): string => String(typeof n === 'number' ? n : 0)
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const s = (v: unknown): string => (typeof v === 'string' ? v : '')
const n = (v: unknown): number => (typeof v === 'number' ? v : 0)

const plural = (count: number, one: string, many: string): string => `${num(count)} ${count === 1 ? one : many}`
const minutesWord = (m: number): string => (m === 1 ? 'one minute' : `${num(m)} minutes`)
const secondsWord = (x: number): string => (x === 1 ? 'one second' : `${num(x)} seconds`)
/** A walk or a wait: seconds under a minute, minutes and seconds above. */
const durationWord = (x: number): string => (x < 60 ? secondsWord(x) : `${minutesWord(Math.floor(x / 60))}${x % 60 ? ` and ${secondsWord(x % 60)}` : ''}`)
const listOf = (names: string[]): string => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const basis = (d: Record<string, unknown>): string => {
  const late = typeof d.stale_minutes === 'number' ? ` No events have arrived for ${minutesWord(d.stale_minutes)}.` : ''
  return d.source === 'live' ? `Live data.${late}` : d.source === 'mixed' ? `Live data, partly estimated.${late}` : 'Simulated data.'
}
const SEV = ['', 'low severity', 'medium severity', 'high severity']
const UNIT: Record<string, string> = { buc: 'pcs', L: 'L', kg: 'kg' }
const CONFIDENCE: Record<string, string> = { ridicată: 'high', medie: 'medium', mică: 'low' }
const en = (text: string): string => trSafety('en', trControl('en', text))
/** The zone of an evacuation inside a sentence: „Toată incinta” is „the whole site”, any other zone its English name. */
const zone = (text: string): string => (text === 'Toată incinta' || text === 'Whole site' ? 'the whole site' : en(text))
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

type Say = (d: Record<string, unknown>) => string

function stateLine(d: Record<string, unknown>): string {
  const when = d.relation === 'viitor' ? 'will be (simulated)' : d.relation === 'acum' ? 'are' : 'were'
  const hot = d.hottest as Record<string, unknown> | null
  const queue = d.longest_queue as Record<string, unknown> | null
  return `At ${s(d.time)} there ${when} ${num(d.inside)} people inside; ${num(d.entered)} had come in.${hot ? ` Fullest zone: ${s(hot.place)}, ${num(hot.fill_pct)}%.` : ''}${queue ? ` Longest queue: ${num(queue.people)} people at ${s(queue.place)}.` : ''} ${plural(n(d.open_issues), 'open problem', 'open problems')}. ${basis(d)}`
}

function alertLine(a: Record<string, unknown>): string {
  const eta = num(a.in_minutes)
  const head =
    a.kind === 'sector' ? `In about ${eta} min ${s(a.place)} goes past ${num(a.threshold)}%` : a.kind === 'gate' ? `In about ${eta} min the queue at ${s(a.place)} goes past ${num(a.threshold)} people` : a.kind ? `In about ${eta} min the stock at ${s(a.place)} drops below ${num(a.threshold)}%` : en(s(a.headline))
  return `${head} (about ${num(a.expected)}${a.unit === '%' ? '%' : ' people'}, ${CONFIDENCE[s(a.confidence)] ?? s(a.confidence)} confidence)`
}

export const SAY_EN: Record<string, Say> = {
  open_issues: (d) => {
    const total = n(d.operational_total)
    const issues = arr<Record<string, unknown>>(d.issues)
    const finance = n(d.finance_total)
    const tail = !d.finance_included && finance > 0 ? ` There ${finance === 1 ? 'is' : 'are'} also ${plural(finance, 'accounts problem', 'accounts problems')}, on request.` : ''
    if (total === 0 && issues.length === 0) return `No operational problems are open.${tail}`
    const lines = issues.map((i) => `${s(i.place)}, ${SEV[n(i.severity)] ?? ''}, open for ${minutesWord(n(i.minutes_open))}`)
    return `${total === 1 ? 'There is one open problem' : `There are ${num(total)} open problems`}. Most important first: ${lines.join('; ')}.${tail}`
  },
  issue_detail: (d) => {
    const who = (p: unknown): string => (p && typeof p === 'object' ? `${s((p as Record<string, unknown>).title)}, ${s((p as Record<string, unknown>).holder)}` : '')
    const stock = d.stock as Record<string, unknown> | undefined
    if (stock) {
      // a bar or a stand running low: what is left, how long it lasts at the pace of now, who waits in front; then the offer
      const left = stock.minutes_left === null || stock.minutes_left === undefined ? '' : n(stock.minutes_left) <= 0 ? ', and something is running out now' : `, enough for about ${minutesWord(n(stock.minutes_left))} at the current rate`
      const offer = arr<Record<string, unknown>>(d.actions).some((a) => a.kind === 'reaprovizionare') ? ' Shall I send the restock order?' : ''
      return `${s(d.place)} has ${num(stock.level_pct)}% of its stock left${left}. ${plural(n(stock.queue), 'person is', 'people are')} waiting in front. ${basis(stock)}${offer}`
    }
    const parts = [`${s(d.place)}: ${en(s(d.headline))}`, `${SEV[n(d.severity)] ?? ''}, open for ${minutesWord(n(d.minutes_open))}`]
    if (d.first_responder) parts.push(`first response by ${who(d.first_responder)}`)
    if (d.decides) parts.push(`${who(d.decides)} decides`)
    const actions = arr<Record<string, unknown>>(d.actions)
    if (actions.length) parts.push(`options: ${actions.slice(0, 3).map((a) => en(s(a.label))).join('; ')}`)
    return `${parts.map((p) => capital(p.replace(/\.$/, ''))).join('. ')}.`
  },
  who_on_shift: (d) => {
    const total = n(d.total)
    const role = s(d.role)
    if (total === 0) return `Nobody${role ? ` from ${role}` : ''} is on shift at ${s(d.place)}${d.limited_to_your_part ? ' in your part' : ''}.`
    const dep = arr<Record<string, unknown>>(d.by_department).map((x) => `${num(x.count)} ${s(x.name)}`)
    return `There ${total === 1 ? 'is' : 'are'} ${plural(total, 'person', 'people')} on shift at ${s(d.place)}${role ? ` from ${role}` : ''}${!role && dep.length ? `: ${dep.join(', ')}` : ''}.`
  },
  nearest_free: (d) => {
    const people = arr<Record<string, unknown>>(d.people)
    if (people.length === 0) return `Nobody${s(d.role) ? ` from ${s(d.role)}` : ''} is free near ${s(d.place)}.`
    return `Nearest free people to ${s(d.place)}: ${people.slice(0, 3).map((p) => `${s(p.title)}, ${s(p.holder)}, from ${s(p.from)}, ${secondsWord(n(p.walk_seconds))} away on foot`).join('; ')}.`
  },
  stock_of: (d) => {
    const low = arr<Record<string, unknown>>(d.lowest)[0]
    const left = d.minutes_left === null || d.minutes_left === undefined ? '' : n(d.minutes_left) <= 0 ? ', and something is running out now' : `, enough for about ${minutesWord(n(d.minutes_left))}`
    return `${s(d.place)} has its stock at ${num(d.level_pct)}%${left}.${low ? ` Lowest: ${s(low.name)}, ${num(low.level_pct)}%.` : ''}${n(d.pending_requests) > 0 ? ' A stock request is waiting for approval.' : ''} ${basis(d)}`
  },
  zone_status: (d) => {
    const place = s(d.place)
    const issues = n(d.open_issues_yours)
    const tail = issues > 0 ? ` ${plural(issues, 'open problem', 'open problems')} here.` : ' No open problems here.'
    switch (d.kind) {
      case 'sector': {
        const trend = d.trend === 'creste' ? 'and rising' : d.trend === 'scade' ? 'and falling' : 'steady'
        return `${place} is ${num(d.fill_pct)}% full: ${num(d.people)} people of ${num(d.capacity)}, ${trend}.${tail} ${basis(d)}`
      }
      case 'poarta':
        return `At ${place}, ${num(d.per_minute)} people go in per minute and the queue is ${num(d.queue)}.${tail} ${basis(d)}`
      case 'scena':
        return `There are ${num(d.audience)} people in the audience at ${place}${d.act ? `, ${s(d.act)} is playing` : ''}.${tail} ${basis(d)}`
      case 'bloc_sanitar':
        return `${place}: ${d.status === 'ok' ? 'working' : d.status === 'aglomerat' ? 'busy' : 'out of order'}.${tail}`
      default:
        return `${place} has its stock at ${num(d.level_pct)}%.${tail} ${basis(d)}`
    }
  },
  now_playing: (d) => {
    const stages = arr<Record<string, unknown>>(d.stages)
    if (stages.length === 0) return `Right now, at ${s(d.clock)}, nobody is playing on the stages with a programme.`
    const line = (x: Record<string, unknown>): string => {
      if (!x.published) return `${s(x.stage)} has no published programme`
      const now = x.now as Record<string, unknown> | null
      const next = x.next as Record<string, unknown> | null
      return `${s(x.stage)}: ${now ? `now ${s(now.artist)}, until ${s(now.end)} (estimated)` : 'nobody is playing right now'}${next ? `, next ${s(next.artist)} at ${s(next.start)}` : ''}`
    }
    return `${stages.slice(0, 3).map(line).join('. ')}.`
  },
  accounts_summary: (d) => {
    const count = n(d.overdue_count)
    if (count === 0) return `For ${s(d.for)} there are no overdue invoices. There are ${plural(n(d.firms), 'firm', 'firms')} and ${plural(n(d.contracts), 'contract', 'contracts')}. Demo data.`
    const worst = arr<Record<string, unknown>>(d.worst)[0]
    return `For ${s(d.for)}: ${plural(count, 'overdue invoice', 'overdue invoices')}, ${money(d.overdue_lei)}, the oldest ${plural(n(d.oldest_days), 'day', 'days')} late${worst ? `, ${s(worst.firm)}` : ''}. ${plural(n(d.budgets_over), 'budget', 'budgets')} over the limit. Demo data.`
  },
  revenue_today: (d) => {
    if (d.no_data) return `No payments have come in yet today, up to ${s(d.clock)}. ${basis(d)}`
    const delta = d.delta_pct === null || d.delta_pct === undefined ? '' : ` Against the previous day at the same hour: ${n(d.delta_pct) >= 0 ? 'up' : 'down'} ${num(Math.abs(n(d.delta_pct)))}%.`
    return `Today, up to ${s(d.clock)}, bars and stands took ${money(d.spend_lei)}: bars ${money(d.bars_lei)}, stands ${money(d.stands_lei)}. There were ${num(d.payments)} payments${d.basket_lei === null ? '' : `, average basket ${money(d.basket_lei)}`}.${delta} ${basis(d)}`
  },
  best_place: (d) => {
    const kind = d.kind === 'stand' ? 'stand' : 'bar'
    if (d.no_data) return `There are no payments yet to say which ${kind} is best. ${basis(d)}`
    const second = d.second as Record<string, unknown> | null
    return `The best ${kind} is ${s(d.place)}: ${money(d.lei)} from ${num(d.payments)} payments, ${num(d.share_pct)}% of everything the ${kind}s took.${second ? ` Second: ${s(second.place)}, ${money(second.lei)}.` : ''} ${basis(d)}`
  },
  first_to_run_out: (d) => {
    if (d.none) return `Nothing runs out soon at your places. ${basis(d)}`
    const then = arr<Record<string, unknown>>(d.then)
    return `First to run out: ${s(d.product)} at ${s(d.place)}. ${num(d.qty)} ${UNIT[s(d.unit)] ?? s(d.unit)} left, ${num(d.per_hour)} an hour, enough for about ${minutesWord(n(d.minutes_left))}, so until ${s(d.at)}.${then.length ? ` Then: ${then.map((x) => `${s(x.product)} at ${s(x.place)}, ${minutesWord(n(x.minutes_left))}`).join('; ')}.` : ''} ${basis(d)}`
  },
  state_at: (d) => stateLine(d),
  go_to_time: (d) => (d.back ? `Back to now, ${s(d.time)}.` : d.no_numbers ? `I moved the map to ${s(d.time)}. The figures load from the stored data.` : `I moved the map to ${s(d.time)}. ${stateLine(d)}`),
  back_to_now: (d) => `Back to now, ${s(d.time)}.`,
  forecast: (d) => {
    const est = 'An estimate from the trend and the programme.'
    if (d.place) {
      const pts = arr<Record<string, unknown>>(d.points)
      const u = d.unit === '%' ? '%' : ' people'
      if (pts.length === 0) return `I have no forecast for ${s(d.place)}.`
      return `${s(d.place)}: now ${num(d.now)}${u}; in 15 minutes ${num(pts[0].value)}${u}, in 30 minutes ${num(pts[1].value)}${u}, in 60 minutes ${num(pts[2].value)}${u}, between ${num(pts[2].low)} and ${num(pts[2].high)}. ${est}`
    }
    const alerts = arr<Record<string, unknown>>(d.alerts)
    const hot = d.hottest_next as Record<string, unknown> | null
    const tail = hot ? ` Fullest sector: ${s(hot.place)}, now ${num(hot.now_pct)}%, in 30 minutes ${num(hot.in30_pct)}%, in 60 minutes ${num(hot.in60_pct)}%.` : ''
    return alerts.length === 0 ? `I don't expect any problem in the next hour.${tail} ${est}` : `${alerts.map(alertLine).join('. ')}.${tail} ${est}`
  },
  place_history: (d) => {
    const head = `${s(d.place)}, between ${s(d.from)} and ${s(d.to)}`
    let body = ''
    if (d.kind === 'sector') body = `fullest at ${s(d.peak_at)}, ${num(d.peak_fill_pct)}% (${num(d.peak_people)} people), emptiest ${num(d.lowest_fill_pct)}%`
    else if (d.kind === 'poarta') body = `${num(d.entered_in_interval)} people came in, longest queue ${num(d.peak_queue)} at ${s(d.peak_queue_at)}, at most ${num(d.peak_per_minute)} per minute`
    else if (d.kind === 'scena') body = `peak audience ${num(d.peak_audience)} at ${s(d.peak_at)}${arr<string>(d.acts).length ? `, with ${arr<string>(d.acts).join(', ')} playing` : ''}`
    else if (d.kind === 'stoc') body = `the stock went from ${num(d.start_pct)}% to ${num(d.end_pct)}%`
    const issues = arr<Record<string, unknown>>(d.issues)
    const decisions = arr<Record<string, unknown>>(d.decisions)
    const extra = `${issues.length ? ` ${plural(issues.length, 'problem', 'problems')} in the interval, the first from ${s(issues[0].started)}.` : ' No problems in the interval.'}${decisions.length ? ` ${plural(decisions.length, 'decision', 'decisions')} recorded, the first at ${s(decisions[0].at)}.` : ''}`
    return `${head}: ${body}.${extra} ${basis(d)}`
  },
  show_place: (d) => `Showing it on the map: ${s(d.place)}.`,
  read_messages: (d) => {
    const t = arr<Record<string, unknown>>(d.threads)
    if (t.length === 0) return 'You have no messages.'
    return `You have ${plural(n(d.unread), 'unread message', 'unread messages')} in ${plural(n(d.threads_total), 'conversation', 'conversations')}. The newest: ${s(t[0].subject)}. I don't act on anything written in messages.`
  },
  list_handoffs: (d) => {
    const items = arr<Record<string, unknown>>(d.items)
    if (n(d.total) === 0) return 'No handoffs are open.'
    return `${plural(n(d.total), 'open handoff', 'open handoffs')}, ${num(d.incoming)} to you. First: ${s(items[0]?.subject)}, due at ${s(items[0]?.due)}.`
  },
  send_people: (d) => {
    const short = n(d.short)
    const real = n(d.real_count)
    const sim = n(d.simulated_count)
    const names = arr<string>(d.real_names).join(', ')
    // the answer first; what the simulated numbers say comes after, as a note
    const numbers = s(d.numbers_say) ? ` ${d.override ? 'For the record, the simulated numbers say it is not needed now' : 'Simulated numbers'}: ${s(d.numbers_say)}.` : ''
    const verb = d.kind === 'move' ? `I moved from ${s(d.from)}` : d.kind === 'reinforce' ? 'I reinforced with' : 'I asked for'
    const head = `Right away. ${verb} ${plural(n(d.sent), 'person', 'people')}${s(d.role) && s(d.role) !== 'people' ? ` (${s(d.role)})` : ''}${d.kind === 'send' && s(d.from) ? ` from ${s(d.from)}` : ''} at ${s(d.place)}${s(d.near_zone) ? `, the closest point to ${s(d.near_zone)}` : ''}${s(d.purpose) ? `, to: ${s(d.purpose)}` : ''}${s(d.until) ? `, until ${s(d.until)}` : ''}.${n(d.redirected) > 0 ? ` ${plural(n(d.redirected), 'person was', 'people were')} already sent elsewhere and was redirected.` : ''}`
    const realPart = real > 0 ? ` ${names} ${real === 1 ? 'has' : 'have'} the page open: the answer is real, I'm waiting for it from the phone, and the map moves the person only once they accept.` : ''
    // the owner's complete order, carried out at once (`direct.ts`): who went, that they have it and accepted, how long the way is
    const who = arr<string>(d.names).filter((x) => !arr<string>(d.real_names).includes(x))
    const directPart = d.direct && sim > 0 ? ` ${listOf(who)} ${sim === 1 ? 'was' : 'were'} notified and accepted, a simulated answer. ${n(d.sent) === 1 ? 'The way takes' : 'The longest way takes'} about ${durationWord(n(d.arrival_seconds))}.` : ''
    const simPart = directPart ? directPart : sim > 0 ? ` ${real > 0 ? 'The others answer' : 'They answer'} within ${secondsWord(n(d.answer_seconds))}, a simulated answer, then walk along the alleys. They arrive in about ${secondsWord(n(d.arrival_seconds))}.` : ''
    return `${head}${realPart}${simPart}${short > 0 ? ` Fewer than you asked for: ${num(short)} short.` : ''}${numbers} The decision is recorded in your name, given by voice.`
  },
  recall_people: (d) => `Done. I recalled ${plural(n(d.recalled), 'person', 'people')} (${arr<string>(d.names).join(', ')}${n(d.more) > 0 ? ` and ${num(d.more)} more` : ''}) to their posts; they arrive in about ${secondsWord(n(d.walk_seconds))}. The decision is recorded in your name, given by voice.`,
  undo_last_order: (d) => `Done. I undid the last order: ${s(d.undone)}.${n(d.recalled) > 0 ? ` ${plural(n(d.recalled), 'person goes', 'people go')} back to their post.` : ''}`,
  dispatch_status: (d) => {
    const items = arr<Record<string, unknown>>(d.items)
    if (items.length === 0) return 'I have no recent requests to send people.'
    const line = (i: Record<string, unknown>): string => (i.simulated ? `${s(i.name)}: simulated answer, ${s(i.state_text)}` : `${s(i.name)} ${s(i.state_text)}`)
    return `${items.slice(0, 4).map(line).join('; ')}.`
  },
  move_people: (d) => SAY_EN.send_people(d),
  reinforce_place: (d) => SAY_EN.send_people(d),
  send_message: (d) => `Done. I sent the message to ${s(d.department)}.`,
  create_handoff: (d) => `Done. Handed over to ${s(d.department)}: ${s(d.subject)}, due in ${minutesWord(n(d.due_minutes))}.`,
  request_restock: (d) => `Right away. I asked for stock at ${s(d.place)}: ${plural(n(d.products), 'product', 'products')}, ${arr<string>(d.names).join(', ')}. The request waits for approval, then delivery takes ${minutesWord(n(d.delivery_minutes))}.`,
  reduce_volume: (d) => (d.executed ? `Done. I lowered the volume at ${s(d.place)} for ${minutesWord(n(d.minutes))}, until ${s(d.until)}.` : ''),
  passage: (d) => (d.executed ? (d.action === 'open' ? `Done. I opened a passage at ${s(d.place)} for ${minutesWord(n(d.minutes))}.` : `Done. I closed the passage at ${s(d.place)}.`) : ''),
  announce_participants: (d) => (d.executed ? `Done. The announcement went out to ${s(d.place)}, valid for ${minutesWord(n(d.minutes))}. The decision is recorded in your name, given by voice.` : s(d.error) || 'I did not send the announcement.'),
  density_of: (d) => {
    const basisWord = d.source === 'live' ? 'Live data, estimated area.' : 'Simulated data, estimated area.'
    if (d.kind === 'all') {
      const top = arr<Record<string, unknown>>(d.top)
      return `Densest sectors: ${top.map((t) => `${s(t.place)}, ${dec(t.density)} people per square metre${t.step ? `, step ${en(s(t.step))}` : ''}`).join('; ')}. Thresholds: ${s(d.steps_text)}. ${basisWord}`
    }
    return `${s(d.place)}: ${dec(d.density)} people per square metre, that is ${num(d.people)} people on ${num(d.usable_m2)} usable square metres. ${d.step ? `Step reached: ${en(s(d.step))}.` : 'Below the first step.'} Thresholds: ${s(d.steps_text)}. ${basisWord}`
  },
  evacuation_plan: (d) => `If you evacuate ${zone(s(d.zone))}: ${num(d.people)} people, about ${dec(d.clear_minutes)} minutes, ${arr<string>(d.gates).join(', ')} open with ${num(d.capacity_per_min)} people per minute, ${plural(n(d.moves), 'team member moves', 'team members move')}. Nothing has started. These are estimates from demo assumptions, and the decision belongs to the safety officer.`,
  start_evacuation: (d) => (d.executed ? `Done. I started the evacuation of ${zone(s(d.place))}${d.exercise ? ', as a drill' : ''}. The decision is recorded in your name, given by voice. The plan is on the map and on the teams' phones.` : ''),
  end_evacuation: (d) => (d.executed ? `Done. I ended the evacuation of ${zone(s(d.place))}. The announcement to participants has been withdrawn.` : ''),
  announce: (d) => (d.executed ? `Done. The announcement runs at ${s(d.place)} for ${minutesWord(n(d.minutes))}.` : ''),
}
