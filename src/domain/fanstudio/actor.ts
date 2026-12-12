import type { Access } from '../acces/access'

/** Who works in the team studio: the owner, the organiser and the marketing team. `by` is what the review record keeps. */
export interface StudioTeamActor {
  role: 'echipa-studio'
  by: 'proprietar' | 'organizator' | 'marketing'
}

export function studioTeamActor(access: Access | null | undefined): StudioTeamActor | null {
  if (!access) return null
  if (access.kind === 'owner') return { role: 'echipa-studio', by: 'proprietar' }
  const role = access.claim.role
  return role === 'organizator' || role === 'marketing' ? { role: 'echipa-studio', by: role } : null
}

/** The studio settings (which templates fans see, the daily limit) are the organiser's and the owner's only. */
export const studioSettingsAllowed = (access: Access | null | undefined): boolean =>
  !!access && (access.kind === 'owner' || access.claim.role === 'organizator')
