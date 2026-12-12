import { BASE_TOOLS, fail, L, type Tool } from './base-tools'
import type { QmContext } from './context'
import { CAMERA_TOOLS, setProposalExecutor } from './camera-tools'
import { CREATIE_QM_TOOLS } from './creatie-tool'
import { KNOW_TOOLS } from './know-tools'
import { ORDER_TOOLS } from './order-tools'
import { RECORD_TOOLS } from './record-tools'
import type { ToolResult, ToolSpec } from './types'
import { append } from '../journal'
import { runsDirect } from './direct'

/** Every tool of QM: the base ones, with the orders that send people replaced by the general ones (any place, any role, a name, a purpose, recall). */
const replaced = new Set(ORDER_TOOLS.map((t) => t.name))
export const TOOLS: Tool[] = [...BASE_TOOLS.filter((t) => !replaced.has(t.name)), ...ORDER_TOOLS, ...KNOW_TOOLS, ...RECORD_TOOLS, ...CAMERA_TOOLS, ...CREATIE_QM_TOOLS]

export const TOOL_SPECS: ToolSpec[] = TOOLS.map(({ name, description, input_schema }) => ({ name, description, input_schema }))
export const toolByName = (name: string): Tool | undefined => TOOLS.find((t) => t.name === name)
export const isHeavy = (name: string): boolean => toolByName(name)?.heavy === true
/** Reads, but ends in a question that a „Da” may carry out. */
export const confirms = (name: string): boolean => toolByName(name)?.confirms === true
export const isWrite = (name: string): boolean => toolByName(name)?.writes === true

/** Runs one tool for a session. The input is never trusted: every name is resolved and every place checked against the session's scope. */
export function runTool(ctx: QmContext, name: string, input: unknown): ToolResult & { _replies?: { name: string; seconds: number; text: string }[] } {
  const tool = toolByName(name)
  if (!tool) return fail(ctx.lang === 'en' ? 'I do not have that tool.' : 'Nu am unealta asta.')
  const clean = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {}
  // the screen looks at another moment: it can be asked about, not told to do anything (a turn brings the screen back to now first, see `turn.ts`)
  if (tool.writes && ctx.viewing) return fail(L(ctx, 'Vizualizezi un alt moment decât acum, așa că nu fac nimic. Acțiunile se fac doar în prezent. Spune-mi „înapoi la acum”.', 'You are looking at another moment than now, so I am not doing anything. Actions happen only in the present. Tell me “back to now”.'))
  try {
    const result = tool.run(ctx, clean)
    // the owner's complete order was carried out by this very turn (see `direct.ts`): the journal says so, and the answer is the direct one
    if (result.ok && result.wrote && !result.pending && !ctx.confirmed && !ctx.preview && runsDirect({ who: ctx.who, tool: name, complete: true })) {
      append(ctx.store, { type: 'qm.direct', actor: ctx.actor_post_id, subject: `qm:${name}`, data: { tool: name, label: `QM a executat direct comanda proprietarului (${name}).`, decision_id: result.data.decision_id ?? null, work_point_id: result.data.place_id ?? null }, synthetic: true }, ctx.now)
      result.data.direct = true
    }
    return result
  } catch {
    return fail(L(ctx, 'Nu am putut face asta acum.', 'I could not do that right now.'))
  }
}

// a „Da” to a camera proposal runs the proposed order through the same path as any order
setProposalExecutor((ctx, tool, input) => runTool(ctx, tool, input))
