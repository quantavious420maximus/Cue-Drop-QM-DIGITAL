# Modulul 04: Start, ghid de testare și „Pornește de la zero”

Prioritate la demo: **obligatoriu**. Depinde de: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md). Folosește și: [03 Cadrul aplicației](03-cadru-limba-tur.md) (turul ghidat, limba RO/EN, componentele de pagină), [24 Magazin, coș, plată](24-magazin-cos-plata.md) și [25 Biletul meu](25-bilet-locatie.md) (cumpărătorii și biletele demo), [32 Campanii de clipuri](32-campanii-clipuri.md), [19 Logistică și program](19-logistica-program.md), [18 Juridic](18-juridic.md), [20 Recomandări și suport](20-recomandari-suport.md), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md), [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md), [37 Regie și scenarii demo](37-regie-scenarii.md), [34 Telecomanda](34-telecomanda.md), [26 Frontrow](26-frontrow-nucleu.md), [06 Structura](06-structura-decizii.md), [12 Oameni](12-oameni.md), [15 Firme și contracte](15-firme-contracte.md), [16 Facturi, bugete, stoc](16-facturi-bugete-stoc-salarizare.md), [11 Mesaje și jurnal](11-mesaje-jurnal.md), [08 Event Control](08-event-control.md).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; în tabelele cu două coloane de text, coloana „RO” este textul românesc, iar coloana „EN” este textul englezesc, fără ghilimele. `<n>`, `<min>` și alte `<...>` sunt locuri rezervate, descrise în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `first`, `scena_start`) sunt nume de câmpuri, de chei sau de cookie-uri, adică denumiri pe care le alegem noi. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Magazia” este stocul de date al aplicației (modulul 02). „Proprietarul” este omul care a intrat cu parola de acces (modulul 01). Secțiunea 4 conține, pe lângă datele acestui modul, **tot setul de date demo cu care pornește aplicația** (secțiunile 4.3 până la 4.17): celelalte module și fișierul [../04-date.md](../04-date.md) trimit la ea. Pentru separatorul din numele unor produse vezi precizarea 6.3.1.

## 1. Scop

Modulul 04 este punctul de intrare în demonstrație și butonul de siguranță dintre două demonstrații. Face opt lucruri:

1. **Pagina de start pentru juriu** (`/start`): într-o singură pagină spune ce este produsul, dă trei drumuri de intrare (turul ghidat, Event Control, telecomanda de prezentare), șapte legături directe spre cele mai tari ecrane, un tabel „Real, Model, Date de demo” și locul „Înapoi la începutul demo-ului”.
2. **Ghidul de testare** (pagina `/`, pagina principală): douăsprezece pași numerotați pe care proprietarul îi parcurge în ordine, fiecare cu o legătură, o propoziție „ce ar trebui să vezi” și, sus, o listă cinstită „Ce este simulat și ce nu”. Mai jos: lista celor 19 scenarii pentru prezentarea în direct și locul „Vrei să o iei de la capăt?”.
3. **„Pornește de la zero”**: aduce toate datele aplicației la starea de pornire. Întâi arată lista exactă a ce se șterge și a ce revine, apoi cere două confirmări, face o copie de siguranță înainte de orice ștergere și scrie o singură linie în jurnal.
4. **„Adu înapoi”**: readuce copia făcută înainte de ultima resetare, tot cu confirmare.
5. **Preferința „prima pagină după autentificare”**: proprietarul alege dacă după parolă se deschide magazinul de bilete (implicit) sau pagina `/start`.
6. **Setul de date demo** (secțiunea 4): descrie complet ce creează pornirea și ce readuce resetarea, la nivel de tabele, ca orice modul să poată fi construit și testat pe aceleași date.
7. **Cifre cinstite**: niciun număr din aceste pagini nu este inventat; cele din text (14 pași ai turului, 5 minute, 12 pași ai ghidului, 19 scenarii) sunt calculate din date sau sunt numere fixe descrise aici.
8. **Referința de „ce e simulat”** pentru juriu: lista din 4 + 4 + 5 puncte de pe `/start` și cele 4 puncte de pe `/`.

### Non-scopuri

- Nu trimite nimic în afara aplicației: resetarea nu șterge nimic de pe un cont, dintr-un serviciu sau din Supabase în afara rândurilor aplicației.
- Nu are conturi, înregistrare sau parolă proprie: parola și rolurile sunt ale [modulului 01](01-poarta-roluri-qr.md).
- Nu rulează turul ghidat: turul (cardul, inelul, pașii, ritmul automat) este în [modulul 03](03-cadru-limba-tur.md); aici doar îl pornește butonul „Prezentare în 5 minute”.
- Nu deține ecranele din pașii ghidului (magazin, bilet, campanie, Logistică, Lansare, Juridic, „Ce arde azi”): le leagă. Fiecare are modulul lui.
- Resetarea nu poate fi făcută de organizator, nici de alt rol: doar de proprietar. Nu există „reset parțial” pe module.
- Nu are rute API proprii; folosește doar acțiuni de server (descrise la 5.4 până la 5.8).
- Nu restaurează o copie anume aleasă din listă: „Adu înapoi” readuce numai cea mai nouă copie.
- Nu salvează preferința paginii de start pe server: este un cookie al browserului.
- Nu schimbă comutatoarele din Regie („ops”), nici la resetare, nici la readucere.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Rol / sesiune | Acces la `/` și `/start` | Acces la acțiunile de resetare | Ce vede / face |
|---|---|---|---|
| Fără sesiune (poarta activă) | nu: redirecționare 307 spre `/parola` (pentru `/start`, `/parola?inapoi=%2Fstart`; pentru `/`, doar `/parola`) | nu: acțiunile cer cookie de sesiune | nimic |
| Proprietar (sesiunea parolei) | da, complet | da | tot: ghidul, `/start`, „Pornește de la zero”, „Adu înapoi”, preferința primei pagini, cardul „Prezentarea de pe telefon” |
| Rolul „organizator” (cod QR) | nu: 403 pe ambele pagini | nu: „Doar proprietarul, cel care a intrat cu parola, poate face asta.” | nimic aici; reset și readucere nu sunt permise nici dacă cererea ar ajunge la server |
| Rolurile „client”, „artist”, „echipa”, „marketing”, „post” | nu: 403 | nu: același refuz | nimic aici |
| Mediu local fără parolă configurată (poarta oprită) | da, ca proprietar | da | ca proprietarul |
| Producție fără parolă sau fără secret de sesiune de cel puțin 16 caractere | nu: tot site-ul răspunde 503 | nu | nimic |

Notă: panoul „Pornește de la zero” poate apărea și pe alte pagini (Regie, peretele de prezentare), unde îl folosește tot proprietarul; acele pagini sunt descrise în [37 Regie](37-regie-scenarii.md). Panoul are aceleași reguli peste tot: un cititor care nu este proprietar vede în loc de butoane propoziția de la 3.5 (starea „fără drept”), iar serverul refuză oricum acțiunea.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (1), capturate din aplicația de referință:

- [/start · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=67-2) · 1440x900 · pagina 06 Instrumente
<!-- figma-end -->

### 3.0 Unde apar

| Ecran | Adresă | Titlul filei (RO / EN) | Lățimea paginii |
|---|---|---|---|
| Ghidul de testare (pagina principală) | `/` | „Ghid de testare · Cue Drop” / „Testing guide · Cue Drop” | îngustă (coloană de citit) |
| Pagina de start | `/start` | „Start · Cue Drop” / „Start · Cue Drop” | pagină obișnuită |
| Dialogurile „Pornește de la zero” | peste orice pagină cu panou | nu schimbă titlul filei | modal |
| Dialogul „Adu înapoi” | peste orice pagină cu panou | nu schimbă titlul filei | modal |

Pagina `/start` stă în meniul consolei („Start” este primul din lista de unelte: Start, Regie, Coduri QR, Echipa, Program) și are cadrul de unealtă cu meniul păstrat pentru o sesiune care îl are; orice altă sesiune o vede sub antetul site-ului. Pagina `/` nu are loc în meniu: se ajunge la ea prin sigla din antet (titlul accesibil al siglei: „Cue Drop, pagina de start” / „Cue Drop, home page”), iar „Start” din antet duce la `/start`. Ambele pagini sunt calculate la fiecare cerere (nu se țin în memorie), pentru că legăturile spre bilete și campanie se citesc din date.

Alegerea limbii (RO/EN) este a cadrului ([modulul 03](03-cadru-limba-tur.md)); toate textele de mai jos există în ambele limbi.

### 3.1 `/` Ghidul de testare

Scop: proprietarul (sau cineva care testează în numele lui) parcurge produsul pas cu pas, știind la fiecare pas ce trebuie să vadă. Elemente de sus în jos, într-o coloană îngustă, cu intrare ușor eșalonată (animația cadrului):

| # | Element | RO | EN | Acțiune | Identificator |
|---|---|---|---|---|---|
| 1 | Titlul paginii (h1) | „Ghid de testare” | Testing guide | nu | nu are |
| 2 | Sub titlu | „Parcurge pașii în ordine. Fiecare are o legătură și o propoziție care spune ce ar trebui să vezi. Dacă vezi altceva, notează pasul și ce ai văzut.” | Go through the steps in order. Each has a link and a sentence that says what you should see. If you see something else, note the step and what you saw. | nu | nu are |
| 3 | Butonul din dreapta titlului (buton-legătură primar) | „Începe cu pasul 1” | Start with step 1 | clic sau Enter: sare la lista de pași (ancora `#pasi`) | nu are |
| 4 | Cardul „Ce este simulat și ce nu”, titlu de secțiune (h2) | „Ce este simulat și ce nu” | What is simulated and what is not | nu | nu are |
| 5 | Patru puncte de listă, fiecare cu începutul îngroșat urmat de restul | vezi tabelul 3.1.1 | vezi tabelul 3.1.1 | nu | nu are |
| 6 | Propoziția de sub listă (text mai estompat) | „Sunt reale catalogul și prețurile (citite din pagina publică a magazinului, pe 26.11.2026) și calculele: clasamentul, scorurile, răspunsurile și ofertele sunt făcute pe loc din datele de mai sus. Nu arătăm procente de creștere a vânzărilor, pentru că nu avem cum să le demonstrăm.” | The catalogue and the prices are real (read from the shop's public page on 26.11.2026), and so are the calculations: the leaderboard, the scores, the answers and the offers are worked out on the spot from the data above. We show no sales growth percentages, because we have no way to prove them. | nu | nu are |
| 7 | Lista ordonată de pași (`ol`, ancora `#pasi`, derulare cu margine sus) | 12 pași, vezi 3.1.2 | 12 steps | fiecare pas: card | id `pasi` |
| 8 | Secțiunea „Pentru prezentare, în direct” (h2 cu id `prezentare`) | „Pentru prezentare, în direct” | For the presentation, live | nu | id `prezentare` |
| 9 | Paragraf sub h2 | „Trei coduri QR pe ecran: client, artist, organizator. Fiecare își deschide pagina lui și tot ce se întâmplă se vede pe toate, în timp real.” | Three QR codes on screen: customer, artist, organiser. Each opens their own page, and everything that happens shows on all of them, in real time. | nu | nu are |
| 10 | Patru legături pe un rând (se rup pe rânduri dacă nu încap) | „Deschide codurile QR” (`/qr`), „Deschide regia” (`/regie`), „Deschide peretele” (`/regie/perete`), „Eveniment și organizator” (`/regie/perete?dispunere=eveniment`) | Open the QR codes, Open the direction desk, Open the wall, Event and organiser | clic: navighează | nu are |
| 11 | Paragraf despre perete | „Peretele pune pe un singur ecran paginile clientului, artistului, echipei și organizatorului, cu pasul și decizia scrise mare. Se deschide cu parola proprietarului.” | The wall puts the customer, artist, team and organiser pages on a single screen, with the step and the decision written large. It opens with the owner's password. | nu | nu are |
| 12 | Bloc pliat (`details`, închis), titlul sumarului | „Scenariile, în ordinea propusă” | The scenarios, in the proposed order | clic pe sumar: deschide/închide; în interior 19 rânduri, vezi 3.1.3 | nu are |
| 13 | Secțiunea „Vrei să o iei de la capăt?” (h2 cu id `zero`) | „Vrei să o iei de la capăt?” | Want to start over? | nu | id `zero` |
| 14 | Paragraf | „După ce ai terminat, poți șterge tot ce ai făcut și reveni la datele de la început.” | When you are done, you can erase everything you did and go back to the starting data. | nu | nu are |
| 15 | Panoul de resetare | vezi 3.3 (proprietar) sau 3.5 (alt rol) | idem | idem | `reset`, `restore`, `reset-owner-only` |

#### 3.1.1 Cele patru puncte „Ce este simulat și ce nu” (RO | EN)

Fiecare punct este un început îngroșat urmat, fără rând nou, de continuare (continuarea începe cu un spațiu).

| # | Început îngroșat RO | Continuare RO | Început îngroșat EN | Continuare EN |
|---|---|---|---|---|
| 1 | „Plata este simulată.” | „ Nu se încasează și nu se trimite niciun ban.” | The payment is simulated. | Nothing is charged and no money is sent. |
| 2 | „Boții de la lansare sunt inventați de noi.” | „ Se spune pe ecran când vezi unul.” | The bots at the launch are made up by us. | The screen says so when you see one. |
| 3 | „Vizualizările de pe TikTok și Instagram sunt simulate.” | „ Sunt numere inventate pentru conturi inventate. La YouTube pot fi reale doar dacă asistentul tău adaugă o cheie, altfel sunt tot simulate.” | The views from TikTok and Instagram are simulated. | They are invented numbers for invented accounts. On YouTube they can be real only if your assistant adds a key, otherwise they are simulated too. |
| 4 | „Cumpărătorii din date sunt inventați.” | „ Au adrese de e-mail de probă și nu există oameni reali în spatele lor.” | The buyers in the data are made up. | They have test email addresses and there are no real people behind them. |

#### 3.1.2 Cardul unui pas (de la stânga la dreapta, apoi de sus în jos)

Fiecare pas este un `li` al listei ordonate, cu un card: în stânga un cerc numerotat (cu numărul pasului, ascuns pentru cititoarele de ecran), în dreapta, de sus în jos: titlul (h3), „ce să faci” (paragraf), rândul „Ce ar trebui să vezi:” (etichetă îngroșată, apoi textul „ce vezi”), apoi un buton-legătură secundar mic cu textul legăturii. Eticheta „Ce ar trebui să vezi:” (RO) / „What you should see:” (EN) este aceeași la toți pașii. Butonul navighează la adresa pasului (coloana „Adresă”). Ordinea și textele sunt fixe (regula STA-04).

Lista a 12 pași, **verbatim** (RO apoi EN; textele EN de pe butoane sunt numele butoanelor așa cum apar pe ecran):

| n | Titlu RO | Ce faci RO | Ce vezi RO | Legătură RO | Adresă |
|---|---|---|---|---|---|
| 1 | „Cumpără un bilet în magazin” | „Alege un bilet, pune-l în coș, scrie o adresă de e-mail de probă și apasă „Plătește (simulat)”.” | „Apare o pagină cu numărul comenzii și biletul tău. Nu s-a încasat niciun ban.” | „Deschide magazinul” | `/magazin` |
| 2 | „Pune două întrebări pe „Biletul meu”” | „Deschide biletul Ioanei. Scrie întâi „Care este soldul brățării mele?”, apoi „Cât costă taxa de check-in?”.” | „La prima primești un răspuns cu sursa scrisă dedesubt. La a doua nu primești un număr, pentru că două documente spun lucruri diferite, iar întrebarea e trimisă unui om.” | „Deschide biletul Ioanei” | biletul lui Ioana (5.2) |
| 3 | „Acceptă o ofertă” | „Pe același bilet, la ofertele pentru tine, apasă „Adaugă” la una dintre ele.” | „Oferta se adaugă în coș sau se rezervă pe loc și nu mai apare ca nouă.” | „Înapoi la biletul Ioanei” | biletul lui Ioana |
| 4 | „Deschide campania și vezi primele zece locuri” | „Uită-te la clasament și ține minte cine e pe primele locuri.” | „Vezi un clasament cu zece nume și vizualizările lor. Vizualizările sunt simulate.” | „Deschide campania” | campania live (5.2) |
| 5 | „Apasă „Citește acum” și urmărește clasamentul” | „În panoul organizatorului, la Clipuri, apasă „Citește acum”. Apoi întoarce-te la clasamentul din pasul 4.” | „Numerele de vizualizări sunt mai mari și unii oameni și-au schimbat locul.” | „Deschide Clipuri” | `/consola/clipuri` |
| 6 | „Pornește o lansare și urmărește coada” | „În panoul organizatorului, la Anti-fraudă, apasă „Pornește lansarea”, apoi „Simulează o lansare”.” | „Apare o coadă. Încercările suspecte primesc un pas în plus sau intră în coada lentă, iar motivul se vede în listă. Boții sunt inventați de noi.” | „Deschide Anti-fraudă” | `/consola/anti-frauda` |
| 7 | „Mută un concert” | „În panoul organizatorului, la Logistică, apasă „Mută” la un concert din 8 iulie, scrie o oră mai târzie cu o jumătate de oră, apasă „Vezi impactul” și apoi „Aplică”.” | „Pagina spune în cuvinte ce atinge mutarea și câți fani au fost anunțați.” | „Deschide Logistică” | `/consola/logistica` |
| 8 | „Vezi anunțul pe un bilet de o zi” | „Deschide acest bilet de o zi.” | „Pe bilet apare anunțul că programul s-a schimbat, cu ora nouă. La Suport, în panoul organizatorului, se vede câți fani au fost anunțați.” | „Deschide biletul de o zi” | biletul de o zi (5.2) |
| 9 | „Încarcă exemplul în Lansare și publică” | „Apasă „Încarcă exemplul” și „Pregătește lansarea”. Confirmă regulile, repară linia cu eroare din lista de bilete și rezolvă contradicția din regulament. Apoi apasă „Publică”.” | „Cât mai e ceva de rezolvat, pagina spune exact ce, iar „Publică” nu merge. La sfârșit apare magazinul nou.” | „Deschide Lansare” | `/consola/lansare` |
| 10 | „Rezolvă contradicția de vârstă” | „În Juridic, la contradicția „age” (16 ani într-un regulament, 18 în celălalt), schimbă una dintre valori ca să fie la fel în ambele.” | „Contradicția dispare din listă.” | „Deschide Juridic” | `/consola/juridic` |
| 11 | „Vezi ofertele de cazare” | „Deschide biletul Sarei.” | „Apare o ofertă de cazare, care înainte lipsea. Cât timp regulamentele se contraziceau, cazarea nu era oferită nimănui.” | „Deschide biletul Sarei” | biletul Sarei (5.2) |
| 12 | „Termină la „Ce arde azi”” | „Deschide „Ce arde azi”.” | „Vezi ce a rămas de rezolvat, cele mai grave lucruri sus, rezumatul zilei și patru numere de azi. Contradicția de vârstă nu mai e în listă, iar mutarea concertului este.” | „Deschide „Ce arde azi”” | `/consola/semnale` |

Varianta englezească, aceeași ordine (titlu | ce faci | ce vezi | legătură):

| n | Title | What you do | What you see | Link |
|---|---|---|---|---|
| 1 | Buy a ticket in the shop | Pick a ticket, put it in the cart, enter a test email address and press "Pay (simulated)". | A page appears with the order number and your ticket. Nothing was charged. | Open the shop |
| 2 | Ask two questions on "My ticket" | Open Ioana's ticket. Write "What is my wristband balance?" first, then "How much is the check-in fee?". | The first gets an answer with its source written underneath. The second gets no number, because two documents say different things, and the question is sent to a person. | Open Ioana's ticket |
| 3 | Accept an offer | On the same ticket, under the offers for you, press "Add" on one of them. | The offer is added to the cart or reserved on the spot, and no longer shows as new. | Back to Ioana's ticket |
| 4 | Open the campaign and see the top ten | Look at the leaderboard and remember who is in the top places. | You see a leaderboard of ten names and their views. The views are simulated. | Open the campaign |
| 5 | Press "Read now" and watch the leaderboard | In the organiser panel, under Clips, press "Read now". Then go back to the leaderboard from step 4. | The view counts are higher and some people have changed place. | Open Clips |
| 6 | Start a launch and watch the queue | In the organiser panel, under Anti-fraud, press "Start the launch", then "Simulate a launch". | A queue appears. Suspicious attempts get an extra step or go into the slow queue, and the reason shows in the list. The bots are made up by us. | Open Anti-fraud |
| 7 | Move a concert | In the organiser panel, under Logistics, press "Move" on a concert on 8 July, write a time half an hour later, press "See the impact" and then "Apply". | The page says in words what the move touches and how many fans were told. | Open Logistics |
| 8 | See the notice on a one-day ticket | Open this one-day ticket. | The ticket shows the notice that the programme changed, with the new time. Under Support, in the organiser panel, you see how many fans were told. | Open the one-day ticket |
| 9 | Load the example in Launch and publish | Press "Load the example" and "Prepare the launch". Confirm the rules, fix the line with the error in the ticket list and resolve the contradiction in the rules. Then press "Publish". | While something is left to resolve, the page says exactly what, and "Publish" does not work. At the end the new shop appears. | Open Launch |
| 10 | Resolve the age contradiction | In Legal, on the "age" contradiction (16 years in one set of rules, 18 in the other), change one of the values so it is the same in both. | The contradiction leaves the list. | Open Legal |
| 11 | See the accommodation offers | Open Sara's ticket. | An accommodation offer appears that was missing before. While the rules contradicted each other, accommodation was offered to nobody. | Open Sara's ticket |
| 12 | Finish at "Hot right now" | Open "Hot right now". | You see what is left to resolve, the most serious things on top, the summary of the day and four numbers from today. The age contradiction is no longer on the list, and the concert move is. | Open "Hot right now" |

În engleză, un text de pas care nu are traducere exactă rămâne în română (regula STA-06); cele 12 de mai sus au toate traducere.

Starea de încărcare a listei de pași: cât timp se citesc datele, în locul listei apare scheletul paginii (dreptunghiuri cenușii pulsând, ca în [modulul 03](03-cadru-limba-tur.md)); restul paginii se vede deja.

#### 3.1.3 „Scenariile, în ordinea propusă” (bloc pliat)

Titlul sumarului este „Scenariile, în ordinea propusă” / The scenarios, in the proposed order. În interior, o listă ordonată de 19 rânduri, numerotate 1 până la 19, în ordinea catalogului de scenarii din [modulul 37](37-regie-scenarii.md). Un rând: „<n>. <titlul scenariului>.” (număr și titlu îngroșate), apoi un spațiu, rezumatul scenariului, apoi un spațiu și o legătură „Deschide peretele” / Open the wall care duce la peretele deschis pe acel scenariu (adresa `/regie/perete?scenariu=<id>`, cu id-ul scenariului din tabel). Titlul și rezumatul au traducere EN din modulul 37. Titlurile (RO) și id-urile, în ordine:

| n | id | Titlu |
|---|---|---|
| 1 | `artistul-nu-mai-poate-ajunge` | Artistul nu mai poate ajunge |
| 2 | `artistul-intarzie` | Artistul întârzie două ore |
| 3 | `lansare-cu-boti` | Lansare cu boți |
| 4 | `un-clip-explodeaza` | Un clip explodează |
| 5 | `se-schimba-o-regula` | Se schimbă o regulă |
| 6 | `autocarul-se-umple` | Autocarul se umple |
| 7 | `val-de-intrebari` | Val de întrebări |
| 8 | `procedura-headliner-intarziat` | Procedura: Headliner întârziat |
| 9 | `procedura-poarta-pierde-conexiunea` | Procedura: Poarta pierde conexiunea |
| 10 | `procedura-intrerupere-de-spectacol` | Procedura: Întrerupere de spectacol |
| 11 | `procedura-solicitare-medicala` | Procedura: Solicitare medicală |
| 12 | `procedura-grup-sanitar-indisponibil` | Procedura: Grup sanitar indisponibil |
| 13 | `procedura-sponsor-solicita-livrabil-suplimentar` | Procedura: Sponsor solicită livrabil suplimentar |
| 14 | `procedura-factura-contestata` | Procedura: Factură contestată |
| 15 | `procedura-incident-cu-date-personale` | Procedura: Incident cu date personale |
| 16 | `sectorul-din-fata-scenei-se-aglomereaza` | Sectorul din fața scenei mari se aglomerează |
| 17 | `de-la-scanare-la-clip-aprobat` | De la scanare la clip aprobat |
| 18 | `jackpot-de-la-piesa-la-sase-clipuri-aprobate` | Jackpot: de la piesă la șase clipuri aprobate |
| 19 | `evacuare-partiala-a-sectorului-scenei-mari` | Evacuare parțială a sectorului scenei mari |

Rezumatele (de cel puțin 40 de caractere fiecare) sunt textul scenariilor din [modulul 37](37-regie-scenarii.md); acest modul nu le redefinește. Cele 19 id-uri și titluri de mai sus sunt contractul cu acel modul.

Stări ale paginii `/`: **gol**: nu există stare goală (ghidul are mereu 12 pași; dacă lipsesc date, legăturile cad pe pagini de listă, regula STA-05). **Încărcare**: scheletul de la 3.1.2. **Eroare**: dacă citirea datelor eșuează, pagina arată pagina de eroare a cadrului ([modulul 03](03-cadru-limba-tur.md)); nu are mesaj propriu. **Telefon (<768 px)**: coloana îngustă ocupă toată lățimea, cardurile de pas stau unul sub altul, legăturile din „Pentru prezentare” se rup pe mai multe rânduri; nimic nu depășește lățimea ecranului. **Fără drept**: 403 (rol) sau redirecționare spre `/parola` (fără sesiune), decise de poartă înainte de pagină.

### 3.2 `/start` Pagina de start

Scop: prima pagină pentru juriu. Un loc din care proprietarul pornește turul, intră în Event Control, pornește telecomanda, sare la cele șapte ecrane tari și poate reseta. Elemente de sus în jos, toate într-un container cu `data-testid="start"`:

| # | Element | RO | EN | Acțiune | Identificator |
|---|---|---|---|---|---|
| 1 | Titlul paginii (h1) | „De aici începe prezentarea” | Start the presentation here | nu | nu are |
| 2 | Secțiunea de introducere, o frază vizibilă | „Cue Drop este o platformă de demo pentru un festival, făcută din trei părți: bilete, organizare și engagement.” | Cue Drop is a demo platform for a festival, built in three parts: tickets, organisation and engagement. | nu | `start-intro` |
| 3 | Sub fraza vizibilă: un bloc pliat (închis), titlul sumarului | „Despre această pagină” | About this page | clic: deschide; în interior, 3 paragrafe, vezi 3.2.1 | nu are |
| 4 | Rândul „trei drumuri de intrare”, un grid care se rupe automat (carduri de cel puțin 15 rem) | vezi 3.2.2 | vezi 3.2.2 | idem | `start-ways` |
| 5 | Panoul „Ecranele de la care să începi” | „Ecranele de la care să începi” | The screens to begin with | nu | `start-links` (titlul are id `start-links`) |
| 6 | Șapte legături-fișe într-un rând liniștit | vezi 3.2.3 | idem | clic: navighează | `start-link-<id>` |
| 7 | Bloc pliat (închis) „Ce e real, ce e model și ce sunt date de demo” | „Ce e real, ce e model și ce sunt date de demo” | What is real, what is a model and what is demo data | clic: deschide | `start-table` (titlul are id `real-model-demo`) |
| 8 | Secțiunea de resetare | vezi 3.2.4 | idem | idem | `start-reset` |

Un cititor de ecran găsește toate secțiunile prin titlurile lor (h2) legate de carduri prin atributul de etichetare.

#### 3.2.1 Interiorul blocului „Despre această pagină”

| # | RO | EN |
|---|---|---|
| 1 | „Fanii cumpără bilete într-un magazin de demo, iar organizatorii conduc evenimentul cu oameni, cititor la poartă, Event Control și casa fiecărui departament.” | Fans buy tickets in a demo shop, and the organisers run the event with people, a gate reader, Event Control and a home for each department. |
| 2 | „Engagementul face din piese clipuri verticale generate automat, pe care le aprobă un om, fiecare cu un link urmărit înapoi spre magazin, numărat într-un tablou.” | Engagement turns songs into automatically made vertical clips that a person approves, each with a tracked link back to the shop, counted on a dashboard. |
| 3 | „Turul ghidat: <text>” unde <text> este „<n> pași în trei părți, cam <min> minute în ritmul automat. Turul nu scrie nimic în date.” cu n = 14 și min = 5 (regula STA-09) | The guided tour: <n> steps in three parts, about <min> minutes at the automatic pace. The tour writes nothing to the data. |

Adică propoziția RO completă este: „Turul ghidat: 14 pași în trei părți, cam 5 minute în ritmul automat. Turul nu scrie nimic în date.” și EN: „The guided tour: 14 steps in three parts, about 5 minutes at the automatic pace. The tour writes nothing to the data.” (14 este numărul pașilor turului din [modulul 03](03-cadru-limba-tur.md), nu o constantă a acestui modul).

#### 3.2.2 Cele trei drumuri de intrare (carduri)

| # | Card | Titlu RO | Titlu EN | Text RO | Text EN | Buton | Identificator |
|---|---|---|---|---|---|---|---|
| 1 | Turul (cardul principal, cu chenar de culoarea mărcii; **singurul buton primar al paginii**) | „Prezentarea ghidată” | The guided presentation | „<n> pași, cam <min> minute. Nu scrie nimic în date.” (n = 14, min = 5) | <n> steps, about <min> minutes. It writes nothing to the data. | „Prezentare în 5 minute” / 5-minute tour (buton primar; titlul de tooltip: „Turul ghidat prin cele trei părți: bilete, organizare și engagement” / A guided walk through the three parts: tickets, organisation and engagement). Clic: pornește turul din [modulul 03](03-cadru-limba-tur.md) | `tour-start` |
| 2 | Event Control | „Event Control” (în ambele limbi) | Event Control | „Harta festivalului, cifrele zilei și ce cere un om acum.” | The festival map, the figures of the day and what needs a person now. | „Deschide Event Control” / Open Event Control (buton secundar, legătură spre `/control`) | `start-control` |
| 3 | Prezentarea de pe telefon (**numai pentru proprietar**, regula STA-11) | „Prezentarea de pe telefon” | The pitch from the phone | „Conduci prezentarea în 20 de pași de pe telefon, iar laptopul de pe scenă urmează.” | You lead the pitch in 20 steps from the phone, and the laptop on stage follows. | două: „Telecomanda” / Remote (buton secundar, `/telecomanda`, fără preîncărcare) și „Ecranul de scenă” / The stage screen (legătură simplă, `/prezentare/ecran`, fără preîncărcare) | cardul: `start-pitch`; butoanele: `start-remote`, `start-stage` |

Telecomanda și ecranul de scenă sunt ale [modulului 34](34-telecomanda.md); aici doar se leagă. Numărul „18” din text este numărul pașilor prezentării din acel modul (text fix al dicționarului).

#### 3.2.3 Cele șapte ecrane (panoul „Ecranele de la care să începi”)

O listă de șapte legături-fișe, în ordinea de mai jos, fiecare cu `data-testid="start-link-<id>"` și cu atributul de titlu (tooltip, citit și de cititoarele de ecran) egal cu descrierea. Adresele trebuie să fie pagini care există, iar fiecare (fără parametrii de după `?`) trebuie să fie și adresa unui pas al turului.

| # | id | Text RO | Text EN | Descriere RO (tooltip) | Descriere EN | Adresă |
|---|---|---|---|---|---|---|
| 1 | `shop` | „Magazinul de demo” | The demo shop | „Alegi un bilet și plătești simulat.” | Pick a ticket and pay with a simulated payment. | `/magazin` |
| 2 | `event` | „Eveniment nou, în cinci pași” | A new event, in five steps | „Detaliile evenimentului, apoi șablonul, oamenii, invitațiile și verificarea.” | The event details, then the template, the people, the invitations and the check. | `/consola/evenimente/nou` |
| 3 | `gate` | „Cititorul de la poartă” | The gate reader | „Un bilet și o insignă de staff, același cititor.” | A ticket and a staff badge, the same reader. | `/consola/poarta` |
| 4 | `control` | „Event Control, pe tot ecranul” | Event Control, full screen | „Harta cu zonele, cifrele zilei și problemele deschise.” | The map with the zones, the numbers of the day and the open problems. | `/control?ecran=complet` |
| 5 | `montage` | „Montajul Jackpot” | Jackpot montage | „Dintr-o piesă și imagini, un video vertical făcut în browser.” | From a song and pictures, a vertical video made in the browser. | `/consola/studio/jackpot/montaj` |
| 6 | `bucla` | „Tabloul Bucla” | The Bucla dashboard | „De la clip la comandă, cu cifrele numărate în aplicație.” | From clip to order, with the figures counted in the app. | `/consola/bucla` |
| 7 | `frontrow` | „Frontrow, misiuni pentru fani” | Frontrow, missions for fans | „Coada de aprobare a organizatorului, feedul cu linkuri spre postări, puncte și premii.” | The organiser's approval queue, the feed of links to posts, points and rewards. | `/consola/frontrow` |

Titlul panoului: „Ecranele de la care să începi”. Clic pe `start-link-frontrow` duce la `/consola/frontrow`, unde se vede legătura „Rezultate” a consolei Frontrow (verificat în ambele limbi).

#### 3.2.4 Tabelul „Ce e real, ce e model și ce sunt date de demo” (bloc pliat, închis la început)

În interior: mai întâi o notă, apoi trei coloane (pe ecran de cel puțin 768 px, una lângă alta; sub 768 px, una sub alta), fiecare o fișă cu `data-col` egal cu `real`, `model`, respectiv `demo`, titlu (h3) și o listă cu buline.

Nota: RO „Nimic din ce vezi aici nu se publică pe un cont real: „distribuirea” înseamnă descărcarea unui fișier și un link în aplicație.” | EN Nothing you see here is published on a real account: "sharing" means downloading a file and a link inside the app.

| Coloană | Titlu RO | Titlu EN |
|---|---|---|
| real | „Real” | Real |
| model | „Model” | Model |
| demo | „Date de demo” | Demo data |

Conținutul (RO | EN), 4 + 4 + 5 puncte, în această ordine:

| Cheie | RO | EN |
|---|---|---|
| real 1 | „Catalogul de bilete și prețurile, citite din pagina publică a organizatorilor pe 26 noiembrie 2026.” | The ticket catalogue and the prices, read from the organisers' public page on 26 November 2026. |
| real 2 | „Programul festivalului: scenele și orele de început vin din presă, iar orele de sfârșit sunt estimate.” | The festival programme: the stages and start times come from the press, and the end times are estimated. |
| real 3 | „Tot ce numără aplicația singură: deschiderile unui link urmărit (una pe sesiune de browser și pe oră), coșurile și comenzile venite prin el, aprobările și jurnalul.” | Everything the app counts itself: the opens of a tracked link (one per browser session and hour), the carts and orders that came through it, the approvals and the journal. |
| real 4 | „Cine are voie să vadă și să facă ce: parola de acces și rolurile.” | Who may see and do what: the access password and the roles. |
| model 1 | „Cifrele din Event Control (public, intrări, fluxuri) vin dintr-o simulare și poartă eticheta, afară de cazul în care emițătorul demo alimentează sursa Live.” | The figures in Event Control (crowd, entries, flows) come from a simulation and say so, unless the demo emitter feeds the Live source. |
| model 2 | „Prognoza pentru următoarele 15, 30 și 60 de minute: o estimare, marcată ca atare.” | The forecast for the next 15, 30 and 60 minutes: an estimate, marked as one. |
| model 3 | „Modelul artistului din Studio: un motor simulat, nu se antrenează nimic și nu se folosește nicio față.” | The artist model in Studio: a simulated engine, nothing is trained and no face is used. |
| model 4 | „Vizualizările clipurilor din campanii: simulate, în mod implicit.” | The views of campaign clips: simulated by default. |
| demo 1 | „Cumpărătorii, fanii și adresele lor (example.test): inventate.” | The buyers, the fans and their addresses (example.test): made up. |
| demo 2 | „Plata: simulată, nu se încasează nimic.” | The payment: simulated, nothing is charged. |
| demo 3 | „Oamenii de pe posturi, firmele, contractele și facturile: inventate, iar codurile fiscale ale firmelor încep cu DEMO-.” | The people on posts, the firms, the contracts and the invoices: made up, and the tax numbers of the firms start with DEMO-. |
| demo 4 | „Sunetul și imaginile de demo ale montajului: făcute în proiect, nu aparțin nimănui.” | The demo sound and the demo pictures of the montage: made in the project, they belong to nobody. |
| demo 5 | „Istoricul Bucla din spatele comutatorului „istoric de demo”: cifre scrise în cod, ținute separat de cele numărate.” | The Bucla history behind the "demo history" switch: figures written in the code, kept apart from the counted ones. |

#### 3.2.5 Secțiunea „Înapoi la începutul demo-ului” (`start-reset`)

Un card, de sus în jos:

| # | Element | RO | EN | Acțiune | Identificator |
|---|---|---|---|---|---|
| 1 | Titlul secțiunii (h2) | „Înapoi la începutul demo-ului” | Back to the start of the demo | nu | id `start-reset-title` |
| 2 | Text | „Aduce datele la starea de pornire. Spune întâi ce șterge și ce păstrează, cere două confirmări și se scrie în jurnal.” | Brings the data back to its starting state. It first says what it erases and what it keeps, asks for two confirmations and is written in the journal. | nu | nu are |
| 3 | Panoul de resetare (la dreapta textului pe ecran lat) | vezi 3.3 | idem | idem | `reset`, `restore` |
| 4 | Sub ele, bloc pliat (închis), sumarul | „Mai multe opțiuni” | More options | clic: deschide | `start-skip` |
| 5 | În interior: un formular cu textul stării și un buton | vezi tabelul de mai jos | idem | trimite formularul | nu are |

Interiorul blocului „Mai multe opțiuni” depinde de cookie-ul `scena_start`:

| Stare | Text RO (precedat de „După autentificare: ”) | Text EN | Buton RO / EN | Valoarea câmpului ascuns `first` |
|---|---|---|---|---|
| Cookie absent (implicit) | „După autentificare: Se deschide întâi magazinul de bilete, ca în prezentare; de acolo, „Intră în cont” duce în Cue Drop.” | After signing in: The ticket shop opens first, as in the presentation; from there, "Log in" leads into Cue Drop. | „Arată pagina aceasta prima” / Show this page first | `da` |
| Cookie prezent (valoarea `start`) | „După autentificare: Se deschide întâi pagina aceasta. Magazinul este prima legătură de pe ea.” | After signing in: This page opens first. The shop is the first link on it. | „Deschide magazinul primul” / Open the shop first | `nu` |

Titlul rândului: „După autentificare” / After signing in. Trimiterea formularului nu are mesaj de reușită: pagina se reîncarcă și butonul și textul se schimbă (regula STA-14).

Stări ale paginii `/start`: **încărcare**: titlul se vede, restul este schelet până se citesc limba și cookie-ul. **Gol / eroare**: nu există. **Telefon (<768 px)**: cardurile de intrare se așază pe o coloană (grid cu minimum 15 rem), cele trei fișe real/model/demo una sub alta, legăturile de la 3.2.3 se rup pe rânduri; nu apare derulare orizontală. **Fără drept**: ca la `/`. **Cu cookie**: vezi tabelul de mai sus.

### 3.3 Panoul „Pornește de la zero” și „Adu înapoi” (proprietar)

Panou (container `data-testid="reset"`), de sus în jos:

| # | Element | RO | EN | Acțiune | Identificator |
|---|---|---|---|---|---|
| 1 | Buton fantomă „Pornește de la zero” | „Pornește de la zero”; cât timp se citește lista: „Se citește lista…” (dezactivat) | Start from zero; while reading: Reading the list… | clic: pornește pasul 1 al resetării (5.4) | `reset-open` |
| 2 | Blocul „Adu înapoi” (container `restore`), cu butonul fantomă | „Adu înapoi”; cât timp se caută copia: „Se caută copia…” (dezactivat) | Bring back; while looking: Looking for the copy… | clic: pornește 5.5 | `restore-open` |
| 3 | Mesaj de eroare al listei (rol `alert`, text roșu) | mesajul serverului (tabelul 5.4) | idem | nu | nu are |
| 4 | Mesajul de eroare al readucerii (rol `alert`) | vezi 5.5 | idem | nu | `restore-error` |
| 5 | Mesajul de rezultat al resetării (rol `status`; verde la reușită, roșu la eroare) | vezi 5.4 | idem | nu | `reset-result` |
| 6 | Mesajul de rezultat al readucerii (rol `status`) | vezi 5.5 | idem | nu | `restore-result` |

#### 3.3.1 Dialogul 1: lista („Ce șterge și ce păstrează „Pornește de la zero””)

Se deschide după ce serverul a citit lista (5.4, pasul 1). Dialog modal de confirmare (rol `alertdialog`), cu eticheta egală cu titlul. Comportamentul comun al dialogului (focus pe butonul sigur „Nu, las-o așa”, Escape închide, clic pe fundalul întunecat închide, Tab rămâne în dialog, focusul revine la butonul care l-a deschis, buton „x” de închidere cu `data-testid="dialog-close"`) este al cadrului ([modulul 03](03-cadru-limba-tur.md)). Fundalul are `data-testid="scrim"`.

| # | Element | RO | EN | Acțiune | Identificator |
|---|---|---|---|---|---|
| 1 | Titlu | „Ce șterge și ce păstrează „Pornește de la zero”” | What "Start from zero" erases and keeps | nu | nu are |
| 2 | Corp derulabil (cel mult 60% din înălțimea ferestrei) | vezi rândurile următoare | idem | derulare | `reset-list` |
| 3 | Introducere | „Aduce datele aplicației la starea de pornire. Mai jos e lista exactă pentru datele de acum.” | It brings the data of the app back to its starting state. Below is the exact list for the data as it is now. | nu | nu are |
| 4a | Dacă datele sunt deja la pornire: propoziție | „Datele sunt deja la starea de pornire: nu e nimic de șters.” | The data is already in its starting state: there is nothing to erase. | nu | `reset-clean` |
| 4b | Altfel: tabel cu eticheta egală cu titlul | antet: „Ce” \| „Se șterg” \| „Revin” | What \| Erased \| Restored | nu | nu are |
| 5 | Un rând pe grup care are modificări (atribut `data-group` cu numele grupului), cu etichetă în prima coloană și două numere în ultimele | etichete în 4.1.2 | idem | nu | `data-group` |
| 6 | Dacă numărul de acreditări Frontrow este mai mare ca 0 | „Din cele de mai sus, acreditări de demo făcute de premii Frontrow aprobate: <n>. Se șterg odată cu datele Frontrow și poarta nu le mai citește.” | Of the above, demo accreditations made by approved Frontrow rewards: <n>. They are erased with the Frontrow data and the gate no longer reads them. | nu | `reset-frontrow-acc` |
| 7 | Rândul jurnalului (numai când nu e „curat”) | „Jurnalul: <acum> intrări acum, <start> la început. Se golește și se scrie o singură linie, că s-a făcut resetarea, cu numele tău.” | The journal: <acum> entries now, <start> at the start. It is emptied and one line is written, saying the reset was made, with your name. | nu | nu are |
| 8 | „Se păstrează” (îngroșat) și lista de 5 puncte | vezi mai jos | idem | nu | nu are |
| 9 | Buton secundar | „Nu, las-o așa” | No, leave it | închide, nu schimbă nimic | nu are |
| 10 | Buton primar | „Am citit lista, mai departe”; **dezactivat** dacă lista este „curată” | I have read the list, next | trece la dialogul 2 | nu are |

Cele 5 puncte „Se păstrează” (titlu RO „Se păstrează”, EN „Kept”):

| # | RO | EN |
|---|---|---|
| 1 | „Parola de acces și setările aplicației.” | The access password and the settings of the app. |
| 2 | „Catalogul de bilete și prețurile, programul, structura festivalului și oamenii inventați de la început: revin așa cum erau.” | The ticket catalogue and prices, the programme, the festival structure and the made-up people of the start: they come back as they were. |
| 3 | „Limba aleasă, preferința paginii de start și starea turului, în browserul tău.” | The chosen language, the start page preference and the state of the tour, in your browser. |
| 4 | „Fișierele video făcute în browser și rămase pe un dispozitiv: nu se ating, dar clipurile lor dispar din aplicație.” | Video files made in the browser and kept on a device: they are not touched, but their clips disappear from the app. |
| 5 | „Nimic din afara aplicației: nu se șterge nimic de pe un cont sau de la un serviciu.” | Nothing outside the app: nothing is deleted from an account or a service. |

În rândul 7, `<acum>` este numărul intrărilor din jurnal acum și `<start>` numărul intrărilor unui start proaspăt (azi 394). În rândul 6, `<n>` este numărul acreditărilor.

#### 3.3.2 Dialogul 2: ultima confirmare

| # | Element | RO | EN |
|---|---|---|---|
| 1 | Titlu | „Ultima confirmare” | The last confirmation |
| 2 | Corp | „Înainte de ștergere se face o copie a datelor de acum (se păstrează ultimele 3). Cu „Adu înapoi” poți readuce ultima copie. Dacă copia nu se poate face, nu se șterge nimic.” | Before anything is erased, a copy of the data as it is now is made (the last 3 are kept). "Bring back" restores the last copy. If the copy cannot be made, nothing is erased. |
| 3 | Buton secundar | „Nu, las-o așa” | No, leave it |
| 4 | Buton de pericol (roșu) | „Da, pornește de la zero”; cât timp rulează: „Se resetează…” (dezactivat) | Yes, start from zero; while running: Resetting… |

Clic pe „Da, pornește de la zero” trimite serverului confirmarea (`confirm` = `da`) și amprenta listei (5.4, pasul 2). După răspuns dialogul se închide oricum (și la eroare), iar mesajul apare în `reset-result`. „Nu, las-o așa” din oricare dialog închide fără nicio schimbare și nu lasă niciun mesaj (testat: `reset-result` rămâne absent).

Mesajele de rezultat: vezi 5.4. După o resetare reușită, tot site-ul se reîncarcă din date (invalidarea întregului aspect), deci ecranele deschise arată starea de pornire.

### 3.4 Dialogul „Adu înapoi”

Un singur dialog de confirmare (rol `alertdialog`, ton de pericol), deschis doar când există o copie.

| # | Element | RO | EN | Identificator |
|---|---|---|---|---|
| 1 | Titlu | „Adu înapoi ultima copie” | Bring back the last copy | nu are |
| 2 | Text | „Datele de acum (<înregistrări_acum> înregistrări, <jurnal_acum> intrări în jurnal) se înlocuiesc cu copia făcută la <moment>, înainte de o resetare (<înregistrări_copie> înregistrări, <jurnal_copie> intrări în jurnal). Tot ce s-a făcut după acel moment se pierde. Comutatoarele din Regie rămân cum sunt.” | The data as it is now (<înregistrări_acum> records, <jurnal_acum> journal entries) is replaced by the copy made at <moment>, before a reset (<înregistrări_copie> records, <jurnal_copie> journal entries). Everything done after that moment is lost. The switches in Regie stay as they are. | `restore-text` |
| 3 | Buton secundar | „Nu, las-o așa” | No, leave it | nu are |
| 4 | Buton de pericol | „Da, adu înapoi copia”; cât timp rulează: „Se aduce înapoi…” | Yes, bring the copy back; while running: Bringing it back… | nu are |

Locuri rezervate (în engleză aceleași, cu aceleași nume): `<înregistrări_acum>` este numărul tuturor înregistrărilor din toate colecțiile magaziei acum; `<jurnal_acum>` numărul intrărilor din jurnal acum; `<moment>` este momentul copiei, scris cu data și ora locale în limba curentă (formatul de dată și oră al limbii: `ro-RO` sau `en-GB`); `<înregistrări_copie>` și `<jurnal_copie>` sunt cifrele memorate în copie.

### 3.5 Starea „fără drept” a panoului

Pentru orice sesiune care nu este proprietar (unde panoul este totuși afișat, de exemplu pe pagini deschise și de alte roluri), în locul butoanelor apare un paragraf mic și estompat, `data-testid="reset-owner-only"`: RO „„Pornește de la zero” și „Adu înapoi” sunt doar pentru proprietar, cel care a intrat cu parola. Un cod de organizator nu are voie, ca să nu poată șterge demo-ul cineva din sală.” | EN "Start from zero" and "Bring back" are for the owner only, who entered with the password. An organiser code is not allowed, so that nobody in the room can erase the demo. Aceasta este doar o explicație: refuzul real este la server (5.4 și 5.5).

### 3.6 Taste și gesturi

| Ecran | Tastă / gest | Efect |
|---|---|---|
| Orice dialog | Escape | închide dialogul fără nicio schimbare |
| Orice dialog | Tab / Shift+Tab | focusul circulă numai între elementele dialogului |
| Orice dialog | clic pe fundal | închide |
| `/` | Enter pe „Începe cu pasul 1” | derulează la lista de pași |
| `/start` | Enter pe cardul „Prezentare în 5 minute” | pornește turul |
| Blocurile pliate | Enter sau Space pe sumar | deschide / închide |
| Telefon | atingere | echivalent cu clic; zona de atingere a butoanelor și a legăturilor-fișe are dimensiunea de atingere a cadrului |

## 4. Date

Entitățile partajate (comenzi, bilete, fani, reguli, campanii, structură, firme, jurnal) sunt definite în [../04-date.md](../04-date.md). Aici sunt: (a) ce citește și ce scrie acest modul, (b) **setul complet de date demo** cu care pornește aplicația și la care se întoarce resetarea (4.3 până la 4.17), (c) forma înregistrărilor pe care le scrie acest modul (4.18). Numele colecțiilor sunt scrise cu litere mici și liniuță jos; dacă [../04-date.md](../04-date.md) folosește alt nume pentru aceeași colecție, acela are prioritate, iar conținutul rămâne cel de aici.

### 4.1 Ce citește și ce scrie modulul

| Entitate | Citește | Scrie | Unde |
|---|---|---|---|
| Biletele (bilet: `customer_email`, `barcode`, `mapping_name`) | da: pentru legăturile pașilor 2, 3, 8, 11 | nu | 5.2 |
| Campaniile (stare: `status`) | da: prima campanie cu starea `live` pentru pasul 4 | nu | 5.2 |
| Catalogul de scenarii (id, titlu, rezumat) | da: pentru cele 19 rânduri | nu | 3.1.3 |
| Pașii turului (numărul lor) | da: pentru „<n> pași” | nu | 3.2.1 |
| Toate colecțiile magaziei și jurnalul | da: pentru lista resetării | da: la resetare (golește și reîncarcă) | 5.4 |
| Copiile de siguranță | da: „Adu înapoi” | da: înainte de resetare | 4.1.3 |
| Cookie-ul `scena_start` | da | da | 4.1.4 |
| Jurnalul | nu | `demo.reset`, `demo.restore` | 4.18 |

#### 4.1.1 Grupele resetării și colecțiile fiecăreia

Lista din dialogul 1 este grupată. **Fiecare colecție a magaziei aparține exact unei grupe**; o colecție care n-ar fi numită aici ar apărea la „Altele”, iar un test cere ca „Altele” să rămână goală. Colecțiile din grupa „switches” nu se ating niciodată.

| Grupă (`data-group`) | Etichetă RO | Etichetă EN | Colecții |
|---|---|---|---|
| `orders` | „Comenzi, coșuri, bilete și cumpărători” | Orders, carts, tickets and buyers | carts, orders, tickets, fans, coupons, installment_plans, attempts, queue, launch, drafts, risk_rules, risk_config, products, platform, platform_journal |
| `support` | „Întrebări, cazuri, reguli, documente și oferte” | Questions, cases, rules, documents and offers | cases, documents, rules, benefits, notifications, reports, team_tasks, choices, offers, priorities |
| `campaigns` | „Campanii, participanți și clipuri de campanie” | Campaigns, participants and campaign clips | campaigns, participants, accounts, clips, snapshots |
| `studio` | „Studio și mesajul artistului: acorduri, scanări, modele și clipuri” | Studio and the artist message: consents, scans, models and clips | studio_consents, studio_scans, studio_models, studio_clips, mesaj_artist, fan_studio, creatie |
| `bucla` | „Bucla: linkuri urmărite, deschideri și avantaje” | Bucla: tracked links, opens and perks | bucla_links, bucla_opens, bucla_perks |
| `frontrow` | „Frontrow: artiști, fani, misiuni, postări și jurnalul de puncte” | Frontrow: artists, fans, missions, posts and the points journal | frontrow, outbox |
| `events` | „Evenimente pregătite” | Prepared events | evenimente |
| `people` | „Oameni aduși de organizator și acorduri de locație” | People brought in by the organiser and location consents | oameni, locatie |
| `structure` | „Structura: departamente, posturi, decizii și ciorne” | Structure: departments, posts, decisions and drafts | directions, departments, subdepartments, posts, work_points, procedures, decisions, structure_drafts, structure_snapshots |
| `control` | „Event Control, program, teren și siguranță” | Event Control, programme, field and safety | control, programme, teren, siguranta, qm_log |
| `logistics` | „Logistică: intervale, furnizori, transporturi și sarcini” | Logistics: slots, suppliers, transports and tasks | slots, suppliers, transports, tasks |
| `money` | „Firme, contracte, facturi, bugete și stoc” | Firms, contracts, invoices, budgets and stock | firms, contracts, invoices, budgets, stock_moves, stock_requests |
| `messages` | „Conversații și predări” | Conversations and handoffs | threads, messages, handoffs, msg_seen |
| `scenarios` | „Scenariile din Regie” | The scenarios of Regie | scenario_runs, prezentare |
| `counters` | „Contoare” | Counters | counters |
| `switches` | „Comutatoarele din Regie (nu se ating)” | The switches in Regie (not touched) | ops, handoff_seen |
| `other` | „Altele” | Other | (orice colecție nenumită mai sus; trebuie să rămână goală) |

Eticheta grupei `frontrow` se află în dicționarul Frontrow, nu în cel al resetării; ea trebuie să existe în ambele limbi. Colecțiile `handoff_seen` (jetoanele de predare deja folosite) și `ops` (comutatoarele din Regie) **nu se șterg la resetare**: primele ca un link deja folosit să nu poată fi folosit din nou, celelalte pentru că sunt alegerea proprietarului. Jurnalul (lista de evenimente) se golește și el, separat de colecții.

#### 4.1.2 Previzualizarea resetării (ce întoarce pasul 1)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `rows` | listă de rânduri | da | un rând pentru fiecare grupă cu cel puțin o înregistrare ștearsă sau readusă | `[{group: orders, erased: 12, restored: 3}]` |
| `rows[].group` | text (numele grupei) | da | vezi 4.1.1 | `orders` |
| `rows[].erased` | număr întreg ≥ 0 | da | înregistrări care există acum și nu sunt în datele de pornire (noi sau schimbate); o înregistrare schimbată se numără și aici, și la `restored` | 12 |
| `rows[].restored` | număr întreg ≥ 0 | da | înregistrări din datele de pornire care lipsesc acum sau sunt schimbate: revin | 3 |
| `journal.now` | număr întreg | da | intrările din jurnal acum | 410 |
| `journal.start` | număr întreg | da | intrările unui start proaspăt | 394 |
| `frontrow_accreditations` | număr întreg ≥ 0 | da | acreditările de demo făcute de premii Frontrow aprobate, câte există acum în înregistrarea oamenilor (un singur rând de colecție, deci nu apar în tabel) | 0 |
| `digest` | text scurt (cifre și litere mici) | da | amprenta listei: se schimbă la orice schimbare a listei | `1k3x9a` |
| `clean` | adevărat/fals | da | nu e nimic de readus sau de șters | fals |

#### 4.1.3 Copia de siguranță

Se păstrează **cel mult 3 copii, cea mai nouă prima**. Locul depinde de stocul aplicației: rânduri separate în același loc cu datele (când stocul este Supabase, SCENA_STORE=supabase; rândurile copiilor nu ating rândul datelor, iar fiecare rând de date, de exemplu `stage` și `jury`, are copiile lui), fișiere `backup-<id>.json` lângă fișierul de date (stoc pe fișier) sau în memorie (stoc în memorie: teste, SCENA_PERSIST=0). Cele trei locuri păstrează aceleași promisiuni.

| Câmp (descrierea unei copii) | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text care se sortează cronologic | da | momentul copiei scris compact `AAAALLZZTHHMMSSmmmZ` (cifre și literele T și Z), cu `-<n>` la coadă dacă două copii cad în aceeași milisecundă | `20261206T021700123Z` |
| `at` | dată și oră ISO | da | momentul copiei | `2026-12-06T02:17:00.123Z` |
| `by` | text | da | întotdeauna `owner` (niciodată un nume sau o adresă) | `owner` |
| `reason` | text | da | întotdeauna `reset` | `reset` |
| `bytes` | număr | da | mărimea copiei | 812345 |
| `records` | număr | da | câte înregistrări din toate colecțiile ține copia | 2540 |
| `journal` | număr | da | câte intrări de jurnal ține copia | 394 |

Conținutul copiei („instantaneu”): pentru fiecare colecție, lista perechilor (cheie, valoare), plus tot jurnalul. Contoarele care descriu arhiva de jurnal (generația și numărul de intrări arhivate) nu intră în copie, pentru că ea ține tot jurnalul. Instantaneul este valid doar dacă are forma aceasta (o citire a unui fișier cu altă formă îl face să fie ignorat la căutarea celei mai noi copii).

#### 4.1.4 Cookie-ul primei pagini

| Câmp | Valoare |
|---|---|
| nume | `scena_start` |
| valoare când este activ | `start` |
| atribute | doar pe server (nu poate fi citit din scripturile paginii), `SameSite=Lax`, cale `/`, valabil 1 an (31 536 000 de secunde) |
| când lipsește | după parolă se deschide magazinul de bilete |

Cookie-ul este o comoditate a unui singur browser, nu o înregistrare: nu se scrie nimic pe server și resetarea nu îl atinge.

### 4.2 Ordinea de pornire a datelor demo (fazele)

Pornirea (la prima rulare, la resetare și la crearea unui stoc proaspăt) construiește datele în două etape. Fiecare parte „se sare singură” dacă există deja (regula STA-29), deci rularea de două ori nu schimbă nimic.

**Etapa A, baza** (stoc gol):

1. Catalogul public de bilete: cele 26 de produse din 4.4, citite dintr-o sursă fixă de date (fișier de catalog cu data citirii 2026-11-26). Un stoc de sursă mai mare de 100 000 este un substituent, nu un stoc real: se înlocuiește cu 500 și produsul se marchează `stock_synthetic`.
2. Codurile de cupon: ANDRU27 (al fanului demo) și cele trei coduri demo din 4.5.
3. Fanul demo (`fan:demo`).
4. Cele două regulamente inventate din 4.7, încărcate prin Juridic, cu toate regulile extrase confirmate de `seed`.

**Etapa B, restul**, în ordinea aceasta (fiecare fază poate depinde de cele dinainte):

| # | Faza | Ce creează | Depinde de | Subsecțiune |
|---|---|---|---|---|
| 1 | Cumpărătorii demo | 3 cumpărători, 3 comenzi, 6 bilete, 1 plan de rate | catalogul, ANDRU27 | 4.6 |
| 2 | Clipuri | campanie live, 14 participanți, 24 conturi, citiri simulate | benefits | 4.9 |
| 3 | Recomandări | 5 beneficii exemplu (autocare, fast lane) | nimic | 4.8 |
| 4 | Logistică („Program de test”) | 9 intervale, 4 furnizori, 6 transporturi, contract inventat, produs de o zi, 5 cumpărători, 2 beneficii de compensație, material etichetat | clipuri, Juridic | 4.10 |
| 5 | Programul real 2026 | 134 de seturi | nimic | 4.11 |
| 6 | Structura | 12 direcții, 84 departamente, 168 subdepartamente, 959 posturi, 48 locuri de lucru, 8 proceduri | programul (îl leagă de locuri) | 4.12 |
| 7 | Financiar | 15 firme, 51 contracte, 150 facturi, 26 bugete | structura | 4.13 |
| 8 | Mesaje | 23 conversații, 63 mesaje, 15 predări | structura, financiar | 4.14 |
| 9 | Frontrow | 2 artiști, 5 fani, 4 misiuni, 5 trimiteri, 4 postări, 4 premii, 2 legături, 5 conturi sociale, 5 răspunsuri | cumpărătorii demo | 4.15 |

Fazele 5 până la 9 sunt **versionate** printr-un contor din colecția `counters` (cheile din 4.16): un stoc cu versiunea curentă rămâne cum este (ce a făcut un organizator rămâne), un stoc mai vechi sau gol primește tot setul. La resetare, colecția `counters` se golește împreună cu restul, deci toate fazele se reiau ca la un stoc gol.

### 4.3 Ancorele de timp ale datelor

| Ancoră | Valoare | Folosită de |
|---|---|---|
| Ziua de referință a datelor financiare | 2026-11-26 | facturi, mesaje (orele conversațiilor sunt în această zi), bugete |
| Data citirii catalogului | 2026-11-26 | `read_at` al produselor, „26 noiembrie 2026” din texte |
| Comenzile cumpărătorilor demo | 2026-10-20T09:15Z, 2026-11-03T18:40Z, 2026-11-10T12:05Z | faza 1 |
| Comenzile cumpărătorilor „de o zi” | 2026-11-10T10:00Z (toate cinci) | faza 4 |
| Crearea campaniei, aderarea, citirile | 2026-11-15T09:00Z; 2026-11-18T09:00Z; 2026-11-20T12:00Z, 2026-11-23T12:00Z, 2026-11-26T12:00Z | faza 2 |
| Etichetarea materialului campaniei | 2026-11-26T09:00Z | faza 4 |
| Momentul pornirii | ora serverului la pornire sau la resetare | evenimentele din jurnal ale regulilor, contractul „avans”, toate datele Frontrow (relative) |
| Festivalul de test 2027 | 7 până la 9 iulie 2027 (zilele „Programului de test”) | faza 4 |
| Programul real | 8 până la 12 iulie 2026 | faza 5 |
| Ediția din magazin | 2027-07-07 până la 2027-07-12 (accesul biletelor de 5 zile) | catalog |

Rețineți diferența: catalogul vinde ediția 2027, programul real din Event Control este cel din 2026 (singurul publicat), iar „Programul de test” inventat este pe 2027. Datele „absolute” de mai sus nu se mută cu ceasul; numai Frontrow și „avansul” din contract depind de momentul pornirii (regula STA-30). Ratele în 8 tranșe au ultima dată de plată 21 iunie 2027 în catalog, dar o comandă cu rate poate fi plasată doar până la 21 noiembrie 2026 (opt rate se oferă numai cu cel puțin o lună înainte), de aceea cele trei comenzi demo sunt plasate la date fixe din trecut, nu la „acum”.

### 4.4 Catalogul de bilete (26 de produse + 1 produs de o zi)

Sursă: pagina publică a magazinului organizatorilor, citită la 2026-11-26; note ale sursei: valorile de stoc peste 100 000 sunt substituenți. Valuta de bază: RON. Pe magazin: nume „Beach, Please! Festival”, cod magazin `bp`, rambursarea biletelor este dezactivată, comenzile nu se pot anula. Prețurile sunt în bani (1 leu = 100 bani); `taxă` este taxa de rezervare per bilet, în lei, pentru tipul `fixed`, sau procent pentru `percent`.

Coloana „stoc după seed” arată stocul după cele trei comenzi și cinci comenzi „de o zi” plasate de seed (6 bilete GA vândute: 500 − 6 = 494; 5 de o zi: 100 − 5 = 95). Pe un stoc proaspăt, fără alte cumpărări, acestea sunt valorile.  Produsul 9001 nu există în sursă: este adăugat de faza 4.

| product_id | sku | nume | ordine | grup | preț (bani) | taxă (tip, sumă) | stoc la încărcare | stoc după seed | zile | acces de la | acces până | rate (max, ultima plată) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1865 | `BEACHPLEASE_BP_PARTY_1911_GA` | BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026 | 0 | tickets | 6288 | fixed, 18.87 | 0 | 0 | 1 | 2026-11-19 | 2026-11-20 | nu |
| 1866 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER2` | BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026 | 0 | tickets | 8385 | fixed, 25.15 | 0 | 0 | 1 | 2026-11-19 | 2026-11-20 | nu |
| 1867 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER3` | BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026 | 0 | tickets | 10481 | fixed, 31.44 | 0 | 0 | 1 | 2026-11-19 | 2026-11-20 | nu |
| 1395 | `BG_ADRIANNOROCEL_1908_CATA` | Cat. A: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | - | fără preț | fixed, 0 | 0 | 0 | - | - | - | nu |
| 1396 | `BG_ADRIANNOROCEL_1908_CATB` | Cat. B: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | - | fără preț | fixed, 0 | 0 | 0 | - | - | - | nu |
| 1397 | `BG_ADRIANNOROCEL_1908_CATC` | Cat. C: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | - | fără preț | fixed, 0 | 0 | 0 | - | - | - | nu |
| 1868 | `checkin-processing-services` | Checkin processing services | 0 | - | 7500 | fixed, 0 | 0 | 0 | - | - | - | nu |
| 1398 | `BG_ADRIANNOROCEL_1908_CATD` | Loc fără masă: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | - | fără preț | fixed, 0 | 0 | 0 | - | - | - | nu |
| 25 | `personalization-processing-services` | Personalization processing services | 0 | - | 7500 | fixed, 0 | 0 | 0 | - | - | - | nu |
| 533 | `TICKET-UPGRADE` | Ticket Upgrade | 0 | - | 0 | percent, 30 | 0 | 0 | - | - | - | nu |
| 833 | `BEACHPLEASE_2027_GA` | BEACH PLEASE 2027: General Access [U+2013] 5 Days Pass | 1 | tickets | 87555 | fixed, 100 | 500 (în sursă: 494111, marcat sintetic) | 494 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 835 | `BEACHPLEASE_2027_GC` | BEACH PLEASE 2027: GOLDEN CIRCLE [U+2014] 5 Days Pass | 3 | tickets | 152955 | fixed, 100 | 500 (în sursă: 495750, marcat sintetic) | 500 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 834 | `BEACHPLEASE_2027_GAP` | BEACH PLEASE 2027: General Access Plus [U+2013] 5 Days Pass | 4 | tickets | 93005 | fixed, 100 | 500 (în sursă: 4998108, marcat sintetic) | 500 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 836 | `BEACHPLEASE_2027_VIP` | BEACH PLEASE 2027: VIP [U+2014] 5 Days Pass | 5 | tickets | 152955 | fixed, 100 | 500 (în sursă: 499798, marcat sintetic) | 500 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 838 | `BEACHPLEASE_2027_UVIP` | BEACH PLEASE 2027: ULTRA VIP [U+2014] 5 Days Pass | 6 | tickets | 207455 | fixed, 100 | 500 (în sursă: 499966, marcat sintetic) | 500 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 837 | `BEACHPLEASE_2027_UVIP+GC` | BEACH PLEASE 2027: ULTRA VIP + GOLDEN CIRCLE [U+2014] 5 Days Pass | 7 | tickets | 294655 | fixed, 100 | 500 (în sursă: 499829, marcat sintetic) | 500 | 5 | 2027-07-07 | 2027-07-12 | da, 8, 2027-06-21 |
| 2028 | `BEACHPLEASE_2027_CMP_CAMPING_PLACE` | Camping Pass | 10 | accommodation | 40875 | fixed, 0 | 479 | 479 | 5 | - | - | nu |
| 844 | `BEACHPLEASE_GA_DAY4_PDV` | GENERAL ACCESS [U+2014] 1 Day Pass: SUNDAY, 12 JUL | 11 | - | 59500 | fixed, 0 | 0 | 0 | - | 2026-07-12 | 2026-07-13 | nu |
| 2029 | `BEACHPLEASE_2027_CMP_PREPITCHED` | Pre-Pitched Tent | 12 | accommodation | 40875 | fixed, 0 | 86 | 86 | 5 | - | - | nu |
| 2030 | `BEACHPLEASE_2027_CMP_GLAMPING_2P` | Glamping (2 pers) | 14 | accommodation | 231625 | fixed, 0 | 14 | 14 | 5 | - | - | nu |
| 2031 | `BEACHPLEASE_2027_CMP_GLAMPING_4P` | Glamping (4 pers) | 16 | accommodation | 258875 | fixed, 0 | 14 | 14 | 5 | - | - | nu |
| 2032 | `BEACHPLEASE_2027_CMP_SQUAD_CABIN` | Squad Cabin | 18 | accommodation | 271955 | fixed, 0 | 5 | 5 | 5 | - | - | nu |
| 839 | `BEACHPLEASE_UVIP_DAY4_PDV` | ULTRA VIP & GOLDEN CIRCLE [U+2014] 1 Day Pass: SUNDAY, 12 JUL | 19 | - | 146500 | fixed, 0 | 0 | 0 | - | 2026-07-12 | 2026-07-13 | nu |
| 2034 | `BEACHPLEASE_2027_CMP_TINYHOUSE` | Tiny House (by Viewbox Houses) | 22 | accommodation | 654000 | fixed, 0 | 1 | 1 | 5 | - | - | nu |
| 2035 | `BEACHPLEASE_2027_CMP_EXPANDABLE_CONTAINER` | Expandable Container (by Viewbox Houses) | 24 | accommodation | 817500 | fixed, 0 | 1 | 1 | 5 | - | - | nu |
| 2036 | `BEACHPLEASE_2027_CMP_CAMPERVAN` | Campervan Pass | 30 | accommodation | 217455 | fixed, 0 | 25 | 25 | 5 | - | - | nu |
| 9001 | `PROGRAM_TEST_BILET_ZI_0708` | Bilet de o zi · 8 iulie · demo | 9001 | tickets | 12000 | fixed, 0 | 100 (inventat) | 95 | 1 | 2027-07-08 | 2027-07-08 | nu |

Observații: (1) produsele fără preț (cele patru „Cat. A/B/C” și „Loc fără masă” de la Nibiru Beer Garden) există în catalog, dar nu se pot cumpăra; (2) produsul `checkin-processing-services` (75 lei = 7500 bani) este taxa de check-in pe bilet; (3) produsul `TICKET-UPGRADE` are taxă de tip procent, 30, și dă prețul de upgrade (regula din 4.6); (4) cele șase bilete de 5 zile pot fi plătite în rate: cel mult 8, ultima plată 2027-06-21; (5) produsul 9001 are `source` egal cu „Program de test (inventat)”, `read_at` 2026-11-10T10:00:00.000Z, cod magazin `program-test`, preț 12000 bani, taxă 0, stoc 100 (sintetic), o zi, acces 2027-07-08 până la 2027-07-08, fără rate, `sort_order` 9001, grup `tickets`, nume „Bilet de o zi · 8 iulie · demo”.

### 4.5 Cupoane (17)

| Cod | Proprietar | Fel | Valoare | Expiră | Limită de folosiri | Afișat pe coș |
|---|---|---|---|---|---|---|
| `ANDRU27` | `fan:demo` | procent | 10 | 2027-12-31 | fără limită | da |
| `SCENA20` | `promo:demo` | procent | 20 | 2027-12-31 | 25 | da |
| `BONUS50` | `promo:demo` | fix | 5000 bani (50 lei) | 2027-12-31 | fără limită | da |
| `VARA25` | `promo:demo` | procent | 25 | 2026-06-30 (deja expirat; ca să se poată încerca mesajul „expirat”) | fără limită | nu |
| 13 coduri personale | câte un fan | (fără definiție de valoare: cod de urmărire, nu scade nimic) | | | | nu |

Cele 13 coduri personale (câte unul pe participant al campaniei din 4.9, în afară de fanul demo, care folosește ANDRU27): au forma primelor **cinci litere mari ale numelui complet, fără spații și fără semne diacritice**, urmate de **două cifre alese la întâmplare** la fiecare pornire: Raluca Moldovan: `RALUC`, Teodor Barbu: `TEODO`, Alina Stanciu: `ALINA`, Vlad Ionescu: `VLADI`, Denisa Marin: `DENIS`, Radu Petrescu: `RADUP`, Bianca Toma: `BIANC`, Cătălin Neagu: `CATAL`, Miruna Lazăr: `MIRUN`, Ștefan Dobre: `STEFA`, Oana Cristea: `OANAC`, Paul Enache: `PAULE`, Ioana Vasilescu: `IOANA`. Cifrele nu sunt fixe între porniri (de aceea resetarea le maschează la comparare, vezi 5.7). Un cupon are un singur proprietar; o comandă poartă un singur cupon.

### 4.6 Cumpărătorii demo, comenzile, biletele, planul de rate

#### 4.6.1 Cumpărătorii și comenzile (faza 1)

Comenzile se plasează prin aceleași funcții ca o comandă adevărată (coș, adăugare produse, e-mail de oaspete, cupon, rate, plasare), la **date fixe din trecut**. Numerele de comandă sunt `SCN-` urmat de 6 cifre, crescătoare: `SCN-000001` etc. Toate sunt marcate `synthetic`.

| Comandă | Cumpărător | Oraș | Produs | Cantitate | Cupon | Rate | Plasată | Brățară |
|---|---|---|---|---|---|---|---|---|
| SCN-000001 | Ioana Vasilescu, `ioana.vasilescu@example.test` | Cluj-Napoca | `BEACHPLEASE_2027_GA` | 1 | nu | nu | 2026-10-20T09:15:00Z | `DEMO-0001` pe primul bilet |
| SCN-000002 | Matei Drăgan, `matei.dragan@example.test` | Iași | `BEACHPLEASE_2027_GA` | 4 | `ANDRU27` | nu | 2026-11-03T18:40:00Z | nu |
| SCN-000003 | Sara Popescu, `sara.popescu@example.test` | Brașov | `BEACHPLEASE_2027_GA` | 1 | nu | 8 | 2026-11-10T12:05:00Z | nu |

Totaluri (bani): 

| Comandă | Subtotal | Reducere | Taxă de rezervare | Taxă platformă | Taxă rate | Total de plată | Cantitate totală |
|---|---|---|---|---|---|---|---|
| SCN-000001 | 87555 | 0 | 10000 | 0 | 0 | 97555 | 1 |
| SCN-000002 | 350220 | 35022 (10% din subtotal, rotunjit) | 40000 | 0 | 0 | 355198 | 4 |
| SCN-000003 | 87555 | 0 | 10000 | 0 | 0 | 97555 | 1 |

Taxa de rezervare este 100 lei pe bilet (taxa produsului), adică 10000 bani × cantitatea. Comanda 2 poartă `coupon_owner` = `fan:demo` și `coupon_code` = `ANDRU27`. Comenzile 1 și 3 au `coupon_owner` gol. Stocul `BEACHPLEASE_2027_GA` scade cu cantitatea comandată.

Fiecare cumpărător are și o înregistrare de fan (`fan:<uuid>`) cu `display_name`, `city` și `synthetic`; câmpul `ticket_barcodes` ține codurile biletelor lui (1, 4, 1).

Dacă un pas al unei comenzi (adăugare, e-mail, cupon, rate) nu reușește, comanda cumpărătorului se sare și nu se numără; `seed` întoarce numărul cumpărătorilor adăugați. Un cumpărător care are deja o comandă se sare (idempotență).

#### 4.6.2 Biletele (6 + 5 de o zi, cu cele de la 4.10)

Un bilet pe unitate comandată, `entity_id` crescător de la 1, `barcode` de 16 caractere hexazecimale mari, **alese la întâmplare** (nu sunt fixe între porniri; legăturile ghidului le citesc din date).

| entity_id | Comandă | E-mail | Produs | Stare | check-in făcut | Termen check-in | Taxă check-in | Personalizare permisă | Termen personalizare | Descărcare | Brățară |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | SCN-000001 | ioana.vasilescu | `BEACHPLEASE_2027_GA` | `valid` | nu | 2027-06-07 | 7500 | da | 2027-06-07 | da | `DEMO-0001` |
| 2 la 5 | SCN-000002 | matei.dragan | idem | `valid` | nu | 2027-06-07 | 7500 | da | 2027-06-07 | da | nu |
| 6 | SCN-000003 | sara.popescu | idem | `valid` | nu | 2027-06-07 | 7500 | da | 2027-06-07 | da | nu |
| 7 la 11 | SCN-000004 la 008 | cei 5 din 4.10 | `PROGRAM_TEST_BILET_ZI_0708` | `valid` | nu | 2027-06-08 | 7500 | da | 2027-06-08 | da | nu |

Termenul de check-in și cel de personalizare sunt cu 30 de zile înaintea datei de început a accesului biletului (2027-07-07, respectiv 2027-07-08). Toate biletele sunt `synthetic`. Biletele GA au cinci opțiuni de upgrade; biletele de o zi nu au niciuna. **Prețul unui upgrade** = diferența de preț dintre produsul țintă și cel de acum, mărită cu 30% (taxa produsului `TICKET-UPGRADE`), rotunjită la un ban:

| Spre | Preț de upgrade (bani) |
|---|---|
| `BEACHPLEASE_2027_GC` | 85020 |
| `BEACHPLEASE_2027_GAP` | 7085 |
| `BEACHPLEASE_2027_VIP` | 85020 |
| `BEACHPLEASE_2027_UVIP` | 155870 |
| `BEACHPLEASE_2027_UVIP+GC` | 269230 |

Biletul de referință al turului și al ghidului este cel al Ioanei (e-mailul `ioana.vasilescu@example.test`). Biletul Sarei este cel cu `sara.popescu@example.test`. Biletul „de o zi” al pasului 8 este primul bilet (în ordinea creării) al produsului `PROGRAM_TEST_BILET_ZI_0708`.

#### 4.6.3 Planul de rate al Sarei

| Câmp | Valoare |
|---|---|
| `plan_id` | `PLAN-SCN-000003` |
| comanda | SCN-000003 |
| `customer_email` | sara.popescu@example.test |
| `total_amount` | 97555 |
| `installments_count` | 8 |
| `paid_count` | 1 |
| stare | `active` |

Ratele (plata `SCN-000003-R<k>`): prima 12197 bani, scadentă 2026-11-10, plătită la 2026-11-10T12:05:00.000Z; următoarele șapte câte 12194 bani, scadente la 2026-12-10, 2027-01-10, 2027-02-10, 2027-03-10, 2027-04-10, 2027-05-10, 2027-06-10, toate cu starea `due`, neplătite. Regula: rata de bază este întregul de jos al totalului împărțit la 8 (12194), iar prima rată primește restul (97555 − 7 × 12194 = 12197); fiecare scadență este în aceeași zi a lunii cu data comenzii, cu k − 1 luni mai târziu. Planul este ținut de [24 Magazin, coș, plată](24-magazin-cos-plata.md).

#### 4.6.4 Coșurile

Opt coșuri, câte unul pe comandă, toate `locked` (blocate) și cu `order_number` setat; `installments_count` este 8 la coșul comenzii SCN-000003 și gol la celelalte; `applied_coupons` este `["ANDRU27"]` la coșul comenzii SCN-000002 și gol la celelalte.

### 4.7 Fanii (21)

Un fan are `id` (`fan:demo` sau `fan:<uuid>`), `email`, `display_name`, `city`, `birth_year`, `ticket_barcodes`, `risk_score` (0 la toți), `synthetic` (adevărat la toți). Lista, în ordinea creării:

| # | email | nume | oraș | an naștere | bilete deținute |
|---|---|---|---|---|---|
| 1 | fan.demo@example.test | Fan demo | - | 1993 | 0 |
| 2 | ioana.vasilescu@example.test | Ioana Vasilescu | Cluj-Napoca | 1996 | 1 |
| 3 | matei.dragan@example.test | Matei Drăgan | Iași | - | 4 |
| 4 | sara.popescu@example.test | Sara Popescu | Brașov | - | 1 |
| 5 | raluca.moldovan@example.test | Raluca Moldovan | - | 1998 | 0 |
| 6 | teodor.barbu@example.test | Teodor Barbu | - | 1996 | 0 |
| 7 | alina.stanciu@example.test | Alina Stanciu | - | 2001 | 0 |
| 8 | vlad.ionescu@example.test | Vlad Ionescu | - | 1999 | 0 |
| 9 | denisa.marin@example.test | Denisa Marin | - | 2003 | 0 |
| 10 | radu.petrescu@example.test | Radu Petrescu | - | 1990 | 0 |
| 11 | bianca.toma@example.test | Bianca Toma | - | 2000 | 0 |
| 12 | catalin.neagu@example.test | Cătălin Neagu | - | 1997 | 0 |
| 13 | miruna.lazar@example.test | Miruna Lazăr | - | 2002 | 0 |
| 14 | stefan.dobre@example.test | Ștefan Dobre | - | 1995 | 0 |
| 15 | oana.cristea@example.test | Oana Cristea | - | 1994 | 0 |
| 16 | paul.enache@example.test | Paul Enache | - | 2004 | 0 |
| 17 | cezar.albu@example.test | Cezar Albu | - | - | 1 |
| 18 | dana.preda@example.test | Dana Preda | - | - | 1 |
| 19 | emil.rusu@example.test | Emil Rusu | - | - | 1 |
| 20 | flavia.nistor@example.test | Flavia Nistor | - | - | 1 |
| 21 | gabi.tudose@example.test | Gabi Tudose | - | - | 1 |

Notă: Fanul demo are `birth_year` 1993 după ce aderă la campanie (la crearea lui, 4.2 etapa A, anul este gol). Ordinea este cea din magazie: fanul demo, cei trei cumpărători, cei doisprezece participanți ai campaniei care nu sunt cumpărători (anii de naștere din 4.9), apoi cei cinci cumpărători „de o zi”.

#### 4.7.1 Cele trei documente inventate și cele 26 de reguli

Documentele se încarcă prin Juridic ([18 Juridic](18-juridic.md)) cu `dataset` = `inventat`; regulile extrase sunt confirmate de `seed` (actor `seed`). Extragerea regulilor (care propoziție devine ce regulă, cheile ca `checkin.fee`) este a modulului 18; rezultatul pentru aceste trei texte, așa cum îl cer testele, este tabelul de mai jos. Textul documentelor (verbatim, cu rânduri goale între articole, exact așa cum se încarcă):

**Document 1: „Regulamentul Festivalului Marea Albastră 2027”**

```
Regulamentul Festivalului Marea Albastră 2027
Document inventat pentru demo. Festivalul și organizatorul sunt fictive.

Articolul 1. Obiectul regulamentului.
Prezentul regulament se aplică Festivalului Marea Albastră 2027, organizat de Asociația Far din Larg.

Articolul 2. Biletul de acces.
Biletul de acces general permite intrarea în incinta festivalului în toate cele trei zile.

Articolul 3. Prețul biletului.
Prețul unui bilet de acces general este de 450 RON.

Articolul 4. Check-in.
Fiecare bilet trebuie confirmat prin check-in înainte de intrare.

Articolul 5. Taxa de check-in.
Taxa de check-in este de 75 RON pe bilet.

Articolul 6. Termenul de check-in.
Check-in-ul se poate face cu 7 zile înainte de începerea festivalului.

Articolul 7. Programul ghișeelor.
Ghișeele de check-in sunt deschise între 12:00 și 20:00.

Articolul 8. Personalizarea biletului.
Biletul se personalizează cu numele participantului până la 12 iunie 2027.

Articolul 9. După personalizare.
După termenul de personalizare, numele de pe bilet nu mai poate fi schimbat.

Articolul 10. Rambursarea biletului.
Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.

Articolul 11. Modul de returnare.
Valoarea biletului se returnează în contul din care s-a făcut plata.

Articolul 12. Costul rambursării.
Din suma rambursată se reține o taxă de procesare de 15 RON.

Articolul 13. Brățara de plată.
Fiecare participant primește o brățară de acces cu plata fără numerar.

Articolul 14. Soldul brățării.
Soldul rămas pe brățară se rambursează în termen de 30 zile după încheierea festivalului.

Articolul 15. Activarea brățării.
Taxa de activare a brățării este de 10 RON.

Articolul 16. Vârsta de acces.
Accesul este permis persoanelor cu vârsta de minimum 16 ani împliniți.

Articolul 17. Minorii.
Minorii sub 16 ani pot intra doar însoțiți de un adult.

Articolul 18. Plata în rate.
Plata în rate este disponibilă pentru comenzi de peste 300 RON.

Articolul 19. Numărul de rate.
Numărul maxim de rate este de 4, fără dobândă.

Articolul 20. Prima rată.
Prima rată se achită la momentul comenzii.

Articolul 21. Ultima rată.
Ultima rată trebuie plătită până la 1 mai 2027.

Articolul 22. Upgrade.
Un bilet poate fi mărit la o categorie superioară, în limita locurilor disponibile.

Articolul 23. Taxa de upgrade.
Taxa de upgrade este de 20 RON pe bilet.

Articolul 24. Cererea de upgrade.
Cererea de upgrade se depune până la 1 iulie 2027.

Articolul 25. Porțile festivalului.
Porțile festivalului se deschid la 16:00.

Articolul 26. Modificări.
Organizatorul poate modifica programul din motive de siguranță.
```

**Document 2: „Regulamentul campaniei Valul de Vară”**

```
Regulamentul campaniei Valul de Vară
Document inventat pentru demo. Campania, festivalul și organizatorul sunt fictive.

Articolul 1. Organizatorul.
Campania Valul de Vară se adresează cumpărătorilor Festivalului Marea Albastră 2027 și este organizată de Asociația Far din Larg.

Articolul 2. Participarea.
Participarea la campanie este gratuită.

Articolul 3. Rambursarea.
Cererea de rambursare se depune în termen de 30 zile de la achiziția biletului.

Articolul 4. Check-in.
Taxa de check-in este de 50 RON pe bilet.

Articolul 5. Vârsta.
Pot participa persoane cu vârsta de minimum 18 ani împliniți.

Articolul 6. Personalizarea.
Personalizarea biletului se face până la 28 mai 2027.

Articolul 7. Premiile.
Premiile se acordă prin tragere la sorți, în prezența unui reprezentant al organizatorului.
```

**Document 3: „Contract furnizare tehnică · Sonor Fictiv SRL (inventat)”** (încărcat de faza 4)

```
Contract de furnizare tehnică · Sonor Fictiv SRL
Document inventat pentru demo. Furnizorul, organizatorul și festivalul sunt fictive și nimic de aici nu este un contract real.

Articolul 1. Lista tehnică.
Furnizorul trimite lista tehnică a echipamentelor până la 15 iunie 2027.

Articolul 2. Livrarea.
Sistemul de sunet ajunge pe locul evenimentului cu 5 zile înainte de începutul festivalului.

Articolul 3. Extensia de scenă.
Pentru Orchestra Pietrelor Vii, extensia de scenă se montează cu 3 zile înainte de începutul festivalului.

Articolul 4. Planul de montaj.
Planul de montaj se predă organizatorului cu 14 zile înainte de începutul festivalului.

Articolul 5. Avansul.
Avansul se plătește în termen de 10 zile de la semnarea contractului.

Articolul 6. Echipa tehnică.
Furnizorul confirmă numele echipei tehnice până la 1 iunie 2027.

Articolul 7. Penalități.
Penalitatea pentru fiecare zi de întârziere este de 200 lei.
```

Cele 26 de reguli (15 din primul document, 4 din al doilea, 7 din al treilea; toate cu `valid_from` și `valid_to` goale, `confirmed_by` = `seed`, `statement` și `source_sentence` egale cu propoziția sursă, `id` un uuid):

| # | document | cheie | valoare |
|---|---|---|---|
| 1 | Regulamentul Festivalului Marea Albastră 2027 | `other.fee` | 450 RON |
| 2 | Regulamentul Festivalului Marea Albastră 2027 | `checkin.fee` | 75 RON |
| 3 | Regulamentul Festivalului Marea Albastră 2027 | `checkin.deadline` | 7 zile |
| 4 | Regulamentul Festivalului Marea Albastră 2027 | `checkin.time` | 12:00 |
| 5 | Regulamentul Festivalului Marea Albastră 2027 | `personalize.deadline` | 2027-06-12 |
| 6 | Regulamentul Festivalului Marea Albastră 2027 | `refund.deadline` | 14 zile |
| 7 | Regulamentul Festivalului Marea Albastră 2027 | `refund.fee` | 15 RON |
| 8 | Regulamentul Festivalului Marea Albastră 2027 | `wristband.deadline` | 30 zile |
| 9 | Regulamentul Festivalului Marea Albastră 2027 | `wristband.fee` | 10 RON |
| 10 | Regulamentul Festivalului Marea Albastră 2027 | `age` | 16 |
| 11 | Regulamentul Festivalului Marea Albastră 2027 | `installments.fee` | 300 RON |
| 12 | Regulamentul Festivalului Marea Albastră 2027 | `installments.deadline` | 2027-05-01 |
| 13 | Regulamentul Festivalului Marea Albastră 2027 | `fee` | 20 RON |
| 14 | Regulamentul Festivalului Marea Albastră 2027 | `other.deadline` | 2027-07-01 |
| 15 | Regulamentul Festivalului Marea Albastră 2027 | `other.time` | 16:00 |
| 16 | Regulamentul campaniei Valul de Vară | `refund.deadline` | 30 zile |
| 17 | Regulamentul campaniei Valul de Vară | `checkin.fee` | 50 RON |
| 18 | Regulamentul campaniei Valul de Vară | `age` | 18 |
| 19 | Regulamentul campaniei Valul de Vară | `personalize.deadline` | 2027-05-28 |
| 20 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 2027-06-15 |
| 21 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 5 zile |
| 22 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 3 zile |
| 23 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 14 zile |
| 24 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 10 zile |
| 25 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.deadline` | 2027-06-01 |
| 26 | Contract furnizare tehnică · Sonor Fictiv SRL (inventat) | `other.fee` | 200 RON |

Din acestea, contradicțiile pe care se bazează ghidul: `age` (16 contra 18), `checkin.fee` (75 RON contra 50 RON), `refund.deadline` (14 zile contra 30 zile), `personalize.deadline` (12 iunie 2027 contra 28 mai 2027). Testele cer: regula `age` a campaniei are valoarea „18”; regula `age` a festivalului „16”.

### 4.8 Beneficiile (14)

Toate cu `example` adevărat (ecranele spun că sunt exemple, nu oferte reale ale organizatorilor).

| id | Nume | Fel | Stoc | Valoare (bani) | Cod magazin | Condiții |
|---|---|---|---|---|---|---|
| `benefit:clipuri:backstage-artist` | Acces backstage și timp cu artistul preferat | `meet_artist` | 1 | gol | gol | gol |
| `benefit:clipuri:backstage` | Acces backstage | `backstage` | 1 | gol | gol | gol |
| `benefit:clipuri:vip-group` | Brățări VIP pentru grupul tău | `vip_wristband` | 1 | gol | gol | gol |
| `benefit:clipuri:upgrade` | Upgrade de bilet | `upgrade` | 1 | gol | gol | gol |
| `benefit:clipuri:fast-lane` | Fast lane | `fast_lane` | 2 | gol | gol | gol |
| `benefit:clipuri:credit` | Credit pe brățară | `credit` | 2 | gol | gol | gol |
| `benefit:clipuri:merch` | Merch | `merch` | 2 | gol | gol | gol |
| `benefit:recomandari:autocar-cluj` | Autocar din Cluj | `transport` | 12 | 18000 | gol | „Exemplu: nu este oferit de organizatori. Stoc și preț inventate.” |
| `benefit:recomandari:autocar-iasi` | Autocar din Iași | `transport` | 8 | 15000 | gol | idem |
| `benefit:recomandari:autocar-timisoara` | Autocar din Timișoara | `transport` | 6 | 20000 | gol | idem |
| `benefit:recomandari:autocar-bucuresti` | Autocar din București | `transport` | 20 | 12000 | gol | idem |
| `benefit:recomandari:fast-lane` | Fast lane | `fast_lane` | 40 | 9000 | gol | idem |
| `benefit:program:upgrade` | Upgrade de bilet (compensație pentru schimbarea programului) | `upgrade` | 60 | 5000 | `program-test` | „Exemplu: nu este oferit de organizatori. Stoc și valoare inventate.” |
| `benefit:program:credit` | Credit pe brățară (compensație pentru schimbarea programului) | `credit` | 60 | 3000 | `program-test` | idem |

Cele șapte premii ale campaniei (primele 7 rânduri) sunt împărțite pe locuri: locul 1 `backstage-artist`, 2 `backstage`, 3 `vip-group`, 4 `upgrade`, 5 și 6 `fast-lane`, 7 și 8 `credit`, 9 și 10 `merch` (stocul este numărul de câștigători: 1, 1, 1, 1, 2, 2, 2 = 10 locuri).

### 4.9 Campania de clipuri (faza 2)

| Câmp | Valoare |
|---|---|
| `id` | `campaign:beach-please-2027-clipuri` |
| `event_name` | „Beach, Please! 2027” |
| `organizer` | „Beach, Please!” |
| `title` | „Beach, Please! 2027 · Clipuri” |
| `allow_fan_footage` | adevărat |
| `platforms` | youtube, tiktok, instagram |
| `hashtags` | `BeachPlease2027`, `ScenaDemo` |
| `starts_at` | 2026-11-15 (păstrat ca 2026-11-15T00:00:00.000Z) |
| `ends_at` | 2027-07-06 (păstrat ca 2027-07-06T23:59:59.999Z) |
| `min_views_per_clip` | 5000 |
| `min_age` | 18 (regulă a campaniei, din documentul 2) |
| `status` | `live` |
| creată la | 2026-11-15T09:00:00Z (evenimentul `campaign.created`, actor „Beach, Please!”) |

Materialele (patru; `id` uuid la fiecare): „Interviu cu artistul de închidere (exemplu)” (`https://example.test/materiale/interviu-1`, fel `interviu`); „Momentul de pe scena principală (exemplu)” (`https://example.test/materiale/scena-principala`, fel `scena`); „Culise din ziua de montaj (exemplu)” (`https://example.test/materiale/montaj`, fel `altul`); și, adăugat de faza 4 la 2026-11-26T09:00:00Z, „Interviu cu Trupa Nisipul Cântă (exemplu)” (`https://example.test/materiale/interviu-nisip`, fel `interviu`, `slot_id` = `slot:2027-07-08-mare-nisip`). Din clipurile campaniei, sortate după id, **fiecare al cincilea** (pozițiile 1, 6, 11, … adică indicii 0, 5, 10, …) primește `material_id` al acestui material (la 74 de clipuri: 15).

Premiile campaniei: vezi 4.8 (locuri 1 până la 10).

Participanții (14; toți `accepts_label_rule` adevărat, `joined_at` 2026-11-18T09:00:00Z, `code` = codul din 4.5; `display_name` ca mai jos). Conturile, de tipul `provider` = `simulated`, `verified` adevărat, `connected_at` la aderare; `id` de cont = `<platformă>:<handle>`:

| # | Nume | E-mail | An | Conturi |
|---|---|---|---|---|
| 1 | Fan demo | fan.demo@example.test | 1993 | tiktok `@andru.demo`, instagram `@andru.demo` |
| 2 | Raluca Moldovan | raluca.moldovan@example.test | 1998 | tiktok `@raluca.clips`, tiktok `@raluca.scena`, tiktok `@raluca.backup`, instagram `@raluca.m` |
| 3 | Teodor Barbu | teodor.barbu@example.test | 1996 | tiktok `@teo.festival`, tiktok `@teo.second`, youtube `@teodorbarbu` |
| 4 | Alina Stanciu | alina.stanciu@example.test | 2001 | tiktok `@alina.vibes`, tiktok `@alina.archive`, instagram `@alina.stanciu` |
| 5 | Vlad Ionescu | vlad.ionescu@example.test | 1999 | tiktok `@vlad_boost` |
| 6 | Denisa Marin | denisa.marin@example.test | 2003 | instagram `@denisa.marin`, tiktok `@denisa.m` |
| 7 | Radu Petrescu | radu.petrescu@example.test | 1990 | youtube `@radupetrescu` |
| 8 | Bianca Toma | bianca.toma@example.test | 2000 | tiktok `@bianca.toma` |
| 9 | Cătălin Neagu | catalin.neagu@example.test | 1997 | tiktok `@catalin_notag` |
| 10 | Miruna Lazăr | miruna.lazar@example.test | 2002 | instagram `@miruna.lazar` |
| 11 | Ștefan Dobre | stefan.dobre@example.test | 1995 | tiktok `@stefan.dobre` |
| 12 | Oana Cristea | oana.cristea@example.test | 1994 | instagram `@oana.cristea`, tiktok `@oana.c` |
| 13 | Paul Enache | paul.enache@example.test | 2004 | youtube `@paulenache` |
| 14 | Ioana Vasilescu | ioana.vasilescu@example.test | 1996 | tiktok `@ioana.vasilescu` |

Total conturi: 24. Mânerele care se termină în `_boost` fac ca furnizorul simulat să inventeze un salt brusc fără aprecieri, iar cele care se termină în `_notag` produc un clip fără una dintre cele două etichete cerute (`BeachPlease2027`, `ScenaDemo`). Ioana Vasilescu este și cumpărătoare (comanda SCN-000001), de aceea biletul ei arată locul din campanie.

Citiri simulate: trei, la 2026-11-20T12:00Z, 2026-11-23T12:00Z și 2026-11-26T12:00Z (la trei zile una de alta), aplicate pe toate cele 24 de conturi cu furnizorul simulat din [32 Campanii de clipuri](32-campanii-clipuri.md). Rezultatul pe datele de acum: 74 de clipuri (47 TikTok, 17 Instagram, 10 YouTube), 172 de citiri (instantanee de vizualizări, aprecieri, comentarii), dintre care un clip marcat „flagged” la ultima citire (un salt la 86321 de vizualizări fără aprecieri, pe un cont `_boost`), 36 de clipuri sub pragul de 5000 de vizualizări și 36 fără probleme de eligibilitate, 1 cu etichetă lipsă. Cifrele clipurilor sunt cele pe care le produce generatorul din modulul 32 pentru aceste conturi; un constructor care alege alt generator trebuie să păstreze doar proprietățile din secțiunea 7 (clasament cu zece nume, un clip marcat, citirea „Citește acum” schimbă clasamentul).

### 4.10 „Program de test” și produsul de o zi (faza 4)

Trei zile inventate (7, 8, 9 iulie 2027), patru scene (primele patru locuri de lucru de scenă din structură: Scenă 1 până la Scenă 4). Numele actelor sunt inventate și nu reprezintă niciun artist real. După faza 6 (structura), `stage` al fiecărui interval este numele afișat al locului de lucru și `work_point_id` este id-ul locului.

| id | Zi | Locul (id) | Scena afișată | Act | Început | Sfârșit |
|---|---|---|---|---|---|---|
| `slot:2027-07-07-mare-ceas` | 2027-07-07 | `scena-1` | Beach, Please! Stage | Formația Ceasul Verde | 2027-07-07T19:00 | 2027-07-07T20:15 |
| `slot:2027-07-07-mica-umbrela` | 2027-07-07 | `scena-2` | Essence Stage | Duo Umbrela Roșie | 2027-07-07T20:00 | 2027-07-07T21:00 |
| `slot:2027-07-07-mare-orchestra` | 2027-07-07 | `scena-1` | Beach, Please! Stage | Orchestra Pietrelor Vii | 2027-07-07T21:00 | 2027-07-07T22:30 |
| `slot:2027-07-08-mare-ceata` | 2027-07-08 | `scena-1` | Beach, Please! Stage | Colectivul Dealul cu Ceață | 2027-07-08T19:00 | 2027-07-08T20:15 |
| `slot:2027-07-08-mica-valuri` | 2027-07-08 | `scena-3` | Nibiru Arena | Valurile de Hârtie | 2027-07-08T20:30 | 2027-07-08T21:45 |
| `slot:2027-07-08-mare-nisip` | 2027-07-08 | `scena-1` | Beach, Please! Stage | Trupa Nisipul Cântă | 2027-07-08T21:30 | 2027-07-08T23:00 |
| `slot:2027-07-09-mare-fanfara` | 2027-07-09 | `scena-1` | Beach, Please! Stage | Fanfara Lunii Plate | 2027-07-09T19:30 | 2027-07-09T20:45 |
| `slot:2027-07-09-mica-patratel` | 2027-07-09 | `scena-4` | The Fool Stand-up Comedy | Selectorul Pătrățel | 2027-07-09T21:00 | 2027-07-09T22:15 |
| `slot:2027-07-09-mare-vulpea` | 2027-07-09 | `scena-1` | Beach, Please! Stage | Cvartetul Vulpea Albastră | 2027-07-09T22:00 | 2027-07-09T23:30 |

Evenimentul tuturor intervalelor: „Program de test”. Intervalul care se poate muta (pasul 7 al ghidului, concertul din 8 iulie): `slot:2027-07-08-mare-nisip`.

Furnizori (4): `supplier:autocare` „Autocare Fictive SRL” (`transport`), `supplier:sonor` „Sonor Fictiv SRL” (`tehnic`), `supplier:gustari` „Gustări Inventate SRL” (`catering`), `supplier:paza` „Pază Imaginară SRL” (`securitate`).

Transporturi (6; furnizor `supplier:autocare`; `work_point_id` `scena-1`):

| id | Etichetă | Din | Pleacă | Servește intervalul |
|---|---|---|---|---|
| `transport:07-tur` | Autocar spre Orchestra Pietrelor Vii | Gara de test | 2027-07-07T20:15 | `slot:2027-07-07-mare-orchestra` |
| `transport:07-retur` | Autocar de întoarcere, seara de 7 iulie | Scenă 1 | 2027-07-07T22:45 | `slot:2027-07-07-mare-orchestra` |
| `transport:08-tur` | Autocar spre Trupa Nisipul Cântă | Gara de test | 2027-07-08T20:30 | `slot:2027-07-08-mare-nisip` |
| `transport:08-retur` | Autocar de întoarcere, seara de 8 iulie | Scenă 1 | 2027-07-08T23:15 | `slot:2027-07-08-mare-nisip` |
| `transport:09-tur` | Autocar spre Cvartetul Vulpea Albastră | Gara de test | 2027-07-09T21:00 | `slot:2027-07-09-mare-vulpea` |
| `transport:09-retur` | Autocar de întoarcere, seara de 9 iulie | Scenă 1 | 2027-07-09T23:45 | `slot:2027-07-09-mare-vulpea` |

Sarcini (9):

| id | Titlu | Responsabil | Termen | Sursă | Loc |
|---|---|---|---|---|---|
| `task:slot:2027-07-08-mare-nisip:1` | Probă de sunet pentru Trupa Nisipul Cântă | Sonor Fictiv SRL | 2027-07-08T17:00 (270 min înainte de 21:30) | intervalul | `scena-1` |
| `task:slot:2027-07-08-mare-nisip:2` | Primirea și cazarea trupei Trupa Nisipul Cântă | Artist liaison și backstage | 2027-07-08T11:30 (600 min înainte) | intervalul | `scena-1` |
| `task:slot:2027-07-08-mare-nisip:3` | Pregătirea camerei de backstage și a cinei pentru Trupa Nisipul Cântă | Gustări Inventate SRL | 2027-07-08T19:30 (120 min înainte) | intervalul | `scena-1` |
| (uuid) | Furnizorul trimite lista tehnică a echipamentelor până la 15 iunie 2027. | Sonor Fictiv SRL | 2027-06-15T00:00 | regula contractului | gol |
| (uuid) | Sistemul de sunet ajunge pe locul evenimentului cu 5 zile înainte de începutul festivalului. | Sonor Fictiv SRL | 2027-07-02T00:00 | regula | gol |
| (uuid) | Pentru Orchestra Pietrelor Vii, extensia de scenă se montează cu 3 zile înainte de începutul festivalului. | Sonor Fictiv SRL | 2027-07-04T00:00 | regula + `slot:2027-07-07-mare-orchestra` | `scena-1` |
| (uuid) | Planul de montaj se predă organizatorului cu 14 zile înainte de începutul festivalului. | Sonor Fictiv SRL | 2027-06-23T00:00 | regula | gol |
| (uuid) | Avansul se plătește în termen de 10 zile de la semnarea contractului. | Sonor Fictiv SRL | **momentul pornirii + 10 zile** (la 2026-12-06: 2026-12-16T00:00) | regula | gol |
| (uuid) | Furnizorul confirmă numele echipei tehnice până la 1 iunie 2027. | Sonor Fictiv SRL | 2027-06-01T00:00 | regula | gol |

Toate au starea `de_facut`. „Începutul festivalului” pentru regulile relative este 2027-07-07. Primele trei sarcini sunt legate de intervalul mutabil, ca să se vadă un lanț real la mutare; sarcinile din regulile contractului primesc un eveniment `task.created` în jurnal.

**Produsul de o zi** (4.4, produsul 9001) și **cumpărătorii de o zi** (cinci; câte un bilet de o zi; comanda plasată la 2026-11-10T10:00Z; 120,00 lei fiecare, fără taxă de rezervare): Cezar Albu `cezar.albu@example.test` (SCN-000004), Dana Preda `dana.preda@example.test` (SCN-000005), Emil Rusu `emil.rusu@example.test` (SCN-000006), Flavia Nistor `flavia.nistor@example.test` (SCN-000007), Gabi Tudose `gabi.tudose@example.test` (SCN-000008).

Contractul: documentul 3 din 4.7.1, cu cele 7 reguli confirmate, de unde cele 6 sarcini de contract (a șaptea regulă, penalitatea, nu produce sarcină).

### 4.11 Programul real al ediției 2026 (faza 5, 134 de seturi)

Sursa este presa (o singură adresă, în `source` la fiecare set): `https://www.euronews.ro/articole/beach-please-2026-bilete-line-up-program-pe-zile-check-in-reguli`; nimeni n-a publicat ore de sfârșit sau ore de poartă, deci sfârșiturile sunt **calculate** (regula STA-31). Un set are `id`, `day` (ziua festivalului), `stage_label` (scena în presă), `stage_id` (scena noastră), `artist`, `start` (`HH:MM`), `source`. `id` = `bp26-<LLZZ>-<scenă>-<HHMM>` cu `<scenă>` = `main`, `essence` sau `nibiru` (de exemplu `bp26-0708-essence-1800`). Aceste id-uri sunt unice (nu există două seturi cu aceeași scenă și aceeași oră de început în aceeași zi).

Maparea scenelor (decizia proprietarului): „Main Stage” devine Scenă 1 (`scena-1`, „Beach, Please! Stage”), „Essence Stage” devine Scenă 2 (`scena-2`), „Nibiru Arena” devine Scenă 3 (`scena-3`). Scenele 4 până la 6 nu au program publicat și afișează „program nepublicat”. Programul real nu are Main Stage în ziua de 8 iulie.

Ziua festivalului durează de la 12:00 la 06:00 a doua zi (minute de la miezul nopții zilei: 720 până la 1800); un set la 01:20 aparține serii dinainte. Zilele (eticheta zilei: RO): 2026-07-08 „Miercuri 8 iulie”, 2026-07-09 „Joi 9 iulie”, 2026-07-10 „Vineri 10 iulie”, 2026-07-11 „Sâmbătă 11 iulie”, 2026-07-12 „Duminică 12 iulie”. Orele demo ale porților (nepublicate): deschidere 14:00, închidere 06:00 a doua zi, cu eticheta „oră de demo”. Linia de sursă din panoul lateral: „Sursa programului: presă, ediția 2026 (8 până la 12 iulie 2026), reluată în demo. Programul demo al ediției 2027 e în Logistică.”

Seturile (în fiecare celulă, în ordinea scenei: oră de început și artist; orele de după miezul nopții, adică de la 00:00 până la 11:59, sunt mai târziu decât cele de seară):

| zi | scenă (în presă) | scenă a noastră | număr | seturi, în ordinea scenei (ora de început, artist) |
|---|---|---|---|---|
| 2026-07-08 | Essence Stage | Scenă 2 (`scena-2`) | 12 | 18:00 Dulka; 18:40 Iorga; 19:30 Vanilla; 20:10 DJ Na-No; 20:55 Lazy Ed; 21:35 DJ Lucian; 22:20 Killa Fonic; 23:15 Șatra Benz; 00:10 Albert Nbn; 01:05 DJ Lucky; 02:05 Petre Ștefan; 02:55 Rava & Friends |
| 2026-07-09 | Main Stage | Scenă 1 (`scena-1`) | 14 | 18:00 Vanilla; 18:40 ApolloRed1; 19:30 Prettifun; 20:30 Xaviersobased; 21:10 Surprise Performance; 21:35 Erika Isac; 22:00 Surprise Performance; 22:25 Alex Velea; 23:20 Nemzzz; 01:20 Playboi Carti; 02:40 Albert Nbn; 03:20 Badd G; 03:40 Yny Sebi; 04:20 IDK |
| 2026-07-09 | Essence Stage | Scenă 2 (`scena-2`) | 12 | 17:00 Hriscu; 17:45 DJ Oldskull; 18:55 Roza; 19:40 Ryaa; 20:25 Gheboasa; 21:20 Dzws & Lucavits; 22:15 Vanilla; 23:05 Petre Ștefan; 00:15 DJ Cash; 01:30 Tussin; 02:30 La Familia; 03:45 OG Eastbull |
| 2026-07-09 | Nibiru Arena | Scenă 3 (`scena-3`) | 8 | 20:00 DJ Woody; 21:10 U-Gin; 22:20 Mentol; 23:30 Serr; 00:40 Arias; 01:50 Nano; 03:00 Moonsound; 04:10 DJ Andi |
| 2026-07-10 | Main Stage | Scenă 1 (`scena-1`) | 12 | 18:00 Calinacho; 18:30 DJ Na-No; 19:15 Marko Glass & Bvcovia; 20:15 Rich Amiri; 21:15 Jeleel; 21:55 Surprise Performance; 22:25 Puya; 23:35 Ski Mask The Slump God; 01:00 Yeat; 02:30 Ian x Azteca; 03:30 Oscar; 04:20 Rava |
| 2026-07-10 | Essence Stage | Scenă 2 (`scena-2`) | 14 | 17:00 Bad & Boujee; 18:30 Dizo; 19:10 Serotone; 19:55 Churro × Forcas; 20:35 Arkan; 21:20 Badd G; 22:25 Calinacho; 23:20 DJ Na-No; 00:20 Remy Lewbel; 01:00 Robi; 02:00 IDK; 03:10 Killa Fonic; 04:20 New Era; 04:45 Close Vibe |
| 2026-07-10 | Nibiru Arena | Scenă 3 (`scena-3`) | 1 | 20:00 Hip-Hop Takeovers |
| 2026-07-11 | Main Stage | Scenă 1 (`scena-1`) | 10 | 18:00 Adelin MM; 18:50 Amuly; 19:40 Babasha; 21:00 Inna; 22:05 B.U.G. Mafia; 23:25 Quavo; 01:20 Future; 02:50 Che; 03:50 Nine Vicious; 04:35 Azteca |
| 2026-07-11 | Essence Stage | Scenă 2 (`scena-2`) | 12 | 17:00 Balkan; 17:30 Devu; 18:40 DJ Nasa; 19:40 Cezar Gună; 20:20 Tomi Marfă; 21:10 Deliric × Silent Strike; 22:15 Vlad Flueraru; 23:15 Vlad Dobrescu; 00:15 Doc; 01:25 Maximilian; 02:40 Ian; 04:00 Tony One |
| 2026-07-11 | Nibiru Arena | Scenă 3 (`scena-3`) | 8 | 20:00 Lucas; 21:10 Sebasttian; 22:20 Manuel Riva; 23:30 N'Amour DJ; 00:40 Dansen; 01:50 Lucian Barbelescu; 03:00 Andrew Maze; 04:10 DJ Vinorei |
| 2026-07-12 | Main Stage | Scenă 1 (`scena-1`) | 12 | 18:00 Ursaru & Madatorricelli; 18:40 M.G.L.; 19:25 DJ Moon (Ken Carson DJ); 20:10 Surprise Performance; 20:40 Noua Unșpe; 21:30 Sofaygo; 23:05 Tyla; 01:05 Don Toliver; 02:35 Homixide Gang; 03:35 Petre Ștefan; 04:15 Surprise Performance; 04:35 Ian |
| 2026-07-12 | Essence Stage | Scenă 2 (`scena-2`) | 12 | 17:00 DJ Undoo; 18:40 Supernova; 20:20 Tania; 21:20 Hvnds; 22:20 M.G.L.; 23:10 Adelin MM; 23:55 Ursaru & Madatorricelli; 00:35 Blanco; 01:20 Candyboii; 02:10 Azteca × Sârba & Ray; 03:10 Rava & Friends; 04:10 Albert Nbn |
| 2026-07-12 | Nibiru Arena | Scenă 3 (`scena-3`) | 7 | 20:00 Bergh C; 21:10 Lexi; 22:20 Andrew Dum; 23:30 Alb Who; 01:40 Hriso; 03:20 Daniel Lupas; 04:25 Tania Nova |

Număr total: 134 (Main Stage 48, Essence Stage 62, Nibiru Arena 24). Nu se inventează seturi pentru zilele sau scenele fără program.

### 4.12 Structura evenimentului (faza 6)

Structura vine dintr-un document de organigramă (12 direcții, 84 departamente, 168 subdepartamente, 959 posturi, 48 locuri de lucru, 8 proceduri live) și are coloane inventate (titulari, angajatori, ture). **Conținutul complet al celor 959 de posturi aparține [06 Structura](06-structura-decizii.md) și [12 Oameni](12-oameni.md)**; aici sunt numerele, listele care leagă celelalte module între ele și regulile de completare. Toate înregistrările sunt `synthetic`.

Numere pe nivel (posturi): `directie_generala` 1 (id `DG`), `director_directie` 11 (id `D2` la `D12`), `sef_departament` 83, `sef_echipa` 276, `executie` 588. Total 959. Ture: `birou` 530 (toate posturile de la „Central”), `A` 147, `B` 147, `C` 135.

**Direcții și departamente** (`id` direcție = `dir-<nr>`, `id` departament = `dep-<cod>`, cod din două cifre):

| id | nr | direcție | conducător | departamente (cod nume) |
|---|---|---|---|---|
| dir-1 | 1 | Conducere și coordonare | Director general | 01 Direcție generală; 02 Producție executivă; 03 Planificare centrală; 04 Operațiuni de zonă; 05 Event Control; 06 Continuitate și criză |
| dir-2 | 2 | Juridic și autorizare | Director afaceri juridice și instituționale | 07 Juridic și contracte; 08 Autorizații și avize; 09 Relații instituționale; 10 Asigurări și daune; 11 Drepturi muzicale și media; 12 Protecția datelor |
| dir-3 | 3 | Finanțe și achiziții | Director economic | 13 Finanțe și controlling; 14 Trezorerie și plăți; 15 Facturare și încasări; 16 Contabilitate și fiscalitate; 17 Achiziții; 18 Administrare furnizori; 19 Reconciliere și decontări |
| dir-4 | 4 | Artistic și artiști | Director artistic și relații cu artiștii | 20 Direcție artistică; 21 Booking; 22 Artist advancing; 23 Artist liaison și backstage; 24 Travel și hoteluri; 25 Transport artiști; 26 Artist hospitality; 27 Artist Settlement |
| dir-5 | 5 | Producție tehnică | Director producție tehnică | 28 Direcție tehnică; 29 Producție de scenă; 30 Stage Management; 31 Audio și RF; 32 Lumini; 33 Video și LED; 34 Rigging și structuri; 35 Backline și changeovers; 36 Scenografie și efecte |
| dir-6 | 6 | Infrastructură și logistică | Director infrastructură și logistică | 37 Site planning; 38 Construcții temporare; 39 Energie și combustibil; 40 Apă și drenaj; 41 Iluminat amplasament și mentenanță; 42 Logistică marfă; 43 Depozite și utilaje; 44 Montaj și demontaj |
| dir-7 | 7 | Siguranță și medical | Director siguranță operațională | 45 Event Safety și SSM; 46 Securitate și pază; 47 Crowd management; 48 Incendii și urgențe; 49 Medical; 50 Welfare și safeguarding; 51 Meteo și riscuri de mediu |
| dir-8 | 8 | Acces și mobilitate | Director operațiuni public | 52 Ticketing și box office; 53 Acreditări; 54 Operațiuni porți; 55 Mobilitate public și parcări; 56 Guest Services; 57 Accesibilitate; 58 Camping; 59 Experiență public și semnalistică |
| dir-9 | 9 | Baruri, alimentație și mediu | Director servicii de amplasament | 60 Baruri și băuturi; 61 Food Court; 62 Igienă alimentară; 63 Curățenie; 64 Toalete și dușuri; 65 Deșeuri și mediu |
| dir-10 | 10 | Parteneriate comerciale | Director comercial | 66 Sponsorship Sales; 67 Brand Account Management; 68 Activări de brand; 69 VIP și corporate; 70 Merchandising; 71 Marketplace |
| dir-11 | 11 | Marketing și media | Director marketing și media | 72 Marketing și brand; 73 Performance și CRM; 74 Social și creatori; 75 PR și comunicare publică; 76 Foto, video și broadcast |
| dir-12 | 12 | Personal, tehnologie și date | Director resurse și sisteme | 77 HR și administrare; 78 Workforce și voluntari; 79 Crew Services; 80 IT și rețele; 81 Radio și comunicații; 82 Cashless și POS; 83 Platforme digitale și securitate IT; 84 Date și evaluare |

**Subdepartamente**: două pe departament (168), `id` = `sub-<număr>a` și `sub-<număr>b` (de exemplu `sub-1a` pentru „Cabinet executiv” din departamentul 01); câmpuri: `department_id`, `name`, `lead_title`, `post_a`, `post_b`, `deployment`, `units`, `escalates_when`, `escalation_target`.

**Posturi** (959): `id` (de exemplu `DG`, `D6`, `F47`, `12a.1.2.1`), `title`, `boss_id`, `reports_to`, `direction_id`, `department_id`, `subdepartment_id`, `level`, `work_point_id`, `responsibility`, `reports_when`, `escalate_situation`, `escalate_to`, `holder`, `substitute`, `employer`, `shift`, `synthetic`. Reguli de completare: `holder` = nume inventat distinct pentru fiecare post (din 1600 de nume posibile, după numărul de ordine al postului); `substitute` = alt nume inventat (formula `(7 × număr de ordine + 523) mod 1600`, deci niciodată egal cu titularul), doar de la șef de echipă în sus (restul au `substitute` gol); `employer` = „Organizator” pentru posturile din „Central” și pentru departamentele fără firmă; altfel firma contractantă a departamentului (4.13); `shift` = `birou` la „Central”, altfel `A`, `B`, `C` în rotație pe locul de lucru. 629 de posturi au angajator „Organizator”; restul: Scena Demo Trei SRL 126, Băuturi Demo Eta SRL 40, Lumini Demo Alfa SRL 36, Paza Demo Unu SRL 34, Sanitar Demo Șase SRL 24, Paza Demo Nord SRL 20, Curat Demo Cinci SRL 20, Gustări Demo Patru SRL 15, Catering Demo Delta SRL 15. 530 de posturi stau la „Central”; câte 39 la fiecare dintre `scena-1` până la `scena-5` (și ceilalți pe rest).

**Locuri de lucru** (48; coordonatele x, z ale hărții sunt ale dispunerii implicite, din [06 Structura](06-structura-decizii.md) și [07 Harta 3D](07-harta-3d.md)):

| fel | număr | id și nume afișat |
|---|---|---|
| central | 1 | `central` Comandă |
| sector | 4 | `sector-1` Zona Beach, Please! Stage; `sector-2` Zona Nibiru Arena; `sector-3` Centru și Food Corner; `sector-4` Zona Essence și est |
| scena | 6 | `scena-1` Beach, Please! Stage; `scena-2` Essence Stage; `scena-3` Nibiru Arena; `scena-4` The Fool Stand-up Comedy; `scena-5` Eclipse Music Spot; `scena-6` The Bus |
| poarta | 4 | `poarta-1` Intrarea de nord-vest; `poarta-2` Fast Lane nord-vest; `poarta-3` Intrarea de sud-est; `poarta-4` Fast Lane sud-est |
| punct_info | 4 | `punct-info-1` Info; `punct-info-2` Check-in și bilete; `punct-info-3` Info sud; `punct-info-4` Info est |
| bar | 8 | `bar-1` Bar VIP; `bar-2` Bar 2; `bar-3` Bar 3; `bar-4` Bar 4; `bar-5` Bar 5; `bar-6` Bar 6; `bar-7` Bar 7; `bar-8` Coffee / Bar |
| stand | 10 | `stand-1` Food Corner 1; `stand-2` Food Corner 2; `stand-3` Food Corner 3; `stand-4` Food Corner 4; `stand-5` Food Corner 5; `stand-6` Food Corner 6; `stand-7` Food Corner 7; `stand-8` Food Corner 8; `stand-9` Food Corner 9; `stand-10` Food Corner 10 |
| bloc_sanitar | 8 | `bloc-sanitar-1` Bloc sanitar 1; `bloc-sanitar-2` Bloc sanitar 2; `bloc-sanitar-3` Bloc sanitar 3; `bloc-sanitar-4` Bloc sanitar 4; `bloc-sanitar-5` Bloc sanitar 5; `bloc-sanitar-6` Bloc sanitar 6; `bloc-sanitar-7` Bloc sanitar 7; `bloc-sanitar-8` Bloc sanitar 8 |
| magazin | 3 | `magazin-1` Fashion Street 1; `magazin-2` Fashion Street 2; `magazin-3` Nibiru Merch Store |

**Proceduri live** (8):

| id | situație | cine observă | primul responsabil | cu cine coordonează | cine decide în simulare |
|---|---|---|---|---|---|
| proc-1 | Headliner întârziat | Artist liaison | Manager backstage | Booking, Stage Manager, Event Control, comunicare | Director artistic pentru program, director general dacă se schimbă angajamentele ediției |
| proc-2 | Poarta pierde conexiunea | Operator scanner | Șef poartă | IT, ticketing, crowd management, Event Control | Manager porți aplică alternativa prevăzută în plan; Event Control coordonează impactul între porți |
| proc-3 | Întrerupere de spectacol | Orice membru al echipei | Event Control și Stage Manager prin canalul convenit | Siguranță, producție, artist, comunicare | Titularul desemnat în procedura de oprire a ediției; Stage Manager transmite decizia scenei |
| proc-4 | Solicitare medicală | Participant sau membru al personalului | Dispecer medical conform circuitului local | Coordonator medical; Event Control pentru acces și resurse | Personalul medical competent pentru conduita clinică |
| proc-5 | Grup sanitar indisponibil | Agent igienizare | Șef bloc sanitar | Service sanitar, manager zonă, Guest Services | Manager facilități sanitare decide intervenția și comunică disponibilitatea |
| proc-6 | Sponsor solicită livrabil suplimentar | Brand account manager | Account Director | Producție activări, juridic, controlling | Director comercial în limitele mandatului; financiar aprobă impactul bugetar |
| proc-7 | Factură contestată | Contabil furnizori | Șef contabilitate furnizori | Achiziții, recepții, contract owner | Responsabilul de recepție confirmă prestația; financiarul aprobă plata conform mandatului |
| proc-8 | Incident cu date personale | Agent suport sau analist securitate | Responsabil securitate IT și manager confidențialitate | Juridic, furnizor implicat, conducere | Responsabilii desemnați aplică procedura de incident și evaluează obligațiile |

### 4.13 Firme, contracte, facturi, bugete (faza 7)

**Firmele** (15, inventate; CUI = `DEMO-<4 cifre>`; contactul este un nume inventat și o adresă `contact@<nume-firmă-în-litere-mici-cu-liniuțe>.example.test`; telefonul `tel. demo <3 cifre>`; toate `synthetic`). Primele șase sunt angajatorii pe care posturile structurii îi numesc deja:

| id | nume | tip | CUI | departament | locuri de lucru | contact (rol) | email |
|---|---|---|---|---|---|---|---|
| firma-01 | Paza Demo Unu SRL | paza | DEMO-0001 | dep-47 | sector-1, sector-2, sector-3, sector-4, central | Coordonator contract | contact@paza-demo-unu.example.test |
| firma-02 | Medic Demo Doi SRL | medical | DEMO-0002 | dep-49 | sector-2, sector-3, punct-info-1, central | Medic coordonator | contact@medic-demo-doi.example.test |
| firma-03 | Scena Demo Trei SRL | tehnic | DEMO-0003 | dep-29 | scena-1, scena-2, scena-3, scena-4, scena-5, scena-6 | Șef producție | contact@scena-demo-trei.example.test |
| firma-04 | Gustări Demo Patru SRL | catering | DEMO-0004 | dep-61 | stand-1, stand-2, stand-3, stand-4, stand-5, stand-6, stand-7, stand-8, stand-9, stand-10 | Manager food | contact@gustari-demo-patru.example.test |
| firma-05 | Curat Demo Cinci SRL | curatenie | DEMO-0005 | dep-63 | sector-1, sector-2, sector-3, sector-4 | Șef echipă curățenie | contact@curat-demo-cinci.example.test |
| firma-06 | Sanitar Demo Șase SRL | curatenie | DEMO-0006 | dep-64 | bloc-sanitar-1, bloc-sanitar-2, bloc-sanitar-3, bloc-sanitar-4, bloc-sanitar-5, bloc-sanitar-6, bloc-sanitar-7, bloc-sanitar-8 | Coordonator sanitar | contact@sanitar-demo-sase.example.test |
| firma-07 | Paza Demo Nord SRL | paza | DEMO-0007 | dep-54 | poarta-1, poarta-2, poarta-3, poarta-4 | Șef de tură porți | contact@paza-demo-nord.example.test |
| firma-08 | Lumini Demo Alfa SRL | tehnic | DEMO-0008 | dep-32 | scena-1, scena-2, scena-3 | Designer lumini | contact@lumini-demo-alfa.example.test |
| firma-09 | Structuri Demo Beta SRL | tehnic | DEMO-0009 | dep-34 | scena-1, scena-2, scena-3, scena-4 | Șef montaj | contact@structuri-demo-beta.example.test |
| firma-10 | Energie Demo Gamma SRL | tehnic | DEMO-0010 | dep-39 | central, scena-1, scena-2 | Inginer de energie | contact@energie-demo-gamma.example.test |
| firma-11 | Catering Demo Delta SRL | catering | DEMO-0011 | dep-61 | stand-6, stand-7, stand-8, stand-9, stand-10 | Manager de cont | contact@catering-demo-delta.example.test |
| firma-12 | Băuturi Demo Eta SRL | catering | DEMO-0012 | dep-60 | bar-1, bar-2, bar-3, bar-4, bar-5, bar-6, bar-7, bar-8 | Manager de cont | contact@bauturi-demo-eta.example.test |
| firma-13 | Deșeuri Demo Epsilon SRL | curatenie | DEMO-0013 | dep-65 | sector-3, sector-4, poarta-2 | Coordonator deșeuri | contact@deseuri-demo-epsilon.example.test |
| firma-14 | Transport Demo Șapte SRL | transport | DEMO-0014 | dep-55 | poarta-2, poarta-3 | Dispecer | contact@transport-demo-sapte.example.test |
| firma-15 | Navetă Demo Opt SRL | transport | DEMO-0015 | dep-25 | central | Dispecer | contact@naveta-demo-opt.example.test |

**Contractele** (51: 48 „prestări” plătite de organizator, 3 „concesiune” plătite de firmă; sumele în lei, în date sunt în bani, înmulțite cu 100). `id` = `ctr-<3 cifre>`. Responsabilul (`owner_post_id`) este primul șef de echipă al departamentului (în ordinea numerică a id-urilor de post), altfel șeful departamentului; locul de lucru este cel din tabel, sau `central` dacă nu există. Scadențele (`terms`): „Avans” la data de început, „Livrare și montaj” la +30 de zile, „Recepție și închidere” la +90 de zile, fiecare numai dacă nu depășește data de sfârșit (44 de contracte au 3, 7 au 2). Stările: `in_derulare` 30, `incheiat` 14, `semnat` 4, `ciorna` 3.

| id | firmă | departament | tip | subiect | valoare (lei) | început | sfârșit | stare | loc de lucru | scadențe |
|---|---|---|---|---|---|---|---|---|---|---|
| ctr-001 | firma-01 | dep-47 | prestari | Stewarzi și crowd control în sectoare | 880000 | 2026-05-01 | 2026-12-20 | in_derulare | sector-1 | 3 |
| ctr-002 | firma-01 | dep-47 | prestari | Pază fronturi de scenă | 540000 | 2026-05-01 | 2026-12-20 | in_derulare | scena-1 | 3 |
| ctr-003 | firma-01 | dep-46 | prestari | Pază perimetru și patrulare | 640000 | 2026-04-15 | 2026-10-15 | incheiat | central | 3 |
| ctr-004 | firma-01 | dep-46 | prestari | Pază depozite și marfă | 210000 | 2026-04-15 | 2026-12-31 | in_derulare | central | 3 |
| ctr-005 | firma-01 | dep-47 | prestari | Echipă de intervenție rapidă | 180000 | 2026-12-01 | 2027-01-15 | semnat | sector-3 | 2 |
| ctr-006 | firma-02 | dep-49 | prestari | Puncte medicale în sectoare | 520000 | 2026-05-10 | 2026-12-31 | in_derulare | sector-2 | 3 |
| ctr-007 | firma-02 | dep-49 | prestari | Ambulanță de gardă, 5 zile | 260000 | 2026-06-01 | 2026-10-20 | incheiat | central | 3 |
| ctr-008 | firma-02 | dep-49 | prestari | Cabinet medical mobil | 150000 | 2026-12-05 | 2027-01-10 | ciorna | punct-info-1 | 2 |
| ctr-009 | firma-03 | dep-29 | prestari | Scenă principală, structură și pardoseală | 1450000 | 2026-04-01 | 2026-11-30 | in_derulare | scena-1 | 3 |
| ctr-010 | firma-03 | dep-29 | prestari | Scene secundare 2 și 3 | 980000 | 2026-04-01 | 2026-11-30 | in_derulare | scena-2 | 3 |
| ctr-011 | firma-03 | dep-29 | prestari | Scene mici 4, 5 și 6 | 460000 | 2026-04-01 | 2026-10-31 | incheiat | scena-4 | 3 |
| ctr-012 | firma-03 | dep-29 | prestari | Sistem de acoperire pentru scena 3 | 220000 | 2026-12-01 | 2027-01-31 | semnat | scena-3 | 2 |
| ctr-013 | firma-08 | dep-32 | prestari | Lumini scenă principală | 690000 | 2026-05-15 | 2026-12-15 | in_derulare | scena-1 | 3 |
| ctr-014 | firma-08 | dep-32 | prestari | Lumini scene 2 și 3 | 410000 | 2026-05-15 | 2026-10-31 | incheiat | scena-2 | 3 |
| ctr-015 | firma-08 | dep-32 | prestari | Efecte speciale de seară | 120000 | 2026-12-10 | 2027-01-20 | ciorna | scena-1 | 2 |
| ctr-016 | firma-09 | dep-34 | prestari | Rigging și structuri suspendate | 760000 | 2026-05-01 | 2026-12-31 | in_derulare | scena-1 | 3 |
| ctr-017 | firma-09 | dep-34 | prestari | Turn de comandă și platforme de public | 340000 | 2026-05-01 | 2026-10-15 | incheiat | central | 3 |
| ctr-018 | firma-10 | dep-39 | prestari | Generatoare și distribuție de energie | 820000 | 2026-04-20 | 2026-12-20 | in_derulare | central | 3 |
| ctr-019 | firma-10 | dep-39 | prestari | Combustibil pentru generatoare | 390000 | 2026-04-20 | 2026-12-20 | in_derulare | central | 3 |
| ctr-020 | firma-04 | dep-61 | prestari | Aprovizionare standuri food, marfă de bază | 560000 | 2026-05-20 | 2026-12-31 | in_derulare | stand-3 | 3 |
| ctr-021 | firma-04 | dep-61 | prestari | Echipamente de gătit și frigidere | 230000 | 2026-05-20 | 2026-10-31 | incheiat | stand-1 | 3 |
| ctr-022 | firma-04 | dep-61 | concesiune | Concesiune standuri 1 până la 5, taxă fixă | 300000 | 2026-06-01 | 2026-12-31 | in_derulare | stand-2 | 3 |
| ctr-023 | firma-11 | dep-61 | concesiune | Concesiune standuri 6 până la 10, taxă fixă | 360000 | 2026-06-01 | 2026-12-31 | in_derulare | stand-8 | 3 |
| ctr-024 | firma-11 | dep-61 | prestari | Livrări de produse proaspete | 270000 | 2026-06-10 | 2026-12-20 | in_derulare | stand-7 | 3 |
| ctr-025 | firma-12 | dep-60 | prestari | Aprovizionare băuturi pentru 8 baruri | 1250000 | 2026-05-25 | 2026-12-31 | in_derulare | bar-3 | 3 |
| ctr-026 | firma-12 | dep-60 | prestari | Dozatoare, frigidere și gheață | 310000 | 2026-05-25 | 2026-10-20 | incheiat | bar-1 | 3 |
| ctr-027 | firma-12 | dep-60 | concesiune | Drept de vânzare băuturi, taxă de locație | 420000 | 2026-06-01 | 2026-12-31 | in_derulare | bar-5 | 3 |
| ctr-028 | firma-12 | dep-60 | prestari | Barmani și personal de servire | 640000 | 2026-06-15 | 2026-12-31 | in_derulare | bar-2 | 3 |
| ctr-029 | firma-05 | dep-63 | prestari | Curățenie sectoare, ture de zi și noapte | 470000 | 2026-05-01 | 2026-12-31 | in_derulare | sector-2 | 3 |
| ctr-030 | firma-05 | dep-63 | prestari | Curățenie după eveniment și predare teren | 180000 | 2026-12-14 | 2027-01-15 | semnat | sector-1 | 2 |
| ctr-031 | firma-13 | dep-65 | prestari | Colectare și sortare deșeuri | 330000 | 2026-05-01 | 2026-12-20 | in_derulare | sector-4 | 3 |
| ctr-032 | firma-13 | dep-65 | prestari | Containere și recipiente de reciclare | 140000 | 2026-04-25 | 2026-10-31 | incheiat | sector-3 | 3 |
| ctr-033 | firma-06 | dep-64 | prestari | Blocuri sanitare, închiriere și service | 710000 | 2026-05-01 | 2026-12-31 | in_derulare | bloc-sanitar-1 | 3 |
| ctr-034 | firma-06 | dep-64 | prestari | Dușuri și toalete pentru camping | 230000 | 2026-06-01 | 2026-10-31 | incheiat | bloc-sanitar-5 | 3 |
| ctr-035 | firma-06 | dep-64 | prestari | Golire și igienizare cu cisterne | 150000 | 2026-05-01 | 2026-12-31 | in_derulare | bloc-sanitar-3 | 3 |
| ctr-036 | firma-07 | dep-54 | prestari | Control acces la porți | 590000 | 2026-05-01 | 2026-12-20 | in_derulare | poarta-1 | 3 |
| ctr-037 | firma-07 | dep-54 | prestari | Percheziții și detecție la intrare | 270000 | 2026-05-01 | 2026-10-15 | incheiat | poarta-2 | 3 |
| ctr-038 | firma-07 | dep-54 | prestari | Gestionarea cozilor și culoare dedicate | 120000 | 2026-12-01 | 2027-01-10 | semnat | poarta-3 | 2 |
| ctr-039 | firma-14 | dep-55 | prestari | Autobuze de legătură, parcări și drop-off | 480000 | 2026-06-01 | 2026-12-20 | in_derulare | poarta-2 | 3 |
| ctr-040 | firma-14 | dep-55 | prestari | Dirijare trafic și parcare păzită | 240000 | 2026-06-01 | 2026-10-31 | incheiat | poarta-3 | 3 |
| ctr-041 | firma-15 | dep-25 | prestari | Transport artiști, aeroport și hotel | 330000 | 2026-06-01 | 2026-12-20 | in_derulare | central | 3 |
| ctr-042 | firma-15 | dep-25 | prestari | Vehicule de rezervă pentru backstage | 90000 | 2026-12-01 | 2027-01-15 | ciorna | central | 2 |
| ctr-043 | firma-02 | dep-49 | prestari | Stoc de medicamente și consumabile | 110000 | 2026-05-10 | 2026-12-31 | in_derulare | punct-info-1 | 3 |
| ctr-044 | firma-03 | dep-31 | prestari | Sisteme audio pentru scena principală | 880000 | 2026-04-10 | 2026-12-10 | in_derulare | scena-1 | 3 |
| ctr-045 | firma-03 | dep-33 | prestari | Ecrane LED și proiecție | 770000 | 2026-04-10 | 2026-12-10 | in_derulare | scena-1 | 3 |
| ctr-046 | firma-08 | dep-33 | prestari | Cabluri video și comandă de imagine | 130000 | 2026-04-10 | 2026-10-25 | incheiat | scena-2 | 3 |
| ctr-047 | firma-09 | dep-38 | prestari | Garduri, porți și împrejmuiri temporare | 410000 | 2026-04-25 | 2026-12-31 | in_derulare | poarta-1 | 3 |
| ctr-048 | firma-10 | dep-41 | prestari | Iluminat de amplasament și turnuri | 290000 | 2026-05-05 | 2026-12-31 | in_derulare | sector-3 | 3 |
| ctr-049 | firma-05 | dep-63 | prestari | Consumabile și echipament de curățenie | 95000 | 2026-05-01 | 2026-10-31 | incheiat | sector-4 | 3 |
| ctr-050 | firma-01 | dep-46 | prestari | Sisteme de supraveghere video | 260000 | 2026-04-15 | 2026-12-31 | in_derulare | central | 3 |
| ctr-051 | firma-07 | dep-54 | prestari | Detectoare și echipament de verificare | 85000 | 2026-04-20 | 2026-09-30 | incheiat | poarta-4 | 3 |

**Facturile** (150; `id` = `fct-<4 cifre>`, în ordinea contractelor): un contract `ciorna` sau `semnat` nu are facturi. Altfel este facturat în părți egale: o concesiune în 3 părți, o prestare în `2 + (indicele contractului, de la 0, modulo 4)` părți. Ultima zi luată în calcul este sfârșitul contractului sau 2026-11-26, care e mai mică. Suma unei părți = valoarea împărțită la (părți pentru un contract `incheiat`, părți + 1 pentru celelalte), rotunjită în jos la zeci de mii de bani (100 de lei); la un contract `incheiat`, ultima parte este restul. Data emiterii a părții k (de la 0) = început + întregul de jos al `(zile între început și ultima zi) × (k + 1) / (părți, sau părți + 1 dacă nu e încheiat)`. Scadența = emiterea + 30 de zile. O factură este **plătită** (`platita`, cu `paid_at` = scadența − 3 zile la 09:00 UTC) dacă scadența este mai veche de 5 zile față de 2026-11-26 și nu este „blocată”; „blocată” (rămâne neplătită, deci restantă) este fiecare a 13-a factură în ordinea formulei `(7 × indicele contractului + k) modulo 13 = 0` dacă scadența cade în ultimele 60 de zile înainte de ziua de referință și mai veche de 5 zile. Dintre cele neplătite cu scadența de la 2026-11-26 încolo: dacă `(indicele contractului + k) modulo 3 = 0` și există șef de departament și șef de finanțe (departamentul 14), factura este `aprobata` (cu ambele aprobări: șeful departamentului în ziua emiterii la 10:00, șeful de finanțe în ziua următoare la 10:00); dacă `modulo 3 = 1` și există șef de departament, este `emisa` cu prima aprobare (a departamentului, a doua zi după emitere la 10:00); altfel `emisa` fără aprobare. Rezultat pe datele de acum: 132 plătite, 15 emise, 3 aprobate; suma tuturor: 16 350 500 lei. Numărul de afișat al unei facturi este `DEMO-` urmat de cele patru cifre din id-ul ei (`fct-0069` devine `DEMO-0069`); el apare în mesaje și în liste.

**Bugetele** (26, câte unul pe departament): pentru departamentele cu contracte de prestări neciornă, alocarea = suma contractelor de prestări (stare diferită de `ciorna`) înmulțită cu un procent și rotunjită la zeci de mii de bani: 47: 0,90; 63: 0,94; 61: 0,97; 29: 1,18; 60: 1,15; 49: 1,25; 64: 1,30; 54: 1,20; 46: 1,35; toate celelalte departamente cu contracte: 1,20. Plus bugete de 120 000 lei pentru departamentele 13 până la 19. Rezultatul, în lei:

| departament | alocat (lei) |
|---|---|
| dep-47 | 1440000 |
| dep-46 | 1498500 |
| dep-49 | 1112500 |
| dep-29 | 3669800 |
| dep-32 | 1320000 |
| dep-34 | 1320000 |
| dep-39 | 1452000 |
| dep-61 | 1028200 |
| dep-60 | 2530000 |
| dep-63 | 700300 |
| dep-65 | 564000 |
| dep-64 | 1417000 |
| dep-54 | 1278000 |
| dep-55 | 864000 |
| dep-25 | 396000 |
| dep-31 | 1056000 |
| dep-33 | 1080000 |
| dep-38 | 492000 |
| dep-41 | 348000 |
| dep-13 | 120000 |
| dep-14 | 120000 |
| dep-15 | 120000 |
| dep-16 | 120000 |
| dep-17 | 120000 |
| dep-18 | 120000 |
| dep-19 | 120000 |

Mișcările de stoc și cererile de stoc nu fac parte din seed: sunt ce fac oamenii (colecțiile sunt goale la pornire).

### 4.14 Conversațiile și predările (faza 8)

În ziua de referință 2026-11-26, în ore diferite, în jurul problemelor pe care sala de control le ridică deja (sector aglomerat în fața scenei mari, Bar 3, buget depășit, bloc sanitar oprit, poarta cu coadă, culoar medical, factură restantă). În total: 23 de conversații (`fir-0001` la `fir-0023`), 63 de mesaje (`msg-0001` la `msg-0063`), 15 predări (`pre-0001` la `pre-0015`). Nu scrie linii în jurnal (mesajele scrise de oameni scriu). Postul care vorbește este primul post al departamentului, de nivelul numit (șef, șef de echipă sau execuție, cu locul de lucru, în ordinea numerică a id-urilor); conversația se sare dacă postul sau departamentul lipsește.

**Șase conversații povestite** (`fir-0001` la `fir-0006`; tipul `obiect`; mesajele cu orele dau minute după prima oră):

| Conversație | Subiect | Către dep. | Prima oră | Mesaje | Obiect |
|---|---|---|---|---|---|
| fir-0001 | Sectorul din fața scenei mari: cine acoperă bariera | 46 | 21:50 | 5 | problema `sector_aglomerat:sector-1` |
| fir-0002 | Bar 3: reaprovizionare înainte de final | 42 | 20:40 | 5 | locul `bar-3` |
| fir-0003 | Bugetul Crowd management a trecut peste alocare | 47 | 10:15 | 4 | problema `buget_depasit:dep-47` |
| fir-0004 | Bloc sanitar indisponibil: curățenie și service | 63 | 19:05 | 4 | locul `bloc-sanitar-3` |
| fir-0005 | Coada de la Poarta 2 și cotele de bilete | 52 | 17:30 | 4 | locul `poarta-2` |
| fir-0006 | Punctul medical din Sector 2: acces pentru ambulanță | 49 | 22:10 | 3 | locul `sector-2` |

(Primul mesaj al fiecăreia pleacă de la departamentul: 47 pentru 0001, 60 pentru 0002, 13 pentru 0003, 64 pentru 0004, 54 pentru 0005, 47 pentru 0006. Textele mesajelor sunt cele din [11 Mesaje și jurnal](11-mesaje-jurnal.md).)

**Cincisprezece predări** (`pre-0001` la `pre-0015`; fiecare are propria conversație `fir-0007` la `fir-0021`; termenul = prima oră + durata; starea finală după drumul parcurs):

| Predare | De la dep. | Către | Subiect | Prima oră | Termen (ore) | Stare finală |
|---|---|---|---|---|---|---|
| pre-0001 | 47 | 46 | Doi agenți la intrarea din Sector 2 | 21:58 | 1 | `inchisa` |
| pre-0002 | 46 | 47 | Raport despre fluxul de la bariera din față | 22:30 | 5 | `trimisa` |
| pre-0003 | 60 | 42 | Reaprovizionare Bar 3: bere și apă | 20:45 | 1 | `in_lucru` |
| pre-0004 | 42 | 60 | Confirmați ora de primire pentru livrarea de mâine | 23:05 | 18 | `trimisa` |
| pre-0005 | 60 | 63 | Curățenie la zona barurilor, tura de noapte | 23:20 | 3 | `primita` |
| pre-0006 | 64 | postul de echipă de la `bloc-sanitar-3` din 64 | Repornește apa la Blocul sanitar 3 împreună cu service-ul | 19:10 | 2 | `inchisa` |
| pre-0007 | 63 | 64 | Consumabile sanitare pentru Blocul 2 | 19:25 | 2 | `primita` |
| pre-0008 | 54 | 52 | Lista biletelor cu probleme de citire la Poarta 2 | 17:40 | 4 | `refuzata` (motiv: „Nu ținem lista seriilor în sistemul de bilete. Cereți-o din scannerul porții, noi nu o avem.”) |
| pre-0009 | 52 | 54 | Mutați un agent de ajutor la scanarea de pe telefon | 17:50 | 1 | `inchisa` |
| pre-0010 | 05 | 29 | Pregătiți Scena 3 pentru actul mutat | 18:30 | 1 | `primita` |
| pre-0011 | 49 | 47 | Doi stewarzi la capetele culoarului medical | 22:15 | 1 | `in_lucru` |
| pre-0012 | 13 | 47 | Justificarea depășirii de buget | 10:30 | 6 | `primita` |
| pre-0013 | 14 | 60 | Aprobați factura restantă a furnizorului de băuturi | 09:40 | 4 | `trimisa` |
| pre-0014 | 14 | 63 | Confirmați prestația din factura de curățenie | 09:55 | 4 | `primita` |
| pre-0015 | 61 | 14 | Încasarea concesiunii de la standurile 1 până la 5 | 11:10 | 8 | `refuzata` (cu motiv scris în date) |

Stările posibile ale unei predări: `trimisa`, `primita`, `in_lucru`, `inchisa`, `refuzata`. Predările către un departament au `kind` = `predare`, cele către un post anume `atribuire`. Două conversații în plus (`fir-0022`, `fir-0023`): pentru cele mai vechi facturi restante ale primelor două departamente care au una (în ordinea facturilor restante), o conversație între Financiar (șeful departamentului 14) și departament, la 12:00 și 13:00 în 2026-11-26, subiect „Factura <număr> a <firmă>, restantă” (în datele de acum: `DEMO-0069` a „Băuturi Demo Eta SRL” și `DEMO-0026` a „Scena Demo Trei SRL”), cu trei mesaje (orele +0, +18, +25 de minute); o astfel de conversație se face numai dacă șeful departamentului este alt om decât șeful de finanțe.


#### 4.14.1 Cele 63 de mesaje (în ordinea creării)

Mesajele sunt scrise de postul indicat (primul post al departamentului, de nivelul cerut; vezi regula de mai sus) la ora indicată din ziua 2026-11-26 (UTC). `n` este numărul mesajului în conversație. Primul mesaj al unei predări este „Predare către <departament sau post>: <subiect>. Termen: <AAAA-LL-ZZ OO:MM>.” urmat de un rând nou și detaliul predării; mesajele de pas ale unei predări sunt „<Starea>: <subiect>.”, cu „ Motiv: <motiv>” la sfârșit când pasul este un refuz. Starea se scrie cu majusculă: „Trimisă”, „Primită”, „În lucru”, „Închisă”, „Refuzată” (valorile `trimisa`, `primita`, `in_lucru`, `inchisa`, `refuzata`).

| mesaj | conversație | n | post | ora | text |
|---|---|---|---|---|---|
| msg-0001 | fir-0001 | 1 | F47 | 21:50 | Sectorul din fața scenei mari urcă repede și trece de 85% în câteva minute. Aveți oameni liberi pentru bariera din față? |
| msg-0002 | fir-0001 | 2 | F46 | 21:53 | Avem patru agenți de perimetru liberi. Îi trimit la bariera din față, plus doi la coridorul de evacuare. |
| msg-0003 | fir-0001 | 3 | 47a.1 | 21:55 | Din sector se vede că lumea se strânge dinspre intrarea din Sector 2. Ar ajuta un om acolo. |
| msg-0004 | fir-0001 | 4 | 46a.1 | 21:58 | Am trimis un agent la intrarea din Sector 2. Ceilalți patru sunt la bariera din față. |
| msg-0005 | fir-0001 | 5 | F46 | 22:05 | Rămân acolo până dați voi semnalul. Predarea de mai jos rămâne scrisă ca să știm cine ce a preluat. |
| msg-0006 | fir-0002 | 1 | 60a.3 | 20:40 | La Bar 3 mai avem bere pentru cam o oră, apa e aproape gata. Cu aglomerația asta nu ajungem până la final. |
| msg-0007 | fir-0002 | 2 | F60 | 20:42 | Am cerut reaprovizionare. Ne spuneți când poate pleca o livrare spre Bar 3? |
| msg-0008 | fir-0002 | 3 | F42 | 20:46 | Avem o paletă de bere și două de apă pregătite. Poarta 2 e liberă, deci ajung în jumătate de oră. |
| msg-0009 | fir-0002 | 4 | 42a.1 | 21:20 | Livrarea a plecat. Șoferul ajunge pe la 21:25. |
| msg-0010 | fir-0002 | 5 | 60a.3 | 21:25 | Am primit marfa. Stocul urcă, mulțumim. |
| msg-0011 | fir-0003 | 1 | F13 | 10:15 | Contractele active ale departamentului Crowd management depășesc bugetul alocat. Sumele sunt de demo, dar ordinul de mărime contează. |
| msg-0012 | fir-0003 | 2 | F47 | 10:27 | Știm. Contractul de stewarzi a crescut după ce am adăugat sectoarele. Pregătesc o justificare. |
| msg-0013 | fir-0003 | 3 | 13a.1 | 10:35 | Controllerul poate propune o realocare din bugetul de rezervă. Aveți nevoie de aprobarea Financiar. |
| msg-0014 | fir-0003 | 4 | F47 | 10:50 | Trimit justificarea până la prânz. Predarea e mai jos. |
| msg-0015 | fir-0004 | 1 | 64a.3 | 19:05 | Blocul sanitar 3 s-a oprit, nu mai merge apa. Lumea a început să se aglomereze la Blocul 2. |
| msg-0016 | fir-0004 | 2 | F64 | 19:08 | Chem service-ul. Pentru coada de la Blocul 2 am nevoie de curățenie mai deasă acolo. |
| msg-0017 | fir-0004 | 3 | F63 | 19:11 | Trimit o echipă la Blocul 2 și una să ajute la Blocul 3 după reparație. |
| msg-0018 | fir-0004 | 4 | 64a.3 | 20:00 | Service-ul a pornit apa. Blocul 3 e din nou în funcțiune. |
| msg-0019 | fir-0005 | 1 | 54a.2 | 17:30 | La Poarta 2 se adună oameni cu bilete de o zi pe care scannerul nu le recunoaște la prima citire. |
| msg-0020 | fir-0005 | 2 | F54 | 17:34 | Putem verifica din partea voastră dacă e o problemă de cote sau doar de citire? |
| msg-0021 | fir-0005 | 3 | F52 | 17:41 | Cotele sunt în regulă. Se pare că biletele tipărite acasă se citesc greu. Recomandăm să le scanați de pe telefon. |
| msg-0022 | fir-0005 | 4 | 54a.2 | 17:44 | Am pus un agent să ajute lumea să afișeze codul pe telefon. Coada scade. |
| msg-0023 | fir-0006 | 1 | 47a.2 | 22:10 | Culoarul spre punctul medical din Sector 2 s-a îngustat. Dacă e nevoie de ambulanță, trecerea e greu de ținut liberă. |
| msg-0024 | fir-0006 | 2 | F49 | 22:13 | Ne trebuie un culoar de trei metri liber, cu doi stewarzi la capete. Putem conta pe asta? |
| msg-0025 | fir-0006 | 3 | 47a.2 | 22:15 | Da, pun doi stewarzi acolo acum și îi las până la sfârșit. |
| msg-0026 | fir-0007 | 1 | F47 | 21:58 | Predare către Securitate și pază: Doi agenți la intrarea din Sector 2. Termen: 2026-11-26 22:58. / Pentru ca fluxul să nu se strângă la intrare în timpul setului de seară. |
| msg-0027 | fir-0007 | 2 | F46 | 22:01 | Primită: Doi agenți la intrarea din Sector 2. |
| msg-0028 | fir-0007 | 3 | F46 | 22:38 | Închisă: Doi agenți la intrarea din Sector 2. |
| msg-0029 | fir-0008 | 1 | F46 | 22:30 | Predare către Crowd management: Raport despre fluxul de la bariera din față. Termen: 2026-11-27 03:30. / Un rezumat scurt cu orele la care s-a aglomerat și când a fost nevoie de agenți în plus. |
| msg-0030 | fir-0009 | 1 | F60 | 20:45 | Predare către Logistică marfă: Reaprovizionare Bar 3: bere și apă. Termen: 2026-11-26 21:45. / O paletă de bere și două de apă, înainte de finalul serii. |
| msg-0031 | fir-0009 | 2 | F42 | 20:50 | Primită: Reaprovizionare Bar 3: bere și apă. |
| msg-0032 | fir-0009 | 3 | F42 | 20:53 | În lucru: Reaprovizionare Bar 3: bere și apă. |
| msg-0033 | fir-0010 | 1 | F42 | 23:05 | Predare către Baruri și băuturi: Confirmați ora de primire pentru livrarea de mâine. Termen: 2026-11-27 17:05. / Ca să programăm șoferul fără să blocăm accesul clienților. |
| msg-0034 | fir-0011 | 1 | F60 | 23:20 | Predare către Curățenie: Curățenie la zona barurilor, tura de noapte. Termen: 2026-11-27 02:20. / Gunoiul se strânge repede în jurul Barurilor 1 până la 4. |
| msg-0035 | fir-0011 | 2 | F63 | 23:30 | Primită: Curățenie la zona barurilor, tura de noapte. |
| msg-0036 | fir-0012 | 1 | F64 | 19:10 | Predare către Șef bloc sanitar: Repornește apa la Blocul sanitar 3 împreună cu service-ul. Termen: 2026-11-26 21:10. / Rămâi la fața locului până se verifică presiunea. |
| msg-0037 | fir-0012 | 2 | 64a.3 | 19:14 | Primită: Repornește apa la Blocul sanitar 3 împreună cu service-ul. |
| msg-0038 | fir-0012 | 3 | 64a.3 | 20:05 | Închisă: Repornește apa la Blocul sanitar 3 împreună cu service-ul. |
| msg-0039 | fir-0013 | 1 | F63 | 19:25 | Predare către Toalete și dușuri: Consumabile sanitare pentru Blocul 2. Termen: 2026-11-26 21:25. / Hârtie și săpun, pentru coada mai mare de la Blocul 2. |
| msg-0040 | fir-0013 | 2 | F64 | 19:31 | Primită: Consumabile sanitare pentru Blocul 2. |
| msg-0041 | fir-0014 | 1 | F54 | 17:40 | Predare către Ticketing și box office: Lista biletelor cu probleme de citire la Poarta 2. Termen: 2026-11-26 21:40. / Cu seriile, ca să le putem verifica la sursă. |
| msg-0042 | fir-0014 | 2 | F52 | 17:52 | Refuzată: Lista biletelor cu probleme de citire la Poarta 2. Motiv: Nu ținem lista seriilor în sistemul de bilete. Cereți-o din scannerul porții, noi nu o avem. |
| msg-0043 | fir-0015 | 1 | F52 | 17:50 | Predare către Operațiuni porți: Mutați un agent de ajutor la scanarea de pe telefon. Termen: 2026-11-26 18:50. / La Poarta 2, între 17:30 și 19:00. |
| msg-0044 | fir-0015 | 2 | F54 | 17:54 | Primită: Mutați un agent de ajutor la scanarea de pe telefon. |
| msg-0045 | fir-0015 | 3 | F54 | 19:00 | Închisă: Mutați un agent de ajutor la scanarea de pe telefon. |
| msg-0046 | fir-0016 | 1 | F5 | 18:30 | Predare către Producție de scenă: Pregătiți Scena 3 pentru actul mutat. Termen: 2026-11-26 19:30. / Doar dacă întârzierea de pe Scena 2 depășește 40 de minute. |
| msg-0047 | fir-0016 | 2 | F29 | 18:38 | Primită: Pregătiți Scena 3 pentru actul mutat. |
| msg-0048 | fir-0017 | 1 | F49 | 22:15 | Predare către Crowd management: Doi stewarzi la capetele culoarului medical. Termen: 2026-11-26 23:15. / Culoar de trei metri liber spre punctul medical din Sector 2. |
| msg-0049 | fir-0017 | 2 | F47 | 22:17 | Primită: Doi stewarzi la capetele culoarului medical. |
| msg-0050 | fir-0017 | 3 | F47 | 22:19 | În lucru: Doi stewarzi la capetele culoarului medical. |
| msg-0051 | fir-0018 | 1 | F13 | 10:30 | Predare către Crowd management: Justificarea depășirii de buget. Termen: 2026-11-26 16:30. / Un paragraf cu motivul și ce anume a crescut, ca să o putem aproba. |
| msg-0052 | fir-0018 | 2 | F47 | 10:45 | Primită: Justificarea depășirii de buget. |
| msg-0053 | fir-0019 | 1 | F14 | 09:40 | Predare către Baruri și băuturi: Aprobați factura restantă a furnizorului de băuturi. Termen: 2026-11-26 13:40. / Prima aprobare e a șefului departamentului. Fără ea Financiar nu poate plăti. |
| msg-0054 | fir-0020 | 1 | F14 | 09:55 | Predare către Curățenie: Confirmați prestația din factura de curățenie. Termen: 2026-11-26 13:55. / Lipsește confirmarea că echipele au lucrat în zilele facturate. |
| msg-0055 | fir-0020 | 2 | F63 | 10:15 | Primită: Confirmați prestația din factura de curățenie. |
| msg-0056 | fir-0021 | 1 | F61 | 11:10 | Predare către Trezorerie și plăți: Încasarea concesiunii de la standurile 1 până la 5. Termen: 2026-11-26 19:10. / Trezoreria să confirme când intră taxa fixă, ca să putem închide dosarul. |
| msg-0057 | fir-0021 | 2 | F14 | 11:35 | Refuzată: Încasarea concesiunii de la standurile 1 până la 5. Motiv: Încasările de concesiune se confirmă de Facturare și încasări, nu de Trezorerie. Trimiteți către ei. |
| msg-0058 | fir-0022 | 1 | F14 | 12:00 | Factura DEMO-0069 a Băuturi Demo Eta SRL e restantă de 32 de zile. Nu o putem plăti până nu are prima aprobare din partea departamentului. |
| msg-0059 | fir-0022 | 2 | F60 | 12:18 | Verific cu cine a recepționat prestația și revin cu aprobarea. Valorile sunt de demo, dar fluxul e cel real. |
| msg-0060 | fir-0022 | 3 | F14 | 12:25 | Bine. După prima aprobare o putem plăti în aceeași zi, dacă a doua aprobare e dată. |
| msg-0061 | fir-0023 | 1 | F14 | 13:00 | Factura DEMO-0026 a Scena Demo Trei SRL e restantă de 30 de zile. Nu o putem plăti până nu are prima aprobare din partea departamentului. |
| msg-0062 | fir-0023 | 2 | F29 | 13:18 | Verific cu cine a recepționat prestația și revin cu aprobarea. Valorile sunt de demo, dar fluxul e cel real. |
| msg-0063 | fir-0023 | 3 | F14 | 13:25 | Bine. După prima aprobare o putem plăti în aceeași zi, dacă a doua aprobare e dată. |

### 4.15 Frontrow (faza 9)

Date pe care le pornește Frontrow ([26 Frontrow](26-frontrow-nucleu.md)); fiecare înregistrare are `demo` adevărat. **Momentele sunt relative la momentul pornirii T** (regula STA-30). Colecția `frontrow` are 45 de rânduri, cu cheia `<fel>:<id>`:

| Fel | Număr | Conținut |
|---|---|---|
| `artist` | 2 | `a-1` „Sera Voinic” (slug `sera-voinic`), `a-2` „Matei Zorilă” (slug `matei-zorila`) |
| `fan` | 5 | `f-1` „Corina D.” (creat T − 6 zile), `f-2` „Mihnea T.” (T − 5 zile), `f-3` „Sasha P.” (T − 4), `f-4` „Ilinca R.” (T − 3), `f-5` „Radu M.” (T − 6); `code_hash` gol |
| `mission` | 4 | vezi mai jos |
| `submission` | 5 | vezi mai jos |
| `journal` | 8 | `j-1` `j-2` (puncte aprobate), `j-3` (ajustare de pornire), `j-4` până la `j-8` (răspunsuri în feed) |
| `feedpost` | 4 | `p-1` la `p-4` |
| `sociallink` | 5 | conturi sociale simulate |
| `reply` | 5 | răspunsuri în feed |
| `reward` | 4 | `w-1` la `w-4` |
| `binding` | 2 | `f-1` legat de `ioana.vasilescu@example.test`, `f-3` legat de `matei.dragan@example.test` (T − 5 zile și T − 3 zile) |
| `meta` | 1 | `seeded_at` = T; `entry_attempts` = `{start: 0, count: 0}` |

Misiuni:

| id | Artist | Titlu | Tip | Căi | Puncte de bază | Termen | Creată | Verificare | Propusă de |
|---|---|---|---|---|---|---|---|---|---|
| `m-1` | a-1 | „Fă un TikTok pe sound-ul piesei „Lumini de neon”” | `creare` | propriu, ai, clipuri | 100 | T + 12 zile | T − 7 zile | `aprobata` | organizator |
| `m-2` | a-1 | „Fă un reel cu refrenul din „Lumini de neon”” | `creare` | propriu | 60 | T + 9 zile | T − 6 zile | `aprobata` | organizator |
| `m-3` | a-2 | „Adu un prieten la „Ultimul tren”” | `invitatie` | propriu | 150 | T + 14 zile | T − 5 zile | `aprobata` | organizator |
| `m-4` | a-2 | „Cântă refrenul din „Ultimul tren” pe scenă” | `creare` | propriu | 120 | T + 10 zile | T − 1 zi | `propusa` | artist |

Descrierile (RO, verbatim): `m-1`: „Filmează-te cum vrei, cu piesa în fundal, și lipește linkul postării. Postezi tu, pe contul tău, în afara aplicației.” (piesa „Lumini de neon”); `m-2`: „Un reel scurt pe Instagram, cu refrenul în fundal. Postezi tu, pe contul tău, în afara aplicației, și lipești aici linkul.” („Lumini de neon”); `m-3`: „Trimite piesa unui prieten care nu o știe și pune linkul postării în care o recomanzi.” („Ultimul tren”); `m-4`: „Propunere a artistului: un clip scurt în care fanii cântă refrenul, filmat la un concert sau acasă.” („Ultimul tren”).

Trimiteri (`way` = `propriu`):

| id | Misiune | Fan | Link | Rețea | Stare | Vârstă | Motiv de respingere |
|---|---|---|---|---|---|---|---|
| `s-1` | m-1 | f-1 | `https://www.tiktok.com/@corina.demo/video/7400000000000000001` | tiktok | `aprobata` | T − 4 zile, decisă T − 3,5 zile | gol |
| `s-2` | m-1 | f-2 | `https://www.tiktok.com/@mihnea.demo/video/7400000000000000002` | tiktok | `de_aprobat` | T − 1 zi | gol |
| `s-3` | m-1 | f-3 | `https://www.instagram.com/reel/DEMOsasha3/` | instagram | `de_aprobat` | T − 12 ore | gol |
| `s-4` | m-2 | f-1 | `https://www.instagram.com/p/DEMOcorina4/` | instagram | `aprobata` | T − 3 zile, decisă T − 2,5 zile | gol |
| `s-5` | m-3 | f-4 | `https://example.com/postare-demo-ilinca` | altul | `respinsa` | T − 2 zile, decisă T − 1,5 zile | „Linkul nu duce la o postare publică.” |

Cele aprobate au `decided_by` = `organizator`, `views_source` = `model`, `views` calculat de modelul de vizualizări (deterministic, după id și momentul deciziei; vezi [26 Frontrow](26-frontrow-nucleu.md)), `views_at` = T. Două trimiteri așteaptă aprobarea (`s-2`, `s-3`), de aceea pasul „Frontrow” al turului arată 2 rânduri în coadă (testul „queue-item” numără 2 după resetare).

Jurnalul de puncte: `j-1` (fan `f-1`, +100, `submission_approved`, ref `s-1`), `j-2` (`f-1`, +60, `submission_approved`, ref `s-4`), `j-3` (`f-5`, +1200, `adjustment`, ref `demo-start-f-5`, la T − 6 zile; ca magazinul să poată fi încercat la nivel „Superfan”), `j-4` la `j-8` (+5 puncte fiecare, `feed_reply`). Postări de feed (rețea, caption RO verbatim, vârstă): `p-1` (a-1, tiktok, „Teaser pentru „Lumini de neon”: ce zici de refren?”, T − 30 ore), `p-2` (a-1, instagram, „Din culise, la repetițiile pentru turneu.”, T − 22 ore), `p-3` (a-2, tiktok, „„Ultimul tren” cântat live, într-o sală mică.”, T − 14 ore), `p-4` (a-2, youtube, „Videoclipul pentru „Ultimul tren”. Vezi-l până la capăt.”, T − 6 ore); linkurile au mânere inventate (`.demo`, `DEMO…`). Conturi sociale simulate (la T − 5 ore): `f-2` tiktok `mihnea.demo`, `f-3` instagram `sasha.demo`, `f-4` tiktok `ilinca.demo`, `f-5` tiktok `radu.demo`, `f-5` instagram `radu.demo`. Răspunsuri în feed (5 puncte fiecare, nu depășesc limita zilnică): `rp-1` (f-2 la `p-1`, T − 3 ore), `rp-2` (f-2 la `s-1`, T − 2,5 ore), `rp-3` (f-4 la `p-1`, T − 2 ore), `rp-4` (f-5 la `p-1`, T − 1,5 ore), `rp-5` (f-5 la `p-2`, T − 1 oră).

Premii (4):

| id | Fel | Nume | Descriere RO | Cost | Stoc | Nivel minim | Mod | Acreditare |
|---|---|---|---|---|---|---|---|---|
| `w-1` | `merch` | „Tricou Frontrow (demo)” | „Un tricou cu sigla Frontrow. Se dă pe loc, dacă mai e pe stoc și ai punctele.” | 100 | 8 | fără | `auto` | nu |
| `w-2` | `bilet` | „Bilet la festival (demo)” | „Un loc la un festival al labelului. În demo nu se emite niciun bilet real: apare o acreditare de demo.” | 800 | 3 | `superfan` | `cerere` | da |
| `w-3` | `meet` | „Meet and greet (demo)” | „Zece minute cu artistul, după concert. În demo nu se emite acces real: apare o acreditare de demo.” | 500 | 2 | `superfan` | `cerere` | da |
| `w-4` | `backstage` | „Acces backstage (demo)” | „Acces în culise la un concert. În demo nu se emite acces real: apare o acreditare de demo.” | 600 | 2 | fără | `cerere` | da |

O instalare mai veche, care are deja Frontrow, primește doar ce îi lipsește: premiile (dacă nu are niciunul), cele patru postări de feed (dacă nu are nicio postare și artiștii demo sunt încă acolo) și cele două legături la cumpărători (dacă nu are nicio legătură și fanii demo sunt încă acolo și cumpărătorii liberi); restul rămâne neatins.

### 4.16 Contoarele și jurnalul de pornire

Colecția `counters` (cheie, valoare după o pornire proaspătă): `journal_seq` 394 (apoi 395 după o resetare, care adaugă o linie), `control_programme_seed` 1, `structura_seed_version` 1, `structura_layout_seed` 2, `structura_employers_version` 2, `structura_layout` 2, `financiar_seed_version` 1, `mesaje_seed_version` 1, `thread_seq` 23, `message_seq` 63, `handoff_seq` 15. Total 11 chei. Contoarele de arhivă ale jurnalului (generație, număr arhivat) nu fac parte din starea demo și nu apar în lista resetării.

Jurnalul unei porniri proaspete are **394 de evenimente**, toate marcate `synthetic` în afară de cele ale regulilor confirmate de `seed`, în ordinea numărului de secvență; ordinea de creare este ordinea fazelor din 4.2. Pe tipuri:

| Tip eveniment | Număr |
|---|---|
| `document.uploaded` | 3 |
| `rule.extracted` | 26 |
| `rule.confirmed` | 26 (actor `seed`, nu sunt marcate sintetice) |
| `cart.created`, `cart.item_added`, `cart.email_set` | câte 8 |
| `cart.coupon_applied`, `cart.installments_set` | câte 1 |
| `order.placed` | 8 (actor: e-mailul cumpărătorului; subiect `order:SCN-…`; date `total`) |
| `ticket.issued` | 11 (subiect `ticket:<barcode>`; date `order`, `sku`) |
| `installment.plan_created` | 1 (subiect `plan:PLAN-SCN-000003`; date `order`, `count`) |
| `campaign.created` | 1 |
| `campaign.joined` | 14 (actor fanul; date `code`) |
| `account.connected` | 24 (date `account`, `provider`) |
| `clip.registered` | 74 |
| `clip.snapshot` | 172 (date: vizualizări, aprecieri, comentarii) |
| `clip.flagged` | 1 |
| `campaign.rules_updated` | 1 (date `fields` = `["materials"]`) |
| `task.created` | 6 |
| **Total** | **394** |

### 4.17 Totalurile pe colecții după o pornire proaspătă

Valorile pe care trebuie să le aibă magazia imediat după pornire sau după „Pornește de la zero” (colecțiile care nu sunt listate au 0 înregistrări):

| Colecție | Număr | Colecție | Număr |
|---|---|---|---|
| products | 27 | work_points | 48 |
| carts | 8 | procedures | 8 |
| orders | 8 | programme | 134 |
| tickets | 11 | firms | 15 |
| fans | 21 | contracts | 51 |
| rules | 26 | invoices | 150 |
| benefits | 14 | budgets | 26 |
| documents | 3 | threads | 23 |
| coupons | 17 | messages | 63 |
| installment_plans | 1 | handoffs | 15 |
| campaigns | 1 | frontrow | 45 |
| participants | 14 | counters | 11 |
| accounts | 24 | slots | 9 |
| clips | 74 | suppliers | 4 |
| snapshots | 172 | transports | 6 |
| directions | 12 | tasks | 9 |
| departments | 84 | jurnal (evenimente) | 394 |
| subdepartments | 168 | posts | 959 |

Toate celelalte colecții (inclusiv `cases`, `priorities`, `offers`, `launch`, `queue`, `risk_rules`, `risk_config`, `attempts`, `notifications`, `drafts`, `reports`, `team_tasks`, `choices`, `scenario_runs`, `decisions`, `control`, `locatie`, `stock_moves`, `stock_requests`, `msg_seen`, `structure_drafts`, `structure_snapshots`, `studio_*`, `teren`, `siguranta`, `oameni`, `evenimente`, `bucla_*`, `qm_log`, `ops`, `platform`, `platform_journal`, `outbox`, `handoff_seen`, `mesaj_artist`, `prezentare`, `fan_studio`, `creatie`) au 0 înregistrări. După „Pornește de la zero” aceleași numere, plus 1 intrare în jurnal (395) și contorul `journal_seq` 395.

Pașii ghidului pe aceste date (de ce merg): pasul 2 are răspuns cu sursă („Care este soldul brățării mele?”: 30 de zile după festival) și un caz trimis unui om („Cât costă taxa de check-in?”: 75 RON contra 50 RON); pasul 3 are oferte (există oferte pentru Ioana); pasul 4 are zece nume în clasament; pasul 5 schimbă clasamentul; pasul 7 are concertul `slot:2027-07-08-mare-nisip`; pasul 8 are cei cinci cumpărători de o zi; pasul 10 are contradicția `age`; pasul 11 are oferta de cazare după ce `age` este egalizat (înainte, cazarea nu e oferită nimănui).

### 4.18 Forma înregistrărilor scrise de acest modul

**Evenimentul `demo.reset`** (jurnal):

| Câmp | Valoare / exemplu |
|---|---|
| `type` | `demo.reset` |
| `actor` | `owner` (acțiunea din aplicație) sau numele dat de apelant (testul folosește „Andru, organizator”) |
| `subject` | `demo` |
| `data.erased` | suma coloanei „Se șterg” a listei, de exemplu 14 |
| `data.restored` | suma coloanei „Revin”, de exemplu 3 |
| `data.journal_before` | numărul intrărilor din jurnal înainte, de exemplu 410 |
| `synthetic` | adevărat |
| `at` | momentul resetării |

Este **ultima linie** a jurnalului nou și singura diferență față de un start proaspăt; nu se numără ca „de anulat” la o previzualizare ulterioară.

**Evenimentul `demo.restore`**:

| Câmp | Valoare / exemplu |
|---|---|
| `type` | `demo.restore` |
| `actor` | `owner` |
| `subject` | `demo` |
| `data.backup_id` | id-ul copiei readuse, ex. `20261206T021700123Z` |
| `data.backup_at` | momentul copiei |
| `data.records` | câte înregistrări avea copia |
| `data.journal` | câte intrări de jurnal avea copia |
| `synthetic` | adevărat |

**Rezultatul unei acțiuni** (către interfață): `{tone: ok|error, message: <text>}` sau lipsă (nimic încă). Lista: `{ok: true, preview}` sau `{ok: false, message}`. Citirea copiei: `{ok: true, backup: <descriere sau gol>, now: {records, journal}}` sau `{ok: false, message}`.

## 5. Reguli

### 5.1 Reguli numerotate

**STA-01.** **Doar proprietarul deschide `/` și `/start`.** Cele două pagini stau în spatele porții de parolă ([modulul 01](01-poarta-roluri-qr.md)); nu sunt pe lista căilor libere (care conține doar `/parola`, fișierele cadrului, rutele de mașină cu cheie proprie și adresele codurilor QR). Nicio sesiune de rol (client, artist, organizator, echipă, marketing, post) nu le deschide: pagina răspunde 403, o cerere de prefetch a unui meniu primește același 403 (nu este o eroare de aplicație).

**STA-02.** **Fără sesiune, redirecționare.** O cerere pe `/start` fără sesiune primește 307 spre `/parola?inapoi=%2Fstart`; una pe `/` primește 307 spre `/parola` (fără parametru, pentru că `/` este pagina implicită). Cu poarta oprită (mediu local fără parolă), cititorul este tratat ca proprietar. Cu poarta „stricată” (producție fără parolă sau fără secret de cel puțin 16 caractere), tot site-ul răspunde 503.

**STA-03.** **Paginile se calculează la fiecare cerere.** Legăturile spre biletul Ioanei, biletul Sarei, biletul de o zi și campania live se citesc din date de fiecare dată, pentru că după „Pornește de la zero” codurile biletelor sunt altele (sunt alese la întâmplare).

**STA-04.** **Ghidul are exact 12 pași, în ordine fixă.** Numerotați 1 până la 12, cu titlurile, textele „ce faci”, „ce vezi” și legăturile din 3.1.2 (cuvânt cu cuvânt). Fiecare pas are o adresă care începe cu „/” și o propoziție „ce vezi” de peste 20 de caractere. Exact patru dintre adrese sunt adrese de bilet (`/bilet/<cod>`), la o pornire cu date: pașii 2, 3, 8 și 11.

**STA-05.** **Legăturile din date.** Pașii 2 și 3: biletul cu `customer_email` egal cu `ioana.vasilescu@example.test`; pasul 11: cel al `sara.popescu@example.test`; pasul 8: primul bilet (în ordinea magaziei) al produsului `PROGRAM_TEST_BILET_ZI_0708`. Adresa unui bilet este `/bilet/<barcode>` (codul, codificat pentru adresă). Dacă biletul nu există, legătura cade pe lista de bilete `/bilete`. Pasul 4: prima campanie cu starea `live` → `/campanii/<id codificat pentru adresă>` (id-ul `campaign:beach-please-2027-clipuri` devine `campaign%3Abeach-please-2027-clipuri`); dacă nu există nicio campanie live, `/consola/clipuri`. Pe pagina de start „un bilet de demo” (folosit de turul din [modulul 03](03-cadru-limba-tur.md)) este biletul cumpărătorului Ioana, altfel primul bilet de orice fel, altfel `/bilete`.

**STA-06.** **Limba pașilor.** Titlul, „ce faci”, „ce vezi” și textul legăturii fiecărui pas se traduc în engleză prin **potrivire exactă a textului românesc** cu tabelul din 3.1.2; un text fără potrivire rămâne în română (nu se ghicește o traducere). Un test cere ca fiecare text al celor 12 pași să aibă traducere.

**STA-07.** **Limbaj simplu în ghid.** Textele celor 12 pași nu trebuie să conțină, ca subșir și fără a ține seama de litere mari sau mici, niciunul dintre cuvintele tehnice: api, graphql, json, seed, backend, frontend, server, endpoint, database, „baza de date”, token, cron, deploy, localhost, cookie, store, jurnal, consola, consolă și nu trebuie să conțină liniuță lungă sau medie.

**STA-08.** **Prezentarea în direct.** Blocul pliat de pe `/` listează exact scenariile catalogului din [37 Regie și scenarii demo](37-regie-scenarii.md), în ordinea lui, numerotate de la 1, fiecare cu rezumat (peste 40 de caractere) și cu legătura spre peretele deschis pe acel scenariu (`/regie/perete?scenariu=<id>`). Azi sunt 19: primele 7 sunt „Artistul nu mai poate ajunge”, „Artistul întârzie două ore”, „Lansare cu boți”, „Un clip explodează”, „Se schimbă o regulă”, „Autocarul se umple”, „Val de întrebări”; cele de la 8 la 15 încep cu „Procedura: ”; al 16-lea este „Sectorul din fața scenei mari se aglomerează”, al 17-lea „De la scanare la clip aprobat”.

**STA-09.** **Cifrele turului.** În textele de pe `/start`, `<n>` este numărul pașilor turului (azi 14) și `<min>` = max(1, rotunjire(`<n>` × 21 / 60)), unde 21 este numărul de secunde pe care îl stă un pas în ritmul automat al turului ([modulul 03](03-cadru-limba-tur.md)); pentru 14 pași: 14 × 21 / 60 = 4,9, rotunjit la 5. Rotunjirea este la cel mai apropiat întreg, jumătatea în sus. Cifrele nu se scriu de mână în text: se calculează.

**STA-10.** **Textele paginii `/start`.** `start.p1`, `start.p2` și `start.p3` sunt fiecare **o singură propoziție** (nu se poate împărți după punct, semn de întrebare sau de exclamare urmat de spațiu), în ambele limbi. Niciun text `start.*` nu conține liniuță lungă sau medie și niciun superlativ (RO: „cel mai bun”, „extraordinar”, „incredibil”, „revoluționar”; EN: best, greatest, amazing, incredible, revolutionary). Cele trei coloane (Real, Model, Date de demo) au titluri în ambele limbi: EN „Real”, „Model”, „Demo data”. Textele englezești nu conțin diacritice românești (ă, â, î, ș, ț, majusculele lor).

**STA-11.** **Cardul „Prezentarea de pe telefon” doar pentru proprietar.** Telecomanda este a proprietarului: nimeni altcineva nu trebuie să vadă o legătură care ar răspunde 403. Cardul apare numai când sesiunea este de proprietar.

**STA-12.** **Cele șapte legături.** Exact 7, în ordinea din 3.2.3, cu adresele exacte; fiecare, fără parametrii de după `?`, trebuie să fie și adresa unui pas al turului din [modulul 03](03-cadru-limba-tur.md).

**STA-13.** **Un singur buton principal.** Pe `/start` există un singur buton primar (cel al turului). Introducerea este o frază vizibilă și restul pliat; tabelul „real, model, demo” este pliat; „Mai multe opțiuni” este pliat. Pagina trebuie să conțină butonul turului, panoul de resetare, formularul preferinței și tabelul.

**STA-14.** **Preferința „prima pagină după autentificare”.** Formularul trimite câmpul `first`: `da` setează cookie-ul `scena_start` = `start` (doar server, `SameSite=Lax`, cale `/`, 1 an); orice altă valoare șterge cookie-ul; apoi pagina `/start` se reîncarcă din date. Nu se scrie nimic pe server și nu se arată mesaj de reușită.

**STA-15.** **Unde duce intrarea cu parola.** După parola corectă: dacă formularul a primit o pagină cerută (`inapoi`) diferită de „/”, se merge acolo; altfel, dacă cookie-ul `scena_start` are valoarea `start`, la `/start`; altfel la magazinul de bilete `/magazin` (ușa din față a prezentării: magazinul desenat ca al organizatorilor, al cărui „Intră în cont” duce proprietarul în Cue Drop). Orice altă valoare a cookie-ului este ignorată.

**STA-16.** **Pagina nu se deschide cu un cod de rol.** Pentru toate rolurile (`client`, `artist`, `organizator`, `echipa`, `post`), regula de acces a căii `/start` este „refuzat”.

**STA-17.** **Doar proprietarul resetează și readuce, verificat pe server.** Fiecare acțiune de resetare sau readucere (citirea listei, resetarea, citirea copiei, readucerea) verifică sesiunea înainte de orice altceva; orice alt cititor (organizatorul dintr-un cod QR, client, artist, echipă, post, fără sesiune) primește „Doar proprietarul, cel care a intrat cu parola, poate face asta.” / Only the owner, who entered with the password, can do this. Nimic nu se șterge, nu se face nicio copie. Nu contează ce arată pagina.

**STA-18.** **Două pași, pe lista care a fost citită.** „Pornește de la zero” are doi pași: (1) citirea listei exacte a ce se șterge și ce revine, pentru datele de acum, cu o **amprentă** (`digest`) a listei; (2) resetarea, care primește confirmarea explicită (`confirm` = `da`) și amprenta. Resetarea are loc numai dacă amprenta primită este cea a datelor de acum. Pe ecran, între cei doi pași, există două confirmări (lista, apoi „Ultima confirmare”).

**STA-19.** **Ce înseamnă „se șterge” și „revine”.** Se compară, înregistrare cu înregistrare, datele de acum cu datele unui start proaspăt construit pe loc (5.7). O înregistrare care există acum și nu este în datele de pornire (nouă sau schimbată) se numără la „Se șterg”. O înregistrare din datele de pornire care lipsește acum sau este schimbată se numără la „Revin”. O înregistrare schimbată se numără la ambele. Un rând apare în listă doar dacă suma lui este mai mare ca 0.

**STA-20.** **Ordinea rândurilor din listă** este ordinea primei colecții (în lista colecțiilor magaziei) care are o diferență, nu ordinea grupelor din 4.1.1. Colecțiile `ops` și `handoff_seen` nu intră niciodată în comparație.

**STA-21.** **„Datele sunt deja la pornire” (`clean`).** Lista este „curată” când: nu are niciun rând, arhiva jurnalului este goală (zero intrări arhivate) și jurnalul de acum, fără liniile `demo.reset`, este identic (în ordine, după mascare) cu jurnalul unui start proaspăt. Pe o listă curată butonul „Am citit lista, mai departe” este dezactivat. O resetare reușită urmată imediat de o altă citire a listei dă „curat”: linia pe care a scris-o resetarea nu se numără.

**STA-22.** **Copia înainte de ștergere, sau nimic.** Înainte de orice ștergere se face o copie a datelor de acum (toate colecțiile și tot jurnalul); se păstrează ultimele 3, cea mai nouă prima. Dacă copia nu se poate face (loc de stocare indisponibil, scriere eșuată), **nu se șterge nimic** și cititorul vede „Copia de siguranță nu s-a putut face, deci nu s-a șters nimic. Încearcă din nou peste câteva secunde.”

**STA-23.** **Ce face resetarea, în ordine.** (a) Golește toate colecțiile magaziei, în afară de `ops` și `handoff_seen`, și golește jurnalul. (b) Reface baza (4.2 etapa A) cu momentul de acum. (c) Reface restul (4.2 etapa B), în ordinea fazelor. (d) Scrie în jurnal o singură linie `demo.reset` (4.18), pe numele proprietarului (`owner`). După aceasta: fiecare colecție, valoare cu valoare, este identică cu a unui start proaspăt (cu excepția id-urilor și codurilor aleatorii și a momentelor, mascate), iar jurnalul este cel al unui start proaspăt plus linia `demo.reset` ca ultimă. Evenimentele pregătite (colecția `evenimente`), colecțiile Bucla și tot ce a făcut cineva de la pornire dispar.

**STA-24.** **Ce rămâne.** Comutatoarele din Regie (`ops`) și jetoanele de predare deja folosite (`handoff_seen`); parola de acces și setările aplicației (variabilele de mediu); limba aleasă, preferința paginii de start și starea turului (în browser, nu pe server); fișierele video făcute în browser rămase pe un dispozitiv (nu se ating, dar clipurile lor dispar din aplicație); orice se află în afara aplicației (conturi, servicii). Nu se șterge nimic dintr-un serviciu extern.

**STA-25.** **Idempotență.** O resetare repetată pe un stoc deja curat nu dublează nimic: după două apeluri consecutive de aducere la pornire, mărimile tuturor colecțiilor sunt cele de la 4.17. Același lucru pentru rularea de două ori a părților seed: fiecare „se sare” dacă datele ei există (STA-29).

**STA-26.** **„Adu înapoi”.** Readuce **numai cea mai nouă copie**, pentru copia pe care a văzut-o proprietarul (id-ul ei vine cu confirmarea). Pașii: (1) citește copia cea mai nouă și cifrele de acum; fără nicio copie, mesaj „Nu există nicio copie: se face una înainte de fiecare „Pornește de la zero”.”; (2) confirmarea cu cifrele; (3) readuce: toate colecțiile și tot jurnalul devin cele ale copiei, **în afară de comutatoarele din Regie (`ops`), care rămân cum sunt acum**; apoi scrie `demo.restore` în jurnal (4.18). Copia nu se șterge: se poate readuce din nou. Dacă între citire și confirmare s-a făcut o altă copie, readucerea nu se face și se arată „Între timp s-a făcut o altă copie. Citește din nou ce se înlocuiește.”

**STA-27.** **Grupele acoperă toate colecțiile exact o dată.** Nicio colecție nu apare în două grupe și nicio colecție nu rămâne în afara grupelor; o colecție în afara lor ar apărea la „Altele”, care trebuie să rămână goală (un test).

**STA-28.** **Mascarea diferențelor fără sens.** Înainte de comparare, se maschează în ambele părți: id-urile aleatorii (uuid), codurile de 16 caractere hexazecimale mari (coduri de bilet), codurile de cupon (3 până la 8 litere mari urmate de exact două cifre) și momentele (ISO, de la minut). „Aceleași date de pornire” înseamnă aceleași înregistrări, aceleași valori și aceleași legături, oricum ar fi fost trase id-urile.

**STA-29.** **Seed pe faze, fiecare se sare singură.** Fiecare parte a pornirii verifică dacă datele ei există și, dacă da, nu face nimic (cumpărătorii: un cumpărător cu o comandă existentă se sare; clipurile: o campanie cu acest id există; recomandările: câte un beneficiu existent se sare; logistica: câte un element existent se sare; Frontrow: nu se face nimic dacă are deja rânduri; fazele versionate 5 până la 9: contorul de versiune al fazei). Dacă lipsește catalogul, faza cumpărătorilor întoarce 0 cumpărători adăugați și nu creează nicio comandă.

**STA-30.** **Ancore fixe și momente relative.** Datele financiare, comenzile, campania și citirile sunt la momente absolute din 4.3 (testele depind de ele); doar datele regulilor din jurnal, sarcina „Avansul” (10 zile de la momentul pornirii) și toate momentele Frontrow (T = momentul pornirii) depind de ceas.

**STA-31.** **Orele de sfârșit ale programului real sunt calculate.** Un set se termină când începe următorul set al aceleiași scene în aceeași zi a festivalului; ultimul set al scenei în acea zi durează 60 de minute. Fiecare sfârșit este marcat „estimat”. Un set la 00:00 până la 11:59 aparține serii dinainte (ordonarea: orele de dimineață, înainte de 12:00, se socotesc ca 24 de ore + ora). Seturile se ordonează după zi, scenă, apoi început.

**STA-32.** **Cumpărătorii demo trec prin aceleași funcții ca o cumpărare adevărată**, la momentele fixe din 4.6.1: coș, adăugare produs, e-mail de oaspete, cupon (dacă are), rate (dacă are), plasare comandă. Cumpărătorul cu rate are opt rate; ele se oferă numai până la 21 noiembrie 2026 (un pas înainte de data ultimei plăți din catalog, 21 iunie 2027, cu o lună), de aceea comenzile sunt la date fixe din trecut. Brățara `DEMO-0001` se pune pe primul bilet al comenzii Ioanei.

**STA-33.** **Fără cifre inventate în pagini.** Nicio pagină a modulului nu arată procente de creștere, numere de utilizatori sau alte cifre fără sursă (textul spune: „Nu arătăm procente de creștere a vânzărilor, pentru că nu avem cum să le demonstrăm.”). Cifrele care apar (12, 14, 5, 18, 19) sunt calculate din date sau sunt textele din 3.

**STA-34.** **Dialogurile de confirmare.** Dialogul este modal (rol `alertdialog`, `aria-modal`); focusul pornește pe butonul sigur („Nu, las-o așa”); Escape și clic pe fundal îl închid fără nicio schimbare; Tab rămâne în dialog; la închidere, focusul se întoarce la ce l-a deschis. Butonul de confirmare pe lista curată este dezactivat; în timpul rulării este dezactivat și își schimbă textul („Se resetează…” / „Se aduce înapoi…”).

**STA-35.** **Dependențele fazelor.** Structura se face după programul real (îl leagă de locuri); financiarul și mesajele au nevoie de posturile structurii; fără structură, fazele 7 și 8 nu fac nimic. O instalare cu structură veche primește structura nouă (și pierde ce era pe cea veche); o instalare cu structura curentă rămâne cum este, astfel încât ce a modificat un organizator rămâne.

**STA-36.** **După schimbare, tot site-ul se reîncarcă din date.** După o resetare sau o readucere reușită, aspectul întregului site (toate paginile) este declarat nevalid, astfel încât oricare ecran deschis arată noile date.

**STA-37.** **Jurnalul.** Resetarea scrie `demo.reset` (4.18) pe numele proprietarului (`owner`), cu `erased`, `restored`, `journal_before`. Readucerea scrie `demo.restore`. Ambele sunt marcate sintetice. Copia păstrează numai `owner` (niciodată un nume sau o adresă) în câmpul `by`.

**STA-38.** **Mesaje cinstite.** Un rezultat apare mereu într-un element cu rol `status` (reușita verde, eroarea roșie); o eroare la citirea listei apare într-un element cu rol `alert`. Mesajele sunt cele din 5.4 și 5.5, în limba curentă.

### 5.2 Cum se citește pagina `/` (ghidul), pas cu pas

1. Poarta (STA-01 și STA-02) lasă sau nu cererea să treacă.
2. Pagina citește limba curentă și (pentru lista de pași) magazia; până atunci arată scheletul listei.
3. Construiește cei 12 pași din lista fixă (3.1.2), înlocuind cele cinci legături dinamice cu valorile din STA-05: biletul Ioanei (pașii 2 și 3), campania live (pasul 4), biletul de o zi (pasul 8), biletul Sarei (pasul 11). Celelalte adrese sunt fixe.
4. Pentru fiecare pas, în limba curentă: titlul, „ce faci”, „ce vezi” și textul legăturii, prin STA-06.
5. Construiește lista scenariilor (STA-08) din catalogul de scenarii.
6. Panoul de resetare (3.3) se afișează pentru proprietar, sau propoziția din 3.5 pentru oricine altcineva.

### 5.3 Cum se citește pagina `/start`, pas cu pas

1. Poarta (STA-01, STA-02).
2. Citește limba, cookie-ul `scena_start` (valoarea `start` = „prima pagină” este activă) și sesiunea (proprietar sau nu).
3. Calculează `<n>` (pașii turului) și `<min>` (STA-09).
4. Desenează, de sus în jos: titlul, introducerea, cele două sau trei drumuri de intrare (al treilea numai pentru proprietar), cele șapte legături, tabelul pliat, secțiunea de resetare cu formularul preferinței.
5. Până se citesc limba și cookie-ul, în loc de conținut apare scheletul paginii (titlul se vede).

### 5.4 „Pornește de la zero”, pas cu pas

**Pasul 1, citirea listei** (acțiunea „citește lista”, fără intrare):

| Ordinea verificării | Condiție | Rezultat | Text (RO / EN) |
|---|---|---|---|
| 1 | cititorul nu este proprietar | `{ok: false, message}` | „Doar proprietarul, cel care a intrat cu parola, poate face asta.” / Only the owner, who entered with the password, can do this. |
| 2 | altfel | `{ok: true, preview}` cu previzualizarea din 4.1.2, calculată pentru datele de acum (nu scrie nimic) | |

Pe ecran: butonul „Pornește de la zero” se dezactivează și arată „Se citește lista…” cât timp așteaptă; o eroare apare sub buton; un succes deschide dialogul 1 cu lista.

**Pasul 2, resetarea** (acțiunea „resetează”; intrare: `confirm` și `digest`; toate verificările și scrierile se fac într-o singură lucrare exclusivă pe magazie):

| Ordinea verificării | Condiție | Rezultat | Text (RO / EN) |
|---|---|---|---|
| 1 | cititorul nu este proprietar | eroare | „Doar proprietarul, cel care a intrat cu parola, poate face asta.” / Only the owner, who entered with the password, can do this. |
| 2 | `confirm` nu este `da`, sau `digest` lipsește sau este gol | eroare (cod neconfirmat) | „Confirmă mai întâi lista a ceea ce se șterge.” / First confirm the list of what is erased. |
| 3 | amprenta primită diferă de amprenta listei calculate acum pe date | eroare (cod lista_veche) | „Datele s-au schimbat de când ai citit lista. Citește-o din nou.” / The data changed since you read the list. Read it again. |
| 4 | copia nu se poate face | eroare | „Copia de siguranță nu s-a putut face, deci nu s-a șters nimic. Încearcă din nou peste câteva secunde.” / The backup copy could not be made, so nothing was erased. Try again in a few seconds. |
| 5 | altfel: face copia (autor `owner`), resetează (STA-23), scrie `demo.reset`, invalidează aspectul | reușită | „Gata. Datele au revenit la cele de la început. S-a păstrat o copie a celor de dinainte („Adu înapoi” o readuce) și s-a scris o linie în jurnal.” / Done. The data is back to how it started. A copy of what was there before was kept ("Bring back" restores it) and one line was written in the journal. |

La pasul 2, lista se recalculează pe datele de acum și se compară cu amprenta primită; o cerere cu „confirm” corect dar cu o amprentă veche nu șterge nimic. Rezultatul este afișat în `reset-result`, indiferent dacă a reușit sau nu, iar dialogul 2 se închide.

### 5.5 „Adu înapoi”, pas cu pas

**Pasul 1, citirea copiei** (acțiunea „citește copia”, fără intrare):

| Ordinea | Condiție | Rezultat |
|---|---|---|
| 1 | nu este proprietar | `{ok: false, message}` cu textul de la 5.4 pasul 1 |
| 2 | altfel | `{ok: true, backup: copia cea mai nouă sau gol, now: {records: toate înregistrările din toate colecțiile, journal: intrările din jurnal}}` |

Dacă `backup` este gol, interfața arată sub buton (rol `alert`, `restore-error`): „Nu există nicio copie: se face una înainte de fiecare „Pornește de la zero”.” / There is no copy yet: one is made before every "Start from zero". Altfel se deschide dialogul din 3.4.

**Pasul 2, readucerea** (acțiunea „readu copia”; intrare: `confirm`, `backup` = id-ul copiei văzute; lucrare exclusivă):

| Ordinea | Condiție | Eroare (RO / EN) |
|---|---|---|
| 1 | nu este proprietar | „Doar proprietarul, cel care a intrat cu parola, poate face asta.” / Only the owner, who entered with the password, can do this. |
| 2 | `confirm` nu este `da` | „Confirmă mai întâi ce se înlocuiește.” / Confirm first what is replaced. |
| 3 | nu există nicio copie (sau citirea ei a eșuat) | „Nu există nicio copie: se face una înainte de fiecare „Pornește de la zero”.” / There is no copy yet: one is made before every "Start from zero". |
| 4 | id-ul cerut diferă de id-ul copiei celei mai noi | „Între timp s-a făcut o altă copie. Citește din nou ce se înlocuiește.” / Another copy was made in the meantime. Read again what is replaced. |
| 5 | altfel: înlocuiește datele (STA-26), scrie `demo.restore`, invalidează aspectul | reușita: „Gata. Datele au revenit la copia păstrată. S-a scris o linie în jurnal.” / Done. The data is back to the kept copy. One line was written in the journal. |

Rezultatul apare în `restore-result` (rol `status`). Dialogul se închide oricum.

### 5.6 Preferința primei pagini și intrarea cu parola

Acțiunea „setează prima pagină” (formular, câmp `first`): `da` pune cookie-ul, orice altceva îl șterge, apoi reîncarcă `/start`. Nu verifică rolul separat: cine ajunge la formular este deja proprietar prin poartă. Funcția de după parolă (partajată cu [modulul 01](01-poarta-roluri-qr.md)): intrare: pagina cerută (`/` dacă nu s-a cerut nimic) și valoarea cookie-ului; ieșire: pagina de deschis, tabelul:

| Pagina cerută | Cookie `scena_start` | Se deschide |
|---|---|---|
| `/` | lipsă | `/magazin` |
| `/` | `altceva` sau `off` | `/magazin` |
| `/` | `start` | `/start` |
| `/consola/bucla` | lipsă | `/consola/bucla` |
| `/consola/bucla` | `start` | `/consola/bucla` |

### 5.7 Algoritmul de comparare și amprenta listei

**Forma canonică a unei valori**: un număr, text, adevărat/fals sau nul se scrie ca în JSON; o listă se scrie `[` elementele canonice despărțite prin virgulă `]`; un obiect se scrie `{` perechile `"cheie":valoare-canonică` **cu cheile sortate alfabetic**, despărțite prin virgulă `}`. Două înregistrări egale dau același text oricum ar fi fost construite.

**Starea unui magazin**, pentru comparare:
1. Pentru fiecare colecție care nu este `ops` sau `handoff_seen`: lista tuturor înregistrărilor, fiecare ca o singură linie formată din cheie, un separator fix și forma canonică a valorii, apoi **mascată** (STA-28); lista se sortează alfabetic. Din colecția `counters` se exclud cheia `journal_seq` și cele două chei ale arhivei jurnalului.
2. Jurnalul: lista evenimentelor în ordine, fiecare ca forma canonică a evenimentului cu id-ul pus pe nul, apoi mascată (secvența `seq` rămâne).

**Mascarea**, în această ordine, aplicată pe tot textul: (1) uuid (8-4-4-4-12 cifre hexazecimale, litere mari sau mici) devine `<id>`; (2) 16 cifre hexazecimale cu litere mari, ca cuvânt întreg, devin `<code>`; (3) 3 până la 8 litere mari urmate de exact două cifre, ca cuvânt întreg, devin `<coupon>`; (4) un moment de forma an-lună-zi, litera T, oră:minut, opțional :secundă, opțional fracție și opțional Z, devine `<time>`.

**Lista** (previzualizarea): starea datelor de acum se compară cu starea unui **start proaspăt** (un magazin nou construit la momentul acesta: 4.2, etapele A și B). Pentru fiecare colecție comparată, în ordinea colecțiilor magaziei: se numără apariția fiecărei linii mascate din starea de acum (un multiset); fiecare linie din starea de pornire care mai are apariții neconsumate în „acum” le consumă (nu se numără), altfel se numără la „Revin”; apariția rămasă neconsumată în „acum” se numără la „Se șterg”. Rezultatele se adună pe grupa colecției (4.1.1; o colecție nenumită merge la „Altele”). Jurnalul: `now` = numărul real de intrări de acum, `start` = numărul intrărilor unui start proaspăt.

**Amprenta (`digest`)**: se ia forma canonică a unui obiect cu cele trei părți (lista de rânduri, perechea jurnal acum/start, numărul de acreditări Frontrow), apoi un hash FNV-1a pe 32 de biți: pornind de la 2166136261, pentru fiecare unitate de text (cod UTF-16) se face XOR cu ea și apoi se înmulțește cu 16777619 modulo 2 la puterea 32; rezultatul, ca număr fără semn, se scrie în baza 36. Numele cheilor din textul canonic pot fi oricare, atât timp cât sunt aceleași la citire și la confirmare. Amprenta se schimbă la orice schimbare a listei și nu este secretă.

**Numărul de acreditări Frontrow**: numărul acreditărilor din înregistrarea oamenilor care provin dintr-un premiu Frontrow aprobat (modulul 26 le scrie în modulul 12); apare ca propoziție separată pentru că ele nu sunt rânduri de colecție.

### 5.8 Pornirea datelor, pas cu pas

Construcția unui magazin proaspăt (la prima rulare, la resetare, pentru comparare): vezi 4.2. Detalii care se ratează ușor:
1. La prima rulare pe fișier sau Supabase, un stoc fără produse primește baza (etapa A); apoi, la fiecare deschidere, se rulează etapa B, care se sare pe părți (STA-29). Un stoc vechi fără documentele Juridic le primește (cele două documente inventate).
2. În etapa B, cumpărătorii demo: se verifică dacă produsul `BEACHPLEASE_2027_GA` există (altfel 0 adăugați); se înregistrează cuponul `ANDRU27` pentru `fan:demo` dacă lipsește; pentru fiecare cumpărător, în ordine, care nu are deja o comandă: coș nou la momentul lui, produs, e-mail, cupon opțional, rate opționale; dacă unul dintre pași nu reușește, cumpărătorul se sare; se plasează comanda; se scrie fanul (e-mail, nume, oraș); se pune brățara pe primul bilet, dacă are.
3. Campania: se creează cu momentul 2026-11-15T09:00Z; fiecare participant aderă la 2026-11-18T09:00Z și își conectează conturile la același moment; apoi cele trei citiri se aplică în ordine, fiecare cu furnizorul simulat pe toate conturile campaniei. O eroare în oricare dintre acești pași oprește pornirea cu un mesaj numit („Seed Clipuri…”); nu se continuă pe jumătate.
4. Programul real: se golește colecția `programme` și se încarcă toate cele 134 de seturi, cu scena noastră pusă după mapare; contorul de versiune devine 1.
5. Structura: dacă versiunea ei nu e cea curentă, se golește structura veche și se construiește cea nouă din document; apoi se leagă programul de locurile de lucru (intervalele „Programului de test” și transporturile primesc `work_point_id`, iar `stage` devine numele afișat al locului).
6. Financiar, mesaje: ca în 4.13 și 4.14.
7. Frontrow: ca în 4.15; ce nu este legat de momentul pornirii folosește momentul resetării ca T.

### 5.9 Acțiunile de server (nu sunt rute HTTP)

Modulul nu are rute API proprii. Acțiunile de server ale modulului:

| Acțiune | Intrare | Ieșire | Observații |
|---|---|---|---|
| „citește lista” | nimic | `{ok: true, preview}` sau `{ok: false, message}` | doar proprietar; nu scrie |
| „resetează” | `confirm`, `digest` | `{tone, message}` | doar proprietar; scrie copia, datele, jurnalul |
| „citește copia” | nimic | `{ok: true, backup, now}` sau `{ok: false, message}` | doar proprietar; nu scrie |
| „readu copia” | `confirm`, `backup` | `{tone, message}` | doar proprietar; scrie datele și jurnalul |
| „setează prima pagină” | `first` (`da` sau `nu`) | nimic (reîncarcă pagina) | scrie/șterge cookie-ul |

### 5.10 Parsarea intrărilor

`confirm` este valid numai ca text exact `da` (litere mici, fără spații); orice altceva, inclusiv lipsa, înseamnă „neconfirmat”. `digest` este luat ca text; lipsa lui este tot „neconfirmat”. `backup` este luat ca text și comparat exact cu id-ul copiei celei mai noi. `first` este valid numai ca text exact `da` pentru a activa cookie-ul; orice altă valoare îl dezactivează.

## 6. Integrări și cazuri limită

### 6.1 Integrări și medii

Modulul nu cheamă niciun serviciu extern și nu are timpuri de așteptare proprii. Folosește:

| Ce | Nume (variabile de mediu, API-uri ale browserului) | Rol aici |
|---|---|---|
| Poarta de parolă | `SCENA_PASSWORD`, `SCENA_SESSION_SECRET` | cine este proprietar; în producție, ambele sunt obligatorii (secretul cel puțin 16 caractere) |
| Locul datelor | `SCENA_STORE` (valoarea `supabase`), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE_ROW`, `SCENA_STORE_ACCESS_KEY`, `SCENA_DATA_DIR`, `SCENA_PERSIST`, `SCENA_JOURNAL_KEEP` | unde se țin datele și copiile (4.1.3); configurația pe jumătate (Supabase fără cheie) este o eroare, nu o revenire tăcută la fișier |
| Cookie | `scena_start` (4.1.4); cookie-urile porții `scena_acces` (parola) și `scena_rol` (rolurile) sunt ale [modulului 01](01-poarta-roluri-qr.md) | preferință și sesiune |
| API-urile browserului | `details` (blocuri pliate), formulare, formatul local de dată și oră al limbii | interfața |

Rezerve: dacă locul de stocare nu poate scrie copia, resetarea nu are loc (STA-22). Dacă Supabase este nedisponibil, citirile și acțiunile răspund cu eroarea stocului ([modulul 02](02-magazie-date.md)); modulul nu are propriul mesaj.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Proprietarul apasă „Pornește de la zero” și datele sunt deja curate | Se deschide lista cu „Datele sunt deja la starea de pornire: nu e nimic de șters.”, butonul „Am citit lista, mai departe” este dezactivat; nu se poate ajunge la a doua confirmare |
| Datele se schimbă între citirea listei și confirmarea finală (alt browser, o comandă nouă) | Resetarea nu se face; mesaj „Datele s-au schimbat de când ai citit lista. Citește-o din nou.”; nu se face nicio copie |
| Două resetări apăsate aproape deodată | A doua primește „Datele s-au schimbat de când ai citit lista. Citește-o din nou.” (amprenta nu se mai potrivește) sau, dacă datele sunt acum la pornire, nu are ce reseta |
| Organizatorul (rol) trimite direct cererea de resetare | Refuzat: „Doar proprietarul, cel care a intrat cu parola, poate face asta.”; nimic nu se schimbă, nicio copie |
| Pagina e deschisă de un rol (nu proprietar) printr-un panou pe altă pagină | În loc de butoane se vede propoziția „„Pornește de la zero” și „Adu înapoi” sunt doar pentru proprietar…” |
| Nu există nicio copie și proprietarul apasă „Adu înapoi” | Mesaj „Nu există nicio copie: se face una înainte de fiecare „Pornește de la zero”.”; nu se deschide dialogul |
| Există 3 copii și se face o a patra resetare | Se păstrează ultimele 3; cea mai veche dispare |
| Două copii în aceeași milisecundă | Primesc id-uri diferite (sufix `-<n>`); nu se calcă |
| Copia citită nu este cea mai nouă la confirmare | Readucerea nu se face; „Între timp s-a făcut o altă copie. Citește din nou ce se înlocuiește.” |
| Un fișier de copie este stricat sau nu are forma de instantaneu | Este ignorat la căutarea „celei mai noi copii” (se ia următoarea) |
| Resetare cu un eveniment pregătit, cu linkuri Bucla și cu un clip făcut | Toate dispar (rândurile `events` și `bucla` apar la „Se șterg”); pagina Studio arată „Niciun clip aprobat încă” |
| Nu există bilete (nu există seed de cumpărători) | Legăturile ghidului către bilete cad pe `/bilete`; pasul 4 pe `/consola/clipuri` dacă nu există campanie live |
| Campanie cu starea diferită de `live` | Pasul 4 folosește prima campanie `live`; dacă nu există, `/consola/clipuri` |
| Text de pas fără traducere în engleză | Se afișează textul românesc |
| Cookie `scena_start` cu altă valoare decât `start` | Tratat ca absent: după parolă se deschide magazinul |
| Cititor neautentificat cere `/start` | 307 spre `/parola?inapoi=%2Fstart`; după parolă ajunge pe `/start` (pagina cerută are prioritate asupra cookie-ului) |
| Resetul rulează în timp ce cineva se află pe Event Control | Datele se înlocuiesc; ecranele se reîncarcă din date la următoarea cerere (aspectul este declarat nevalid) |
| Stoc în memorie (teste) | Copiile se țin în memorie și dispar odată cu procesul |
| Jurnalul are intrări arhivate (stoc Supabase cu jurnal lung) | Lista nu poate fi „curată” (arhiva nu este goală), chiar dacă restul e la pornire |
| Limba EN | Toate textele din 3 au variantă EN; datele din copie se scriu cu `en-GB` |

### 6.3 Precizări

Precizările de mai jos câștigă în fața oricărei secțiuni anterioare.

**6.3.1 Separatorul din numele produselor.** În sursa publică, numele unor produse conțin un separator între părți: linia lungă (U+2014) sau linia medie (U+2013). Documentul nu poate tipări aceste caractere, deci în tabelul 4.4 ele sunt marcate cu `[U+2013]` sau `[U+2014]`. Builderul trebuie să folosească în aplicație exact caracterul indicat de marcaj. Testele se bazează pe `sku`, nu pe nume; ordinea sau forma separatorului nu afectează nicio verificare.

**6.3.2 Prefetch.** O sesiune de rol vede în meniurile ei legături spre `/` și `/start`; browserul le preîncarcă și poarta răspunde 403 la preîncărcare. Asta este corect și nu este o eroare de aplicație.

**6.3.3 Proprietarul fără parolă.** Când poarta e oprită (mediu local fără parolă), toate verificările de „proprietar” trec; pagina `/start` arată și cardul pentru telecomandă.

**6.3.4 „Schimbat” înseamnă diferit după mascare.** O înregistrare se consideră schimbată dacă forma ei canonică mascată diferă. O schimbare doar de moment (de exemplu o dată calculată din ceas) nu se vede.

**6.3.5 Ceasul listei.** Lista se calculează cu ora serverului din clipa citirii; datele relative la ceas (Frontrow, „avansul”) sunt masate de masca momentelor, deci un start proaspăt de mai târziu nu pare schimbat (test: la o diferență de 3 zile lista este goală).

**6.3.6 Ordinea rândurilor.** Rândurile listei apar în ordinea primei colecții cu diferență (STA-20), nu în ordinea din 4.1.1.

**6.3.7 Data copiei în dialog.** Se arată cu data și ora locale ale browserului, în formatul limbii (`ro-RO` sau `en-GB`); nu se arată cu fus fix.

**6.3.8 Cookie, nu server.** Preferința primei pagini nu se păstrează după ce cineva șterge cookie-urile; resetarea nu o atinge.

**6.3.9 Eticheta grupei Frontrow.** Toate etichetele grupelor sunt în dicționarul resetării, cu o excepție: cea a grupei `frontrow` este în dicționarul Frontrow (cheia ei este de același fel). Un test cere ca ea să existe, nevidă, în română și engleză. Rândul `frontrow` se afișează în dialogul 1 cu `data-group` egal cu `frontrow`.

**6.3.10 Cele 959 de posturi.** Conținutul complet al organigramei (titluri, responsabilități, escaladări) este definit de [06 Structura](06-structura-decizii.md). Pentru acest modul, ce contează este: cifrele din 4.12 și 4.17, identificatorii `DG`, `D2` la `D12`, `F47`, `F46`, `F49`..., id-urile `dep-<cod>`, regulile de completare a titularilor, angajatorilor și turelor. Dacă echipa nu are documentul de organigramă, poate genera posturi respectând cifrele pe niveluri și identificatorii folosiți de testele celorlalte module, dar atunci cifrele din 4.17 pentru `posts` devin ținta, nu o constantă garantată.

**6.3.11 Stocul din catalog.** Stocul „după seed” (4.4) este cel al unui start proaspăt: cele 6 bilete GA vândute scad stocul de la 500 la 494; cele 5 bilete de o zi de la 100 la 95. Stocul substituent (500) este marcat sintetic și ecranele nu îl prezintă ca stoc real.

**6.3.12 Clipurile simulate.** Cifrele de la 4.9 pentru clipuri și citiri sunt cele pe care le dă furnizorul simulat din modulul 32 pentru mânerele din 4.9. Orice alt generator trebuie să respecte: un cont cu mâner care se termină în `_boost` produce un salt brusc de vizualizări fără aprecieri (clipul este marcat), unul cu `_notag` produce un clip fără una dintre cele două etichete; clasamentul are cel puțin zece nume după prima citire; o citire nouă schimbă clasamentul.

**6.3.13 Fanul demo.** Înregistrarea `fan:demo` se creează cu `birth_year` gol și devine 1993 când aderă la campanie; testele nu depind de asta.

**6.3.14 Ghidul nu execută pașii.** Butoanele pe care ghidul le numește („Citește acum”, „Pornește lansarea”, „Mută”, „Încarcă exemplul”, „Publică”, „Adaugă”) sunt ale altor module; ghidul doar le descrie. Pașii „merg” pe datele de pornire (verificat de teste, secțiunea 7.2).

**6.3.15 Nu există a treia confirmare.** Două confirmări (lista, apoi „Ultima confirmare”) plus amprenta sunt toată protecția; nu se cere parolă din nou.

**6.3.16 Limba din dialoguri.** Dialogurile și mesajele urmează limba paginii; textele „(demo)” și numele propriilor premii din Frontrow sunt în română în date și se afișează așa în ambele limbi, cu excepția celor care au dicționar propriu în [26 Frontrow](26-frontrow-nucleu.md).

## 7. Criterii de acceptare

### 7.1 Grupul de teste „pagina de start pentru juriu”

- Dacă după parola corectă nu s-a cerut o pagină și nu există cookie, atunci proprietarul ajunge pe `/magazin`; cu cookie `scena_start` = `start`, la `/start`; cu orice altă valoare de cookie, la `/magazin`; cu o pagină cerută (de exemplu `/consola/bucla`), la ea, indiferent de cookie.
- Dacă o cale este `/start`, atunci nu este pe lista căilor libere ale porții și niciuna dintre sesiunile `client`, `artist`, `organizator`, `echipa`, `post` nu o poate deschide.
- Dacă se trimite formularul de parolă (în producție, cu parola de test), atunci fără pagină cerută răspunsul duce la `/magazin`, cu `inapoi=/consola/bucla` la `/consola/bucla`, iar cu cookie-ul `scena_start` = `start` la `/start`.
- Dacă se citește pagina `/start`, atunci are exact 7 legături directe, cu adresele `/magazin`, `/consola/evenimente/nou`, `/consola/poarta`, `/control?ecran=complet`, `/consola/studio/jackpot/montaj`, `/consola/bucla`, `/consola/frontrow`, în această ordine, și fiecare (fără parametrii) este adresa unui pas al turului.
- Dacă se citesc textele `start.*` în ambele limbi, atunci `start.p1`, `start.p2`, `start.p3` au fiecare o singură propoziție, nu există liniuță lungă sau medie, niciun superlativ, iar `start.col.real`, `start.col.model`, `start.col.demo` există; în engleză sunt „Real”, „Model”, „Demo data”.
- Dacă se citesc textele englezești `start.*`, atunci nu conțin diacritice românești, iar pagina folosește numărul pașilor turului și numărul de secunde pe pas ca să calculeze „<n>” și „<min>”.
- Dacă se citește pagina `/start`, atunci conține butonul turului, panoul de resetare, formularul preferinței primei pagini și tabelul cu `data-testid="start-table"`.
- Dacă există un cumpărător demo cu e-mailul `ioana.vasilescu@example.test`, atunci „un bilet de demo” duce la `/bilet/<codul lui, codificat>`; dacă se șterg toate biletele, atunci duce la `/bilete`.

### 7.2 Grupul de teste „ghidul de testare”

- Dacă se construiește ghidul pe datele de pornire, atunci are 12 pași numerotați 1 până la 12, cu titlurile din 3.1.2 în ordine, fiecare adresă începe cu „/”, fiecare „ce vezi” are peste 20 de caractere, și exact 4 adrese sunt adrese de bilet.
- Dacă se caută în textele celor 12 pași, atunci nu există niciunul dintre cuvintele tehnice din STA-07 și nicio liniuță lungă sau medie.
- Dacă datele se resetează, atunci toate adresele de bilet ale ghidului duc la bilete care există în magazie, iar adresa pasului 4 este `/campanii/campaign%3Abeach-please-2027-clipuri`.
- Dacă se rulează pașii pe datele de pornire, atunci: la întrebarea „Care este soldul brățării mele?” pe biletul Ioanei răspunsul nu este trimis unui om și conține „sursa:”; la „Cât costă taxa de check-in?” este trimis unui om; Ioana are cel puțin o ofertă; clasamentul campaniei se schimbă după o citire („Citește acum”) reușită; biletul Sarei nu are ofertă de cazare cât timp regulile `age` diferă, și are după ce regula `age` a campaniei primește valoarea celei a festivalului.
- Dacă se cere ordinea scenariilor pentru prezentare, atunci sunt 19, numerotate 1 până la 19; primele 7 titluri sunt cele din STA-08; cele de la 8 la 15 încep cu „Procedura: ”; al 16-lea este „Sectorul din fața scenei mari se aglomerează”, al 17-lea „De la scanare la clip aprobat”; fiecare rezumat are peste 40 de caractere și fiecare legătură este `/regie/perete?scenariu=<id>`, cu id-urile catalogului în ordine.

### 7.3 Grupul de teste „aducerea datelor la pornire”

- Dacă după o cumpărare, o întrebare, o regulă schimbată și o lansare pornită se aduc datele la pornire, atunci mărimile tuturor colecțiilor sunt cele de la start, jurnalul are la fel de multe intrări ca la un start proaspăt, lansarea nu mai este activă, semnalele „Ce arde azi” au aceleași titluri, contoarele zilei sunt egale, regula `age` a campaniei are din nou valoarea „18”, cuponul `ANDRU27` aparține din nou lui `fan:demo` și noul cumpărător a dispărut.
- Dacă aducerea la pornire se face de două ori la rând, atunci mărimile colecțiilor rămân aceleași (nimic nu se dublează).

### 7.4 Grupul de teste „reset: ce spune și ce face”

- Dacă se construiesc două stocuri proaspete la același moment, atunci au aceeași stare după mascare (valorile și legăturile, nu id-urile trase la întâmplare).
- Dacă se schimbă o valoare reală (valoarea unei reguli, sau se adaugă un cupon), atunci starea se schimbă; după ce se pune la loc, starea redevine egală.
- Dacă un stoc proaspăt este privit la un moment cu 3 zile mai târziu, atunci lista este goală și `clean` este adevărat.
- Dacă se numără colecțiile din grupe, atunci fiecare colecție a magaziei apare în exact o grupă și nicio colecție din grupe nu lipsește din magazie.
- Dacă, după o sesiune încărcată (cumpărare, întrebare, regulă schimbată, lansare, un eveniment pregătit, o deschidere și un link Bucla), se citește lista, atunci `clean` este fals; grupa `events` are 1 de șters; grupa `bucla` are 2 de șters; grupa `orders` are de șters mai mult de 0; grupa `support` are de șters și de readus cel puțin 1 (regula schimbată pleacă, cea originală revine); nu apare grupa `other`; jurnalul de acum are mai multe intrări decât cel de la start.
- Dacă după aducerea la pornire se compară magazia cu un stoc proaspăt, atunci toate colecțiile și jurnalul sunt identice după mascare, iar `evenimente`, `bucla_links`, `bucla_opens`, `bucla_perks` sunt goale.
- Dacă se cere resetarea cu amprentă lipsă, atunci răspunsul este neconfirmat; cu o amprentă veche (datele s-au schimbat după citirea listei), lista_veche și nu se schimbă nimic; cu amprenta curentă, resetarea reușește, magazia coincide colecție cu colecție cu un start proaspăt, jurnalul este cel proaspăt plus o linie, ultima fiind `demo.reset` cu actorul dat, iar o nouă citire a listei imediat după dă listă goală și `clean` adevărat.

### 7.5 Grupul de teste „date demo” (cumpărători)

- Dacă se pornesc cumpărătorii demo pe un magazin cu catalog, atunci se adaugă 3 cumpărători, 3 comenzi (toate cu e-mail `@example.test` și marcate sintetice), cantitățile sunt 1, 4 și 1, comanda de 4 poartă `coupon_owner` = `fan:demo`, sunt 6 bilete (toate sintetice), planul de rate al cumpărătorului cu rate are 8 rate, 1 plătită, totalul egal cu totalul comenzii, la 2026-11-26 Ioana nu are plan, exact un bilet are brățara `DEMO-0001`, și există 3 evenimente `order.placed`.
- Dacă se pornesc a doua oară, atunci se adaugă 0 și nimic nu se schimbă (comenzi, bilete, planuri, jurnal).
- Dacă lipsește catalogul, atunci se adaugă 0 și nu există nicio comandă.

### 7.6 Grupul de teste „Pornește de la zero și Adu înapoi: doar proprietarul”

- Dacă cititorul este client, artist, organizator, echipă, post sau fără sesiune, atunci citirea listei, resetarea, citirea copiei și readucerea sunt refuzate cu „Doar proprietarul…”, nu se șterge un cod pus de test, și nu există nicio copie.
- Dacă proprietarul citește lista și resetează cu amprenta ei, atunci rezultatul este „ok”, un cod pus înainte (`SCENA77`) dispare, jurnalul are o linie `demo.reset` cu actorul `owner`, există exact o copie și autorul ei este `owner`; citirea copiei arată id-ul acelei copii; readucerea fără confirmare sau pentru altă copie dă eroare și nu schimbă nimic; readucerea corectă dă „ok”, codul reapare și jurnalul are o linie `demo.restore` cu actorul `owner` și `backup_id` egal cu al copiei.
- Dacă datele se schimbă după citirea listei și apoi se cere resetarea, atunci rezultatul este eroare, schimbarea rămâne și nu s-a făcut nicio copie nouă.

### 7.7 Grupul de teste „copii de siguranță” (în memorie, pe fișiere, în Supabase)

- Dacă se fac 5 copii, atunci rămân ultimele 3, cea mai nouă prima, fiecare cu `by` = `owner`, `reason` = `reset`, `records` mai mare ca 0; cea mai nouă este un instantaneu valid și ține cuponul adăugat al cincilea.
- Dacă două copii se fac în aceeași milisecundă, atunci au id-uri diferite și ambele există.
- Dacă nu s-a făcut nicio copie, atunci „cea mai nouă” este absentă.
- Dacă copiile se țin în Supabase, atunci rândul `stage` și rândul `jury` au fiecare copiile lui, iar copiile nu ating rândul datelor.
- Dacă se face copia, se resetează și se readuce, atunci cuponul dinainte revine și comutatorul pus (`voice_off`) rămâne activ; dacă lista a fost citită înainte să se adauge un cod, resetarea cu acea listă nu face nimic și dă lista_veche.

### 7.8 Grupul de teste „modelul calm, pagina /start”

- Dacă se citește pagina `/start`, atunci introducerea este o frază cu „Despre această pagină” pliat, cu identificatorii `start-ways`, `start-control`, `start-remote`, `start-stage`, `start-table`, `start-reset`, `start-skip` și `start-links`, cu un singur buton primar al turului, cu tabelul pliat și fără alt buton primar.

### 7.9 Scenariul de browser 13 „Resetarea demo-ului”

- Dacă proprietarul apasă „Pornește de la zero” pe `/start`, atunci se deschide un dialog cu „Ce șterge și ce păstrează „Pornește de la zero”” și lista `reset-list` este vizibilă; „Nu, las-o așa” îl închide fără mesaj în `reset-result`, iar clipul făcut înainte există încă pe `/consola/studio`.
- Dacă proprietarul apasă „Am citit lista, mai departe”, atunci apare „Ultima confirmare” cu textul „Înainte de ștergere se face o copie…”; „Da, pornește de la zero” dă în `reset-result` exact „Gata. Datele au revenit la cele de la început. S-a păstrat o copie a celor de dinainte („Adu înapoi” o readuce) și s-a scris o linie în jurnal.” (în cel mult 60 de secunde).
- Dacă se verifică după resetare, atunci Studio arată „Niciun clip aprobat încă”, „Niciun clip nu așteaptă aprobarea.” și „Niciun artist nu are modelul gata.”; Oameni arată „Încă nu ai adus pe nimeni.”; lista de evenimente nu conține „Festival E2E Test”; Bucla arată „Încă nu s-a deschis niciun link.”; iar o nouă citire a listei arată `reset-clean`.
- Dacă se rulează turul pe date proaspete, atunci pașii cu stare goală (8, 9 și 10 ai turului) spun cinstit că nu e nimic de arătat, iar pasul Frontrow arată corpul lui (nu fraza goală) cu exact 2 rânduri `queue-item` în coadă și cardul turului dispare după ultimul pas.

### 7.10 Scenarii de browser care ating `/start` (verificări din alte scenarii)

- Dacă se introduce o parolă greșită, atunci se ajunge la `/parola?eroare=1` cu mesajul „Parola nu este cea bună.”, iar `/start` trimite înapoi la `/parola` (scenariul 01).
- Dacă se introduce parola corectă, atunci se ajunge pe `/magazin`; limba aleasă pe `/start` (titlul „De aici începe prezentarea” / „Start the presentation here”) se păstrează la reîncărcare și pe alte pagini (scenariul 01).
- Dacă o sesiune de client cere `/start`, atunci primește 403; fără nicio sesiune, 307 spre `/parola`; proprietarul nu este blocat (scenariul 14); pagina „nu există” are legătura „acasă” spre `/start`.
- Dacă proprietarul apasă pe `start-link-frontrow`, atunci ajunge la `/consola/frontrow` și vede legătura „Rezultate” / Results, în ambele limbi (scenariul 20).
- Dacă o altă sesiune de proprietar deschide `/start`, atunci `start-remote` duce la `/telecomanda` și `start-stage` la `/prezentare/ecran` (scenariul 34).
- Dacă proprietarul intră din meniul de intrare al magazinului prin „Organizator”, atunci ajunge pe `/start` și vede `data-testid="start"`; o sesiune de client vede aceeași legătură ca `/parola?inapoi=%2Fstart` și primește 403 pe `/start`, `/control`, `/consola` (scenariul 39).
- Dacă proprietarul intră cu parola, apasă „Intră în cont” și „Organizator”, atunci ajunge pe `/start` și vede butonul „Prezentare în 5 minute” (scenariul 29).

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul 04 al aplicației Cue Drop („Start, ghid de testare și „Pornește de la zero””), exact după fișierul „Modulul 04”. Aplicația are deja poarta cu parolă și roluri (modulul 01) și magazia de date cu jurnal de evenimente (modulul 02); cadrul aplicației, limba RO/EN și turul ghidat sunt ale modulului 03. Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele demo, pe faze** (secțiunile 4.2 până la 4.17): catalogul de 26 de produse plus produsul de o zi, cupoanele, fanul demo, cele trei documente și cele 26 de reguli, cumpărătorii demo cu comenzile, biletele și planul de rate, campania de clipuri, beneficiile, „Programul de test”, programul real de 134 de seturi, structura (12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi, 48 de locuri, 8 proceduri), firmele cu contractele, facturile și bugetele, conversațiile și predările, Frontrow. Fiecare fază se sare singură când datele ei există (STA-29) și verifică totalurile din 4.17. Folosește ancorele de timp din 4.3. Dacă un modul de care depinde o fază nu este încă construit, faza respectivă poate fi omisă, iar totalurile ei se scot din verificare.
> 2. **Gruparea colecțiilor și amprenta** (4.1.1, 4.1.2, 5.7): grupele resetării, forma canonică, mascarea, compararea multiset, `clean`, amprenta FNV-1a în baza 36.
> 3. **Copia de siguranță** (4.1.3): trei copii, cea mai nouă prima, în memorie, pe fișiere și (dacă ai Supabase) în rânduri separate.
> 4. **Acțiunile de server** (5.4, 5.5, 5.9, 5.10): citirea listei, resetarea, citirea copiei, readucerea, cu verificările în ordinea din tabele, cu textele exacte RO și EN și cu verificarea de proprietar înaintea oricărei alte acțiuni (STA-17). Scrie în jurnal `demo.reset` și `demo.restore` (4.18). Invalidează aspectul după fiecare (STA-36).
> 5. **Ghidul `/`** (3.1, 5.2): cei 12 pași cu legăturile citite din date (STA-05) și traducerea prin potrivire exactă (STA-06), blocul „Ce este simulat și ce nu”, lista celor 19 scenarii, secțiunea de resetare.
> 6. **Pagina `/start`** (3.2, 5.3): introducerea, cele trei drumuri de intrare (al treilea doar pentru proprietar), cele 7 legături, tabelul real/model/demo, secțiunea de resetare, preferința primei pagini (5.6, 4.1.4), cu `data-testid` exact ca în tabele.
> 7. **Dialogurile și panoul** (3.3, 3.4, 3.5): lista cu grupele din 4.1.1, „Ultima confirmare”, „Adu înapoi”, starea „fără drept”, stările de încărcare, tastatura (3.6).
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nu inventa texte de interfață (folosește-le pe cele din fișier, în română și engleză); nu pune niciun număr în pagini care nu vine din date sau din acest fișier (STA-33); nu șterge nimic fără copie și fără amprenta listei citite (STA-18, STA-22); nu lăsa pe nimeni în afară de proprietar să reseteze sau să readucă, nici dacă pagina arată butoanele (STA-17); nu atinge comutatoarele din Regie și jetoanele de predare folosite (STA-24); nu folosi liniuță lungă sau medie în texte, nu folosi litere s și t cu cedilă în română (doar cu virgulă dedesubt). Fără sesiune, toate rutele cer parola; în mediu local fără parolă, cititorul este proprietar.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din 4.3 până la 4.17 și formele din 4.18. Modulul e gata când toate trec, iar scenariul de browser 7.9 merge în browser.

## 9. Prioritate la demo

**Obligatoriu.** Este punctul de intrare al demonstrației (ghidul și `/start`) și butonul de siguranță dintre două demonstrații („Pornește de la zero” cu două confirmări și cu copie). Fără el, orice demonstrație lasă date murdare pentru următoarea. În plus, secțiunea 4 este setul de date pe care le folosesc testele tuturor celorlalte module.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu) | pagina `/start` cu introducerea, cele trei drumuri de intrare, cele șapte legături și butonul turului; „Pornește de la zero” cu lista, amprenta, două confirmări, copie în memorie și linia `demo.reset`; doar proprietarul (STA-17); seed de bază: catalogul, cupoanele, cumpărătorii demo cu bilete și planul de rate, cele două regulamente inventate | 4 ore |
| Bun (important) | ghidul `/` cu cei 12 pași și traducerea lor, „Ce este simulat și ce nu”, lista de scenarii; „Adu înapoi” și copiile pe fișiere sau Supabase (ultimele 3); preferința primei pagini; seed: campania de clipuri, Programul de test, programul real de 134 de seturi, Frontrow; grupele complete din 4.1.1 | plus 3 ore |
| Complet (bonus) | seed complet cu structura de 959 de posturi, firmele cu 51 de contracte și 150 de facturi, cele 23 de conversații și 15 predări; tabelul real/model/demo; comparația cu totaluri verificate pe toate colecțiile; teste de browser pentru scenariile 13, 14, 20, 34, 39 | plus 4 ore |
