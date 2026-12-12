/**
 * The artists a buyer sees in the list. Only the demo artist can be chosen: his face and voice are his own and he agrees on the page itself.
 * Any other name stays closed until that artist gives the same consent; no picture, voice or clip of a real artist exists anywhere in the app.
 */
export interface MessageArtist {
  slug: string
  name: string
  /** `demo`: the one artist of the demo, who can be chosen. `awaiting_consent`: listed, never selectable. */
  status: 'demo' | 'awaiting_consent'
}

export const DEMO_ARTIST_SLUG = 'andru'

export const MESSAGE_ARTISTS: readonly MessageArtist[] = [
  { slug: DEMO_ARTIST_SLUG, name: 'Andru', status: 'demo' },
  { slug: 'playboi-carti', name: 'Playboi Carti', status: 'awaiting_consent' },
]

export const messageArtist = (slug: string): MessageArtist | undefined => MESSAGE_ARTISTS.find((a) => a.slug === slug)

/** True only for an artist who may give consent, upload a portrait and be chosen by a buyer. */
export const isSelectableArtist = (slug: string): boolean => messageArtist(slug)?.status === 'demo'
