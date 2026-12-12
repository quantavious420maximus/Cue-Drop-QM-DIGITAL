import { describe, expect, it } from 'vitest'
import { cropWindow } from '../../src/domain/fanstudio/reframe'

describe('fereastra verticală', () => {
  it('1920×1080 la mijloc: 608 lățime, pe centru', () => {
    expect(cropWindow({ w: 1920, h: 1080 }, 0.5)).toEqual({ x: 656, y: 0, w: 608, h: 1080 })
  })
  it('marginile se opresc în cadru', () => {
    expect(cropWindow({ w: 1920, h: 1080 }, 0)).toEqual({ x: 0, y: 0, w: 608, h: 1080 })
    expect(cropWindow({ w: 1920, h: 1080 }, 1)).toEqual({ x: 1312, y: 0, w: 608, h: 1080 })
    expect(cropWindow({ w: 1920, h: 1080 }, -3)).toEqual({ x: 0, y: 0, w: 608, h: 1080 })
  })
  it('un video deja vertical rămâne întreg', () => {
    expect(cropWindow({ w: 1080, h: 1920 }, 0.3)).toEqual({ x: 0, y: 0, w: 1080, h: 1920 })
  })
  it('un video mai îngust decât 9:16 se taie sus și jos', () => {
    expect(cropWindow({ w: 900, h: 2000 }, 0.5)).toEqual({ x: 0, y: 200, w: 900, h: 1600 })
  })
})
