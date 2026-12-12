/** The event a phone link belongs to: its id starts with the event's (`ev1-link-0004`). Null for a link of the demo event. No imports: the gate reads it too. */
export const eventOfLink = (linkId: string): string | null => /^(ev\d+)-link-\d+$/.exec(linkId)?.[1] ?? null
