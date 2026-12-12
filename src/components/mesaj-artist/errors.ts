import { DICT, type Key, type TFn } from '../../lib/i18n'

/** The sentence of a refusal code, in the language of the page; a code with no sentence of its own gets the general one, with the code in it. */
export function refusalText(t: TFn, code: string, detail: string): string {
  const key = `ma.err.${code}` as Key
  return key in DICT.ro ? t(key, { detail }) : t('ma.err.generic', { detail: detail || code })
}
