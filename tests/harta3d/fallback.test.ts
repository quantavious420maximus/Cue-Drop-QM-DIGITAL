import { describe, expect, it, vi } from 'vitest'
import { watchContext } from '../../src/components/harta3d/context-loss'
import { decideMapMode, isSoftwareRenderer, parseChoice, type ModeInput } from '../../src/components/harta3d/fallback'

const base: ModeInput = { webgl: true, reducedMotion: false, choice: null, canvasError: false }
const mode = (o: Partial<ModeInput>) => decideMapMode({ ...base, ...o })

describe('decideMapMode', () => {
  it('shows 3D, animated, when everything is fine', () => {
    expect(mode({})).toEqual({ mode: '3d', reason: null, animate: true, offer3d: false })
  })
  it('shows the flat map until the browser has been asked', () => {
    expect(mode({ webgl: null })).toMatchObject({ mode: 'flat', reason: 'pending' })
  })
  it('falls back without WebGL, and does not offer 3D then, even when asked for', () => {
    expect(mode({ webgl: false, choice: '3d' })).toMatchObject({ mode: 'flat', reason: 'no-webgl', offer3d: false })
  })
  it('falls back when the canvas fails, whatever was chosen', () => {
    expect(mode({ canvasError: true, choice: '3d' })).toMatchObject({ mode: 'flat', reason: 'canvas-error', offer3d: true })
  })
  it('respects the choice of the flat map and offers 3D', () => {
    expect(mode({ choice: 'plat' })).toMatchObject({ mode: 'flat', reason: 'user', offer3d: true })
  })
  it('reduced motion gives the flat map and an offer; accepting it gives 3D without animation', () => {
    expect(mode({ reducedMotion: true })).toMatchObject({ mode: 'flat', reason: 'reduced-motion', offer3d: true })
    expect(mode({ reducedMotion: true, choice: '3d' })).toEqual({ mode: '3d', reason: null, animate: false, offer3d: false })
    expect(mode({ reducedMotion: true, choice: 'plat' })).toMatchObject({ mode: 'flat', reason: 'user' })
  })
  it('reads only the two known choices', () => {
    expect(parseChoice('3d')).toBe('3d')
    expect(parseChoice('plat')).toBe('plat')
    expect(parseChoice('altceva')).toBeNull()
    expect(parseChoice(null)).toBeNull()
  })
})

describe('isSoftwareRenderer', () => {
  it('knows the software renderers by name and takes a graphics chip, or no name at all, for what it is', () => {
    for (const name of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Microsoft Basic Render Driver', 'Apple Software Renderer']) expect(isSoftwareRenderer(name), name).toBe(true)
    for (const name of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Mali-G78', '']) expect(isSoftwareRenderer(name), name).toBe(false)
  })
})

it('ignores context loss after switching to flat and cancels pending fallback', () => {
  vi.useFakeTimers()
  try {
    const canvas = new EventTarget()
    const changed = vi.fn()
    const failed = vi.fn()
    const stop = watchContext(canvas, changed, failed)
    canvas.dispatchEvent(new Event('webglcontextlost'))
    stop()
    canvas.dispatchEvent(new Event('webglcontextlost'))
    vi.advanceTimersByTime(5000)
    expect(changed).toHaveBeenCalledTimes(1)
    expect(failed).not.toHaveBeenCalled()
    const release = watchContext(canvas, changed, failed)
    canvas.dispatchEvent(new Event('webglcontextlost'))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    vi.advanceTimersByTime(5000)
    expect(failed).not.toHaveBeenCalled()
    canvas.dispatchEvent(new Event('webglcontextlost'))
    vi.advanceTimersByTime(4000)
    expect(failed).toHaveBeenCalledTimes(1)
    release()
  } finally {
    vi.useRealTimers()
  }
})
