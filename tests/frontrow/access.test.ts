import { describe, expect, it } from 'vitest'
import { may, maySeeSubmissionOf, mayViewArtist, type Action } from '../../src/domain/frontrow/access'
import type { Actor } from '../../src/domain/frontrow/state'

const membru: Actor = { role: 'membru', fanId: 'f-1' }
const artist: Actor = { role: 'artist', artistId: 'a-1' }
const org: Actor = { role: 'organizator' }

const MATRIX: Record<Action, { anon: boolean; membru: boolean; artist: boolean; organizator: boolean }> = {
  'mission.view': { anon: true, membru: true, artist: true, organizator: true },
  'submission.create': { anon: false, membru: true, artist: false, organizator: false },
  'dashboard.view': { anon: false, membru: true, artist: false, organizator: false },
  'queue.view': { anon: false, membru: false, artist: false, organizator: true },
  'submission.decide': { anon: false, membru: false, artist: false, organizator: true },
  'results.view': { anon: false, membru: false, artist: false, organizator: true },
  'views.sync': { anon: false, membru: false, artist: false, organizator: true },
  'mission.create': { anon: false, membru: false, artist: false, organizator: true },
  'mission.close': { anon: false, membru: false, artist: false, organizator: true },
  'mission.review': { anon: false, membru: false, artist: false, organizator: true },
  'mission.propose': { anon: false, membru: false, artist: true, organizator: false },
  'artist.view': { anon: false, membru: false, artist: true, organizator: true },
  'feed.view': { anon: true, membru: true, artist: true, organizator: true },
  'feed.reply': { anon: false, membru: true, artist: false, organizator: false },
  'feed.link': { anon: false, membru: true, artist: false, organizator: false },
  'feedpost.create': { anon: false, membru: false, artist: false, organizator: true },
  'board.view': { anon: true, membru: true, artist: true, organizator: true },
  'bonus.grant': { anon: false, membru: false, artist: false, organizator: true },
  'shop.view': { anon: true, membru: true, artist: true, organizator: true },
  'reward.request': { anon: false, membru: true, artist: false, organizator: false },
  'reward.decide': { anon: false, membru: false, artist: false, organizator: true },
}

describe('who may do what', () => {
  for (const [action, expected] of Object.entries(MATRIX) as [Action, (typeof MATRIX)[Action]][]) {
    it(`${action}`, () => {
      expect(may(null, action)).toBe(expected.anon)
      expect(may(membru, action)).toBe(expected.membru)
      expect(may(artist, action)).toBe(expected.artist)
      expect(may(org, action)).toBe(expected.organizator)
    })
  }

  it('covers every action of the type', () => {
    expect(Object.keys(MATRIX)).toHaveLength(21)
  })

  it('lets a member see only their own submissions, the organiser all, an artist none through this door', () => {
    expect(maySeeSubmissionOf(membru, 'f-1')).toBe(true)
    expect(maySeeSubmissionOf(membru, 'f-2')).toBe(false)
    expect(maySeeSubmissionOf(org, 'f-2')).toBe(true)
    expect(maySeeSubmissionOf(artist, 'f-1')).toBe(false)
    expect(maySeeSubmissionOf(null, 'f-1')).toBe(false)
  })

  it('lets an artist into their own act only, and the organiser into every act', () => {
    expect(mayViewArtist(artist, 'a-1')).toBe(true)
    expect(mayViewArtist(artist, 'a-2')).toBe(false)
    expect(mayViewArtist({ role: 'artist' }, 'a-1')).toBe(false)
    expect(mayViewArtist(org, 'a-2')).toBe(true)
    expect(mayViewArtist(membru, 'a-1')).toBe(false)
    expect(mayViewArtist(null, 'a-1')).toBe(false)
  })
})
