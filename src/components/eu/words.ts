import type { Key, TFn } from '../../lib/i18n'

/** The kinds of a report, said in the page's language; an id this page does not know keeps the domain's own label. */
export const KIND_KEY: Record<string, Key> = { coada: 'pg.eu.kind.coada', stoc: 'pg.eu.kind.stoc', incident: 'pg.eu.kind.incident', ajutor: 'pg.eu.kind.ajutor' }
export const said = (t: TFn, map: Record<string, Key>, id: string, fallback: string): string => (map[id] ? t(map[id]) : fallback)
