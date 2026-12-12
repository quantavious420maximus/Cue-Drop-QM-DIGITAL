import type { ReactNode } from 'react'
import { PageMotion } from '../components/ds/page-motion'

/** A template (unlike a layout) mounts again on every navigation: the page cross-fades in with a few pixels of rise. */
export default function Template({ children }: { children: ReactNode }) {
  return <PageMotion>{children}</PageMotion>
}
