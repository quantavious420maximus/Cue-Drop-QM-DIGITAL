/** What the quick jump finds besides the pages of the menu, in the order the groups are listed. */
export const FIND_KINDS = ['person', 'post', 'department', 'place', 'contract', 'partner', 'decision'] as const
export type FindKind = (typeof FIND_KINDS)[number]

/** At most this many results of one kind. */
export const FIND_PER_KIND = 5
/** A longer text is cut: nothing in the event has a name this long. */
export const FIND_MAX_TEXT = 80

/** One result: a title and an address, with one short public word about it (the post of a person, the place of a post). Never a personal field. */
export interface FindHit {
  kind: FindKind
  id: string
  title: string
  note: string
  href: string
}

export interface FindGroup {
  kind: FindKind
  hits: FindHit[]
}
