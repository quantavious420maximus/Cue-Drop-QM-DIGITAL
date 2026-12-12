import { applyReadings } from '../../src/domain/clipuri/sync'
import type { Store } from '../../src/domain/store'

/** One new reading of the first `n` clips, as the „Citește acum” button would write it. */
export function readClipsNow(store: Store, at: Date, n: number): void {
  for (const clip of [...store.clips.values()].slice(0, n)) {
    const account = store.accounts.get(clip.account_id)
    if (!account) continue
    const views = [...store.snapshots.values()].filter((s) => s.clip_id === clip.id).length * 100 + 1000
    applyReadings(
      store,
      clip.campaign_id,
      [{ account_id: account.id, remote: [{ external_id: clip.external_id, url: clip.url, caption: clip.caption, published_at: clip.published_at ?? '', view_count: views, like_count: views / 20, comment_count: 1, owner_external_id: account.external_id }] }],
      at,
    )
  }
}
