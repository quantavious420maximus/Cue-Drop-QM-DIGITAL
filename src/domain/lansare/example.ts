import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { LaunchInput } from './prepare'

/**
 * The example of „Festivalul Dealul Verde 2027”, an invented organiser. Its regulation contradicts itself once
 * (two refund deadlines) and one ticket line has a price that is not a number, so a person has something to settle.
 */
export function loadLaunchExample(): LaunchInput {
  const read = (file: string) => readFileSync(join(process.cwd(), 'seed', 'lansare', file), 'utf8')
  return {
    organizer: 'Asociația Dealul Verde (inventată)',
    event: 'Festivalul Dealul Verde 2027',
    store_code: 'dealul-verde',
    regulament: read('regulament.txt'),
    bilete: read('bilete.txt'),
    produse: read('produse.txt'),
  }
}
