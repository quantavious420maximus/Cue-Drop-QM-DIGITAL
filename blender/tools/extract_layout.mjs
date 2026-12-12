// Reads the festival layout straight from the app's source (src/domain/structura/layouts.ts) and writes blender/layout.json,
// so the Blender map stands on the same coordinates as the 3D map in the app. Run: node blender/tools/extract_layout.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const src = readFileSync(join(root, 'src/domain/structura/layouts.ts'), 'utf8')

const between = (start, end) => {
  const a = src.indexOf(start)
  if (a < 0) throw new Error(`marker not found: ${start}`)
  const b = src.indexOf(end, a + start.length)
  if (b < 0) throw new Error(`end marker not found: ${end}`)
  return src.slice(a + start.length, b)
}

const helpers = `
const rect = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 })
const area = (id, kind, label, x0, z0, x1, z1, rows) => ({ id, kind, label, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0, ...(rows ? { rows } : {}) })
const line = (id, kind, label, r, ...path) => ({ id, kind, label, x: path[0][0], z: path[0][1], path, r })
const dot = (id, kind, label, x, z, r) => ({ id, kind, label, x, z, ...(r ? { r } : {}) })
`
const beachSrc = '{' + between('const BEACH: Record<string, Placed> = {', '\n}\n')  + '\n}'
const decorSrc = '[' + between('export const BEACH_DECOR: readonly DecorItem[] = [', '\n]\n') + '\n]'
const BEACH = vm.runInNewContext(`${helpers}; (${beachSrc})`)
const DECOR = vm.runInNewContext(`${helpers}; (${decorSrc})`)
;[52, 56, 60, 64, 68].forEach((x, i) => {
  BEACH[`Stand ${i + 1}`] = { x, z: 24, name: `Food Corner ${i + 1}` }
  BEACH[`Stand ${i + 6}`] = { x, z: 29, name: `Food Corner ${i + 6}` }
})

const KINDS = [['Scenă', 'scena'], ['Poartă', 'poarta'], ['Bar', 'bar'], ['Magazin', 'magazin'], ['Punct info', 'punct_info'], ['Bloc sanitar', 'bloc_sanitar'], ['Sector', 'sector'], ['Central', 'central'], ['Stand', 'stand']]
const points = Object.entries(BEACH).map(([key, p]) => {
  const kind = KINDS.find(([prefix]) => key.startsWith(prefix))?.[1] ?? 'generic'
  return { key, kind, name: p.name ?? key, x: p.x, z: p.z, ...(p.facing ? { facing: p.facing } : {}), ...(p.size ? { size: p.size } : {}), ...(p.rect ? { rect: p.rect } : {}) }
})

const out = { source: 'src/domain/structura/layouts.ts', layout: 'beach-please-2026', metres_per_unit: 5, points, decor: DECOR }
writeFileSync(join(root, 'blender/layout.json'), JSON.stringify(out, null, 1))
console.log(`layout.json: ${points.length} points, ${DECOR.length} decor items`)
