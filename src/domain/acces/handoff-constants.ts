/** What the page of the stand-in shop and the route share about the hand-off: names only, so a client component can import them without the signing code. */
export const HANDOFF_PATH = '/intra/platforma'
/** The form field that holds the signed token. */
export const HANDOFF_FIELD = 'jeton'
/** The form field that holds the page to open after entering: a path on this site, never an address. */
export const HANDOFF_NEXT_FIELD = 'inapoi'
/** The issuer name of the demo stand-in shop. It signs with its own key, `demo-platform` in `SCENA_ISSUER_KEYS`. */
export const DEMO_ISSUER = 'demo-platform'
/** The form is read only up to this many characters; a token is a few hundred. */
export const HANDOFF_MAX_BODY_CHARS = 4096
