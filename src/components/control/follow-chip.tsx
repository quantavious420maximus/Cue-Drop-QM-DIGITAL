'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { followSnapshot, secondsLeft, stopFollowing, subscribeFollow } from '../harta3d/follow-store'
import { useT } from '../../lib/i18n/client'

/**
 * Over the map, while the camera goes with the people just sent: how many, where to, and in how many seconds the last one arrives. „Stop” gives the camera back.
 * It says „simulated” when the positions come from the simulation (they always do in the demo).
 */
export function FollowChip({ placeName, simulated, x }: { placeName: (id: string) => string; simulated: boolean; x: number }) {
  const { t } = useT()
  const group = useSyncExternalStore(subscribeFollow, followSnapshot, () => null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!group) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [group])
  if (!group) return null
  const left = secondsLeft(group.arrivesAt, now)
  return (
    <div className="follow-chip" role="status" data-testid="follow-chip" data-to={group.to} style={{ left: `${x}px` }}>
      <span className="follow-chip-dot" aria-hidden="true" />
      <span>
        {group.count === 1 ? t('ctl.follow.one', { place: placeName(group.to) }) : t('ctl.follow.line', { n: group.count, place: placeName(group.to) })} · {left > 0 ? t('ctl.follow.eta', { s: left }) : t('ctl.follow.arrived')}
        {simulated && <span className="follow-chip-sim"> · {t('ctl.simulated')}</span>}
      </span>
      <button type="button" className="follow-chip-stop" onClick={() => stopFollowing(group.key)} data-testid="follow-stop">
        {t('ctl.follow.stop')}
      </button>
    </div>
  )
}
