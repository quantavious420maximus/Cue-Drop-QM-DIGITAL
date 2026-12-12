/**
 * The clock at the door (CTO audit 2.4 and 2.6). An event carries two times and only one of them is Scena's own:
 *  - `ts`, the sender's: when it says the thing happened. Scena cannot trust it; it keeps it (as an instant in UTC) and counts the event in the minute it names;
 *  - `received_at`, Scena's: the instant the batch reached the door, read once per request on the server and passed down. It is never taken from the
 *    request, never from the demo clock (the simulated time, the `clock_paused` switch, the time cursor): those say what the screens show, not when a byte arrived.
 * The sender's time is judged against Scena's receive time, in one place, so that every layer says the same thing.
 */

/** A sender's clock may run this far ahead of Scena's: the event is taken. One millisecond more and it is `ts_future`. */
export const MAX_FUTURE_MS = 10 * 60_000
/** Nothing older than this is taken (a replay of yesterday is not live data; after an outage the producer resends within the day). One millisecond more is `ts_past`. */
export const MAX_PAST_MS = 24 * 60 * 60_000

export type TsVerdict = 'ok' | 'ts_future' | 'ts_past'

/** How far the sender's time is from Scena's receive time, in ms: positive when the sender is ahead. */
export const skewMs = (tsMs: number, receivedAtMs: number): number => tsMs - receivedAtMs

/** Whether the sender's time is within what Scena takes, judged at the receive time. */
export function judgeTs(tsMs: number, receivedAtMs: number): TsVerdict {
  const skew = skewMs(tsMs, receivedAtMs)
  if (skew > MAX_FUTURE_MS) return 'ts_future'
  if (skew < -MAX_PAST_MS) return 'ts_past'
  return 'ok'
}
