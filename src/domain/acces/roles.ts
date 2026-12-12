/** `marketing`: the organiser's social media and marketing team; it opens the team studio and nothing else of the console. */
/** `post`: a session bound to one post of the structure (its id is the claim's `sub`), for a department's own Event Control. */
export const ROLES = ['client', 'artist', 'organizator', 'echipa', 'post', 'marketing'] as const
export type Role = (typeof ROLES)[number]

export const isRole = (value: unknown): value is Role => typeof value === 'string' && (ROLES as readonly string[]).includes(value)

export const ROLE_LABEL: Record<Role, string> = {
  client: 'Client',
  artist: 'Artist',
  organizator: 'Organizator',
  echipa: 'Echipă',
  post: 'Post',
  marketing: 'Marketing',
}
