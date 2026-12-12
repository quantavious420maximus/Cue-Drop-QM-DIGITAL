/** What a Frontrow form gets back from its action: a list of error codes (the page turns them into text), or ok with an optional notice key and, once, the new entry code. */
export interface FormState {
  ok?: boolean
  codes?: string[]
  notice?: string
  n?: number
  /** A handle a notice names (the simulated link of an account). */
  handle?: string
  /** The entry code of a new fan. Shown once on the page that receives it; never stored in clear. */
  code?: string
}
