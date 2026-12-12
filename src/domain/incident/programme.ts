import { listSlots } from '../logistica/program'
import { showSlotTime } from '../logistica/time'
import type { Store } from '../store'

export interface ProgrammeSlot {
  id: string
  act: string
  /** `HH:MM` */
  start: string
  end: string
  status: 'normal' | 'modificat' | 'anulat'
  /** What changed, in words, or null. */
  note: string | null
}

export interface ProgrammeDay {
  day: string
  stages: { stage: string; slots: ProgrammeSlot[] }[]
}

/** The public programme: days, then stages, then acts in time order. A changed slot says what changed; a cancelled one is marked. */
export function programmeDays(store: Store): ProgrammeDay[] {
  const slots = listSlots(store)
  const days = [...new Set(slots.map((s) => s.day))].sort()
  const stages = [...new Set(slots.map((s) => s.stage))].sort()
  return days.map((day) => ({
    day,
    stages: stages
      .map((stage) => ({
        stage,
        slots: slots
          .filter((s) => s.day === day && s.stage === stage)
          .map((s): ProgrammeSlot => {
            const change = s.change
            return {
              id: s.id,
              act: s.act,
              start: s.starts_at.slice(11),
              end: s.ends_at.slice(11),
              status: change?.kind === 'anulat' ? 'anulat' : change ? 'modificat' : 'normal',
              note:
                change?.kind === 'mutat'
                  ? `Înainte începea pe ${showSlotTime(change.from_starts_at ?? s.starts_at)}.`
                  : change?.kind === 'inlocuit'
                    ? `În locul lui ${change.from_act ?? 'actului anterior'}.`
                    : change?.kind === 'anulat'
                      ? 'Concertul nu mai are loc.'
                      : null,
            }
          }),
      }))
      .filter((st) => st.slots.length > 0),
  }))
}
