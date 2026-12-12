'use server'

import { currentAccess } from '../../lib/session'
import { activeOf } from '../../twin/active'
import { readStore } from '../../twin/request'
import { quickFind, type FindGroup } from './quick-find'

/**
 * The server side of the quick jump: who is asking is read from the session of the request (never from an argument), and `quickFind` returns
 * only titles and addresses of what that session may open. Nobody signed in, or a role with no part of the organisation, gets an empty list.
 * While a prepared event is the active one the demo event's people and places are not this browser's to jump to: nothing is found.
 */
export async function quickFindAction(text: string): Promise<FindGroup[]> {
  const access = await currentAccess()
  if (!access || typeof text !== 'string') return []
  const store = await readStore()
  if ((await activeOf(store)).kind !== 'demo') return []
  return quickFind(store, access, text, new Date())
}
