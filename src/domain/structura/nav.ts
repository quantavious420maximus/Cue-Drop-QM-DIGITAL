import type { Store } from '../store'

/** The console section (`slug` in the menu) each department answers for, by the department's code in the document. Sections that belong to no department are always shown. */
export const SECTION_DEPARTMENT: Record<string, string> = {
  juridic: '07',
  suport: '56',
  clipuri: '74',
  recomandari: '72',
  'anti-frauda': '52',
  lansare: '52',
  logistica: '42',
  financiar: '13',
}

/** The slugs of the console sections that are hidden because their department is switched off. */
export function hiddenSections(store: Store): Set<string> {
  const off = new Set([...store.departments.values()].filter((d) => !d.enabled).map((d) => d.code))
  return new Set(Object.entries(SECTION_DEPARTMENT).filter(([, code]) => off.has(code)).map(([slug]) => slug))
}
