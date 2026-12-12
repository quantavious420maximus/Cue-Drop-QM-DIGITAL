import type { Impact } from './types'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The impact in plain words: „Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.” */
export function impactSentence(impact: Pick<Impact, 'transports' | 'tasks' | 'day_tickets' | 'materials'>): string {
  const parts = [
    plural(impact.transports.length, 'transport', 'transporturi'),
    plural(impact.tasks.length, 'sarcină', 'sarcini'),
    plural(impact.day_tickets, 'bilet de o zi', 'bilete de o zi'),
  ]
  if (impact.materials.length > 0) parts.push(plural(impact.materials.length, 'material de campanie', 'materiale de campanie'))
  const head = parts.slice(0, -1).join(', ')
  return `Atinge ${head} și ${parts[parts.length - 1]}.`
}
