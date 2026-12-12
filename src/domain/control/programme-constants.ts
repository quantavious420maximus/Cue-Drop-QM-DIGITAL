/** The constants of the programme that the browser needs too: no data, no store. */

export const FESTIVAL_DAYS = ['2026-07-08', '2026-07-09', '2026-07-10', '2026-07-11', '2026-07-12'] as const
export const DAY_LABELS: Readonly<Record<string, string>> = {
  '2026-07-08': 'Miercuri 8 iulie',
  '2026-07-09': 'Joi 9 iulie',
  '2026-07-10': 'Vineri 10 iulie',
  '2026-07-11': 'Sâmbătă 11 iulie',
  '2026-07-12': 'Duminică 12 iulie',
}

/** A festival day runs from 12:00 to 06:00 the next morning: minutes since the midnight that starts its calendar date, 720 to 1800. */
export const DAY_FROM = 12 * 60
export const DAY_TO = 30 * 60
/** Gate hours are not published: the demo uses these, and says so wherever it shows them. */
export const DEMO_GATES = { open: 14 * 60, close: 30 * 60, label: 'oră de demo' } as const


/** Where the programme comes from, in the one line the side panel shows. */
export const PROGRAMME_SOURCE_LINE = 'Sursa programului: presă, ediția 2026 (8 până la 12 iulie 2026), reluată în demo. Programul demo al ediției 2027 e în Logistică.'
export const UNPUBLISHED = 'program nepublicat'
