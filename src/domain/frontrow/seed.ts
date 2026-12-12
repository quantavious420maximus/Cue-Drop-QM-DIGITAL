import { DEMO_BUYERS } from '../demo-seed'
import type { Store } from '../store'
import { confirmReply, linkAccount } from './feed'
import { appendPoints } from './journal'
import { approvalPoints } from './missions'
import { emptyState, type Artist, type Binding, type Fan, type FeedPost, type FrontrowState, type Mission, type Reward, type Submission } from './state'
import { loadState } from './store'
import { modelViews } from './views'

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString()

/**
 * Demo data: two invented artists, four missions, four invented posts of the artists for the feed, a few invented fans. No real person is named and every record carries `demo: true`
 * (the interface says so). The deadlines count from the moment the demo is first started.
 */
export function buildSeed(now: Date): FrontrowState {
  const t = now.getTime()
  const artists: Artist[] = [
    { id: 'a-1', slug: 'sera-voinic', name: 'Sera Voinic', demo: true },
    { id: 'a-2', slug: 'matei-zorila', name: 'Matei Zorilă', demo: true },
  ]
  const fans: Fan[] = [
    { id: 'f-1', name: 'Corina D.', codeHash: '', createdAt: iso(t - 6 * DAY), demo: true },
    { id: 'f-2', name: 'Mihnea T.', codeHash: '', createdAt: iso(t - 5 * DAY), demo: true },
    { id: 'f-3', name: 'Sasha P.', codeHash: '', createdAt: iso(t - 4 * DAY), demo: true },
    { id: 'f-4', name: 'Ilinca R.', codeHash: '', createdAt: iso(t - 3 * DAY), demo: true },
    { id: 'f-5', name: 'Radu M.', codeHash: '', createdAt: iso(t - 6 * DAY), demo: true },
  ]
  const missions: Mission[] = [
    {
      id: 'm-1',
      artistId: 'a-1',
      title: 'Fă un TikTok pe sound-ul piesei „Lumini de neon”',
      description: 'Filmează-te cum vrei, cu piesa în fundal, și lipește linkul postării. Postezi tu, pe contul tău, în afara aplicației.',
      song: 'Lumini de neon',
      deadline: iso(t + 12 * DAY),
      basePoints: 100,
      type: 'creare',
      ways: ['propriu', 'ai', 'clipuri'],
      createdAt: iso(t - 7 * DAY),
      closedAt: null,
      review: 'aprobata',
      proposedBy: 'organizator',
      demo: true,
    },
    {
      id: 'm-2',
      artistId: 'a-1',
      title: 'Fă un reel cu refrenul din „Lumini de neon”',
      description: 'Un reel scurt pe Instagram, cu refrenul în fundal. Postezi tu, pe contul tău, în afara aplicației, și lipești aici linkul.',
      song: 'Lumini de neon',
      deadline: iso(t + 9 * DAY),
      basePoints: 60,
      type: 'creare',
      ways: ['propriu'],
      createdAt: iso(t - 6 * DAY),
      closedAt: null,
      review: 'aprobata',
      proposedBy: 'organizator',
      demo: true,
    },
    {
      id: 'm-3',
      artistId: 'a-2',
      title: 'Adu un prieten la „Ultimul tren”',
      description: 'Trimite piesa unui prieten care nu o știe și pune linkul postării în care o recomanzi.',
      song: 'Ultimul tren',
      deadline: iso(t + 14 * DAY),
      basePoints: 150,
      type: 'invitatie',
      ways: ['propriu'],
      createdAt: iso(t - 5 * DAY),
      closedAt: null,
      review: 'aprobata',
      proposedBy: 'organizator',
      demo: true,
    },
    {
      id: 'm-4',
      artistId: 'a-2',
      title: 'Cântă refrenul din „Ultimul tren” pe scenă',
      description: 'Propunere a artistului: un clip scurt în care fanii cântă refrenul, filmat la un concert sau acasă.',
      song: 'Ultimul tren',
      deadline: iso(t + 10 * DAY),
      basePoints: 120,
      type: 'creare',
      ways: ['propriu'],
      createdAt: iso(t - 1 * DAY),
      closedAt: null,
      review: 'propusa',
      proposedBy: 'artist',
      demo: true,
    },
  ]
  const feedPosts = buildFeedPosts(now)
  // two invented fans are tied to two of the three invented buyers of the shop (who hold tickets), so the console shows both labels: „Are bilet” and „Fără bilet”
  const bindings: Binding[] = [
    { fanId: 'f-1', email: DEMO_BUYERS[0].email, at: iso(t - 5 * DAY) },
    { fanId: 'f-3', email: DEMO_BUYERS[1].email, at: iso(t - 3 * DAY) },
  ]
  let state: FrontrowState = { ...emptyState(now), artists, fans, missions, bindings, feedPosts }

  const sub = (id: string, missionId: string, fanId: string, link: string, host: Submission['host'], status: Submission['status'], ageDays: number, reason: string | null = null): Submission => {
    const createdAt = iso(t - ageDays * DAY)
    const decided = status !== 'de_aprobat'
    const decidedAt = decided ? iso(t - (ageDays - 0.5) * DAY) : null
    return {
      id,
      missionId,
      fanId,
      link,
      host,
      way: 'propriu',
      status,
      rejectReason: reason,
      createdAt,
      decidedAt,
      decidedBy: decided ? 'organizator' : null,
      views: status === 'aprobata' && decidedAt ? modelViews(id, decidedAt, now) : null,
      viewsAt: status === 'aprobata' ? now.toISOString() : null,
      viewsSource: status === 'aprobata' ? 'model' : null,
    }
  }
  const submissions: Submission[] = [
    sub('s-1', 'm-1', 'f-1', 'https://www.tiktok.com/@corina.demo/video/7400000000000000001', 'tiktok', 'aprobata', 4),
    sub('s-2', 'm-1', 'f-2', 'https://www.tiktok.com/@mihnea.demo/video/7400000000000000002', 'tiktok', 'de_aprobat', 1),
    sub('s-3', 'm-1', 'f-3', 'https://www.instagram.com/reel/DEMOsasha3/', 'instagram', 'de_aprobat', 0.5),
    sub('s-4', 'm-2', 'f-1', 'https://www.instagram.com/p/DEMOcorina4/', 'instagram', 'aprobata', 3),
    sub('s-5', 'm-3', 'f-4', 'https://example.com/postare-demo-ilinca', 'altul', 'respinsa', 2, 'Linkul nu duce la o postare publică.'),
  ]
  state = { ...state, submissions }
  // the points of the approved ones come from the same rule the app uses, so the journal of the demo matches its submissions
  for (const s of submissions.filter((x) => x.status === 'aprobata')) {
    const mission = missions.find((m) => m.id === s.missionId)
    if (!mission) continue
    const base = approvalPoints(mission)
    if (base === 0) continue // an interaction with an outside post gives nothing automatic
    const w = appendPoints(state.journal, { fanId: s.fanId, delta: base, reason: 'submission_approved', ref: s.id }, new Date(s.decidedAt ?? now))
    if (w.ok) state = { ...state, journal: w.value.journal }
  }
  // one invented fan arrives with starting points (a plain journal line, shown as such) so the shop can be tried at Superfan level
  const start = appendPoints(state.journal, { fanId: 'f-5', delta: 1200, reason: 'adjustment', ref: 'demo-start-f-5' }, new Date(t - 6 * DAY))
  if (start.ok) state = { ...state, journal: start.value.journal }
  state = { ...state, rewards: buildRewards() }
  // a little life in the feed, made with the same rules the app uses (the simulated link to an account, the reply, the daily limit and the journal all apply)
  const handles: [string, 'tiktok' | 'instagram' | 'youtube', string][] = [
    ['f-2', 'tiktok', 'mihnea.demo'],
    ['f-3', 'instagram', 'sasha.demo'],
    ['f-4', 'tiktok', 'ilinca.demo'],
    ['f-5', 'tiktok', 'radu.demo'],
    ['f-5', 'instagram', 'radu.demo'],
  ]
  for (const [fanId, network, handle] of handles) {
    const r = linkAccount(state, { network, handle }, { role: 'membru', fanId }, new Date(t - 5 * 3_600_000))
    if (r.ok) state = r.value.state
  }
  const replies: [string, string, number][] = [
    ['f-2', 'p-1', 3],
    ['f-2', 's-1', 2.5],
    ['f-4', 'p-1', 2],
    ['f-5', 'p-1', 1.5],
    ['f-5', 'p-2', 1],
  ]
  for (const [fanId, postId, hoursAgo] of replies) {
    const r = confirmReply(state, postId, { role: 'membru', fanId }, new Date(t - hoursAgo * 3_600_000))
    if (r.ok) state = r.value.state
  }
  return state
}

/** Four posts of the invented artists, as the organiser would add them: links with made-up handles and paths (`.demo`, `DEMO...`), none of them a real account or post. */
function buildFeedPosts(now: Date): FeedPost[] {
  const t = now.getTime()
  return [
    { id: 'p-1', artistId: 'a-1', network: 'tiktok', url: 'https://www.tiktok.com/@sera.voinic.demo/video/7400000000000000101', caption: 'Teaser pentru „Lumini de neon”: ce zici de refren?', createdAt: iso(t - 30 * 3_600_000), demo: true },
    { id: 'p-2', artistId: 'a-1', network: 'instagram', url: 'https://www.instagram.com/p/DEMOsera102/', caption: 'Din culise, la repetițiile pentru turneu.', createdAt: iso(t - 22 * 3_600_000), demo: true },
    { id: 'p-3', artistId: 'a-2', network: 'tiktok', url: 'https://www.tiktok.com/@matei.zorila.demo/video/7400000000000000103', caption: '„Ultimul tren” cântat live, într-o sală mică.', createdAt: iso(t - 14 * 3_600_000), demo: true },
    { id: 'p-4', artistId: 'a-2', network: 'youtube', url: 'https://www.youtube.com/watch?v=DEMOmatei104', caption: 'Videoclipul pentru „Ultimul tren”. Vezi-l până la capăt.', createdAt: iso(t - 6 * 3_600_000), demo: true },
  ]
}

/** Four invented rewards: merch is given at once, the other three are requests an organiser decides. No real ticket or access exists behind any of them. */
function buildRewards(): Reward[] {
  return [
    { id: 'w-1', kind: 'merch', name: 'Tricou Frontrow (demo)', description: 'Un tricou cu sigla Frontrow. Se dă pe loc, dacă mai e pe stoc și ai punctele.', cost: 100, stock: 8, minLevel: null, mode: 'auto', accreditation: false, demo: true },
    { id: 'w-2', kind: 'bilet', name: 'Bilet la festival (demo)', description: 'Un loc la un festival al labelului. În demo nu se emite niciun bilet real: apare o acreditare de demo.', cost: 800, stock: 3, minLevel: 'superfan', mode: 'cerere', accreditation: true, demo: true },
    { id: 'w-3', kind: 'meet', name: 'Meet and greet (demo)', description: 'Zece minute cu artistul, după concert. În demo nu se emite acces real: apare o acreditare de demo.', cost: 500, stock: 2, minLevel: 'superfan', mode: 'cerere', accreditation: true, demo: true },
    { id: 'w-4', kind: 'backstage', name: 'Acces backstage (demo)', description: 'Acces în culise la un concert. În demo nu se emite acces real: apare o acreditare de demo.', cost: 600, stock: 2, minLevel: null, mode: 'cerere', accreditation: true, demo: true },
  ]
}

/** Puts the demo data into the store when the collection is empty; a store that already holds Frontrow is left as it is, apart from the rewards it may be missing. */
export function seedFrontrow(store: Store, now: Date): void {
  if (store.frontrow.size === 0) return loadState(store, buildSeed(now))
  // a store seeded before the shop existed (a saved file, a saved remote row) gets the rewards and nothing else: its fans and points stay as they are
  if (![...store.frontrow.values()].some((r) => r.kind === 'reward')) for (const value of buildRewards()) store.frontrow.set(`reward:${value.id}`, { kind: 'reward', value })
  // a store written before the feed was links (no post of an artist at all) gets the four invented posts, when the invented artists they belong to are still there; nothing else of it changes
  if (![...store.frontrow.values()].some((r) => r.kind === 'feedpost')) {
    for (const value of buildFeedPosts(now)) {
      const artist = store.frontrow.get(`artist:${value.artistId}`)
      if (artist?.kind === 'artist' && artist.value.demo) store.frontrow.set(`feedpost:${value.id}`, { kind: 'feedpost', value })
    }
  }
  // the same for the ties to the demo buyers: a store with no tie at all gets the two of the seed (when its invented fans are still there and the buyers are free)
  if (![...store.frontrow.values()].some((r) => r.kind === 'binding')) {
    const demo = (id: string) => { const f = store.frontrow.get(`fan:${id}`); return f?.kind === 'fan' && f.value.demo }
    const at = now.toISOString()
    if (demo('f-1')) store.frontrow.set('binding:f-1', { kind: 'binding', value: { fanId: 'f-1', email: DEMO_BUYERS[0].email, at } })
    if (demo('f-3')) store.frontrow.set('binding:f-3', { kind: 'binding', value: { fanId: 'f-3', email: DEMO_BUYERS[1].email, at } })
  }
}
