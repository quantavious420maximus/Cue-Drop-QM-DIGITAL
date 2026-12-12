import type { Lang } from './lang'

/**
 * English for the messages the rules of the Clips campaigns and of the one-day Launch hand back: what a form refuses, what a pasted line gets
 * wrong, and the four items of the checklist before a shop is published. The domain writes them in Romanian, once; the two console pages pass
 * them through `trLaunch`. A message not listed (or a name inside one) comes back unchanged. The pasted regulation, its rules and the invented
 * organiser of the example are data, not messages, and stay as they are.
 */
const EXACT: Readonly<Record<string, string>> = {
  // a Clips campaign
  'Locurile unui premiu trebuie să fie numere întregi, de la 1 în sus, în ordine.': 'The places of a prize must be whole numbers, from 1 up, in order.',
  'Un material are nevoie de titlu, de un link care începe cu http și de un tip: interviu, scena sau altul.':
    'A material needs a title, a link that starts with http and a type: interviu (interview), scena (stage) or altul (other).',
  'Alege cel puțin o platformă: YouTube, TikTok sau Instagram.': 'Choose at least one platform: YouTube, TikTok or Instagram.',
  'Campania are nevoie de cel puțin un hashtag obligatoriu.': 'The campaign needs at least one required hashtag.',
  'Perioada nu e validă: data de început trebuie să fie înaintea celei de sfârșit.': 'The period is not valid: the start date must be before the end date.',
  'Pragul de views trebuie să fie un număr întreg, zero sau mai mare.': 'The views threshold must be a whole number, zero or more.',
  'Campania are nevoie de un titlu.': 'The campaign needs a title.',
  'Campania are nevoie de numele evenimentului.': 'The campaign needs the name of the event.',
  'Campania are nevoie de numele organizatorului.': 'The campaign needs the name of the organiser.',
  'Starea campaniei trebuie să fie draft, live sau ended.': 'The campaign status must be draft, live or ended.',
  'Clipul nu există.': 'That clip does not exist.',
  // the launch: the form
  'Scrie numele organizatorului.': 'Write the name of the organiser.',
  'Scrie numele evenimentului.': 'Write the name of the event.',
  'Codul magazinului are 2 până la 30 de litere mici, cifre sau cratime, de exemplu dealul-verde.': 'The shop code has 2 to 30 lowercase letters, digits or hyphens, for example dealul-verde.',
  'Lipește textul regulamentului.': 'Paste the text of the regulation.',
  'Lipește lista de bilete, câte unul pe linie.': 'Paste the list of tickets, one per line.',
  'Listele sunt prea lungi. Poți lipi cel mult 100.000 de caractere în fiecare.': 'The lists are too long. You can paste at most 100,000 characters in each.',
  // the launch: one line of a pasted list
  'Numele biletului lipsește sau e prea lung.': 'The ticket name is missing or too long.',
  'Prețul trebuie să fie un număr mai mare ca 0, în RON, de exemplu 199,50.': 'The price must be a number greater than 0, in RON, for example 199.50.',
  'Taxa trebuie să fie un număr în RON, zero sau mai mare, de exemplu 7,50.': 'The fee must be a number in RON, zero or more, for example 7.50.',
  'Stocul trebuie să fie un număr întreg, zero sau mai mare.': 'The stock must be a whole number, zero or more.',
  'Numărul de zile trebuie să fie un număr întreg între 1 și 14.': 'The number of days must be a whole number between 1 and 14.',
  'Ratele maxime trebuie să fie un număr întreg între 2 și 12, sau câmpul rămâne gol.': 'The maximum instalments must be a whole number between 2 and 12, or the field stays empty.',
  'Data de început trebuie scrisă AAAA-LL-ZZ, de exemplu 2027-07-08.': 'The start date must be written YYYY-MM-DD, for example 2027-07-08.',
  'Numele produsului lipsește sau e prea lung.': 'The product name is missing or too long.',
  'Prețul trebuie să fie un număr în RON, de exemplu 150 sau 150,50.': 'The price must be a number in RON, for example 150 or 150.50.',
  // the launch: the checklist
  'Reguli de confirmat': 'Rules to confirm',
  'Contradicții de rezolvat': 'Contradictions to settle',
  'Linii de bilete cu erori': 'Ticket lines with errors',
  'Produse verificate': 'Products checked',
  'Regulamentul nu a dat nicio regulă de confirmat.': 'The regulation gave no rule to confirm.',
  'Nicio contradicție între regulile regulamentului.': 'No contradiction between the rules of the regulation.',
  'Toate liniile din lista de bilete sunt bune.': 'All the lines of the ticket list are fine.',
  'Niciun bilet bun în listă, deci nu e nimic de publicat.': 'No good ticket in the list, so there is nothing to publish.',
}

const RULES: readonly [RegExp, string][] = [
  [/^Campania (.+) nu există\.$/, 'Campaign $1 does not exist.'],
  [/^Beneficiul (.+) nu există în catalog\.$/, 'The benefit $1 is not in the catalogue.'],
  [/^Locul (\d+) are două premii\.$/, 'Place $1 has two prizes.'],
  [/^Pregătirea (.+) nu există\.$/, 'The draft $1 does not exist.'],
  [/^Magazinul „(.+)” a fost deja publicat\.$/, 'The shop "$1" has already been published.'],
  [/^Magazinul „(.+)” există deja\. Alege alt cod\.$/, 'The shop "$1" already exists. Choose another code.'],
  [/^Produsul (.+) există deja în catalog\.$/, 'The product $1 is already in the catalogue.'],
  [/^Numele organizatorului și al evenimentului pot avea cel mult (\d+) de caractere\.$/, 'The names of the organiser and of the event can have at most $1 characters.'],
  [/^Linia are (\d+) câmpuri, iar un bilet se scrie așa: nume; preț RON; taxă RON; stoc; zile; rate maxime \(poate lipsi\); data de început\.$/, 'The line has $1 fields, and a ticket is written like this: name; price RON; fee RON; stock; days; maximum instalments (may be left out); start date.'],
  [/^Linia are (\d+) câmpuri, iar un produs se scrie așa: nume; tip; preț RON; stoc\.$/, 'The line has $1 fields, and a product is written like this: name; type; price RON; stock.'],
  [/^Biletul „(.+)” apare și pe linia (\d+)\.$/, 'The ticket "$1" also appears on line $2.'],
  [/^Tipul „(.*)” nu există\. Alege unul dintre: ([^.]+)\.$/, 'The type "$1" does not exist. Choose one of: $2.'],
  [/^(\d+) din (\d+) reguli confirmate\.$/, '$1 of $2 rules confirmed.'],
  [/^1 contradicție stă în picioare\.$/, '1 contradiction is still standing.'],
  [/^(\d+) contradicții stau în picioare\.$/, '$1 contradictions are still standing.'],
  [/^1 linie are erori și nu intră în magazin până nu o corectezi\.$/, '1 line has errors and does not go into the shop until you correct it.'],
  [/^(\d+) linii au erori și nu intră în magazin până nu o corectezi\.$/, '$1 lines have errors and do not go into the shop until you correct them.'],
  [/^1 linie din lista de produse are erori\.$/, '1 line of the product list has errors.'],
  [/^(\d+) linii din lista de produse au erori\.$/, '$1 lines of the product list have errors.'],
  [/^1 bilet și 1 produs de verificat înainte de publicare\.$/, '1 ticket and 1 product to check before publishing.'],
  [/^1 bilet și (\d+) produse de verificat înainte de publicare\.$/, '1 ticket and $1 products to check before publishing.'],
  [/^(\d+) bilete și 1 produs de verificat înainte de publicare\.$/, '$1 tickets and 1 product to check before publishing.'],
  [/^(\d+) bilete și (\d+) produse de verificat înainte de publicare\.$/, '$1 tickets and $2 products to check before publishing.'],
]

const one = (text: string): string | null => {
  if (EXACT[text] !== undefined) return EXACT[text]
  for (const [re, to] of RULES) if (re.test(text)) return text.replace(re, to)
  return null
}

/** The parts from `from` on, each a known message that may itself hold full stops followed by a capital („Tipul „x” nu există. Alege unul dintre: …”), or null. */
function segment(parts: readonly string[], from: number): string | null {
  if (from >= parts.length) return ''
  for (let end = parts.length; end > from; end--) {
    const head = one(parts.slice(from, end).join(' '))
    if (head === null) continue
    const rest = segment(parts, end)
    if (rest !== null) return rest === '' ? head : `${head} ${rest}`
  }
  return null
}

export function lookupLaunch(text: string): string | null {
  const whole = one(text)
  if (whole !== null) return whole
  // several problems of one line are joined with a space: split after each full stop that starts a new sentence and look the parts up
  const parts = text.split(/(?<=\.)\s+(?=[A-ZĂÂÎȘȚ])/)
  return parts.length < 2 ? null : segment(parts, 0)
}

export const trLaunch = (lang: Lang, text: string): string => (lang === 'ro' ? text : (lookupLaunch(text) ?? text))
export const knownLaunch = (text: string): boolean => lookupLaunch(text) !== null
