import rawCatalog from '../../lib/creatie-catalog.json'
import roSummaries from '../../lib/creatie-ro.json'
import { NAMES } from '../../lib/creatie-names'
import { wordPicks, type ToolApp } from '../../lib/creatie-tools'
import { isAll } from '../control/scope'
import { L, type Tool } from './base-tools'
import type { QmContext } from './context'
import type { ToolResult } from './types'

const tools = rawCatalog.apps as ToolApp[]
const RO = roSummaries as Record<string, string>

/**
 * Read only: the Creație tools (image, video, sound on the GPU) that fit a request, by their stage names, each with the link that opens the
 * studio on it. Only the owner and the organiser, who can open the team studio; it starts nothing and spends nothing.
 */
function creatieTool(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  if (!isAll(ctx.scope)) return { ok: false, data: {}, error: L(ctx, 'Studioul de creație îl deschid organizatorul și proprietarul.', 'The creative studio is opened by the organiser and the owner.'), denied: true }
  const request = typeof input.request === 'string' ? input.request : ''
  const picks = wordPicks(tools, request).map((id) => {
    const a = tools.find((t) => t.id === id)!
    return { id, name: NAMES[id], what: ctx.lang === 'en' ? a.summary : RO[id] ?? a.summary, link: `/consola/studio/fani?unealta=${id}` }
  })
  if (!picks.length) return { ok: true, data: { picks, said: L(ctx, 'Nu am găsit în Creație o unealtă potrivită. Spune altfel ce vrei să faci.', 'I found no fitting tool in Creație. Say differently what you want to make.') } }
  const [best, ...rest] = picks
  const others = rest.length ? L(ctx, ` Alternative: ${rest.map((p) => p.name).join(', ')}.`, ` Alternatives: ${rest.map((p) => p.name).join(', ')}.`) : ''
  return { ok: true, data: { picks, said: L(ctx, `În Creație: ${best.name}. ${best.what}${others} Linkul o deschide în Studio.`, `In Creație: ${best.name}. ${best.what}${others} The link opens it in the Studio.`) } }
}

export const CREATIE_QM_TOOLS: Tool[] = [{
  name: 'creatie_tool',
  description: 'Recommends a tool of the Creație studio (image, video, sound made on the GPU) for what the person wants to make, by its stage name, with a link that opens it. Read only, starts nothing. Owner and organiser only.',
  input_schema: { type: 'object', properties: { request: { type: 'string', description: 'What the person wants to make, in their words.' } }, required: ['request'], additionalProperties: false },
  run: creatieTool,
}]
