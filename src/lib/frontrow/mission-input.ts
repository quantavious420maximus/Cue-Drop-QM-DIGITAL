import { MISSION_TYPES, WAYS, type MissionType, type Way } from '../../domain/frontrow/state'
import type { NewMission } from '../../domain/frontrow/missions'
import { endOfDayBucharest } from '../../domain/frontrow/time'

export const text = (fd: FormData, key: string): string => String(fd.get(key) ?? '')

/** The mission a form describes (without the artist: the organiser's form names one, an artist's act comes from the session). A bad deadline answers with its code. */
export function missionInput(fd: FormData): Omit<NewMission, 'artistId'> | { codes: string[] } {
  const deadline = endOfDayBucharest(text(fd, 'deadline'))
  if (!deadline) return { codes: ['mission_deadline'] }
  const type = text(fd, 'type') as MissionType
  return {
    title: text(fd, 'title'),
    description: text(fd, 'description'),
    song: text(fd, 'song'),
    deadline: deadline.toISOString(),
    basePoints: Number(text(fd, 'points')),
    type: MISSION_TYPES.includes(type) ? type : ('' as MissionType),
    ways: fd.getAll('ways').map(String).filter((w): w is Way => (WAYS as readonly string[]).includes(w)),
  }
}
