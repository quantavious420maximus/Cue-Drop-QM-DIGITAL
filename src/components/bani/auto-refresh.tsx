'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** In Live the page reads its numbers again every few seconds, but never while the tab is hidden and never faster than asked. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter()
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) router.refresh()
    }, seconds * 1000)
    return () => clearInterval(t)
  }, [router, seconds])
  return null
}
