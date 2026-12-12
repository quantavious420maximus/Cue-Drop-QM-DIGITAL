import type { Lang } from './lang'

/**
 * English for the fixed Romanian strings the domain hands to the money pages, the Jackpot page and the director's wall: notes, day labels,
 * product names, export titles, pane titles, the Jackpot brain's notices and the edit trail. Exact strings first, then a few templates whose
 * captured names and numbers are kept as they are. Anything not listed (a person's text, a proper name) comes back unchanged.
 */
const EXACT: Readonly<Record<string, string>> = {
  // why a clip of a participant is not counted in a clips campaign (the participant's own page)
  'Clipul nu e postat în perioada campaniei.': 'The clip was not posted during the campaign.',
  'Platforma aceasta nu e acceptată în campanie.': 'This platform is not accepted in the campaign.',
  'Contul nu e verificat. Pune codul tău personal în descrierea unui clip de pe cont.': 'The account is not verified. Put your personal code in the description of a clip on the account.',
  'Încă nu a fost citit.': 'It has not been read yet.',
  'Un om verifică acest clip înainte să intre în clasament.': 'A person checks this clip before it enters the ranking.',
  'Clipul a fost scos de un moderator.': 'The clip was removed by a moderator.',
  'Un om verifică contul înainte ca clipurile să intre în clasament.': 'A person checks the account before the clips enter the ranking.',
  // the structure builder: the totals of a comparison and the templates of a new event
  'Direcții': 'Divisions',
  'Departamente': 'Departments',
  'Subdepartamente': 'Sub-departments',
  'Posturi': 'Posts',
  'Puncte de lucru': 'Work points',
  'Festival mediu 20k': 'Mid-size festival 20k',
  'Concert în arenă': 'Arena concert',
  'Seară de muzică clasică în amfiteatru': 'Classical music evening in an amphitheatre',
  'Conferință': 'Conference',
  'Organigrama de acum, fără nicio reducere: 12 direcții, toate departamentele, șase scene.': 'The org chart as it is now, with nothing cut: 12 divisions, every department, six stages.',
  'Trei scene, două sectoare, o treime din baruri și standuri; fără departamentele care există doar la scară mare.': 'Three stages, two sectors, a third of the bars and stands; without the departments that only exist at large scale.',
  'O scenă, două sectoare, două porți; fără camping, construcții temporare, apă și iluminat de amplasament.': 'One stage, two sectors, two gates; no camping, temporary structures, water or site lighting.',
  'O scenă, un sector, o poartă; echipe mai mici (doi oameni sub fiecare șef), fără food court, merch și parteneriate comerciale mari.': 'One stage, one sector, one gate; smaller teams (two people under each lead), no food court, merch or large commercial partnerships.',
  'O sală principală, o poartă, două puncte de informare; fără partea artistică, baruri, scenografie și camping.': 'One main hall, one gate, two information points; no artistic side, bars, set design or camping.',
  // revenue and partners notes
  'Evenimentele nu au putut fi citite acum.': 'The events could not be read right now.',
  'Din plățile primite de la producători. Încărcările nu vin ca evenimente, așa că nu se arată. Produsele sunt unitățile ieșite din stoc.':
    'From the payments the producers sent. Top-ups do not arrive as events, so they are not shown. Products are the units that left stock.',
  'Cifre simulate din mulțimea din jurul fiecărui loc, cu aceeași rată de plată pe care o trimite emițătorul demo. Încărcările sunt un model (112% din cheltuieli), nu un eveniment.':
    'Simulated figures from the crowd around each place, at the same payment rate the demo emitter sends. Top-ups are a model (112% of spending), not an event.',
  'ziua precedentă': 'the previous day',
  'ziua precedentă (simulată)': 'the previous day (simulated)',
  'Ziua de azi': 'Today',
  'Ziua precedentă': 'Previous day',
  'Din pingurile primite, în ultimele minute. Istoricul, vârfurile și timpul de stat nu se păstrează în Live: câmpul agregat nu ține trasee.':
    'From the pings received in the last few minutes. History, peaks and dwell time are not kept in Live: the aggregated field keeps no tracks.',
  'Cifre simulate din câmpul de căldură agregat (celule de 4 unități, doar cele cu cel puțin 20 de oameni).': 'Simulated figures from the aggregated heat field (cells of 4 units, only those with at least 20 people).',
  // confirming a revenue recommendation
  'Recomandările de venit sunt pentru organizator și pentru șeful Financiar.': 'Revenue recommendations are for the organiser and the head of Finance.',
  'Recomandarea nu mai e valabilă: cifrele s-au schimbat. Reîncarcă pagina.': 'This recommendation no longer holds: the figures changed. Reload the page.',
  'Recomandarea a fost deja confirmată.': 'This recommendation was already confirmed.',
  'Anunțul către participanți îl trimite organizatorul. Spune-i oferta sau cere-i să o confirme.': 'The organiser sends announcements to participants. Tell them about the offer or ask them to confirm it.',
  'Nu există un post în numele căruia să se scrie decizia.': 'There is no post in whose name the decision can be written.',
  'Anunțul a plecat către participanții din zonă.': 'The announcement went out to attendees in the zone.',
  'Produsul nu mai e în lista celor care se termină.': 'The product is no longer on the list of those running out.',
  'Cererea de marfă așteaptă aprobarea postului de deasupra.': 'The stock request is waiting for the post above to approve it.',
  'Barul nu mai există.': 'The bar no longer exists.',
  'Decizia e în registru. Mută barul din pagina locului.': "The decision is in the log. Move the bar from the place's page.",
  'Recomandare necunoscută.': 'Unknown recommendation.',
  // products of the bars and stands
  'Apă plată 0,5 L': 'Still water 0.5 L',
  'Limonadă 0,4 L': 'Lemonade 0.4 L',
  'Cola 0,33 L': 'Cola 0.33 L',
  'Bere draft': 'Draught beer',
  'Bere la sticlă 0,5 L': 'Bottled beer 0.5 L',
  'Cidru 0,33 L': 'Cider 0.33 L',
  'Vin spritz': 'Wine spritz',
  'Mix pentru cocktailuri': 'Cocktail mix',
  'Energizant 0,25 L': 'Energy drink 0.25 L',
  Gheață: 'Ice',
  Hotdog: 'Hot dog',
  Burger: 'Burger',
  'Cartofi prăjiți': 'Fries',
  'Porție de paste': 'Pasta portion',
  'Bol vegan': 'Vegan bowl',
  Înghețată: 'Ice cream',
  'Sosuri și condimente': 'Sauces and condiments',
  buc: 'pcs',
  // the equipment of a bar or a stand, and the fixed terms of a contract
  'Casă de marcat': 'Till',
  'casă de marcat': 'till',
  'Dozator de bere': 'Beer tap',
  'dozator de bere': 'beer tap',
  'Plită sau gril': 'Hob or grill',
  'plită sau gril': 'hob or grill',
  Frigider: 'Fridge',
  frigider: 'fridge',
  Avans: 'Advance',
  // Creierul: the names of the links between two things, and yes/no
  'administrată de': 'managed by',
  'al departamentului': 'of the department',
  'angajat de': 'employed by',
  'cu firma': 'with the firm',
  'cântă la': 'plays at',
  'duce la': 'goes to',
  furnizor: 'supplier',
  'la locul': 'at the place',
  'lucrează la': 'works at',
  'ocupat de': 'held by',
  'ocupă postul': 'holds the post',
  'pentru contractul': 'for the contract',
  'pentru departamentul': 'for the department',
  'răspunde în fața': 'answers to',
  'răspunde': 'answers',
  'semnat pentru organizator de': 'signed for the organiser by',
  'în departamentul': 'in the department',
  'în direcția': 'in the division',
  'în echipa': 'in the team',
  'în tura': 'on shift',
  'ținut la': 'kept at',
  da: 'yes',
  nu: 'no',
  'Livrare și montaj': 'Delivery and set-up',
  'Recepție și închidere': 'Acceptance and closing',
  // export titles
  'Încasări pe oră': 'Takings by hour',
  'Încasări pe zi': 'Takings by day',
  'Locuri după încasări': 'Places by takings',
  'Produse după unități': 'Products by units',
  'Bilete (comenzi de test)': 'Tickets (test orders)',
  'Recomandări de venit': 'Revenue recommendations',
  'Trafic pe parteneri': 'Partner footfall',
  'Prezență și vârfuri pe zile': 'Attendance and peaks by day',
  'Probleme și timpi de răspuns': 'Issues and response times',
  Venituri: 'Revenue',
  Lecții: 'Lessons',
  // the kinds of issue the report names
  'sector aglomerat': 'crowded sector',
  'coadă la poartă': 'gate queue',
  'stoc scăzut': 'low stock',
  'bloc sanitar indisponibil': 'toilet block out of service',
  'artist întârziat': 'artist running late',
  'coadă înainte de scenă': 'queue before the stage',
  'sector la final de noapte': 'sector at the end of the night',
  'fluxuri care se încrucișează': 'crossing flows',
  'coadă raportată': 'reported queue',
  'lipsă stoc raportată': 'reported stock shortage',
  'incident raportat': 'reported incident',
  'cerere de ajutor': 'call for help',
  // report summary labels
  'rezumat local': 'local summary',
  'scris de Claude, cifrele verificate': 'written by Claude, figures checked',
  // Jackpot (who asked and who edited, when it is the owner or the organiser rather than a post)
  Proprietar: 'Owner',
  Organizator: 'Organiser',
  'variantă locală': 'local version',
  'conținut generat cu AI': 'AI-generated content',
  'machetă de demo · conținut generat cu AI': 'demo mock-up · AI-generated content',
  'Nu e configurată cheia pentru Claude: variantele sunt făcute local.': 'No Claude key is set up: the variants were made locally.',
  'Claude a răspuns prea greu: variantele sunt făcute local.': 'Claude was too slow to answer: the variants were made locally.',
  'Claude a refuzat cererea: variantele sunt făcute local.': 'Claude declined the request: the variants were made locally.',
  'Claude nu a răspuns: variantele sunt făcute local.': 'Claude did not answer: the variants were made locally.',
  'Claude a întors un răspuns nevalid de două ori: variantele sunt făcute local.': 'Claude returned an invalid answer twice: the variants were made locally.',
  'fără cheie': 'no key',
  'timp depășit': 'timed out',
  refuz: 'refusal',
  nevalid: 'invalid',
  'tăiat (max_tokens)': 'cut off (max_tokens)',
  'JSON nevalid': 'invalid JSON',
  'Generarea nu a mers.': 'Generation did not work.',
  'Câmpul nu e text.': 'The field is not text.',
  'Un câmp e gol.': 'A field is empty.',
  'Textul conține un link, care nu e permis.': 'The text has a link, which is not allowed.',
  'Textul conține o mențiune (@), care nu e permisă.': 'The text has a mention (@), which is not allowed.',
  'Varianta nu are forma cerută.': 'The variant does not have the required shape.',
  'Durata unei secvențe e între 1 și 8 secunde.': 'A beat lasts between 1 and 8 seconds.',
  'Trebuie între 3 și 8 hashtaguri valide.': 'It needs between 3 and 8 valid hashtags.',
  'Canvasul nu e disponibil.': 'The canvas is not available.',
  'Înregistrarea a eșuat.': 'The recording failed.',
  'PNG-ul nu s-a putut face.': 'The PNG could not be made.',
  // panes of the director's wall (the first two are already English)
  'Event Control': 'Event Control',
  'Event Control, crowd management': 'Event Control, crowd management',
  'Anti-fraudă': 'Anti-fraud',
  'Biletul unui fan': "A fan's ticket",
  'Ce arde azi': 'Hot right now',
  'Clasamentul campaniei': 'Campaign leaderboard',
  Clipuri: 'Clips',
  'Consola organizatorului': "The organiser's console",
  Echipele: 'The teams',
  'Event Control, EXERCIȚIU de evacuare': 'Event Control, evacuation DRILL',
  'Fanul din Timișoara': 'The fan from Timișoara',
  'Harta, la punctul de lucru': 'The map, at the work point',
  'Jackpot UGC, echipa de conținut': 'Jackpot UGC, content team',
  Juridic: 'Legal',
  'Jurnal de incident': 'Incident log',
  'Pagina artistului': "The artist's page",
  'Pagina participantului': "The attendee's page",
  'Pagina publică a evenimentului': "The event's public page",
  'Programul public (anunțul pentru participanți)': 'Public line-up (the notice for attendees)',
  'Programul public': 'Public line-up',
  Recomandări: 'Recommendations',
  'Registrul deciziilor': 'Decision log',
  'Sala de așteptare': 'Waiting room',
  'Studio, echipa de conținut': 'Studio, content team',
  'Studio, organizatorul': 'Studio, the organiser',
  'Studio, șeful Social Media': 'Studio, head of Social Media',
  Suport: 'Support',
}

const DAYS: Readonly<Record<string, string>> = { Luni: 'Monday', Marți: 'Tuesday', Miercuri: 'Wednesday', Joi: 'Thursday', Vineri: 'Friday', Sâmbătă: 'Saturday', Duminică: 'Sunday' }
const MONTHS: Readonly<Record<string, string>> = { iunie: 'June', iulie: 'July', august: 'August' }

const EDIT_PARTS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^hook$/, () => 'hook'],
  [/^secvența (\d+)$/, (m) => `beat ${m[1]}`],
  [/^durata secvenței (\d+)$/, (m) => `length of beat ${m[1]}`],
  [/^numărul de secvențe$/, () => 'number of beats'],
  [/^descrierea$/, () => 'caption'],
  [/^hashtagurile$/, () => 'hashtags'],
]
const editPart = (p: string): string => {
  for (const [re, out] of EDIT_PARTS) {
    const m = p.match(re)
    if (m) return out(m)
  }
  return p
}

/** The owner and the organiser are roles, said in English; a post's title is a name and stays. */
const who = (label: string): string => (label === 'Proprietar' ? 'Owner' : label === 'Organizator' ? 'Organiser' : label)

// ---------- the offers of „Biletul meu” (written by the domain from facts, in Romanian) ----------
const FRIENDS_EN: Record<string, string> = { 'un prieten': 'a friend', 'doi prieteni': 'two friends', 'trei prieteni': 'three friends', 'patru prieteni': 'four friends', 'cinci prieteni': 'five friends', 'șase prieteni': 'six friends', 'șapte prieteni': 'seven friends', 'opt prieteni': 'eight friends', 'nouă prieteni': 'nine friends', 'zece prieteni': 'ten friends' }
const friendsEn = (t: string): string => FRIENDS_EN[t] ?? `${t.replace(/ de prieteni$/, '').replace(/ prieteni$/, '')} friends`
const moneyEn = (t: string): string => t.replace(/(\d+),(\d{2}) RON/g, '$1.$2 RON')
const placesEn = (t: string): string => {
  const one = /^mai e 1 loc$/.exec(t)
  if (one) return '1 place left'
  const many = /^mai sunt (\d+) (?:de )?locuri$/.exec(t)
  return many ? `${many[1]} places left` : t
}
const leadEn = (lead: string): string | null => {
  let m = /^Vii din (.+?) cu încă (.+)$/.exec(lead)
  if (m) return `You come from ${m[1]} with ${friendsEn(m[2])}`
  m = /^Vii din (.+)$/.exec(lead)
  if (m) return `You come from ${m[1]}`
  m = /^Ai bilete pentru (\d+) persoane$/.exec(lead)
  if (m) return `You have tickets for ${m[1]} people`
  return lead === 'Ai un bilet' ? 'You have a ticket' : null
}
/** The sentence of an offer, in English: only the shapes `reasonText` writes (transport, accommodation, fast lane, upgrade). */
function offerReason(text: string): string | null {
  const head = /^(Vii din .+?(?: cu încă .+?)?|Ai bilete pentru \d+ persoane|Ai un bilet)(: | și nu ai încă un loc de dormit: )(.+)$/.exec(text)
  if (!head) return null
  const lead = leadEn(head[1])
  if (!lead) return null
  const rest = head[3]
  if (head[2] === ' și nu ai încă un loc de dormit: ') {
    const m = /^(.+?)(?:, (mai .+))?\.$/.exec(rest)
    return m ? `${lead} and do not have a place to sleep yet: ${m[1]}${m[2] ? `, ${placesEn(m[2])}` : ''}.` : null
  }
  let m = /^(mai .+) în autocar\.$/.exec(rest)
  if (m) return `${lead}: ${placesEn(m[1])} on the coach.`
  if (rest === 'iată un autocar din orașul tău.') return `${lead}: here is a coach from your city.`
  m = /^(?:intri|intrați) mai repede cu fast lane(?:, (mai .+))?\.$/.exec(rest)
  if (m) return `${lead}: you ${/intrați/.test(rest) ? 'all ' : ''}get in faster with fast lane${m[1] ? `, ${placesEn(m[1])}` : ''}.`
  m = /^biletul poate urca la (.+), cu (.+) în plus pe bilet\.$/.exec(rest)
  if (m) return `${lead}: the ticket can go up to ${m[1]}, for ${moneyEn(m[2])} more per ticket.`
  return null
}

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string | null][] = [
  [/^Upgrade la (.+)$/, (m) => `Upgrade to ${m[1]}`],
  [/^Autocar din (.+)$/, (m) => `Coach from ${m[1]}`],
  [/^([\s\S]+)$/, (m) => offerReason(m[1])],
  // „Miercuri 8 iulie”
  [/^(\S+) (\d{1,2}) (\S+)$/, (m) => (DAYS[m[1]] && MONTHS[m[3]] ? `${DAYS[m[1]]} ${m[2]} ${MONTHS[m[3]]}` : null)],
  [/^(.+), pe ore$/, (m) => `${m[1]}, by hour`],
  [/^Procedura: (.+)$/, (m) => `Procedure: ${m[1]}`],
  [/^Trimis de (.+), fără comparație cu originalul\.$/, (m) => `Sent by ${who(m[1])}, not compared with the original.`],
  [/^Neschimbat de (.+)\.$/, (m) => `Unchanged by ${who(m[1])}.`],
  [/^Editat de (.+?): (.+)\.$/, (m) => `Edited by ${who(m[1])}: ${m[2].split(', ').map(editPart).join(', ')}.`],
  [/^eroare (.+)$/, (m) => `error ${m[1]}`],
  [/^Lipsește un hashtag obligatoriu\. Campania cere (.+)\.$/, (m) => `A required hashtag is missing. The campaign asks for ${m[1].replace(/ și /g, ' and ')}.`],
  [/^Sub pragul de ([\d.]+) de views\.$/, (m) => `Below the threshold of ${m[1].replace(/\./g, ',')} views.`],
  [/^Un text are peste (\d+) de caractere\.$/, (m) => `A text is over ${m[1]} characters.`],
  [/^Textul conține un cuvânt pe lista interzisă \(„(.+)”\)\.$/, (m) => `The text has a word from the forbidden list ("${m[1]}").`],
  [/^Numele artistului trebuie scris exact: (.+)\.$/, (m) => `The artist's name must be written exactly: ${m[1]}.`],
  [/^O variantă are între (\d+) și (\d+) secvențe\.$/, (m) => `A variant has between ${m[1]} and ${m[2]} beats.`],
  [/^Clipul trebuie să țină între (\d+) și (\d+) secunde \(acum (\d+(?:\.\d+)?)\)\.$/, (m) => `The clip must last between ${m[1]} and ${m[2]} seconds (now ${m[3]}).`],
  [/^Claude (\S+), (\d+) variante valide, (\d+) ms, (\S+) tokeni$/, (m) => `Claude ${m[1]}, ${m[2]} valid variants, ${m[3]} ms, ${m[4]} tokens`],
]

/** The English of a known Romanian string, or null when it is not one this glossary knows. */
export function lookup(text: string): string | null {
  if (text in EXACT) return EXACT[text]
  for (const [re, out] of PATTERNS) {
    const m = text.match(re)
    if (m) {
      const r = out(m)
      if (r !== null) return r
    }
  }
  return null
}

/** The text in the language asked for: Romanian as it came, English from the glossary, or unchanged when it is a name or a person's words. */
export const tr = (lang: Lang, text: string): string => (lang === 'ro' ? text : (lookup(text) ?? text))
