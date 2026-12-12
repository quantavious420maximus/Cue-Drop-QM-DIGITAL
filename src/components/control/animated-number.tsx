'use client'

import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n/client'

/** The same number, counted to its new value over a short while (at once when less motion was asked). Text that is not a number is shown as it is. */
export function AnimatedNumber({ value, suffix = '' }: { value: string; suffix?: string }) {
  const { num } = useT()
  const match = /^(\d+)(%?)$/.exec(value.trim())
  const target = match ? Number(match[1]) : Number.NaN
  const unit = match?.[2] ?? ''
  const numeric = match !== null
  const [shown, setShown] = useState(numeric ? target : 0)
  const from = useRef(shown)
  useEffect(() => {
    if (!numeric) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      from.current = target
      const id = requestAnimationFrame(() => setShown(target))
      return () => cancelAnimationFrame(id)
    }
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900)
      const e = 1 - Math.pow(1 - t, 3)
      const v = begin + (target - begin) * e
      from.current = v
      setShown(Math.round(v))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, numeric])
  return <span className="tabular-nums">{numeric ? `${num(shown)}${unit}${suffix}` : value}</span>
}
