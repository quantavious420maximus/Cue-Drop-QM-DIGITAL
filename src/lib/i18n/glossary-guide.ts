import type { Lang } from './lang'

/**
 * English for the twelve steps of the testing guide on the front page: what to do, what you should see and the link text. The domain writes them in
 * Romanian (and the tests read them there); the page passes each one through `trGuide`. A button is named as it appears on screen in that language.
 */
const EXACT: Readonly<Record<string, string>> = {
  // 1
  'Cumpără un bilet în magazin': 'Buy a ticket in the shop',
  'Alege un bilet, pune-l în coș, scrie o adresă de e-mail de probă și apasă „Plătește (simulat)”.': 'Pick a ticket, put it in the cart, enter a test email address and press "Pay (simulated)".',
  'Apare o pagină cu numărul comenzii și biletul tău. Nu s-a încasat niciun ban.': 'A page appears with the order number and your ticket. Nothing was charged.',
  'Deschide magazinul': 'Open the shop',
  // 2
  'Pune două întrebări pe „Biletul meu”': 'Ask two questions on "My ticket"',
  'Deschide biletul Ioanei. Scrie întâi „Care este soldul brățării mele?”, apoi „Cât costă taxa de check-in?”.': 'Open Ioana\'s ticket. Write "What is my wristband balance?" first, then "How much is the check-in fee?".',
  'La prima primești un răspuns cu sursa scrisă dedesubt. La a doua nu primești un număr, pentru că două documente spun lucruri diferite, iar întrebarea e trimisă unui om.':
    'The first gets an answer with its source written underneath. The second gets no number, because two documents say different things, and the question is sent to a person.',
  'Deschide biletul Ioanei': 'Open Ioana\'s ticket',
  // 3
  'Acceptă o ofertă': 'Accept an offer',
  'Pe același bilet, la ofertele pentru tine, apasă „Adaugă” la una dintre ele.': 'On the same ticket, under the offers for you, press "Add" on one of them.',
  'Oferta se adaugă în coș sau se rezervă pe loc și nu mai apare ca nouă.': 'The offer is added to the cart or reserved on the spot, and no longer shows as new.',
  'Înapoi la biletul Ioanei': 'Back to Ioana\'s ticket',
  // 4
  'Deschide campania și vezi primele zece locuri': 'Open the campaign and see the top ten',
  'Uită-te la clasament și ține minte cine e pe primele locuri.': 'Look at the leaderboard and remember who is in the top places.',
  'Vezi un clasament cu zece nume și vizualizările lor. Vizualizările sunt simulate.': 'You see a leaderboard of ten names and their views. The views are simulated.',
  'Deschide campania': 'Open the campaign',
  // 5
  'Apasă „Citește acum” și urmărește clasamentul': 'Press "Read now" and watch the leaderboard',
  'În panoul organizatorului, la Clipuri, apasă „Citește acum”. Apoi întoarce-te la clasamentul din pasul 4.':
    'In the organiser panel, under Clips, press "Read now". Then go back to the leaderboard from step 4.',
  'Numerele de vizualizări sunt mai mari și unii oameni și-au schimbat locul.': 'The view counts are higher and some people have changed place.',
  'Deschide Clipuri': 'Open Clips',
  // 6
  'Pornește o lansare și urmărește coada': 'Start a launch and watch the queue',
  'În panoul organizatorului, la Anti-fraudă, apasă „Pornește lansarea”, apoi „Simulează o lansare”.': 'In the organiser panel, under Anti-fraud, press "Start the launch", then "Simulate a launch".',
  'Apare o coadă. Încercările suspecte primesc un pas în plus sau intră în coada lentă, iar motivul se vede în listă. Boții sunt inventați de noi.':
    'A queue appears. Suspicious attempts get an extra step or go into the slow queue, and the reason shows in the list. The bots are made up by us.',
  'Deschide Anti-fraudă': 'Open Anti-fraud',
  // 7
  'Mută un concert': 'Move a concert',
  'În panoul organizatorului, la Logistică, apasă „Mută” la un concert din 8 iulie, scrie o oră mai târzie cu o jumătate de oră, apasă „Vezi impactul” și apoi „Aplică”.':
    'In the organiser panel, under Logistics, press "Move" on a concert on 8 July, write a time half an hour later, press "See the impact" and then "Apply".',
  'Pagina spune în cuvinte ce atinge mutarea și câți fani au fost anunțați.': 'The page says in words what the move touches and how many fans were told.',
  'Deschide Logistică': 'Open Logistics',
  // 8
  'Vezi anunțul pe un bilet de o zi': 'See the notice on a one-day ticket',
  'Deschide acest bilet de o zi.': 'Open this one-day ticket.',
  'Pe bilet apare anunțul că programul s-a schimbat, cu ora nouă. La Suport, în panoul organizatorului, se vede câți fani au fost anunțați.':
    'The ticket shows the notice that the programme changed, with the new time. Under Support, in the organiser panel, you see how many fans were told.',
  'Deschide biletul de o zi': 'Open the one-day ticket',
  // 9
  'Încarcă exemplul în Lansare și publică': 'Load the example in Launch and publish',
  'Apasă „Încarcă exemplul” și „Pregătește lansarea”. Confirmă regulile, repară linia cu eroare din lista de bilete și rezolvă contradicția din regulament. Apoi apasă „Publică”.':
    'Press "Load the example" and "Prepare the launch". Confirm the rules, fix the line with the error in the ticket list and resolve the contradiction in the rules. Then press "Publish".',
  'Cât mai e ceva de rezolvat, pagina spune exact ce, iar „Publică” nu merge. La sfârșit apare magazinul nou.':
    'While something is left to resolve, the page says exactly what, and "Publish" does not work. At the end the new shop appears.',
  'Deschide Lansare': 'Open Launch',
  // 10
  'Rezolvă contradicția de vârstă': 'Resolve the age contradiction',
  'În Juridic, la contradicția „age” (16 ani într-un regulament, 18 în celălalt), schimbă una dintre valori ca să fie la fel în ambele.':
    'In Legal, on the "age" contradiction (16 years in one set of rules, 18 in the other), change one of the values so it is the same in both.',
  'Contradicția dispare din listă.': 'The contradiction leaves the list.',
  'Deschide Juridic': 'Open Legal',
  // 11
  'Vezi ofertele de cazare': 'See the accommodation offers',
  'Deschide biletul Sarei.': 'Open Sara\'s ticket.',
  'Apare o ofertă de cazare, care înainte lipsea. Cât timp regulamentele se contraziceau, cazarea nu era oferită nimănui.':
    'An accommodation offer appears that was missing before. While the rules contradicted each other, accommodation was offered to nobody.',
  'Deschide biletul Sarei': 'Open Sara\'s ticket',
  // 12
  'Termină la „Ce arde azi”': 'Finish at "Hot right now"',
  'Deschide „Ce arde azi”.': 'Open "Hot right now".',
  'Vezi ce a rămas de rezolvat, cele mai grave lucruri sus, rezumatul zilei și patru numere de azi. Contradicția de vârstă nu mai e în listă, iar mutarea concertului este.':
    'You see what is left to resolve, the most serious things on top, the summary of the day and four numbers from today. The age contradiction is no longer on the list, and the concert move is.',
  'Deschide „Ce arde azi”': 'Open "Hot right now"',
}

export const trGuide = (lang: Lang, text: string): string => (lang === 'ro' ? text : (EXACT[text] ?? text))
export const knownGuide = (text: string): boolean => EXACT[text] !== undefined
