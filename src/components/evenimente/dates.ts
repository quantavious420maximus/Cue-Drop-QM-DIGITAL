import { formatDate, type Lang } from '../../lib/i18n/lang'
import type { TFn } from '../../lib/i18n'
import type { EventRecord } from '../../domain/evenimente/types'

const day = (lang: Lang, d: string): string => formatDate(lang, `${d}T12:00:00Z`)

/** „10 dec. 2026 până la 12 dec. 2026”, or one day. */
export const whenText = (t: TFn, lang: Lang, e: Pick<EventRecord, 'starts_on' | 'ends_on'>): string => (e.starts_on === e.ends_on ? t('ev.when.one', { day: day(lang, e.starts_on) }) : t('ev.when', { from: day(lang, e.starts_on), to: day(lang, e.ends_on) }))
