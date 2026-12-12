'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { endpoint } from './network'

/**
 * The owner's laptop joins the live opening by itself. Mounted in the root layout for the owner's session only: while the tab is on show it asks, every
 * second and a half, whether a presentation is on, and when the phone has started one it opens the screen. A phone never becomes the screen (it holds the
 * remote), and neither does a page shown inside another (the shop the screen itself displays).
 */
export function LiveFollower() {
  const path = usePathname()
  const router = useRouter()
  useEffect(() => {
    if (path === '/prezentare/tv' || path.startsWith('/telecomanda')) return
    if (window.self !== window.top) return
    if (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900) return
    let off = false
    let timer: ReturnType<typeof setTimeout>
    const ask = async () => {
      if (!document.hidden) {
        try {
          const response = await fetch(endpoint + '?watch=1', { cache: 'no-store', signal: AbortSignal.timeout(6000) })
          if (response.status === 403) return // not the owner any more: stop asking
          if (response.ok && (await response.json()).live && !off) return router.push('/prezentare/tv')
        } catch { /* the next question may get through */ }
      }
      if (!off) timer = setTimeout(ask, 1500)
    }
    timer = setTimeout(ask, 400)
    return () => { off = true; clearTimeout(timer) }
  }, [path, router])
  return null
}
