export type CardArt = 'badge' | 'payment' | 'ticket' | 'refund' | 'film' | 'box' | 'mic' | 'shield' | 'chart' | 'report' | 'people' | 'pin' | 'truck' | 'tasks' | 'chat' | 'check' | 'building' | 'gate'

// Card illustrations use the same light source and bevel. Priority is encoded separately by the status badge.
export const colours: Record<CardArt, [string, string, string]> = {
  truck: ['#e1faff', '#64bfff', '#2161b5'],
  tasks: ['#fff8dd', '#ffab53', '#ce5720'],
  chat: ['#eff8ff', '#74b6ff', '#365cd2'],
  check: ['#f2fffc', '#60ddb4', '#108264'],
  building: ['#eaffff', '#69cdc9', '#1b737e'],
  gate: ['#e6f4ff', '#6fb8fa', '#245593'],
  badge: ['#ffefe1', '#ff884d', '#a13b18'],
  payment: ['#fff3c8', '#ffbd54', '#a8530d'],
  ticket: ['#f2ebff', '#ae8aff', '#6333b4'],
  refund: ['#def5ff', '#68b1ff', '#265eb0'],
  film: ['#ffeff4', '#ff809e', '#b2255b'],
  box: ['#eefffc', '#4dd6c0', '#0c7568'],
  chart: ['#fff0d9', '#ff9b54', '#9c4019'],
  pin: ['#e0f6ff', '#63b8ff', '#2960aa'],
  mic: ['#f6ebff', '#bd93ff', '#6537c6'],
  report: ['#fbf2ff', '#c398fc', '#873aca'],
  people: ['#e7eaff', '#969eff', '#484796'],
  shield: ['#fff4ee', '#ff8b72', '#ac3d29'],
}

export const ink = {
  reflection: '#221d2a', shadow: '#171119', tyre: '#192749', shade: '#061c22',
} as const
