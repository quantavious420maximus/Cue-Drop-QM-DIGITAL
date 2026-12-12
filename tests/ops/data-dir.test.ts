import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dataDir } from '../../src/twin/context'

describe('the folder of the file store (plan B keeps its own copy)', () => {
  it('is .data of the working folder unless SCENA_DATA_DIR names another', () => {
    expect(dataDir({})).toBe(join(process.cwd(), '.data'))
    expect(dataDir({ SCENA_DATA_DIR: '' })).toBe(join(process.cwd(), '.data'))
    expect(dataDir({ SCENA_DATA_DIR: '   ' })).toBe(join(process.cwd(), '.data'))
    expect(dataDir({ SCENA_DATA_DIR: '/tmp/plan-b/run' })).toBe('/tmp/plan-b/run')
  })
})
