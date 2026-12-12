/** The surfaces that open on the right of the map in Event Control. Only one at a time: they would sit on top of each other. */
export type RightPanel = 'messages' | 'qm'

/** What a press on a trigger does: it opens its surface (closing the other one), or closes it when it was the open one. */
export const toggled = (current: RightPanel | null, which: RightPanel): RightPanel | null => (current === which ? null : which)

/** What opening `which` does when it is asked to be open or closed explicitly (QM opens itself when an answer arrives). */
export const setOpen = (current: RightPanel | null, which: RightPanel, open: boolean): RightPanel | null => (open ? which : current === which ? null : current)

/** The pixels of the map the open right-hand surface covers: that of the open one only, so a surface that just closed cannot leave a stale width behind. */
export const rightCover = (open: RightPanel | null, covers: Record<RightPanel, number>): number => (open === null ? 0 : Math.max(0, covers[open] ?? 0))

/** The widest the right-hand drawer may be so it does not reach the one on the left: the room between them, never narrower than the smallest readable width. */
export const rightMaxWidth = (leftCoverPx: number): string => (leftCoverPx > 0 ? `max(16rem, calc(100% - ${Math.round(leftCoverPx)}px - 0.75rem))` : '100%')
