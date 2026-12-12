import type { Access } from '../domain/acces/access'
import { roleHome } from '../domain/acces/paths'
import { LOGIN_PATH } from './gate'

/** The links a header may show to one session. A role is only ever given links its own gate opens (see `roleAllowsPath`); the test walks every role. */
export interface HeaderLinks {
  /** Where the logo leads. */
  home: string
  /** The start page, for a session that may open it. */
  start: string | null
  /** The console, for a session that has its menu. */
  console: string | null
  /** The shop's "my account": the list of orders for the owner, the buyer's own ticket (or the buyer's start page) for a client. */
  account: string | null
}

/**
 * `ticket` is the barcode of the latest ticket this buyer holds, when the caller knows it. Somebody who is not signed in only ever sees the
 * password page, which draws no header; the links of the owner are the fallback.
 */
export function headerLinks(access: Access | null, ticket?: string | null): HeaderLinks {
  if (!access) return { home: '/', start: '/start', console: null, account: null }
  if (access.kind === 'owner') return { home: '/', start: '/start', console: '/control', account: '/bilete' }
  const claim = access.claim
  return {
    home: roleHome(claim),
    start: null,
    console: claim.role === 'organizator' ? '/control' : null,
    account: claim.role === 'client' ? (ticket ? `/bilet/${encodeURIComponent(ticket)}` : '/demo/client') : null,
  }
}

/** Every address the header of this session links to. */
export const headerHrefs = (links: HeaderLinks): string[] => [links.home, links.start, links.console, links.account].filter((h): h is string => h !== null)

// Return directly to Event Control after the organiser signs in.
export function organiserHref(access: Access | null): { href: string; kind: 'owner' | 'role' | 'gate' } {
  if (access?.kind === 'owner') return { href: '/control', kind: 'owner' }
  if (headerLinks(access).console) return { href: '/control', kind: 'role' }
  return { href: LOGIN_PATH + '?inapoi=%2Fcontrol', kind: 'gate' }
}
