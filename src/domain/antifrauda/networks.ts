import { createHash } from 'node:crypto'
import { getFan } from '../spine/fans'
import type { Store } from '../store'
import { emailFamily } from './score'
import { ticketing } from '../platform'

export type LinkType = 'device' | 'card' | 'email'

export interface NetworkLink {
  type: LinkType
  /** Never the whole value: e-mails and opaque ids are masked. */
  value_hint: string
}

export type NetworkMember = ({ fan_id: string } | { email: string }) & { label: string }

export interface AccountNetwork {
  id: string
  members: NetworkMember[]
  links: NetworkLink[]
  /** Placed orders of the members. */
  orders: number
  tickets: number
  /** Tries to buy that were scored, orders or not. */
  attempts: number
  /** A deterministic Romanian sentence from the counts above. */
  explanation: string
}

const MIN_MEMBERS = 3

/** `ana.pop3@example.test` becomes `a***@example.test`. */
export function maskEmail(email: string): string {
  const [local, ...rest] = email.trim().toLowerCase().split('@')
  const domain = rest.join('@')
  return `${local.slice(0, 1)}***${domain ? `@${domain}` : ''}`
}

/** An opaque id keeps its first characters and its last two: `fp-9f3a…c1`. Short ones keep one character. */
export function maskOpaque(value: string): string {
  if (value.length <= 5) return `${value.slice(0, 1)}…`
  return `${value.slice(0, 3)}…${value.slice(-2)}`
}

/** `1 dispozitiv`, `3 dispozitive`, `25 de dispozitive`. */
function count(n: number, one: string, many: string): string {
  if (n === 1) return `1 ${one}`
  return n >= 20 ? `${n} de ${many}` : `${n} ${many}`
}

function joinRo(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} și ${parts[parts.length - 1]}`
}

/** The sentence under a network in the console. Only counts, no names. */
export function explain(buyers: number, links: NetworkLink[], attempts: number, orders: number, tickets: number): string {
  const by = (t: LinkType) => links.filter((l) => l.type === t).length
  const parts = [
    by('device') > 0 ? (by('device') === 1 ? 'un dispozitiv comun' : count(by('device'), 'dispozitiv comun', 'dispozitive comune')) : '',
    by('card') > 0 ? (by('card') === 1 ? 'un card comun' : count(by('card'), 'card comun', 'carduri comune')) : '',
    by('email') > 0 ? (by('email') === 1 ? 'o familie de adrese de e-mail asemănătoare' : count(by('email'), 'familie de adrese de e-mail asemănătoare', 'familii de adrese de e-mail asemănătoare')) : '',
  ].filter((p) => p !== '')
  return `Rețea de ${buyers} cumpărători legați prin ${joinRo(parts)}. ${count(attempts, 'încercare de cumpărare', 'încercări de cumpărare')}, ${count(orders, 'comandă plasată', 'comenzi plasate')} și ${count(tickets, 'bilet', 'bilete')}.`
}

class Groups {
  private readonly parent = new Map<string, string>()
  find(x: string): string {
    const p = this.parent.get(x) ?? x
    if (p === x) {
      this.parent.set(x, x)
      return x
    }
    const root = this.find(p)
    this.parent.set(x, root)
    return root
  }
  union(a: string, b: string): void {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb)
  }
}

/**
 * Groups of buyers (3 or more) that share a device, a card fingerprint or a family of look-alike e-mails. Union-find over
 * the buyers of the scored attempts and the placed orders. Nothing here decides anything: it only shows who is linked.
 */
export function accountNetworks(store: Store): AccountNetwork[] {
  const buyers = new Set<string>()
  const shared = new Map<string, { type: LinkType; value: string; buyers: Set<string> }>()
  const link = (type: LinkType, value: string, buyer: string) => {
    const key = `${type}|${value}`
    const entry = shared.get(key) ?? { type, value, buyers: new Set<string>() }
    entry.buyers.add(buyer)
    shared.set(key, entry)
  }
  const attemptsOf = new Map<string, number>()
  for (const r of store.attempts.values()) {
    const buyer = r.attempt.email.trim().toLowerCase()
    buyers.add(buyer)
    attemptsOf.set(buyer, (attemptsOf.get(buyer) ?? 0) + 1)
    link('device', r.attempt.device_id, buyer)
    if (r.attempt.card_fingerprint) link('card', r.attempt.card_fingerprint, buyer)
    link('email', emailFamily(buyer), buyer)
  }
  for (const o of ticketing(store).orders()) {
    const buyer = o.email.trim().toLowerCase()
    buyers.add(buyer)
    link('email', emailFamily(buyer), buyer)
  }

  const groups = new Groups()
  for (const b of buyers) groups.find(b)
  const links = [...shared.values()].filter((l) => l.buyers.size >= 2)
  for (const l of links) {
    const [first, ...rest] = [...l.buyers]
    for (const other of rest) groups.union(first, other)
  }

  const byRoot = new Map<string, string[]>()
  for (const b of buyers) {
    const root = groups.find(b)
    byRoot.set(root, [...(byRoot.get(root) ?? []), b])
  }

  const out: AccountNetwork[] = []
  for (const members of byRoot.values()) {
    if (members.length < MIN_MEMBERS) continue
    members.sort()
    const set = new Set(members)
    const mine = links
      .filter((l) => [...l.buyers].some((b) => set.has(b)))
      .map((l): NetworkLink => ({ type: l.type, value_hint: l.type === 'email' ? maskEmail(l.value) : maskOpaque(l.value) }))
      .sort((a, b) => a.type.localeCompare(b.type) || a.value_hint.localeCompare(b.value_hint))
    const orders = ticketing(store).orders().filter((o) => set.has(o.email.trim().toLowerCase())).length
    const tickets = ticketing(store).tickets().filter((t) => set.has(t.customer_email.trim().toLowerCase())).length
    const attempts = members.reduce((n, m) => n + (attemptsOf.get(m) ?? 0), 0)
    out.push({
      id: `net:${createHash('sha1').update(members.join('|')).digest('hex').slice(0, 10)}`,
      members: members.map((m): NetworkMember => {
        const fan = getFan(store, m)
        return fan ? { fan_id: fan.id, label: maskEmail(m) } : { email: m, label: maskEmail(m) }
      }),
      links: mine,
      orders,
      tickets,
      attempts,
      explanation: explain(members.length, mine, attempts, orders, tickets),
    })
  }
  return out.sort((a, b) => b.members.length - a.members.length || a.id.localeCompare(b.id))
}
