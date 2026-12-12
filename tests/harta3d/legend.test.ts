import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Legend } from '../../src/components/harta3d/legend'
import { KIND_LABEL, WORK_POINT_KINDS } from '../../src/domain/structura/types'

describe('Legend', () => {
  it('names every kind of place once, with a shape, and the people', () => {
    const html = renderToStaticMarkup(createElement(Legend))
    for (const kind of WORK_POINT_KINDS) expect(html).toContain(KIND_LABEL[kind])
    expect(html.match(/<svg/g)?.length).toBe(WORK_POINT_KINDS.length + 1)
    expect(html).toContain('om de tură')
    expect(html).not.toMatch(/[\u2013\u2014]/)
  })
})
