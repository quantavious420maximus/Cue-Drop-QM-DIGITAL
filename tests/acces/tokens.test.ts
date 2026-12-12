import { describe, expect, it } from 'vitest'
import { buyerOf, clientSub, signEntryToken, signRoleSession, verifyEntryToken, verifyRoleSession } from '../../src/domain/acces/token'

const SECRET = 'un-secret-lung-de-cel-putin-16'
const NOW = Math.floor(new Date('2026-11-26T12:00:00Z').getTime() / 1000)

describe('jetoanele de rol', () => {
  it('un jeton valid se citește înapoi cu rolul, actul și epoca', async () => {
    const t = await signEntryToken(SECRET, { role: 'artist', sub: 'trupa-nisipul-canta' }, 3, NOW + 600)
    expect(await verifyEntryToken(SECRET, t, NOW)).toEqual({ role: 'artist', sub: 'trupa-nisipul-canta', epoch: 3 })
  })

  it('expirat, modificat, cu altă cheie sau cu altă epocă (rotit) nu trece', async () => {
    const t = await signEntryToken(SECRET, { role: 'organizator', sub: '-' }, 1, NOW + 600)
    expect(await verifyEntryToken(SECRET, t, NOW + 600)).toBeNull() // expiră chiar acum
    expect(await verifyEntryToken(SECRET, t, NOW + 9999)).toBeNull()
    expect(await verifyEntryToken('alta-cheie-tot-lunga-16', t, NOW)).toBeNull()
    const [role, sub, epoch, exp, sig] = t.split('.')
    expect(await verifyEntryToken(SECRET, [role, sub, epoch, String(Number(exp) + 100000), sig].join('.'), NOW)).toBeNull() // viață prelungită
    expect(await verifyEntryToken(SECRET, ['client', sub, epoch, exp, sig].join('.'), NOW)).toBeNull() // rol schimbat
    expect(await verifyEntryToken(SECRET, [role, 'alt-act', epoch, exp, sig].join('.'), NOW)).toBeNull()
    expect(await verifyEntryToken(SECRET, [role, sub, '2', exp, sig].join('.'), NOW)).toBeNull() // epoca schimbată de mână
    expect(await verifyEntryToken(SECRET, `${t}x`, NOW)).toBeNull()
    for (const junk of ['', 'gunoi', 'a.b.c.d.e', '...', undefined]) expect(await verifyEntryToken(SECRET, junk, NOW)).toBeNull()
    // epoca din jeton e cea cu care a fost semnat: ruta o compară cu cea de acum și refuză un jeton vechi
    expect((await verifyEntryToken(SECRET, t, NOW))?.epoch).toBe(1)
  })

  it('jetonul de pe ecran și cookie-ul de sesiune nu se pot înlocui unul pe altul', async () => {
    const entry = await signEntryToken(SECRET, { role: 'echipa', sub: '-' }, 0, NOW + 600)
    const session = await signRoleSession(SECRET, { role: 'echipa', sub: '-' }, NOW + 600)
    expect(await verifyRoleSession(SECRET, entry, NOW)).toBeNull()
    expect(await verifyEntryToken(SECRET, session, NOW)).toBeNull()
    expect(await verifyRoleSession(SECRET, session, NOW)).toEqual({ role: 'echipa', sub: '-' })
    expect(await verifyRoleSession(SECRET, session, NOW + 601)).toBeNull()
  })

  it('un client ține și cumpărătorul lui în sesiune, codificat', async () => {
    const sub = clientSub('Ana.Test@Example.test')
    const cookie = await signRoleSession(SECRET, { role: 'client', sub }, NOW + 600)
    const claim = await verifyRoleSession(SECRET, cookie, NOW)
    expect(claim && buyerOf(claim)).toBe('ana.test@example.test')
    expect(buyerOf({ role: 'client', sub: '-' })).toBeNull()
    expect(buyerOf({ role: 'artist', sub })).toBeNull()
  })
})
