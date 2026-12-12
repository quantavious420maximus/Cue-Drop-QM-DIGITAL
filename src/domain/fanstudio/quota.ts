import type { Store } from '../store'
import { quotaKey, SETTINGS_KEY, storedSettings } from './store'
import { TEMPLATES } from './templates'
import { isTemplateId, type Result, type StudioSettings, type TemplateId } from './types'

export const DEFAULT_SETTINGS: StudioSettings = { dailyQuota: 20, fanTemplates: ['montaj-ritm', 'clip-campanie', 'vertical'] }
export const MAX_QUOTA = 500

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' })
/** The calendar day in Bucharest, `YYYY-MM-DD`: the limit resets at midnight there. */
export const bucharestDay = (now: Date): string => DAY.format(now)

export const readSettings = (store: Store): StudioSettings => storedSettings(store) ?? DEFAULT_SETTINGS

export function writeSettings(store: Store, input: StudioSettings): Result<StudioSettings> {
  if (!Number.isInteger(input.dailyQuota) || input.dailyQuota < 0 || input.dailyQuota > MAX_QUOTA) {
    return { ok: false, errors: [{ code: 'BAD_QUOTA', message: `Limita zilnică e un număr între 0 și ${MAX_QUOTA}.` }] }
  }
  const ids = [...new Set(input.fanTemplates)]
  if (ids.some((id) => !isTemplateId(id) || TEMPLATES[id].audience !== 'fan')) {
    return { ok: false, errors: [{ code: 'TEMPLATE_NOT_ALLOWED', message: 'Fanii pot primi doar șabloanele pentru fani.' }] }
  }
  const value: StudioSettings = { dailyQuota: input.dailyQuota, fanTemplates: ids }
  store.fanStudio.set(SETTINGS_KEY, { kind: 'settings', value })
  return { ok: true, value }
}

const usedToday = (store: Store, fanId: string, now: Date): number => {
  const r = store.fanStudio.get(quotaKey(fanId, bucharestDay(now)))
  return r?.kind === 'quota' ? r.value.count : 0
}

export const quotaLeft = (store: Store, fanId: string, now: Date): number => Math.max(0, readSettings(store).dailyQuota - usedToday(store, fanId, now))

/** Counts one render (browser renders too, so the number means the same when a GPU template arrives). Returns what is left. */
export function recordRender(store: Store, fanId: string, templateId: TemplateId, now: Date): Result<number> {
  if (!isTemplateId(templateId) || TEMPLATES[templateId].audience !== 'fan') return { ok: false, errors: [{ code: 'TEMPLATE_NOT_ALLOWED', message: 'Șablonul acesta nu e pentru fani.' }] }
  if (quotaLeft(store, fanId, now) <= 0) return { ok: false, errors: [{ code: 'QUOTA_EXHAUSTED', message: 'Ai folosit toate clipurile de azi. Revino mâine.' }] }
  const day = bucharestDay(now)
  const count = usedToday(store, fanId, now) + 1
  store.fanStudio.set(quotaKey(fanId, day), { kind: 'quota', value: { fanId, day, count } })
  return { ok: true, value: quotaLeft(store, fanId, now) }
}
