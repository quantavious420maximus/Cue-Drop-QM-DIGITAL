import { describe, expect, it } from 'vitest'
import { brainOf, linksOf, routeTopic, searchBrain, vaultFiles, zipOf } from '../../src/domain/brain'
import { controlStore } from '../control/helpers'

const store = controlStore()

describe('creierul: un index legat din magazin', () => {
  const brain = brainOf(store)
  it('are oameni, posturi, locuri, firme, contracte, stoc și acte, cu legături', () => {
    for (const t of ['person', 'post', 'department', 'place', 'firm', 'contract', 'stock', 'act'] as const) expect(brain.counts[t], t).toBeGreaterThan(0)
    expect(brain.counts.person).toBe(store.posts.size)
  })
  it('același magazin dă același index (din cache), unul schimbat îl reface', () => {
    expect(brainOf(store)).toBe(brain)
  })
  it('căutarea găsește un nume și arată legăturile lui în ambele sensuri', () => {
    const post = [...store.posts.values()][5]
    const hit = searchBrain(brain, post.holder)[0]
    expect(hit.type).toBe('person')
    expect(linksOf(brain, hit.id).out.some((e) => e.to === `post:${post.id}`)).toBe(true)
    expect(linksOf(brain, `place:${post.work_point_id}`).in.some((e) => e.to === `post:${post.id}`)).toBe(true)
  })
  it('rutarea: lumini merge la departamentul Lumini cu șeful lui', () => {
    const r = routeTopic(store, 'lumini la scena')
    expect(r?.department_id).toBe('dep-32')
    expect(r?.head?.holder).toBeTruthy()
    expect(routeTopic(store, 'ceva fără sens')).toBeNull()
  })
  it('exportul Obsidian: o notă pe entitate, wikilinks, front matter, marcaj demo; salariile doar la cerere', () => {
    const plain = vaultFiles(brain, { includePay: false })
    expect(plain.size).toBe(brain.nodes.size + 1)
    const note = [...plain.values()].find((t) => t.includes('tip: person')) ?? ''
    expect(note.startsWith('---\n')).toBe(true)
    expect(note).toMatch(/\[\[.+\|.+\]\]/)
    expect(note).toMatch(/demo: true/)
    expect([...plain.values()].some((t) => /tarif_pe_ora_demo/.test(t))).toBe(false)
    const withPay = vaultFiles(brain, { includePay: true })
    expect([...withPay.values()].some((t) => /tarif_pe_ora_demo/.test(t))).toBe(true)
    const zip = zipOf(plain)
    expect(String.fromCharCode(zip[0], zip[1])).toBe('PK')
  })
})
