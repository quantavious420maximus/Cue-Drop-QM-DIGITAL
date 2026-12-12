import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access, type PageScope } from '../../src/domain/acces/access'
import { clientSub } from '../../src/domain/acces/token'
import { buyWith, fullStore, ticketOf } from '../integration/helpers'

const store = fullStore()
const ME = 'eu.client@example.test'
const OTHER = 'altcineva@example.test'
const mine = buyWith(store, ME, null)
const theirs = buyWith(store, OTHER, null)
const fanOf = (email: string) => [...store.fans.values()].find((f) => f.email === email)?.id as string

const as = (role: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role, sub } })
const client = as('client', clientSub(ME))

const pages: Record<string, PageScope> = {
  'artist (actul lui)': { page: 'artist', act: 'trupa-nisipul-canta' },
  'artist (alt act)': { page: 'artist', act: 'alta-trupa' },
  'bilet al meu': { page: 'ticket', barcode: ticketOf(store, ME).barcode },
  'bilet al altuia': { page: 'ticket', barcode: ticketOf(store, OTHER).barcode },
  'comandă a mea': { page: 'order', order: mine.order_number },
  'comandă a altuia': { page: 'order', order: theirs.order_number },
  'participant eu': { page: 'participant', fanId: fanOf(ME) },
  'participant altul': { page: 'participant', fanId: fanOf(OTHER) },
  echipa: { page: 'team' },
  regie: { page: 'regie' },
  qr: { page: 'qr' },
  incident: { page: 'incident', id: 'x' },
}

const open = (access: Access | null) => Object.entries(pages).filter(([, p]) => canView(store, access, p, new Date())).map(([k]) => k)

describe('cine deschide ce pagină', () => {
  it('fără sesiune nu se deschide nimic', () => {
    expect(open(null)).toEqual([])
  })
  it('proprietarul le deschide pe toate', () => {
    expect(open(OWNER)).toEqual(Object.keys(pages))
  })
  it('organizatorul: consola, orice bilet, comandă și participant, orice artist', () => {
    expect(open(as('organizator'))).toEqual(Object.keys(pages))
  })
  it('artistul: doar pagina actului lui', () => {
    expect(open(as('artist', 'trupa-nisipul-canta'))).toEqual(['artist (actul lui)'])
    expect(open(as('artist'))).toEqual([])
  })
  it('clientul: doar ce ține de cumpărătorul sesiunii lui', () => {
    expect(open(client)).toEqual(['bilet al meu', 'comandă a mea', 'participant eu'])
    expect(open(as('client'))).toEqual([]) // încă fără cumpărător
  })
  it('echipa: doar /echipa', () => {
    expect(open(as('echipa'))).toEqual(['echipa'])
  })
})
