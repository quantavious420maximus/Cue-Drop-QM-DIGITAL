import { describe, expect, it } from 'vitest'
import { holderName } from '../../src/domain/oameni/holder'
import { addPerson } from '../../src/domain/oameni/import'
import { revokePerson } from '../../src/domain/oameni/people'
import { euView } from '../../src/domain/teren/eu'
import { linkRows } from '../../src/domain/teren/links'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { NOW, world } from './helpers'

describe('un om pus pe post înlocuiește titularul inventat', () => {
  it('fără om, rămâne titularul de demo, marcat ca nereal', () => {
    const w = world()
    const post = w.own[0]
    expect(holderName(w.store, post.id)).toEqual({ name: post.holder, real: false })
  })

  it('cu om pe post, toate ecranele arată omul; după retragere, revine titularul de demo', () => {
    const w = world()
    const post = w.own[0]
    const r = addPerson(w.store, w.all, { name: 'Ana Real', email: 'ana@x.ro', post: post.id }, NOW)
    if (!r.ok) throw new Error('om')
    expect(holderName(w.store, post.id)).toEqual({ name: 'Ana Real', real: true })
    expect(euView(w.store, post.id, NOW)?.post.holder).toBe('Ana Real')
    const inv = inviteToPost(w.store, w.all, r.value.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    expect(linkRows(w.store, () => true, NOW).find((l) => l.id === inv.value.link.id)?.holder).toBe('Ana Real')
    revokePerson(w.store, w.all, r.value.id, NOW)
    expect(holderName(w.store, post.id).real).toBe(false)
    expect(euView(w.store, post.id, NOW)?.post.holder).toBe(post.holder)
  })
})
