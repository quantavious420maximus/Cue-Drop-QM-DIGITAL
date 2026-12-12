import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { acts, products, community, clips, picture } from '../../src/domain/frontrow/catalog'
import { launchTime, submissionPoints } from '../../src/domain/frontrow/missions'
import { showcase } from '../../src/domain/frontrow/showcase'
import { feedPointsToday, reactToFan } from '../../src/domain/frontrow/feed'
import { rankArtist } from '../../src/domain/frontrow/leaderboard'
import { appendPoints } from '../../src/domain/frontrow/journal'
import { requestReward, shopRows } from '../../src/domain/frontrow/rewards'
import { fanActor, must, NOW, seed } from './helpers'

describe('FrontRow fan screens', () => {
  it('keeps existing data, installs once, and resolves every catalog photo', () => {
    const base = seed()
    const state = showcase(base,NOW)
    expect(showcase(state,NOW)).toBe(state)
    expect(state.missions).toHaveLength(base.missions.length+6)
    expect(state.rewards).toHaveLength(base.rewards.length+16)
    expect(state.rewards.slice(0,base.rewards.length)).toEqual(base.rewards)
    const keys = new Set(['cover', ...[...acts,...products,...community,...clips].map(item => item.photo), ...community.map(item => item.avatar)])
    for (const key of keys) {
      for (const size of [96,400,960] as const) expect(existsSync('public'+picture(key,size)),key).toBe(true)
    }
  })
  it('uses the proof timestamp for the 18:00 Bucharest launch bonus', () => {
    const m = showcase(seed(),new Date('2026-12-12T13:00:00Z')).missions.find(m=>m.id==='fr-m-5')!
    expect(submissionPoints(m,'2026-12-12T15:59:59Z')).toBe(75)
    expect(submissionPoints(m,'2026-12-12T16:00:00Z')).toBe(150)
    expect(submissionPoints(m,'2026-12-12T17:00:00Z')).toBe(75)
    expect(launchTime('2026-03-28T17:00:00Z').toISOString()).toBe('2026-03-29T15:00:00.000Z')
  })
  it('credits likes and comments once and rejects self-reactions', () => {
    const state = showcase(seed(),NOW)
    const fan = fanActor('f-2')
    const post = 'fr-s-0'
    expect(reactToFan(state,post,'like','',fanActor('fr-f-0'),NOW).ok).toBe(false)
    const liked = must(reactToFan(state,post,'like','',fan,NOW))
    expect(liked.given).toBe(2)
    expect(reactToFan(liked.state,post,'like','',fan,NOW).ok).toBe(false)
    const commented = must(reactToFan(liked.state,post,'comment','Super!',fan,NOW))
    expect(feedPointsToday(commented.state,'f-2',NOW)).toBe(feedPointsToday(state,'f-2',NOW)+4)
    expect(rankArtist(commented.state,'fr-a-0',{kind:'month',key:'2026-12'}).find(r=>r.fanId==='f-2')?.points).toBe(4)
    expect(rankArtist(commented.state,'fr-a-0',{kind:'month',key:'2026-11'})).toEqual([])
  })
  it('caps the combined feed and resets at Bucharest midnight', () => {
    const state = showcase(seed(),NOW)
    state.replies = Array.from({length:10},(_,i)=>({id:'rp-'+i,fanId:'f-2',postId:'p-'+i,points:5,capped:false,simulated:true,at:NOW.toISOString()}))
    expect(must(reactToFan(state,'fr-s-0','like','',fanActor('f-2'),NOW)).given).toBe(0)
    expect(feedPointsToday(state,'f-2',new Date('2026-12-01T22:00:00Z'))).toBe(0)
  })
  it('reserves the displayed Crew price and keeps the original catalog intact', () => {
    const state = showcase(seed(),NOW)
    const id = 'fr-w-0'
    expect(shopRows(state,'f-5').find(r=>r.reward.id===id)?.blocker).toBe('level_too_low')
    state.journal = must(appendPoints(state.journal,{fanId:'f-5',delta:8000,reason:'adjustment',ref:'crew'},NOW)).journal
    expect(shopRows(state,'f-5').find(r=>r.reward.id===id)?.reward.cost).toBe(6400)
    expect(must(requestReward(state,id,fanActor('f-5'),NOW)).request.cost).toBe(6400)
    expect(state.rewards.find(w=>w.id===id)?.cost).toBe(8000)
  })
})
