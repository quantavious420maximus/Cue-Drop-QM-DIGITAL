import { Color } from 'three'

/** A colour that glows: values above 1 pass the bloom threshold. */
export const glow = (hex: string, k = 1.5): Color => new Color(hex).multiplyScalar(k)

/** The dusk the map is lit by: a warm low sun, green lawns, sand where people walk. (The name is kept: the scene was first a night one.) */
export const NIGHT = { sky: '#9cc7e8', fog: '#d6e6f2', ground: '#cbd6b6', surround: '#cfd9bb', sand: '#eee3c9', sandDark: '#cfc19f' } as const
export const WARM = '#ffc27a'
export const AMBER = '#ffb84a'
export const COOL = '#8fd3ff'
export const MINT = '#7be0c0'
export const DECK = '#e3e7ee'
export const METAL = '#b6bfcb'
export const DARK = '#414a58'
export const WOOD = '#c9ad94'

/** The colour of a department's person: the same hue everywhere (as on the flat map). */
export const personColor = (hue: number, k = 1): Color => new Color().setHSL((hue % 360) / 360, 0.78, 0.62).multiplyScalar(k)
