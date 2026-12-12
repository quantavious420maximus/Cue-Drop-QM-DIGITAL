import { describe, expect, it } from 'vitest'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { say } from '../../src/domain/qm/speak'
import { runTool, TOOL_SPECS } from '../../src/domain/qm/tools'
import { controlStore, ctxFor, NIGHT, scopeFor } from './helpers'

const store = controlStore()
const field = [...store.posts.values()].find((p) => p.level === 'executie')!

describe('QM in the console recommends a Creație tool (read only)', () => {
  it('is one of its tools', () => {
    expect(TOOL_SPECS.some((t) => t.name === 'creatie_tool')).toBe(true)
  })

  it('for the owner: the real tool by its stage name, with the link that opens the studio on it', () => {
    const r = runTool(ctxFor(store, ALL_SCOPE, NIGHT), 'creatie_tool', { request: 'vreau ca artistul să le spună fanilor un mesaj' })
    expect(r.ok).toBe(true)
    const picks = r.data.picks as { id: string; name: string; link: string }[]
    expect(picks[0]).toMatchObject({ id: 'speak', name: 'Mic Drop', link: '/consola/studio/fani?unealta=speak' })
    expect(say('creatie_tool', r)).toContain('Mic Drop')
  })

  it('a post on the ground does not get it', () => {
    const r = runTool(ctxFor(store, scopeFor(store, field.id), NIGHT, `post:${field.id}`, 'x'), 'creatie_tool', { request: 'mesaj de la artist' })
    expect(r.ok).toBe(false)
  })

  it('nothing matches: it says so and names no tool', () => {
    const r = runTool(ctxFor(store, ALL_SCOPE, NIGHT), 'creatie_tool', { request: 'xyzzy' })
    expect(r.ok).toBe(true)
    expect(r.data.picks).toEqual([])
  })
})
