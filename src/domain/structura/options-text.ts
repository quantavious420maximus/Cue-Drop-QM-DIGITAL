import type { DecisionOption } from './types'

/** „Etichetă | consecință” on each line. A line with no bar is a label with no consequence written; a line with nothing on it is skipped. */
export function parseOptions(lines: string[]): DecisionOption[] {
  return lines
    .map((line) => {
      const [label, ...rest] = line.split('|')
      return { label: label.trim(), consequence: rest.join('|').trim() }
    })
    .filter((o) => o.label !== '')
}
