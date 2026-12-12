import { acreditari } from './dict/acreditari'
import { arbore } from './dict/arbore'
import { fanstudio } from './dict/fanstudio'
import { artist } from './dict/artist'
import { bilete } from './dict/bilete'
import { bucla } from './dict/bucla'
import { calmR1 } from './dict/calm-r1'
import { calm } from './dict/calm'
import { calmR3 } from './dict/calm-r3'
import { clipuri } from './dict/clipuri'
import { common } from './dict/common'
import { consola } from './dict/consola'
import { control } from './dict/control'
import { departament } from './dict/departament'
import { echipa } from './dict/echipa'
import { evenimente } from './dict/evenimente'
import { fin } from './dict/fin'
import { frontrow } from './dict/frontrow'
import { guide } from './dict/guide'
import { integrare } from './dict/integrare'
import { lansare } from './dict/lansare'
import { locatie } from './dict/locatie'
import { mesaj } from './dict/mesaj'
import { montaj } from './dict/montaj'
import { oameni } from './dict/oameni'
import { ops } from './dict/ops'
import { org } from './dict/org'
import { pages } from './dict/pages'
import { platforma } from './dict/platforma'
import { posturi } from './dict/posturi'
import { prezentare } from './dict/prezentare'
import { titaniumC } from './dict/titanium-c'
import { titaniumA } from './dict/titanium-a'
import { titaniumB } from './dict/titanium-b'
import { qm } from './dict/qm'
import { safety } from './dict/safety'
import { semnal } from './dict/semnal'
import { r5 } from './dict/r5'
import { regie } from './dict/regie'
import { registre } from './dict/registre'
import { reset } from './dict/reset'
import { selfie } from './dict/selfie'
import { shopflow } from './dict/shopflow'
import { start } from './dict/start'
import { studio } from './dict/studio'
import { ticket } from './dict/ticket'
import { titaniumD } from './dict/titanium-d'
import { tour } from './dict/tour'
import { DEFAULT_LANG, type Lang } from './lang'
import { pointsLabel } from './plural'

export const PARTS = [common, tour, regie, control, qm, safety, pages, consola, oameni, acreditari, evenimente, departament, montaj, bucla, studio, start, reset, ticket, shopflow, artist, guide, clipuri, lansare, echipa, frontrow, ops, integrare, fin, org, posturi, registre, platforma, locatie, mesaj, prezentare, titaniumC, titaniumA, titaniumD, titaniumB, arbore, semnal, calmR1, calm, calmR3, r5, bilete, selfie, fanstudio] as const

type KeysOf<P> = P extends { ro: infer R } ? keyof R & string : never
export type Key = KeysOf<(typeof PARTS)[number]>

const merge = (lang: Lang): Record<string, string> => Object.assign({}, ...PARTS.map((p) => p[lang]))
export const DICT: Record<Lang, Record<Key, string>> = { ro: merge('ro') as Record<Key, string>, en: merge('en') as Record<Key, string> }

export type Params = Record<string, string | number>

/**
 * The text of a key in a language, with `{name}` slots filled from `params`. A slot with no value stays as written.
 * `{name:pts}` writes the number as a count of points with its own noun (`pointsLabel`): „1 punct”, „20 de puncte”, „1 point”.
 */
export function translate(lang: Lang, key: Key, params?: Params): string {
  const text = DICT[lang][key] ?? DICT[DEFAULT_LANG][key] ?? key
  return params
    ? text.replace(/\{(\w+)(?::(pts))?\}/g, (m, k: string, kind?: string) => {
        if (!(k in params)) return m
        return kind === 'pts' ? pointsLabel(lang, Number(params[k])) : String(params[k])
      })
    : text
}

export type TFn = (key: Key, params?: Params) => string
export const translator = (lang: Lang): TFn => (key, params) => translate(lang, key, params)

/** The text of a Frontrow error code (the codes of `domain/frontrow`); a code with no text of its own gets the general line. */
export function errorText(t: TFn, code: string): string {
  const key = `fr.err.${code}` as Key
  return key in DICT.ro ? t(key) : t('fr.err.generic')
}
