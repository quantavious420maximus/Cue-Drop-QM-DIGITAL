import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { translate, type Key } from '../../src/lib/i18n'

const read = (p: string) => readFileSync(p, 'utf8')
const room = read('src/components/control/control-room.tsx')
const head = room.slice(room.indexOf('data-testid="room-head"'), room.indexOf('</header>'))
const aside = room.slice(room.indexOf('<aside className="attention'), room.indexOf('</aside>'))

describe('Event Control, liniștit de la început (UX-004, UX-005, UX-009, UX-010, UX-012)', () => {
  it('antetul are un singur control de timp: sursa, ceasul sau momentul privit cu drumul înapoi', () => {
    const time = head.slice(head.indexOf('data-testid="time-control"'), head.indexOf('data-testid="room-status"'))
    expect(time).toContain('<SourcePicker')
    expect(time).toContain('data-testid="sim-clock"')
    expect(time).toContain('data-testid="cursor-banner"')
    expect(time).toContain('data-testid="banner-back"')
    // the moment shown and the present never stand side by side: one or the other
    expect(time).toMatch(/\{off \? \(\s*<div className="room-moment"/)
    // nothing about the moment is drawn outside the header any more
    expect(room.match(/data-testid="cursor-banner"/g)).toHaveLength(1)
  })

  it('starea tehnică stă separat de starea festivalului, iar contextul (porți, locație) e în meniul „…”', () => {
    expect(head).toContain('data-testid="room-status"')
    expect(head.slice(head.indexOf('data-testid="room-status"'))).toMatch(/<Freshness receivedAt=\{live\.receivedAt\} online=\{live\.online\} \/>/)
    const menu = head.slice(head.indexOf('data-testid="room-menu"'))
    expect(menu).toContain('data-testid="gate-hours"')
    expect(menu).toContain('data-testid="location-indicator"')
    // the replayed line-up is a label of honesty: it stays in view, on the map beside the simulation labels, never only in a menu
    expect(menu).not.toContain("t('ctl.clock.replay')")
    expect(room).toMatch(/view\.programme\.replay && <span className="map-chip[^"]*" data-testid="replay-label">\{t\('ctl\.clock\.replay'\)\}/)
    expect(translate('ro', 'ops.chip.ok')).not.toMatch(/Totul merge/)
    expect(translate('ro', 'ops.chip.label')).toBe('Sistem')
    expect(translate('en', 'ops.chip.label')).toBe('System')
  })

  it('o singură coloană „Ce cere atenție”: întâi problemele, apoi tablourile în spatele unui rând de tab-uri, câte unul', () => {
    expect(room).not.toContain('intel-head')
    expect(aside.match(/className="attention-head/g)).toHaveLength(1)
    expect(aside.indexOf('<IssueList')).toBeLessThan(aside.indexOf('<HandoffList'))
    expect(aside.indexOf('<HandoffList')).toBeLessThan(aside.indexOf('data-testid="room-boards"'))
    expect(aside).toContain('<Tabs<BoardId>')
    expect(room).toMatch(/type BoardId = 'sectors' \| 'gates' \| 'stock' \| 'day'/)
    // a collapsed panel never hides an active evacuation: the boards fold away while it runs, the issues stay
    expect(aside).toContain('{!evacFocus && boardTabs.length > 0 && (')
  })

  it('inspectorul are tab-urile Pe scurt / Oameni / Resurse / Activitate, doar cele care se potrivesc', () => {
    expect(room).toContain("type InspTab = 'brief' | 'people' | 'resources' | 'activity'")
    expect(room).toMatch(/selected\?\.kind === 'person' \? \[\] : place/)
    expect(room).toMatch(/place\.kind === 'scena' \|\| placeDispatches\.length > 0 \? \[\{ id: 'activity'/)
    expect(room).toContain('if (tabs.length < 2) return <div className="ov-body">')
    for (const k of ['ctl.insp.brief', 'ctl.insp.people', 'ctl.insp.resources', 'ctl.insp.activity']) {
      expect(translate('ro', k as Key)).not.toBe(k)
      expect(translate('en', k as Key)).not.toBe(k)
    }
    expect(translate('ro', 'ctl.insp.brief')).toBe('Pe scurt')
  })

  it('cifrele arată numărul și eticheta; explicația vine la hover sau focus', () => {
    expect(room).toMatch(/<KpiTile key=\{x\.label\} index=\{n\} label=\{x\.label\} detail=\{x\.detail\} hint /)
    const tile = read('src/components/ds/kpi-tile.tsx')
    expect(tile).toContain("tabIndex={hint && detail ? 0 : undefined}")
    expect(read('src/styles/ds.css')).toMatch(/\.ds-kpi\[data-hint\]:is\(:hover, :focus-visible\) > \.ds-kpi-detail \{ opacity: 1;/)
  })

  it('un singur ceas: banda timpului nu mai repetă ora prezentului', () => {
    const band = read('src/components/control/time-cursor.tsx')
    expect(band).toContain("{off ? t('ctl.tl.notNow') : t('ctl.tl.now')}")
    expect(band).toContain('{ready && off && <div className="tl-bubble')
    expect(translate('ro', 'ctl.backToNow')).toBe('Revino la prezent')
    expect(translate('en', 'ctl.backToNow')).toBe('Back to the present')
  })

  it('textele noi există în română și engleză, fără linie lungă de pauză', () => {
    const keys = ['ctl.time.aria', 'ctl.status.aria', 'ctl.fresh.s', 'ctl.fresh.min', 'ctl.fresh.wait', 'ctl.fresh.title', 'ctl.menu.context', 'ctl.boards.aria', 'ctl.tab.day', 'ctl.insp.aria', 'ctl.insp.quiet']
    for (const k of keys) {
      const ro = translate('ro', k as Key, { n: 3 })
      const en = translate('en', k as Key, { n: 3 })
      expect(ro, k).not.toBe(k)
      expect(en, k).not.toBe(k)
      expect(ro + en, k).not.toMatch(/[—–]/)
    }
    expect(translate('ro', 'ctl.fresh.s', { n: 4 })).toBe('actualizat acum 4 s')
  })
})
