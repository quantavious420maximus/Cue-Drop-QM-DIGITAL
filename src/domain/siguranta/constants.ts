/**
 * The assumptions of the safety module, each in one place with what it is and where it comes from. The platform only computes and proposes:
 * the decision belongs to the safety officer, and none of these figures replaces the real emergency plan of the event.
 */

/** Persons per metre of clear width per minute through an exit on level ground. Source: the Green Guide (Guide to Safety at Sports Grounds, UK), 82 on level surfaces and 66 on stepped ones, as cited by the Sports Grounds Safety Authority (sgsa.org.uk, page on egress). Read from that secondary source on 2026-11-27, the edition has to be checked. */
export const FLOW_PER_M_PER_MIN = 82

/** Walking speed of an evacuating crowd along an alley, metres per second. Ipoteză de demo (the literature gives about 1 to 1,5 m/s for dense crowds; 1 is the careful end). */
export const WALK_SPEED_MS = 1

/** Seconds before people start to move after the order (alarm, hearing, deciding). Ipoteză de demo. */
export const REACTION_SECONDS = 90

/**
 * Square metres of one square unit of the layout. The layout is a 100 by 100 square for the perimeter the organisers announced at about
 * 21 ha (presă, 2026), so one unit squared is 210.000 m² / 10.000 = 21 m². The sheet itself says the map is not to scale: every area and length
 * that comes from here is an estimate and is shown as one.
 */
export const M2_PER_UNIT2 = 21
export const M_PER_UNIT = Math.sqrt(M2_PER_UNIT2)

/** The share of a sector's area where people can stand (the rest: alleys, the stage, bars, stands, toilets, buildings). Ipoteză de demo. */
export const USABLE_SHARE = 0.4

/**
 * Clear width of each gate, metres. The terrain sheet gives no widths, so every figure is an ipoteză de demo: an entrance is taken as a
 * row of lanes opened wide in an emergency, a Fast Lane as one wide lane.
 */
export const GATE_WIDTH_M = { intrare: 12, fast: 4, other: 6 } as const

/** How many people the exit routes are drawn for at most (the plan lists the busiest routes only). */
export const MAX_ROUTES = 6

export const DEMO_NOTE = 'Plan de demo. Decizia de evacuare aparține responsabilului de siguranță; platforma doar calculează și propune. Lățimile porților, viteza de mers și suprafețele sunt ipoteze de demo.'
