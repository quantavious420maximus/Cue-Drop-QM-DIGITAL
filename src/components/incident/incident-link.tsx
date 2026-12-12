'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ComponentProps } from 'react'

/** Only carry the time of the map between incident pages. A log's start time belongs to that log alone. */
export function IncidentLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const params = useSearchParams()
  const clock = new URLSearchParams()
  if (href.startsWith('/control') || /^\/consola\/(semnale|jurnal|incident)(?:[/?]|$)/.test(href)) {
    for (const key of ['t', 'viteza']) {
      const value = params.get(key)
      if (value) clock.set(key, value)
    }
  }
  const link = clock.size ? href + (href.includes('?') ? '&' : '?') + clock.toString() : href
  return <Link {...rest} href={link} />
}
