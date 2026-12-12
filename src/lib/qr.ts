import QRCode from 'qrcode'

/** A QR code as an inline SVG string, drawn on the server. Dark on white, so a camera reads it on the projector. */
export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#04121a', light: '#ffffff' } })
}
