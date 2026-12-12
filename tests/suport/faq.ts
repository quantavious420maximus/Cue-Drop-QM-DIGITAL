import type { Intent } from '../../src/domain/suport/types'

/** The organisers' public FAQ questions, as written there. */
export const FAQ: [string, Intent][] = [
  ['Ce fac dacă mi-am pierdut biletul sau nu îl găsesc în email?', 'lost_ticket'],
  ['Am scris pe mail și încă nu am primit răspuns. Ce fac?', 'no_reply'],
  ['Ce se întâmplă dacă un eveniment este anulat?', 'event_cancelled'],
  ['Ce fac dacă rambursarea durează mai mult?', 'refund'],
  ['Pot face upgrade la bilet?', 'upgrade'],
  ['Pot transfera biletul altcuiva?', 'transfer'],
  ['Care este limita de vârstă?', 'age'],
]
