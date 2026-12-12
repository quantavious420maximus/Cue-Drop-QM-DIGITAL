/**
 * The one rule about what QM carries out at once for the owner.
 *
 * A complete order of the OWNER (what, how many, where: the tool has everything it needs and asks nothing back) that only moves the festival's own people or
 * stock is carried out in the turn that gives it: the people are sent, the restock order is placed, and the answer says who went, that they have the notice and
 * accepted, and how long the way is. It is journalled as `qm.direct`.
 *
 * Nothing else is covered by this rule, whoever asks:
 * - an order that is not complete (no place, an unclear place, an unknown department) is answered with one short question;
 * - what reaches the public is always confirmed first: an evacuation, its end, and any announcement (to the participants or on the screens);
 * - the other heavy actions (the volume of a stage, a passage) keep their „Confirmi?”;
 * - several orders in one message keep their one common „Da”, and a proposal QM itself makes (after looking through a camera) is still only a proposal.
 * Every other session keeps exactly what it had before this rule: it is about the owner alone.
 */

/** The orders the owner's complete request runs at once. */
export const DIRECT_FOR_OWNER: readonly string[] = ['send_people', 'move_people', 'reinforce_place', 'recall_people', 'request_restock']

/** What is confirmed first for everybody, the owner included: it reaches the public. */
export const ALWAYS_CONFIRMED: readonly string[] = ['start_evacuation', 'end_evacuation', 'announce_participants', 'announce']

export interface DirectAsk {
  /** `owner`, or `<role>:<sub>`. */
  who: string
  tool: string
  /** The order has everything it needs: the tool did not ask anything back. */
  complete: boolean
}

/** Whether this order is one the owner's word alone carries out. Pure. */
export function runsDirect(ask: DirectAsk): boolean {
  if (ask.who !== 'owner' || !ask.complete) return false
  if (ALWAYS_CONFIRMED.includes(ask.tool)) return false
  return DIRECT_FOR_OWNER.includes(ask.tool)
}
