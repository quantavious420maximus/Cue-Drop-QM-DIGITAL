'use client'

import { useEffect, useState } from 'react'
import { locationSales } from './location-sales'
import type { Sale } from './map-layers'

export function useLocationSales(enabled: boolean, at: string | null, source: string, playing: boolean) {
  const [snapshot, setSnapshot] = useState<{ key: string; rows: Sale[] | null } | null>(null)
  // Avoid a request every frame. Pausing or scrubbing reads the precise time.
  const instant = playing && at ? new Date(Math.floor(Date.parse(at) / 300_000) * 300_000).toISOString() : at
  const key = source + ':' + (instant ?? 'now')
  useEffect(() => {
    if (!enabled) return
    let disposed = false
    const load = () => void locationSales(instant).catch(() => null).then(rows => {
      if (!disposed) setSnapshot({ key, rows })
    })
    load()
    const timer = instant === null ? setInterval(load, 15000) : undefined
    return () => { disposed = true; clearInterval(timer) }
  }, [enabled, instant, key])
  return enabled && snapshot?.key === key ? snapshot.rows : undefined
}
