/**
 * No number may be spoken that did not come from a tool. The deterministic engine builds its answers from tool results, so it cannot;
 * for the model, every number in its reply must appear in a tool result of the same turn (`ungroundedNumbers`), else the local answer is used.
 */

/** The numbers in a text, as digit strings with thousand and decimal marks removed („4.500” and „4,500” are both „4500”). */
export function numbersIn(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/\d+(?:[.,]\d+)*/g)) out.push(m[0].replace(/[.,]/g, ''))
  // a time like 22:20 is two numbers; \d+ already gives them separately
  return out
}

/** Every number that appears in the tool results (as numbers or inside their text). */
export function numbersOfResults(results: readonly unknown[]): Set<string> {
  const set = new Set<string>()
  const walk = (v: unknown): void => {
    if (typeof v === 'number' && Number.isFinite(v)) {
      for (const n of numbersIn(String(Math.abs(v)))) set.add(n)
      if (!Number.isInteger(v)) set.add(String(Math.round(v)))
    } else if (typeof v === 'string') for (const n of numbersIn(v)) set.add(n)
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  results.forEach(walk)
  return set
}

/** Number words that a model might use instead of digits, Romanian and English. `nouă`, `una`, `o` and `one` are left out: they are also ordinary words. */
const WORDS: Record<string, string> = {
  zero: '0', doi: '2', doua: '2', trei: '3', patru: '4', cinci: '5', sase: '6', sapte: '7', opt: '8', zece: '10', unsprezece: '11', doisprezece: '12', douazeci: '20', treizeci: '30', cincizeci: '50', suta: '100', mii: '1000', mie: '1000', milion: '1000000', milioane: '1000000',
  two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', twenty: '20', thirty: '30', forty: '40', fifty: '50', hundred: '100', hundreds: '100', thousand: '1000', thousands: '1000', million: '1000000', millions: '1000000',
}

const plain = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The numbers a reply says, in digits or in the words above. */
export function numbersSpoken(reply: string): string[] {
  const words = plain(reply).match(/[a-z]+/g) ?? []
  return [...numbersIn(reply), ...words.filter((w) => w in WORDS).map((w) => WORDS[w])]
}

/** The numbers of a reply that no tool result of the turn contains. Empty means the reply is grounded. */
export function ungroundedNumbers(reply: string, results: readonly unknown[]): string[] {
  const allowed = numbersOfResults(results)
  return [...new Set(numbersSpoken(reply).filter((n) => !allowed.has(n)))]
}
