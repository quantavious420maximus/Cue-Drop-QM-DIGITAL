import { inventedName } from './names'
import type { Level, Shift } from './types'

/** The organiser itself: every post in the command building belongs to it. */
export const ORGANIZER = 'Organizator'

/** One invented contractor and the posts that are its people: a department and, where the department's work is split between firms, a role or a place. */
interface Provider {
  name: string
  departments: string[]
  /** Only the posts whose title matches (the gate control of the gates department, not its bracelet desk). */
  roles?: RegExp
  /** Only the posts at a work point whose id matches (the food stands that firm runs). */
  places?: RegExp
}

/**
 * The invented companies that supply the outsourced services, by department code (the two digits of the document).
 * Obviously fictional: nobody can take one of them for a real company. A post at the command building is the organiser's even in these departments.
 * The first match wins, so the specific rules come before the general ones: lighting before stage production, the bars' firm before the food court's,
 * the firm of stands 6 to 10 before the one of the rest.
 * A contractor of the accounts whose departments have no post on the ground (rigging, energy, waste, mobility, artist transport) is not here:
 * those posts all sit in the command building and are the organiser's own coordinators, so that firm has no people in the structure.
 */
const PROVIDERS: Provider[] = [
  { name: 'Paza Demo Unu SRL', departments: ['46', '47'] },
  { name: 'Paza Demo Nord SRL', departments: ['54'], roles: /scanner|șef poartă|redirectare/i },
  { name: 'Medic Demo Doi SRL', departments: ['49'] },
  { name: 'Lumini Demo Alfa SRL', departments: ['32'] },
  { name: 'Scena Demo Trei SRL', departments: ['29', '31', '33', '34', '35', '36'] },
  { name: 'Băuturi Demo Eta SRL', departments: ['60'] },
  { name: 'Catering Demo Delta SRL', departments: ['61'], places: /^stand-(6|7|8|9|10)$/ },
  { name: 'Gustări Demo Patru SRL', departments: ['61'] },
  { name: 'Curat Demo Cinci SRL', departments: ['63'] },
  { name: 'Sanitar Demo Șase SRL', departments: ['64'] },
]

export const PROVIDER_NAMES: string[] = [...new Set(PROVIDERS.map((p) => p.name))]

/** The employer of a post: the organiser at the command building, the provider of the service on the ground. */
export function employerOf(departmentCode: string, onGround: boolean, title = '', workPointId = ''): string {
  if (!onGround) return ORGANIZER
  const match = PROVIDERS.find((p) => p.departments.includes(departmentCode) && (!p.roles || p.roles.test(title)) && (!p.places || p.places.test(workPointId)))
  return match?.name ?? ORGANIZER
}

/** How many different invented names there are. Past this the names would repeat. */
export const NAME_CAPACITY = 1600

/** The invented holder of the nth post: a different name for every post. */
export const holderOf = (index: number): string => inventedName(index % NAME_CAPACITY)

/** The invented substitute of the nth post: never the holder, because 7n + 523 can never equal n modulo 1600. */
export const substituteOf = (index: number): string => inventedName((index * 7 + 523) % NAME_CAPACITY)

/** Whether a post has a substitute: from the team lead up. */
export const hasSubstitute = (level: Level): boolean => level !== 'executie'

const ROTATION: Shift[] = ['A', 'B', 'C']

/** The shift of the nth post of a work point (counted in the order of the document), spread evenly over A, B and C. */
export const shiftOf = (atCentral: boolean, indexInPoint: number): Shift => (atCentral ? 'birou' : ROTATION[indexInPoint % ROTATION.length])

/** Whether `shift` is on at the wall-clock hour of `now`. The same convention as the programme: the hour is the one written in `now`. */
export function isOn(shift: Shift, now: Date): boolean {
  const h = now.getUTCHours()
  switch (shift) {
    case 'A':
      return h >= 7 && h < 15
    case 'B':
      return h >= 15 && h < 23
    case 'C':
      return h >= 23 || h < 7
    case 'birou':
      return h >= 9 && h < 18
  }
}
