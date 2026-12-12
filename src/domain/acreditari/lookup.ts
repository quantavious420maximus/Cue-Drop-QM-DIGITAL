import type { Store } from '../store'
import { oameniState } from '../oameni/state'
import type { OameniState } from '../oameni/types'
import type { Accreditation, AccreditationState } from './types'

export const accreditationsOf = (state: OameniState): Accreditation[] => state.accreditations ?? []

/** Where an accreditation stands at a moment: stopped wins over everything, then not yet started, then run out. */
export function accreditationState(a: Pick<Accreditation, 'revoked_at' | 'valid_from' | 'valid_until'>, now: Date): AccreditationState {
  if (a.revoked_at !== null) return 'retrasa'
  if (now.getTime() < Date.parse(a.valid_from)) return 'inca_nevalabila'
  return now.getTime() < Date.parse(a.valid_until) ? 'activa' : 'expirata'
}

/** The accreditation a scanned code names (the code is read without case and blanks). */
export function accreditationByCode(store: Store, code: string): Accreditation | undefined {
  const wanted = code.trim().toUpperCase()
  if (wanted === '') return undefined
  return accreditationsOf(oameniState(store)).find((a) => a.code === wanted)
}

export const accreditationByInvitation = (store: Store, invitationId: string): Accreditation | undefined => accreditationsOf(oameniState(store)).find((a) => a.invitation_id === invitationId)
