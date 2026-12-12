import { DICT, type Key, type TFn } from './index'

/**
 * A rule key as a person reads it: `checkin.fee` is „Taxă: check-in”, `age` is „Vârsta minimă”. The key itself is `topic.kind` (or the kind alone),
 * written by the extractor; a key whose topic or kind has no name here is shown as it is.
 */
export function ruleName(t: TFn, key: string): string {
  const parts = key.split('.')
  const kind = `rule.kind.${parts[parts.length - 1]}`
  const topic = `rule.topic.${parts.slice(0, -1).join('.')}`
  if (!(kind in DICT.ro)) return key
  if (parts.length === 1) return parts[0] === 'age' ? t(kind as Key) : key
  return topic in DICT.ro ? t(kind as Key, { topic: t(topic as Key) }) : key
}
