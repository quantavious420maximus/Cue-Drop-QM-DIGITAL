import { buildOrganisation } from '../../domain/structura/seed'
import { NAMES } from '../../lib/creatie-names'
import { realTools } from '../../lib/creatie-tools'
import catalog from '../../lib/creatie-catalog.json'
import type { Lang } from '../../lib/i18n/lang'

// This page describes the demo layout. It must not depend on a live event,
// expose personnel records or connect to a GPU just to count tools.
const structure = buildOrganisation()
const tools = realTools(catalog.apps)
const directionNames = [
  'Leadership & coordination', 'Legal & permits', 'Finance & procurement', 'Artists & booking',
  'Technical production', 'Infrastructure & logistics', 'Safety & medical', 'Access & mobility',
  'Food, bars & environment', 'Partnerships', 'Marketing & media', 'Staff, technology & data',
]

export function storyData(lang: Lang) {
  const { directions, departments, subdepartments, posts } = structure
  return {
    workflows: tools.length,
    examples: ['poster', 'cinema-video', 'music'].map(id => ({ id, name: NAMES[id] })),
    departmentCount: departments.length,
    teamCount: subdepartments.length,
    postCount: posts.length,
    branches: directions.map(dir => ({
      name: lang === 'ro' ? dir.name : directionNames[dir.nr - 1] ?? dir.name,
      nr: dir.nr,
      departments: departments.filter(dep => dep.direction_id === dir.id).map(dep => ({
        id: dep.id, code: dep.code, name: dep.name, lead: dep.head_title,
        units: subdepartments.filter(unit => unit.department_id === dep.id).map(unit => unit.name),
      })),
    })),
  }
}

export type StoryData = ReturnType<typeof storyData>
