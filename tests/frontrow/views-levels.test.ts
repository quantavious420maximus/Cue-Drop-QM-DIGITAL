import { describe, expect, it } from 'vitest'
import { LEVELS, POINTS } from '../../src/domain/frontrow/config'
import { levelOf, progressToNext } from '../../src/domain/frontrow/levels'
import { modelViews, viewsToPoints } from '../../src/domain/frontrow/views'
import { later, NOW } from './helpers'

describe('views to points', () => {
  it('gives the configured points for each full thousand', () => {
    expect(viewsToPoints(0)).toBe(0)
    expect(viewsToPoints(999)).toBe(0)
    expect(viewsToPoints(1000)).toBe(10)
    expect(viewsToPoints(2999)).toBe(20)
    expect(viewsToPoints(12_000)).toBe(120)
  })

  it('stops at the cap of one post', () => {
    expect(viewsToPoints(20_000)).toBe(POINTS.viewsCapPerPost)
    expect(viewsToPoints(5_000_000)).toBe(POINTS.viewsCapPerPost)
  })

  it('follows a config the label changed', () => {
    expect(viewsToPoints(5_000, { viewsPerThousand: 4, viewsCapPerPost: 15 })).toBe(15)
    expect(viewsToPoints(2_000, { viewsPerThousand: 4, viewsCapPerPost: 15 })).toBe(8)
  })

  it('ignores nonsense input', () => {
    expect(viewsToPoints(-5)).toBe(0)
    expect(viewsToPoints(Number.NaN)).toBe(0)
  })
})

describe('model views', () => {
  it('is the same number for the same post and moment, and never goes down', () => {
    const a = modelViews('s-1', NOW, later(10))
    expect(modelViews('s-1', NOW, later(10))).toBe(a)
    expect(modelViews('s-1', NOW, later(100))).toBeGreaterThanOrEqual(a)
    expect(modelViews('s-1', NOW, NOW)).toBe(0)
    expect(modelViews('s-1', later(5), NOW)).toBe(0)
  })
})

describe('levels', () => {
  it('moves up at the thresholds of the config', () => {
    expect(levelOf(0)).toBe('fan')
    expect(levelOf(LEVELS.superfanAt - 1)).toBe('fan')
    expect(levelOf(LEVELS.superfanAt)).toBe('superfan')
    expect(levelOf(LEVELS.crewAt - 1)).toBe('superfan')
    expect(levelOf(LEVELS.crewAt)).toBe('crew')
    expect(levelOf(1, { superfanAt: 1, crewAt: 2 })).toBe('superfan')
  })

  it('says how many points are missing for the next level', () => {
    expect(progressToNext(0)).toEqual({ level: 'fan', next: 'superfan', pointsToNext: 1000, ratio: 0 })
    expect(progressToNext(250)).toMatchObject({ level: 'fan', next: 'superfan', pointsToNext: 750, ratio: 0.25 })
    expect(progressToNext(1000)).toMatchObject({ level: 'superfan', next: 'crew', pointsToNext: 4000, ratio: 0 })
    expect(progressToNext(3000)).toMatchObject({ pointsToNext: 2000, ratio: 0.5 })
  })

  it('has nothing left to climb at the top', () => {
    expect(progressToNext(9000)).toEqual({ level: 'crew', next: null, pointsToNext: 0, ratio: 1 })
  })
})
