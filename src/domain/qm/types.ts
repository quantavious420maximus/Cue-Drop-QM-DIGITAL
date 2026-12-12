/** What a tool gives back. `data` is everything the answer may say: the words and the numbers of a reply come from here and from nowhere else. */
export interface ToolResult {
  ok: boolean
  data: Record<string, unknown>
  /** Romanian, short, when `ok` is false. */
  error?: string
  /** Set when the place or the role named is not clear: one short question to ask back. */
  question?: string
  /** The place the map should select, so the answer and the map agree. */
  focus?: { id: string }
  /** Set by a heavy action that has not run: what „Confirmi?” asks. */
  pending?: { prompt: string; /** The input the „Da” runs the tool with, when it differs from the one asked. */ input?: Record<string, unknown>; /** What the „Da” does, as a short statement, when this question joins the numbered list of a message with several orders. */ item?: string }
  /** True when QM does not hold what was asked: the answer says exactly what is missing. */
  nodata?: boolean
  /** True when the session's role may not see what was asked. */
  denied?: boolean
  /** True when the answer holds personal data of people (a birth date, a contract, pay, a phone number, an e-mail address): the log marks it. */
  personal?: boolean
  /** The store was changed. */
  wrote?: boolean
  /** A UI effect, like the map focus: move the time cursor to this instant (ISO), or back to „acum” (`null`). */
  cursor?: { at: string | null }
}

export interface ToolSpec {
  name: string
  description: string
  input_schema: { type: 'object'; properties: Record<string, unknown>; required?: string[]; additionalProperties: false }
}

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json }

/** What is said after a turn, with everything the screen needs. */
export interface Reply {
  text: string
  /** The map should select this place (a work point or a zone). */
  focus: string | null
  /** A heavy action waits for „Da”: the signed token to send back with the next turn. */
  pending: { token: string; prompt: string } | null
  /** Which brain answered: `claude` or `local`. */
  brain: 'claude' | 'local'
  /** What was done, for the screen's line „Făcut”. */
  did: string[]
  /** Simulated answers of people who were sent, with the seconds each took (labelled simulated on the screen). */
  replies: { name: string; seconds: number; text: string }[]
  /** How many requests went to the model in this turn (0 for the local engine). */
  model_calls: number
  /** The screen should move its time cursor: to an instant (ISO), or back to „acum” (`at` null). Null: leave it. */
  cursor: { at: string | null } | null
  /** The simulated camera QM looked through, with the tag the window must show. Null when no camera was used. */
  camera: { id: string; name: string; place_id: string; place: string; x: number; z: number; direction: number; fov: number; range: number; tag: string; sketch: number[][]; pattern: string; density: number } | null
  /** Pages the answer offers to open (the Creație tools QM recommended), always paths of this app. */
  open?: { label: string; href: string }[]
  /** For the log: the tools used and what each part of the message came to. */
  meta: { tools: string[]; outcomes: ('answered' | 'acted' | 'refused' | 'no_data')[]; reason: string | null; /** The answer holds personal data. */ personal: boolean }
}
