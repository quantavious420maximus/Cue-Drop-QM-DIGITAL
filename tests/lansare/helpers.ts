import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { prepareLaunch, type LaunchInput } from '../../src/domain/lansare/prepare'
import type { LaunchDraft } from '../../src/domain/lansare/types'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'

export const NOW = new Date('2026-11-26T12:00:00Z')

export const REGULAMENT = [
  'Regulamentul festivalului de test.',
  'Un cumpărător poate lua maximum 4 bilete.',
  'Cererea de rambursare se depune în termen de 14 zile de la achiziție.',
  'Cererea de rambursare se depune în termen de 30 zile de la achiziție.',
  'Taxa de check-in este de 20 RON.',
].join('\n')

export const REGULAMENT_FARA_CONFLICT = ['Regulamentul festivalului de test.', 'Un cumpărător poate lua maximum 4 bilete.', 'Cererea de rambursare se depune în termen de 14 zile de la achiziție.'].join('\n')

export const BILETE = ['Acces general · 3 zile; 349,50; 12,5; 800; 3; 4; 2027-08-12', 'Bilet de o zi; 150; 0; 300; 1; 2027-08-13'].join('\n')

export const PRODUSE = ['Autocar din Cluj; transport; 80; 40', 'Fast lane; fast_lane; 60; 100'].join('\n')

export const input = (over: Partial<LaunchInput> = {}): LaunchInput => ({ organizer: 'Asociația Test', event: 'Festivalul de Test 2027', store_code: 'festival-test', regulament: REGULAMENT, bilete: BILETE, produse: PRODUSE, ...over })

export const newStore = (): Store => createSeededStore()

export async function prepare(store: Store, over: Partial<LaunchInput> = {}): Promise<LaunchDraft> {
  const r = await prepareLaunch(store, input(over), patternExtractor, NOW)
  if (!r.ok) throw new Error(r.errors.map((e) => e.message).join(' '))
  return r.value
}
