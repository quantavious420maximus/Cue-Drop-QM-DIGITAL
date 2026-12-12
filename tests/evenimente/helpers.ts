import { OWNER, type Access } from '../../src/domain/acces/access'
import { createEvent, chooseTemplate } from '../../src/domain/evenimente/events'
import { eventStore } from '../../src/domain/evenimente/scoped'
import type { EventRecord } from '../../src/domain/evenimente/types'
import { peopleScope } from '../../src/domain/oameni/scope'
import type { Store } from '../../src/domain/store'
import { controlStore } from '../control/helpers'
import { NOW, ORGANIZER, postAccess, roleAccess } from '../oameni/helpers'

export { NOW, ORGANIZER, OWNER, postAccess, roleAccess }

export const DETAILS = { name: 'Festivalul de Toamnă', starts_on: '2026-12-10', ends_on: '2026-12-12', venue: 'Parcul Central, Cluj' }

/** The seeded demo store plus one prepared event (template chosen unless `template` is null). */
export function withEvent(template: string | null = 'conferinta', access: Access = ORGANIZER): { real: Store; event: EventRecord; view: Store } {
  const real = controlStore()
  const made = createEvent(real, access, DETAILS, NOW)
  if (!made.ok) throw new Error(made.errors[0].code)
  if (template) {
    const t = chooseTemplate(real, access, made.value.id, template, NOW)
    if (!t.ok) throw new Error(t.errors[0].code)
  }
  const view = eventStore(real, made.value.id)!
  return { real, event: real.evenimente.get(made.value.id)!, view }
}

export const scopeOf = (view: Store, access: Access = ORGANIZER) => peopleScope(view, access, NOW)!
