import { canView } from '../domain/acces/access'
import { scopeForAccess, type Scope } from '../domain/control/scope'
import type { Store } from '../domain/store'
import { currentAccess } from './session'
import { getLang } from './i18n/server'
import type { Lang } from './i18n/lang'

export interface DosarSession {
  scope: Scope
  lang: Lang
  now: Date
  /** The owner's own session (the password): the one that sees everything the organiser sees, and the exports with pay. */
  owner: boolean
  /** The organiser's console (the structure pages): a post page may be linked. */
  console: boolean
}

/** Who is looking at a record page: the scope of the session, or null when it may open none. `page` is the page rule that opens the kind of page. */
export async function dosarSession(store: Store, page: 'oameni' | 'harta'): Promise<DosarSession | null> {
  const access = await currentAccess()
  const now = new Date()
  if (!canView(store, access, { page }, now)) return null
  const scope = scopeForAccess(store, access, now)
  if (!scope) return null
  return { scope, lang: await getLang(), now, owner: access?.kind === 'owner', console: canView(store, access, { page: 'harta' }, now) }
}
