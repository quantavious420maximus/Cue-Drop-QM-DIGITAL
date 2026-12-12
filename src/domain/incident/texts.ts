import { showSlotTime } from '../logistica/time'
import type { Slot } from '../logistica/types'
import type { FanChoiceKind } from './types'

/** What each choice means to the fan. None of these promises money: a refund is a request that a person decides on. */
export const CHOICE_EXPLAIN: Record<FanChoiceKind, string> = {
  alta_zi: 'să folosești biletul într-o altă zi din program',
  beneficiu: 'un beneficiu din partea festivalului (un upgrade sau un credit pe brățară, cât timp sunt în stoc)',
  rambursare: 'să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat',
}

export function choicesSentence(choices: FanChoiceKind[]): string {
  if (choices.length === 0) return ''
  return ` Poți alege: ${choices.map((c) => CHOICE_EXPLAIN[c]).join('; ')}. Alegerea o faci pe biletul tău.`
}

/** The notice on a ticket after the organiser's decision. */
export function incidentNotice(kind: 'muta' | 'alt_interval' | 'inlocuieste' | 'anuleaza', slot: Slot, before: Slot, choices: FanChoiceKind[]): string {
  const head =
    kind === 'anuleaza'
      ? `Concertul „${before.act}” de pe scena ${before.stage}, ${showSlotTime(before.starts_at)}, nu va mai avea loc.`
      : kind === 'inlocuieste'
        ? `Programul s-a schimbat: în locul lui „${before.act}”, pe scena ${slot.stage}, ${showSlotTime(slot.starts_at)}, cântă „${slot.act}”.`
        : `Programul s-a schimbat: „${slot.act}”, de pe scena ${slot.stage}, nu mai începe pe ${showSlotTime(before.starts_at)}, ci pe ${showSlotTime(slot.starts_at)}.`
  return `${head}${choicesSentence(choices)}`
}

/** What the ticket shows after a choice. */
export function choiceConfirmation(choice: FanChoiceKind, detail: string, benefitName?: string): string {
  switch (choice) {
    case 'alta_zi':
      return `Biletul tău e acum valabil pe ${detail}.`
    case 'beneficiu':
      return `Ai ales ${benefitName ?? 'un beneficiu'}. L-am trecut pe biletul tău.`
    case 'rambursare':
      return 'Cererea ta de rambursare a ajuns la echipa de suport. Un om o analizează și îți scrie; deocamdată nu s-a hotărât nimic.'
  }
}
