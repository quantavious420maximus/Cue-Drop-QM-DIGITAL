import examples from '../../../../../lib/freefield-examples.json'

// The local files in public/ take precedence. Only missing examples from the
// bundled catalog may redirect, never arbitrary paths or request parameters.
const allowed = new Set(examples)
const base = 'https://raw.githubusercontent.com/neuregex/freefield/b9540bc7e65c17efa1d3a0a68fc931fd544e5ccb/web/examples/'

export async function GET(_request: Request, { params }: { params: Promise<{ asset: string[] }> }) {
  const { asset } = await params
  if (asset.some(part => part.includes('/')) || !allowed.has(asset.join('/'))) {
    return new Response(null, { status: 404 })
  }
  return new Response(null, {
    status: 307,
    headers: {
      Location: base + asset.map(encodeURIComponent).join('/'),
      'Referrer-Policy': 'no-referrer',
    },
  })
}
