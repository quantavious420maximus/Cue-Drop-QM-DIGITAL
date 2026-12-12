import type { TemplateId } from './types'

/** Words that lead to each template, in Romanian and English, without diacritics. The first template with a hit wins. */
const WORDS: Record<TemplateId, readonly string[]> = {
  'mesaj-artist': ['mesaj', 'artist', 'message', 'avatar'],
  vertical: ['vertical', 'orizontal', 'horizontal', 'tiktok', 'reels', 'portret', 'portrait', '9:16'],
  'clip-campanie': ['campanie', 'campaign', 'oficial', 'official', 'material'],
  'montaj-ritm': ['montaj', 'ritm', 'beat', 'edit', 'muzica', 'music', 'piesa', 'track'],
}
const ORDER: readonly TemplateId[] = ['mesaj-artist', 'vertical', 'clip-campanie', 'montaj-ritm']

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The template a free sentence asks for, among those the person may use; null when none matches. */
export function matchTemplate(query: string, allowed: readonly TemplateId[]): TemplateId | null {
  const words = plain(query).split(/[^a-z0-9:]+/).filter(Boolean)
  if (words.length === 0) return null
  for (const id of ORDER) if (allowed.includes(id) && WORDS[id].some((w) => words.includes(w))) return id
  return null
}
