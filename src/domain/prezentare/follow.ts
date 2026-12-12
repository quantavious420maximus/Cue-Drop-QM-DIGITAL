/** One word of the prompter: as shown, as compared (lower case, no diacritics, no punctuation), and the sentence it belongs to. */
export interface PromptWord {
  text: string
  key: string
  line: number
}

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The comparable words of a heard or written text. */
export function tokens(text: string): string[] {
  return plain(text)
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter(Boolean)
}

export function wordsOf(lines: readonly string[]): PromptWord[] {
  return lines.flatMap((line, i) =>
    line
      .split(/\s+/)
      .filter(Boolean)
      .map((text) => ({ text, key: tokens(text)[0] ?? '', line: i })),
  )
}

/** How far ahead a heard word may match: a swallowed word or two is skipped, a word from much later is not taken as progress. */
export const LOOKAHEAD = 3

/** The index of the next word to say, after hearing `heard` from position `at`. */
export function follow(words: readonly PromptWord[], at: number, heard: string): number {
  let i = at
  for (const t of tokens(heard)) {
    for (let j = i; j < Math.min(words.length, i + LOOKAHEAD); j++) {
      if (words[j].key === t) {
        i = j + 1
        break
      }
    }
  }
  return i
}
