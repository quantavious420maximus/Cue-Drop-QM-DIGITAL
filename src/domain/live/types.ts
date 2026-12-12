export interface LiveEvent {
  /** The journal's `seq`: a client asks for everything after the last one it saw. */
  seq: number
  at: string
  type: string
  /** Romanian, short. */
  title: string
  detail: string
  /** The page that shows more. */
  href: string
  /** The work point the event is about, for the organiser's map to pulse. Absent when it is about none. */
  work_point_id?: string | null
  /** Every work point the event touches (an action names the sector, the place people leave and the place they go to). Absent when it names none. */
  work_point_ids?: string[]
}

export interface LiveResult {
  /** The newest `seq` in the journal; the client asks for events after this next time. */
  seq: number
  events: LiveEvent[]
  /** True when something relevant happened, even if it is not worth a notification: the page should read its data again. */
  changed: boolean
}
