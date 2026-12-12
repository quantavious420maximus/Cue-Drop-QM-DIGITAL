import { describe, expect, it } from 'vitest'
import catalog from '../../src/lib/creatie-catalog.json'
import { categoryOf, decorateCatalog, pickWithModel, SWAP_IDS, tierOf, toolSheet, wordPicks } from '../../src/lib/creatie-tools'
import type { ClaudeLike } from '../../src/domain/qm/claude'

const apps = catalog.apps as { id: string; section: string; name: string; summary: string }[]

/** A model that answers with the given JSON text. */
const fakeModel = (text: string, stop = 'end_turn'): ClaudeLike => ({
  messages: { create: async () => ({ stop_reason: stop, content: [{ type: 'text', text }] }) as never },
})

describe('Creație tools: one source for names, ranking and categories', () => {
  it('every tool gets its stage name, tier, rank and category in the catalog the UI reads', () => {
    const d = decorateCatalog(catalog) as unknown as { apps: { id: string; cd_name?: string; cd_tier: number; cd_rank: number; cd_cat: string }[] }
    const speak = d.apps.find((a) => a.id === 'speak')!
    expect(speak).toMatchObject({ cd_name: 'Mic Drop', cd_tier: 0, cd_cat: 'video' })
    expect(d.apps.find((a) => a.id === 'remove-bg')).toMatchObject({ cd_name: 'Cutout', cd_tier: 2, cd_cat: 'utility' })
    expect(new Set(d.apps.filter((a) => !a.id.startsWith('smoke')).map((a) => a.cd_name)).size).toBe(118)
  })

  it('utilities form their own category; the rest follow the catalog section', () => {
    expect(categoryOf({ id: 'upscale', section: 'image' })).toBe('utility')
    expect(categoryOf({ id: 'music', section: 'audio' })).toBe('audio')
    expect(tierOf('effects')).toBe(0)
    expect(tierOf('dub')).toBe(1)
    expect(tierOf('mukbang')).toBe(3)
  })

  it('the plain word search finds the obvious tool for Romanian requests', () => {
    expect(wordPicks(apps, 'vreau ca artistul să le spună fanilor un mesaj')[0]).toBe('speak')
    expect(wordPicks(apps, 'scoate fundalul din poză')[0]).toBe('remove-bg')
    expect(wordPicks(apps, 'fanul să danseze ca în clip')[0]).toBe('motion-transfer')
    expect(wordPicks(apps, '')).toEqual([])
  })

  it("a fan's search never offers the tools that put someone's face or body on another person", () => {
    const fan = wordPicks(apps, 'pune fața mea peste altcineva, schimbă fața', { fan: true })
    expect(fan.some((id) => SWAP_IDS.includes(id))).toBe(false)
  })

  it('the sheet QM reads lists every tool once, with its stage name and what it takes', () => {
    const sheet = toolSheet(apps, 'ro')
    expect(sheet.split('\n').filter((l) => l.startsWith('- ')).length).toBe(118)
    expect(sheet).toContain('speak | Mic Drop')
  })
})

describe('Creație QM: the model may only pick real tools', () => {
  it('keeps the real ids, in order, with their reasons', async () => {
    const r = await pickWithModel(fakeModel(JSON.stringify({ picks: [{ id: 'speak', reason: 'Poza vorbește' }, { id: 'talking', reason: 'Cântă' }] })), apps, 'mesaj de la artist', { fan: false, lang: 'ro' })
    expect(r).toEqual([{ id: 'speak', reason: 'Poza vorbește' }, { id: 'talking', reason: 'Cântă' }])
  })

  it('drops an invented id, a repeated one and, for a fan, a face or body swap', async () => {
    const r = await pickWithModel(fakeModel(JSON.stringify({ picks: [{ id: 'nu-exista', reason: 'x' }, { id: 'face-swap', reason: 'x' }, { id: 'idol', reason: 'Pe scenă' }, { id: 'idol', reason: 'iar' }] })), apps, 'eu pe scenă', { fan: true, lang: 'ro' })
    expect(r).toEqual([{ id: 'idol', reason: 'Pe scenă' }])
  })

  it('a refusal or a broken answer gives nothing, so the caller falls back to the word search', async () => {
    expect(await pickWithModel(fakeModel('{}', 'refusal'), apps, 'x', { fan: false, lang: 'ro' })).toEqual([])
    expect(await pickWithModel(fakeModel('not json'), apps, 'x', { fan: false, lang: 'ro' })).toEqual([])
  })
})

describe('Creație QM: the request', () => {
  it('asks without thinking, so the whole JSON fits in the answer (with thinking on, Haiku 5.5 ran out of tokens mid-answer)', async () => {
    let sent: Record<string, unknown> = {}
    const model = { messages: { create: async (b: never) => { sent = b; return { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"picks":[]}' }] } as never } } }
    await pickWithModel(model as ClaudeLike, apps, 'x', { fan: false, lang: 'ro' })
    expect(sent.thinking).toEqual({ type: 'disabled' })
  })
})
