import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createFileStore } from '../../src/domain/file-store'
import { append, list } from '../../src/domain/journal'
import { addRule } from '../../src/domain/spine/rules'

const tmp = () => join(mkdtempSync(join(tmpdir(), 'scena-')), 'store.json')

describe('file store', () => {
  it('round trip: datele și jurnalul rămân după redeschidere', async () => {
    const path = tmp()
    const a = createFileStore(path)
    addRule(a, { key: 'k', statement: 's', value: '1', valid_from: null, valid_to: null, document: 'd', source_sentence: 'x', confirmed_by: null })
    a.coupons.set('ABC', 'fan:1')
    append(a, { type: 't', actor: null, subject: 's', data: { n: 1 }, synthetic: true }, new Date('2026-12-01T10:00:00Z'))
    await Promise.resolve() // the file is written once at the end of the tick
    const b = createFileStore(path)
    expect(b.rules.size).toBe(1)
    expect(b.coupons.get('ABC')).toBe('fan:1')
    expect(list(b)).toHaveLength(1)
    expect(list(b)[0].data).toEqual({ n: 1 })
    b.rules.delete([...b.rules.values()][0].id)
    await Promise.resolve()
    expect(createFileStore(path).rules.size).toBe(0)
  })

  it('fișier corupt: cade pe un magazin gol fără excepție', async () => {
    const path = tmp()
    writeFileSync(path, '{ nu e json')
    const s = createFileStore(path)
    expect(s.products.size).toBe(0)
    expect(list(s)).toHaveLength(0)
    s.coupons.set('X', 'y')
    await Promise.resolve()
    expect(createFileStore(path).coupons.get('X')).toBe('y')
  })

  it('fișier lipsă: magazin gol', () => {
    expect(createFileStore(tmp()).rules.size).toBe(0)
  })
})
