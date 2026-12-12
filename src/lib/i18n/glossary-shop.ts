import type { Lang } from './lang'

/**
 * English for the messages the shop's own rules hand back when something is refused: the cart, the coupon, the e-mail, the instalments, the
 * stock, the launch queue and the verification step, plus the few the artist's page can get back (a refused role, a bad delay). The domain
 * writes them in Romanian, once; the pages that show them pass them through `trShop`. A message not listed (or a name inside one) comes back unchanged.
 */
const EXACT: Readonly<Record<string, string>> = {
  'Coșul a fost deja plasat ca fiind comandă.': 'This cart has already been placed as an order.',
  'Cantitatea trebuie să fie un număr întreg pozitiv.': 'The quantity must be a positive whole number.',
  'Linia din coș nu există.': 'That line is not in the cart.',
  'Adresa de e-mail nu este validă.': 'That email address is not valid.',
  'Coșul este gol.': 'Your cart is empty.',
  'Nu ai niciun coș.': 'You have no cart.',
  'Adaugă o adresă de e-mail înainte de plată.': 'Add an email address before paying.',
  'Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul.': 'A launch is under way. Go to the waiting room first and come back when it is your turn.',
  'Mai avem nevoie de un pas de verificare. Introdu codul de 6 cifre din pagina de plată.': 'We need one more verification step. Enter the 6-digit code from the payment page.',
  'Comanda ta e în coada de verificare. Nu trebuie să faci nimic acum: te lăsăm să mergi mai departe imediat ce îți vine rândul.':
    'Your order is in the review queue. You do not need to do anything now: we let you through as soon as it is your turn.',
  'Coșul acesta nu are de făcut un pas de verificare.': 'This cart has no verification step to do.',
  'Codul nu este cel afișat în pagină. Încearcă din nou.': 'The code is not the one shown on the page. Try again.',
  'Planul de rate nu mai are rate de plătit.': 'The instalment plan has no instalments left to pay.',
  'Comanda aceasta nu este plătită în rate.': 'This order is not paid in instalments.',
  // the artist's page
  'Rolul tău nu are voie să facă asta.': 'Your role is not allowed to do this.',
  'Nu găsesc actul acesta în program.': 'I cannot find this act in the programme.',
  'Alege „Întârzii” sau „Nu mai pot ajunge”.': 'Choose "I am late" or "I can no longer make it".',
  'Alege un motiv: transport, sănătate, tehnic sau altul.': 'Choose a reason: transport, health, technical or other.',
  'Organizatorul a hotărât deja și echipele lucrează. Nu mai poți schimba anunțul acum.': 'The organiser has already decided and the teams are working. You can no longer change the message now.',
}

const RULES: readonly [RegExp, string][] = [
  [/^Coșul (.+) nu există\.$/, 'Cart $1 does not exist.'],
  [/^Produsul (.+) nu există\.$/, 'Product $1 does not exist.'],
  [/^Produsul (.+) nu mai există\.$/, 'Product $1 no longer exists.'],
  [/^(.+) nu se poate cumpăra\.$/, '$1 cannot be bought.'],
  [/^Stoc insuficient pentru (.+)\.$/, 'Not enough stock for $1.'],
  [/^Codul (.+) nu există\.$/, 'The code $1 does not exist.'],
  [/^Codul (.+) a expirat\.$/, 'The code $1 has expired.'],
  [/^Codul (.+) a fost folosit de prea multe ori\.$/, 'The code $1 has already been used the most times it allows.'],
  [/^Plata în (\d+) rate nu mai este disponibilă pentru acest coș\.$/, 'Paying in $1 instalments is no longer available for this cart.'],
  [/^Plata în (\d+) rate nu este disponibilă pentru acest coș\.$/, 'Paying in $1 instalments is not available for this cart.'],
  [/^Fanul (.+) nu există\.$/, 'Fan $1 does not exist.'],
  [/^Scrie câte minute întârzii, un număr întreg între (\d+) și (\d+)\.$/, 'Enter how many minutes late, a whole number between $1 and $2.'],
  [/^Nota poate avea cel mult (\d+) de caractere\.$/, 'The note can have at most $1 characters.'],
]

/** Several messages for one field are joined with a space, so each sentence is looked up on its own. */
const one = (text: string): string | null => {
  if (EXACT[text] !== undefined) return EXACT[text]
  for (const [re, to] of RULES) if (re.test(text)) return text.replace(re, to)
  return null
}

export function lookupShop(text: string): string | null {
  const whole = one(text)
  if (whole !== null) return whole
  // a joined message: split after each full stop that starts a new sentence and translate each part
  const parts = text.split(/(?<=\.)\s+(?=[A-ZĂÂÎȘȚ])/)
  if (parts.length < 2) return null
  const out = parts.map(one)
  return out.every((p) => p !== null) ? out.join(' ') : null
}

export const trShop = (lang: Lang, text: string): string => (lang === 'ro' ? text : (lookupShop(text) ?? text))
export const knownShop = (text: string): boolean => lookupShop(text) !== null
