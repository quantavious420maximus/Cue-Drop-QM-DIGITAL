# Modulul 36: Prezentare pe ecrane (slide-uri)

Prioritate la demo: **important**. Depinde de: [02 Magazia de date](02-magazie-date.md), [08 Event Control](08-event-control.md). Folosește și: [01 Poarta și rolurile](01-poarta-roluri-qr.md), [03 Cadrul aplicației](03-cadru-limba-tur.md), [04 Start și reset](04-start-reset.md), [10 QM](10-qm.md), [34 Telecomanda](34-telecomanda.md), [35 Mesajul artistului](35-mesaj-artist.md), [07 Harta 3D](07-harta-3d.md), [37 Regie și scenarii](37-regie-scenarii.md).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: acest modul este „ecranul mare din sală”. Are trei lucruri legate între ele: (a) scenariul prezentării, adică lista celor 20 de pași și starea unică „unde e prezentarea”, scrisă doar de telefonul proprietarului; (b) laptopul de pe scenă, care urmărește acea stare și merge singur la pagina potrivită, plus cele șase slide-uri pe tot ecranul; (c) ruta `/api/prezentare` prin care laptopul citește starea și confirmă ce a aplicat. Telefonul însuși (butoanele, prompterul, hartă, vocea) este [modulul 34](34-telecomanda.md); aici este tot ce ține de stare, scenariu, ecranul de scenă și slide-uri. Secțiunea 5 conține regulile și algoritmii, secțiunea 7 conține testele ca propoziții. Acolo unde un text mai vechi (o notă din dicționar, un README) spune altceva decât codul, cu 18 pași în loc de 20 de exemplu, câștigă codul și testele, iar diferența este notată în secțiunea 6.3.

## 1. Scop

Modulul face ca proprietarul să poată conduce de pe telefon o prezentare în fața unui juriu, iar laptopul din sală să arate, singur, exact ce trebuie, fără ca cineva să atingă laptopul.

1. **Scenariul**: o listă fixă de 20 de pași în 7 mișcări, fiecare cu titlu, una sau două propoziții de spus, o indicație de scenă (când există), pagina pe care o deschide laptopul și butoanele pe care le arată telefonul. Există o versiune scurtă (10 din cei 20 de pași) și una întreagă.
2. **Starea prezentării**: o singură înregistrare („unde e prezentarea”) cu pasul curent, adresa pe care trebuie să o arate laptopul, lungimea aleasă, ultima propoziție trimisă lui QM, ultima comandă pentru harta 3D, numele clientului demo și o numărătoare de schimbări. Se schimbă doar prin apăsări ale telefonului proprietarului; citirea nu scrie niciodată.
3. **Ecranul de scenă**: un browser (laptopul) se marchează o dată ca „ecran de scenă” pe pagina `/prezentare/ecran`; de atunci întreabă la fiecare 700 ms unde e prezentarea, merge la pagina nouă când e o noutate, confirmă serverului ce a aplicat, predă lui QM propoziția trimisă de telefon și predă hărții comenzile primite.
4. **Slide-urile**: șase pagini pe tot ecranul (`/prezentare/s/<slide>`), fiecare cu o singură idee în text mare, pe fundal închis.
5. **Rutele API**: `GET /api/prezentare` (starea), `POST /api/prezentare` (confirmarea ecranului), `GET /api/prezentare/fapte` (ce arată telefonul la pașii mesajului artistului).
6. **Bucla pitch-ului**: cele patru momente (Miza, Întrebarea, Falsa pistă, Reagățarea) afișate ca bară subțire jos pe ecranul de scenă și ca titlu mare când prezentarea intră într-un moment nou.
7. **Jurnalul**: fiecare apăsare care schimbă ceva scrie o linie `prezentare.*` cu o etichetă în cuvinte; nu produce notificări.

### Non-scopuri

- Nu este un editor de slide-uri: cele șase slide-uri și cei 20 de pași sunt date fixe, nu se creează și nu se modifică din interfață.
- Nu are control de la tastatură pe slide-uri sau pe ecranul de scenă. Slide-urile nu răspund la săgeți, spațiu sau alte taste; singurul control este telefonul. (Chipul de pe ecranul de scenă și butoanele paginii `/prezentare/ecran` se pot folosi cu tastatura ca orice buton.)
- Nu include telefonul: butoanele „Înainte” și „Înapoi”, lista pașilor, prompterul, harta 3D, vocea către QM, selfie-ul și acțiunile pașilor sunt în [modulul 34](34-telecomanda.md). Acest modul definește doar ce primesc și ce scriu ele (comenzile din secțiunea 5.3).
- Nu include ecranul de raport instantaneu de la locul incidentului și nici Event Control: sunt pagini ale [modulului 08](08-event-control.md) și [37](37-regie-scenarii.md). Aici apare doar adresa lor, ca adresă permisă pentru ecranul de scenă.
- Nu este deschis niciunui rol în afară de proprietar: nici organizatorului, nici clientului, artistului, echipei sau postului.
- Nu transmite în timp real prin conexiune permanentă: mecanismul este interogare periodică, intenționat (secțiunea 6.3).
- Nu salvează nimic în afara colecției `prezentare` și a jurnalului; marcajul „acest browser este ecran de scenă” stă numai în browser.

## 2. Cine îl folosește

Detalii de acces în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în regula POA-42 din [modulul 01](01-poarta-roluri-qr.md).

| Rol | Acces | Ce vede/face | Limite |
|---|---|---|---|
| Proprietar (sesiunea parolei) | toate: `/prezentare/ecran`, `/prezentare/s/<slide>`, `GET`/`POST /api/prezentare`, `GET /api/prezentare/fapte` | pe laptop marchează browserul ca ecran de scenă, vede slide-urile; pe telefon (modulul 34) conduce prezentarea | este singurul rol |
| Organizator | niciun acces | poarta răspunde 403 la pagini și 401 la rutele API; dacă o pagină ajunge totuși la pagină, „pagina nu există” (404) | codul organizatorului se arată pe un proiector: nu trebuie să poată muta ecranul |
| Client, artist, echipă, post | niciun acces | la fel ca organizatorul | |
| Fără sesiune | niciun acces | pagina redirecționează la `/parola?inapoi=<calea cerută>`; rutele API răspund 401 | |

Regula de bază: oricine ține telecomanda mută ecranul pe care se uită toată sala, deci doar sesiunea parolei poate.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (7), capturate din aplicația de referință:

- [/prezentare/ecran · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=89-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/cererea · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=95-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/cinci · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=92-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/fraza · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=91-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/roata · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=94-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/seara · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=90-2) · 1440x900 · pagina 10 Public și altele
- [/prezentare/s/stratul · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=93-2) · 1440x900 · pagina 10 Public și altele
<!-- figma-end -->

Culorile, fonturile și jetoanele de mișcare sunt cele din [../03-design.md](../03-design.md). Slide-urile folosesc fundalul închis al scării de gri (cel mai închis ton), textul alb-gri deschis, accentul albastru-cer și un text secundar cu 66% opacitate. Nu folosesc roșul de urgență (nimic aici nu e urgent). Titlurile paginilor sunt de forma „<titlu> · Cue Drop”: „Ecranul de scenă · Cue Drop” (EN: „The stage screen · Cue Drop”) și „Prezentare · Cue Drop” (EN: „Pitch · Cue Drop”).

### 3.0 Unde apare ceva peste alte pagini

Pe orice pagină a aplicației, într-un browser marcat ca ecran de scenă, apar două straturi suplimentare, montate o singură dată în aspectul comun al aplicației: chipul de stare (3.4) și bucla (3.5). Într-un browser nemarcat nu apare nimic și nu se face nicio cerere. Antetul site-ului nu se desenează pe `/prezentare/s/<slide>` (slide-ul ocupă tot ecranul); se desenează pe `/prezentare/ecran`. Nota „demo” de jos rămâne vizibilă pe ambele.

### 3.1 `/prezentare/ecran`: „Ecranul de scenă” (unde un browser devine ecran de scenă)

Scop: laptopul de pe scenă se deschide aici o dată, proprietarul apasă un buton, apoi pagina nu se mai folosește. Pagină îngustă (lățime „narrow” din design), `data-testid="stage-page"` pe conținut.

De sus în jos:

1. Titlul paginii: RO „Ecranul de scenă”, EN „The stage screen”. Sub el, subtitlul: RO „Laptopul de pe scenă arată singur ce apeși pe telefon.”, EN „The laptop on stage shows by itself what you press on the phone.”
2. Cardul cu instrucțiuni: listă numerotată cu trei puncte.
   - RO 1: „Deschide această pagină pe laptopul care se vede în sală și apasă butonul de mai jos.” / EN: „Open this page on the laptop the room sees and press the button below.”
   - RO 2: „Pe telefon, deschide Telecomanda. Fiecare apăsare ajunge aici în cam o secundă.” / EN: „On the phone, open the Remote. Every press arrives here in about a second.”
   - RO 3: „Ecranul rămâne al tău: poți da clic oriunde. La următoarea apăsare pe telefon, urmează din nou.” / EN: „The screen stays yours: you may click anywhere. At the next press on the phone it follows again.”
3. În același card, comutatorul (`data-testid="stage-setup"`, cu atributul `data-on` egal cu `true` sau `false`):
   - un rând cu rol „status” care conține o etichetă rotunjită: când browserul nu e marcat, RO „Acest ecran nu urmează telecomanda.” / EN „This screen does not follow the remote.” (ton neutru); când e marcat, RO „Acest ecran urmează telecomanda.” / EN „This screen follows the remote.” (ton „ok”, verde);
   - dedesubt, un singur buton mare: când nu e marcat, „Acest ecran urmează telecomanda” / „This screen follows the remote” (buton principal, `data-testid="stage-enable"`); când e marcat, „Oprește urmărirea” / „Stop following” (buton secundar, `data-testid="stage-disable"`).
4. Al doilea card: codul QR și linkul. Pe ecrane de 640 px sau mai late, două coloane (codul în stânga, textul în dreapta); pe ecrane mai înguste, una sub alta.
   - Codul QR (desenat pe server ca imagine vectorială, cu fundal alb și chenar subțire, lățime 9,5 rem) codifică doar adresa telecomenzii: `<protocol>://<gazdă>/telecomanda`. Gazda este antetul de gazdă transmis de proxy, altfel antetul de gazdă al cererii, altfel `localhost:3000`; protocolul este antetul de protocol transmis de proxy, altfel `http` când gazda începe cu `localhost`, altfel `https`. Nu conține parolă și nu conține starea: telefonul cere parola o dată. Elementul are rol „img” și text alternativ egal cu textul de sub el.
   - Text: RO „Cod QR către Telecomandă, pentru telefonul tău. Telefonul cere parola o dată.” / EN „QR code to the Remote, for your phone. The phone asks for the password once.”
   - Link: RO „Deschide Telecomanda” / EN „Open the Remote”, către `/telecomanda`, fără preîncărcare (`data-testid="stage-remote-link"`).

Acțiuni: butonul „Acest ecran urmează telecomanda” marchează browserul (3.3 și 5.4); „Oprește urmărirea” îl demarchează. Marcarea se vede imediat (fără reîncărcare): eticheta, butonul și chipul se schimbă.

Stări:
- **Încărcare**: cât se citește sesiunea, un schelet de pagină cu rol „status” și textul de încărcare comun al aplicației (3 rânduri).
- **Fără drept**: oricine nu e proprietar vede „pagina nu există” (404 al aplicației, limba cookie-ului); prin poartă, un rol primește 403 și cine nu e intrat este trimis la `/parola?inapoi=%2Fprezentare%2Fecran`.
- **Gol/eroare**: nu există (pagina nu citește date din magazie în afară de verificarea accesului).
- **Telefon (sub 768 px)**: pagina curge pe o coloană; nu există un aspect special.

### 3.2 `/prezentare/s/<slide>`: cele șase slide-uri

Valori valide pentru `<slide>`: `seara`, `fraza`, `cinci`, `stratul`, `roata`, `cererea`. Orice altă valoare (deși proprietarul e intrat) dă „pagina nu există” (404). Verificarea accesului se face înainte de verificarea numelui slide-ului, deci un neproprietar nu află care nume există.

Cadrul comun (toate slide-urile):
- Un singur element principal pe tot ecranul, `data-testid="pitch-slide"`, cu atributul `data-slide` egal cu numele slide-ului și eticheta de accesibilitate „Slide: {titlu}” în ambele limbi, unde {titlu} este titlul pasului cu același nume, în limba curentă: `seara` „Seara grea” / „The hard evening”; `fraza` „O frază” / „One sentence”; `cinci` „Ce am construit” / „What we built”; `stratul` „Stratul” / „The layer”; `roata` „Roata” / „The flywheel”; `cererea` „Fraza și cererea” / „The sentence and the ask”.
- Fundal: cel mai închis ton; culoarea textului alb-gri deschis; textul secundar 66% opacitate; accent albastru-cer; fontul de afișare din design.
- Înălțime minimă: tot ecranul vizibil fără bara notei „demo” (100 dvh minus înălțimea notei). Spațiu interior între 1,5 rem și 5 rem sus/jos și între 1,25 rem și 8 rem pe laterale (crește cu lățimea ecranului). Conținutul stă centrat, cu lățime maximă 78 rem și un gol între blocuri între 1,25 rem și 3,25 rem.
- Nu există butoane, linkuri sau câmpuri: nimic nu așteaptă un clic.
- **Încărcare**: cât se verifică accesul, elementul principal gol, cu `aria-busy` adevărat și același fundal închis.
- **Mișcare**: liniile care „sosesc una după alta” (slide-urile `seara` și `cinci`, arcurile roții) fac asta doar din stil, doar când utilizatorul nu a cerut mișcare redusă; cu mișcare redusă ele sunt pur și simplu acolo de la început. Intrarea este opacitate de la 0 la 1 și o ridicare de 0,35 em; valorile duratelor sunt jetoanele de mișcare din [../03-design.md](../03-design.md).
- **Fără drept**: ca la 3.1.

Mărimile de text sunt „fluide”: minim, valoare în funcție de lățimea ferestrei, maxim (în rem, respectiv procente din lățime).

#### 3.2.1 `seara`: „Seara grea” (pasul 1)

| Element (sus în jos) | RO | EN | Mărime text |
|---|---|---|---|
| Ora (rând mare) | „21:45, joi” | „21:45, Thursday” | min 3 rem, 10,5% din lățime, max 10 rem; greutate 700; cifre de aceeași lățime |
| Linia 1 (listă cu bulină albastră) | „O coadă de 2000 de oameni la o poartă” | „A queue of 2000 people at one gate” | min 1,35 rem, 3,5%, max 3,5 rem; greutate 600 |
| Linia 2 | „Un bar aproape gol” | „A bar that is almost empty” | la fel |
| Linia 3 | „Un scandal în mulțime” | „A fight in the crowd” | la fel |
| Nota de subsol (text secundar) | „O seară imaginată, pentru prezentare.” | „An imagined evening, for the pitch.” | min 0,8 rem, 1,05%, max 1,05 rem |

Liniile sosesc una după alta (cu mișcare permisă): fiecare cu o întârziere de două durate „move” plus trei durate „move” pe rând. Bulina este un cerc albastru de 0,36 em.

#### 3.2.2 `fraza`: „O frază” (pasul 2)

| Element | RO | EN | Mărime |
|---|---|---|---|
| Numele produsului (`data-testid="pitch-product"`), albastru-cer | „Cue Drop” | „Cue Drop” | min 1,4 rem, 2,6%, max 2,6 rem; greutate 700 |
| Fraza, linia 1 | „Platforma voastră vinde biletul.” | „Your platform sells the ticket.” | min 2 rem, 5,9%, max 5,9 rem; greutate 700; înălțime de rând 1,06; text echilibrat |
| Fraza, linia 2 (albastru-cer, pe rând nou, cu un gol de 0,22 em) | „Noi avem grijă de tot ce se întâmplă după.” | „We take care of everything that happens after.” | la fel |

Numele produsului vine dintr-o singură cheie de dicționar, „Cue Drop” în ambele limbi: redenumirea produsului pentru prezentare este schimbarea acelei linii. Nicio altă propoziție a modulului nu scrie numele produsului.

#### 3.2.3 `cinci`: „Ce am construit” (pasul 3)

Mai întâi un rând de supratitlu cu majuscule și spațiere între litere: RO „Construit în hackathon”, EN „Built in the hackathon” (min 0,95 rem, 1,5%, max 1,5 rem; text secundar). Apoi o listă de cinci rânduri foarte mari (min 2,1 rem, 7,4%, max 7,4 rem; greutate 700), alternând culoarea: rândurile 1, 3, 5 în culoarea textului, rândurile 2 și 4 în albastru-cer.

| Nr | RO | EN |
|---|---|---|
| 1 | „Control” | „Control” |
| 2 | „Organizare” | „Organisation” |
| 3 | „Artiști” | „Artists” |
| 4 | „Fani” | „Fans” |
| 5 | „Integrare” | „Integration” |

Rândurile sosesc eșalonat (cu mișcare permisă): întârziere de o durată „fast” plus de trei ori pasul de eșalonare pe rând.

#### 3.2.4 `stratul`: „Stratul” (pasul 9)

Supratitlu: RO „Un strat peste ticketing”, EN „A layer on top of ticketing”. Apoi trei blocuri:

1. Blocul de sus (fundal albastru-cer cu 14% opacitate, contur interior albastru-cer de 2 px, colțuri rotunjite 1 la 1,75 rem). Titlu: numele produsului în albastru-cer (`data-testid="pitch-product"`), apoi „ · ” și textul RO „Tot ce se întâmplă după bilet” / EN „Everything that happens after the ticket”. Dedesubt, patru plăci albastre cu text pe fond de brand, pe un rând de patru coloane (pe ecrane sub 640 px, două coloane): RO „Oameni”, „Contracte”, „Logistică”, „Siguranță”; EN „People”, „Contracts”, „Logistics”, „Safety” (text min 0,95 rem, 2,1%, max 2,1 rem; centrat; greutate 700).
2. Rândul de legătură, centrat, cu o săgeată în sus desenată (linie albastră-cer) înaintea textului: RO „Evenimentul înscris ajunge aici” / EN „The registered event arrives here” (min 0,9 rem, 1,5%, max 1,5 rem; text secundar; greutate 600).
3. Blocul de jos (fundal alb-gri cu 7% opacitate, contur interior de 1 px cu 28% opacitate). Titlu: RO „Platforma voastră de bilete” / EN „Your ticketing platform”. Notă (text secundar): RO „Vinde biletul. Rămâne neschimbată.” / EN „It sells the ticket. It stays as it is.”

#### 3.2.5 `roata`: „Roata” (pasul 14)

Supratitlu: RO „Roata”, EN „The flywheel”. Apoi roata, centrată, ca pătrat cu latura cea mai mică dintre lățimea disponibilă, 100 dvh minus nota „demo” minus 16 rem, și 46 rem (minim 16 rem).

- Desenul (imagine vectorială cu zonă de 500 pe 500, rol „img”, text alternativ RO „O roată cu patru săgeți: material, clip, postare, bilet nou, și din nou material.” / EN „A wheel with four arrows: material, clip, post, new ticket, and material again.”): cerc imaginar de rază 150 cu centrul în (250, 250); patru stații la unghiurile -90, 0, 90 și 180 de grade (sus, dreapta, jos, stânga), fiecare un cerc cu rază 34, umplere în culoarea fundalului, contur albastru-cer de grosime 5, cu cifra stației (1, 2, 3, 4) în centru, text alb-gri de 30 de unități, greutate 700; patru arce în sensul acelor de ceasornic, fiecare de la 24 de grade după o stație până la 27 de grade înaintea următoarei (adică arc de 39 de grade), linie albastră-cer de grosime 6 cu capete rotunjite și vârf de săgeată la sfârșit. Arcele apar pe rând (cu mișcare permisă): fiecare cu întârziere de o durată „sheet” plus de câte o durată „base” pe numărul arcului, în fundal progresiv de la 0 la 1.
- Cuvintele stațiilor (listă numerotată, text real lângă desen, nu în imagine; min 1,2 rem, 2,9%, max 2,9 rem; greutate 700; fără rupere de rând): sus „Material” / „Material”; dreapta „Clip” / „Clip”; jos „Postare” / „Post”; stânga „Bilet nou” / „New ticket”. Cuvântul de sus este centrat deasupra cercului (ridicat cu 30% din înălțimea lui), cel de jos centrat sub cerc, cel din dreapta lipit de marginea dreaptă cu un spațiu de 1 em, cel din stânga lipit de marginea stângă.
- Textul din centrul roții (lățime 46% din roată, centrat, text secundar, min 0,85 rem, 1,55%, max 1,55 rem; greutate 600): RO „Fanii vând următoarele bilete” / EN „Fans sell the next tickets”.

#### 3.2.6 `cererea`: „Fraza și cererea” (pasul 20)

| Element | RO | EN |
|---|---|---|
| Fraza, linia 1 (aceeași ca la `fraza`) | „Platforma voastră vinde biletul.” | „Your platform sells the ticket.” |
| Fraza, linia 2 (albastru-cer) | „Noi avem grijă de tot ce se întâmplă după.” | „We take care of everything that happens after.” |
| Blocul „cererea” (`data-testid="pitch-ask"`), cu linie subțire deasupra (2 px, alb-gri 22% opacitate), text min 1,15 rem, 2,7%, max 2,7 rem, greutate 600 | | |
| Eticheta (majuscule, albastru-cer, jumătate din mărimea blocului) | „Cererea” | „The ask” |
| Textul cererii | „De completat înainte de prezentare.” | „To be filled in before the pitch.” |

Textul cererii este un substituent neutru, o singură cheie de dicționar, pe care proprietarul o înlocuiește înainte de prezentare; aplicația nu inventează o cerere.

### 3.3 Browserul marcat ca ecran de scenă: comportamentul vizibil

Nu este o pagină, ci un comportament peste orice pagină (detaliile în 5.4). Ce vede sala și proprietarul:

- imediat după apăsarea butonului „Acest ecran urmează telecomanda” apare chipul (3.4); nimic nu se mută până la prima apăsare pe telefon (testul de browser așteaptă 1,5 secunde și verifică că adresa rămâne `/prezentare/ecran`);
- la fiecare apăsare pe telefon care schimbă adresa, laptopul ajunge la pagina nouă în cel mult 5 secunde (în cel mult 45 de secunde când pagina este harta 3D, care se desenează lent în browserul de test fără placă grafică; pe un laptop cu placă grafică nu există această așteptare);
- între două apăsări ecranul este al prezentatorului: un clic pe laptop nu este niciodată anulat de aplicație, iar aplicația nu mută ecranul decât când apare o stare nouă.

### 3.4 Chipul de stare (pe orice pagină a ecranului de scenă)

Fix în colțul din stânga jos, 0,5 rem de la margine și 0,3 rem deasupra marginii de jos (plus zona sigură a dispozitivului), deasupra notei „demo”. Pastilă de 1,6 rem înălțime, fundal de suprafață, contur subțire, text de 0,6875 rem, fără rupere de rând, `data-testid="stage-chip"`, rol „status”, atributul `data-online` egal cu `true` sau `false`. Conține: un punct de 0,4 rem (culoarea de brand; avertisment când nu e conectat), textul și un buton rotund de oprire.

| Stare | Text RO | Text EN | Aspect |
|---|---|---|---|
| Conectat (ultima interogare a primit un răspuns bun) | „Ecran de scenă · urmează telecomanda” | „Stage screen · follows the remote” | culoare discretă, fundal de suprafață |
| Neconectat (ultima interogare a eșuat: fără sesiune, fără rețea, orice răspuns care nu e 200 cu stare) | „Ecran de scenă · nu e conectat” | „Stage screen · not connected” | fundal și text de avertisment (galben), punctul galben |

Butonul de oprire (`data-testid="stage-chip-stop"`): un X de 0,7 rem într-un cerc de 1,25 rem; eticheta de accesibilitate și titlul: RO „Oprește urmărirea telecomenzii pe acest ecran” / EN „Stop following the remote on this screen”. Apăsat, demarchează browserul (chipul dispare imediat). Are inel de focalizare vizibil de la tastatură.

Stări: pe telefon (sub 768 px) textul chipului rămâne în pagină dar este ascuns vizual (rămâne pentru cititoarele de ecran), iar chipul se micșorează la un punct cu butonul; în panoul încorporat al unui instrument (atributul `data-pane` pe elementul rădăcină) chipul nu se afișează.

### 3.5 Bucla pe ecranul de scenă

Se vede doar când starea are un pas (nu înainte de pornire și nu după oprire). Strat fix, jos și centrat, deasupra notei „demo” cu un gol de 0,9 rem, pe care nu se poate da clic și ascuns cititoarelor de ecran, `data-testid="stage-loop"`, marcat „de ascuns în panou”.

- **Bara** (lățime min(32 rem, 48% din lățime), fundal translucid gros, contur fin, umbră): lista celor patru momente (`data-testid="prompter-loop"`, aceeași ca pe telefon), fiecare `data-beat` cu valoarea momentului (`miza`, `intrebarea`, `falsa-pista`, `reagatarea`), `data-state` cu `done`, `now` sau `next`, iar momentul curent are `aria-current="step"`. Fiecare moment are o pistă de 0,3 rem umplută cu un factor de la 0 la 1: momentele de dinainte sunt pline (1), cel curent are cel puțin 0,12 și cel mult progresul din interiorul momentului (0 la primul pas al lui, 1 la ultimul; 1 când momentul are un singur pas), cele de după sunt goale (0). Dedesubt, numele momentului: RO „Miza”, „Întrebarea”, „Falsa pistă”, „Reagățarea”; EN „Stakes”, „The question”, „Head fake”, „Re-hook”. Eticheta listei: RO „Bucla pitch-ului” / EN „The pitch loop”. Momentul curent are numele cu greutate 600 și culoare plină.
- **Titlul mare** (`data-testid="stage-loop-title"`): apare 2,6 secunde când prezentarea intră într-un moment nou (nu la fiecare pas din interiorul aceluiași moment). Card cu fundal foarte închis, colțuri foarte rotunjite, umbră mare; sus „{n} / 4” (n este locul momentului, de la 1; de exemplu „3 / 4”), dedesubt numele momentului în fontul de afiș, între 3 rem, 7% din lățime și 5,5 rem. Intră cu o ridicare de 0,75 rem și o micșorare ușoară la 0,97 (fără mișcare cu mișcare redusă).
- **Pe Event Control** (calea exactă `/control`, cu orice parametri) bara nu se afișează, fiindcă Event Control își are propriile bare; rămâne doar titlul mare.

## 4. Date

### 4.1 Colecția `prezentare` (în magazie)

Colecția `prezentare` din [modulul 02](02-magazie-date.md) (nr. 76 din lista celor 78) are o singură înregistrare, cu cheia `state`. Un magazin fără nimic salvat citește starea „neîncepută” (4.2) fără să scrie ceva. Colecția face parte din grupa „scenarii” a listei de reset ([modulul 04](04-start-reset.md)): „Pornește de la zero” o golește și șterge liniile de jurnal `prezentare.*`.

### 4.2 Înregistrarea `state` (starea prezentării)

În dosar câmpurile se scriu cu snake_case; rețeaua dintre telefon, server și laptop folosește aceleași nume, iar construitorul poate alege orice denumire cu condiția să fie aceeași pe cele trei (secțiunea 6.3).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `rev` | număr întreg | da | crește cu 1 la fiecare schimbare făcută de telefon; laptopul aplică o stare a cărei pereche (epoch, rev) nu a aplicat-o încă | 3 |
| `length` | text: `full` sau `short` | da | lungimea aleasă | `full` |
| `step_id` | text (id de pas) sau nul | da | pasul curent; nul cât prezentarea nu a început sau a fost oprită | `poarta` |
| `href` | text (cale a aplicației) | da | adresa pe care laptopul trebuie să o arate; gol cât nu e pornită | `/control?ecran=complet` |
| `say` | obiect `{rev, text}` sau nul | da | ultima propoziție trimisă lui QM; `rev` este numărul la care a fost trimisă (laptopul o predă o singură dată) | `{rev: 2, text: "QM, send security."}` |
| `ack_rev` | număr întreg | da | cel mai nou `rev` pe care un ecran de scenă a spus că l-a aplicat | 2 |
| `updated_at` | moment ISO sau text gol | da | când s-a făcut ultima schimbare | `2026-12-03T18:00:05.000Z` |
| `epoch` | moment ISO sau text gol | da | când a început această rulare a stării (prima schimbare după pornire sau reset); după reset `rev` reîncepe de la 1, deci ecranul deosebește două stări după pereche | `2026-12-03T18:00:00.000Z` |
| `demo_name` | text | da | prenumele clientului demo (setat pe telecomandă înainte): numele din clipul făcut dinainte și cel pe care magazinul îl completează când proprietarul cumpără în timpul prezentării | `Ioana` |
| `map` | obiect `{rev, cmd}` sau nul | da | ultima comandă pentru harta 3D | `{rev: 4, cmd: "tour"}` |

Starea „neîncepută” (valoarea unui magazin gol și a oricărei înregistrări stricate): `rev` 0, `length` `full`, `step_id` nul, `href` gol, `say` nul, `ack_rev` 0, `updated_at` gol, `epoch` gol, `demo_name` „Ioana”, `map` nul. Numele implicit al clientului demo este „Ioana”.

### 4.3 Pașii scenariului (date fixe, nu se stochează)

Cele 20 de pași, în ordine. Coloana „Scurt” spune dacă pasul face parte din versiunea scurtă (10 pași: 1, 2, 4, 5, 12, 13, 16, 17, 19, 20). Coloana „Moment” este momentul buclei (5.8).

| Nr | Id | Mișcare | Scurt | Moment | Adresa deschisă de laptop | Butoanele pasului (id: fel) |
|---|---|---|---|---|---|---|
| 1 | `seara` | 1 | da | miza | `/prezentare/s/seara` | niciunul |
| 2 | `fraza` | 2 | da | miza | `/prezentare/s/fraza` | niciunul |
| 3 | `cinci` | 2 | nu | întrebarea | `/prezentare/s/cinci` | niciunul |
| 4 | `intrarea` | 3 | da | întrebarea | `/control?ecran=complet` | `seara-pregatita`: scenariu `seara-grea`; `opreste-seara`: oprire scenariu `seara-grea` |
| 5 | `poarta` | 3 | da | întrebarea | `/control?ecran=complet` | `trimite`: propoziție pentru QM |
| 6 | `barul` | 3 | nu | întrebarea | `/control?ecran=complet` | `intreaba`: propoziție; `aprovizioneaza`: propoziție |
| 7 | `scandalul` | 3 | nu | întrebarea | `/control?ecran=complet` | `semn`: deschide `/control?ecran=complet&raport=incident`; `securitate`: propoziție; `harta`: deschide `/control?ecran=complet` |
| 8 | `tranzitia` | 3 | nu | falsa pistă | `/control?ecran=complet` | niciunul |
| 9 | `stratul` | 4 | nu | falsa pistă | `/prezentare/s/stratul` | niciunul |
| 10 | `legatura` | 4 | nu | falsa pistă | `/consola/integrare` | niciunul |
| 11 | `artistul` | 5 | nu | falsa pistă | `/demo/client` | niciunul |
| 12 | `pagina` | 5 | da | falsa pistă | `/artist/andru` | `selfie`: selfie pentru artistul `andru`; `voce`: link deschis pe telefon către `/artist/andru`; `organizator`: deschide `/consola/mesaj-artist`; `artist`: deschide `/artist/andru` |
| 13 | `aprobarea` | 5 | da | falsa pistă | `/consola/mesaj-artist` | `aproba`: aprobă proba artistului `andru`; `dest-multumire`: destinația „thanks”; `dest-continut`: destinația „content”; `dest-promovare`: destinația „promo” |
| 14 | `roata` | 5 | nu | falsa pistă | `/prezentare/s/roata` | niciunul |
| 15 | `clipul` | 5 | nu | falsa pistă | `/campanii/campaign%3Abeach-please-2027-clipuri` | `explodeaza`: scenariu `un-clip-explodeaza`; `organizator`: deschide `/consola/clipuri`; `studio`: deschide `/consola/studio/fani/vertical?demo=1` |
| 16 | `cumparare` | 5 | da | reagățarea | `/magazin` | `magazin`: deschide `/magazin` |
| 17 | `arata-bilet` | 5 | da | reagățarea | `/consola/mesaj-artist` (sau biletul, vezi mai jos) | `bilet`: deschide biletul cumpărat; `organizator`: deschide `/consola/mesaj-artist` |
| 18 | `codurile` | 6 | nu | reagățarea | `/qr` | niciunul |
| 19 | `biletul` | 6 | da | reagățarea | `/consola/mesaj-artist` | `coduri`: deschide `/qr`; `bilet`: deschide biletul cumpărat; `organizator`: deschide `/consola/mesaj-artist` |
| 20 | `cererea` | 7 | da | reagățarea | `/prezentare/s/cererea` | niciunul |

Mișcările (șapte): 1 „Cârligul” / „The hook”; 2 „Cine suntem” / „Who we are”; 3 „Dovada” / „The proof”; 4 „Lățimea” / „The breadth”; 5 „Banii” / „The money”; 6 „Încercați voi” / „Try it yourselves”; 7 „Cererea” / „The ask”. Eticheta: RO „Mișcarea {n} din 7 · {nume}” / EN „Movement {n} of 7 · {name}”. Pașii pe mișcare, în ordine: 1:{1}; 2:{2,3}; 3:{4,5,6,7,8}; 4:{9,10}; 5:{11,12,13,14,15,16,17}; 6:{18,19}; 7:{20}.

Tipurile de buton: „deschide” (laptopul merge la altă adresă, fără să părăsească pasul), „scenariu” (pornește un scenariu existent prin aceeași funcție ca Regia, [modulul 37](37-regie-scenarii.md)), „oprire scenariu” (scoate starea lăsată de scenariu pe ecrane), „propoziție” (o propoziție pregătită pentru QM, trimisă ca și cum ar fi scrisă în fereastra lui QM; scrisă în engleză, limba în care QM răspunde implicit), „pe telefon” (un link pe care îl deschide telefonul însuși, ecranul nu se mișcă), „aprobă” și „destinație” (aprobarea organizatorului pentru proba gata a unui artist și bifarea destinațiilor, [modulul 35](35-mesaj-artist.md)), „bilet” (laptopul deschide pagina celui mai nou bilet cumpărat în timpul prezentării), „selfie” (camera telefonului), „în curând” (neconstruit, dezactivat, cu cuvântul „urmează”: în starea curentă niciun pas nu are un astfel de buton). Fiecare id de buton este unic în interiorul pasului.

Cele patru propoziții pregătite pentru QM, cuvânt cu cuvânt (în engleză, în ambele limbi ale interfeței):

| Buton | Propoziția |
|---|---|
| pasul 5, `trimite` | „QM, send three more people from the gates to help at the northwest gate.” |
| pasul 6, `intreaba` | „QM, I see an issue at bar six. What is it?” |
| pasul 6, `aprovizioneaza` | „Send the restock order.” |
| pasul 7, `securitate` | „QM, send security.” |

Pasul 17 (`arata-bilet`) și pasul 19 (`biletul`) au proprietatea „deschide biletul”: la intrarea în ele, dacă în rularea curentă a prezentării s-a cumpărat un bilet cu un artist ales, adresa devine pagina acelui bilet (`/bilet/<cod de bare>`); altfel rămâne adresa din tabel. Doar pasul 17 are proprietatea (pasul 19 are doar butonul „bilet”, care deschide biletul la cerere). Restricție verificată în teste: în datele pașilor, doar pasul 17 este marcat „deschide biletul”.

### 4.4 Textele pașilor (titlu, ce spune prezentatorul, indicația de scenă)

Aceste texte sunt arătate de telefon ([modulul 34](34-telecomanda.md)); catalogul lor aparține acestui modul. Fiecare cheie există în ambele limbi și niciun text nu conține linie lungă de pauză.

| Nr | Titlu RO | Titlu EN |
|---|---|---|
| 1 | Seara grea | The hard evening |
| 2 | O frază | One sentence |
| 3 | Ce am construit | What we built |
| 4 | Intrarea în camera de control | Entering the control room |
| 5 | Poarta de nord-vest | The northwest gate |
| 6 | Barul 6 | Bar 6 |
| 7 | Scandalul | The fight |
| 8 | Tranziția | The transition |
| 9 | Stratul | The layer |
| 10 | Cum se leagă | How it connects |
| 11 | Artistul preferat | The favourite artist |
| 12 | Pagina artistului, pe viu | The artist's page, live |
| 13 | Organizatorul aprobă | The organiser approves |
| 14 | Roata | The flywheel |
| 15 | Un clip urcă | A clip climbs |
| 16 | Clientul demo cumpără | The demo client buys |
| 17 | Arată biletul | Show the ticket |
| 18 | Codurile QR | The QR codes |
| 19 | Biletul | The ticket |
| 20 | Fraza și cererea | The sentence and the ask |

Ce spune prezentatorul (RO, apoi EN), în ordinea pașilor; „-” înseamnă că nu există a doua propoziție sau nicio propoziție:

| Nr | Propoziția 1 RO | Propoziția 2 RO |
|---|---|---|
| 1 | „E joi seara, peste 75 de mii de oameni în festival, și trei lucruri merg prost în același timp.” | „Azi, organizatorul află de ele prin stație, cu minute întârziere. La o poartă, câteva minute înseamnă mii de oameni blocați la intrare.” |
| 2 | „Așa că ne-am pus o singură întrebare.” | „Poate un singur om să conducă o seară ca asta de pe telefon?” |
| 3 | „În hackathon am construit cinci părți.” | „Nu vă răspund cu slide-uri. Vă răspund pe viu.” |
| 4 | „Asta e seara de adineauri. Datele sunt simulate, comenzile sunt reale.” | „Prima problemă: poarta de nord-vest.” |
| 5 | „Nu am deschis niciun meniu. Am vorbit, iar oamenii au primit sarcina pe telefon.” | „Una rezolvată. Dar barul 6 rămâne fără stoc.” |
| 6 | „QM nu doar execută. Întâi îmi spune ce se întâmplă, apoi face ce îi cer.” | „Două. A treia problemă nu o vede nicio cameră.” |
| 7 | „Raportul vine de la un om de pe teren. Echipa ajunge, iar QM spune singur raportul.” | „Trei probleme, două minute, niciun telefon dat. Răspunsul e da.” |
| 8 | „Până aici pare o aplicație de operațiuni.” | „Dar nu asta vă vindem. Partea care contează pentru voi abia acum începe.” |
| 9 | „Organizatorul își înscrie evenimentul la voi. De acolo, toată organizarea se face aici: oameni, contracte, logistică, siguranță.” | - |
| 10 | „Nu vă schimbăm platforma. Ascultăm ce trimite ea.” | „Iar ce trimite ea ne spune ceva ce azi nu știe nimeni.” |
| 11 | „Fiecare cumpărător își alege artistul preferat. Asta e o informație pe care azi nu o are nimeni.” | „Cu ea, fiecare bilet vândut poate aduce următorul.” |
| 12 | „Nu avem acordul niciunui artist din line-up, așa că artistul sunt eu. Acordul îl dau eu, aici.” | - |
| 13 | „Nimic nu pleacă la fani fără un om care a văzut și a aprobat.” | „Și dacă un mesaj poate vinde un bilet, ce pot face zece mii de fani?” |
| 14 | „Organizatorul pune materiale. Fanii le montează în Studio, direct din telefon, și le trimit în campanie.” | „Echipa aprobă, fanii postează, iar linkul fiecăruia vinde următoarele bilete.” |
| 15 | „Un clip din afara topului urcă. Vizualizările sunt simulate, biletele aduse sunt numărate.” | „Până acum ați privit. De aici, e rândul vostru.” |
| 16 | „Acum sunt clientul. Cumpăr un bilet din magazinul organizatorului, ca oricine.” | „Uitați-vă ce primesc după plată.” |
| 17 | „Biletul vine cu un mesaj de la artist, pe nume. Generat cu AI, cu acordul lui, aprobat de organizator.” | „Asta am făcut eu. Acum faceți-o voi.” |
| 18 | „Scanați. Unul dintre voi e organizator, unul e client.” | „Ce aveți în mână e același sistem pe care l-ați văzut pe ecran.” |
| 19 | „Uitați-vă la telefon: biletul și mesajul artistului au ajuns la voi.” | - |
| 20 | „Platforma voastră vinde biletul. Noi avem grijă de tot ce se întâmplă după.” | „Iar acum, cererea noastră.” |

| Nr | Propoziția 1 EN | Propoziția 2 EN |
|---|---|---|
| 1 | „It's Thursday night, over 75 thousand people at the festival, and three things go wrong at the same time.” | „Today the organiser hears about them over the radio, minutes late. At a gate, a few minutes means thousands of people stuck outside.” |
| 2 | „So we asked ourselves one question.” | „Can one person run a night like this from a phone?” |
| 3 | „In this hackathon we built five parts.” | „I won't answer with slides. I'll answer live.” |
| 4 | „This is that night. The data is simulated, the commands are real.” | „First problem: the north-west gate.” |
| 5 | „I didn't open a single menu. I spoke, and people got the task on their phones.” | „One solved. But bar 6 is running out of stock.” |
| 6 | „QM doesn't just obey. First it tells me what is going on, then it does what I ask.” | „Two. The third problem no camera can see.” |
| 7 | „The report comes from a person on the ground. The team arrives, and QM reads out the report by itself.” | „Three problems, two minutes, not one phone call. The answer is yes.” |
| 8 | „So far it looks like an operations app.” | „But that's not what we're selling you. The part that matters to you starts now.” |
| 9 | „The organiser lists the event with you. From there, all the organising happens here: people, contracts, logistics, safety.” | - |
| 10 | „We don't change your platform. We listen to what it sends.” | „And what it sends tells us something nobody knows today.” |
| 11 | „Every buyer picks a favourite artist. Nobody has that information today.” | „With it, every ticket sold can bring in the next one.” |
| 12 | „We don't have the consent of any artist on the line-up, so I am the artist. I give the consent, here.” | - |
| 13 | „Nothing goes out to fans without a person who has seen it and approved it.” | „And if one message can sell a ticket, what can ten thousand fans do?” |
| 14 | „The organiser puts up the footage. Fans edit it in the Studio, right on their phones, and send it to the campaign.” | „The team approves, fans post, and each of their links sells the next tickets.” |
| 15 | „A clip from outside the top climbs. The views are simulated, the tickets it brings are counted.” | „So far you've watched. From here on, it's your turn.” |
| 16 | „Now I'm the customer. I buy a ticket in the organiser's shop, like anyone would.” | „Watch what I get after paying.” |
| 17 | „The ticket comes with a message from the artist, by name. Generated with AI, with the artist's consent, approved by the organiser.” | „That's what I did. Now you do it.” |
| 18 | „Scan them. One of you is the organiser, one is a customer.” | „What's in your hands is the same system you just saw on the screen.” |
| 19 | „Look at your phone: the ticket and the artist's message have reached you.” | - |
| 20 | „Your platform sells the ticket. We take care of everything that happens after.” | „And now, our ask.” |

Pașii fără nicio propoziție: nu există (fiecare are cel puțin una). Pașii cu două propoziții: toți în afară de 9, 12 și 19.

Indicațiile de scenă („Ce apeși”), pentru pașii care au una (RO, apoi EN):

| Nr | RO | EN |
|---|---|---|
| 4 | „Apasă întâi „Pornește seara grea”. Apăsat din nou, o ia de la capăt. La sfârșit, „Oprește seara grea” pune ceasul la loc.” | „Press “Start the hard evening” first. Pressed again, it starts over. At the end, “Stop the hard evening” puts the clock back.” |
| 5 | „Întâi comanda către QM. Fraza o spui cât merg oamenii pe hartă.” | „First the command to QM. Say the sentence while the people walk on the map.” |
| 6 | „Întâi întrebarea, apoi comanda de aprovizionare. Notificarea apare sus, pe ecran.” | „First the question, then the restock order. The notice shows at the top of the screen.” |
| 7 | „Întâi deschizi raportul, apoi îi ceri lui QM securitatea. Echipa se vede pe hartă și ajunge în mai puțin de un minut. Raportul îl spune QM singur.” | „First open the report, then ask QM for security. The team shows on the map and gets there in under a minute. QM gives the report by itself.” |
| 12 | „Apasă „Fă un selfie”: camera telefonului face poza. Dă acordul, trimite poza ca portret și generarea pornește singură: proba pentru organizator și clipul pentru clientul demo. Ecranul de scenă arată pagina artistului. Vocea o poți înregistra de pe pagina artistului, al doilea buton.” | „Press “Take a selfie”: the phone's camera takes the photo. Give the consent, send the photo as the portrait and the generation starts by itself: the sample for the organiser and the clip for the demo client. The stage screen shows the artist page. The voice can be recorded on the artist page, the second button.” |
| 13 | „Pe ecran apare singură notificarea că artistul a trimis materialele. Când proba e gata, apeși „Aprobă proba”, apoi bifezi unde merge. Clipul de probă rulează pe ecranul mare.” | „The notice that the artist sent the material appears on the screen by itself. When the sample is ready, press “Approve the sample”, then tick where it goes. The sample clip plays on the big screen.” |
| 15 | „Pornești clipul de aici. Sala vede clasamentul cum se schimbă. Vizualizările sunt simulate.” | „Start the clip from here. The room sees the leaderboard change. The views are simulated.” |
| 16 | „Pe ecran e magazinul. Pune un bilet în coș și deschide coșul: prenumele e deja completat cu numele clientului demo. Alege artistul Andru, continuă și plătește. Plata e simulată.” | „The shop is on the screen. Put a ticket in the cart and open the cart: the first name is already filled in with the demo client's name. Choose the artist Andru, continue and pay. The payment is simulated.” |
| 17 | „Ecranul deschide singur biletul cumpărat acum. Dacă prenumele e al clientului demo, clipul pregătit dinainte e deja pe bilet.” | „The screen opens the ticket just bought by itself. If the first name is the demo client's, the clip made ahead is already on the ticket.” |
| 19 | „Juratul client cumpără un bilet și îl alege pe artistul demo. Cumpărarea apare aici și la organizator. Clipul vine când îl termină HeyGen. Roagă-l să întoarcă telefonul spre sală.” | „The juror who is the customer buys a ticket and picks the demo artist. The purchase shows here and at the organiser. The clip arrives when HeyGen finishes it. Ask them to turn the phone towards the room.” |
| 20 | „Spui fraza, apoi cererea.” | „Say the sentence, then the ask.” |

Pașii fără indicație: 1, 2, 3, 8, 9, 10, 11, 14, 18.

Etichetele butoanelor (RO / EN):

| Buton | RO | EN |
|---|---|---|
| `seara-pregatita` | „Pornește seara grea: festival plin, trei probleme” | „Start the hard evening: a full festival, three problems” |
| `opreste-seara` | „Oprește seara grea” | „Stop the hard evening” |
| pasul 5 `trimite` | „QM: trei oameni la poarta de nord-vest” | „QM: three people to the northwest gate” |
| `intreaba` | „QM: ce e la barul 6?” | „QM: what is wrong at bar 6?” |
| `aprovizioneaza` | „QM: trimite comanda de aprovizionare” | „QM: send the restock order” |
| `semn` | „Deschide semnul de exclamare: raportul de pe teren” | „Open the exclamation mark: the report from the ground” |
| `securitate` | „QM: trimite securitatea” | „QM: send security” |
| `harta` | „Închide raportul, înapoi la hartă” | „Close the report, back to the map” |
| `selfie` | „Fă un selfie: poza devine portretul artistului” | „Take a selfie: the photo becomes the artist's portrait” |
| `voce` | „Deschide pagina artistului pe acest telefon: poza și vocea” | „Open the artist page on this phone: the photo and the voice” |
| pasul 12 `organizator`, pasul 17, pasul 19 | „Arată pagina organizatorului” | „Show the organiser page” |
| pasul 12 `artist` | „Arată pagina artistului” | „Show the artist page” |
| `aproba` | „Aprobă proba” | „Approve the sample” |
| `dest-multumire` | „Destinație: mesajele de mulțumire pentru cumpărători” | „Destination: thank-you messages for buyers” |
| `dest-continut` | „Destinație: echipa de conținut” | „Destination: the content team” |
| `dest-promovare` | „Destinație: promovare” | „Destination: promotion” |
| `explodeaza` | „Pornește „Un clip explodează”” | „Start “A clip takes off”” |
| pasul 15 `organizator` | „Arată clipurile la organizator” | „Show the clips at the organiser” |
| `studio` | „Fă un clip în Studio” | „Make a clip in the Studio” |
| `magazin` | „Arată din nou magazinul” | „Show the shop again” |
| `bilet` | „Arată biletul cumpărat” | „Show the ticket that was bought” |
| `coduri` | „Arată din nou codurile QR” | „Show the QR codes again” |

### 4.5 Datele demo exacte

Datele de care depind testele acestui modul și care vin din alte module (nu se redefinesc aici; seed-ul complet este în [modulul 04](04-start-reset.md), secțiunea 4):

| Dată | Valoare | Folosit la |
|---|---|---|
| Artistul demo | slug `andru` (numele afișat „Andru”) | pașii 12, 13; faptele de la 5.6 |
| Campania de clipuri a pasului 15 | id `campaign:beach-please-2027-clipuri`, în adresă codat ca `campaign%3Abeach-please-2027-clipuri` | pasul 15 |
| Studio demo | `/consola/studio/fani/vertical?demo=1` | butonul `studio` |
| Scenariile pornite de butoane | `seara-grea` (cu „oprire”), `un-clip-explodeaza` | pașii 4 și 15 ([modulul 37](37-regie-scenarii.md)) |
| Locurile hărții | `poarta-1`, `bar-6`, `scena-1` | comenzile de zbor (5.3) |
| Momentul de ceas al testelor de unitate | `2026-12-03T18:00:00Z`, apoi `2026-12-03T18:00:05Z`; testele hărții `2026-12-05T18:00:00Z` | secțiunea 7 |
| Parola și secretul de test ale testelor HTTP | valori de test ale poartă; nu se tipăresc în dosar (variabile de mediu `SCENA_PASSWORD`, `SCENA_SESSION_SECRET`) | grupul „ruta API” |
| Textul propoziției lungi de test | 400 de litere „a” este limita; 401 este refuzat | 5.3 |
| Nume de test pentru client demo | „Ioana” (implicit) | 5.3 |

Starea după reset: „neîncepută” (4.2); jurnalul nu mai conține nicio linie `prezentare.*`.

### 4.6 Forma înregistrărilor scrise (jurnal)

Fiecare apăsare care schimbă starea scrie o intrare în jurnalul din [modulul 02](02-magazie-date.md), secțiunea 4.5, cu: tip `prezentare.<fapt>`, actor `owner`, subiect `prezentare`, `synthetic` fals, iar `data` conține întotdeauna `label` (propoziția în cuvinte) și `rev` (revizia stării după schimbare), plus câmpurile din tabel. Etichetele sunt mereu în română (jurnalul este al proprietarului), încep cu „Telecomanda: ” și se termină cu punct; nu conțin linii lungi de pauză, numele de tip sau „undefined”.

| Tip | Când | Eticheta (verbatim) | Câmpuri în plus din `data` | Exemplu |
|---|---|---|---|---|
| `prezentare.step` | salt la un pas, „Înainte”, „Înapoi” | „Telecomanda: pasul {n} din 20.” (n este locul pasului de la 1; 20 este numărul tuturor pașilor, chiar și în versiunea scurtă) | `step` (id), `number` | „Telecomanda: pasul 4 din 20.”, `step: "intrarea"`, `number: 4` |
| `prezentare.opened` | butonul „deschide” sau „bilet” | pentru bilet: „Telecomanda: ecranul de scenă a deschis biletul cumpărat.”; pentru altă adresă: „Telecomanda: ecranul de scenă a deschis altă pagină.” | `href` | `href: "/consola/clipuri"` |
| `prezentare.length` | schimbarea lungimii | „Telecomanda: versiunea scurtă.” sau „Telecomanda: versiunea întreagă.” | `length` | `short` |
| `prezentare.said` | propoziție pentru QM | „Telecomanda: către QM, „{text}”.” (textul se taie la 80 de caractere: dacă are mai mult de 80, se păstrează primele 79 și se adaugă „…”) | (nimic în plus) | „Telecomanda: către QM, „QM, send security.”.” |
| `prezentare.stopped` | oprirea | „Telecomanda: prezentarea s-a oprit.” | (nimic) | |
| `prezentare.map` | comandă pentru hartă | „Telecomanda: harta 3D, „{cmd}”.” | `cmd` | „Telecomanda: harta 3D, „fly:bar-6”.” |
| `prezentare.demo_name` | schimbarea numelui clientului demo | „Telecomanda: clientul demo se numește {nume}.” | (nimic) | „Telecomanda: clientul demo se numește Maria.” |

Confirmarea ecranului (`POST /api/prezentare`) nu scrie nicio linie de jurnal (ar dubla jurnalul fără rost). Aceste linii nu produc notificări pentru niciun rol și nu fac pe nimeni să reîncarce pagina (5.1, regula PRZ-31; cea mai scurtă formulare: nimic din `prezentare.*` nu apare în fluxul live al niciunui rol).

### 4.7 Forma răspunsurilor API

| Rută | Răspuns de succes | Antet |
|---|---|---|
| `GET /api/prezentare` | obiectul de stare din 4.2, exact, fără nume, chei sau conținut de pagină | `Cache-Control: no-store` |
| `POST /api/prezentare` | obiectul de stare din 4.2 după confirmare (cu `ack_rev` urcat, dacă a fost noutate) | `Cache-Control: no-store` |
| `GET /api/prezentare/fapte` | obiectul „fapte” de mai jos | `Cache-Control: no-store` |

Obiectul „fapte” (ce arată telefonul la pașii mesajului artistului: 12, 13, 16, 17, 19):

| Câmp | Tip | Sens |
|---|---|---|
| `artist.slug`, `artist.name` | text | artistul demo (`andru`, „Andru”) |
| `artist.state` | text: `no_consent`, `no_portrait`, `no_sample`, `sample_running`, `sample_failed`, `awaiting_approval`, `approved`, `rejected` | unde e mesajul artistului ([modulul 35](35-mesaj-artist.md)) |
| `artist.portrait` | adevărat/fals | portretul a sosit |
| `artist.voice` | adevărat/fals | există acord dat și mostră de voce |
| `artist.sample_ready` | adevărat/fals | proba e gata |
| `artist.destinations` | listă din `thanks`, `content`, `promo` | unde merge proba aprobată |
| `artist.sample` | `{id, status}` sau nul | lucrarea probei și starea ei (`awaiting_script`, `queued`, `processing`, `ready`, `failed`) |
| `purchase` | obiect sau nul | cel mai nou bilet al cărui cumpărător a ales un artist în rularea curentă: `barcode`, `first_name` (doar prenumele, niciodată o adresă), `artist_name`, `at`, `clip` (starea clipului sau nul), `premade` (adevărat când biletul a primit clipul făcut dinainte) |
| `demo.name` | text | `demo_name` din stare |
| `demo.clip` | `{id, status, failure, attached}` sau nul | clipul făcut dinainte pentru prenumele clientului demo: starea reală, motivul eșecului, dacă a fost atașat unui bilet |

## 5. Reguli

### 5.1 Reguli numerotate

**PRZ-01.** **Doar proprietarul.** Toate paginile (`/prezentare/ecran`, `/prezentare/s/<slide>`), cele trei rute API și acțiunile telecomenzii sunt ale proprietarului (sesiunea parolei). Niciun rol nu trece de poartă spre ele. Detaliul și codurile în 5.2.

**PRZ-02.** **Starea este una singură.** Există o singură înregistrare (`state` în `prezentare`), citită de laptop și de telefon și scrisă doar de apăsările telefonului și de confirmarea ecranului.

**PRZ-03.** **Citirea nu scrie.** `GET /api/prezentare`, `GET /api/prezentare/fapte` și citirea stării în orice alt loc nu modifică nimic în magazie (nici contor de schimbări, nici jurnal).

**PRZ-04.** **20 de pași, 7 mișcări.** Lista de la 4.3 este singura sursă a pașilor; ordinea, mișcările (1,2,2,3,3,3,3,3,4,4,5,5,5,5,5,5,5,6,6,7) și versiunea scurtă (pașii 1, 2, 4, 5, 12, 13, 16, 17, 19, 20) sunt fixe. Fiecare mișcare are cel puțin un pas. Id-urile pașilor sunt unice și diferite de ale turului ghidat ([modulul 03](03-cadru-limba-tur.md)).

**PRZ-05.** **Slide-urile sunt pașii 1, 2, 3, 9, 14, 20.** Adresele acestor pași sunt, în ordine, `/prezentare/s/seara`, `/fraza`, `/cinci`, `/stratul`, `/roata`, `/cererea`. Lista slide-urilor este exact `seara, fraza, cinci, stratul, roata, cererea`.

**PRZ-06.** **Fiecare pas duce la ce există.** Pașii 4 la 8 duc la `/control?ecran=complet`; 10 la `/consola/integrare`; 11 la `/demo/client`; 12 la `/artist/andru`; 13, 17 și 19 la `/consola/mesaj-artist`; 15 la pagina campaniei seed; 16 la `/magazin`; 18 la `/qr`. Niciun pas nu duce la o pagină care răspunde 404 cu proprietarul intrat.

**PRZ-07.** **Lista adreselor permise.** Laptopul poate fi trimis doar la: adresa fiecărui pas, adresa fiecărui buton „deschide” al oricărui pas, `/control?ecran=complet` (camera lui QM), și paginile de bilet (PRZ-08). Orice altceva este refuzat, oricine cere. Lista se construiește din date: o adresă nouă într-un pas sau buton intră singură în listă.

**PRZ-08.** **Pagina unui bilet.** Singura adresă în afara listei este `/bilet/<cod de bare>`, unde codul de bare începe cu o literă sau cifră, are între 3 și 64 de caractere și conține doar litere, cifre, punct, cratimă sau liniuță de subliniere. Un cod care nu respectă forma nu devine adresă.

**PRZ-09.** **„Înainte” și „Înapoi”.** „Înainte” duce la pasul următor al lungimii alese; din „neîncepută” la primul pas al lungimii. „Înapoi” duce la pasul dinainte. La capăt: „Înainte” răspunde cod `AT_END`, „Înapoi” de la primul pas sau din „neîncepută” răspunde `AT_START`; starea nu se schimbă.

**PRZ-10.** **Un pas din afara versiunii scurte.** Dacă lungimea a fost schimbată pe un pas care nu face parte din versiunea scurtă, vecinii sunt cei mai apropiați pași ai versiunii scurte în sensul cerut (de la `legatura`: înainte `pagina`, înapoi `poarta`; de la `cinci`: înainte `intrarea`).

**PRZ-11.** **Saltul.** Se poate sări la orice pas din cei 20, indiferent de lungime. Un id necunoscut (alt text, gol, nul, număr, obiect) este refuzat cu `UNKNOWN_STEP` și nu schimbă nimic.

**PRZ-12.** **Fiecare schimbare urcă `rev` cu 1.** Orice schimbare reală (salt, înainte, înapoi, deschidere, bilet, lungime nouă, propoziție, comandă hartă, oprire) crește `rev` cu exact 1, pune `updated_at` la momentul apăsării și, la prima schimbare după pornire sau reset, pune `epoch` la același moment. Doar schimbarea numelui clientului demo (PRZ-16) și confirmarea ecranului (PRZ-22) nu urcă `rev`.

**PRZ-13.** **O apăsare fără efect nu scrie nimic.** Aceeași lungime din nou nu schimbă starea și nu scrie nici stare, nici jurnal. O apăsare refuzată nu scrie nimic.

**PRZ-14.** **Lungimea.** Valorile permise sunt `full` și `short`; alta dă `BAD_LENGTH`. Schimbarea lungimii păstrează pasul și adresa, urcă `rev` și scrie `prezentare.length`.

**PRZ-15.** **Deschiderea unei adrese fără a părăsi pasul.** Butonul „deschide” schimbă `href` (rămâne același `step_id`) doar către o adresă din lista PRZ-07 (nu bilet); orice alta, `HREF_NOT_ALLOWED`. Verificare exactă a șirului: o variantă cu parametri nelistați (`/qr?act=x`), cu altă cale (`/control` fără parametri, `/consola/oameni`), cu protocol sau `//` la început, goală, nulă sau număr este refuzată.

**PRZ-16.** **Numele clientului demo.** Telefonul îl setează înainte de prezentare. Se păstrează doar primul cuvânt al textului curățat (spații multiple devin unul, capetele se taie), din care rămân litere (inclusiv cu diacritice), semne de combinare, apostrof drept sau curb și cratimă, cel mult 40 de caractere. Dacă nu rămâne nimic: `BAD_NAME`. Același nume din nou nu schimbă nimic. Schimbarea reală NU urcă `rev` (ecranul nu se mișcă), dar actualizează `updated_at` și scrie `prezentare.demo_name`. O stare citită cu nume lipsă sau gol primește „Ioana”.

**PRZ-17.** **Propoziția pentru QM.** Textul se curăță (capetele tăiate, orice șir de spații devine un singur spațiu). Gol sau nu e text: `EMPTY_SAY`. Mai lung de 400 de caractere (după curățare): `SAY_TOO_LONG`; exact 400 se acceptă. Efectul: `rev` urcă, `say` devine `{rev: noul rev, text}`, iar laptopul este trimis la Event Control (PRZ-18).

**PRZ-18.** **QM trăiește pe Event Control.** La o propoziție sau o comandă de hartă, dacă `href` curent are calea `/control` (cu orice parametri), `href` rămâne neschimbat; altfel devine `/control?ecran=complet`. Pasul curent nu se schimbă.

**PRZ-19.** **Comenzile hărții.** Lista permisă, în ordine: `overview`, `zoom-in`, `zoom-out`, `tour`, `tour-stop`, `follow`, `fly:poarta-1`, `fly:bar-6`, `fly:scena-1`. Orice alta (inclusiv `fly:altundeva`, număr): `BAD_MAP`. O comandă urcă `rev`, pune `map` la `{rev: noul rev, cmd}` și mută laptopul pe Event Control ca la PRZ-18.

**PRZ-20.** **Oprirea.** „Oprește prezentarea” duce starea la „neîncepută” în ce privește pasul și adresa: `step_id` nul, `href` gol, `say` nul, `map` nul; păstrează lungimea, numele clientului demo și `epoch`; urcă `rev`. De la „neîncepută” (nici pas, nici adresă) răspunde `NOT_STARTED`. Laptopul nu este trimis nicăieri: rămâne pe pagina pe care e.

**PRZ-21.** **Pasul care arată biletul.** Când o apăsare de tip salt, înainte sau înapoi aterizează pe un pas cu proprietatea „deschide biletul” (pasul 17) și în rularea curentă a prezentării există un bilet cumpărat cu artist ales (cel mai nou, cu momentul egal sau mai mare decât `epoch`; înainte de pornire, cel mai nou existent), `href` devine pagina acelui bilet; fără bilet rămâne adresa pasului. Butonul „bilet” (fel „bilet”) deschide același bilet; dacă nu există niciun bilet cumpărat în prezentare, apăsarea răspunde „Nimeni nu a cumpărat încă un bilet în prezentarea asta.” / „Nobody has bought a ticket in this pitch yet.” și nu schimbă nimic.

**PRZ-22.** **Confirmarea ecranului.** Laptopul spune ce stare a aplicat prin perechea (`rev`, `epoch`). Se acceptă doar dacă: `rev` este număr întreg, mai mare decât `ack_rev` curent, cel mult `rev`-ul curent, iar `epoch` este identic cu cel curent. Orice altceva (număr nou-întreg, text, mai vechi, din viitor, dintr-o altă rulare) este ignorat în tăcere și starea rămâne cum este. O confirmare acceptată setează `ack_rev` și nu urcă `rev`, deci nu provoacă altă confirmare. Nu scrie jurnal.

**PRZ-23.** **Starea stricată este „neîncepută”.** O înregistrare citită din magazie care nu e obiect, nu are `rev` număr sau nu are `length` valid se citește ca „neîncepută”. Un obiect bun trece neschimbat. Câmpuri invalide din interiorul unui obiect altfel bun se curăță: `step_id` necunoscut devine nul; `href` care nu e în lista adreselor permise sau o pagină de bilet validă devine gol; `say` fără `rev` număr sau `text` șir devine nul; `map` fără `rev` număr sau cu comandă din afara listei devine nul; `ack_rev` ne-număr devine 0; `updated_at` și `epoch` ne-șiruri devin goale; `demo_name` fără rămășițe valide devine „Ioana”. O stare veche fără câmpul `map` se citește cu `map` nul.

**PRZ-24.** **Jurnal pentru fiecare schimbare.** Fiecare schimbare reală scrie o linie din 4.6; o apăsare fără efect sau refuzată nu scrie nimic; `rev`-ul din `data` urmărește exact `rev`-ul stării (1, 2, 3, ... în ordinea apăsărilor).

**PRZ-25.** **Ecranul de scenă este un browser marcat.** Un browser devine ecran de scenă doar prin butonul de pe `/prezentare/ecran` și rămâne așa în acel browser (stocare locală), nu în cont, nu în magazie. Un browser nemarcat nu face nicio cerere spre `/api/prezentare` și nu desenează nimic din chip sau buclă.

**PRZ-26.** **Interogarea.** Un ecran de scenă întreabă la fiecare 700 ms starea; o nouă întrebare nu pornește cât timp cea veche nu s-a terminat; cât timp fila e ascunsă ecranul de scenă tot întreabă (altă fereastră poate fi în față); când fila revine, întreabă imediat. Un răspuns bun pune chipul pe „conectat”; orice eșec, pe „neconectat”.

**PRZ-27.** **Aplicarea unei stări noi.** O stare este nouă când perechea `<epoch>|<rev>` diferă de cea aplicată ultima dată (păstrată în browser). Când e nouă și `href` nu e gol și diferă de adresa curentă (cale plus parametri), ecranul merge la `href` (PRZ-28). Între două apăsări ecranul nu este mutat: o stare deja aplicată nu mai face nimic, chiar dacă prezentatorul a navigat în altă parte cu mouse-ul.

**PRZ-28.** **Cum ajunge ecranul la adresă.** (a) Dacă `href` are altă cale decât pagina curentă: navigare normală între pagini. (b) Dacă are aceeași cale și calea este `/control` (doar parametrii diferă: harta pe tot ecranul, raportul din teren deschis): adresa din bara browserului se schimbă fără reîncărcare și se emite un eveniment prin care camera citește noua vedere din adresă; harta nu se reîncarcă. (c) Dacă are aceeași cale pe orice altă pagină și doar parametrii diferă: reîncărcare completă la noua adresă (acele pagini își citesc adresa doar la încărcare).

**PRZ-29.** **Încălzirea paginilor următoare.** După aplicarea unei stări noi, ecranul preîncarcă paginile către care o apăsare următoare l-ar duce cel mai probabil: adresa pasului următor, a celui anterior (în lungimea aleasă; din „neîncepută” doar a primului) și adresele butoanelor „deschide” ale pasului curent, fără cele a căror cale e chiar pagina curentă. Aceasta ține apăsarea sub două secunde de la telefon la slide-ul următor (măsurat pe serverul local; primul salt, de la o pagină oarecare la un slide, nu e măsurat).

**PRZ-30.** **Confirmare repetată până reușește.** Cât timp `rev` al stării este mai mare decât `ack_rev` și nu e deja în curs o confirmare pentru aceeași pereche, ecranul trimite confirmarea. O confirmare pierdută se retrimite la următoarea interogare; eșecul ei nu e o eroare de arătat nimănui.

**PRZ-31.** **Apăsările nu sunt zgomot.** Liniile `prezentare.*` nu produc notificări pentru niciun rol (organizator, client, artist, echipă, post) și nu schimbă marcajul „s-a schimbat ceva” al fluxului live: pentru fiecare rol lista de evenimente noi rămâne goală și indicatorul de schimbare fals.

**PRZ-32.** **Propoziția ajunge la QM o singură dată.** Ecranul predă propoziția lui QM numai când este pe calea `/control` și numai dacă perechea `<epoch>|<say.rev>` diferă de ultima predată (păstrată în browser). Prima dată când ecranul se uită (marcaj lipsă), propoziția pe care o găsește este veche: se notează ca predată, nu se trimite. O propoziție trimisă când ecranul nu e pe `/control` nu se notează și nu se pierde: se predă când ecranul ajunge acolo. Fereastra lui QM o primește ca și cum ar fi fost scrisă acolo, o singură dată (o reîncărcare a ecranului nu o mai trimite).

**PRZ-33.** **Comanda hărții, la fel.** Predarea comenzii de hartă folosește același tipar (pereche `<epoch>|<map.rev>`, „veche la prima uitare”), dar se oferă indiferent de cale: harta o preia când se montează (poate apărea după comandă, fiindcă ecranul abia a mers pe Event Control). Fiecare comandă ajunge o dată la un singur preluator și se notează ca aplicată.

**PRZ-34.** **Pornirea uită trecutul.** Marcarea unui browser ca ecran de scenă (și demarcarea) șterge din browser perechea aplicată, marcajul propoziției și marcajul comenzii de hartă, precum și orice ofertă în așteptare; deci ecranul merge direct unde e prezentarea acum, iar ce găsește (propoziții, comenzi) este știre veche.

**PRZ-35.** **Stocarea blocată.** Dacă browserul blochează stocarea locală, marcajele se țin în memoria paginii și durează până la reîncărcare.

**PRZ-36.** **Bucla.** Fiecare pas aparține unui moment: pașii 1-2 „miza”; 3-7 „întrebarea”; 8-15 „falsa pistă”; 16-20 „reagățarea”. Momentele vin în ordine, fără întoarceri, toate patru apar. Progresul în moment: 0 la primul pas al lui, 1 la ultimul; 1 când momentul are un singur pas; fără pas: moment nul, index -1, progres 0.

**PRZ-37.** **Anunțul unui moment nou.** Titlul mare pe ecranul de scenă apare 2,6 secunde doar când pasul curent schimbă momentul față de cel anterior (inclusiv la prima pornire); nu la fiecare pas. La oprire nu se anunță nimic.

**PRZ-38.** **Fără mișcare redusă, fără animație.** Intrările eșalonate din 3.2 se aplică doar cu „fără preferință de mișcare redusă”; altfel conținutul este vizibil din prima clipă.

**PRZ-39.** **Textul slide-urilor vine din dicționar.** Fiecare text de pas, de buton, de mișcare și de slide există în dicționarul RO și EN, cu aceleași chei în ambele limbi (cel puțin 150 de chei ale modulului), fără linie lungă sau scurtă de pauză. Nicio cheie de pas nu aparține unui pas inexistent și nicio cheie de pas sau de buton nu e nefolosită. Numele produsului vine dintr-o singură cheie.

**PRZ-40.** **Doar texte de afișat, fără numere inventate.** Numerele de pe slide-uri (2000 de oameni la poartă, 21:45, 75 de mii) sunt cele ale „serii grele” din [modulul 37](37-regie-scenarii.md) și sunt etichetate „o seară imaginată”; slide-urile nu afișează cifre de vânzări sau de public reale.

**PRZ-41.** **Slide-ul necunoscut este 404, după verificarea accesului.** Pentru un nume care nu e în lista slide-urilor, proprietarul vede „pagina nu există”; un neproprietar nu află nici măcar că numele e greșit.

**PRZ-42.** **Prompterul urmărește vocea (pentru telefon).** Algoritmul din 5.9 este partea acestui modul pe care [modulul 34](34-telecomanda.md) o folosește pentru modul „După voce”.

### 5.2 Accesul, pas cu pas

Pagini: poarta ([modulul 01](01-poarta-roluri-qr.md)) răspunde primul. Fără sesiune: redirecționare la `/parola?inapoi=<calea codificată>`. Cu sesiune de rol (orice rol): 403. Cu sesiunea parolei: pagina se deschide. Fiecare pagină verifică totuși ea însăși dreptul „prezentare” (a doua linie de apărare): dacă nu e proprietar, „pagina nu există”.

API: verificarea este făcută de fiecare rută, înaintea oricărei citiri sau scrieri de magazie:

| Situație | Cod | Corp |
|---|---|---|
| Fără sesiune sau cookie fals | 401 | `{"error": "Neautorizat."}` |
| Sesiune de rol (organizator, client etc.), la nivelul rutei | 403 | `{"error": "Doar proprietarul poate folosi telecomanda."}` |
| Sesiune de rol, prin poarta completă a aplicației | 401 (poarta răspunde înaintea rutei) | |
| Proprietar | trece | |

În ambele cazuri magazia nici nu este citită (testul numără citirile: zero).

### 5.3 Comenzile telefonului (ce primește starea)

Telefonul ([modulul 34](34-telecomanda.md)) apasă prin acțiuni de server (nu prin rute API). Fiecare acțiune refuză întâi pe oricine nu e proprietarul (mesaj RO „Doar proprietarul poate folosi telecomanda.”, EN „Only the owner may use the remote.”), înainte de a atinge magazia. Există trei acțiuni: apăsarea unei comenzi, apăsarea unui buton de pas și generarea după selfie. Comenzile de stare (domeniul acestui modul):

| Comandă | Intrare | Verificări în ordine | Rezultat |
|---|---|---|---|
| salt | id de pas | id valid (PRZ-11) | pasul și adresa lui; PRZ-21 la pasul 17 |
| înainte | nimic | există pas următor (PRZ-09) | pasul următor în lungimea aleasă |
| înapoi | nimic | există pas anterior | pasul anterior |
| deschide | adresă | e în lista permisă (PRZ-15) | `href` nou, același pas |
| bilet | cod de bare | forma codului (PRZ-08) | `href` = pagina biletului; altfel `NO_TICKET` |
| lungime | `full` sau `short` | valoare validă (PRZ-14) | lungime nouă |
| propoziție | text | curățare, gol, lungime (PRZ-17) | `say`, adresă pe Event Control |
| nume demo | text | curățare (PRZ-16) | `demo_name` |
| hartă | comandă | e în listă (PRZ-19) | `map`, adresă pe Event Control |
| oprire | nimic | nu e deja oprită (PRZ-20) | „neîncepută” |

Codurile de eroare și mesajele afișate pe telefon (RO / EN):

| Cod | RO | EN |
|---|---|---|
| `AT_END` | „Ești la ultimul pas.” | „You are at the last step.” |
| `AT_START` | „Ești la primul pas.” | „You are at the first step.” |
| `EMPTY_SAY` | „Scrie întâi propoziția.” | „Type the sentence first.” |
| `SAY_TOO_LONG` | „Propoziția e prea lungă. Cel mult 400 de caractere.” | „The sentence is too long. 400 characters at most.” |
| `NOT_STARTED` | „Prezentarea nu a început.” | „The pitch has not started.” |
| `BAD_NAME` | „Scrie un prenume, din litere.” | „Type a first name, in letters.” |
| `NO_TICKET` | „Nimeni nu a cumpărat încă un bilet în prezentarea asta.” | „Nobody has bought a ticket in this pitch yet.” |
| `UNKNOWN_STEP`, `HREF_NOT_ALLOWED`, `BAD_LENGTH`, `BAD_MAP` | „Nu a mers. Apasă din nou.” | „That did not work. Press again.” |
| acțiune refuzată (nu e proprietar) | „Doar proprietarul poate folosi telecomanda.” | „Only the owner may use the remote.” |

Mesajele de reușită arătate pe telefon: după propoziție „Trimis către QM.” / „Sent to QM.”; după hartă „Harta a primit comanda.” / „The map got the command.”; după butonul „deschide” „Trimis către ecran.” / „Sent to the screen.”; după scenariu simplu „Scenariul a pornit. Pașii lui se fac singuri.” / „The scenario has started. Its steps run by themselves.”; după pornirea serii grele „Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.” / „The hard evening is on the screen: Thursday, 21:45, three problems. Everything is simulated.” (urmat, când a fost nevoie, de o propoziție despre sursă sau ceas, vezi [modulul 37](37-regie-scenarii.md)); după oprirea ei „Seara grea s-a oprit. Ceasul și efectele ei sunt la loc.” / „The hard evening has stopped. The clock and its effects are back.”, iar dacă nu era pornită „Seara grea nu e pornită.” / „The hard evening is not on.”; după bilet „Biletul cumpărat de {prenume} e pe ecran.”. După schimbarea numelui clientului demo: „Clientul demo se numește {name}.” / „The demo client is called {name}.”. După aprobarea probei: „Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.” / „The sample is approved. It goes to the thank-you messages for buyers.”; după o destinație: „{name}: bifat.” / „{name}: ticked.” sau „{name}: debifat.” / „{name}: unticked.”.

Un buton de tip „pe telefon”, „selfie” sau „în curând” nu este o apăsare pe server: apăsat prin această acțiune, răspunde „Nu a mers. Apasă din nou.”.

### 5.4 Ecranul de scenă, pas cu pas (ce face un browser marcat)

La fiecare interogare reușită cu starea S:
1. Pasul curent din S (sau nul) merge la bucla de pe ecran (3.5).
2. Dacă perechea `<epoch>|<rev>` a lui S diferă de cea aplicată: se notează ca aplicată, apoi se aplică PRZ-28 dacă `href` nu e gol și diferă de adresa curentă, apoi se preîncarcă paginile din PRZ-29.
3. Dacă `rev` > `ack_rev` și nu e deja în curs o confirmare pentru această pereche: se trimite `POST /api/prezentare` cu `{ack: rev, epoch}`; la terminare, marcajul „în curs” se șterge.
4. Propoziția (PRZ-32): jeton `<epoch>|<say.rev>` (gol când `say` e nul). Dacă browserul nu are încă niciun jeton salvat: se salvează jetonul curent și nu se predă nimic. Altfel, dacă există `say`, jetonul diferă de cel salvat și calea paginii este `/control`: se oferă lui QM.
5. Comanda hărții (PRZ-33), cu același tipar, indiferent de cale.

Predarea către QM: fereastra lui QM se înregistrează pentru propoziții și primește și propoziția care o așteaptă (fereastra poate apărea după propoziție, deoarece camera 3D se încarcă în câteva secunde); la predare jetonul se salvează ca „predat”, ca să nu se mai trimită. Aceeași propoziție oferită de două ori nu se predă de două ori. Același tipar pentru harta 3D.

### 5.5 Ruta `GET /api/prezentare` și `POST /api/prezentare`

`GET`: verifică accesul (5.2), citește magazia, răspunde 200 cu starea. Nu scrie nimic (cinci citiri la rând lasă numărul de schimbări neschimbat).

`POST` cu corp `{ack, epoch}`: verifică accesul; corp care nu e JSON valid: 400 `{"error": "Cerere greșită."}`; corp fără `ack` număr (inclusiv corp nul sau `ack` text): 400 `{"error": "Cerere greșită."}`; în aceste cazuri magazia nu este atinsă. Altfel aplică PRZ-22 într-o singură operație de scriere și răspunde 200 cu starea (cu `ack_rev` urcat sau neschimbată, dacă confirmarea nu e o noutate). Scrie în magazie doar când confirmarea este o noutate.

### 5.6 Ruta `GET /api/prezentare/fapte`

Verifică accesul ca mai sus. Citește magazia și starea; construiește faptele artistului demo `andru`, cu `since` egal cu `epoch` curent (deci „cel mai nou bilet al rulării curente”; înainte de pornire, cel mai nou bilet existent) și cu `demo_name`. Dacă artistul demo nu există: 404 `{"error": "Artistul demo lipsește."}`. Altfel 200 cu obiectul din 4.7. Nu scrie nimic. Telefonul o interoghează la 2 secunde cât timp un pas din 12, 13, 16, 17, 19 e pe ecran; la clipuri în lucru telefonul cere și starea reală a clipului prin ruta de stare a [modulului 35](35-mesaj-artist.md) (`GET /api/mesaj-artist/status?clip=<id>`), fiindcă un clip în lucru nu avansează decât când cineva întreabă HeyGen.

### 5.7 Slide-ul, pas cu pas

1. Cere accesul „prezentare” (404 dacă nu e proprietar).
2. Verifică numele: dacă nu e unul din cele șase, 404.
3. Desenează cadrul (3.2) cu conținutul slide-ului în limba din cookie.
4. Nu face nicio cerere de date; nu are efecte laterale.

### 5.8 Bucla (calcul)

Dat un pas: momentul lui din tabelul 4.3; indexul momentului (0 la 3); progresul = (poziția pasului printre pașii aceluiași moment) împărțită la (numărul acelor pași minus 1), sau 1 dacă momentul are un singur pas. Pașii momentelor: miza {1, 2}; întrebarea {3, 4, 5, 6, 7}; falsa pistă {8, 9, 10, 11, 12, 13, 14, 15}; reagățarea {16, 17, 18, 19, 20}. Umplerea pistei în bara de jos: 1 pentru momentele dinainte, `max(0,12; progres)` pentru cel curent, 0 pentru cele de după. Exemple: pasul 1: moment `miza`, index 0, progres 0; pasul 20: `reagatarea`, index 3, progres 1.

### 5.9 Urmărirea vocii pentru prompter

Folosită de prompterul din [modulul 34](34-telecomanda.md), modul „După voce”.

1. **Cuvintele afișate.** Textul pasului vine ca lista propozițiilor. Fiecare propoziție se desparte la spații; fiecare cuvânt păstrează textul de afișat, cheia de comparare și numărul propoziției (de la 0).
2. **Cheia de comparare.** Se scot diacriticele (descompunere și eliminarea semnelor de combinare), se trece la litere mici, se desparte la spații, se taie de la capetele cuvântului tot ce nu e literă de la a la z sau cifră, se elimină cuvintele rămase goale. Cheia unui cuvânt afișat este primul jeton al lui, sau text gol dacă nu rămâne niciunul. Exemplu: „Așa” are cheia `asa`; „telefon?” are cheia `telefon`; „Întrebare, ÎNTREBARE!” dă `intrebare`, `intrebare`.
3. **Înaintarea.** Pornind de la poziția curentă, pentru fiecare cuvânt auzit (în ordine) se caută potrivirea cu cheia primelor 3 cuvinte neparcurse (fereastra de anticipare este 3, de la poziția curentă inclusiv); la prima potrivire poziția devine cea de după cuvântul potrivit; dacă nu se potrivește, poziția rămâne. Un cuvânt înghițit se sare, dar un cuvânt care apare doar peste fereastră nu se ia drept progres, iar un cuvânt care nu e deloc în text nu mișcă nimic.
4. Exemple: pentru „Așa că ne-am pus o singură întrebare.” urmat de „Poate un singur om să conducă o seară ca asta de pe telefon?”, prima propoziție are 7 cuvinte; auzind „asa ca ne-am pus” de la 0 poziția devine 4; auzind „asa ne-am” de la 0 devine 3 (cuvântul „că” a fost înghițit); auzind doar „telefon” de la 0 rămâne 0 (prea departe); auzind „banana” de la 3 rămâne 3.

### 5.10 Afișarea în limbi

Textul fiecărui element se alege după limba din cookie la fiecare cerere (pe server pentru pagini, pe client pentru chip și buclă). Titlul paginii este cel din introducerea secțiunii 3. Nu există text care să rămână într-o singură limbă.

## 6. Integrări și cazuri limită

### 6.1 Integrări și API-uri ale browserului

- **Stocarea locală a browserului**: trei chei pentru marcajele ecranului de scenă (aplicat, propoziție predată, comandă de hartă aplicată) plus cheia marcajului însuși (valoarea `1` când e marcat). Dacă stocarea e blocată, marcajele trec în memoria paginii (PRZ-35). Un eveniment de stocare dintr-o altă filă a aceluiași browser actualizează starea marcajului.
- **Interogarea**: `GET /api/prezentare` fără memorie (fără cache) la 700 ms; `POST` fără memorie pentru confirmare; `GET /api/prezentare/fapte` la 2000 ms (de telefon); `GET /api/mesaj-artist/status?clip=<id>` pentru a „împinge” un clip în lucru.
- **Navigarea**: istoricul browserului (adăugare de intrare de istoric și un eveniment propriu pentru camera Event Control), navigarea clientului a aplicației și preîncărcarea paginilor.
- **Codul QR**: generat pe server ca imagine vectorială din adresa telecomenzii; nu este nevoie de nicio bibliotecă din partea clientului.
- **Recunoașterea vorbirii a browserului** (Chrome, Safari; doar în prompter, [modulul 34](34-telecomanda.md)): interfața `SpeechRecognition` sau varianta cu prefix `webkit`; în browserele fără ea nu există modul „După voce”.
- **Variabile de mediu** folosite în acest modul: `SCENA_PASSWORD` și `SCENA_SESSION_SECRET` (doar prin poartă, [modulul 01](01-poarta-roluri-qr.md)); modulul nu citește altele. Faptele de la 5.6 depind de configurările lui [modulul 35](35-mesaj-artist.md) (HeyGen, ElevenLabs), dar modulul 36 nu le atinge direct.
- **Timpi**: interogare 700 ms; fapte 2000 ms; anunț moment nou 2600 ms; urmărire în cel mult 5 s (45 s pe harta 3D în browser fără placă grafică); apăsare la slide următor sub 2 s pe server local.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Nimeni nu a pornit prezentarea (stare „neîncepută”), ecran de scenă marcat | laptopul rămâne pe pagina lui, chipul spune „urmează telecomanda”, nu apare nicio buclă |
| Telefonul apasă „Înainte” din „neîncepută” | pasul 1, slide-ul `seara`, `rev` 1, `epoch` = momentul apăsării |
| „Înainte” la pasul 20 | răspuns `AT_END`, starea neschimbată, ecranul nu se mișcă |
| „Înapoi” la pasul 1 sau din „neîncepută” | `AT_START`, nimic scris |
| Lungimea schimbată pe un pas din afara versiunii scurte | pasul rămâne; următoarea apăsare merge la cel mai apropiat vecin al versiunii scurte (PRZ-10) |
| Aceeași lungime apăsată din nou | nimic nu se scrie, nici în jurnal |
| Adresă străină cerută de „deschide” | `HREF_NOT_ALLOWED`, nimic scris; prezentatorul vede „Nu a mers. Apasă din nou.” |
| Slide inexistent în adresă | 404 „Pagina nu există” (limba cookie-ului), după verificarea accesului |
| Ecranul pierde rețeaua | chipul trece pe „neconectat”, ecranul rămâne unde e; la revenire aplică starea curentă dacă e nouă |
| Confirmarea se pierde | ecranul o retrimite la următoarea interogare; telefonul vede „Ecranul nu a răspuns încă” până atunci (modulul 34) |
| Prezentatorul dă clic pe laptop și navighează în altă parte | aplicația nu îl mută înapoi până la următoarea stare nouă (PRZ-27) |
| Reîncărcarea ecranului de scenă | marcajul rămâne; aplicatul rămâne; propoziția nu se retrimite lui QM (PRZ-32); ecranul rămâne pe Event Control |
| Reset („Pornește de la zero”) în timpul prezentării | starea devine „neîncepută”; la următoarea apăsare `rev` reîncepe de la 1 cu `epoch` nou, deci ecranul îl deosebește de rularea veche chiar dacă `rev` e egal |
| Același browser marcat, alt browser nemarcat al aceluiași proprietar | cel nemarcat nu face nicio cerere spre `/api/prezentare` (verificat în testul de browser) |
| Organizator cu codul pe un proiector deschide `/prezentare/s/seara` | 403; nu poate muta ecranul |
| Cineva trimite 5 citiri la rând pe `GET /api/prezentare` | nicio scriere (contorul de schimbări neschimbat) |
| Propoziție exact de 400 de caractere | se acceptă; 401 se refuză cu `SAY_TOO_LONG` |
| Propoziție cu spații multiple și la capete | se curăță la un spațiu, capete tăiate |
| Comandă de hartă când ecranul e pe slide | ecranul este trimis întâi pe Event Control; apoi harta preia comanda |
| Prezentare oprită în timp ce chipul e pornit | bucla dispare (fără pas), chipul rămâne, ecranul rămâne pe pagina pe care e |
| Fila ecranului de scenă ascunsă | interogarea continuă (PRZ-26) |
| Bilet cumpărat înainte să înceapă rularea | nu se ia în seamă la pasul 17 (doar biletele cu moment mai mare sau egal cu `epoch`), decât dacă `epoch` e gol, caz în care se ia cel mai nou existent |
| `GET /api/prezentare/fapte` fără artistul demo | 404 „Artistul demo lipsește.” |

### 6.3 Precizări

Precizările câștigă asupra secțiunilor anterioare.

1. **20 de pași, nu 18; 10 pași în versiunea scurtă, nu 8.** Câteva texte din dicționar (nota „Toți cei 18 pași, cam 13 minute.” / „All 18 steps, about 13 minutes.”, nota „8 pași, cam 5 minute.” / „8 steps, about 5 minutes.”, și introducerea „Conduci prezentarea în 18 pași de pe telefon, iar laptopul de pe scenă urmează.” / „You lead the pitch in 18 steps from the phone, and the laptop on stage follows.”) au rămas de la o versiune mai veche. Codul și testele au 20 și 10; cine reconstruiește trebuie să scrie în dicționar 20 și 10 în aceste trei texte (modulul 34 le arată), nu 18 și 8. Stările „Pasul {at} din {of}” de pe telefon folosesc 20.
2. **Interogarea.** Comentariile din vechiul cod spun „o dată pe secundă”; valoarea reală, pe care trebuie să o folosești, este 700 ms.
3. **Nume de câmpuri.** Dosarul scrie `step_id`, `ack_rev`, `updated_at`, `demo_name` (snake_case). Pe rețea sunt aceleași trei perechi telefon, server, laptop; construitorul alege denumirile cu condiția să fie identice pe toate.
4. **Textul butonului `studio`.** Este „Fă un clip în Studio” / „Make a clip in the Studio”; butonul deschide pagina de demo a Studioului fanilor.
5. **Mesajul `BAD_NAME`.** Este „Scrie un prenume, din litere.” / „Type a first name, in letters.”; apare pe telefon când numele curățat rămâne gol.
6. **Roluri la API prin poartă.** În testele de unitate ale rutei, un organizator primește 403 (`Doar proprietarul poate folosi telecomanda.`); în testele de browser, prin poarta completă, același rol primește 401 pe `/api/prezentare`. Ambele sunt corecte: poarta decide primul, ruta e a doua linie. Un cookie cu semnătură greșită: 401.
7. **Fără tastatură.** Nu există și nu trebuie construite scurtături de tastatură pe slide-uri (ex. săgeți); telefonul este singura telecomandă.
8. **Interogare, nu conexiune permanentă.** Se alege interogarea la 700 ms, fiindcă platforma de găzduire nu garantează conexiuni de lungă durată și fiindcă o citire mică de o înregistrare e ieftină. Nu trebuie înlocuită cu web socket în acest modul.
9. **Slide-urile și „camera lui QM”.** Pașii 4 la 8 și 12 la 17 nu sunt slide-uri: laptopul arată paginile reale ale aplicației (Event Control, artistul, organizatorul, magazinul), nu imagini.
10. **Ecranul de raport instantaneu.** Adresa `/control?ecran=complet&raport=incident` este doar o adresă permisă; felul în care Event Control deschide raportul din teren este în [modulul 08](08-event-control.md) și [37](37-regie-scenarii.md).
11. **Prima apăsare după reset.** La prima schimbare după un reset, `epoch` și `rev` pornesc din nou: `rev` 1, `epoch` momentul apăsării; ecranul vechi cu aceeași valoare `rev` dar alt `epoch` este tratat ca stare nouă.
12. **Același text pentru accesibilitate și pentru ecran.** Eticheta „Slide: {titlu}” folosește titlul pasului, deci se schimbă cu limba.
13. **Mărimi.** Valorile de mărime ale textelor (minim, procent din lățime, maxim) sunt cele ale designului din 3.2; construitorul poate păstra aceleași valori sau alte valori fluide, cu condiția ca ecranul de 1440 de pixeli să arate slide-ul pe toată lățimea (testul de browser verifică lățimea de 1440 și înălțimea peste 820 de pixeli pentru un ecran de 1440 pe 900).

## 7. Criterii de acceptare

Testele sunt grupate pe fișier de teste; „Scenariul de browser 34” este scenariul telecomenzii, din care aici se iau doar cele care țin de scenă, slide-uri și acces (restul sunt în [modulul 34](34-telecomanda.md)).

### 7.1 Grupul de teste „scenariul: 20 de pași în 7 mișcări”

- Dacă se citește lista pașilor, atunci ordinea este: seara, fraza, cinci, intrarea, poarta, barul, scandalul, tranzitia, stratul, legatura, artistul, pagina, aprobarea, roata, clipul, cumparare, arata-bilet, codurile, biletul, cererea, cu 20 de id-uri unice.
- Dacă se compară cu pașii turului ghidat, atunci niciun id nu se repetă.
- Dacă se citesc mișcările, atunci sunt 1,2,2,3,3,3,3,3,4,4,5,5,5,5,5,5,5,6,6,7 și fiecare dintre cele șapte mișcări are cel puțin un pas.
- Dacă se cere versiunea scurtă, atunci pașii sunt 1, 2, 4, 5, 12, 13, 16, 17, 19, 20; versiunea întreagă are 20.
- Dacă se citesc adresele, atunci pașii 1, 2, 3, 9, 14, 20 duc la slide-urile din lista celor șase în ordine; 4 la 8 la `/control?ecran=complet`; 10 la `/consola/integrare`; 11 la `/demo/client`; 12 la `/artist/andru`; 13 la `/consola/mesaj-artist`; 15 la `/campanii/campaign%3Abeach-please-2027-clipuri`; 16 la `/magazin`; 17 la `/consola/mesaj-artist`; 18 la `/qr`; și numai pasul 17 are proprietatea „deschide biletul”.
- Dacă se întreabă dacă „seara” este un nume de slide, atunci e adevărat; pentru „altceva”, fals.
- Dacă se citesc acțiunile, atunci id-urile sunt unice în pas, scenariile pomenite există în Regie, scenariile sunt exact `seara-grea` (pasul `intrarea`) și `un-clip-explodeaza` (pasul `clipul`), iar cele patru propoziții pentru QM sunt cele din 4.3, în ordine.
- Dacă se caută butoane „în curând”, atunci nu există niciunul; singura „oprire de scenariu” este `opreste-seara` la pasul 4.
- Dacă se citesc acțiunile pasului „scandalul”, atunci tipurile sunt, în ordine, „deschide”, „propoziție”, „deschide”; adresa raportului din teren este în lista permisă.
- Dacă se calculează adresele apropiate, atunci de la „scandalul” (întreg) sunt `/control?ecran=complet` și adresa raportului; de la „fraza” (întreg) sunt `/prezentare/s/cinci` și `/prezentare/s/seara`.
- Dacă se citesc textele pașilor, butoanelor și mișcărilor, atunci fiecare există în română și engleză; în dicționar sunt peste 150 de chei `pz.`; cheile românești și englezești sunt aceleași; nu există linii lungi sau scurte de pauză; nicio cheie de pas aparține unui pas inexistent; nicio cheie de pas sau de buton nu rămâne nefolosită.
- Dacă se citește numele produsului, atunci este „Cue Drop” în ambele limbi, dintr-o singură cheie, și niciun alt text al modulului nu conține cuvântul „Scena”.

### 7.2 Grupul de teste „starea: pași, lungime, rev”

- Dacă starea e „neîncepută”, atunci `rev` 0, lungime întreagă, fără pas, fără adresă, fără propoziție, `ack_rev` 0; „Înapoi” dă `AT_START`.
- Dacă se apasă „Înainte” din „neîncepută”, atunci `rev` 1, pasul `seara`, adresa `/prezentare/s/seara`, `updated_at` și `epoch` egale cu momentul; „Înapoi” de acolo dă `AT_START`.
- Dacă se apasă „Înainte” de 20 de ori, atunci se parcurg cei 20 de pași în ordine, `rev` crește cu 1 la fiecare, adresa fiecărui pas e cea din tabel; a douăzeci și una dă `AT_END`; „Înapoi” de la ultimul duce la `biletul`.
- Dacă lungimea e scurtă și se apasă „Înainte” până la capăt, atunci pașii văzuți sunt 1, 2, 4, 5, 12, 13, 16, 17, 19, 20; „Înapoi” de la ultimul duce la `biletul`.
- Dacă se stă pe un pas din afara versiunii scurte, atunci vecinii sunt cei mai apropiați din versiunea scurtă: de la `legatura` înainte `pagina` și înapoi `poarta`; de la `cinci` înainte `intrarea` (și în versiunea întreagă tot `intrarea`); de la `fraza` înainte, în versiunea întreagă `cinci`, în cea scurtă `intrarea`.
- Dacă se sare la `intrarea` din „neîncepută”, atunci `rev` 1, pasul `intrarea`, adresa `/control?ecran=complet`; dacă id-ul e `shop`, gol, nul, 4 sau un obiect, atunci `UNKNOWN_STEP`.
- Dacă se setează aceeași lungime, atunci starea e același obiect (nicio schimbare); dacă se setează `short`, atunci `rev` 2, pasul păstrat, `updated_at` nou, `epoch` păstrat; `medie` dă `BAD_LENGTH`.
- Dacă se deschide `/consola/clipuri` de pe pasul `clipul`, atunci `rev` crește, pasul rămâne, adresa e cea nouă; dacă se cere una străină (`https://example.test/`, `//example.test`, `/consola/oameni`, `/control`, `/parola`, `/prezentare/s/altceva`, `/qr?act=x`, `javascript:...`, gol, nul, 7), atunci `HREF_NOT_ALLOWED` și adresa nu e în lista permisă; fiecare adresă de pas și de buton „deschide” este în listă și e o cale a acestui site (începe cu `/` și o literă).
- Dacă se trimite o propoziție cu spații multiple, atunci textul e curățat, `rev` urcă, `say.rev` e noul `rev`, adresa e `/control?ecran=complet`; o a doua propoziție primește alt `rev`; goală, doar spații sau număr dă `EMPTY_SAY`; 401 de „a” dă `SAY_TOO_LONG`; 400 de „a” e acceptat întreg.
- Dacă ecranul confirmă pe rând 1 și 2 cu `epoch`-ul corect, atunci `ack_rev` devine 1, apoi 2; reconfirmarea unui `rev` mai mic sau egal nu schimbă nimic; `rev` din viitor, `epoch` străin, `rev` text sau 1,5 sunt ignorate; confirmarea 0 pe starea „neîncepută” e ignorată; jetonul stării este „<epoch>|<rev>”.
- Dacă se oprește prezentarea de pe `poarta` după propoziție și lungime scurtă, atunci `rev` 4, fără pas, fără adresă, fără propoziție, lungimea scurtă păstrată; oprirea din „neîncepută” dă `NOT_STARTED`.
- Dacă o stare stricată (nul, nedefinit, text, număr, `{}`, `rev` text, lungime necunoscută) e citită, atunci e „neîncepută”; una bună dusă prin JSON se întoarce egală; un pas necunoscut sau o adresă străină din interior se curăță la pas nul și adresă goală.

### 7.3 Grupul de teste „starea în stoc: jurnal, citire fără scriere, reset”

- Dacă magazia e goală, atunci starea e „neîncepută”, citirea de două ori nu schimbă contorul de schimbări și jurnalul rămâne gol.
- Dacă se fac opt apăsări (înainte, salt la `poarta`, propoziție, lungime scurtă, înapoi, salt la `clipul`, deschidere, oprire), atunci jurnalul are, în ordine, `prezentare.step`, `.step`, `.said`, `.length`, `.step`, `.step`, `.opened`, `.stopped`; `rev` din `data` este 1 la 8; fiecare linie are actor `owner`, `synthetic` fals, o etichetă care începe cu „Telecomanda: ” și se termină cu punct, fără linii de pauză, nume de tip sau „undefined”; prima etichetă este „Telecomanda: pasul 1 din 20.”, a cincea „Telecomanda: pasul 4 din 20.”.
- Dacă o apăsare e refuzată sau fără efect (înapoi la început, adresă străină, id necunoscut, lungime întreagă din întreagă, propoziție goală, oprire din „neîncepută”), atunci nici starea, nici jurnalul nu se schimbă.
- Dacă ecranul confirmă o stare, atunci se scrie o dată și nu apare nicio linie de jurnal nouă; reconfirmarea, o confirmare din viitor sau cu alt `epoch` nu mai scriu.
- Dacă se fac apăsări (înainte, propoziție), atunci niciun rol (organizator, client, artist, echipă, post) nu vede evenimentul `prezentare.*` și fluxul live nu raportează schimbări.
- Dacă se face reset, atunci previzualizarea afișează un rând „scenarii” cu 1 șters și 0 restaurate; după reset starea e „neîncepută” și nu rămâne nicio linie `prezentare.*`; o apăsare după reset pornește la `rev` 1 cu `epoch` nou, iar jetonul diferă de cel vechi.

### 7.4 Grupul de teste „acces: doar proprietarul”

- Dacă un organizator, client, artist, echipă sau post cere `/telecomanda`, `/prezentare/ecran`, `/prezentare/s/seara` sau `/api/prezentare`, atunci poarta nu îl lasă (răspuns negativ pentru fiecare combinație rol-cale).
- Dacă se verifică dreptul „prezentare”, atunci proprietarul îl are, organizatorul nu, fără sesiune nu.

### 7.5 Grupul de teste „GET /api/prezentare”

- Dacă cererea nu are sesiune, are cookie fals sau e a organizatorului, atunci răspunsul este 401 (fără sesiune și cookie fals) sau 403 (organizator, la nivelul rutei), iar magazia nu e citită nici măcar o dată.
- Dacă proprietarul cere starea, atunci 200, antet `Cache-Control: no-store`, corp egal cu starea „neîncepută” pe magazie goală; după un salt la `intrarea`, corpul are `rev` 1, pasul `intrarea`, adresa `/control?ecran=complet`, `ack_rev` 0; cinci citiri la rând nu schimbă contorul de schimbări.

### 7.6 Grupul de teste „POST /api/prezentare (confirmarea ecranului)”

- Dacă lipsește sesiunea, e a organizatorului, corpul nu e JSON, `ack` e text sau corpul e nul, atunci 401, 403, 400, 400, 400 în această ordine și magazia nu e atinsă (zero operații de scriere).
- Dacă proprietarul trimite `{ack: 1, epoch}` corect după o schimbare, atunci 200 cu starea având `rev` 1 și `ack_rev` 1, iar magazia are `ack_rev` 1.

### 7.7 Grupul de teste „paginile și acțiunile își verifică singure sesiunea”

- Dacă se citesc paginile telecomenzii, ecranului de scenă și slide-urilor, atunci fiecare cere dreptul „prezentare” înainte de orice.
- Dacă se citesc cele trei acțiuni de server ale telecomenzii, atunci fiecare refuză neproprietarul înainte de prima atingere a magaziei (citire sau scriere).
- Dacă se citește urmăritorul de scenă, atunci nu face nimic într-un browser nemarcat (nu întreabă, nu desenează), interogarea e oprită cât ecranul nu e marcat și cererile sunt fără memorie.

### 7.8 Grupul de teste „harta 3D, din telecomandă” (stare)

- Dacă se citește lista comenzilor, atunci este `overview, zoom-in, zoom-out, tour, tour-stop, follow, fly:poarta-1, fly:bar-6, fly:scena-1`; `fly:altundeva` și 42 dau `BAD_MAP`.
- Dacă se trimite `tour` după pasul `seara`, atunci `rev` crește cu 1, `map` este `{rev: noul rev, cmd: "tour"}`, adresa devine `/control?ecran=complet`.
- Dacă se trimite `zoom-in` când adresa e deja pe Event Control, atunci adresa rămâne.
- Dacă se oprește după o comandă, atunci `map` e nul; o stare veche fără `map` se citește cu `map` nul; `map` cu comandă necunoscută se curăță la nul; una bună trece.
- Dacă se trimite `fly:bar-6` prin magazie după un salt la `poarta`, atunci `map.cmd` e `fly:bar-6` și există linie `prezentare.map`.

### 7.9 Grupul de teste „prompterul urmărește ce spui” (algoritm)

- Dacă se desparte textul în cuvinte, atunci primul e „Așa” cu cheia `asa` pe propoziția 0, ultimul „telefon?” cu cheia `telefon` pe propoziția 1, iar prima propoziție are 7 cuvinte.
- Dacă se compară „Întrebare, ÎNTREBARE!”, atunci rezultatul e `intrebare`, `intrebare`.
- Dacă se aude „asa ca ne-am pus” de la 0, atunci poziția e 4.
- Dacă se aude „asa ne-am” de la 0, atunci poziția e 3; „telefon” de la 0 lasă 0.
- Dacă se aude „banana” de la 3, atunci rămâne 3.

### 7.10 Grupul de teste „bucla pitch-ului”

- Dacă se citesc momentele, atunci sunt `miza, intrebarea, falsa-pista, reagatarea`.
- Dacă se parcurg pașii, atunci momentele vin în ordine fără întoarceri, toate patru apar; `seara` e `miza`, `poarta` e `intrebarea`, `tranzitia` e `falsa-pista`, `cererea` e `reagatarea`.
- Dacă se calculează progresul, atunci fără pas e (nul, -1, 0); `seara` e (`miza`, 0); `cererea` e (`reagatarea`, 3, 1).

### 7.11 Grupul de teste „bucla pe ecranul de scenă”

- Dacă se desenează cu pasul `tranzitia` fără anunț, atunci există elementul `stage-loop`, momentul `falsa-pista` are `aria-current="step"`, iar titlul mare lipsește.
- Dacă se desenează cu anunț, atunci există `stage-loop-title` cu textul „Falsa pistă” și „3 / 4”.
- Dacă se desenează cu anunț și fără bară (Event Control), atunci există titlul și nu există lista `prompter-loop`.
- Dacă nu există pas, atunci nu se desenează nimic (șir gol).

### 7.12 Grupul de teste „prompterul de pe telefon” (bara buclei)

- Dacă se desenează bara buclei pe pasul `poarta`, atunci apar cele patru nume (Miza, Întrebarea, Falsa pistă, Reagățarea) și `intrebarea` are `aria-current="step"`; fără pas, niciun element nu are `aria-current`. (Textul fiecărei propoziții de spus este în [modulul 34](34-telecomanda.md).)

### 7.13 Grupul de teste „telecomanda: harta 3D și vocea către QM” (comenzile)

- Dacă se desenează panoul hărții, atunci sunt nouă butoane cu numele din dicționar: „Vedere de ansamblu”, „Apropie”, „Depărtează”, „Tur cinematic”, „Oprește turul”, „Urmărește oamenii trimiși”, „Zboară la poarta de nord-vest”, „Zboară la barul 6”, „Zboară la scena mare”. (Restul panoului este în [modulul 34](34-telecomanda.md).)

### 7.14 Scenariul de browser 34 (părțile acestui modul)

- Dacă cineva fără sesiune cere `/api/prezentare` (GET sau POST), atunci primește 401; dacă cere `/telecomanda`, ajunge la `/parola?inapoi=%2Ftelecomanda` și nu vede telecomanda.
- Dacă un organizator sau un client cere `/telecomanda`, `/prezentare/ecran` sau `/prezentare/s/seara`, atunci primește 403; `GET` și `POST` pe `/api/prezentare` dau 401.
- Dacă laptopul (1440 pe 900) deschide `/prezentare/ecran`, atunci inițial chipul lipsește; după apăsarea „Acest ecran urmează telecomanda”, chipul arată „Ecran de scenă · urmează telecomanda” și `stage-setup` are `data-on="true"`; după 1,5 secunde fără apăsare adresa rămâne `/prezentare/ecran`.
- Dacă telefonul apasă „Înainte”, atunci laptopul ajunge la `/prezentare/s/seara` în cel mult 5 secunde, telefonul arată „Pasul 1 din 20”, starea „Ecranul a urmat”, nu mai arată indiciul de pornire, iar în cardul pasului stă „Azi, organizatorul află de ele prin stație, cu minute întârziere.”
- Dacă slide-ul `seara` e pe ecran, atunci elementul principal are `data-slide="seara"`, conține „21:45, joi”, cele trei linii sunt vizibile („O coadă de 2000 de oameni la o poartă”, „Un bar aproape gol”, „Un scandal în mulțime”), nu există antet de site, nota „demo” e vizibilă, chipul e vizibil, lățimea e 1440 și înălțimea peste 820.
- Dacă telefonul sare la pasul 4, atunci laptopul ajunge la `/control?ecran=complet` (în cel mult 45 de secunde), telefonul arată „Pasul 4 din 20”, iar harta e vizibilă; chipul rămâne vizibil.
- Dacă telefonul trimite o propoziție pregătită la pasul 5, atunci fereastra lui QM de pe scenă se deschide, afișează propoziția ca întrebare și QM răspunde; QM a fost întrebat exact o dată; o propoziție liberă scrisă pe telefon ajunge la fel; o reîncărcare a ecranului de scenă nu o retrimite și ecranul rămâne pe `/control?ecran=complet`.
- Dacă lungimea e scurtă și telefonul apasă „Înainte” de la `fraza`, atunci laptopul ajunge pe `/control?ecran=complet` (nu pe `cinci`); „Înapoi” îl aduce pe `/prezentare/s/fraza`; cu lungimea întreagă „Înainte” duce la `cinci` și slide-ul are cele cinci cuvinte Control, Organizare, Artiști, Fani, Integrare.
- Dacă telefonul sare la stratul, legătura, pagina, aprobarea, roata, clipul, codurile, cererea, atunci laptopul ajunge la `/prezentare/s/stratul`, `/consola/integrare`, `/artist/andru`, `/consola/mesaj-artist`, `/prezentare/s/roata`, adresa campaniei, `/qr`, `/prezentare/s/cererea`, fiecare în cel mult 5 secunde și fără pagină 404; pe ultimul slide elementul `pitch-ask` conține „Cererea” și „De completat înainte de prezentare.”; telefonul arată „Pasul 20 din 20”; „Înainte” de la ultimul pas spune „Ești la ultimul pas.” și rămâne pe `cererea`.
- Dacă telefonul sare la `biletul` și apasă butonul `coduri`, atunci laptopul ajunge la `/consola/mesaj-artist`, apoi la `/qr`, iar pasul rămâne `biletul`; niciun buton nu e „în curând”; butonul „bilet” e al tipului „bilet” și e dezactivat câtă vreme nimeni n-a cumpărat un bilet în prezentare, iar faptele arată „Niciun bilet cumpărat încă în prezentarea asta.”
- Dacă telefonul sare printre `seara`, `fraza`, `cinci`, `fraza`, atunci de la apăsare la pagina nouă trec sub două secunde pe serverul local, pentru ultimele trei salturi.
- Dacă telefonul pornește „Seara grea”, atunci pe ecranul de scenă apar eticheta de simulare, ceasul 21:4x și cele trei probleme (detaliile sunt în [modulul 37](37-regie-scenarii.md)); apăsat din nou, scenariul pornește de la capăt.
- Dacă telefonul deschide raportul din teren la pasul 7, atunci adresa ecranului devine `/control?ecran=complet&raport=incident` fără reîncărcarea hărții și cardul incidentului se vede; „Oprește seara grea” oprește totul (modulul 37).

### 7.15 Scenariul de browser 36 „telecomanda: prima frază” și 43 „telecomanda: harta”

- Dacă ecranul de scenă e marcat și telefonul trimite prima propoziție, atunci laptopul ajunge la `/prezentare/s/seara` și chipul e vizibil (detalii ale primului minut în [modulul 34](34-telecomanda.md)).
- Dacă ecranul de scenă e deschis pe `/prezentare/ecran` și se apasă `stage-enable`, atunci o comandă de hartă de pe telefon mută laptopul pe Event Control și harta preia comanda (detalii în [modulul 34](34-telecomanda.md)).

## 8. Prompt de construcție

> Construiește modulul 36 „Prezentare pe ecrane (slide-uri)” al aplicației Cue Drop, de la zero, fără cod preexistent. Module deja construite: [02 Magazia de date](02-magazie-date.md) (colecția `prezentare` și jurnalul), [01 Poarta](01-poarta-roluri-qr.md) (rolul de proprietar și regula POA-42), [03 Cadrul aplicației](03-cadru-limba-tur.md) (aspect, nota „demo”, RO/EN, antetul), [08 Event Control](08-event-control.md) și [10 QM](10-qm.md) (pagina `/control` și fereastra lui QM, care primesc propoziții și comenzi). Urmează fișierele de bază [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și structura din [../02-stack-si-conventii.md](../02-stack-si-conventii.md).
>
> Pași, în ordine: (1) scenariul de pași din secțiunea 4.3 și 4.4 (20 de pași, 7 mișcări, versiunea scurtă, adrese, butoane, texte RO/EN, lista adreselor permise din PRZ-07 și PRZ-08); (2) starea și funcțiile ei pure din secțiunile 4.2 și 5.1 (PRZ-09 la PRZ-23), toate fără ceas propriu: momentul vine de la apelant; (3) înregistrarea în colecția `prezentare` cu cheia `state`, comenzile din 5.3 și jurnalul din 4.6 (PRZ-24, PRZ-31); (4) ruta `GET`/`POST /api/prezentare` și `GET /api/prezentare/fapte` din 5.5, 5.6 și 4.7, cu verificarea accesului din 5.2; (5) cele șase slide-uri din 3.2, cu textele exacte și geometria roții; (6) pagina `/prezentare/ecran` din 3.1, comutatorul de marcare și codul QR; (7) comportamentul ecranului de scenă din 5.4 (interogare la 700 ms, aplicare, confirmare, predarea propoziției și a comenzii de hartă, încălzirea paginilor), chipul 3.4 și bucla 3.5 cu calculul din 5.8; (8) algoritmul prompterului din 5.9; (9) completarea dicționarelor RO și EN.
>
> Reguli nenegociabile: doar proprietarul are acces (PRZ-01); citirea nu scrie (PRZ-03); o apăsare fără efect nu scrie nimic (PRZ-13); `rev` urcă cu 1 la fiecare schimbare, nu și la numele clientului demo sau la confirmare (PRZ-12, PRZ-16, PRZ-22); numai adresele din listă sunt permise (PRZ-07); propoziția ajunge la QM o singură dată (PRZ-32); ecranul nu mută pagina între două apăsări (PRZ-27); fără scurtături de tastatură pe slide-uri (6.3 punctul 7); numele produsului dintr-o singură cheie (PRZ-39); fără em dash în niciun text; texte de interfață exact ca în secțiunea 3 și 4; fără cifre inventate (PRZ-40). Precizările din 6.3 câștigă asupra restului. Scrie teste pentru fiecare linie din secțiunea 7 folosind datele din 4.5; ai terminat când toate trec.

## 9. Prioritate la demo

**Important.** Fără acest modul demo-ul rămâne o aplicație de pagini deschise manual: telefonul nu are ce conduce. Cu el, prezentarea de pe scenă este condusă cu un deget, iar sala vede slide-uri curate și pagini reale. Este „important” și nu „obligatoriu”, fiindcă toate paginile pe care le arată merg și fără el (prezentatorul poate naviga manual), și fiindcă modulul 34 (telecomanda) este cel pe care se uită juriul; modulul 36 e motorul lui.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Lista pașilor (4.3, cu 20 de adrese și versiunea scurtă), starea cu „Înainte”, „Înapoi”, salt, oprire și `rev` (PRZ-02, 04, 09 la 14, 20, 23); `GET /api/prezentare` și confirmarea; slide-urile `seara`, `fraza`, `cererea` cu textele din dicționar; pagina `/prezentare/ecran` cu butonul de marcare; ecranul urmărește starea și ajunge la pagina nouă; acces doar pentru proprietar | 4 ore |
| Bun | Toate cele șase slide-uri cu animațiile și roata, chipul de stare, propoziția pentru QM și comanda hărții cu predare o singură dată (PRZ-17 la 19, 32, 33), lista adreselor permise și pagina biletului, jurnalul `prezentare.*`, codul QR către telecomandă, versiunea scurtă, resetul, testele de unitate și de rută | 9 ore |
| Complet | Totul din „Bun” plus: bucla pe ecran cu titlul mare și bara (3.5, PRZ-36 și 37), ruta `fapte` cu toate câmpurile, preîncălzirea paginilor, algoritmul prompterului (5.9), comportamentul cu stocare blocată și cu fila ascunsă, toate cazurile limită din 6.2, scenariul de browser 34 (părțile din 7.14) | 15 ore |
