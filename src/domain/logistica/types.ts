import type { Result } from '../types'

export type { Result }

/** One act on one stage. Times are local wall-clock, `YYYY-MM-DDTHH:MM`, with no time zone. */
export interface Slot {
  id: string
  event: string
  /** `YYYY-MM-DD`, the day of `starts_at`. */
  day: string
  stage: string
  act: string
  starts_at: string
  ends_at: string
  /** The work point this stage is. Set by the structure, so renaming the work point does not break the link. */
  work_point_id?: string
  /** Set when an incident changed the slot: the programme page marks it „Modificat” or strikes it through. */
  change?: SlotChange
}

export interface SlotChange {
  kind: 'mutat' | 'inlocuit' | 'anulat'
  at: string
  from_starts_at?: string
  from_act?: string
}

export type SupplierKind = 'transport' | 'tehnic' | 'catering' | 'securitate'

export interface Supplier {
  id: string
  name: string
  kind: SupplierKind
}

export interface Transport {
  id: string
  label: string
  from: string
  departs_at: string
  serves_slot_id: string | null
  supplier_id: string
  /** The work point it serves, when that is clear. */
  work_point_id?: string
}

export interface Task {
  id: string
  title: string
  owner: string
  due_at: string
  source: { rule_id?: string; document?: string; slot_id?: string }
  status: 'de_facut' | 'facut'
  /** The work point it is about, when that is clear. A task of a slot is also about the slot's work point. */
  work_point_id?: string
  /** The simulation run (the prepared hard evening) that made it: it goes away when that run stops. */
  sim_run?: string
}

export interface Notification {
  id: string
  fan_id: string
  barcode: string
  text: string
  created_at: string
  read: boolean
  /** Set when the notice also offers the ticket's owner a choice (an artist could not come). */
  incident?: { report_id: string; choices: ('alta_zi' | 'beneficiu' | 'rambursare')[] }
}

/** What moving a slot would touch. `fans` are e-mail addresses of the ticket owners. */
export interface Impact {
  slot: Slot
  shift_minutes: number
  transports: Transport[]
  tasks: Task[]
  day_tickets: number
  fans: string[]
  materials: string[]
}
