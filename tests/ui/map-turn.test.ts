import { describe, expect, it } from 'vitest'
import { mapKey, turnDirOf, type TargetLike } from '../../src/components/control/map-screen'
import { LIMITS, TILT_SPEED, TURN_SPEED, turnStep } from '../../src/components/harta3d/camera'

const body: TargetLike = { tagName: 'BODY', isContentEditable: false, closest: () => null }
const press = (key: string, mods: { shiftKey?: boolean; altKey?: boolean } = {}, focused = true) => mapKey({ key, ...mods }, { target: body, full: false, focused })
const none = { left: false, right: false, up: false, down: false }

describe('turning the map without a mouse', () => {
  it('Q and E turn it, in any case', () => {
    expect(press('q')).toEqual({ kind: 'turn', dir: 'left' })
    expect(press('E')).toEqual({ kind: 'turn', dir: 'right' })
  })
  it('shift with the arrows turns and tilts it; without shift the arrows still move it', () => {
    expect(press('ArrowLeft', { shiftKey: true })).toEqual({ kind: 'turn', dir: 'left' })
    expect(press('ArrowRight', { shiftKey: true })).toEqual({ kind: 'turn', dir: 'right' })
    expect(press('ArrowUp', { shiftKey: true })).toEqual({ kind: 'turn', dir: 'up' })
    expect(press('ArrowDown', { shiftKey: true })).toEqual({ kind: 'turn', dir: 'down' })
    expect(press('ArrowLeft')).toEqual({ kind: 'pan', dir: 'left' })
    // a capital letter typed with shift is still a move, not a turn
    expect(press('D', { shiftKey: true })).toEqual({ kind: 'pan', dir: 'right' })
  })
  it('the map takes no turn key without the focus, nor with option', () => {
    expect(press('q', {}, false)).toBeNull()
    expect(press('ArrowLeft', { shiftKey: true }, false)).toBeNull()
    expect(press('e', { altKey: true })).toBeNull()
  })
  it('a released key lets go of its turn', () => {
    expect(turnDirOf('Q')).toBe('left')
    expect(turnDirOf('e')).toBe('right')
    expect(turnDirOf('ArrowUp')).toBe('up')
    expect(turnDirOf('w')).toBeNull()
  })
  it('one frame of a held turn moves the angles at their speed; opposite turns cancel; a long frame counts as a short one', () => {
    expect(turnStep({ ...none, left: true }, 0.05)).toEqual({ azimuth: TURN_SPEED * 0.05, polar: 0 })
    expect(turnStep({ ...none, right: true }, 0.05).azimuth).toBeCloseTo(-TURN_SPEED * 0.05)
    expect(turnStep({ ...none, down: true }, 0.05).polar).toBeCloseTo(TILT_SPEED * 0.05)
    expect(turnStep({ ...none, up: true }, 0.05).polar).toBeCloseTo(-TILT_SPEED * 0.05)
    expect(turnStep({ ...none, left: true, right: true }, 0.05).azimuth).toBe(0)
    expect(turnStep({ ...none, left: true }, 2).azimuth).toBeCloseTo(TURN_SPEED * 0.1)
  })
  it('the tilt reaches almost straight down and almost level with the ground', () => {
    expect(LIMITS.minPolar).toBeLessThan(0.15)
    expect(LIMITS.maxPolar).toBeGreaterThan(1.35)
    expect(LIMITS.maxPolar).toBeLessThan(Math.PI / 2)
  })
})
