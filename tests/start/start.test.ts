import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../src/app/parola/intra/route'
import { DEMO_TICKET_EMAIL, demoTicketPath } from '../../src/domain/start'
import { STEPS } from '../../src/domain/tour/steps'
import { DICT } from '../../src/lib/i18n'
import { afterLogin, SHOP_LANDING, START_COOKIE, START_FIRST, START_PATH } from '../../src/lib/start'
import { isExemptPath } from '../../src/lib/gate'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { fullStore } from '../integration/helpers'

const page = readFileSync('src/app/start/page.tsx', 'utf8')

describe('pagina de start pentru juriu', () => {
  it('după autentificare, proprietarul ajunge în magazinul de bilete; aici doar dacă a ales asta; la pagina cerută dacă a cerut una', () => {
    expect(SHOP_LANDING).toBe('/magazin')
    expect(afterLogin('/', undefined)).toBe('/magazin')
    expect(afterLogin('/', 'altceva')).toBe('/magazin')
    expect(afterLogin('/', 'off')).toBe('/magazin')
    expect(afterLogin('/', START_FIRST)).toBe(START_PATH)
    expect(afterLogin('/consola/bucla', undefined)).toBe('/consola/bucla')
    expect(afterLogin('/consola/bucla', START_FIRST)).toBe('/consola/bucla')
  })

  it('e în spatele aceleiași porți: nu e pe lista căilor libere și o sesiune de rol nu o deschide', () => {
    expect(isExemptPath(START_PATH)).toBe(false)
    for (const role of ['client', 'artist', 'organizator', 'echipa', 'post'] as const) expect(roleAllowsPath({ role, sub: '-' }, START_PATH), role).toBe(false)
  })

  describe('formularul de parolă duce la ea', () => {
    const SECRET = 'un-secret-lung-de-cel-putin-16'
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'production')
      vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
      vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
    })
    afterEach(() => vi.unstubAllEnvs())
    let n = 100
    const post = (body: Record<string, string>, cookie?: string) =>
      POST(new Request('https://scena.test/parola/intra', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': `10.1.0.${++n}`, ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(body) }))
    const where = (r: Response) => new URL(r.headers.get('location') as string).pathname

    it('fără o pagină cerută duce la magazin; cu o pagină cerută, la ea; cu „arată pagina de start prima”, la /start', async () => {
      expect(where(await post({ parola: 'parola-de-proba' }))).toBe('/magazin')
      expect(where(await post({ parola: 'parola-de-proba', inapoi: '/consola/bucla' }))).toBe('/consola/bucla')
      expect(where(await post({ parola: 'parola-de-proba' }, `${START_COOKIE}=${START_FIRST}`))).toBe('/start')
    })
  })

  it('șapte legături directe, spre ecranele cele mai tari, toate pagini care există', () => {
    const hrefs = [...page.matchAll(/href: '([^']+)'/g)].map((m) => m[1])
    expect(hrefs).toHaveLength(7)
    expect(hrefs).toEqual(['/magazin', '/consola/evenimente/nou', '/consola/poarta', '/control?ecran=complet', '/consola/studio/jackpot/montaj', '/consola/bucla', '/consola/frontrow'])
    for (const h of hrefs) expect(STEPS.some((s) => s.where.path === h.split('?')[0]), h).toBe(true)
  })

  it('are trei fraze și un tabel cu trei coloane, în ambele limbi, fără superlative, fără linie lungă de pauză și fără engleză în română', () => {
    for (const lang of ['ro', 'en'] as const) {
      const d = DICT[lang] as Record<string, string>
      for (const k of ['start.p1', 'start.p2', 'start.p3']) expect(d[k].split(/(?<=[.!?])\s+/), `${lang} ${k}`).toHaveLength(1)
      const text = Object.entries(d).filter(([k]) => k.startsWith('start.')).map(([, v]) => v).join(' ')
      expect(text).not.toMatch(/[—–]/)
      expect(text.toLowerCase()).not.toMatch(/\b(best|greatest|amazing|incredible|revolutionary|cel mai bun|extraordinar|incredibil|revoluționar)\b/)
      for (const k of ['start.col.real', 'start.col.model', 'start.col.demo']) expect(d[k]).toBeTruthy()
    }
    expect(DICT.en['start.col.real']).toBe('Real')
    expect(DICT.en['start.col.model']).toBe('Model')
    expect(DICT.en['start.col.demo']).toBe('Demo data')
  })

  it('engleza nu are diacritice românești; cifrele din text sunt cele din cod (pașii turului, ritmul automat)', () => {
    const en = Object.entries(DICT.en).filter(([k]) => k.startsWith('start.')).map(([, v]) => v).join(' ')
    expect(en).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(page).toContain('STEPS.length')
    expect(page).toContain('AUTO_SECONDS')
  })

  it('pagina are butonul turului, locul de pornire de la zero și un buton care închide pagina', () => {
    for (const piece of ['TourStartButton', 'ResetPanel', 'setStartSkipAction', 'data-testid="start-table"']) expect(page).toContain(piece)
  })

  it('„un bilet” al turului: un cumpărător de demo, citit din date; fără bilete duce la lista de bilete', () => {
    const s = fullStore()
    const path = demoTicketPath(s)
    const t = [...s.tickets.values()].find((x) => x.customer_email === DEMO_TICKET_EMAIL)!
    expect(path).toBe(`/bilet/${encodeURIComponent(t.barcode)}`)
    for (const x of [...s.tickets.values()]) s.tickets.delete(x.barcode)
    expect(demoTicketPath(s)).toBe('/bilete')
  })
})
