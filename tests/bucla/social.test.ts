import { describe, expect, it } from 'vitest'
import { buclaCsv, BUCLA_TABLES, isBuclaTable } from '../../src/domain/bucla/export'
import { buclaView } from '../../src/domain/bucla/funnel'
import { fanRanking } from '../../src/domain/bucla/rank'
import { socialBlock } from '../../src/domain/bucla/social'
import { recordOpen } from '../../src/domain/bucla/track'
import { listCampaigns } from '../../src/domain/clipuri/campaign'
import { departmentHome } from '../../src/domain/departament/home'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { decideClip, sendForApproval, requestClip } from '../../src/domain/studio/clips'
import { newStore, whoCreator, whoHead } from '../studio/helpers'
import { buyThrough, clipOf, codeOf, modelOf, at } from './helpers'

const SESSION = 'a1b2c3d4-e5f6-4789-a012-3456789abcde'

describe('blocul din casa departamentului 74', () => {
  it('apare doar la departamentul Social și creatori și arată clipurile de aprobat, cele aprobate, campaniile pornite și ce au adus linkurile', () => {
    const s = newStore()
    const model = modelOf(s, 0)
    const campaign = listCampaigns(s).find((c) => c.status === 'live')!
    clipOf(s, model, 'Aprobat 1', { campaign: campaign.id })
    clipOf(s, model, 'În așteptare', { approve: false, start: 200 })
    const code = codeOf(s, [...s.studioClips.values()].find((c) => c.track === 'Aprobat 1')!.id)
    recordOpen(s, { code, session: SESSION }, at(1000))
    buyThrough(s, code, 'zz@example.test', at(600), SESSION)
    const home = departmentHome(s, ALL_SCOPE, 'dep-74', at(2000))
    if (!home.ok) throw new Error('home')
    const b = home.value.social!
    expect(b.approved).toBe(1)
    expect(b.pending.map((p) => p.track)).toEqual(['În așteptare'])
    expect(b.campaigns.find((c) => c.id === campaign.id)).toMatchObject({ clips: 1 })
    expect(b.loop).toEqual({ opens: 1, carts: 1, orders: 1 })
    expect(b).toEqual(socialBlock(s))
    const other = departmentHome(s, ALL_SCOPE, 'dep-46', at(2000))
    expect(other.ok && other.value.social).toBeNull()
  })

  it('aprobarea din casă e aceeași funcție ca în coada din Studio: un clip aprobat iese din „de aprobat” și primește linkul', () => {
    const s = newStore()
    const model = modelOf(s, 0)
    const made = requestClip(s, whoCreator(s), { model_id: model, track: 'De aprobat', format: 'tiktok', style: 'ugc', text: 't' }, at(130))
    if (!made.ok) throw new Error('clip')
    sendForApproval(s, whoCreator(s), { clip_id: made.value.id }, at(131))
    expect(socialBlock(s).pending).toHaveLength(1)
    expect(decideClip(s, whoHead(s), { clip_id: made.value.id, approve: true }, at(132)).ok).toBe(true)
    expect(socialBlock(s)).toMatchObject({ pending: [], approved: 1 })
    expect([...s.buclaLinks.values()].some((l) => l.clip_id === made.value.id && l.fan_id === null)).toBe(true)
  })
})

describe('exportul CSV al tabloului', () => {
  const build = (seed: boolean) => {
    const s = newStore()
    const model = modelOf(s, 0)
    const code = codeOf(s, clipOf(s, model, 'Piesa; cu ghilimele "x"'))
    recordOpen(s, { code, session: SESSION }, at(1000))
    buyThrough(s, code, 'csv@example.test', at(600), SESSION)
    return { s, view: buclaView(s, at(2000), { seed }) }
  }

  it('toate cele șase tabele există, încep cu BOM și au câte un rând de antet și rânduri cu sursa cifrei', () => {
    const { s, view } = build(false)
    expect(BUCLA_TABLES).toHaveLength(6)
    for (const t of BUCLA_TABLES) {
      const f = buclaCsv(view, fanRanking(s), t)
      expect(f.filename).toBe(`scena-bucla-${t}.csv`)
      expect(f.body.startsWith('﻿')).toBe(true)
      expect(f.body.split('\r\n').length).toBeGreaterThan(1)
    }
    expect(isBuclaTable('pe-clip')).toBe(true)
    expect(isBuclaTable('../etc/passwd')).toBe(false)
    expect(isBuclaTable(undefined)).toBe(false)
  })

  it('rândurile urmărite poartă eticheta „urmărit în aplicație”; seed-ul, când e cerut, are rânduri proprii cu eticheta „seed demo” și nu se adună cu ele', () => {
    const { s, view } = build(true)
    const f = buclaCsv(view, fanRanking(s), 'pe-clip').body.trim().split('\r\n').slice(1)
    const tracked = f.filter((r) => r.endsWith('urmărit în aplicație'))
    const seeded = f.filter((r) => r.includes('seed demo'))
    expect(tracked).toHaveLength(1)
    expect(seeded).toHaveLength(4)
    expect(tracked.length + seeded.length).toBe(f.length)
    expect(tracked[0]).toContain('"Piesa; cu ghilimele ""x"""')
    expect(buclaCsv(build(false).view, [], 'pe-clip').body).not.toContain('seed demo')
    expect(buclaCsv(view, [], 'pas-cu-pas').body).toContain('calculat din cifrele de mai sus')
  })

  it('valoarea e în lei cu virgulă, nu în bani', () => {
    const { s, view } = build(false)
    const order = [...s.orders.values()].find((o) => o.attribution)!
    const lei = String(order.totals.grand_total / 100).replace('.', ',')
    expect(buclaCsv(view, [], 'pe-clip').body).toContain(`;${lei};`)
  })
})
