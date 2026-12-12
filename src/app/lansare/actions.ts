'use server'

import { waitingRoom, type WaitingRoomView } from '../../lib/antifrauda'
import { withStore } from '../../twin/request'

/** One poll of the waiting room: where the session stands now. Joins the queue the first time. */
export async function waitingRoomAction(sessionId: string): Promise<WaitingRoomView> {
  return withStore(async (store) => {
    return waitingRoom(store, sessionId, new Date())
  })
}
