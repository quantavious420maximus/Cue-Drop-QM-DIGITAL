import { acts, campaigns, clips, community, products } from './catalog'
import { launchTime } from './missions'
import { appendPoints } from './journal'
import type { FrontrowState, Reward } from './state'

/** Install the local demo catalog once. Never reset existing stock, decisions or profiles. */
export function showcase(state: FrontrowState, now: Date): FrontrowState {
  if (state.missions.some(m => m.id === 'fr-m-0')) return state
  const createdAt = now.toISOString()
  const artists = acts.map((a,i) => state.artists.find(existing => existing.slug === a.slug) ??
    { id: 'fr-a-' + i, slug: a.slug, name: a.name, demo: true })
  const missions = campaigns.map((c,i) => ({
    id: 'fr-m-' + i, artistId: artists[i].id, title: c.title, description: c.category,
    song: '', deadline: new Date(i === 5 ? +launchTime(createdAt) + 86400000 : +now + c.days * 86400000).toISOString(), basePoints: c.points,
    type: 'creare' as const, ways: ['propriu' as const], createdAt, closedAt: null, review: 'aprobata' as const,
    proposedBy: 'organizator' as const, demo: true,
  }))
  const rewards = products.map((p,i): Reward => ({
    id: 'fr-w-' + i, kind: p.kind, name: p.name, description: p.name, cost: p.cost, stock: p.stock,
    minLevel: p.crew ? 'crew' : null, mode: p.kind === 'merch' ? 'auto' : 'cerere', accreditation: p.kind !== 'merch', demo: true,
  }))
  const feedPosts = clips.map((p,i) => ({
    id: 'fr-p-' + i, artistId: artists[p.artist].id, network: p.network, caption: p.caption,
    url: 'https://www.' + p.network + '.com/', createdAt, demo: true,
  }))
  const fans = community.map((f,i) => ({ id: 'fr-f-' + i, name: f.name, codeHash: '', createdAt, demo: true }))
  const submissions = community.map((f,i) => ({
    id: 'fr-s-' + i, missionId: missions[f.artist].id, fanId: fans[i].id, link: 'https://www.tiktok.com/',
    host: 'tiktok' as const, way: 'propriu' as const, status: 'aprobata' as const, rejectReason: null, createdAt,
    decidedAt: createdAt, decidedBy: 'organizator' as const, views: [24100,12800,9400,4200][i], viewsAt: createdAt, viewsSource: 'model' as const,
  }))
  let journal = state.journal
  for (const [i,s] of submissions.entries()) {
    const w = appendPoints(journal, {fanId:s.fanId, delta:missions[community[i].artist].basePoints, reason:'submission_approved', ref:s.id}, now)
    if (w.ok) journal = w.value.journal
  }
  return { ...state, journal, artists: [...state.artists, ...artists.filter(a => !state.artists.includes(a))],
    missions: [...state.missions, ...missions], rewards: [...state.rewards, ...rewards], feedPosts: [...state.feedPosts, ...feedPosts],
    fans: [...state.fans, ...fans], submissions: [...state.submissions, ...submissions] }
}
