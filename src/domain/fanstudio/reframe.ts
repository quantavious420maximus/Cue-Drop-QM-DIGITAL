export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2)

/**
 * The 9:16 window cut out of a frame. `focusX` (0 to 1) says where the centre of the window sits across a wide frame; the window always
 * stays inside the frame. A frame narrower than 9:16 keeps its width and is cut at the top and bottom, centred.
 */
export function cropWindow(src: { w: number; h: number }, focusX: number): Rect {
  const target = 9 / 16
  if (src.w / src.h > target) {
    const w = Math.min(src.w, even(src.h * target))
    const centre = Math.min(1, Math.max(0, Number.isFinite(focusX) ? focusX : 0.5)) * src.w
    const x = Math.round(Math.min(src.w - w, Math.max(0, centre - w / 2)))
    return { x, y: 0, w, h: src.h }
  }
  const h = Math.min(src.h, even(src.w / target))
  return { x: 0, y: Math.round((src.h - h) / 2), w: src.w, h }
}
