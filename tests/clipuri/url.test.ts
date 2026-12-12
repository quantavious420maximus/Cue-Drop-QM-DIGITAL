import { describe, expect, it } from 'vitest'
import { parseClipUrl } from '../../src/domain/clipuri/url'

describe('parseClipUrl', () => {
  it('YouTube: watch, youtu.be, shorts, live', () => {
    for (const u of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ?t=3',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ',
      'https://m.youtube.com/live/dQw4w9WgXcQ',
    ]) {
      expect(parseClipUrl(u)).toEqual({ platform: 'youtube', external_id: 'dQw4w9WgXcQ' })
    }
  })
  it('TikTok: video pe contul cuiva', () => {
    expect(parseClipUrl('https://www.tiktok.com/@ana.pop/video/7312345678901234567?lang=ro')).toEqual({ platform: 'tiktok', external_id: '7312345678901234567' })
  })
  it('Instagram: reel, post, tv', () => {
    expect(parseClipUrl('https://www.instagram.com/reel/C8aBcD_eFgH/')).toEqual({ platform: 'instagram', external_id: 'C8aBcD_eFgH' })
    expect(parseClipUrl('https://instagram.com/p/C8aBcD_eFgH')).toEqual({ platform: 'instagram', external_id: 'C8aBcD_eFgH' })
    expect(parseClipUrl('https://www.instagram.com/tv/C8aBcD_eFgH/')?.platform).toBe('instagram')
  })
  it('altceva dă null', () => {
    for (const u of ['', 'nu e link', 'https://example.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=scurt', 'https://www.tiktok.com/@ana', 'https://vm.tiktok.com/ZMabc/', 'https://evil.test/?u=youtube.com/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)']) {
      expect(parseClipUrl(u)).toBeNull()
    }
  })
})
