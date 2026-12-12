import { blockOf, type Block, type ClipFigures, type Top } from './figures'

/**
 * Demo history, so the page is not empty before anybody has clicked a link. It is written here as constants, never in the store, and every figure
 * of it is shown as „seed demo”, in a series of its own. Nothing of it was ever opened, added to a cart or bought; the names are invented.
 */
const AVERAGE_ORDER: number = 55_300

const clip = (n: number, song: string, artist: string, campaign: string | null, opens: number, carts: number, orders: number): ClipFigures => ({
  origin: 'seed',
  clip_id: `seed-${n}`,
  song,
  artist,
  campaign_id: campaign === null ? null : `seed-campanie-${campaign}`,
  campaign: campaign === null ? null : `Campanie de demo ${campaign}`,
  live: true,
  opens,
  carts,
  orders,
  value: orders * AVERAGE_ORDER,
})

export const SEED_CLIPS: readonly ClipFigures[] = [
  clip(1, 'Valul (seed)', 'Artist de demo A', '1', 640, 96, 31),
  clip(2, 'Marea (seed)', 'Artist de demo A', '1', 410, 52, 14),
  clip(3, 'Nisipul (seed)', 'Artist de demo B', '2', 280, 29, 6),
  clip(4, 'Soare (seed)', 'Artist de demo B', null, 120, 9, 0),
]

const SEED_TOP: Top = { holders: 1800, joined: 214, campaign_clips: 96, clips_made: 4, clips_approved: 4, clips_live: 4, clips_opened: 4 }

const SEED_PARTICIPANTS: Record<string, number> = { 'seed-campanie-1': 150, 'seed-campanie-2': 64 }

export function seededBlock(): Block {
  return blockOf('seed', SEED_TOP, SEED_CLIPS.map((c) => ({ ...c })), (id) => SEED_PARTICIPANTS[id] ?? null)
}
