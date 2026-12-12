import { verdict } from '../../domain/dosar/access'
import { askedFields, entityOf, type EntityName, type FieldClass, type Fmt } from '../../domain/dosar/registry'
import type { Scope } from '../../domain/control/scope'
import type { Store } from '../../domain/store'
import type { Lang } from '../../lib/i18n/lang'

const ISO = /^\d{4}-\d{2}-\d{2}/

/**
 * The fields of one record, as a list of label and value, the way QM says them: the labels and the words come from the same catalogue
 * (`dosar/registry.ts`), and only the fields the session may know are drawn (`dosar/access.ts`), so a page never shows more than QM may say.
 * A date carries its day in `dateTime`, so the same value can be found in either language.
 */
export function RecordRows({ entity, record, store, scope, now, lang, classes, keys, skip }: { entity: EntityName; record: Record<string, unknown>; store: Store; scope: Scope; now: Date; lang: Lang; classes?: FieldClass[]; keys?: string[]; skip?: string[] }) {
  const f: Fmt = { lang, store, now }
  const rows = askedFields(entity).filter(({ key, spec }) => (!classes || classes.includes(spec.cls)) && (!keys || keys.includes(key)) && !skip?.includes(key) && verdict(store, scope, entity, record, spec.cls) === 'ok')
  void entityOf
  if (rows.length === 0) return null
  return (
    <dl className="grid gap-2 text-sm">
      {rows.map(({ key, spec }) => {
        const raw = record[key]
        const iso = typeof raw === 'string' && ISO.test(raw) ? raw.slice(0, 10) : null
        const text = spec.text(record, f)
        const label = lang === 'en' ? spec.label.en : spec.label.ro
        return (
          <div key={key} className="grid gap-0.5 sm:grid-cols-[15rem_1fr] sm:gap-3" data-field={key}>
            <dt className="text-ink-3">{label[0].toUpperCase() + label.slice(1)}</dt>
            <dd data-testid={`dosar-${key}`}>{iso && !/[,]/.test(text) && text.length < 24 ? <time dateTime={iso}>{text}</time> : text}</dd>
          </div>
        )
      })}
    </dl>
  )
}

/** Whether the session may know at least one field of this class of the record. */
export const mayKnow = (store: Store, scope: Scope, entity: EntityName, record: Record<string, unknown>, cls: FieldClass): boolean => verdict(store, scope, entity, record, cls) === 'ok'
