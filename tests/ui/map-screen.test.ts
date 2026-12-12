import { describe, expect, it } from 'vitest'
import { escapeAction, foldsOnFull, mapKey, panDirOf, readScreen, takesKeys, wheelStep, wheelZooms, withScreen, type TargetLike } from '../../src/components/control/map-screen'

const el = (tagName: string, extra: Partial<TargetLike> & { inside?: string } = {}): TargetLike => ({ tagName, isContentEditable: false, closest: (sel: string) => (extra.inside && sel.includes(extra.inside) ? {} : null), ...extra })
const press = (key: string, ctx: { target?: TargetLike | null; full?: boolean; focused?: boolean } = {}, mods: Record<string, boolean> = {}) => mapKey({ key, ...mods }, { target: ctx.target ?? el('BODY'), full: ctx.full ?? false, focused: ctx.focused ?? false })

describe('full screen in the address', () => {
  it('reads ?ecran=complet and nothing else', () => {
    expect(readScreen('?ecran=complet')).toBe(true)
    expect(readScreen('zona=x&ecran=complet&t=2026')).toBe(true)
    expect(readScreen('')).toBe(false)
    expect(readScreen('?ecran=1')).toBe(false)
    expect(readScreen('?ecran=')).toBe(false)
  })
  it('sets and clears it and keeps every other parameter (the level, the cursor, the post)', () => {
    expect(withScreen('zona=zona%3Acamping&loc=bar-3&t=2026-07-12T19%3A00%3A00.000Z&ca=F74', true)).toBe('zona=zona%3Acamping&loc=bar-3&t=2026-07-12T19%3A00%3A00.000Z&ca=F74&ecran=complet')
    expect(withScreen('zona=a&ecran=complet&loc=b', false)).toBe('zona=a&loc=b')
    expect(withScreen('', true)).toBe('ecran=complet')
    expect(withScreen('ecran=complet', false)).toBe('')
  })
  it('setting it twice writes it once', () => {
    expect(withScreen(withScreen('a=1', true), true)).toBe('a=1&ecran=complet')
  })
})

describe('the map keys', () => {
  it('arrows and W A S D pan, + and - zoom, F toggles the full screen', () => {
    const f = { focused: true }
    expect(press('ArrowLeft', f)).toEqual({ kind: 'pan', dir: 'left' })
    expect(press('ArrowRight', f)).toEqual({ kind: 'pan', dir: 'right' })
    expect(press('ArrowUp', f)).toEqual({ kind: 'pan', dir: 'up' })
    expect(press('ArrowDown', f)).toEqual({ kind: 'pan', dir: 'down' })
    expect(press('a', f)).toEqual({ kind: 'pan', dir: 'left' })
    expect(press('D', f)).toEqual({ kind: 'pan', dir: 'right' })
    expect(press('w', f)).toEqual({ kind: 'pan', dir: 'up' })
    expect(press('S', f)).toEqual({ kind: 'pan', dir: 'down' })
    expect(press('+', f)).toEqual({ kind: 'zoom', dir: 1 })
    expect(press('=', f)).toEqual({ kind: 'zoom', dir: 1 })
    expect(press('-', f)).toEqual({ kind: 'zoom', dir: -1 })
    expect(press('f', f)).toEqual({ kind: 'full' })
    expect(press('F', f)).toEqual({ kind: 'full' })
  })
  it('movement needs the map to have the focus or to be in full screen, so the arrows still scroll the page', () => {
    expect(press('ArrowDown')).toBeNull()
    expect(press('w')).toBeNull()
    expect(press('+')).toBeNull()
    expect(press('ArrowDown', { full: true })).toEqual({ kind: 'pan', dir: 'down' })
    expect(press('-', { focused: true })).toEqual({ kind: 'zoom', dir: -1 })
  })
  it('F works from anywhere that is not a field or a dialog', () => {
    expect(press('f')).toEqual({ kind: 'full' })
  })
  it('no key is taken in a text field, the QM input, a select, an editable area', () => {
    const typing = [el('INPUT'), el('TEXTAREA'), el('SELECT'), el('DIV', { isContentEditable: true })]
    for (const target of typing) for (const key of ['ArrowLeft', 'a', 'w', '+', '-', 'f']) expect(press(key, { target, full: true, focused: true }), `${target.tagName} ${key}`).toBeNull()
  })
  it('no key is taken inside a dialog, a menu, a slider or a list: they have their own arrows', () => {
    for (const inside of ['[role="dialog"]', '[role="menu"]', '[role="slider"]', '[role="listbox"]', '[aria-modal="true"]']) {
      const target = el('BUTTON', { inside })
      for (const key of ['ArrowUp', 's', 'f']) expect(press(key, { target, full: true, focused: true }), `${inside} ${key}`).toBeNull()
    }
  })
  it('a key with ctrl, cmd or alt belongs to the browser (cmd and + is its zoom)', () => {
    for (const m of ['ctrlKey', 'metaKey', 'altKey']) {
      expect(press('+', { focused: true }, { [m]: true })).toBeNull()
      expect(press('f', { focused: true }, { [m]: true })).toBeNull()
    }
  })
  it('a key someone already took (the tour keeps the left and right arrows) is not taken twice', () => {
    expect(mapKey({ key: 'ArrowLeft', defaultPrevented: true }, { target: el('BODY'), full: true, focused: true })).toBeNull()
  })
  it('other keys are not the map’s, and an unknown target is not a field', () => {
    expect(press('Enter', { focused: true })).toBeNull()
    expect(press(' ', { focused: true })).toBeNull()
    expect(press('Escape', { focused: true })).toBeNull()
    expect(takesKeys(null)).toBe(false)
    expect(takesKeys({})).toBe(false)
  })
})

describe('letting go', () => {
  it('the release of a key names its direction in any case and any context', () => {
    expect(panDirOf('ArrowUp')).toBe('up')
    expect(panDirOf('A')).toBe('left')
    expect(panDirOf('d')).toBe('right')
    expect(panDirOf('S')).toBe('down')
    expect(panDirOf('f')).toBeNull()
    expect(panDirOf('Enter')).toBeNull()
  })
})

describe('the wheel', () => {
  it('a plain wheel zooms only with the focus or in full screen; otherwise the page scrolls', () => {
    expect(wheelZooms({ ctrl: false, meta: false, focused: false, full: false })).toBe(false)
    expect(wheelZooms({ ctrl: false, meta: false, focused: true, full: false })).toBe(true)
    expect(wheelZooms({ ctrl: false, meta: false, focused: false, full: true })).toBe(true)
  })
  it('ctrl or cmd and the wheel (a trackpad pinch) always zoom', () => {
    expect(wheelZooms({ ctrl: true, meta: false, focused: false, full: false })).toBe(true)
    expect(wheelZooms({ ctrl: false, meta: true, focused: false, full: false })).toBe(true)
  })
})

describe('Escape', () => {
  it('in full screen it leaves the full screen and does not also go up a level', () => {
    expect(escapeAction({ full: true, level: true })).toBe('exit-full')
    expect(escapeAction({ full: true, level: false })).toBe('exit-full')
  })
  it('out of full screen it goes one level up, when there is a level', () => {
    expect(escapeAction({ full: false, level: true })).toBe('up')
    expect(escapeAction({ full: false, level: false })).toBe('none')
  })
})

describe('how far one wheel notch zooms the 3D map', () => {
  const factor = (deltaY: number, firm: boolean): number => Math.exp(wheelStep(deltaY, firm))
  it('a plain notch moves the camera 10 to 12 percent, in and out', () => {
    for (const notch of [100, 120, 40, 53]) {
      expect(factor(notch, false) - 1, `out ${notch}`).toBeGreaterThanOrEqual(0.1)
      expect(factor(notch, false) - 1, `out ${notch}`).toBeLessThanOrEqual(0.12)
      expect(1 - factor(-notch, false), `in ${notch}`).toBeGreaterThanOrEqual(0.1)
      expect(1 - factor(-notch, false), `in ${notch}`).toBeLessThanOrEqual(0.12)
    }
  })
  it('a smaller delta (a slow trackpad scroll) moves less, and one event never counts for more than a notch', () => {
    expect(Math.abs(wheelStep(8, false))).toBeLessThan(Math.abs(wheelStep(40, false)))
    expect(wheelStep(5000, false)).toBe(wheelStep(40, false))
    expect(wheelStep(-5000, false)).toBe(-wheelStep(40, false))
  })
  it('a pinch (ctrl and a small delta) stays smooth: a few percent an event, in proportion to the gesture', () => {
    expect(factor(2, true) - 1).toBeLessThan(0.03)
    expect(factor(-2, true)).toBeCloseTo(1 / factor(2, true), 10)
    expect(Math.abs(wheelStep(4, true))).toBeCloseTo(2 * Math.abs(wheelStep(2, true)), 10)
  })
})

describe('the numbers and the right panel on a short window in full screen', () => {
  it('start folded under 800 px of height, whether the full screen came from the button or from the address', () => {
    expect(foldsOnFull(720)).toBe(true)
    expect(foldsOnFull(799)).toBe(true)
    expect(foldsOnFull(800)).toBe(false)
    expect(foldsOnFull(900)).toBe(false)
  })
})
