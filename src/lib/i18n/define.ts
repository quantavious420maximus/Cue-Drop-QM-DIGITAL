/**
 * One dictionary module: the Romanian text and the English text of the same keys. The English side is typed by the Romanian keys, so a key
 * that has no English text (or one that has only English) fails the type check and the build.
 */
export function defineDict<const R extends Record<string, string>>(d: { ro: R; en: { [K in keyof R]: string } }): { ro: R; en: { [K in keyof R]: string } } {
  return d
}
