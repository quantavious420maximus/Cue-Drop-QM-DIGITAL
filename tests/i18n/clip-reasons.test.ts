import { describe, expect, it } from 'vitest'
import { HELD_TEXT, reasonText } from '../../src/domain/clipuri/leaderboard'
import type { Campaign } from '../../src/domain/clipuri/types'
import { tr } from '../../src/lib/i18n/glossary-pages'

const campaign = { rules: { hashtags: ['scena', 'frontrow'], min_views_per_clip: 12000 } } as unknown as Campaign
const REASONS = ['MISSING_HASHTAG', 'OUTSIDE_WINDOW', 'PLATFORM_NOT_ALLOWED', 'ACCOUNT_NOT_VERIFIED', 'BELOW_MIN_VIEWS', 'FLAGGED', 'REMOVED_BY_MODERATOR'] as const

describe('motivele pentru care un clip nu e numărat, în engleză', () => {
  it('fiecare motiv scris de domeniu are engleză, fără diacritice', () => {
    const said = [...REASONS.map((r) => reasonText(r, campaign)), reasonText('BELOW_MIN_VIEWS', campaign, true), HELD_TEXT]
    for (const ro of said) {
      const en = tr('en', ro)
      expect(en, ro).not.toBe(ro)
      expect(en, ro).not.toMatch(/[ăâîșțĂÂÎȘȚ—–]/)
      expect(tr('ro', ro)).toBe(ro)
    }
  })
  it('hashtagurile și pragul rămân cele ale campaniei', () => {
    expect(tr('en', reasonText('MISSING_HASHTAG', campaign))).toBe('A required hashtag is missing. The campaign asks for #scena and #frontrow.')
    expect(tr('en', reasonText('BELOW_MIN_VIEWS', campaign))).toBe('Below the threshold of 12,000 views.')
  })
})
