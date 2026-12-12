import { expect, it } from 'vitest'
import { GET } from '../../src/app/studio/creatie/examples/[...asset]/route'

const get = (...asset: string[]) =>
  GET(new Request('https://localhost/studio/creatie/examples/test?private=yes'), { params: Promise.resolve({ asset }) })

it('redirects gallery previews to the pinned source without query or referrer', async () => {
  const response = await get('camera-copy', 'card.mp4')
  expect(response.status).toBe(307)
  expect(response.headers.get('Location')).toBe('https://raw.githubusercontent.com/neuregex/freefield/b9540bc7e65c17efa1d3a0a68fc931fd544e5ccb/web/examples/camera-copy/card.mp4')
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
})

it('rejects unknown and malformed asset paths', async () => {
  for (const path of [['..', 'LICENSE'], ['camera-copy/card.mp4'], ['other', 'card.mp4']]) {
    expect((await get(...path)).status).toBe(404)
  }
})
