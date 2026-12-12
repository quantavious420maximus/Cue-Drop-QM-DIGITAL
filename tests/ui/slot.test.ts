import { translator } from '../../src/lib/i18n'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SlotCampanie } from '../../src/components/slots'
import { participantRows } from '../../src/domain/clipuri/leaderboard'
import { SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { getTwinStore } from '../../src/twin/context'

const html = (email: string) => renderToStaticMarkup(createElement(SlotCampanie, { email, store: getTwinStore(), t: translator('ro') }))

describe('SlotCampanie în „Biletul meu”', () => {
  it('un participant își vede views, locul, codul și biletele aduse', () => {
    const row = participantRows(getTwinStore(), SEED_CAMPAIGN_ID, new Date()).find((r) => r.display_name === 'Ioana Vasilescu')!
    const out = html('ioana.vasilescu@example.test')
    expect(out).toContain('Beach, Please! 2027 · Clipuri')
    expect(out).toContain(row.code)
    expect(out).toContain('0 bilete aduse')
    expect(out).toContain('Views simulate pentru demo')
    expect(out).toContain(`/campanii/${encodeURIComponent(SEED_CAMPAIGN_ID)}/participant/`)
    expect(out).toMatch(/loc \d+|încă fără loc/)
  })
  it('cine nu e participant primește o invitație', () => {
    const out = html('matei.dragan@example.test')
    expect(out).toContain('Participă')
    expect(out).toContain('/inscriere')
    expect(out).not.toContain('bilete aduse')
  })
  it('un e-mail necunoscut primește tot invitația', () => {
    expect(html('nimeni@example.test')).toContain('Participă')
  })
  it('fără em sau en dash în text', () => {
    expect(html('ioana.vasilescu@example.test')).not.toMatch(/[—–]/)
  })
})
