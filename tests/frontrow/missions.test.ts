import { describe, expect, it } from 'vitest'
import { MISSION_TYPES } from '../../src/domain/frontrow/state'
import { closeMission, createMission, missionState, proposeMission, reviewMission, type NewMission } from '../../src/domain/frontrow/missions'
import { artistActor, codes, fanActor, ORG, later, must, NOW, seed } from './helpers'

const draft: NewMission = { artistId: 'a-1', title: 'Un clip nou', description: '', song: 'Lumini de neon', deadline: later(48).toISOString(), basePoints: 80, type: 'creare', ways: ['propriu', 'ai'] }

describe('mission state by the clock', () => {
  const m = { closedAt: null, review: 'aprobata' as const, deadline: '2026-12-10T00:00:00.000Z' }
  it('is open before the deadline, expired from the deadline on', () => {
    expect(missionState(m, new Date('2026-12-09T23:59:59.999Z'))).toBe('open')
    expect(missionState(m, new Date('2026-12-10T00:00:00.000Z'))).toBe('expired')
    expect(missionState(m, new Date('2027-01-01T00:00:00.000Z'))).toBe('expired')
  })
  it('is closed once the label closes it, whatever the deadline says', () => {
    expect(missionState({ ...m, closedAt: '2026-12-02T00:00:00.000Z' }, new Date('2026-12-03T00:00:00.000Z'))).toBe('closed')
    expect(missionState({ ...m, closedAt: '2026-12-02T00:00:00.000Z' }, new Date('2026-12-20T00:00:00.000Z'))).toBe('closed')
  })
})

describe('creating a mission', () => {
  it('lets the label create it, with an id and the chosen ways', () => {
    const { mission, state } = must(createMission(seed(), draft, ORG, NOW))
    expect(mission).toMatchObject({ id: 'm-5', title: 'Un clip nou', basePoints: 80, type: 'creare', ways: ['propriu', 'ai'], closedAt: null, review: 'aprobata', proposedBy: 'organizator', demo: false })
    expect(state.missions).toHaveLength(5)
  })

  it('does not accept it from a fan, an artist or nobody', () => {
    expect(codes(createMission(seed(), draft, fanActor('f-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(createMission(seed(), draft, artistActor('a-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(createMission(seed(), draft, null, NOW))).toEqual(['not_allowed'])
  })

  it('collects every problem of the form at once', () => {
    const r = createMission(seed(), { ...draft, title: ' a ', artistId: 'nope', deadline: NOW.toISOString(), basePoints: 0, ways: [] }, ORG, NOW)
    expect(codes(r).sort()).toEqual(['mission_artist', 'mission_deadline', 'mission_points', 'mission_title', 'mission_ways'])
  })

  it('refuses a bad number of points and a deadline that is not a date', () => {
    expect(codes(createMission(seed(), { ...draft, basePoints: 1.5 }, ORG, NOW))).toEqual(['mission_points'])
    expect(codes(createMission(seed(), { ...draft, basePoints: 5000 }, ORG, NOW))).toEqual(['mission_points'])
    expect(codes(createMission(seed(), { ...draft, deadline: 'tomorrow' }, ORG, NOW))).toEqual(['mission_deadline'])
  })

  it('gives an invitation the single way, whatever was sent', () => {
    const r = must(createMission(seed(), { ...draft, type: 'invitatie', ways: ['ai', 'clipuri'] }, ORG, NOW))
    expect(r.mission.ways).toEqual(['propriu'])
  })

  it('cannot create or propose the retired type "interacțiune"; the types a person can pick are creation and invitation', () => {
    expect(MISSION_TYPES).toEqual(['creare', 'invitatie'])
    expect(codes(createMission(seed(), { ...draft, type: 'interactiune' }, ORG, NOW))).toEqual(['mission_type'])
    expect(codes(proposeMission(seed(), { ...draft, type: 'interactiune' }, artistActor('a-1'), NOW))).toEqual(['mission_type'])
  })
})

describe('closing a mission', () => {
  it('closes it at the moment of the call and keeps that moment on a second call', () => {
    const first = must(closeMission(seed(), 'm-1', ORG, NOW))
    expect(first.mission.closedAt).toBe(NOW.toISOString())
    const second = must(closeMission(first.state, 'm-1', ORG, later(5)))
    expect(second.mission.closedAt).toBe(NOW.toISOString())
  })
  it('is for the label only, and only for a mission that exists', () => {
    expect(codes(closeMission(seed(), 'm-1', artistActor('a-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(closeMission(seed(), 'm-1', fanActor('f-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(closeMission(seed(), 'm-99', ORG, NOW))).toEqual(['mission_missing'])
  })
})

describe('proposals from an artist', () => {
  const { artistId: _a, ...proposal } = draft

  it('keeps the proposal for the artist\'s own act, closed to fans until the organiser decides', () => {
    // the artist of a-2 asks for a mission, even if the form said a-1: the act is theirs
    const { mission, state } = must(proposeMission(seed(), proposal, artistActor('a-2'), NOW))
    expect(mission).toMatchObject({ artistId: 'a-2', review: 'propusa', proposedBy: 'artist' })
    expect(missionState(mission, later(1))).toBe('proposed')
    expect(state.missions.at(-1)?.id).toBe(mission.id)
  })

  it('is for artists only, with an act', () => {
    expect(codes(proposeMission(seed(), proposal, ORG, NOW))).toEqual(['not_allowed'])
    expect(codes(proposeMission(seed(), proposal, fanActor('f-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(proposeMission(seed(), proposal, null, NOW))).toEqual(['not_allowed'])
    expect(codes(proposeMission(seed(), proposal, { role: 'artist' }, NOW))).toEqual(['not_allowed'])
  })

  it('checks the proposal like any mission', () => {
    expect(codes(proposeMission(seed(), { ...proposal, title: '' }, artistActor('a-1'), NOW))).toEqual(['mission_title'])
  })

  it('opens when the organiser approves, and stays closed when declined', () => {
    const proposed = must(proposeMission(seed(), proposal, artistActor('a-1'), NOW))
    const opened = must(reviewMission(proposed.state, proposed.mission.id, 'approve', ORG, NOW))
    expect(opened.mission.review).toBe('aprobata')
    expect(missionState(opened.mission, NOW)).toBe('open')
    const declined = must(reviewMission(proposed.state, proposed.mission.id, 'decline', ORG, NOW))
    expect(missionState(declined.mission, NOW)).toBe('declined')
  })

  it('is decided by the organiser alone, once, and not after its deadline', () => {
    const proposed = must(proposeMission(seed(), proposal, artistActor('a-1'), NOW))
    expect(codes(reviewMission(proposed.state, proposed.mission.id, 'approve', artistActor('a-1'), NOW))).toEqual(['not_allowed'])
    expect(codes(reviewMission(proposed.state, proposed.mission.id, 'approve', fanActor('f-1'), NOW))).toEqual(['not_allowed'])
    const opened = must(reviewMission(proposed.state, proposed.mission.id, 'approve', ORG, NOW)).state
    expect(codes(reviewMission(opened, proposed.mission.id, 'decline', ORG, NOW))).toEqual(['already_decided'])
    expect(codes(reviewMission(proposed.state, proposed.mission.id, 'approve', ORG, later(24 * 5)))).toEqual(['mission_deadline'])
    expect(codes(reviewMission(proposed.state, 'm-99', 'approve', ORG, NOW))).toEqual(['mission_missing'])
  })
})
