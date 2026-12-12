/**
 * The last minute (23:59) of a calendar day `YYYY-MM-DD` in Bucharest time, as an instant; null for anything that is not such a day.
 * Bucharest is UTC+2 in winter and UTC+3 in summer, so the offset is the one that really lands on that day at 23:59 there.
 */
export function endOfDayBucharest(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  for (const offset of ['+02:00', '+03:00']) {
    const d = new Date(`${day}T23:59:00${offset}`)
    if (Number.isNaN(d.getTime())) return null
    const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]))
    if (`${p.year}-${p.month}-${p.day}` === day && p.hour === '23' && p.minute === '59') return d
  }
  return null
}
