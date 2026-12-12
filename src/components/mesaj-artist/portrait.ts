/**
 * The portrait as it leaves the browser: drawn on a canvas no larger than 1280 px on its long side and packed as a JPEG, all in the browser. Shared by the
 * artist's page and the selfie of the pitch remote, which send it to the same route.
 */

/** The longest side of the portrait that leaves the browser, and how it is packed: small enough to stay far under the limit of a request. */
const PORTRAIT_SIDE = 1280
const PORTRAIT_QUALITY = 0.86

export interface Shrunk {
  blob: Blob
  url: string
  w: number
  h: number
}

/** Draws the chosen picture on a canvas no larger than 1280 px on its long side and packs it as a JPEG. Everything happens in the browser. */
export async function shrink(file: File): Promise<Shrunk | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, PORTRAIT_SIDE / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', PORTRAIT_QUALITY))
    return blob ? { blob, url: URL.createObjectURL(blob), w, h } : null
  } catch {
    return null
  }
}

