import { describe, expect, it } from 'vitest'
import { canView } from '../../src/domain/acces/access'
import { roleAllowsPath, roleHome } from '../../src/domain/acces/paths'
import { entryCodes } from '../../src/domain/acces/qr'
import { verifyEntryToken } from '../../src/domain/acces/token'
import { artistView } from '../../src/domain/incident/artist-view'
import { artistCardView } from '../../src/domain/mesaj-artist/views'
import { fullStore } from '../integration/helpers'
import { artist, client, NOW, organiser, OWNER } from './helpers'

describe('the demo artist enters like every other role', () => {
  it('the artist code of /qr for `andru` opens a session that lands on /artist/andru and nowhere else', async () => {
    const codes = await entryCodes('un-secret-de-proba-lung', 3, NOW, 'andru')
    const code = codes.find((c) => c.role === 'artist')!
    const claim = await verifyEntryToken('un-secret-de-proba-lung', code.token, Math.floor(NOW.getTime() / 1000))
    expect(claim).toMatchObject({ role: 'artist', sub: 'andru' })
    expect(roleHome({ role: 'artist', sub: 'andru' })).toBe('/artist/andru')
    expect(roleAllowsPath({ role: 'artist', sub: 'andru' }, '/artist/andru')).toBe(true)
    expect(roleAllowsPath({ role: 'artist', sub: 'andru' }, '/artist/playboi-carti')).toBe(false)
    expect(roleAllowsPath({ role: 'artist', sub: 'andru' }, '/demo/client')).toBe(false)
  })

  it('his page is the message card: he is not an act of the programme, and no other name has a card', () => {
    const s = fullStore()
    expect(artistView(s, 'andru', NOW)).toBeNull()
    expect(artistCardView(s, 'andru', 30, NOW)).toMatchObject({ slug: 'andru', name: 'Andru', state: 'no_consent', consent: null, portrait: null, sample: null, usage: { used: 0, cap: 30 } })
    expect(artistCardView(s, 'playboi-carti', 30, NOW)).toBeNull()
    expect(artistCardView(s, 'trupa-nisipul-canta', 30, NOW)).toBeNull()
  })

  it('the page is his, the organiser\'s and the owner\'s to open; not another artist\'s, not a buyer\'s', () => {
    const s = fullStore()
    for (const who of [artist(), organiser, OWNER]) expect(canView(s, who, { page: 'artist', act: 'andru' }, NOW)).toBe(true)
    for (const who of [artist('alta-trupa'), client(), null]) expect(canView(s, who, { page: 'artist', act: 'andru' }, NOW)).toBe(false)
  })
})
