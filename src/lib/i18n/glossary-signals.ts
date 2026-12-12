import type { Lang } from './lang'

/**
 * English for what the domain writes on „Ce arde azi”: the three sentences of the day and the titles and details of the signals
 * (`domain/consola/summary.ts`, `domain/consola/signals.ts`). The names inside (an act, a document, a rule key, a person's question) are kept
 * as they are. A sentence this glossary does not know comes back unchanged.
 */
const SOURCE: Readonly<Record<string, string>> = { Juridic: 'Legal', Suport: 'Support', Clipuri: 'Clips', 'Recomandări': 'Recommendations', 'Anti-fraudă': 'Anti-fraud', 'Logistică': 'Logistics', Lansare: 'Launch' }
const src = (s: string): string => SOURCE[s] ?? s
const n = (count: string, one: string, many: string): string => `${count} ${count === '1' ? one : many}`

/** The kinds of problem of the incident log, as they stand after the name of the place („Bar 3: stoc scăzut”). */
const ISSUE: Readonly<Record<string, string>> = {
  'sector aglomerat': 'crowded sector',
  'coadă la poartă': 'queue at the gate',
  'stoc scăzut': 'low stock',
  'bloc sanitar indisponibil': 'toilet block unavailable',
  'artist întârziat': 'artist late',
  'coadă înainte de scenă': 'queue before the stage',
  'sector la final de noapte': 'sector at the end of the night',
  'fluxuri încrucișate': 'crossing flows',
  'factură restantă': 'overdue invoice',
  'buget depășit': 'budget exceeded',
  'coadă raportată din teren': 'queue reported from the field',
  'lipsă de stoc raportată din teren': 'stock shortage reported from the field',
  'incident raportat din teren': 'incident reported from the field',
  'cerere de ajutor din teren': 'request for help from the field',
}

const EXACT: Readonly<Record<string, string>> = {
  'Observat': 'Noticed',
  'Decizie': 'Decision',
  'Trimis': 'Sent',
  'Confirmat': 'Confirmed',
  'Refuzat sau fără răspuns': 'Refused or no answer',
  'Ajuns la loc': 'Arrived',
  'Anunț': 'Announcement',
  'Încheiat': 'Closed',
  'Informare': 'Information',
  'Cifrele au coborât sub prag: zona s-a degajat.': 'The figures dropped below the threshold: the area has cleared.',
  'Problema s-a încheiat.': 'The problem is over.',
  'A primit și pleacă.': 'Received, leaving now.',
  'Fără răspuns în fereastra de timp.': 'No answer within the time window.',
  'Anulează concertul': 'Cancel the concert',
  'Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.': 'Nothing is burning today. No contradiction, no open case and no overdue task. You can work on what you planned.',
  'Regulile se contrazic, deci răspunsul nu poate fi dat din regulament. Îl hotărăște un om.': 'The rules contradict each other, so the answer cannot be given from the regulations. A person decides it.',
  'Nu există o regulă confirmată pentru această întrebare.': 'There is no confirmed rule for this question.',
  'Încercările au primit un pas în plus sau au mers în coada lentă. Un om poate debloca un cont.': 'The attempts got an extra step or went to the slow queue. A person can unblock an account.',
  'Artistul a anunțat organizatorul și așteaptă un răspuns. Hotărăște ce se întâmplă mai departe.': 'The artist told the organiser and is waiting for an answer. Decide what happens next.',
}

const RULES: readonly [RegExp, (m: RegExpMatchArray) => string][] = [
  // the incident log: its titles and the lines it writes
  [/^(EXERCIȚIU · )?Evacuare: (.+)$/, (m) => `${m[1] ? 'EXERCISE · ' : ''}Evacuation: ${m[2]}`],
  [/^Problema apare la (.+?)\.(?: Decide: (.+)\.)?$/, (m) => `The problem appears at ${m[1]}.${m[2] ? ` Decides: ${m[2]}.` : ''}`],
  [/^Problema e preluată: (.*)$/, (m) => `The problem is taken: ${m[1]}`],
  [/^Cerere către (.+): mergi la (.+) \(de la (.+)\)\.$/, (m) => `Request to ${m[1]}: go to ${m[2]} (from ${m[3]}).`],
  [/^Nu poate: (.+)\.$/, (m) => `Cannot: ${m[1]}.`],
  [/^A ajuns la (.+)\.$/, (m) => `Arrived at ${m[1]}.`],
  [/^Anunț către participanți: „(.+)”\.$/, (m) => `Announcement to attendees: "${m[1]}".`],
  // an artist incident: the options of the organiser
  [/^Mută cu (\d+)(?: de)? minute?$/, (m) => `Move by ${n(m[1], 'minute', 'minutes')}`],
  [/^Mută în alt interval liber: (.+)$/, (m) => `Move to another free slot: ${m[1]}`],
  [/^Înlocuiește cu (.+)$/, (m) => `Replace with ${m[1]}`],
  [/^Atinge (\d+) transport(?:uri)?, (\d+) sarcin[ăi] și (\d+) bilete? de o zi\.$/, (m) => `It touches ${n(m[1], 'transport', 'transports')}, ${n(m[2], 'task', 'tasks')} and ${n(m[3], 'one-day ticket', 'one-day tickets')}.`],
  [/^Azi (este un semnal|sunt (\d+) semnale), iar (niciunul nu e urgent|unul e urgent|(\d+) sunt urgente)\. Cele mai multe vin de la (.+?): (\d+) semnale?\. Începe cu (.+?), fiindcă acolo e cel mai grav\.$/, (m) =>
    `Today there ${m[2] ? `are ${m[2]} signals` : 'is one signal'}, and ${m[4] ? `${m[4]} are urgent` : m[3] === 'unul e urgent' ? 'one is urgent' : 'none is urgent'}. Most come from ${src(m[5])}: ${n(m[6], 'signal', 'signals')}. Start with ${src(m[7])}, because that is where it is most serious.`],
  [/^Contradicție la „(.+)”$/, (m) => `Contradiction on "${m[1]}"`],
  [/^Reguli de confirmat în „(.+)”$/, (m) => `Rules to confirm in "${m[1]}"`],
  [/^(\d+) regul[ăi] așteaptă confirmarea unui om\. Până atunci nu se aplică\.$/, (m) => `${n(m[1], 'rule is', 'rules are')} waiting for a person to confirm. Until then ${m[1] === '1' ? 'it does' : 'they do'} not apply.`],
  [/^Caz de suport deschis: „(.+)”$/, (m) => `Open support case: "${m[1]}"`],
  [/^(\d+) clip(?:uri)? așteaptă moderarea$/, (m) => `${n(m[1], 'clip is', 'clips are')} waiting for moderation`],
  [/^Campania „(.+)”: clipurile marcate nu intră în clasament până nu le verifică un om\.$/, (m) => `The campaign "${m[1]}": flagged clips do not enter the ranking until a person checks them.`],
  [/^Lansare în desfășurare: (\d+) încerc(?:are oprită|ări oprite)$/, (m) => `Launch under way: ${n(m[1], 'attempt stopped', 'attempts stopped')}`],
  [/^Rețea de (\d+) conturi legate între ele$/, (m) => `A network of ${m[1]} linked accounts`],
  [/^Sarcină întârziată: (.+)$/, (m) => `Overdue task: ${trSignal('en', m[1])}`],
  [/^Sarcină în următoarele 3 zile: (.+)$/, (m) => `Task due in the next 3 days: ${trSignal('en', m[1])}`],
  // the tasks a decision of Event Control gives the people it sends (`domain/control/take.ts`)
  [/^Mergi la (.+) și ajută la degajarea fluxului$/, (m) => `Go to ${m[1]} and help clear the flow`],
  [/^Du marfă la (.+)$/, (m) => `Take stock to ${m[1]}`],
  [/^Verifică (.+) și pune blocul din nou în funcțiune$/, (m) => `Check ${m[1]} and put the block back in service`],
  [/^Responsabil: (.+)\. Termen: (.+)\.$/, (m) => `Owner: ${m[1]}. Due: ${m[2]}.`],
  [/^Lansarea „(.+)” nu e pregătită$/, (m) => `The launch "${m[1]}" is not ready`],
  [/^De rezolvat: (.+)\.$/, (m) => `To resolve: ${m[1]}.`],
  [/^(\d+) articol(?:e au| are) stoc și nicio ofertă acceptată$/, (m) => `${n(m[1], 'item has', 'items have')} stock and no accepted offer`],
  [/^Program mutat: (.+)$/, (m) => `Programme moved: ${m[1]}`],
  [/^De la (.+) la (.+)\. (\d+) fan(?:i anunțați| anunțat)\.$/, (m) => `From ${m[1]} to ${m[2]}. ${n(m[3], 'fan notified', 'fans notified')}.`],
  [/^(.+) nu mai poate ajunge$/, (m) => `${m[1]} can no longer make it`],
  [/^(.+) întârzie (\d+)(?: de)? minute?$/, (m) => `${m[1]} is ${n(m[2], 'minute', 'minutes')} late`],
  [/^Incident în lucru: (.+)$/, (m) => `Incident in progress: ${m[1]}`],
  [/^(\d+) din (\d+) sarcin[ăi] sunt gata\.$/, (m) => `${m[1]} of ${n(m[2], 'task', 'tasks')} done.`],
  [/^(.+) în (.+) și (.+) în (.+)$/, (m) => `${m[1]} in ${m[2]} and ${m[3]} in ${m[4]}`],
  // „Bar 3: stoc scăzut”: a place and a kind of problem; anything else with a colon is left to the caller
  [/^(.+): ([^:]+)$/, (m) => (ISSUE[m[2]] ? `${m[1]}: ${ISSUE[m[2]]}` : m[0])],
]

/** Whether the glossary has an English for `text`, for the tests. */
export const knownSignal = (text: string): boolean => text in EXACT || trSignal('en', text) !== text

/** `text` in `lang`: unchanged in Romanian, in English when this glossary knows the sentence, unchanged otherwise. */
export function trSignal(lang: Lang, text: string): string {
  if (lang === 'ro' || !text) return text
  if (text in EXACT) return EXACT[text]
  for (const [re, build] of RULES) {
    const m = text.match(re)
    if (!m) continue
    const out = build(m)
    if (out !== text) return out
  }
  return text
}
