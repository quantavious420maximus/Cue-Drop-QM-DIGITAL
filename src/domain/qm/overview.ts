import { isAll } from '../control/scope'
import { stockAt } from '../financiar/stock'
import type { QmContext } from './context'
import type { ToolResult } from './types'
import { normalize } from './resolve'

const products: [RegExp, string][] = [
  [/\b(apa|water)\b/, 'apa'], [/\b(limonada|lemonade)\b/, 'limonada'], [/\bcola\b/, 'cola'],
  [/\b(bere draft|draft beer)\b/, 'bere draft'], [/\b(bere la sticla|bottled beer)\b/, 'bere la sticla'],
  [/\b(bere|beer)\b/, 'bere'], [/\b(cidru|cider)\b/, 'cidru'], [/\b(vin|wine)\b/, 'vin'],
  [/\bcocktail\w*\b/, 'cocktailuri'], [/\b(energizant\w*|energy drinks?)\b/, 'energizant'],
  [/\b(gheata|ice)\b/, 'gheata'], [/\bhotdogs?\b/, 'hotdog'], [/\bburger\w*\b/, 'burger'],
  [/\b(cartofi|fries)\b/, 'cartofi'], [/\b(paste|pasta)\b/, 'paste'], [/\bvegan\w*\b/, 'vegan'],
  [/\b(inghetata|ice cream)\b/, 'inghetata'], [/\b(sosuri|sauces)\b/, 'sosuri'],
]
export const productIn = (text: string) => products.find(([re]) => re.test(text.replace(/ice cream/g,'inghetata')))?.[1]

export function overview(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const en = ctx.lang === 'en'
  const missing = (error: string) => ({ok:false, data:{}, error, nodata:true})
  const visible = (id: string) => isAll(ctx.scope) || ctx.scope.work_point_ids.has(id)
  const trace = ctx.trace()
  const t = trace[trace.length - 1]
  if (!t || t.data?.no_data) return missing(en ? 'No data for this moment.' : 'Nu am date pentru acest moment.')
  const source = ctx.live ? (en ? 'Live feed, estimates possible.' : 'Sursă live, cu posibile estimări.') : (en ? 'Simulation.' : 'Simulare.')
  const answer = (text: string, data: Record<string, unknown>, id?:string): ToolResult =>
    ({ok:true, data:{...data, said:source+' '+text}, ...(id ? {focus:{id}} : {})})
  if (input.metric === 'queue') {
    const rows = input.kind === 'gate' ? t.gates : [...t.gates, ...t.bars, ...t.stands]
    const first = rows.filter(r=>visible(r.id)).sort((a,b)=>b.queue-a.queue)[0]
    if (!first) return missing(en ? 'No queue data in your area.' : 'Nu am date despre cozi în zona ta.')
    const name = ctx.store.workPoints.get(first.id)?.display_name ?? first.id
    return answer(first.queue ? (en ? 'Longest queue: '+name+', '+first.queue+' people.' : 'Cea mai mare coadă este la '+name+', '+first.queue+' persoane.') : (en ? 'No queues.' : 'Nu sunt cozi.'), {name,queue:first.queue},first.id)
  }
  const places = stockAt(ctx.store,ctx.now).filter(p=>visible(p.work_point_id) &&
    (!input.place || input.place === p.work_point_id) && (!input.kind || p.kind === input.kind))
  if (!places.length) return missing(en ? 'No inventory in this scope.' : 'Nu am stocuri pentru selecția ta.')
  if (input.metric === 'lowest') {
    const p = places.sort((a,b)=>a.level-b.level)[0]
    const pct = Math.round(p.level*100)
    return answer((en ? 'Lowest stock: ' : 'Cel mai mic stoc: ')+p.name+', '+pct+'%.', {place:p.name,pct},p.work_point_id)
  }
  const query = normalize(String(input.product ?? ''))
  const product = productIn(query) ?? query
  const totals = new Map<string,number>()
  for (const p of places) for (const row of p.rows) {
    if (product && !normalize(row.name).includes(product)) continue
    const key = product ? row.name+' · '+row.unit : row.unit
    totals.set(key,(totals.get(key) ?? 0)+row.qty)
  }
  if (!totals.size) return missing(en ? 'Product not found.' : 'Nu găsesc produsul în stoc.')
  const values = [...totals].map(([key,n])=>n.toLocaleString(en?'en-US':'ro-RO')+' '+key).join(', ')
  const area = places.length === 1 ? places[0].name : places.length+(en ? ' locations' : ' puncte')
  return answer((en?'Stock across ':'Stoc la ')+area+': '+values+'.', {totals:Object.fromEntries(totals), locations:places.length})
}
