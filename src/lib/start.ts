/** The optional first page and the ticket shop following the Orbit introduction. */
export const START_PATH = '/start'
export const START_COOKIE = 'scena_start'
export const START_FIRST = 'start'
export const SHOP_LANDING = '/magazin'

/** Respect deep links and the owner's explicit preference. The root opens the story. */
export function afterLogin(back: string, startCookie: string | undefined): string {
  return back === '/' && startCookie === START_FIRST ? START_PATH : back
}
