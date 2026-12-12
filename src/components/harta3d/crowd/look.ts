import { Color } from 'three'

/** Clothes of the crowd: muted, so a mass of people reads as a texture on the ground and never as confetti. */
export const CLOTHES = ['#d8cfc2', '#b9c6d4', '#c9b8b0', '#a9b8a2', '#e2d3a8', '#9fb0c9', '#cdbfd0', '#8f9aa6', '#e0c2b4', '#b4a99a', '#c4d3d0', '#d9d2dc', '#c7a98f', '#9bb7a7', '#d8b9c3', '#a3a8c9', '#cdd1a5', '#b8b0a0'] as const
export const SKIN = ['#f1d3bd', '#e0b999', '#c99772', '#a8754f', '#7c523a'] as const
export const TROUSERS = '#5d6674'

const tmp = new Color()
/** Linear rgb of a hex colour, as three would use it in a shader. */
export const linear = (hex: string): [number, number, number] => {
  tmp.set(hex)
  return [tmp.r, tmp.g, tmp.b]
}

/** A few saturated accents among the muted clothes: coral, teal, mustard, royal blue, magenta, leaf green. */
export const ACCENTS = ['#e0604f', '#2fa6a0', '#e2a72e', '#3a62c9', '#c2478f', '#5fae4e'] as const
