import type { ReactNode } from 'react'

/**
 * The scrolling frame of the feed: one card to a screen. Its height is what is left of the screen (the page around it is laid out to be exactly the screen, see
 * `.ds-feedpage` in ds.css), so nothing is measured in script. It takes focus with the keyboard, so the arrow keys and Page Down move it.
 */
export function FeedFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="ds-snapfeed" tabIndex={0} aria-label={label} data-testid="snapfeed">
      {children}
    </section>
  )
}
