import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { translate } from '../../src/lib/i18n'

const read = (p: string) => readFileSync(p, 'utf8')

describe('harta pe tot ecranul: starea e a vederii, nu a magaziei', () => {
  const room = read('src/components/control/control-room.tsx')
  const files = ['src/components/control/control-map.tsx', 'src/components/control/use-map-nav.ts', 'src/components/control/use-flat-nav.ts', 'src/components/control/use-overlay-insets.ts', 'src/components/control/map-screen.ts']
  it('ecranul complet se scrie în adresă și se citește din ea', () => {
    expect(room).toContain('withScreen(window.location.search, next)')
    expect(room).toContain('readScreen(window.location.search)')
    expect(read('src/app/control/page.tsx')).toContain('SCREEN_PARAM')
  })
  it('niciun fișier nou nu atinge magazia, o acțiune de server sau un client de scriere', () => {
    for (const f of files) expect(read(f), f).not.toMatch(/from '[^']*(actions|control-client|twin\/|domain\/store|domain\/journal)[^']*'/)
  })
  it('Escape în ecran complet iese din el, altfel urcă un nivel', () => {
    expect(room).toContain("escapeAction({ full: fullRef.current, level: hasLevel })")
  })
  it('toate textele noi există în română și engleză, fără linii lungi de pauză', () => {
    const keys = ['ctl.map.aria', 'ctl.map.full', 'ctl.map.fullExit', 'ctl.map.fullTitle', 'ctl.map.pad', 'ctl.map.panLeft', 'ctl.map.panRight', 'ctl.map.panUp', 'ctl.map.panDown', 'ctl.full.head', 'ctl.full.kpi', 'ctl.full.time', 'ctl.full.fold', 'ctl.full.unfold', 'ctl.full.region', 'ctl.crumb.escFull', 'ctl.view.fold', 'ctl.view.unfold'] as const
    for (const k of keys) {
      const ro = translate('ro', k)
      const en = translate('en', k)
      expect(ro, k).not.toBe(k)
      expect(en, k).not.toBe(k)
      expect(ro + en, k).not.toMatch(/[—–]/)
    }
    expect(translate('ro', 'ctl.map.full')).toBe('Ecran complet')
  })
  it('mișcarea nu alocă nimic pe cadru: scratch făcut o dată, fără obiecte noi în useFrame', () => {
    const rig = read('src/components/harta3d/rig.tsx')
    const frame = rig.slice(rig.indexOf('useFrame((s, dt)'), rig.indexOf('return (\n    <CameraControls'))
    expect(frame).toContain('panStepInto(sc.step')
    expect(frame).not.toMatch(/new (Vector3|Box3|Euler|Quaternion)\(/)
  })
})
