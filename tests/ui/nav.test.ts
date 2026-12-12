import { describe, expect, it } from 'vitest'
import { BANNER_TEXT } from '../../src/lib/brand'
import { DICT, type Key } from '../../src/lib/i18n'
import { NAV, NAV_GROUPS, TOOLS } from '../../src/lib/nav'

describe('cadrul vizual', () => {
  it('conservă adresele inițiale în meniu, file sau instrumentele de prezentare', () => {
    const routes = [...NAV, ...TOOLS].flatMap(n => n.tabs.length ? n.tabs : [n])
    const was: Record<string, string> = { artisti: '/consola/artisti', harta: '/control', 'ce-arde-azi': '/consola/semnale', juridic: '/consola/juridic', suport: '/consola/suport', clipuri: '/consola/clipuri', recomandari: '/consola/recomandari', 'anti-frauda': '/consola/anti-frauda', logistica: '/consola/logistica', lansare: '/consola/lansare', structura: '/consola/structura', oameni: '/consola/oameni', acreditari: '/consola/acreditari', evenimente: '/consola/evenimente', decizii: '/consola/decizii', jurnal: '/consola/jurnal', qm: '/consola/qm', creierul: '/consola/creierul', firme: '/consola/firme', venituri: '/consola/venituri', parteneri: '/consola/parteneri', raport: '/consola/raport', mesaje: '/consola/mesaje', studio: '/consola/studio', bucla: '/consola/bucla', frontrow: '/consola/frontrow', poarta: '/consola/poarta' }
    const addresses = Object.fromEntries(routes.map(n => [n.slug,n.href]))
    expect(addresses).toMatchObject({ ...was, 'frontrow-fan': '/frontrow', 'studio-fani': '/consola/studio/fani', integrare: '/consola/integrare', 'mesaj-artist': '/consola/mesaj-artist' })
    expect(NAV[0].href).toBe('/control')
    for (const g of NAV_GROUPS) {
      expect(DICT.ro[`nav.group.${g.id}` as Key], g.id).toBe(g.label)
      expect(DICT.en[`nav.group.${g.id}` as Key], g.id).toBeTruthy()
    }
  })
  it('bannerul are textul exact', () => {
    expect(BANNER_TEXT).toBe('Demo HACKSTAGE · nu este magazinul oficial')
  })
})
