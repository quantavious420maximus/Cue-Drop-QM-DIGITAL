import type { Access } from '../domain/acces/access'

/**
 * Whether a session gets the console menu: the owner and the organiser do. A session bound to a post has its own control room and nothing else;
 * every other role never reaches the console. Kept apart from the shell on purpose: the root layout asks this on every page, and must not pull the
 * console's components into every page with it.
 */
export const hasConsoleMenu = (access: Access | null): boolean => access?.kind === 'owner' || (access?.kind === 'role' && access.claim.role === 'organizator')
