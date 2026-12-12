import { translate, type Key, type Params } from '../src/lib/i18n'
import type { Lang } from '../src/lib/i18n/lang'

/** The text of a key, from the app's own dictionary: the suite asserts what the page really says in each language. */
export const tt = (lang: Lang, key: Key, params?: Params): string => translate(lang, key, params)
export type { Key, Lang }
