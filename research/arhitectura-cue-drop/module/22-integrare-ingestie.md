# Modulul 22: Integrare și ingestie de date live

Prioritate la demo: **important**. Depinde de: [02 Magazia de date](02-magazie-date.md), [08 Event Control](08-event-control.md). Folosește și: [01 Poarta, rolurile și codurile QR](01-poarta-roluri-qr.md) (poarta cu parolă și rolurile), [04 Start, ghid de testare și resetare](04-start-reset.md) (datele demo), [06 Structura evenimentului](06-structura-decizii.md) (punctele de lucru, posturile, perimetrul), [07 Harta 3D](07-harta-3d.md) (zonele perimetrului), [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (pontajul „Sunt la post”, producătorul `teren`), [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (lista de produse a unui bar sau stand), [17 Venituri, parteneri și raportul](17-venituri-parteneri-raport.md) (citește plățile live), [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md) (magazinul stand-in, ale cărui comenzi pleacă prin emițător), [25 Biletul meu și locația cu acord](25-bilet-locatie.md) (harta de căldură din pinguri), [37 Regie și scenarii demo](37-regie-scenarii.md) (pagina `/regie`, în care stă panoul emițătorului).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături (RO | EN). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `gate_scan`, `received_at`) sunt nume de tipuri de eveniment, de câmpuri sau de colecții, adică denumiri pe care le alegem noi; nu sunt cod. Antetele HTTP și rutele API sunt scrise ca atare, fiindcă un sistem din afară trebuie să le trimită identic. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Ușa de evenimente” este ruta `POST /api/ingest/events`. „Producătorul” este un sistem care trimite evenimente (porțile, cashless-ul, aplicația, platforma de bilete, telefonul unui post, emițătorul demo). „Oglinda” este copia comenzilor și a biletelor pe care Scena o ține din ce îi spune platforma de bilete. Sumele sunt în bani (1 leu are 100 de bani). Toate momentele sunt în ora Bucureștiului pe ecran și în UTC la păstrare, dacă nu scrie altfel. Acest modul nu conține cod: algoritmii sunt descriși în cuvinte, tabele și exemple cu numere.

## 1. Scop

Acest modul face ca numerele din Event Control să poată veni din evenimente reale, nu doar din simulare, și arată asta pe două pagini. Face șapte lucruri:

1. **Ușa de evenimente.** O rută pentru mașini, `POST /api/ingest/events`, prin care un sistem din afară trimite loturi de 1 până la 500 de evenimente, cu o cheie pe producător. Există zece tipuri de evenimente: șase de teren (`gate_scan`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_gate`) și patru ale platformei de bilete (`order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded`). Fiecare eveniment este verificat strict și judecat separat, iar răspunsul spune câte au intrat, câte erau reluări și, pentru fiecare respins, indexul și motivul.
2. **Idempotență și ceas.** Același `id` trimis a doua oară nu schimbă nimic. Ora trimisă de sistemul din afară (`ts`) este judecată față de ora la care lotul a ajuns la ușă (`received_at`), citită de server, nu față de ceasul demo.
3. **Două rute de sănătate.** `GET /api/ingest/health` (se poate atinge magazia de evenimente și când a sosit ultimul eveniment) și `GET /api/ingest/reference` (identificatorii porților, barurilor, standurilor, produselor, celulelor, zonelor și posturilor Scenei, ca să nu ghicească un integrator).
4. **Magazia de evenimente și agregatele.** Evenimentele de teren se păstrează fără nicio persoană și se adună pe minut și pe zi festival. Evenimentele de bilete nu se adună pe minut: ele schimbă oglinda comenzilor și a biletelor.
5. **Numerele live din Event Control.** Cât sursa de date este „Live”, telemetria ecranului se calculează din agregate: intrați, ieșiți, înăuntru, ritm și coadă la porți, public pe sectoare și pe scene, stoc, plăți pe minut, cozi la baruri, locație. Ce nu poate spune niciun eveniment (cozi, blocuri sanitare) este marcat ca estimare. Fără evenimente, ecranul spune „fără date”, nu arată zerouri ca fapte; după două minute fără evenimente, spune de când.
6. **Emițătorul demo.** Un generator determinist care transformă simularea în evenimente individuale și le trimite prin aceeași ușă, cu cheia lui, ca orice sistem real; plus comenzile și biletele magazinului stand-in, trimise ca evenimente de bilete. Așa se vede că simularea poate fi înlocuită cu date reale fără să se schimbe un ecran.
7. **Două pagini de consolă.** `/consola/integrare` („Integrare”) spune cum stă Cue Drop peste platforma de bilete: ce vine de la ea, ce adaugă Cue Drop, ce ține locul ei azi, ce a intrat prin ușă și ce nu este conectat. `/consola/surse` („Surse de date”) arată starea sursei, a magaziei și a emițătorului, tabelul producătorilor cu chei, ultimul eveniment și respingeri, contractul tehnic și schema fiecărui tip.

### Non-scopuri

- Nu trimite nimic către platforma de bilete sau către alt sistem din afară. Nu există webhook și nicio cerere de ieșire. „Cutia de ieșire” doar notează intențiile și le arată netrimise (secțiunea 5.20).
- Nu conține o platformă de bilete reală. Magazinul, coșul și plata simulată sunt un stand-in și sunt în [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md). Adaptorul pentru platforma reală răspunde „neconectat” (în [02 Magazia de date](02-magazie-date.md)).
- Nu citește oglinda în alte ecrane. Poarta, Frontrow, Bucla și recomandările citesc în continuare stand-in-ul prin portul de citire, nu oglinda. Ecranul „Integrare” spune asta.
- Nu face trecerea semnată a clientului din platformă în Scena (ruta `POST /intra/platforma`, cheia `SCENA_ISSUER_KEYS`). Ea ține de poartă și de magazin; aici apare doar ca rând de explicație pe pagina „Integrare”. Vezi [01 Poarta, rolurile și codurile QR](01-poarta-roluri-qr.md).
- Nu face alias de identificatori (tabel de corespondență între id-urile unui sistem real de teren și ale Scenei), nu primește evenimente mai vechi de 24 de ore (nu există „backfill”), nu are versiunea 2 a schemei și nu transformă ora de perete a ecranelor Live pe fusul Bucureștiului (ele o citesc încă din câmpurile UTC ale ceasului).
- Nu primește și nu păstrează date personale: e-mail, nume, telefon, adresă, vârstă, date de card sau de cont, parole, codul de bare al unui bilet, numărul unei brățări, coordonate GPS sau text liber. O persoană apare doar ca hash opac.
- Nu pornește emițătorul singur și nu schimbă sursa de date când pornește emițătorul. Nu există temporizator pe server: emițătorul bate doar cât timp o pagină `/regie` este deschisă.
- Nu face agregarea la scară (mai multe instanțe de server): limita de cereri este pe producător și pe instanță.

## 2. Cine îl folosește

Rolurile și poarta sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01 Poarta, rolurile și codurile QR](01-poarta-roluri-qr.md). Aici sunt doar drepturile acestui modul.

| Rol | Acces | Ce vede sau face | Limite |
|---|---|---|---|
| Sistem din afară (producător: `porti`, `cashless`, `aplicatie`, `ticketing`, `teren`, `demo-emitter`) | Doar cele trei rute `/api/ingest/*`, cu antetul `X-Scena-Producer` și cheia lui; fără cookie de parolă | Trimite evenimente, cere sănătatea și lista de identificatori | Trimite doar tipurile lui (secțiunea 4.1); nu vede nicio pagină |
| Proprietar (intră cu parola site-ului) | `/consola/integrare`, `/consola/surse`, `POST /api/regie/emitator`, schimbarea sursei de date | Tot | Comutatorul de urgență „Fără emițătorul de evenimente” îi oprește emițătorul (ING-52) |
| Organizator | La fel ca proprietarul: cele două pagini, ruta emițătorului, schimbarea sursei | Tot ce are proprietarul în acest modul | Nu vede comutatoarele de urgență (sunt ale proprietarului, în [37 Regie și scenarii demo](37-regie-scenarii.md)) |
| Post (sesiune legată de un post) | Nu are acces la `/consola/integrare` și `/consola/surse` (403) și nici la ruta emițătorului | Poate vedea numerele live în Event Control pe partea lui (modulul 08) | Pontajul lui „Sunt la post” trece prin ușă ca producătorul `teren`, trimis de server, nu de browser |
| Client, artist, echipă, marketing | 403 pe ambele pagini și 403 pe ruta emițătorului | Nimic din acest modul | Poarta cu parolă îi oprește la nivel de cale |
| Fără sesiune | Spre `/parola` pe paginile de consolă (307); 401 pe `/api/regie/emitator`; pe `/api/ingest/*` poarta cu parolă nu intervine, iar ruta răspunde singură 401 (cheie lipsă) | Nimic | Rutele de ingestie sunt în afara porții cu parolă și au propria cheie (ING-34) |

Regula de acces a paginilor: poarta de căi lasă să treacă doar proprietarul și organizatorul spre `/consola/*`; pagina însăși mai verifică o dată dreptul „harta” (organizator sau proprietar) și, dacă nu îl are, răspunde „nu există” (404). Primul răspuns pe care îl vede un rol fără drept este 403 de la poartă.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (4), capturate din aplicația de referință:

- [/consola/integrare · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=40-2) · 1440x1721 · pagina 05 Platformă
- [/consola/surse · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=39-2) · 1440x1163 · pagina 05 Platformă
- [/consola/integrare [detalii deschise] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=184-2) · 1440x2903 · pagina 05 Platformă
- [/consola/surse [detalii deschise] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=185-2) · 2632x15090 · pagina 05 Platformă
<!-- figma-end -->

Reguli comune ale celor două pagini de consolă: sunt pagini din consola organizatorului (cadrul, meniul, antetul sunt în [03 Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat](03-cadru-limba-tur.md)); titlul filei din browser este „Integrare · Cue Drop” și „Surse de date · Cue Drop” (în engleză „Integration · Cue Drop” și „Data sources · Cue Drop”); pagina „Integrare” are în meniu intrarea „Integrare” / „Integration” în grupul „Platformă” / „Platform”; ambele pagini se citesc la fiecare cerere (cifrele sunt ale momentului, nu se păstrează în cache); în timp ce datele se încarcă se arată scheletul paginii (un schelet de pagină, fără text). Niciun text al acestor pagini nu are liniuță lungă. Pagina în engleză nu are nicio literă cu diacritice românești. Subtitlul paginii se taie la primul punct urmat de spațiu: prima propoziție rămâne vizibilă, restul se pliază sub „Despre această pagină” / „About this page”.

Termeni de desen folosiți mai jos: „panou” este un card cu titlu (și subtitlu opțional); „rând pliat” este un card care se deschide cu un clic pe titlu, închis implicit, cu un contor sau o stare la dreapta titlului; conținutul unui rând pliat rămâne în pagină și se vede când se deschide; „insignă” este o etichetă rotunjită cu ton (neutru, ok, avertisment, stacojiu); „placă” este un cartonaș din interiorul unui panou.

### 3.0 Unde apar

| Ecran | Cale | Cine | Vine din |
|---|---|---|---|
| Integrare | `/consola/integrare` | proprietar, organizator | meniul „Platformă” › „Integrare”; linkul „Contractul tehnic, cheile și starea producătorilor: Surse de date” duce spre pagina următoare; pasul „Cum se leagă” din turul ghidat |
| Surse de date | `/consola/surse` | proprietar, organizator | linkul din „Integrare”; linkul „Producători și schemă” din panoul emițătorului din `/regie`; linkul „Regie” de pe „Integrare” duce în sens invers |
| Panoul „Emițător de evenimente” | `/regie` (fila „Date și resetare”, ancora `#date`) | proprietar, organizator | pagina Regie, descrisă în [37 Regie și scenarii demo](37-regie-scenarii.md); aici sunt doar conținutul și regulile panoului |
| Ușa de evenimente și rutele de sănătate | `POST /api/ingest/events`, `GET /api/ingest/health`, `GET /api/ingest/reference` | un producător cu cheie | nu are ecran; secțiunea 5.2 |

### 3.1 `/consola/integrare` („Integrare”)

Scop: ca un ofițer care evaluează platforma să vadă într-un loc, cu cifre reale din date, ce este conectat, ce ține locul unei platforme reale și ce nu există încă. Nu inventează nicio cifră: un număr fără înregistrări este 0, un moment care nu a avut loc lipsește.

Containerul paginii are `data-testid="integrare"` și `data-tour="integrare"` (turul ghidat se oprește aici la pasul „Cum se leagă”, vezi mai jos). Elementele, de sus în jos:

**A. Antetul**

| # | Element | RO | EN | Poziție | Acțiune | testid |
|---|---|---|---|---|---|---|
| 1 | Titlul paginii (h1) | „Integrare” | „Integration” | stânga sus | nu se apasă | |
| 2 | Subtitlul, prima propoziție | „Cue Drop stă peste platforma de bilete care rulează deja.” | „Cue Drop sits on top of the ticketing platform that already runs.” | sub titlu | nu se apasă | |
| 3 | Restul subtitlului, pliat sub „Despre această pagină” / „About this page” | „Aici vezi ce vine de la ea, ce adaugă Cue Drop, ce ține locul ei azi și ce nu este conectat.” | „Here you see what comes from it, what Cue Drop adds, what stands in for it today and what is not connected.” | sub prima propoziție | un clic îl deschide | |
| 4 | Insigna de platformă | fără nicio platformă reală care a trimis evenimente: „Nicio platformă reală nu este conectată” (ton neutru); după ce a intrat măcar un eveniment al cărui `source` nu este `demo-emitter`: „Primește evenimente de la o platformă” (ton ok) | „No real platform is connected” / „Receiving events from a platform” | dreapta sus | nu se apasă | `integ-platform` |
| 5 | Insigna stand-in | „Stand-in de demo activ” (ton avertisment, mereu) | „Demo stand-in active” | lângă insigna 4 | nu se apasă | `integ-standin-on` |

**B. Rândul de patru cifre** (patru plăci în rând pe ecran lat; pe telefon se rearanjează fără derulare orizontală): fiecare placă are eticheta, valoarea mare și, ca atribut `title` (indiciu la hover), o frază.

| # | Etichetă RO | Etichetă EN | Valoare | Indiciu RO | Indiciu EN |
|---|---|---|---|---|---|
| 1 | „Produse” | „Products” | numărul de produse din catalogul stand-in (prin port) | „Prin port, din stand-in” | „Through the port, from the stand-in” |
| 2 | „Comenzi” | „Orders” | numărul de comenzi din stand-in (prin port) | la fel | la fel |
| 3 | „Bilete” | „Tickets” | numărul de bilete din stand-in (prin port) | la fel | la fel |
| 4 | „Evenimente primite” | „Events received” | numărul de intrări din jurnalul oglinzii | „În jurnalul oglinzii” | „In the journal of the mirror” |

Numerele se scriu cu separatorul de mii al limbii (în română punct, de pildă „1.234”).

**C. Panoul „Cum stă Cue Drop peste platformă”** (`integ-section-flow`; EN „How Cue Drop sits on the platform”), fără subtitlu. Conține trei plăci legate cu două săgeți „→” (pe telefon plăcile sunt una sub alta și săgețile sunt rotite 90 de grade), în containerul `integ-flow`:

| Placa (testid) | Titlu RO | Titlu EN | Text RO | Text EN |
|---|---|---|---|---|
| `integ-flow-platform` | „Platforma voastră” | „Your platform” | „Magazin, plată, comenzi, bilete, login. Rămâne la voi, cu toate datele ei.” | „Shop, payment, orders, tickets, login. It stays with you, with all its data.” |
| `integ-flow-door` | „Ușa de evenimente” | „The event door” | „Un singur drum de intrare, cu o cheie pentru fiecare sistem care trimite. Stand-in-ul și platforma reală intră pe aceeași ușă. Adresa, pentru programatori: /api/ingest/events” | „One way in, with a key for each system that sends. The stand-in and the real platform come in through the same door. The address, for developers: /api/ingest/events” |
| `integ-flow-scena` | „Cue Drop” | „Cue Drop” | „Ascultă și ține o oglindă a comenzilor și a biletelor. Nu le emite și nu le schimbă.” | „It listens and keeps a mirror of orders and tickets. It does not issue or change them.” |

**D. Panoul „Ce vine de la platforma voastră”** (`integ-section-from`; EN „What comes from your platform”). Subtitlu RO: „Citit prin portul platformei și prin contractul de evenimente. Azi portul servește magazinul stand-in; adaptorul platformei reale răspunde „neconectat” la orice întrebare.” EN: „Read through the platform port and the event contract. Today the port serves the stand-in shop; the adapter of the real platform answers "not connected" to every call.”

Tabelul `integ-from` are patru coloane: „Ce” / „What”, „Cum ajunge la Cue Drop” / „How it reaches Cue Drop”, „Acum” / „Now”, „În numere” / „In numbers”. Pe telefon fiecare rând devine o listă de două linii (numele, starea, restul). Cinci rânduri:

| Rând (testid) | „Ce” RO | „Cum ajunge” RO | „Acum” (insignă, testid `integ-status-<stare>`) | „În numere” |
|---|---|---|---|---|
| `integ-row-catalog` | „Catalog și stoc de bilete” | „Citit prin portul platformei.” | „Stand-in de demo” (avertisment, `integ-status-standin`) | „Produse: <n>” |
| `integ-row-orders` | „Comenzi” | „Prin port, plus vestea „Comandă plasată”.” | „Stand-in de demo” | două linii: „În stand-in, prin port: <n>” și „În oglindă: <total> (stand-in <s>, platformă <p>)” |
| `integ-row-tickets` | „Bilete” | „Prin port, plus veștile „Bilet emis” și „Bilet schimbat”.” | „Stand-in de demo” | trei linii: „În stand-in, prin port: <n>”, „În oglindă: <total> (stand-in <s>, platformă <p>)” și „Intrate la poartă, după oglindă: <n>” |
| `integ-row-refunds` | „Rambursări” | „Doar vestea „Comandă rambursată”. Stand-in-ul nu rambursează.” | „Primește” (ton ok, `integ-status-receiving`) dacă există cel puțin o intrare `order_refunded` în jurnalul oglinzii, altfel „Neconectat” (neutru, `integ-status-notconnected`) | „Comenzi rambursate în oglindă: <n>” |
| `integ-row-identity` | „Clienți și login” | „Trecere semnată din magazin în Cue Drop: o cheie de un minut, folosită o singură dată. În demo o semnează stand-in-ul. Clientul e recunoscut încă după adresa de e-mail, nu după numărul lui de client din platformă.” | „Stand-in de demo” | „Nu se aplică” (text estompat) |

EN pentru cele de mai sus: „Catalogue and ticket stock” / „Read through the platform port.”; „Orders” / „Through the port, plus the “Order placed” message.”; „Tickets” / „Through the port, plus the “Ticket issued” and “Ticket updated” messages.”; „Refunds” / „Only the “Order refunded” message. The stand-in does not refund.”; „Customers and login” / „Signed hand-off from the shop into Cue Drop: a one-minute key, used once. In the demo the stand-in signs it. The customer is still recognised by e-mail address, not by their customer number on the platform.”; stări „Demo stand-in”, „Receiving”, „Not connected”; numere „Products: <n>”, „In the stand-in, through the port: <n>”, „In the mirror: <total> (stand-in <s>, platform <p>)”, „Checked in, per the mirror: <n>”, „Orders refunded in the mirror: <n>”, „Not applicable”.

Sub tabel, un paragraf `integ-port`: RO „Portul citește acum din stand-in. Produse: <p>. Comenzi: <c>. Bilete: <b>.” | EN „The port now reads from the stand-in. Products: <p>. Orders: <c>. Tickets: <b>.” Numerele sunt aceleași cu cele din rândul de patru cifre și din rândurile tabelului (un test le compară).

**E. Rândul pliat „Ce adaugă Cue Drop”** (`integ-section-adds`, titlul cu contorul 5 la dreapta; EN „What Cue Drop adds”). Textul de deasupra plăcilor: RO „Ce nu are o platformă de bilete: organizarea, munca de pe teren și angajamentul fanilor. Numerele sunt înregistrări care există acum.” | EN „What a ticketing platform does not have: organisation, work on the ground and fan engagement. The numbers are records that exist now.” Containerul `integ-adds` are cinci plăci (`integ-adds-<id>`); titlul fiecăreia este un link; sub el o frază și o listă de numere (etichetă mică, valoare mare):

| Placă | Link | Titlu RO / EN | Frază RO / EN | Numere (etichetă RO / EN, sursa) |
|---|---|---|---|---|
| `integ-adds-control` | `/control` | „Event Control și QM” / „Event Control and QM” | „Harta evenimentului, problemele deschise și asistentul vocal QM.” / „The event map, open issues and the QM voice assistant.” | „Întrebări puse lui QM” / „Questions asked to QM”: numărul intrărilor din jurnalul QM |
| `integ-adds-people` | `/consola/oameni` | „Oameni și acreditări” / „People and accreditations” | „Structura echipei, posturile și acreditările citite la poartă.” / „The team structure, posts and the accreditations read at the gate.” | „Posturi” / „Posts”: numărul posturilor; „Acreditări” / „Accreditations”: numărul acreditărilor |
| `integ-adds-decisions` | `/consola/decizii` | „Decizii și jurnal” / „Decisions and log” | „Ce s-a hotărât și ce s-a întâmplat, într-un jurnal care doar crește.” / „What was decided and what happened, in a log that only grows.” | „Decizii” / „Decisions”: numărul deciziilor; „Evenimente în jurnal” / „Log events”: numărul intrărilor din jurnal |
| `integ-adds-bucla` | `/consola/bucla` | „Bucla” / „The Loop” | „De la clip la comandă: linkuri urmărite și o pâlnie.” / „From clip to order: tracked links and a funnel.” | „Linkuri urmărite” / „Tracked links”: numărul linkurilor urmărite |
| `integ-adds-frontrow` | `/consola/frontrow` | „Frontrow” / „Frontrow” | „Misiuni pentru fani, cu puncte și recompense aprobate de un om.” / „Missions for fans, with points and rewards approved by a person.” | „Cereri de recompense” / „Reward requests”: numărul înregistrărilor Frontrow de tip cerere |

**F. Rândul pliat „Ce ține locul platformei azi”** (`integ-section-standin`; EN „What stands in for the platform today”; la dreapta titlului insigna „Stand-in de demo” / „Demo stand-in” cu ton avertisment). Text deasupra: RO „Aceste părți sunt un stand-in de demo. În producție rămân pe platforma voastră; Cue Drop doar le ascultă.” | EN „These parts are a demo stand-in. In production they stay on your platform; Cue Drop only listens to them.” Container `integ-standin`, trei plăci, fiecare cu titlu, insigna „Stand-in de demo”, fraza și, la primele două, un link:

| Placă | Titlu RO / EN | Frază RO / EN | Link RO / EN → cale |
|---|---|---|---|
| `integ-standin-shop` | „Magazinul, coșul și plata simulată” / „The shop, the cart and the simulated payment” | „Date inventate sau dintr-un instantaneu public. Nu se încasează nimic.” / „Made-up data or a public snapshot. Nothing is charged.” | „Deschide magazinul” / „Open the shop” → `/magazin` |
| `integ-standin-emitter` | „Emițătorul de evenimente demo” / „The demo event emitter” | „Trimite comenzile și biletele din magazin pe ușa de evenimente, cu source demo-emitter, ca să se vadă că nu vin de la o platformă reală.” / „Sends the shop's orders and tickets through the event door, with source demo-emitter, so it shows they do not come from a real platform.” | „Deschide Regia” / „Open Regie” → `/regie#date` |
| `integ-standin-buyers` | „Cumpărătorii de test” / „The test buyers” | „Oameni inventați, cu adrese de test. Nu sunt clienții festivalului.” / „Made-up people with test addresses. They are not the festival's customers.” | fără link |

**G. Rândul pliat „Ce am trimite platformei”** (`integ-section-outbox`; EN „What we would send the platform”; la dreapta titlului numărul intrărilor recente din lista de mai jos, la maximum 8). Text deasupra: RO „Ce ar cere Cue Drop platformei, scris în același moment cu decizia. Nimic nu pleacă: nu există nicio trimitere automată.” | EN „What Cue Drop would ask the platform for, written at the same moment as the decision. Nothing is sent: there is no automatic delivery.” Container `integ-outbox`. Trei plăci, câte una pentru fiecare tip de intenție, mereu toate trei (`integ-outbox-<tip>`):

| Tip | Titlu RO / EN | Numărătoare (testid `integ-outbox-count-<tip>`) | Frază RO / EN |
|---|---|---|---|
| `grant_ticket` | „Bilet de premiu” / „Prize ticket” | „Scrise: <n>” / „Written: <n>” | „Se scrie când un organizator aprobă în Frontrow un bilet la festival.” / „Written when an organiser approves a festival ticket in Frontrow.” |
| `issue_coupon` | „Cupon” / „Coupon” | la fel | „Niciun ecran nu o produce încă.” / „No screen produces it yet.” |
| `open_refund_case` | „Caz de rambursare” / „Refund case” | la fel | „Niciun ecran nu o produce încă.” / „No screen produces it yet.” |

Sub plăci: dacă nu există nicio intenție, paragraful `integ-outbox-empty` cu RO „Nicio intenție scrisă încă. Apare una când un organizator aprobă un bilet la festival în Frontrow.” | EN „No intent written yet. One appears when an organiser approves a festival ticket in Frontrow.” Altfel un tabel `integ-outbox-list` cu coloanele „Intenție” / „Intent”, „Decizia” / „Decision”, „Scrisă” / „Written”, „Stare” / „State”; rândurile sunt cele mai noi 8 intenții (cele mai noi primele, la egalitate după id); coloana „Intenție” are titlul tipului, „Decizia” are referința deciziei în text monospațiat, „Scrisă” are data și ora (de pildă „9 iulie 2026, 21:00”), „Stare” are mereu insigna „Netrimisă” / „Not sent” (ton neutru).

**H. Panoul „Ultimele evenimente de bilete primite”** (`integ-section-recent`; EN „Latest ticketing events received”). Subtitlu RO: „Din jurnalul oglinzii: ce a intrat pe ușă, fără nume și fără coduri de bare.” | EN „From the mirror journal: what came through the door, with no names and no barcodes.” Container `integ-recent`:
- Linia `integ-recent-total`: „Primite în total: <n>” / „Received in all: <n>”; dacă există cel puțin un eveniment, lângă ea (estompat) „Ultimul: <data și ora>” / „Latest: <data și ora>”, cu momentul ultimei primiri a oricărui eveniment de bilete.
- Lista de insigne (neutre), câte una pentru fiecare dintre cele patru tipuri, mereu toate patru, cu testid `integ-kind-<tip>`: „Comandă plasată: <n>”, „Bilet emis: <n>”, „Bilet schimbat: <n>”, „Comandă rambursată: <n>” (EN „Order placed”, „Ticket issued”, „Ticket updated”, „Order refunded”).
- Dacă jurnalul e gol: `integ-recent-empty` cu RO „Niciun eveniment de bilete primit încă. Pornește emițătorul din Regie, apoi cumpără un bilet în magazin.” | EN „No ticketing event received yet. Start the emitter in Regie, then buy a ticket in the shop.”
- Altfel tabelul `integ-recent-list`, coloanele „Eveniment” / „Event”, „Referință” / „Reference”, „De la” / „From”, „Primit” / „Received”; cele mai noi 8 intrări (după `received_at` descrescător, la egalitate după id crescător). „De la” este „Stand-in (demo-emitter)” (același text în EN) când `source` este `demo-emitter`, altfel „Platformă: <source>” / „Platform: <source>”. „Primit” este data și ora la care a intrat evenimentul (ora Scenei), în ora Bucureștiului.

**I. Rândul pliat „Ce nu este conectat”** (`integ-section-not`, contor 5; EN „What is not connected”), fără text deasupra. Lista `integ-not` are cinci elemente, fiecare cu insigna „Neconectat” / „Not connected” (neutră) și o frază:

| # | RO | EN |
|---|---|---|
| 1 | „Platforma reală. Adaptorul ei răspunde „neconectat” la orice întrebare; nu există nicio legătură cu sistemul vostru.” | „The real platform. Its adapter answers "not connected" to every call; there is no link to your system.” |
| 2 | „Autentificarea clienților la platforma reală. Trecerea semnată merge, dar o semnează doar stand-in-ul: platforma reală nu are încă o cheie a ei, iar clientul e recunoscut după adresa de e-mail, nu după numărul lui de client.” | „Customer sign-in on the real platform. The signed hand-off works, but only the stand-in signs it: the real platform has no key of its own yet, and the customer is recognised by e-mail address, not by customer number.” |
| 3 | „Citirea oglinzii. Poarta, Frontrow, Bucla și recomandările citesc tot stand-in-ul prin port, nu oglinda.” | „Reading the mirror. The gate, Frontrow, the Loop and recommendations still read the stand-in through the port, not the mirror.” |
| 4 | „Livrarea spre platformă. Cue Drop nu trimite nimic de la sine și nu apelează niciun sistem din afară.” | „Delivery to the platform. Cue Drop sends nothing on its own and calls no outside system.” |
| 5 | „Aliasurile de identificatori și ora de perete a ecranelor Live: ele citesc încă ora reală ca UTC, nu ca ora Bucureștiului (ziua de festival se taie totuși la 06:00 ora Bucureștiului). Încă nefăcute.” | „Identifier aliases, and the wall clock of the Live screens: they still read the real time as UTC, not as Bucharest time (the festival day does turn at 06:00 Bucharest time). Not done yet.” |

**J. Linkul final** `integ-surse-link` (un rând-link cu săgeată): RO „Contractul tehnic, cheile și starea producătorilor: Surse de date” | EN „The technical contract, keys and producer status: Data sources”; clic duce la `/consola/surse`.

Ordinea secțiunilor pe ecran este A, B, C, D, E, F, G, H, I, J (panoul „Ultimele evenimente” stă înaintea rândului „Ce nu este conectat”). Cele șapte containere de secțiune au testid `integ-section-<id>` cu id din {`flow`, `from`, `adds`, `standin`, `outbox`, `recent`, `not`} și sunt toate vizibile (cele pliate sunt vizibile ca rânduri închise).

Stări:
- **Gol:** cât nu a intrat niciun eveniment de bilete și nicio intenție nu a fost scrisă, pagina arată `integ-recent-empty`, `integ-outbox-empty`, insigna `integ-platform` neutră, numărătorile de intenții „Scrise: 0” și „Evenimente primite” 0; cele trei cifre „prin port” (produse, comenzi, bilete) nu sunt 0 cât magazia are datele demo ale stand-in-ului ([04 Start, ghid de testare și resetare](04-start-reset.md)); într-o instalație fără ele ar fi 0.
- **Încărcare:** scheletul paginii.
- **Eroare:** o eroare neprinsă a magaziei duce la pagina de eroare a aplicației (modulul 03). Pagina nu are mesaj propriu de eroare.
- **Telefon (sub 768 px):** o singură coloană; plăcile de flux una sub alta cu săgețile rotite; tabelele devin liste de două linii; fără derulare pe orizontală (la 390 px lățime nu trebuie să existe derulare pe orizontală, nici în română, nici în engleză).
- **Fără drept:** client, post, artist, echipă, marketing primesc 403 de la poartă (ING-34 și secțiunea 2); fără sesiune se merge la `/parola`.
- **Limba:** întreaga pagină are variantă în engleză (cookie-ul de limbă); în engleză textul paginii nu conține nicio literă cu diacritice românești; în ambele limbi textul nu conține liniuță lungă.

Pasul din turul ghidat care arată această pagină: titlul „Cum se leagă” / „How it connects”, textul RO „Magazinul de mai înainte ține locul platformei voastre. Aici vezi ce intră pe ușa de evenimente, ce adaugă Cue Drop și ce nu este conectat încă.” | EN „The shop you just saw stands in for your platform. Here you see what comes in through the event door, what Cue Drop adds and what is not connected yet.”

### 3.2 `/consola/surse` („Surse de date”)

Scop: pagina unui integrator. Arată cine trimite evenimente, cât de proaspete sunt, cât s-a respins și de ce, contractul scurt și schema fiecărui tip. Titlul este în cuprinsul paginii (h1) RO „Surse de date” | EN „Data sources”; subtitlul RO „Cine trimite evenimente platformei, cât de proaspete sunt și contractul pe care îl citește un integrator.” | EN „Who sends events to the platform, how fresh they are, and the contract an integrator reads.” (o singură propoziție, deci fără pliere). Antetul și subtitlul se desenează imediat; conținutul se încarcă sub el, cu scheletul paginii cât se citește. Pagina are o singură coloană.

**A. Panoul „Stare”** (EN „Status”, id de ancoră `stare`)
- O linie de trei insigne:
  1. RO „Sursa Event Control: <valoare>” cu valoarea „Live” (ton ok) sau „Simulare” (ton neutru) | EN „Event Control source: Live / Simulation”.
  2. RO „Magazia de evenimente: <valoare>” cu „Supabase” sau „memorie (doar dezvoltare)”, urmat de „, nu răspunde” dacă magazia nu se poate atinge | EN „Event store: Supabase / memory (development only)” și „, not responding”. Tonul: stacojiu dacă nu răspunde; altfel ok pentru Supabase; altfel avertisment pentru memorie.
  3. RO „Emițător demo: pornit” (ok) sau „Emițător demo: oprit” (neutru) | EN „Demo emitter: on / off”.
- Sub ele un paragraf cu patru bucăți lipite: (a) RO „Un ecran live fără evenimente de <prag> se marchează cu roșu.” | EN „A live screen with no events for <threshold> is marked red.”, unde <prag> este numărul de minute rotunjit la întreg urmat de „ min” dacă rotunjirea dă cel puțin 1, altfel numărul de secunde urmat de „ s” (cu pragul implicit de 120 s se vede „2 min”; cu 30 s se vede „1 min” fiindcă 0,5 se rotunjește în sus, iar cu 20 s se vede „20 s”); (b) RO „Alegi sursa în Event Control, la „Sursă date”. Emițătorul demo se pornește din” | EN „You pick the source in Event Control, under "Data source". The demo emitter is started from”; (c) un link RO „Regie” | EN „the Director page” către `/regie#date`, urmat de un punct; (d) RO „Vezi și” | EN „See also”, un link RO „Integrare” | EN „Integration” către `/consola/integrare`, apoi RO „, pagina care arată cum stă Cue Drop peste platforma de bilete.” | EN „, the page that shows how Cue Drop sits on top of the ticketing platform.”

**B. Panoul „Producători înregistrați”** (EN „Registered producers”, id `producatori`). Subtitlu RO: „„Rânduri” sunt evenimentele primite ca rânduri; un eveniment cu n mai mare ca 1 (doar emițătorul demo) e un rând. Contoarele de respingeri sunt pe ultima oră.” | EN „"Rows" are the events received as rows; an event with n greater than 1 (the demo emitter only) is one row. The rejection counters cover the last hour.”

Tabel cu șapte coloane și câte un rând pe producător, în ordinea fixă `demo-emitter`, `porti`, `cashless`, `aplicatie`, `ticketing`, `teren`; rândul are `data-testid="producer-<id>"`:

| Coloană RO | Coloană EN | Conținut | Rol pe telefon |
|---|---|---|---|
| „Producător” | „Producer” | numele producătorului îngroșat; sub el, doar pe ecran lat, id-ul în text monospațiat | numele |
| „Trimite” | „Sends” | tipurile permise, traduse și despărțite prin „, ” | ascunsă pe telefon |
| „Cheie” | „Key” | insigna „configurată” (ok) dacă există o cheie pentru producător în configurația curentă, altfel „lipsește” (avertisment) | valoarea rândului |
| „Ultimul eveniment” | „Last event” | vezi mai jos, cu eticheta coloanei în față pe telefon | linie secundară |
| „Rânduri pe minut” | „Rows per minute” | rânduri primite în ultimele 5 minute împărțite la 5, cu cel mult o zecimală; „-” dacă statisticile nu se pot citi | ascunsă pe telefon |
| „Respinse (ultima oră)” | „Rejected (last hour)” | suma respingerilor producătorului în ultima oră | linie secundară, cu etichetă |
| „Motive principale” | „Main reasons” | primele trei motive după număr descrescător, scrise „<motiv> (<număr>)” și despărțite prin „, ”; gol dacă nu există respingeri | ascunsă pe telefon |

Numele afișate ale producătorilor (RO | EN): `demo-emitter` „Emițător de evenimente (demo)” | „Event emitter (demo)”; `porti` „Porți” | „Gates”; `cashless` „Cashless” | „Cashless”; `aplicatie` „Aplicație participant” | „Attendee app”; `ticketing` „Platforma de bilete” | „Ticketing platform”; `teren` „Teren (telefonul postului)” | „Field (the phone of the post)”. Numele tipurilor traduse (RO | EN): `gate_scan` „scanare la poartă” | „gate scan”; `payment` „plată” | „payment”; `stock_move` „mișcare de stoc” | „stock move”; `location_ping` „ping de locație” | „location ping”; `staff_checkin` „pontaj” | „staff check-in”; `staff_gate` „acreditare la poartă” | „accreditation at the gate”; `order_placed` „comandă plasată” | „order placed”; `ticket_issued` „bilet emis” | „ticket issued”; `ticket_updated` „bilet schimbat” | „ticket changed”; `order_refunded` „comandă rambursată” | „order refunded”.

Celula „Ultimul eveniment”: dacă statisticile magaziei de evenimente nu se pot citi, textul „nu pot citi” | „cannot read”; altfel momentul cel mai recent dintre ultimul eveniment de teren al producătorului (după ora Scenei de primire) și ultimul eveniment de bilete al lui din jurnalul oglinzii; dacă nu există niciunul „niciodată” | „never”; altfel „acum <n> s” | „<n> s ago” când au trecut mai puțin de 90 de secunde, altfel „acum <n> min” | „<n> min ago” cu n = secundele împărțite la 60, rotunjit la cel mai apropiat întreg. Fraza „ultimul eveniment de bilete” contează fiindcă evenimentele de bilete nu intră în magazia de evenimente de teren: pentru `ticketing` și `demo-emitter` se ia maximul celor două surse (testul din scenariul de browser 27 cere ca după un eveniment `ticketing` rândul să conțină „acum” și să nu conțină „niciodată”).

**C. Rândul pliat „Cum trimiți evenimente”** (EN „How to send events”, id `contract`, închis implicit). Conține:
1. O placă cu șase paragrafe (în textele de mai jos, bucățile marcate ca „cod” se desenează în caractere monospațiate, ca în dicționar; aici sunt scrise simplu):
   - RO 1: „POST /api/ingest/events, JSON, cel mult <500> de evenimente și <256> KB pe cerere. Versiunea schemei: <1>.” | EN: „POST /api/ingest/events, JSON, at most <500> events and <256> KB per request. Schema version: <1>.” (cu valorile limitelor, nu cu numere scrise de mână: se iau din aceleași constante ca ușa).
   - RO 2: „Autentificare: Authorization: Bearer <cheie> și X-Scena-Producer: <producător>. Cheia o ții tu; Cue Drop păstrează doar SHA-256 al ei.” | EN: „Authentication: Authorization: Bearer <key> and X-Scena-Producer: <producer>. You keep the key; Cue Drop only stores its SHA-256.”
   - RO 3: „Fiecare eveniment are id (unic, ales de tine: același id trimis din nou nu schimbă nimic), source (producătorul tău) și ts (ISO 8601; cel mult 10 minute în viitor și 24 de ore în trecut).” | EN: „Every event has an id (unique, chosen by you: the same id sent again changes nothing), a source (your producer) and a ts (ISO 8601; at most 10 minutes in the future and 24 hours in the past).”
   - RO 4: „Brățara și acordul sunt hash-uri opace de 32 până la 64 de caractere hexazecimale, făcute de tine. Cue Drop nu primește niciodată numărul brățării, doar verifică forma hash-ului și nu îl păstrează. Locația e o celulă din perimetru (c:coloană:rând) sau o zonă (z:camping), niciodată coordonate sau o persoană.” | EN: „The wristband and the consent are opaque hashes of 32 to 64 hexadecimal characters, made by you. Cue Drop never receives the wristband number, it only checks the shape of the hash and does not keep it. The location is a cell of the perimeter (c:column:row) or a zone (z:camping), never coordinates or a person.”
   - RO 5: „Răspuns: { accepted, duplicates, rejected, errors: [{ index, reason }] }. Ce nu trece primește motiv pe index; restul intră. Coduri: 401 cheie lipsă sau greșită, 413 prea mare, 400 JSON sau lot greșit, 415 alt tip decât JSON, 429 prea multe cereri, 503 nu e configurat sau magazia nu răspunde.” | EN: „Response: { accepted, duplicates, rejected, errors: [{ index, reason }] }. What does not pass gets a reason by index; the rest goes in. Codes: 401 missing or wrong key, 413 too large, 400 bad JSON or batch, 415 a type other than JSON, 429 too many requests, 503 not configured or the store is not responding.”
   - RO 6: „Ce ids sunt valide: GET /api/ingest/reference (aceeași cheie). Verificare: GET /api/ingest/health.” | EN: „Which ids are valid: GET /api/ingest/reference (the same key). Health check: GET /api/ingest/health.”
2. O placă cu titlul „Exemplu cu curl (pune cheia ta în loc de marcaj)” | „Example with curl (put your key in place of the marker)” și, la dreapta lui, butonul-fantomă „Copiază” | „Copy” (după un clic copiază textul în clipboard și arată „Copiat” | „Copied” timp de 1,8 secunde, apoi revine). Sub ele blocul `curl-example` (text pe mai multe linii, cu derulare orizontală, fundal înfundat). Conținutul blocului, descris în cuvinte fiindcă este o comandă: (a) o comandă de tip „curl” cu metoda POST către adresa serverului (variabila `$SCENA_URL` urmată de `/api/ingest/events`); (b) un antet `Authorization: Bearer ` urmat de marcajul „<CHEIA_PRODUCĂTORULUI>” (niciodată o cheie reală); (c) antetul `X-Scena-Producer: porti`; (d) antetul `Content-Type: application/json`; (e) corpul: obiectul cu lista `events` având un singur element, exemplul de `gate_scan` (4.3) cu `source` pus pe `porti`. Cele trei antete sunt pe linii separate, fiecare linie terminată cu o bară oblică inversă, în afară de ultima. Butonul „Copiază” copiază exact acest text.
3. Un element „details” cu rezumatul „Motivele de respingere” | „Rejection reasons”, închis, cu lista celor 18 motive (4.9), fiecare ca „<cod>: <text>”, cu codul monospațiat; în română textul este cel din secțiunea 4.9, în engleză cel tradus din aceeași secțiune.

**D. Rândul pliat „Schema fiecărui tip de eveniment”** (EN „The schema of each event type”, id `scheme`, contor 10 la dreapta titlului). Zece plăci, în ordinea: `gate_scan`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_gate`, `order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded`. Fiecare placă are titlul „<numele tradus al tipului> <cod>” (codul monospațiat, estompat) și un „details” cu rezumatul „Exemplu și JSON Schema” | „Example and JSON Schema”, închis, care conține două blocuri: exemplul valid din 4.3 formatat cu indentare, apoi schema JSON (JSON Schema, versiunea 2020-12) generată din chiar regulile care validează evenimentele (testid `schema-<tip>` pe al doilea bloc). Schema trebuie să arate câmpurile, tipurile, intervalele, enumerările, câmpurile obligatorii și faptul că nu se acceptă alte câmpuri. Nu se poate ca documentația paginii să se abată de la validare: ambele vin din aceeași definiție.

Stări ale paginii „Surse de date”:
- **Gol:** o instalare fără evenimente are în coloana „Ultimul eveniment” „niciodată” pentru toți, „Rânduri pe minut” 0, „Respinse (ultima oră)” 0, „Motive principale” goală.
- **Încărcare:** scheletul paginii sub antet.
- **Eroare:** dacă statisticile nu se pot citi, coloana „Ultimul eveniment” arată „nu pot citi” și „Rânduri pe minut” arată „-”; dacă respingerile nu se pot citi, se tratează ca listă goală; insigna magaziei devine stacojie cu „, nu răspunde”.
- **Telefon (sub 768 px):** rândurile tabelului devin liste de două linii (coloanele „Trimite”, „Rânduri pe minut” și „Motive principale” dispar); fără derulare orizontală a paginii; blocurile de cod derulează orizontal în interiorul lor.
- **Fără drept:** ca la „Integrare”.

### 3.3 Panoul „Emițător de evenimente” din `/regie`

Panoul stă în fila „Date și resetare” / „Data and reset” a paginii `/regie` (cadrul paginii este în [37 Regie și scenarii demo](37-regie-scenarii.md)), după panoul „Pornește de la zero”. Este un card cu titlul h2 RO „Emițător de evenimente” | EN „Event emitter” (id `emitator`), urmat de:

1. Introducerea RO „Transformă simularea în evenimente individuale (scanări la porți, plăți, mișcări de stoc, pinguri de locație doar pentru cei cu acord, pontaje) și le trimite prin același endpoint ca orice sistem real. În Event Control alege „Live” la „Sursă date” ca să vezi cifrele din evenimente. Emite cât timp această pagină e deschisă.” | EN „Turns the simulation into individual events (gate scans, payments, stock moves, location pings only for people who agreed, clock-ins) and sends them through the same endpoint as any real system. In Event Control choose "Live" under "Data source" to see the figures from events. It emits while this page is open.” (prima propoziție vizibilă, restul pliat sub „Detalii” / „Details”).
2. Dacă proprietarul a pornit comutatorul `emitter_off`: un rând de stare `emitter-switched-off` (ton avertisment) cu RO „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” | EN „The emitter is switched off by the owner (the switch "No event emitter").”
3. Panoul propriu-zis `emitter-panel`:
   - O linie cu insigna `emitter-state` („Pornit” (ok) | „Oprit” (neutru); EN „Running” / „Stopped”) și textul `emitter-sent`: RO „Trimise: <n> evenimente · ultimul lot: <ora>” (cu <ora> ora locală a momentului ultimului tick, în formatul limbii, sau „încă nu” dacă nu a fost niciun tick); după un tick reușit, se adaugă „, <m> evenimente” cu numărul evenimentelor din ultimul lot | EN „Sent: <n> events · last batch: <time>” (cu „not yet”) și „, <m> events”.
   - Butonul `emitter-toggle`: „Pornește emițătorul” | „Start the emitter” când e oprit (stil principal), „Oprește emițătorul” | „Stop the emitter” când rulează (stil estompat); dezactivat cât se așteaptă răspunsul.
   - Avertismentul `emitter-stalled` (cu rol de alertă, culoare stacojie), vizibil numai cât emițătorul rulează și este „blocat”: RO „Emițătorul rulează, dar nu a trimis niciun eveniment de 2 minute, deși simularea are oameni înăuntru. Oprește-l și pornește-l din nou; dacă rămâne așa, verifică cheia și ceasul demo.” (textul este doar în română).
   - Un rând de alertă (stacojiu) cu ultima problemă: textul de eroare al ultimului răspuns, altfel `last_error` al emițătorului, dacă există.
4. Un link RO „Producători și schemă” | EN „Producers and schema” către `/consola/surse`.

Comportamentul bătăii (în browser, nu pe server): cât `Pornit`, panoul cere un „tick” imediat și apoi la fiecare 3 secunde după ce răspunsul precedent a sosit; dacă răspunsul spune că mai este timp simulat de trimis (`more`), următorul tick vine după 50 ms. Închiderea paginii oprește bătaia. „Blocat” înseamnă: ultimul tick reușit a trimis 0 evenimente, simularea are oameni înăuntru (`active`) și au trecut mai mult de 120 de secunde de la ultimul progres (momentul pornirii sau al ultimului tick cu cel puțin un eveniment). Mesajele de eroare: răspunsul fără corp cu mesaj dă „Răspuns <cod HTTP>.”; când serverul nu se poate atinge, „Nu pot ajunge la server.”; la un răspuns reușit alerta de problemă se șterge.

Stări: **oprit** (insigna „Oprit”, buton „Pornește emițătorul”); **rulează**; **blocat**; **oprit de proprietar** (rândul `emitter-switched-off`; pornirea răspunde 409 și panoul arată mesajul serverului); **eroare** (rândul de alertă). Pe telefon elementele se așază una sub alta; butonul are înălțimea minimă de atingere de 44 px.

## 4. Date

Colecțiile magaziei sunt cele din [02 Magazia de date](02-magazie-date.md), secțiunea 4; formele lor sunt acolo (comanda și biletul din oglindă, intrarea din jurnalul oglinzii, intenția din cutia de ieșire, configurația ingestiei). Aici sunt (a) producătorii și cheile, (b) evenimentele pe care le primește ușa, câmp cu câmp, (c) ce se păstrează din ele, (d) datele demo de care depind testele și (e) formele răspunsurilor. Entitățile partajate sunt în [../04-date.md](../04-date.md).

Citește acest modul: colecțiile `platform`, `platform_journal`, `outbox` (în magazia de documente, cheile din 02), câmpul `ingest` din colecția `control` (cheia `state`), punctele de lucru `work_points`, posturile `posts`, mișcările de stoc `stock_moves` (livrările, pentru nivelul de stoc), jurnalul. Scrie: `platform`, `platform_journal`, `control.ingest` (configurația și starea emițătorului) și **magazia de evenimente**, care este separată de magazia de documente: nu este o colecție din 02, ci un depozit propriu (în memorie sau în patru tabele Supabase, secțiunea 4.5). Nimic din acest modul nu scrie în jurnalul de evenimente al aplicației (secțiunea 5.1, ING-37).

### 4.1 Producătorii

Șase producători, cu id fix. Un producător are o cheie, o listă de tipuri pe care are voie să le trimită și, doar emițătorul demo, voie la greutate (`n` mai mare ca 1) și la epocă (`epoch`).

| Id | Numele afișat (RO) | Tipuri permise | Greutăți și epocă | Ce este |
|---|---|---|---|---|
| `demo-emitter` | „Emițător de evenimente (demo)” | toate cele 10 | da | Transformă simularea în evenimente individuale; pentru comenzile și biletele magazinului stand-in trimite evenimentele de bilete, cu `source` `demo-emitter`, ca oglinda să arate că vin din stand-in |
| `porti` | „Porți” | `gate_scan`, `staff_checkin`, `staff_gate` | nu | Scanerele de la porți: intrări și ieșiri pe culoar (participanți și, separat, acreditări de staff) plus pontajul personalului |
| `cashless` | „Cashless” | `payment`, `stock_move` | nu | Terminalele de plată de la baruri și standuri și mișcările de stoc |
| `aplicatie` | „Aplicație participant” | `location_ping` | nu | Pingurile de locație ale celor care au dat acordul, doar în perimetru |
| `ticketing` | „Platforma de bilete” | `order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded` | nu (câmpurile nu există pe aceste tipuri) | Platforma organizatorului, sursa de adevăr pentru comenzi și bilete. Nu este conectată în demo |
| `teren` | „Teren (telefonul postului)” | `staff_checkin` | nu | Pontajul „Sunt la post” de pe pagina `/eu` a unui post: un `staff_checkin` trimis de server, cu cheia lui, în numele postului legat de sesiune ([14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md)) |

Textele „ce este” de mai sus sunt și cele afișate de pagina „Surse de date” în fraza fiecărui producător (în română; pagina nu le arată în tabel, ele sunt date pentru integrator).

### 4.2 Cheile și variabilele de mediu

Numele variabilelor (valorile nu se scriu niciodată în documente, în jurnale, în răspunsuri sau în cod):

| Variabilă | Ce face | Dacă lipsește |
|---|---|---|
| `SCENA_INGEST_KEYS` | Un obiect JSON: id de producător la SHA-256 (64 de caractere hexazecimale, mari sau mici) al cheii lui. Cheia în sine nu se păstrează nicăieri | În afara producției: fiecare producător primește cheia de dezvoltare, care este textul „scena-dev-key-” urmat de id-ul producătorului (publică prin construcție, deschide ceva doar pe un laptop). În producție: „nu configurat”, iar ușa răspunde 503 la tot |
| `SCENA_EMITTER_KEY` | Cheia brută a producătorului `demo-emitter`, ținută doar pe server, cu care emițătorul își trimite loturile | În afara producției: cheia de dezvoltare a lui `demo-emitter`. În producție: emițătorul răspunde 503 `not_configured` la un tick |
| `SCENA_TEREN_KEY` | Cheia brută a producătorului `teren`, ținută pe server | În afara producției: cheia de dezvoltare. În producție: pontajul răspunde „Pontajul nu este configurat (SCENA_TEREN_KEY lipsește).” |
| `SCENA_LIVE_STALE_SECONDS` | Pragul de „fără date” în secunde | Valoarea 120. O valoare care nu este număr întreg între 5 și 3600 (după ce se taie zecimalele) se ignoră și rămâne 120 |
| `SCENA_STORE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE_ACCESS_KEY`, `SCENA_STORE_ROW` | Aleg magazia de documente (modulul 02). Dacă magazia este Supabase, magazia de evenimente este și ea Supabase, cu aceleași antete | Magazia de evenimente este în memorie |
| `SCENA_PASSWORD`, `SCENA_SESSION_SECRET` | Poarta cu parolă (modulul 01); rutele `/api/ingest/*` sunt scutite de ea (ING-34) | Vezi modulul 01 |
| `SCENA_ISSUER_KEYS` | Cheile emitenților pentru trecerea semnată a clientului; nu este parte din acest modul (vezi non-scopuri) | |

Regula de configurare a cheilor: variabila trebuie să fie un obiect JSON; orice altceva (gol este tratat separat, text care nu e JSON, listă, valoare simplă) înseamnă „nu configurat”. O intrare este ținută doar dacă numele ei este un producător cunoscut și valoarea este exact 64 de caractere hexazecimale; o intrare greșită se sare, nu se ia pe încredere. Dacă după sărire nu rămâne nicio intrare, înseamnă „nu configurat”. Variabila goală (sau doar spații) înseamnă „absentă”: în dezvoltare se folosesc cheile de dezvoltare, în producție „nu configurat”.

### 4.3 Evenimentele pe care le primește ușa

Un lot este un obiect cu un singur câmp, `events`, lista evenimentelor (1 până la 500). Fiecare eveniment este un obiect **strict**: orice câmp care nu este în tabelul tipului lui se refuză cu motivul `schema`, nu se ignoră. Sumele sunt întregi, în bani.

#### 4.3.1 Câmpurile comune

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `v` | număr întreg | nu | Versiunea schemei. Lipsa înseamnă 1; orice altă valoare, inclusiv text sau nul, se refuză cu `unsupported_version` | lipsește |
| `id` | text | da | Identificatorul evenimentului, ales de producător; cheia de idempotență. De la 6 până la 64 de caractere; începe cu o literă sau o cifră; restul literele, cifrele și `_` `.` `:` `-` | `porti-0001-a1` |
| `source` | text | da | Producătorul care trimite. De la 2 până la 32 de caractere: litere mici, cifre, liniuță. Trebuie să fie producătorul cheii | `porti` |
| `ts` | text | da | Când s-a întâmplat, după ceasul producătorului: dată și oră ISO 8601 cu `Z` sau cu decalaj de forma `+hh:mm` / `-hh:mm`. Fără decalaj, doar data sau un număr: `schema` pe `ts` | `2026-07-09T18:04:11Z` |
| `kind` | text | da | Tipul, exact unul dintre cele zece | `gate_scan` |

Câmpurile `n` și `epoch` există doar pe cele șase tipuri de teren (nu pe cele de bilete: acolo un `n` sau un `epoch` este un câmp în plus, deci `schema`):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `n` | număr întreg, 1 până la 100000 | nu | De câte evenimente identice ține locul acesta (implicit 1). Doar `demo-emitter` poate trimite mai mult de 1; alții primesc `weight_not_allowed` | 5 |
| `epoch` | număr întreg, 1 până la 1000000 | nu | Epoca ceasului simulat al emițătorului demo; doar `demo-emitter`; alții primesc `epoch_not_allowed` | 7 |

Reguli de formă pentru identificatori: un „ref” (id de poartă, de loc, de produs, de post, `sku`) începe cu o literă sau cifră și are 1 până la 64 de caractere, litere, cifre, `_`, `.`, `-` (fără `:`). Un „ref extern” (`order_ref`, `ticket_ref`) începe cu o literă sau cifră și are 3 până la 64 de caractere, litere, cifre, `_`, `.`, `:`, `-`. Un „hash opac” are 32 până la 64 de caractere hexazecimale (cifre și literele a până la f, mari sau mici).

#### 4.3.2 Cele șase tipuri de teren

**`gate_scan`** (o scanare la o poartă; participant care intră sau iese)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `gate` | ref | da | Id-ul unei porți din `GET /api/ingest/reference` | `poarta-1` |
| `dir` | text | da | `in` sau `out` | `in` |
| `lane` | număr întreg, 1 până la 64 | da | Culoarul porții | 2 |
| `wristband` | hash opac | da | Hash al brățării, făcut de producător; nu se păstrează | 40 de caractere `a` |

**`payment`** (o plată la un bar sau stand)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `place` | ref | da | Id-ul unui bar sau stand | `bar-1` |
| `amount` | număr întreg, 0 până la 10000000 | da | Suma plății, în bani | 2400 |
| `items` | număr întreg, 1 până la 500 | da | Câte articole | 2 |
| `wristband` | hash opac | da | Ca mai sus | |

**`stock_move`** (o mișcare de stoc)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `place` | ref | da | Id-ul unui bar sau stand | `bar-1` |
| `product` | ref | da | `sku` al unui produs al acelui loc, din `reference` | `cola` |
| `delta` | număr întreg, nenul, de la -1000000 la 1000000 | da | Schimbarea de stoc în unități, cu semn (minus la vânzare). Zero se refuză cu `schema` | -2 |

**`location_ping`** (locația unuia care a dat acordul, doar în perimetru)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `cell` | text | da | O celulă a grilei perimetrului, `c:<coloană>:<rând>` (coloana și rândul sunt întregi de 1 până la 3 cifre, pot fi negative, fiindcă planul are coordonate negative), sau o zonă `z:<nume>` (1 până la 32 de caractere: litere mici, cifre, liniuță). Niciodată coordonate | `c:12:9` |
| `consent` | hash opac | da | Hash al acordului de locație; nu se păstrează | |

**`staff_checkin`** (pontajul unui post)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `post` | ref | da | Id-ul unui post existent | `F47` |
| `place` | ref | da | Id-ul oricărui punct de lucru existent (poartă, bar, stand, scenă etc.) | `poarta-1` |

**`staff_gate`** (o acreditare de staff, artist, partener sau presă citită la o poartă; nu se numără ca participant)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `gate` | ref | da | Id de poartă | `poarta-1` |
| `dir` | text | da | `in` sau `out` | `in` |
| `lane` | număr întreg, 1 până la 64 | da | Culoarul | 1 |
| `badge` | hash opac | da | Hash al insignei; nu se păstrează | |
| `badge_type` | text | da | `staff`, `artist`, `partener` sau `presa` | `staff` |

#### 4.3.3 Cele patru tipuri de bilete

Ele nu poartă `n` și `epoch`. Identificatorii sunt ai platformei (`order_ref`, `ticket_ref`, `sku`); Scena nu îi verifică într-un catalog al ei și nu are tabel de aliasuri. O persoană este doar `customer_ref`, un hash opac.

**`order_placed`**

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `order_ref` | ref extern | da | Numărul comenzii la platformă | `ORD-48213` |
| `customer_ref` | hash opac | da | Cumpărătorul, hash făcut de platformă; niciodată e-mailul (un e-mail aici dă `schema` pe `customer_ref`) | 64 de caractere hexazecimale |
| `total` | număr întreg, 0 până la 100000000 | da | Cât a plătit cumpărătorul, în bani, taxele incluse | 64900 |
| `coupon` | text, 2 până la 32 de caractere (litere, cifre, `_`, `-`) | nu | Codul de cupon folosit | `EARLY10` |
| `lines` | listă, 1 până la 50 de elemente | da | Liniile comenzii | un element |
| `lines[].sku` | ref | da | `sku` la platformă | `bilet-3-zile` |
| `lines[].qty` | număr întreg, 1 până la 100 | da | Cantitatea | 2 |

**`ticket_issued`**

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `ticket_ref` | ref extern | da | Id-ul biletului la platformă; nu este codul de bare citit la poartă | `TKT-90417` |
| `order_ref` | ref extern | da | Comanda din care vine; poate sosi înaintea comenzii | `ORD-48213` |
| `sku` | ref | da | Produsul | `bilet-3-zile` |
| `customer_ref` | hash opac | da | Deținătorul | |

**`ticket_updated`**

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `ticket_ref` | ref extern | da | Biletul schimbat; trebuie să existe deja în oglindă | `TKT-90417` |
| `change` | text | da | `personalized`, `checked_in` sau `transferred` | `checked_in` |
| `customer_ref` | hash opac | da doar la `transferred`; la celelalte schimbări se refuză | Noul deținător. Lipsa lui la `transferred`, ca și prezența lui la `personalized` sau `checked_in`, dă `schema` pe `customer_ref` | |

**`order_refunded`**

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `order_ref` | ref extern | da | Comanda rambursată; trebuie să existe deja în oglindă | `ORD-48213` |
| `amount` | număr întreg, 1 până la 100000000 | da | Suma dată înapoi, în bani | 64900 |

#### 4.3.4 Exemplele valide (cele din pagina „Surse de date” și din contract)

Câte un eveniment valid pe tip, cu hash-uri inventate. Câmpurile care nu apar în tabel lipsesc.

| Tip | `id` | `source` | `ts` | Restul câmpurilor |
|---|---|---|---|---|
| `gate_scan` | `porti-0001-a1` | `porti` | `2026-07-09T18:04:11Z` | `gate` `poarta-1`; `dir` `in`; `lane` 2; `wristband` hash |
| `payment` | `cashless-0001-a1` | `cashless` | `2026-07-09T18:04:15Z` | `place` `bar-1`; `amount` 2400; `items` 2; `wristband` hash |
| `stock_move` | `cashless-0002-a1` | `cashless` | `2026-07-09T18:04:15Z` | `place` `bar-1`; `product` `cola`; `delta` -2 |
| `location_ping` | `aplicatie-0001-a1` | `aplicatie` | `2026-07-09T18:04:20Z` | `cell` `c:12:9`; `consent` hash |
| `staff_gate` | `porti-0003-a1` | `porti` | `2026-07-09T18:04:30Z` | `gate` `poarta-1`; `dir` `in`; `lane` 1; `badge` hash; `badge_type` `staff` |
| `staff_checkin` | `porti-0002-a1` | `porti` | `2026-07-09T18:00:03Z` | `post` `F47`; `place` `poarta-1` |
| `order_placed` | `ticketing-0001-a1` | `ticketing` | `2026-07-09T10:15:00Z` | `order_ref` `ORD-48213`; `customer_ref` hash; `total` 64900; `coupon` `EARLY10`; `lines` un element cu `sku` `bilet-3-zile` și `qty` 2 |
| `ticket_issued` | `ticketing-0002-a1` | `ticketing` | `2026-07-09T10:15:04Z` | `ticket_ref` `TKT-90417`; `order_ref` `ORD-48213`; `sku` `bilet-3-zile`; `customer_ref` hash |
| `ticket_updated` | `ticketing-0003-a1` | `ticketing` | `2026-07-09T16:40:00Z` | `ticket_ref` `TKT-90417`; `change` `checked_in` |
| `order_refunded` | `ticketing-0004-a1` | `ticketing` | `2026-07-09T17:02:00Z` | `order_ref` `ORD-48213`; `amount` 64900 |

Aceste zece exemple trebuie să treacă regulile de formă ale tipului lor (un test le validează). Exemplele din pagina „Surse de date” sunt aceleași.

### 4.4 Răspunsul ușii

`200` cu un obiect:

| Câmp | Tip în cuvinte | Sens | Exemplu |
|---|---|---|---|
| `accepted` | număr întreg | Evenimentele noi, acum păstrate (de teren în magazia de evenimente, de bilete în oglindă) | 3 |
| `duplicates` | număr întreg | Evenimentele al căror `id` era deja păstrat: nu s-a schimbat nimic | 1 |
| `rejected` | număr întreg | Câte evenimente au fost respinse; egal cu lungimea listei `errors` | 1 |
| `errors` | listă | Un element pe eveniment respins, în ordinea indexului | |
| `errors[].index` | număr întreg | Locul evenimentului în lot, de la 0 | 4 |
| `errors[].reason` | text | Unul dintre cele 18 motive din 4.9 | `unknown_ticket` |
| `errors[].field` | text | Doar la `schema` și la `unsupported_version`: numele primului câmp greșit, calea cu puncte pentru câmpuri imbricate (de pildă `lines.0.qty`); niciodată valoarea. La un câmp în plus (nelistat) sau la o formă fără câmp de arătat câmpul poate lipsi | `wristband` |

Un lot retrimis întreg răspunde `accepted: 0` și `duplicates` egal cu numărul evenimentelor valide. Fiecare răspuns al celor trei rute poartă antetele `X-Scena-Schema: 1`, `Cache-Control: no-store` și `X-Content-Type-Options: nosniff`.

Răspunsul `GET /api/ingest/health`:

| Câmp | Tip în cuvinte | Sens | Exemplu |
|---|---|---|---|
| `ok` | adevărat/fals | Egal cu `reachable` | true |
| `sink` | text | `memory` sau `supabase` | `memory` |
| `reachable` | adevărat/fals | Magazia de evenimente se poate atinge | true |
| `last_aggregate_minute` | text ISO sau nul | Cel mai nou minut cu date agregate | `2026-07-09T18:04:00.000Z` |
| `last_received_at` | text ISO sau nul | Când a sosit ultimul eveniment de teren (ora Scenei) | `2026-07-09T18:04:11.000Z` |
| `seconds_since_last_event` | număr întreg sau nul | Secunde întregi (rotunjite, minim 0) de la ultimul eveniment de teren | 5 |
| `server_time` | text ISO | Ora serverului, ca un producător să-și vadă abaterea | `2026-07-09T18:04:16.000Z` |

Starea HTTP este 200 dacă `reachable` este adevărat și 503 altfel (cu același corp). Nu conține nicio cheie și niciun număr de oameni.

Răspunsul `GET /api/ingest/reference` (secțiunea 5.9): `gates` (lista id-urilor porților, sortate alfabetic), `places` (listă de obiecte cu `id`, `kind` și `products`, cu `kind` `bar` sau `stand` și `products` lista `sku` ale locului, sortată natural după id), `cells` (celulele grilei din perimetru, ca `c:<coloană>:<rând>`), `zones` (cele șase zone, `z:perimetru`, `z:camping`, `z:parcare-mare`, `z:parcare-mica`, `z:autobuze`, `z:drop-off`), `posts` (listă de obiecte cu `id` și `place`, sortată natural după id), `grid` (4: latura unei celule în unități de plan).

Răspunsul `POST /api/regie/emitator`: vezi secțiunea 5.11.

### 4.5 Ce se păstrează din evenimentele de teren

**Evenimentul păstrat** (un rând, fără nicio persoană):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | Același `id`; cheie unică | `porti-0001-a1` |
| `source` | text | da | Producătorul | `porti` |
| `kind` | text | da | Unul dintre cele șase tipuri de teren | `gate_scan` |
| `ts` | text ISO UTC | da | Momentul producătorului, normalizat la UTC cu milisecunde | `2026-07-09T17:55:00.000Z` |
| `received_at` | text ISO UTC | da | Momentul Scenei la ușă, citit o singură dată pe cerere; niciodată din cerere, niciodată ceasul demo | `2026-07-09T18:00:00.000Z` |
| `ref` | text | da | Despre ce este: poarta; locul; `<loc>|<produs>` la `stock_move`; celula sau zona; locul de muncă la `staff_checkin` | `bar-1|cola` |
| `n` | număr întreg | da | Greutatea (implicit 1) | 1 |
| `amount` | număr întreg | da | Bani la `payment`; unități cu semn la `stock_move`; 0 în rest. Per eveniment: agregatul îl înmulțește cu `n` | 2400 |
| `payload` | hartă de text la text sau număr | da | `gate_scan`: `dir`, `lane`; `payment`: `items`; `stock_move`: gol; `location_ping`: gol; `staff_checkin`: `post`; `staff_gate`: `dir`, `lane`, `type` (felul acreditării); la un eveniment cu epocă, în plus `epoch` | |

Hash-urile (`wristband`, `consent`, `badge`) nu se păstrează nicăieri: nici în rândul evenimentului, nici în agregate, nici în jurnale (un test caută hash-ul trimis în tot ce s-a păstrat și nu îl găsește).

**Seriile** în care se adună: `gate_in`, `gate_out`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_in`, `staff_out`. Un `gate_scan` cu `dir` `out` intră în `gate_out`, altfel în `gate_in`. Un `staff_gate` cu `dir` `out` intră în `staff_out`, altfel în `staff_in` (două serii pe care nicio cifră publică nu le citește: acreditările nu se numără ca participanți). Celelalte intră în seria cu numele tipului. Pentru un eveniment cu epocă, seria agregatului se scrie cu sufixul „.e<epocă>” (de pildă „gate_in.e7”).

**Agregatul pe minut:** un rând pentru fiecare combinație (minutul lui `ts`, seria, epoca, `ref`): `count` este suma greutăților `n`, `amount` este suma lui `amount` înmulțit cu `n`. **Agregatul pe zi festival:** același lucru, pe ziua festivalului căreia îi aparține `ts` (ziua se schimbă la 06:00 pe ceasul de perete al Bucureștiului: un eveniment la 2026-07-10 02:59 UTC este în ziua `2026-07-09`, unul la 03:00 UTC în `2026-07-10`; iarna limita este 04:00 UTC). **Agregatul de respingeri:** un rând pentru (minutul în care s-a respins, producătorul, motivul) cu numărul respingerilor.

**Rândul de statistică a unui producător:** `source`; `last_received_at` (cea mai nouă oră de primire a unui eveniment al lui, nul dacă nu a trimis niciunul); `rows_last_5min` (câte rânduri a primit în ultimele 5 minute; un eveniment cu greutate este un singur rând).

**Starea magaziei:** `reachable` (adevărat/fals), `last_minute` (cel mai nou minut cu date, sau nul), `error` (opțional, un cuvânt: „PostgREST <cod>” sau „unreachable”).

**În memorie** (implicit, pentru dezvoltare și teste): un singur proces, nimic durabil; se păstrează cel mult 200000 de evenimente individuale, iar la depășire cele mai vechi se șterg (agregatele rămân, dar un `id` șters care se retrimite se mai acceptă o dată). **În Supabase:** patru tabele cu aceleași forme: `scena_events` (cheie primară `id`; coloanele din tabelul de mai sus, `payload` JSON; indecși pe `received_at`, pe (`source`, `received_at`) și pe `ts`), `scena_event_minutes` (minute, kind, ref, count, amount; cheie compusă), `scena_event_days` (day, kind, ref, count, amount) și `scena_event_rejects` (minute, source, reason, count). Un declanșator după inserare adună evenimentele noi în minute și zile; o funcție `scena_note_reject` crește contorul de respingeri; securitatea la nivel de rând este pornită peste tot și politicile cer cheia de acces a magaziei; o funcție de curățare șterge evenimentele, minutele și respingerile mai vechi de 7 zile și zilele mai vechi de 35. Tabelele nu au coloane pentru brățări, acorduri sau persoane. Detaliile magaziei la distanță (antete, URL, pagini de 1000, plafon de 12 pagini, timeout de 10 secunde) sunt în 5.10.

### 4.6 Oglinda comenzilor și a biletelor

Formele sunt în [02 Magazia de date](02-magazie-date.md), secțiunea 4.10 (colecțiile `platform` și `platform_journal`). Rezumat ca să se poată citi acest modul singur:

- `platform`, cheile `order:<order_ref>` și `ticket:<ticket_ref>`. Comanda: `kind` `order`, `order_ref`, `customer_ref`, `total`, `coupon` (sau nul), `lines`, `placed_at` (ISO UTC al lui `ts`), `status` (`placed` sau `refunded`), `refunded` (bani dați înapoi până acum), `source`. Biletul: `kind` `ticket`, `ticket_ref`, `order_ref`, `sku`, `customer_ref` (deținătorul curent), `issued_at`, `status` (`valid` sau `cancelled`), `personalized`, `checked_in`, `transferred`, `source`.
- `platform_journal`, cheia `id` al evenimentului: `id`, `source`, `kind`, `ts` (ISO UTC), `ref` (`ticket_ref` dacă evenimentul îl are, altfel `order_ref`), `received_at`. Doar se adaugă. Nu conține nicio persoană.
- `outbox`, cheia `<tip>:<decizie>`: `id`, `type` (`grant_ticket`, `issue_coupon`, `open_refund_case`), `ref`, `detail`, `created_at`, `delivery` (mereu `not_sent`).

### 4.7 Configurația ingestiei și starea emițătorului

În colecția `control`, cheia `state`, câmpul `ingest` (forma completă: 02, secțiunea 4.10). Lipsa lui înseamnă „simulare, emițător oprit”.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `source` | text | da | `simulator` (implicit) sau `live`; sursa numerelor din Event Control și din cititorii de agregate | `simulator` |
| `emitter.running` | adevărat/fals | da | Emițătorul pornit | false |
| `emitter.cursor_ms` | număr întreg | da | Tot ce e înaintea acestui moment (milisecunde de la 1970) a fost trimis; 0 înseamnă „încă nimic” | 0 |
| `emitter.started_at` | text ISO sau nul | da | Când a pornit | nul |
| `emitter.last_tick_at` | text ISO sau nul | da | Ultimul tick | nul |
| `emitter.sent_total` | număr întreg | da | Evenimente de teren acceptate de la pornire (un eveniment cu greutate se numără ca unul; evenimentele de bilete ale magazinului nu se adună aici) | 0 |
| `emitter.last_error` | text sau nul | da | Ultima problemă, în cuvinte, fără cheie și fără conținut de eveniment; nul când ultimul tick a mers | nul |
| `emitter.epoch` | număr întreg | da | Epoca evenimentelor demo; crește la fiecare pornire și când se mută ceasul demo; 0 înainte de prima pornire | 0 |
| `emitter.clock_offset_min` | număr întreg | da | Decalajul ceasului demo (minute) sub care a început epoca | 0 |

Valoarea implicită a stării emițătorului (oprit): `running` fals, `cursor_ms` 0, `started_at` nul, `last_tick_at` nul, `sent_total` 0, `last_error` nul, `epoch` 0, `clock_offset_min` 0.

### 4.8 Datele demo exacte

Seed-ul complet este în [04 Start, ghid de testare și resetare](04-start-reset.md), secțiunea 4; aici sunt doar datele de care depind testele acestui modul.

**Locurile (din seed-ul de 48 de puncte de lucru; id, nume):**

| Fel | Id-uri | Observații |
|---|---|---|
| Porți (`poarta`) | `poarta-1` „Intrarea de nord-vest”, `poarta-2` „Fast Lane nord-vest”, `poarta-3` „Intrarea de sud-est”, `poarta-4` „Fast Lane sud-est” | capacitatea de scanare pe minut a unei porți, în ordinea listei de mai sus: 120, 100, 100, 60 (se folosește la coada estimată, 5.15) |
| Baruri | `bar-1` „Bar VIP”, `bar-2` până la `bar-7`, `bar-8` „Coffee / Bar” | 8 baruri; fiecare are 7 până la 10 produse |
| Standuri | `stand-1` până la `stand-10` „Food Corner 1..10” | 10 standuri; fiecare are 6 până la 8 produse |
| Posturi | 959 de posturi; ex. `DG`, `F47`; `reference.posts` le dă sortate natural, primul post al listei este cel pe care îl iau testele | un `staff_checkin` valid cere un post existent și un punct de lucru existent |

**Produsele unui loc.** Lista de produse a unui bar sau stand este o funcție determinată de id-ul locului și de sămânța zilei (`seed` din `control`, implicit `20261212`), definită în [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md): se alege, deterministic, un subset de 7 până la 10 produse (bar) sau 6 până la 8 (stand) din catalogul de mai jos, iar capacitatea de bază se scalează cu un factor între 0,8 și 1,3, rotunjit la zeci (minim 10). Ușa, `reference` și emițătorul trebuie să folosească exact aceeași funcție. Catalogul (sku, capacitate de bază, unitate): bar: `apa-plata` 1800 buc, `limonada` 900 buc, `cola` 1500 buc, `bere-draft` 1400 L, `bere-sticla` 1200 buc, `cidru` 700 buc, `vin-spritz` 500 L, `cocktail-mix` 400 L, `energizant` 800 buc, `gheata` 600 kg; stand: `hotdog` 900 buc, `burger` 800 buc, `cartofi` 400 kg, `paste` 450 buc, `vegan-bowl` 350 buc, `inghetata` 600 buc, `apa-stand` 1000 buc, `sosuri` 120 kg. Testele nu depind de ce subset ia un loc anume: ele iau primul loc din `reference` și primul lui produs. Un `sku` care nu este în lista locului se respinge cu `unknown_product`.

**Perimetrul.** Cele șase contururi sunt cele din [06 Structura evenimentului](06-structura-decizii.md) și [07 Harta 3D](07-harta-3d.md): `perimetru` (pătratul festivalului), `camping`, `parcare-mare`, `parcare-mica`, `autobuze`, `drop-off`. Grila de celule are latura de 4 unități de plan; celula `c:<i>:<j>` are centrul în `(4·i + 2, 4·j + 2)`; este în perimetru dacă acel centru este în interiorul vreunui contur. `reference.cells` are mai mult de 50 de celule. `z:camping` este zonă validă; `z:heliport` nu este (nu există în listă). `c:999:999` este în afara perimetrului. Dacă un plan nu are niciun contur, nicio celulă nu este în perimetru.

**Momente folosite de teste** (ora afișată este cea din câmpurile UTC, cum o folosește planul zilei):

| Nume în teste | Moment | Unde se folosește |
|---|---|---|
| Ziua festivalului | joi 9 iulie 2026 (ziua „reluată”), cu porțile deschise de la 14:00 și intrarea ultimă la 02:00 | toate testele live |
| „Acum”, ora 21:00 | 2026-07-09T21:00:00Z | testele live, ale emițătorului, ale rezolvatorului |
| „Acum”, vârful | 2026-07-09T18:30:00Z | testul ritmului de poartă |
| Ora de primire fixă | 2026-07-09T18:00:00Z | testele ceasului la ușă (vară, București UTC+3) |
| Ora seed-ului de test | 2026-11-26T12:00:00Z | magazia de teste și testele evenimentelor de bilete |
| Un moment din noiembrie | 2026-11-27T01:22:40Z (alt moment 2026-11-27 hh:mm:17) | modul „în afara lui iulie” și modul „ceas demo” |

**Cele opt ore ale testului „toate modurile de ceas”** (ora:minut): 00:30, 03:30, 05:59, 06:01, 13:59, 14:01, 18:30, 23:59, în trei moduri: „iulie real” (ora reală este 9 iulie 2026, la secunda 17), „în afara lui iulie (program reluat)” (ora reală este 27 noiembrie 2026, la secunda 17; programul zilei se reia) și „ceas demo” (ora reală este 2026-11-27T01:22:40Z, iar ceasul demo este pus pe ziua `2026-07-09`, la minutul `h·60+m`, unde orele 00 până la 11 se numără ca 24 până la 35 și o oră de după 06:00 din noapte, adică un minut de la 1800 în sus, se sare). Rezultatul cerut este în secțiunea 7.7.

**Evenimentele de bilete ale testelor** (ora lor `ts` este cu un minut înaintea lui 2026-11-26T12:00:00Z): comanda `ORD-1001`, `customer_ref` de 40 de litere `a`, `total` 64900, cupon `EARLY10`, o linie `bilet-3-zile` cantitate 2; biletele `TKT-1`, `TKT-2`, `TKT-3` ale comenzii; rambursări de 1000, 10000, 54901 (peste rest) și 54900 (restul exact: 64900 minus 10000 este 54900); `customer_ref` nou de 40 de litere `b` la transfer.

**Evenimentele de teren ale testelor:** hash opac de 40 de litere `a`; un alt hash de 48 de litere `b`; id-uri ca `porti-test-<i>`; loturi de 500 și 501 de evenimente; un corp de 300 KB; limitele micșorate ale limitatorului de probă (2 loturi și 10 evenimente pe minut).

**Lotul amestecat al testului „un lot amestecat”** (15 evenimente, în ordine; valid = `gate_scan`, `payment` sau unul de mai jos; rezultat cerut: 3 acceptate, 12 respinse):

| Index | Eveniment | Rezultat |
|---|---|---|
| 0 | `gate_scan` valid | acceptat |
| 1 | `gate_scan` cu poarta `poarta-inexistenta` | `unknown_gate` |
| 2 | `payment` la `bar-inexistent` | `unknown_place` |
| 3 | `stock_move` cu produsul `nu-exista` | `unknown_product` |
| 4 | `staff_checkin` cu postul `NU-EXISTA` | `unknown_post` |
| 5 | `gate_scan` cu `ts` cu 11 minute în viitor | `ts_future` |
| 6 | `gate_scan` cu `ts` cu 25 de ore în urmă | `ts_past` |
| 7 | `location_ping` pe `c:999:999` | `outside_perimeter` |
| 8 | `gate_scan` cu `wristband` „12345678” | `schema`, câmpul `wristband` |
| 9 | `gate_scan` cu un câmp în plus `nume` | `schema` |
| 10 | `gate_scan` cu `source` `cashless`, trimis de `demo-emitter` | `source_mismatch` |
| 11 | `gate_scan` valid | acceptat |
| 12 | același eveniment ca indexul 11 (același `id`) | `duplicate_in_batch` |
| 13 | `location_ping` pe `z:heliport` | `outside_perimeter` |
| 14 | `payment` valid | acceptat |

**Datele testului de locație:** 150 de pinguri într-o celulă „aglomerată” (30 de oameni, un ping pe minut în fiecare din ultimele 5 minute) și 25 într-o celulă „liniștită” (5 oameni); plus o scanare la poartă ca „înăuntru” să nu fie 0. Celula aglomerată apare pe hartă, cea liniștită nu (prag 20 de oameni).

**Datele testului „un singur producător”:** 300 de `gate_scan` de la `porti`, la porți alternate, la câte o secundă unul față de celălalt, începând cu 5 secunde înaintea lui „acum”; rezultatul cerut este 300 de intrați și 300 înăuntru.

### 4.9 Motivele de respingere și erorile HTTP

**Cele 18 motive** (apar în `errors[].reason`, cu starea HTTP 200). Textele sunt cele afișate de pagina „Surse de date”, în română ca mai jos, în engleză traduse:

| Cod | Text RO | Text EN |
|---|---|---|
| `unsupported_version` | „Versiunea schemei (v) nu este acceptată. Azi se acceptă doar v 1.” | „The schema version (v) is not accepted. Only v 1 is accepted today.” |
| `schema` | „Forma evenimentului nu respectă schema (câmp lipsă, în plus sau cu valoare greșită).” | „The shape of the event does not follow the schema (a field is missing, extra or has a wrong value).” |
| `source_mismatch` | „Câmpul source nu este producătorul căruia îi aparține cheia.” | „The source field is not the producer the key belongs to.” |
| `kind_not_allowed` | „Acest producător nu are voie să trimită acest tip de eveniment.” | „This producer may not send this type of event.” |
| `weight_not_allowed` | „Doar emițătorul demo poate trimite n mai mare ca 1.” | „Only the demo emitter can send n greater than 1.” |
| `epoch_not_allowed` | „Doar emițătorul demo poate trimite epoch.” | „Only the demo emitter can send epoch.” |
| `unknown_gate` | „Poarta nu există.” | „The gate does not exist.” |
| `unknown_place` | „Locul nu există.” | „The place does not exist.” |
| `unknown_product` | „Produsul nu există la acest loc.” | „The product does not exist at this place.” |
| `unknown_post` | „Postul nu există.” | „The post does not exist.” |
| `ts_future` | „Ora este cu mai mult de 10 minute în viitor.” | „The time is more than 10 minutes in the future.” |
| `ts_past` | „Ora este cu mai mult de 24 de ore în trecut.” | „The time is more than 24 hours in the past.” |
| `outside_perimeter` | „Celula sau zona este în afara perimetrului în care se colectează locația.” | „The cell or zone is outside the perimeter where location is collected.” |
| `duplicate_in_batch` | „Același id apare de două ori în lot.” | „The same id appears twice in the batch.” |
| `unknown_order` | „Comanda nu există în oglindă: trimite întâi order_placed, apoi retrimite.” | „The order does not exist in the mirror: send order_placed first, then resend.” |
| `unknown_ticket` | „Biletul nu există în oglindă: trimite întâi ticket_issued, apoi retrimite.” | „The ticket does not exist in the mirror: send ticket_issued first, then resend.” |
| `ref_exists` | „O comandă sau un bilet cu acest ref există deja (cu alt id de eveniment).” | „An order or a ticket with this ref already exists (with another event id).” |
| `refund_exceeds_total` | „Suma rambursată depășește totalul comenzii.” | „The refunded amount is more than the order total.” |

**Erorile HTTP ale ușii** (12 coduri). Corpul este mereu un obiect cu un singur câmp `error`, care are `code` și `message` (în română) și, la `rate_limited`, în plus `retry_after_seconds`. Mesajul nu repetă nimic din ce a trimis apelantul. Toate poartă antetele comune din 4.4; cele cu starea 401 poartă în plus `WWW-Authenticate: Bearer realm="scena-ingest"`; `rate_limited` poartă `Retry-After: <secunde>`.

| `code` | Stare | Mesaj RO (exact) |
|---|---|---|
| `not_configured` | 503 | „Primirea de evenimente nu este configurată (SCENA_INGEST_KEYS lipsește).” |
| `missing_key` | 401 | „Lipsește cheia: trimite Authorization: Bearer <cheie>.” |
| `missing_producer` | 401 | „Lipsește antetul X-Scena-Producer cu numele producătorului.” |
| `unknown_producer` | 401 | „Producător necunoscut sau fără cheie.” |
| `bad_key` | 401 | „Cheie greșită.” |
| `unsupported_media_type` | 415 | „Trimite cererea ca JSON (Content-Type: application/json).” |
| `too_large` | 413 | „Cererea depășește 256 KB.” |
| `bad_json` | 400 | „Corpul nu este JSON valid.” |
| `bad_batch` | 400 | „Corpul trebuie să fie { "events": [...] } cu 1 până la 500 de evenimente.” |
| `rate_limited` | 429 | „Prea multe cereri de la acest producător. Mai încearcă peste câteva secunde.” |
| `store_unavailable` | 503 | „Nu pot citi datele de referință. Încearcă din nou.” |
| `sink_unavailable` | 503 | „Nu pot salva evenimentele. Încearcă din nou: ce a fost trimis poate fi retrimis, fiindcă fiecare id se păstrează o singură dată.” |

**Erorile rutei emițătorului** (`POST /api/regie/emitator`): vezi 5.11.

### 4.10 Limitele (tabel de referință)

| Nume | Valoare |
|---|---|
| Evenimente pe lot | 500 (minim 1) |
| Mărimea cererii | 256 KB (262144 de octeți) |
| Versiunea schemei | 1 |
| `ts` în viitor | cel mult 10 minute, limita inclusă |
| `ts` în trecut | cel mult 24 de ore, limita inclusă |
| Loturi pe minut, pe producător și pe instanță | 120 |
| Evenimente pe minut, pe producător și pe instanță | 60000 |
| Linii pe comandă | 50 |
| Sumă maximă (comandă, rambursare) | 100000000 de bani |
| Plată maximă | 10000000 de bani |
| Greutate maximă `n` | 100000 |
| Prag implicit „fără date” | 120 secunde |

## 5. Reguli

### 5.1 Reguli numerotate

**ING-01.** **Un singur drum de intrare.** Orice sistem din afară (porți, cashless, aplicație, platforma de bilete, telefonul unui post) și emițătorul demo trimit evenimente pe aceeași rută, `POST /api/ingest/events`, cu aceeași validare. Nu există a doua cale de scriere a evenimentelor de teren sau de bilete. Emițătorul demo și pontajul `teren` apelează chiar handler-ul rutei, în același proces, la o adresă fixă care nu se rezolvă niciodată (nimic din cererea apelantului nu hotărăște unde se trimite cheia).

**ING-02.** **Șase producători, tipuri fixe.** Producătorii sunt exact cei din 4.1. O cheie pentru un nume care nu este în listă se ignoră: un nume necunoscut este mereu 401 `unknown_producer`. Un producător trimite doar tipurile lui; alt tip este `kind_not_allowed`.

**ING-03.** **Cheile se păstrează ca SHA-256.** Aplicația ține doar hash-ul SHA-256 al fiecărei chei (variabila `SCENA_INGEST_KEYS`) și compară în timp constant. Cheia nu se trimite în corpul cererii, nu apare în niciun răspuns, în niciun jurnal și în nicio pagină. Trimiterea hash-ului în loc de cheie nu intră (401). În afara producției, fără variabilă, există cheile de dezvoltare; în producție, fără variabilă sau cu una stricată, ușa răspunde 503 `not_configured` la orice cerere, și cu cheie, și fără.

**ING-04.** **Ordinea autentificării.** (1) Fără chei configurate: 503 `not_configured`. (2) Antetul `Authorization` lipsește, nu este de forma „Bearer <cheie>” (cuvântul „Bearer” cu litere mari sau mici, spațiu sau spații, un singur șir fără spații până la capăt) sau cheia este goală: 401 `missing_key`. (3) Antetul `X-Scena-Producer` lipsește sau este gol după tăierea spațiilor: 401 `missing_producer`. (4) Se calculează SHA-256 al cheii primite și se compară în timp constant cu hash-ul producătorului numit; pentru un producător fără hash se compară cu un șir fix de 32 de octeți zero, ca timpul de răspuns să nu arate ce nume există. (5) Producător fără hash sau necunoscut: 401 `unknown_producer`; hash diferit: 401 `bad_key`. Cheia altui producător este tot o cheie greșită. Un 401 poartă `WWW-Authenticate: Bearer realm="scena-ingest"`. Un refuz de autentificare se scrie într-o singură linie de jurnal cu starea și codul refuzului, fără nimic din cerere.

**ING-05.** **Ordinea verificărilor unei cereri.** După autentificare: tipul de conținut (415), mărimea (413), JSON-ul (400 `bad_json`), forma lotului (400 `bad_batch`), limita de cereri (429), citirea datelor de referință (503 `store_unavailable`), apoi judecarea fiecărui eveniment și păstrarea (503 `sink_unavailable` dacă păstrarea eșuează). Ordinea contează: un lot prea mare nu consumă din limita de cereri; un lot refuzat de limită nu se judecă.

**ING-06.** **Mărimi.** Tipul de conținut este judecat după partea dinaintea primului `;`, fără spații, cu litere mici: trebuie să fie exact `application/json`. Mărimea este refuzată (413) în două feluri: dacă antetul `Content-Length` este un număr mai mare de 262144, sau dacă, după citirea corpului, textul are mai mult de 262144 de octeți UTF-8 (exact 262144 trece). Lotul este un obiect (nu listă, nu nul) cu câmpul `events`, o listă de 1 până la 500 de elemente; un obiect fără `events`, `events` gol, 501 de elemente sau corp listă dau 400 `bad_batch`; exact 500 intră.

**ING-07.** **Fiecare eveniment este judecat separat.** Un eveniment care nu trece primește un motiv cu indexul lui; restul intră. Un lot cu evenimente bune și rele răspunde 200. Un eveniment respins nu lasă nicio urmă în magazie sau în oglindă și poate fi retrimis cu același `id`.

**ING-08.** **Ordinea verificărilor unui eveniment** (prima care eșuează hotărăște motivul): (1) versiunea: dacă obiectul are câmpul `v` cu orice valoare în afară de 1 (inclusiv 0, 2, textul „1” sau nul), `unsupported_version` cu `field` `v`, pe oricare dintre cele zece tipuri; (2) forma strictă a tipului lui (`schema`, cu primul câmp greșit); (3) `source` egal cu producătorul cheii (`source_mismatch`); (4) tipul permis producătorului (`kind_not_allowed`); (5) la tipurile de teren, `n` mai mare ca 1 la un producător fără greutăți (`weight_not_allowed`) și `epoch` prezent la un producător fără greutăți (`epoch_not_allowed`); (6) ora (`ts_future`, `ts_past`) și apoi referințele (`unknown_gate`, `unknown_place`, `unknown_product`, `unknown_post`, `outside_perimeter`); (7) același `id` văzut deja mai sus în același lot (`duplicate_in_batch`). Evenimentele de bilete mai pot fi respinse de oglindă (`unknown_order`, `unknown_ticket`, `ref_exists`, `refund_exceeds_total`), după ce celelalte au fost păstrate. Un `id` intră în lista „văzute în lot” numai dacă a trecut toate verificările de mai sus, deci un al doilea eveniment cu același `id` care ar fi invalid pe alt temei primește acel temei, nu `duplicate_in_batch`.

**ING-09.** **Strictețe.** Un câmp care nu este listat în tabelul tipului (un e-mail, un nume, un telefon, un text liber, `received_at`, `n` pe un eveniment de bilete) se refuză cu `schema`, nu se ignoră. Tipurile sunt stricte: un număr scris ca text (`"64900"`), un total negativ, o sumă zecimală, o cantitate 0, o listă `lines` goală, un `customer_ref` care este adresă de e-mail, un `change` necunoscut, un `change` lipsă, un `amount` lipsă sau 0 la `order_refunded`, un `sku` număr, un `wristband` care nu e hash (de pildă „12345678”) dau `schema` cu numele câmpului (`lines.0.qty` pentru cantitatea din prima linie). `ticket_updated` cu `change` `transferred` fără `customer_ref`, sau cu `change` `personalized` sau `checked_in` și cu `customer_ref`, dă `schema` pe `customer_ref`. Un `ts` fără decalaj, doar cu dată sau număr dă `schema` pe `ts`.

**ING-10.** **Idempotență.** Cheia de idempotență este `id`. Un eveniment al cărui `id` este deja păstrat nu schimbă nimic (nici evenimentele, nici agregatele, nici oglinda, nici cifrele) și se numără în `duplicates`. Primul `received_at` rămâne: retrimiterea la 20 de minute distanță nu îl rescrie. Același `id` de două ori în același lot: al doilea primește `duplicate_in_batch`, iar o singură aplicare are loc. Un lot retrimis întreg răspunde `accepted: 0`. La reluare după o pană producătorul retrimite ce nu a primit răspuns 200, pentru orice eveniment din ultimele 24 de ore.

**ING-11.** **Ordinea nu este garantată.** Un eveniment se numără în minutul numit de `ts`, oricând și în orice ordine ar ajunge: aceleași evenimente în altă ordine dau aceleași sume pe minut; `received_at` urmează sosirea, nu `ts`. Un `ticket_issued` poate sosi înaintea `order_placed` al lui; `ticket_updated` și `order_refunded` cer ca biletul, respectiv comanda, să existe deja.

**ING-12.** **Două momente, un singur ceas al Scenei.** Un eveniment are `ts` (al producătorului, păstrat ca instant în UTC) și `received_at` (al Scenei, la ușă). `received_at` se citește o singură dată pe cerere, pe server, la începutul judecății, și se pune pe toate evenimentele lotului; nu vine niciodată din cerere (un `received_at` trimis este `schema`) și nu este niciodată ceasul demo (ora simulată, comutatorul `clock_paused` și cursorul de timp schimbă ce arată ecranele, nu când a ajuns un eveniment). Codul din straturile de domeniu ale ingestiei, oglinzii, comutatoarelor și Event Control nu citește niciun ceas: momentul se primește ca parametru.

**ING-13.** **Fereastra de timp.** `ts` se judecă față de `received_at`, la milisecundă, cu limitele incluse: cu cel mult 10 minute după `received_at` se ia; cu mai mult de 10 minute și o milisecundă este `ts_future`; cu cel mult 24 de ore înainte se ia; cu mai mult de 24 de ore și o milisecundă este `ts_past`. Se aplică la fel tuturor celor zece tipuri. Scena nu mută, nu rotunjește și nu corectează niciodată un `ts` ca să încapă; refuzul este al evenimentului, nu al lotului. Decalajul producătorului se respectă: `21:00:00+03:00` este `18:00:00Z`; aceeași oră locală trimisă cu `Z` înseamnă trei ore mai târziu și este `ts_future` dacă lotul ajunge la 18:00Z.

**ING-14.** **Ziua de festival.** Se taie la 06:00 pe ceasul de perete al Bucureștiului (UTC+2 iarna, UTC+3 de la ultima duminică din martie, ora 01:00 UTC, până la ultima duminică din octombrie, ora 01:00 UTC), la fel în aplicație și în declanșatorul din magazia la distanță. Ziua nu se scurtează și nu se lungește la noaptea schimbării de oră. Totalul pe zi se numără pe `ts`, nu pe ora de primire.

**ING-15.** **Referințe de teren.** `gate_scan` și `staff_gate` cer o poartă existentă (`unknown_gate`). `payment` și `stock_move` cer un bar sau un stand existent (`unknown_place`); `stock_move` cere în plus un `sku` din lista produselor locului (`unknown_product`). `staff_checkin` cere un post existent (`unknown_post`) și orice punct de lucru existent ca `place` (`unknown_place`). Evenimentele de bilete nu sunt verificate față de nimic al Scenei.

**ING-16.** **Locația.** O celulă `c:<i>:<j>` este primită numai dacă centrul ei este în perimetru; un plan fără contur de perimetru nu are celule valide. O zonă `z:<nume>` este primită numai dacă numele este una dintre cele șase zone. Altfel `outside_perimeter`. O celulă sau o zonă cu formă greșită (de pildă `c:1` sau o literă mare) este `schema`.

**ING-17.** **Datele personale nu intră.** Scena nu primește și nu păstrează: e-mail, nume, telefon, adresă, vârstă, date de card sau de cont, parole, codul de bare al unui bilet, numărul unei brățări, coordonate GPS, text liber. O persoană este un hash opac de 32 până la 64 de caractere hexazecimale pe care îl face producătorul (`wristband`, `consent`, `badge`, `customer_ref`). Hash-ul brățării, al acordului și al insignei se verifică doar ca formă și nu se păstrează. Nicio vedere a Event Control și niciun răspuns al operațiilor de control nu conține vreun șir de 32 sau mai multe caractere hexazecimale, nici câmpurile `wristband`, `consent`, `device`, `barcode`, `email`, `ticket`, `customer_email`.

**ING-18.** **Ce se păstrează dintr-un eveniment de teren.** Doar rândul din 4.5: `id`, `source`, `kind`, `ts` (UTC, normalizat), `received_at`, `ref`, `n`, `amount`, `payload`. Agregatele pe minut și pe zi se adună din aceleași rânduri, o singură dată pe `id`.

**ING-19.** **Seriile.** Un `gate_scan` cu `dir` `out` intră în `gate_out`, altfel în `gate_in`; un `staff_gate` în `staff_out` sau `staff_in` (acreditările nu se numără niciodată ca participanți și nicio cifră publică nu citește aceste două serii); celelalte tipuri în seria cu numele lor. La un eveniment cu epocă, seria agregatului are sufixul „.e<epocă>”. `count` adună greutățile; `amount` adună suma înmulțită cu greutatea (bani la plăți, unități cu semn la `stock_move`).

**ING-20.** **Evenimentele de bilete nu intră în cifrele pe minut.** Ele nu se păstrează în magazia de evenimente de teren și nu se adună pe minut sau pe zi; ele schimbă oglinda (ING-21) și se notează în jurnalul oglinzii. Ele nu sunt citite de niciun ecran live (poarta, Frontrow, Bucla și recomandările citesc stand-in-ul).

**ING-21.** **Oglinda este a platformei.** Platforma de bilete este sursa de adevăr; Scena doar ascultă. Un eveniment nou de bilete se aplică oglinzii și se scrie în jurnalul oglinzii o singură dată; un `id` deja în jurnal este reluare și nu schimbă nimic. Regulile pe tip sunt în 5.7.

**ING-22.** **Respingerile se numără.** Fiecare respingere (inclusiv cele ale oglinzii) crește contorul (minutul primirii, producătorul, motivul); numărarea este „cel mult o dată încercată”: dacă eșuează, lotul a fost deja răspuns și nu se schimbă răspunsul. Erorile de cerere (401, 413, 415, 400, 429, 503) nu se numără ca respingeri de evenimente.

**ING-23.** **Limita de cereri.** Pe producător și pe instanță a serverului: cel mult 120 de loturi și cel mult 60000 de evenimente într-o fereastră de 60 de secunde. Algoritmul este în 5.8. Depășirea dă 429 `rate_limited` cu antetul `Retry-After` și `retry_after_seconds`, minim 1.

**ING-24.** **Forma răspunsurilor.** 200 cu `accepted`, `duplicates`, `rejected`, `errors`. Fiecare răspuns al celor trei rute poartă `X-Scena-Schema: 1`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. Erorile sunt un obiect cu un singur câmp `error`, care conține `code` și `message`, cu mesajul în română din 4.9, și nu repetă nimic din ce a trimis apelantul; o respingere de eveniment numește cel mult primul câmp greșit, niciodată valoarea lui.

**ING-25.** **Jurnalele nu au conținut de eveniment.** Ruta scrie o singură linie de jurnal pe cerere: tipul de linie „ingest”, producătorul, starea HTTP și numerele (`received`, `accepted`, `duplicates`, `rejected`); un refuz de autentificare scrie starea și codul refuzului. Nu scrie niciodată un `id`, o poartă, un hash, o cheie sau o valoare trimisă (un test verifică absența lor). Aceasta este și regula jurnalelor la erorile de păstrare (linie cu starea 503 și fără numere).

**ING-26.** **Sănătatea.** `GET /api/ingest/health` cere aceeași cheie (aceleași 401 și 503 ca ușa), nu are secrete și nu numără oameni. Răspunsul este în 4.4, cu starea 200 sau 503.

**ING-27.** **Lista de identificatori.** `GET /api/ingest/reference` cere aceeași cheie și dă id-urile pe care un producător de teren le poate folosi (4.4, 5.9). Nu numește nicio persoană. O citire a datelor de referință care eșuează dă 503 `store_unavailable`.

**ING-28.** **Magazia de evenimente.** Adăugarea este idempotentă pe `id`; agregatele le ține chiar magazia (declanșatorul bazei de date, sau contabilitatea magaziei din memorie), nu cititorul. Magazia din memorie este implicită (dezvoltare și teste); cea Supabase se alege când magazia de documente este Supabase. Detalii în 5.10.

**ING-29.** **Sursa de date.** În starea `control.ingest.source` stă `simulator` (implicit) sau `live`. Ea hotărăște de unde vin numerele Event Control și ale cititorilor din 5.18. Alegerea o face un organizator sau proprietarul prin operația `scena_setDataSource`, cu argumentul „simulator” sau „live”; orice altă valoare răspunde `ok` fals cu eroarea `BAD_SOURCE` și mesajul „Sursa poate fi „simulator” sau „live”.”; un post, un client sau cineva fără sesiune primește `NEAUTORIZAT` și sursa nu se schimbă. Comutatorul din ecranul Event Control este în [08 Event Control](08-event-control.md).

**ING-30.** **Pornirea emițătorului nu schimbă sursa.** După ce emițătorul a trimis tot, sursa rămâne `simulator` până când un om o schimbă în „Live”.

**ING-31.** **Citirea nu scrie.** Vederea live, harta de căldură din pinguri și încărcarea agregatelor nu schimbă nimic în magazia de documente (numărul de schimbări rămâne 0). Un lot cu doar evenimente de teren nu cere magazia de documente pentru scriere; doar evenimentele de bilete o cer.

**ING-32.** **Fără date nu înseamnă zero.** Cât sursa este `live` și niciun eveniment de teren nu a sosit (sau magazia nu poate fi citită), vederea are `no_data` adevărat și `freshness_seconds` nul; contoarele „Intrați”, „Înăuntru” și placa a treia arată valoarea de „fără valoare” a lui [08 Event Control](08-event-control.md), nu 0; un feed care nu a fost încărcat nu se transformă niciodată în simulare. Totalul `inside` din telemetrie rămâne 0, ca număr, fără să fie prezentat ca fapt.

**ING-33.** **Proaspătețea.** `freshness_seconds` este numărul de secunde întregi, rotunjit și cel puțin 0, de la ultimul eveniment de teren primit (ora Scenei) până la momentul vederii. `stale` este adevărat când este mai mare decât pragul (120 de secunde, sau `SCENA_LIVE_STALE_SECONDS` între 5 și 3600). Un feed care nu a putut fi citit este „fără date”, nu o eroare.

**ING-34.** **Poarta cu parolă și rutele de ingestie.** Rutele exacte `/api/ingest/events`, `/api/ingest/health` și `/api/ingest/reference` sunt scutite de cookie-ul de parolă (le apelează mașini) și se apără cu propria cheie. Nimic altceva nu este scutit: nici `/api/ingest`, nici `/api/ingestx`, nici `/api/ingest-x/events`, nici `/api/regie/emitator` (care cere sesiune), nici `/consola/surse`. În producție, fără parolă configurată, poarta nu servește nimic, nici ingestia (starea „indisponibil”). Cererea fără cheie către `/api/ingest/health` este 401 de la rută, niciodată redirecționare spre `/parola`.

**ING-35.** **Nu se citește ceasul demo la ușă.** Cu ceasul demo mutat luni de zile și cu `clock_paused` pornit, ușa judecă tot după ora reală a serverului: un producător care ștampilează cu ceasul simulat este cu luni în urmă (`ts_past`). Cursorul de timp nu schimbă nimic din ce s-a păstrat și nu vede ce s-a trimis după momentul lui.

**ING-36.** **Magazinul stand-in vorbește ca o platformă.** Comenzile și biletele din magazin ajung în oglindă ca evenimente de bilete cu `source` `demo-emitter`, trimise de emițător; oglinda le arată ca „Stand-in (demo-emitter)”. Stand-in-ul nu rambursează (nu trimite niciodată `order_refunded`) și nu transferă sau personalizează (trimite doar `ticket_updated` cu `checked_in`).

**ING-37.** **Ingestia nu scrie în jurnalul aplicației** și nu schimbă nimic în afara magaziei de evenimente, a oglinzii și a stării `control.ingest`.

**ING-38.** **Feed-ul live.** La fiecare cerere care construiește o vedere, cu sursa `live`, aplicația citește agregatele o singură dată (5.14); cu sursa `simulator` nu citește nimic și nu costă nimic. Citirile aceluiași secunde se reunesc: două încărcări la mai puțin de 1000 ms una de alta folosesc același feed (zece ecrane deschise înseamnă o citire, nu zece).

**ING-39.** **Intrați, ieșiți, înăuntru.** Exacte, din scanările porților din ziua de festival: `entered` este suma totalurilor zilei pe `gate_in`, `left` pe `gate_out`, `inside` este `entered` minus `left`, cel puțin 0. La orice moment mai vechi din ultimele două ore, evenimentele cu `ts` mai târziu decât momentul se scad din total.

**ING-40.** **Ritmul și coada la porți.** Ritmul unei porți este numărul de scanări de intrare pe minut, mediat pe ultimele 3 minute (5.15). Nicio scanare nu vede o coadă: poarta care merge peste 85% din capacitatea culoarelor ei este considerată că ține oameni în loc, iar coada este estimată: (ritmul minus 85% din capacitate) înmulțit cu 6, niciodată negativă, rotunjită; marcată ca estimare.

**ING-41.** **Sectoarele.** Cu cel puțin 100 de pinguri pe minut pe terenul festivalului, oamenii dinăuntru se împart pe sectoare în proporția pingurilor din fiecare (`sectors_basis` `pings`, neestimat); cu mai puține se folosește distribuția pe program a simulării, aplicată numărului live de oameni dinăuntru (`programme`, estimat).

**ING-42.** **Publicul pe scene** este estimat: oamenii fiecărui sector merg la scenele din jur proporțional cu cât trage actul fiecăreia (5.15).

**ING-43.** **Stocul** unui loc este nivelul de la începutul zilei plus livrările notate în aplicație plus mișcările de stoc ale zilei, raportate la capacitatea fiecărui produs (5.15); un loc care nu a trimis nicio mișcare de stoc rămâne la nivelul de început și metrica este estimată.

**ING-44.** **Plățile și cozile la baruri și standuri.** Plățile pe minut pe ultimele 3 minute; peste ce servește un punct (6 pe minut la bar, 5 la stand) fiecare plată în plus pe minut înseamnă 4 (bar) sau 5 (stand) oameni la coadă; estimat.

**ING-45.** **Blocurile sanitare** sunt estimate: nu există eveniment pentru ele; un bloc este „aglomerat” dacă oamenii sectoarelor pe care le servește trec de capacitatea lui (11000), altfel „ok”; din date live nu se raportează niciodată „indisponibil”.

**ING-46.** **Locația.** Pingurile pe minut pe celulă, media ultimelor 5 minute, sunt oamenii cu locația pornită. Celulele sub 20 de oameni nu se arată (agregare, ca peste tot). O zonă `z:<nume>` se împarte egal pe celulele ei.

**ING-47.** **Canalele și „mixt”.** Patru canale: porți, plăți, stoc, locație, fiecare „a trimis ceva în ultimele 10 minute” (pentru locație: media pingurilor de acum este peste 0). Dacă toate patru au trimis, sursa afișată este „live”. Dacă niciunul nu a trimis, sau nu a sosit nimic, este tot „live” (cazul „fără date”). Altfel „mixt”: cifrele canalelor tăcute sunt estimate sau din ora de început.

**ING-48.** **Etichetele de estimare** nu fac niciodată un număr să pară mai exact decât ce a sosit: `gates_queue`, `stages`, `bar_queue`, `sanitary` sunt mereu estimate; `sectors` este estimat când baza este programul; `stock` este estimat când nu există nicio mișcare de stoc în totalurile zilei; `location` este estimat când nu au sosit pinguri.

**ING-49.** **Chipul.** Regulile și textele chipului sunt în 5.16; desenul lui (comutatorul „Sursă date”, chipul, nota de date) este în [02 Magazia de date](02-magazie-date.md), secțiunea 3.7, și în [08 Event Control](08-event-control.md), secțiunea 3.9.2. Dacă un text diferă, 5.16 câștigă.

**ING-50.** **Epocile.** Evenimentele emițătorului poartă o epocă; ecranele numără doar evenimentele fără epocă (ale producătorilor reali) și pe cele ale epocii curente, și numai cât ceasul demo este unde era când a început epoca. După ce ceasul se mută, niciun eveniment demo nu mai contează până la o epocă nouă; evenimentele producătorilor reali nu au epocă și se numără mereu (5.17).

**ING-51.** **Emițătorul este un singur scriitor.** Un singur loc scrie în feed pentru demo: ruta emițătorului. Sondajul de 3 secunde al ecranelor nu scrie nimic. Nu există temporizator pe server: bătaia vine din pagina `/regie` deschisă.

**ING-52.** **Acces și comutator.** Ruta emițătorului cere sesiune; fără sesiune 401, cu un rol fără drept 403, cu proprietarul sau organizatorul permisă. Comutatorul de urgență `emitter_off` (al proprietarului, în [37 Regie și scenarii demo](37-regie-scenarii.md)) oprește un emițător care rulează în clipa pornirii lui și refuză orice pornire (409) și orice tick (409) cât este pornit; oprirea și starea rămân mereu permise.

**ING-53.** **Determinism.** Același magazin, aceleași momente și aceeași sămânță dau aceleași evenimente cu aceleași `id`-uri, deci un tick trimis de două ori este neutru la magazie; o sămânță diferită dă `id`-uri diferite. O trecere a unei zile întregi a doua oară prin aceleași ferestre nu schimbă nicio sumă.

**ING-54.** **Plafoane.** Un tick trimite cel mult 2000 de evenimente și acoperă cel mult 120 de minute simulate; ferestrele mai lungi se fac din mai multe ticuri, `more` fiind adevărat până când cursorul ajunge la „acum”. Fiecare eveniment generat trece schema strictă și are `id` unic; toate au `source` `demo-emitter`.

**ING-55.** **Recuperare.** După o pană sau la prima pornire, porțile primesc o scanare pe fiecare minut al stratului acoperit (ritmul din ultimele minute nu are vârfuri: cel mult 130 pe minut la o poartă cu culoare de 120), stocul o mișcare pe produs pentru stratul vechi și felii pe minut pentru ultimele minute, iar plățile, pingurile și pontajele doar pentru ultimele minute (5.12).

**ING-56.** **Cursorul.** Cursorul emițătorului (`cursor_ms`) nu este niciodată în viitor: dacă un tick îl găsește în viitor îl aduce la „acum” și scrie în `last_error` „Cursorul emițătorului era în viitor și a fost adus la ora de acum.”; un start în afara programului (înainte de deschidere sau după sfârșitul zilei) pune cursorul chiar la „acum”. Cursorul nu pornește mai devreme de 23 de ore în urmă. Un tick eșuat nu mută cursorul.

**ING-57.** **Pontajul `teren`.** „Sunt la post” trimite un `staff_checkin` prin ușă cu producătorul `teren`, cu cheia ținută pe server (`SCENA_TEREN_KEY`); postul și locul vin din sesiune și din magazie, niciodată din browser; `id` este „teren-” urmat de id-ul postului, o liniuță și momentul în milisecunde. Detaliile pontajului sunt în [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md).

**ING-58.** **Pagina „Surse de date”** arată doar fapte: starea, producătorii, contoarele, contractul. O cheie nu apare niciodată; exemplul cu `curl` are marcajul „<CHEIA_PRODUCĂTORULUI>”. Documentația paginii (motivele, schemele, limitele) vine din aceleași definiții ca validarea, nu din texte scrise de mână, ca să nu se despartă de ea.

**ING-59.** **Pagina „Integrare”** nu inventează cifre: un număr fără înregistrări este 0, un moment care nu a avut loc lipsește; numerele din rândul de patru cifre, din tabel și din fraza `integ-port` sunt aceleași.

**ING-60.** **Limbă și stil.** Ambele pagini au varianta în engleză; în engleză nu apar litere cu diacritice românești; în ambele limbi nu apare liniuță lungă; pe telefon (390 px) nu există derulare orizontală.

**ING-61.** **Cutia de ieșire.** Notează ce ar cere Scena platformei, în același moment cu decizia; nu livrează nimic; `delivery` rămâne `not_sent`. Azi un singur lucru o scrie: aprobarea de către un organizator a unui bilet la festival într-o cerere Frontrow (`grant_ticket`). `issue_coupon` și `open_refund_case` nu au încă niciun producător. O intenție nu numește o persoană, o adresă sau un cod citit la poartă. Scrisă din nou pentru aceeași decizie (a doua apăsare, reluare după conflict), găsește pe cea existentă și nu scrie nimic.

**ING-62.** **Acces la pagini.** Cele două pagini de consolă sunt pentru proprietar și organizator; un client primește 403 de la poartă.

**ING-63.** **Lipsa unei platforme reale.** Nicio platformă reală nu este conectată în demo. Insigna „Primește evenimente de la o platformă” apare numai după un eveniment cu `source` diferit de `demo-emitter`.

### 5.2 Ușa de evenimente, pas cu pas

`POST /api/ingest/events`, cu `Content-Type: application/json`, antetele `X-Scena-Producer: <producător>` și `Authorization: Bearer <cheie>` și corpul, un obiect JSON cu câmpul `events` (lista evenimentelor). Pașii, în ordine (ING-04 până la ING-08):

1. **Autentificare** (ING-04): 503 `not_configured`, 401 `missing_key`, 401 `missing_producer`, 401 `unknown_producer`, 401 `bad_key`.
2. **Tipul de conținut** (ING-06): altul decât `application/json` → 415 `unsupported_media_type`.
3. **Mărimea** (ING-06): 413 `too_large`.
4. **JSON**: 400 `bad_json`.
5. **Forma lotului**: 400 `bad_batch`.
6. **Momentul Scenei** se citește acum, o singură dată (`received_at` al tuturor evenimentelor lotului). **Limita de cereri** (5.8): 429 `rate_limited`.
7. **Datele de referință** (porți, locuri cu produsele lor, posturi, contururile perimetrului) se citesc din magazie fără să se scrie: o eroare de citire dă 503 `store_unavailable`. Pe magazie la distanță se citește o copie proaspătă a magaziei.
8. **Judecarea** fiecărui eveniment (5.3). Cele bune de teren se adună într-o listă; cele de bilete în alta, cu indexul lor.
9. **Păstrarea de teren**: lista de teren se adaugă în magazia de evenimente (idempotent). O eroare aici, ca și la pasul 10, dă 503 `sink_unavailable` și o linie de jurnal cu starea 503; nu s-a răspuns 200.
10. **Oglinda**: lista de bilete se aplică oglinzii într-o singură operație care ține magazia de documente pentru scriere (5.7). Respingerile ei se adaugă la cele existente și lista de erori se sortează după index.
11. **Numărarea respingerilor** (ING-22).
12. **Răspunsul 200** (4.4): `accepted` = acceptate de teren plus acceptate de oglindă, `duplicates` la fel, `rejected` = numărul erorilor. O linie de jurnal cu numerele (ING-25).

### 5.3 Judecarea unui eveniment (ordinea din ING-08, pe exemple)

- Un eveniment care nu este obiect, sau care nu are `kind` cunoscut, este `schema` (câmpul numit este `kind`).
- `v: 2` pe un `gate_scan` de la `porti` este `unsupported_version` (nu `schema`), la fel pe un `order_placed`.
- `source: cashless` trimis cu cheia lui `demo-emitter` este `source_mismatch`; același eveniment trimis cu cheia lui `cashless` trece de acest pas.
- Un `payment` trimis de `aplicatie` este `kind_not_allowed`; un `gate_scan` trimis de `ticketing` la fel.
- Un `gate_scan` cu `n: 5` de la `porti` este `weight_not_allowed`; cu `n: 1` trece; un `epoch: 3` de la `porti` este `epoch_not_allowed`; de la `demo-emitter` trece.
- Un `ts` cu 11 minute în viitor este `ts_future` chiar dacă poarta lui nu există: ora se judecă înaintea referințelor.
- `stock_move` pe un loc existent dar cu un `sku` din altă listă este `unknown_product`.

### 5.4 Idempotența și reluarea (flux)

Un producător care nu a primit 200 retrimite lotul întreg. Ce era deja păstrat se numără în `duplicates` și nu schimbă nimic; ce lipsea intră. Un eveniment respins cu `unknown_ticket` sau `unknown_order` se retrimite, cu același `id`, după ce a ajuns evenimentul de care depinde. Pentru o pană de peste 24 de ore nu există cale de reluare (evenimentele vechi sunt `ts_past`).

### 5.5 Reguli de ceas pe exemple (ora de primire 2026-07-09T18:00:00Z)

| `ts` trimis | Rezultat |
|---|---|
| `2026-07-09T18:10:00.000Z` (primire + 10 minute) | luat |
| `2026-07-09T18:10:00.001Z` | `ts_future` |
| `2026-07-08T18:00:00.000Z` (primire minus 24 de ore) | luat |
| `2026-07-08T17:59:59.999Z` | `ts_past` |
| `2026-07-09T21:00:00+03:00` | luat, păstrat ca `2026-07-09T18:00:00.000Z` |
| `2026-07-09T21:00:00Z` | `ts_future` |
| `2026-07-09T21:00:00` (fără decalaj), `2026-07-09`, număr | `schema`, câmpul `ts` |
| `2026-07-09T20:55:00+03:00` | luat; păstrat `ts` `2026-07-09T17:55:00.000Z` și `received_at` `2026-07-09T18:00:00.000Z` |

Ziua unui eveniment: un eveniment cu `ts` `2026-07-10T01:00:00Z` (04:00 la București) este în ziua `2026-07-09`; unul cu `ts` `2026-07-10T04:00:00Z` (07:00 la București) este în `2026-07-10`, chiar dacă lotul a ajuns după 07:00. Un eveniment cu epocă ajunge în agregatul „<serie>.e<epocă>”.

### 5.6 Cum se verifică un identificator, un hash și un moment (reguli de formă)

Toate regulile de formă sunt cele din 4.3.1: un `id` de eveniment are 6 până la 64 de caractere (primul literă sau cifră); un `source` are 2 până la 32 de caractere (litere mici, cifre, liniuță); un „ref” (poartă, loc, produs, post, `sku`) are 1 până la 64 de caractere, fără `:`; un „ref extern” (`order_ref`, `ticket_ref`) are 3 până la 64 de caractere, cu `:` permis; un cupon are 2 până la 32 de caractere; un hash opac are 32 până la 64 de caractere hexazecimale, mari sau mici. Un `ts` se judecă în două trepte: întâi forma (dată și oră cu `Z` sau cu decalaj; altfel `schema`), apoi fereastra (5.5). Un hash se verifică doar ca formă și apoi se aruncă: nu se compară, nu se caută, nu se loghează și nu se păstrează (ING-17). Un număr întreg trebuie să fie întreg (10,5 și „10” nu sunt acceptate). Regulile ceasului sunt la ING-12 până la ING-14 și în 5.5.

### 5.7 Oglinda comenzilor și a biletelor

Evenimentele de bilete ale unui lot se aplică în ordinea în care au venit în lot. Pentru fiecare:

1. Dacă `id` este deja în jurnalul oglinzii: `duplicates` crește cu 1 și nu se schimbă nimic.
2. Altfel se aplică după tip; dacă nu se poate, se listează cu motivul și nu lasă nicio urmă (nici în oglindă, nici în jurnal):
   - `order_placed`: dacă există deja `order:<order_ref>` → `ref_exists`. Altfel se scrie comanda: `customer_ref`, `total`, `coupon` (nul dacă lipsește), `lines` (cu `sku` și `qty` din fiecare linie), `placed_at` = `ts` ca ISO UTC, `status` `placed`, `refunded` 0, `source` = producătorul evenimentului.
   - `ticket_issued`: dacă există deja `ticket:<ticket_ref>` → `ref_exists`. Altfel se scrie biletul cu `issued_at` = `ts` ca ISO UTC, `personalized`, `checked_in`, `transferred` false, `source`; `status` este `cancelled` dacă comanda lui există și este deja `refunded` (un bilet care sosește după rambursarea totală a comenzii se naște anulat), altfel `valid`.
   - `ticket_updated`: dacă biletul nu există → `unknown_ticket`. `personalized` pune `personalized` pe adevărat; `checked_in` pune `checked_in` pe adevărat; `transferred` pune `transferred` pe adevărat și schimbă `customer_ref` cu cel din eveniment (sau îl păstrează dacă ar lipsi, caz care nu poate apărea după validare).
   - `order_refunded`: dacă comanda nu există → `unknown_order`. Noul `refunded` este vechiul plus `amount`; dacă depășește `total` → `refund_exceeds_total`. Dacă `refunded` ajunge la cel puțin `total`: comanda devine `refunded` și toate biletele ei care nu sunt deja anulate devin `cancelled`; altfel statusul comenzii rămâne, iar biletele nu se ating. Un `amount` mai mare decât restul, chiar cu 1 ban (54901 când mai sunt 54900), este refuzat; restul exact (54900) se primește.
3. Dacă s-a aplicat, se scrie în jurnalul oglinzii o intrare cu `id`, `source`, `kind`, `ts` (ISO UTC), `ref` (`ticket_ref` dacă evenimentul îl are, altfel `order_ref`) și `received_at` (ora Scenei la ușă), iar `accepted` crește cu 1.

Rezultat: un bilet poate sosi înaintea comenzii lui; `ticket_updated` și `order_refunded` pe lucruri necunoscute se refuză fără urmă și se pot retrimite după ce sosește `ticket_issued` sau `order_placed`; același `order_ref` sau `ticket_ref` cu alt `id` de eveniment este `ref_exists` și nu suprascrie (un `order_placed` cu `total` 1 peste o comandă de 64900 lasă totalul 64900; un `ticket_issued` cu alt `sku` lasă `sku`-ul vechi). Un `sku` necunoscut Scenei nu se refuză.

### 5.8 Limita de cereri (algoritm)

Pentru fiecare producător se ține o fereastră: (momentul de început, numărul de loturi, numărul de evenimente). La fiecare cerere, cu `ora` în milisecunde și `m` evenimentele din lot:

1. Dacă nu există fereastră sau au trecut cel puțin 60000 ms de la începutul ei, se pornește una nouă la `ora`, cu 0 loturi și 0 evenimente.
2. Dacă `loturi + 1 > 120` sau `evenimente + m > 60000`: cererea este refuzată; se spune cât de mult trebuie să aștepte producătorul: cel puțin 1 secundă, altfel secundele rămase până la sfârșitul ferestrei, rotunjite în sus. Fereastra se păstrează, iar lotul refuzat nu se numără.
3. Altfel `loturi` crește cu 1, `evenimente` cu `m` și cererea trece.

Producătorii au fiecare numărătoarea lor. Exemplu cu limitele de probă (2 loturi, 10 evenimente pe minut): la momentul 0, 4 evenimente trec; la 1000 ms, alte 4 trec; la 2000 ms, un eveniment este refuzat cu un timp de așteptare mai mare ca 0; un alt producător la 2000 ms trece; primul producător la 61000 ms trece (fereastră nouă).

### 5.9 Sănătate și lista de identificatori

`GET /api/ingest/health`: cere aceeași cheie. Citește starea magaziei de evenimente și, separat, ora ultimului eveniment primit; dacă a doua citire eșuează, `last_received_at` și `seconds_since_last_event` sunt nule, fără eroare. `server_time` este ora serverului în clipa răspunsului. Starea 200 dacă magazia se atinge, 503 altfel.

`GET /api/ingest/reference`: cere aceeași cheie. Dă listele din 4.4, construite din magazie. Porțile sunt punctele de lucru de tip „poartă”; locurile sunt cele de tip „bar” sau „stand”, fiecare cu lista de `sku` a produselor lui (aceeași funcție ca pentru validarea lui `stock_move`); celulele sunt toate celulele grilei (latura 4) al căror centru este în perimetru, parcurse cu coloana crescător, în interior cu rândul crescător, de la cea mai mică coloană la cea mai mare a dreptunghiului care înconjoară perimetrul; zonele sunt cele șase, în ordinea listei din 4.4; posturile sunt toate cele din magazie, cu locul lor, sortate natural după id (numerele dintr-un id se compară ca numere). Lista porților este sortată alfabetic, simplu. `grid` este 4. Un plan fără contur de perimetru are `cells` goală.

### 5.10 Magazia de evenimente (memorie și Supabase)

**În memorie.** Adăugare: pentru fiecare eveniment din listă, dacă `id` există deja se sare (duplicat); altfel se păstrează, se adună în rândul pe minut (cheia: minutul lui `ts`, seria, epoca, `ref`) și în rândul pe zi (ziua lui `ts`, seria, epoca, `ref`), cu `count` plus `n` și `amount` plus `amount · n`, iar ora ultimei primiri devine maximul dintre cea veche și ora lotului. Răspunsul: acceptate = câte au fost noi, duplicate = restul. Citirea minutelor: rândurile cu minutul în [de la, până la) și seria cerută, cu epoca 0 sau egală cu cea cerută. Citirea zilelor: aceleași filtre pe ziua cerută. Statisticile unui producător: ultima primire a unui rând al lui și numărul de rânduri primite în ultimele 5 minute. Respingerile se țin pe (minut, producător, motiv); suma pe o perioadă adună rândurile cu minutul de la începutul ei. Sănătatea este mereu „se atinge”, cu cel mai nou minut cu date. La peste 200000 de evenimente individuale, cele mai vechi se șterg (agregatele rămân).

**În Supabase.** Se vorbește cu PostgREST prin cereri HTTP simple. Baza este adresa de origine a URL-ului configurat plus `/rest/v1`; URL-ul trebuie să înceapă cu `https://` (un `http://` este acceptat doar pentru `localhost` și `127.0.0.1`); altfel construirea refuză cu mesajul „SUPABASE_URL trebuie să înceapă cu https://.”. Antete: `apikey` și `Authorization: Bearer` cu aceeași cheie ca magazia de documente, `Content-Type: application/json` și, dacă este configurată, `x-scena-key` cu cheia de acces. Timeout 10 secunde; fără cache. Orice eșec de rețea sau de stare devine o eroare „magazie indisponibilă” cu mesaj fix, fără corpul răspunsului bazei:

| Operație | Cerere | Rezultat |
|---|---|---|
| Adăugare | `POST scena_events?on_conflict=id&select=id`, antet `Prefer: resolution=ignore-duplicates,return=representation`, corp lista rândurilor păstrate (cu `received_at` de la ușă, nu cel al ceasului bazei) | acceptate = câte rânduri întoarce baza; duplicate = restul. O listă goală nu face nicio cerere. Eșec: „Evenimentele nu au putut fi salvate.” |
| Minute | `GET scena_event_minutes` cu filtre de minut și de `kind` (seriile cerute, plus variantele cu epoca cerută, de pildă „gate_in” și „gate_in.e7”; fără epocă doar seria simplă), ordonat după minut, `kind`, `ref` | rânduri cu numerele făcute întregi; `kind`-ul se desface în serie și epocă. Citit în pagini de 1000 de rânduri cu antetele `Range` și `Range-Unit: items`, cel mult 12 pagini (o pagină sub 1000 oprește citirea). Eșec: „Citirea evenimentelor a eșuat.” |
| Zile | `GET scena_event_days`, la fel, filtrat pe zilele cerute | la fel; o listă goală de zile sau de serii nu face nicio cerere |
| Ultima primire | `GET scena_events` ordonat după `received_at` descrescător, limita 1 | momentul sau nul |
| Statistici producător | pentru fiecare producător: ultima primire (limita 1) și un `HEAD` cu `Prefer: count=exact` pe rândurile primite în ultimele 5 minute, numărul fiind în antetul `Content-Range`, după bara oblică | `rows_last_5min` = acel număr, 0 dacă lipsește |
| Respingeri | `POST rpc/scena_note_reject` cu `p_source`, `p_reason`, `p_n`, câte o cerere pe motiv; eșecul se ignoră | citirea: `GET scena_event_rejects` filtrat pe minut, apoi însumare pe (producător, motiv) |
| Sănătate | `GET scena_event_minutes` cel mai nou minut, limita 1 | `reachable` fals cu `error` „PostgREST <stare>” la stare diferită de reușită; fals cu „unreachable” la eșec de rețea |

### 5.11 Emițătorul demo: ruta `POST /api/regie/emitator`

Corp: un obiect JSON cu câmpul `action`, a cărui valoare este una dintre `start`, `stop`, `tick`, `status`. Fără sesiune: 401 cu `error.code` `unauthorized` și mesajul „Neautorizat. Intră mai întâi cu parola.”. Fără rolul de organizator (proprietarul trece): 403 cu `forbidden` și „Rolul tău nu are voie să facă asta.”. Corp care nu este JSON: 400 `bad_json` „Corpul nu este JSON valid.”. `action` lipsă sau alta decât cele patru: 400 `bad_action` „Acțiunea poate fi start, stop, tick sau status.”.

Starea arătată de rută (`emitter`): `running`, `started_at`, `last_tick_at`, `sent_total`, `last_error` și `cursor` (momentul cursorului ca ISO sau nul dacă `cursor_ms` este 0). Nu arată epoca.

- `status`: un obiect cu `ok` adevărat și `emitter`.
- `stop`: pune `running` pe fals (rămâne tot restul); un obiect cu `ok` adevărat și `emitter`. Permis și cu comutatorul oprit.
- `start`: dacă `emitter_off` este pornit → 409 `switched_off` cu mesajul „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” (în engleză, pentru cine îl cere: „The emitter is switched off by the owner (the switch "No event emitter").”) și `emitter` în starea oprită implicită. Altfel: `running` adevărat; `cursor_ms` = cursorul de start (5.12); `started_at` = acum; `last_tick_at` nul; `sent_total` 0; `last_error` nul; `epoch` crește cu 1; `clock_offset_min` = decalajul ceasului demo de acum. un obiect cu `ok` adevărat și `emitter`. O pornire este o epocă nouă a demo-ului: ce a trimis o rulare anterioară nu mai contează pe niciun ecran.
- `tick`: (a) fără `SCENA_EMITTER_KEY` în producție: 503 `not_configured` „Emițătorul nu este configurat (SCENA_EMITTER_KEY lipsește).”. (b) Sub magazia de documente: dacă `emitter_off` este pornit → 409 `switched_off`; dacă emițătorul nu rulează → 409 `not_running` „Emițătorul nu este pornit.” (cu starea oprită implicită). (c) Dacă decalajul ceasului demo s-a schimbat de când a început epoca, începe o epocă nouă (epoca plus 1, `clock_offset_min` nou, cursor la cursorul de start, `last_error` nul). (d) Dacă cursorul e în viitor, se aduce la „acum” cu mesajul din ING-56. (e) Se generează fereastra de la cursor (5.12) și, separat, evenimentele de bilete ale magazinului stand-in (5.13). (f) Evenimentele de teren se trimit în bucăți de cel mult 500, fiecare ca o cerere către handler-ul ușii, în același proces, la adresa fixă, cu `Authorization` din cheia emițătorului și `X-Scena-Producer: demo-emitter`; apoi cele ale magazinului, la fel. Se adună `accepted`, `duplicates`, `rejected`. Dacă răspunsul unei bucăți nu este reușit, se oprește trimiterea și `failure` devine „Endpointul a răspuns <stare> (<cod>).” (partea cu codul doar dacă răspunsul are `error.code`); dacă cererea aruncă, „Endpointul de evenimente nu a răspuns.”. (g) Abia după aceea se scrie starea (sub magazia de documente): la eșec doar `last_error` = `failure` și `last_tick_at` = acum (cursorul nu se mută); la succes `cursor_ms` = maximul dintre cursorul curent și limita acoperită a ferestrei (5.12), `last_tick_at` = acum, `sent_total` plus `accepted` (doar cele de teren), `last_error` = „<n> evenimente respinse de endpoint.” dacă `rejected` (teren plus magazin) este peste 0, altfel mesajul cursorului din ING-56 dacă el a fost pus în acest tick, altfel nul. (h) Răspunsul: `ok`, `sent` (câte evenimente de teren a generat), `shop_accepted`, `active`, `accepted`, `duplicates`, `rejected`, `more`, `emitter`; starea HTTP este 200, sau 502 dacă `failure`.

Cheia emițătorului este cea din `SCENA_EMITTER_KEY` fără spații; dacă lipsește, în afara producției cheia de dezvoltare a lui `demo-emitter`, în producție nimic. Cheia nu apare în niciun răspuns; cu o cheie greșită în configurare, ușa răspunde 401, `failure` conține „401”, starea HTTP este 502 și cursorul nu se mișcă.

### 5.12 Emițătorul demo: generatorul de evenimente

Ruta apelează un generator determinist care, pentru o fereastră de la `cursor` până la „acum”, produce evenimentele pe care le-ar trimite o instalație reală. Intrările lui sunt rezultatele simulării din [08 Event Control](08-event-control.md) (urma telemetriei pe 24 de ore, în pași de 2 minute: totaluri pe poartă, nivel de stoc pe produs, public pe sector, rata de plată pe loc, oameni cu locația pornită pe celulă) și lista posturilor de tură din [06 Structura evenimentului](06-structura-decizii.md). Construcții:

**Cursorul de start.** Cursorul de start este cel mai mic dintre „acum” și cel mai mare dintre „deschiderea zilei” și „acum minus 23 de ore”. Deschiderea zilei este momentul real în care ceasul zilei a ajuns la 14:00 (minutul 840): „acum” minus (minutele de festival de acum minus 840) minute, unde minutele de festival sunt cele ale ceasului ecranului (cu decalajul ceasului demo). Înainte de deschidere sau după sfârșitul zilei (06:00) deschiderea este încă în fața lui „acum” sau a trecut de mult, deci cursorul este chiar „acum” și nu există nimic de trimis. Cursorul nu este niciodată peste „acum” și niciodată mai vechi de 23 de ore (ușa nu primește nimic mai vechi de 24).

**Fereastra.** Capătul ferestrei este cel mai mic dintre „acum” și „cursor plus durata”, cu durata inițială de 120 de minute. Câmpul `more` este adevărat când capătul ferestrei este mai mic decât „acum”. Dacă capătul nu este mai mare decât cursorul: niciun eveniment, limita acoperită este cel mai mare dintre cursor și capăt, `more` fals. Dacă fereastra ar avea mai mult de 2000 de evenimente brute, durata se înjumătățește (jos până la 10 minute) și fereastra se reia, până încape; dacă nici la 10 minute nu încape, evenimentele de aceeași natură și de același loc se îmbină (mai jos). `active` este adevărat când simularea are oameni intrați la „acum”.

**Feliile.** O fereastră se taie la fiecare minut întreg (ca fiecare felie să cadă într-un singur minut al agregatelor); dacă ar ieși mai multe felii decât permis, pasul crește la un multiplu de minute. Un eveniment de felie (a, b] are `ts` cu o milisecundă înainte de `b` (ca evenimentul minutului care se încheie la `b` să fie în acel minut). Pontajele au `ts` exact pe minut.

**Identificatorul.** Un `id` este „d” urmat de un număr în baza 36 făcut dintr-un amestec determinist al textului „<sămânță>|<epocă>|<ref>|<extra>”, un punct, o literă de natură (g porți, s stoc, p plăți, c pontaj, l locație), un punct și momentul `b` în baza 36. Funcția de amestec este cea a simulării (o funcție de amestec determinată, definită în modulul 08); nu este obligatoriu același amestec, ci determinismul și unicitatea: același magazin, aceleași momente și aceeași sămânță dau aceleași `id`-uri; o sămânță diferită dă `id`-uri diferite. Lungimea rămâne între 6 și 64.

**Porți.** Pentru fiecare poartă și fiecare felie (a, b], separat pentru `in` și `out`: `n` este rotunjirea curbei cumulate la `b` minus rotunjirea ei la `a`; dacă `n` nu este pozitiv nu se trimite nimic. Curba de intrări a unei porți este totalul ei de intrări al simulării, citit liniar între eșantioanele de 2 minute. Curba de ieșiri a unei porți este totalul de ieșiri al simulării înmulțit cu cota ei din totalul intrărilor (0 dacă nu a intrat nimeni). Evenimentul: `gate_scan`, `gate` poarta, `dir`, `lane` = 1 plus partea întreagă a lui patru ori un număr pseudo-aleator în [0,1) din (poartă, `b`, sămânță), `wristband` = SHA-256 hexazecimal (64 de caractere) al unui text din sămânță, poartă, direcție și `b`, `n`. Numărul maxim de felii pe poartă și direcție este partea întreagă a lui plafon împărțit la 2 și la dublul numărului de porți (125 pentru 4 porți și plafon 2000), iar dacă stratul are mai multe minute, feliile devin mai groase. Numerele de intrări și ieșiri sunt exacte (diferența totalurilor rotunjite la cele două capete).

**Stoc.** O fereastră este „veche” când capătul ei este cu mai mult de 10 minute înaintea lui „acum”. „Începutul stratului recent” este capătul ferestrei dacă fereastra e veche, altfel cel mai mare dintre cursor și „capăt minus 6 minute”. Pentru fiecare bar sau stand și fiecare produs al lui (în ordinea listei locului): nivelul simulat (între 0 și 1) este citit liniar din urmă și înmulțit cu capacitatea produsului, rotunjit, ca „unități”. Un strat vechi, de la cursor până la începutul stratului recent (dacă acesta este după cursor), dă o singură mișcare; stratul recent dă felii pe minut, cel mult 30. Pentru fiecare strat (a, b]: `delta` este unitățile la `b` minus unitățile la `a`; dacă nu este 0, se trimite un `stock_move` cu `place`, `product`, `delta`, fără `n`.

**Plăți.** Nimic dacă fereastra e veche. Altfel, feliile ultimelor 10 minute (de la cel mai mare dintre cursor și „capăt minus 10 minute” până la capăt), cel mult 12. Pentru fiecare loc (bar sau stand), rata pe minut este cel mai mic dintre „P” și „P înmulțit cu oamenii serviți împărțiți la oamenii gratis”, plus coada împărțită la „Q”. Aici „P” este 6 la bar și 5 la stand; „Q” este 4 la bar și 5 la stand; „oamenii serviți” sunt suma pe sectoare a produsului dintre oamenii din sector și cota sectorului către loc; „oamenii gratis” sunt „coada liberă împărțită la coada pe persoană” din tabela de servire a simulării (60 împărțit la 0,02, adică 3000, la bar; 55 împărțit la 0,015, adică circa 3667, la stand); coada este coada simulată a locului. Numărul de plăți al unei felii este rata înmulțită cu lungimea feliei în minute, rotunjit aleator cu sămânță (partea întreagă, plus 1 cu probabilitatea egală cu partea zecimală, după un număr pseudo-aleator determinat din cheia „pay|<loc>|<b>”), deci corect în medie. Dacă numărul e pozitiv: un `payment` cu `place`, `amount` egal cu coșul locului (1500 plus partea întreagă a lui 2500 înmulțit cu un număr pseudo-aleator din id-ul locului și sămânță, adică un număr întreg de bani între 1500 și 3999, fix pe loc), `items` egal cu 1 plus partea întreagă a lui 3 înmulțit cu un număr pseudo-aleator, `wristband` egal cu un SHA-256 hexazecimal, `n` egal cu numărul de plăți.

**Pontaje.** Nimic dacă fereastra e veche. Pentru fiecare post de tură (la ceasul ecranului), pe fiecare minut întreg de la „cel mai mare dintre cursor și capăt minus 30 de minute”, rotunjit în sus la minut, până la capăt inclusiv: se trimite un `staff_checkin` (`post`, `place` egal cu punctul de lucru al postului, fără `n`, `ts` exact pe minut) dacă restul împărțirii numărului de minute scurse de la 1970 la 15 este egal cu restul împărțirii, la 15, al amestecului determinist al id-ului postului cu sămânța; deci fiecare post pontează o dată pe sfert de oră, la un minut ales de id.

**Pinguri.** Pentru fiecare celulă a populației simulate cu locația pornită (cu `c.n` oameni în celulă): nimic dacă fereastra e veche; altfel feliile ultimelor 5 minute, cel mult „camera” de felii (camera este cel mai mare dintre 1 și partea întreagă a lui „plafonul minus evenimentele deja produse” împărțit la numărul de celule), dar nu mai mult de 12. Pentru fiecare celulă și felie, `n` este rotunjirea aleatoare a numărului de oameni înmulțit cu lungimea feliei în minute; dacă este pozitiv: un `location_ping` cu celula `c:<partea întreagă a lui x împărțit la 4>:<partea întreagă a lui z împărțit la 4>` (x și z sunt coordonatele centrului celulei populației), `consent` egal cu un SHA-256 hexazecimal și `n`.

**Epoca.** Dacă generatorul primește o epocă, fiecare eveniment o poartă în câmpul `epoch`.

**Îmbinarea la plafon.** Dacă după înjumătățiri tot sunt mai mult de 2000 de evenimente, evenimentele de aceeași natură și de același loc se îmbină, fără să schimbe numărătoarea: o cheie de îmbinare este (poartă și direcție) la porți, (loc și sumă) la plăți, (loc și produs) la stoc, celula la pinguri, postul la pontaj, (poartă și direcție) la acreditări; la îmbinare greutățile se adună, la `stock_move` `delta` se adună, la pontaj rămâne unul, iar se păstrează cel mai nou moment. Mișcările de stoc cu `delta` 0 după îmbinare se șterg. Rezultatul se ordonează după natură (porți, stoc, plăți, pinguri, pontaje, acreditări) și se taie la plafon. Dacă fereastra încape deja în plafon, lista nu se atinge.

### 5.13 Emițătorul demo: evenimentele magazinului stand-in

La fiecare tick, pe lângă fereastra de teren, emițătorul trimite evenimentele de bilete pe care oglinda nu le-a aflat încă din magazinul stand-in (modulul 24), cel mult 300 pe tick; restul pe ticul următor. Numai comenzile din ultimele 23 de ore se anunță (istoricul din seed nu se anunță niciodată). Pentru fiecare comandă recentă, în ordine, până la plafon:

- dacă oglinda nu o are: `order_placed` cu `id` „standin.order_placed.<număr comandă>”, `source` `demo-emitter`, `ts` = momentul plasării (dar nu mai târziu de „acum”), `order_ref` = numărul comenzii, `customer_ref` = SHA-256 hexazecimal (64 de caractere) al textului „scena-stand-in|” urmat de adresa de e-mail a cumpărătorului, cu litere mici și fără spații în capete (așa că oglinda și trecerea semnată nu poartă adresa), `total` = totalul general al comenzii, `coupon` dacă există, `lines` din primele 50 de articole (`sku`, `qty`);
- pentru fiecare bilet al comenzii: dacă oglinda nu îl are, `ticket_issued` cu `id` „standin.ticket_issued.<ref bilet>”, `ticket_ref` = „SCN-T-” urmat de numărul biletului pe 6 cifre cu zerouri în față (nu codul de bare), `order_ref`, `sku` = numele maparii produsului, `customer_ref` ca mai sus, `ts` = momentul plasării comenzii; și, dacă biletul a intrat la o poartă a stand-in-ului sau este marcat ca intrat, iar oglinda nu îl are încă ca intrat, `ticket_updated` cu `id` „standin.ticket_updated.<ref bilet>.checked_in”, `change` `checked_in`, `ts` = acum.

Un a doua tick nu trimite nimic nou (ce știe oglinda se sare). Evenimentele trec ușa ca toate celelalte; stand-in-ul nu trimite niciodată `order_refunded`, `transferred` sau `personalized`. Evenimentele acestea nu se adună în `sent_total`; numărul lor acceptat este `shop_accepted`.

### 5.14 Feed-ul live (ce citește o vedere din agregate)

Când sursa este `live`, fiecare cerere care construiește o vedere citește, o singură dată, un instantaneu de agregate (nicio înregistrare de eveniment):

| Ce | Interval | Serii |
|---|---|---|
| Minute de bază | de la „acum” minus 130 de minute până la „acum” plus 11 minute | `gate_in`, `gate_out`, `payment`, `staff_checkin` |
| Minute de stoc | ultimele 12 minute (până la „acum” plus 11) | `stock_move` |
| Minute de locație | ultimele 6 minute (până la „acum” plus 11) | `location_ping` |
| Totaluri pe zi | zilele festivalului lui `min(deschiderea, acum)` și al lui „acum” | `gate_in`, `gate_out`, `stock_move` |
| Ultima primire | cel mai nou eveniment de teren primit | |

cu epoca numărată de ecrane (5.17). Dacă citirea eșuează, instantaneul este „eșuat”: niciun rând, ultima primire nulă (deci „fără date”). Două încărcări la mai puțin de 1000 ms distanță folosesc același instantaneu. Cu sursa `simulator` instantaneul se șterge și nu se citește nimic.

**Vederea unui moment din trecut** (cursorul de timp cu sursa live; vezi modulul 08): același tip de instantaneu, dar de la deschiderea zilei (minus un minut) până la momentul cerut plus 11 minute, cu minutele pentru toate cele patru serii plus `stock_move`, și pingurile ultimelor 6 minute de dinaintea momentului. Totalurile pe zi se construiesc chiar din rândurile pe minut (grupate pe ziua minutului, serie și `ref`), ca un moment din trecut să se numere așa cum era, niciodată cu ce a sosit după el. „Ultima primire” a acelui moment este cel mai nou minut cu date de până la el, plus un minut, dar nu mai târziu de moment; nulă dacă nu există. Citirea nu scrie nimic.

### 5.15 Telemetria live: cum se calculează fiecare număr

Din instantaneu, din ground-ul simulării (porți, sectoare cu capacitate, scene, blocuri sanitare, baruri, standuri) și din cataloagele de produse, aplicația construiește aceeași urmă pe care o produce simularea: **61 de cadre**, din 2 în 2 minute, de la „acum” minus 120 de minute până la „acum” (cadrul cel mai nou este chiar „acum”), cadrele cele mai vechi primele. La fiecare cadru la momentul `T` (în milisecunde) și cu `u` minutul festivalului corespunzător (minutele festivalului de acum minus (acum minus `T`) în minute):

- **Intrați și ieșiți pe poartă**: totalul zilei al porții (pe `gate_in`, respectiv `gate_out`) minus suma rândurilor pe minut ale porții al căror minut începe după `T` (în intervalul [T plus o milisecundă, acum plus 11 minute]); cel puțin 0. `entered_total` pe poartă este acest număr rotunjit. `totals.entered` și `totals.left` sunt sumele pe porți; `totals.inside` este maximul dintre 0 și intrați minus ieșiți.
- **Ritm pe poartă** (`per_minute`): numărul de scanări de intrare ale porții din ultimele 3 minute (rândurile cu minutul între începutul minutului de acum 3 minute și `T`), împărțit la numărul de minute pe care le acoperă (cel puțin 1: timpul dintre acel început de minut și `T`, în minute), rotunjit.
- **Coada la poartă** (estimat): partea de peste 85% din capacitate a ritmului, înmulțită cu 6, niciodată negativă, rotunjită. Capacitatea este cifra pe minut a porții (120, 100, 100, 60 pentru primele patru porți, 80 pentru oricare următoarea) înmulțită cu factorul de capacitate dat de culoarele deschise de regizor la `T` (1 fără intervenții; vezi 08). Un exemplu: o poartă cu capacitatea 120 și ritmul 120 are coada rotunjită a lui (120 minus 102) înmulțit cu 6, adică 108.
- **Sectoare:** când baza este pingurile (ING-41), oamenii unui sector sunt „oamenii dinăuntru înmulțiți cu pingurile sectorului și împărțiți la pingurile terenului”, limitați între 0 și capacitatea sectorului; altfel este distribuția pe program a simulării, aplicată numărului live de oameni dinăuntru. Pingurile sunt rata pe minut pe celulă, media ultimelor 5 minute până la „acum” (calculată o dată, nu pe cadru): rândurile `location_ping` din intervalul [începutul minutului de acum 5 minute, acum], împărțite la numărul de minute pe care le acoperă (cel puțin 1). Se numără pe sector doar celulele cu centrul în dreptunghiul sectorului și pe terenul festivalului doar cele cu centrul în conturul `perimetru` (sau, dacă nu există, în orice contur); o rată pe o zonă `z:<nume>` nu intră în sectoare. `fill` este oamenii împărțiți la capacitate, limitat între 0 și 1; `trend` este `stabil` pentru primele 3 cadre, apoi `creste` dacă `fill` a urcat cu mai mult de 0,02 față de cadrul de acum 3 pași, `scade` dacă a coborât cu mai mult de 0,02, altfel `stabil`.
- **Publicul pe scene** (estimat), când baza este pingurile: pentru fiecare scenă se ia cât trage actul ei la minutul `u` („tragerea”). Pentru fiecare sector se calculează, pentru fiecare scenă, o pondere egală cu cota sectorului către acea scenă înmulțită cu tragerea scenei, și suma ponderilor sectorului; „felia” sectorului este suma împărțită la (suma plus 0,1) (ca un sector fără niciun act în jur să nu trimită pe toată lumea la cea mai slabă scenă). Scena primește, din partea sectorului, oamenii sectorului înmulțiți cu cota de public a simulării (o constantă din modulul 08), cu felia și cu ponderea ei împărțită la sumă (nimic dacă suma este 0). Publicul unei scene este suma pe sectoare, rotunjită. Cu baza „program” se folosește publicul din distribuția programului. Numele actului este cel al actului activ pe acea scenă între „începutul minus urcarea” și „sfârșitul plus coborârea” (parametrii programului, 08), altfel nul.
- **Blocurile sanitare** (estimat): un bloc este `aglomerat` dacă suma pe sectoare a (oamenii sectorului înmulțiți cu cota sectorului către bloc), împărțită la 11000, este mai mare ca 1; altfel `ok`.
- **Stocul unui loc la momentul T**: pentru fiecare produs, nivelul este „nivelul de început plus (livrările plus totalul de unități) împărțite la capacitate”, limitat între 0 și 1. „Nivelul de început” este cel al locului pentru ziua respectivă (definit în 16; baza este id-ul locului și sămânța, cu 3 adăugat la sămânță pentru un stand); „livrările” sunt suma cantităților din livrările notate în aplicație la acel loc și produs cu momentul până la `T`; „totalul” este totalul zilei de unități al lui `stock_move` pe `<loc>|<produs>` minus rândurile de după `T`. Ritmul produsului este unitățile ieșite în ultimele 10 minute (partea negativă a sumei mișcărilor din acel interval), împărțite la 10 și la capacitate. Nivelul locului este media nivelurilor produselor ponderată cu capacitățile; ritmul locului la fel. `minutes_left` este cel mai mic dintre 999 și rotunjirea lui „nivel împărțit la ritm”, dacă ritmul este peste 0,000000001 și nivelul peste 0; nul dacă ritmul este practic zero și nivelul peste 0; 0 dacă nivelul este 0. Stocul este estimat când nu există niciun `stock_move` în totalurile zilei.
- **Coada la bar sau stand**: plățile pe minut (pe ultimele 3 minute, ca la porți, pe seria `payment` a locului) minus 6 (bar) sau 5 (stand), cel puțin 0, înmulțite cu 4 (bar) sau 5 (stand), rotunjite.
- **Deschis**: porțile sunt deschise (`open`) când ziua a ajuns la 14:00 (minutul 840) și `u` este cel mult 1800 (minutul 1560 al ultimei intrări plus 240).
- **Câmpul `clock`** al cadrului este ceasul ecranului, mutat cu aceeași diferență ca `T`; `at` este `T` ca ISO.

Plățile pe minut ale chipului sunt `payments_per_minute` (rotunjit la o zecimală), `payments_bani_per_minute` (rotunjit) și `pings_per_minute` (rotunjit), pe ultimele 3 minute pentru plăți (toate locurile) și pe suma ratelor de pinguri pentru locație.

### 5.16 Proaspătețea, „fără date” și chipul de stare

Câmpul `data` al fiecărui cadru (același obiect): `source` (`live`, `mixed`, vezi ING-47), `freshness_seconds`, `stale`, `no_data`, `stale_after_seconds`, `live` cu `estimated` (opt chei: `gates_queue`, `sectors`, `stages`, `bar_queue`, `stock`, `sanitary`, `location`), `sectors_basis` (`pings` sau `programme`), `channels` (`gates`, `payments`, `stock`, `pings`), `payments_per_minute`, `payments_bani_per_minute`, `pings_per_minute`. Cu sursa `simulator` câmpul `data` lipsește din cadre (și vederea spune `simulator`).

**Chipul** („Event Control”, bara de sus; textele sunt din ecranul lui 08, definite aici ca reguli) are patru stări, în ordinea verificării:

| Stare | Text | Ton | Titlu (hover) | Propoziție pentru ecran |
|---|---|---|---|---|
| Simulare | „Simulare” | avertisment | „Toate numerele de pe acest ecran sunt inventate pentru demonstrație (date simulate).” | nu există |
| Fără date (nu a sosit nimic, sau `freshness_seconds` nul) | „Live · fără date” | stacojiu | „Sursa live nu a primit încă niciun eveniment.” | „Sursa live nu a primit încă niciun eveniment, deci nu e nimic de arătat. Pornește emițătorul din Regie sau conectează porțile, cashless-ul și aplicația.” |
| Învechit | „Live · fără date de <durata>” | stacojiu | „Ultimul eveniment a sosit acum <durata>.<detaliu>” | „Nu au mai sosit evenimente de <durata>. Cifrele de mai jos sunt ultimele primite, nu cele de acum.” |
| Proaspăt | „Live · acum <durata>”; cu sursa mixtă „Live (mixt) · acum <durata>” | ok | „Numerele vin din evenimentele primite.<detaliu>” | nu există |

Variantele în engleză: „Simulation”; „Live · no data”; „Live · no data for <n> s” sau „... <n> min”; „Live · <n> s ago”; „Live (mixed) · <n> s ago”; titlurile „The live source has not received any event yet.”, „The last event arrived <n> s ago.”, „The numbers come from the events received.”; notele „The live source has not received any event yet, so there is nothing to show. Start the emitter in Regie or connect the gates, the cashless system and the app.” și „No events for <n> s. The numbers below are the last ones received, not the current ones.”; canalele „gates”, „payments”, „stock”, „location”.

<durata> este secundele întregi urmate de „ s” sub 60 de secunde, altfel minutele întregi (rotunjite în jos) urmate de „ min”. Secundele sunt `freshness_seconds` plus timpul scurs pe ecran de la sosirea răspunsului (chipul numără mai departe între două sondaje). „Învechit” este adevărat când secundele depășesc `stale_after_seconds` (strict mai mari). <detaliu> există doar la sursa mixtă: „ Nu au trimis nimic în ultimele minute: <canale>. Cifrele lor sunt estimate sau din ora de început.”, cu <canale> lista canalelor tăcute, în română, despărțite prin „, ”: „porți”, „plăți”, „stoc”, „locație”. Exemple verificate: cu 3 minute fără evenimente, textul este „Live · fără date de 3 min” și propoziția spune „Nu au mai sosit evenimente de 3 min”; cu 100 de secunde și 30 scurse pe ecran, tonul este stacojiu; cu 4 secunde, „Live · acum 4 s”; cu 0 secunde, „Live · acum 0 s”.

**Pragul** de învechire este 120 de secunde; `SCENA_LIVE_STALE_SECONDS` între 5 și 3600 îl schimbă (de pildă 30 face ca la 40 de secunde fără evenimente `stale` să fie adevărat și `stale_after_seconds` să fie 30).

### 5.17 Epocile emițătorului

O epocă este numărul pe care emițătorul îl pune pe evenimentele lui. Ea crește la fiecare pornire și când ceasul demo se mută. „Epoca numărată” (cea pe care o numără ecranele, pe lângă evenimentele producătorilor reali) este epoca emițătorului dacă este mai mare ca 0 și dacă decalajul ceasului demo este cel pe care îl avea când a început epoca; altfel este -1, adică niciun eveniment demo nu se numără până la o epocă nouă (ca Live să nu amestece perioade). Rândurile de agregate fără epocă (epoca 0, ale producătorilor reali) se numără mereu; rândurile cu epocă se numără doar dacă epoca lor este cea cerută.

Efecte verificate: după ce se mută ceasul demo, evenimentele vechi ale emițătorului nu se mai numără (intrații ajung 0); după o epocă nouă numără doar ale ei (nu suma celor două perioade); un start nou în același ceas începe o epocă nouă: nu se dublează. O scanare a unui producător real (fără epocă) se numără mereu, și o epocă trimisă de un producător real este `epoch_not_allowed`.

### 5.18 Ce alți cititori au agregatele

- **Event Control** (modulul 08): vederea, harta, deciziile; sursa vine din 5.15. O decizie scrisă în Live poartă `data_source` `live` (cuvintele „date live” în loc de „date simulate”). Cu sursa Live, cursorul de timp privește în trecut doar istoricul înregistrat (5.14) și acțiunile se fac doar în prezent: o acțiune într-un moment din trecut răspunde „LIVE_PAST” cu mesajul „Cu sursa live, trecutul e istoric înregistrat: acolo nu se lucrează. Acțiunile se fac doar în prezent.”. Pentru viitor, QM spune „Sursa e Live: nu există date despre ce urmează. Pot spune ce prevede prognoza.”
- **Venituri și parteneri** ([17 Venituri, parteneri și raportul](17-venituri-parteneri-raport.md)): cu sursa Live citesc plățile ultimelor 48 de ore pe minut și totalurile pe zi ale lui `payment` și `stock_move` pentru ziua curentă și cea dinainte, cu aceeași epocă; încărcările nu vin ca evenimente.
- **Harta de căldură a locației** ([25 Biletul meu și locația cu acord](25-bilet-locatie.md)): din pingurile ultimelor 5 minute (5.15); `label` „live”, `simulated` fals; celulele sub 20 de oameni nu se arată și se numără ca „ascunse”; `active_pct` este nul când nu a sosit niciun ping. Un lot cu doar porți dă sursa „mixt”, sectoare după program, locație fără date (`cells` gol, `active_pct` nul).
- **Seara grea** ([37 Regie și scenarii demo](37-regie-scenarii.md)) trece temporar pe `simulator` și repune `live` la oprire dacă era live.
- Răspunsul real `scena_control` și harta de căldură din date live au aceleași chei ca în simulare și nu conțin hash-uri, brățări sau persoane.

### 5.19 Pagina „Surse de date”: ce calculează

La fiecare cerere: statisticile celor șase producători (ultima primire, rânduri în 5 minute), respingerile din ultima oră (de la „acum” minus 60 de minute) și sănătatea magaziei se citesc o dată; statisticile și respingerile eșuate devin „nu pot citi” și, respectiv, listă goală. Starea cheii unui producător este „configurată” dacă tabelul de chei curent are o intrare pentru el (cu cheile de dezvoltare sunt toți „configurați”; fără chei în producție, niciunul). Pentru fiecare producător, ultimul eveniment este maximul dintre ultima primire de teren și ultima primire a unui eveniment de bilete al lui din jurnalul oglinzii; dacă nu există niciuna, „niciodată”. Linia de prag și numele sursei vin din starea curentă a magaziei (nu din cache).

### 5.20 Pagina „Integrare”: cum se numără

Toate numerele se numără din magazie, prin aceleași uși prin care le folosește aplicația:

- **Prin port** (stand-in): numărul de produse, de comenzi și de bilete pe care le servește portul de citire al platformei (azi, datele inventate ale magaziei).
- **Oglinda**: comenzile și biletele din colecția `platform`; „stand-in” numără intrările cu `source` `demo-emitter`, „platformă” restul; totalul este suma. Comenzi rambursate: comenzile cu `refunded` peste 0 (și parțial). Bilete intrate: biletele cu `checked_in` adevărat. Jurnalul: numărul intrărilor din `platform_journal`; pe tip, numărul intrărilor cu acel `kind`, mereu cu toate cele patru tipuri prezente.
- **Ultimul eveniment**: cel mai nou `received_at` din jurnal (pentru „Ultimul: <data>”); „a auzit de la o platformă” este adevărat dacă există cel puțin o intrare al cărei `source` nu este `demo-emitter`. Ultimele 8 intrări: jurnalul sortat cu cele mai noi primele (la egalitate după id).
- **Ce adaugă Cue Drop**: posturi (numărul din `posts`), acreditări (numărul din vederea acreditărilor din [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md)), decizii (`decisions`), evenimente în jurnal (jurnalul aplicației), linkuri urmărite (colecția Bucla), cereri Frontrow (înregistrările de tip `request`), întrebări puse lui QM (intrările jurnalului QM).
- **Cutia de ieșire**: intențiile din `outbox`, cele mai noi primele (la egalitate după id), cel mult 8 în listă; numărătoarea pe tip are mereu cele trei tipuri.


## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser și sisteme care trimit

- **Sistemele care trimit evenimente** (porți, cashless, aplicație, platforma de bilete): vorbesc doar HTTP cu cele trei rute. Contractul lor este 4.1 până la 4.10. Nu ajung în aplicație prin nicio altă cale. Scena nu apelează niciodată înapoi un astfel de sistem.
- **Supabase (PostgREST)**, opțional, doar pentru a păstra evenimentele durabil: variabilele `SCENA_STORE`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE_ACCESS_KEY`, `SCENA_STORE_ROW` (vezi [02 Magazia de date](02-magazie-date.md)). Timeout de 10 secunde pe cerere, fără cache, pagini de 1000 de rânduri și cel mult 12 pagini pe citire. Fără ele, magazia de evenimente este în memorie (suficient pentru demo pe un singur proces; nimic durabil). Rezerva: dacă baza nu răspunde, ușa răspunde 503 `sink_unavailable` (producătorul retrimite), pagina „Surse de date” arată magazia „nu răspunde”, iar Event Control arată „fără date” (nu eroare). Scriptul SQL al celor patru tabele poate fi rulat de oricâte ori (tot ce creează este „dacă nu există”, „înlocuiește” sau precedat de ștergere dacă există).
- **Variabile de mediu** (doar nume, 4.2): `SCENA_INGEST_KEYS`, `SCENA_EMITTER_KEY`, `SCENA_TEREN_KEY`, `SCENA_LIVE_STALE_SECONDS`.
- **API-uri de browser:** `fetch` pentru panoul emițătorului (cu antet de tip JSON și fără cache); temporizatoare (`setTimeout`) pentru bătaia de 3 secunde (50 ms când mai este de trimis); clipboard-ul (`navigator.clipboard.writeText`) pentru butonul „Copiază”: dacă browserul nu îl oferă, butonul nu face nimic și nu arată eroare; după o copiere reușită eticheta devine „Copiat” timp de 1,8 secunde.
- **Hosting fără temporizator:** pe o gazdă serverless nu există fire care rulează în fundal. Emițătorul emite doar cât o pagină `/regie` este deschisă; nu se adaugă un cron pentru el. Limita de cereri este în memoria fiecărei instanțe: la mai multe instanțe fiecare are numărătoarea ei.
- **Unealta de linie de comandă (opțională, bonus).** Un script care se comportă ca un sistem din afară: citește cheia producătorului doar din mediu (variabila `SCENA_INGEST_KEY`; niciodată dintr-un argument și niciodată afișată), cere lista de identificatori de la `reference`, apoi inventează trafic (scanări, plăți, mișcări de stoc, pinguri, pontaje, cu hash-uri făcute prin SHA-256 dintr-un număr inventat) și îl trimite în loturi. Opțiuni: adresa serverului (`--base` sau variabila `SCENA_BASE_URL`), producătorul (`porti`, `cashless`, `aplicatie` sau `demo-emitter`, implicit `porti`), intervalul în secunde (3, minim 1), un multiplicator de ritm (1, minim 0,05), durata (0 înseamnă până se oprește). Nu trimite evenimente de bilete. Fără adresă sau fără cheie se oprește cu un mesaj în română.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| `Authorization: bearer <cheie>` cu „bearer” scris cu litere mici | Se acceptă (cuvântul nu ține seama de litere mari sau mici) |
| `Content-Type: application/json; charset=utf-8` | Se acceptă (se judecă doar partea dinaintea lui „;”) |
| Corp de exact 262144 de octeți | Trece; 262145 dă 413 |
| `Content-Length` mic, dar corpul real mare | 413 după citirea corpului |
| Lot cu 500 de evenimente valide | 200, `accepted` 500 |
| Lot cu 501 | 400 `bad_batch`, nimic păstrat, nu se consumă din limita de cereri |
| Lot cu toate evenimentele respinse | 200, `accepted` 0, `rejected` egal cu numărul lor; respingerile se numără pentru producător |
| Lot retrimis întreg | 200, `accepted` 0, `duplicates` egal cu numărul evenimentelor valide; nimic nu se schimbă |
| Același `id` de două ori în lot | Al doilea: `duplicate_in_batch`; o singură aplicare |
| Al doilea eveniment cu același `id` care este invalid pe alt temei | Primește acel temei (`id`-ul intră în lista „văzute” doar dacă a trecut toate verificările) |
| `ts` exact la limită (primire plus 10 minute, primire minus 24 de ore) | Luat; cu o milisecundă mai mult, respins |
| `ts` fără decalaj sau doar cu dată | `schema` pe `ts` |
| `ts` trimis ca „21:00 local” cu `Z` | Cu trei ore în viitor: `ts_future` |
| Producătorul stampilează cu ceasul demo (luni în urmă) | `ts_past` |
| Ceasul demo oprit (`clock_paused`) | Ușa judecă după ora reală; un eveniment al lui „acum” intră, cu `received_at` egal cu ora reală, nu cu ora înghețată |
| `v` lipsă | Se ia 1 |
| `v` egal cu 2, 0, „1” sau nul | `unsupported_version` pe orice tip, câmpul `v` |
| `n` mai mare ca 1 de la `porti` | `weight_not_allowed`; `n` egal cu 1 trece |
| `epoch` de la un producător real | `epoch_not_allowed` |
| `n` sau `epoch` pe un eveniment de bilete | `schema` (câmp în plus) |
| `location_ping` pe `z:heliport` | `outside_perimeter` |
| `location_ping` pe o zonă validă pe un plan fără contururi | Zona rămâne validă (numele este în listă); celula, nu |
| `staff_checkin` cu un post existent și un loc existent care nu e bar sau poartă | Primit (orice punct de lucru) |
| `ticket_updated` pe un bilet necunoscut, `order_refunded` pe o comandă necunoscută | `unknown_ticket` / `unknown_order`, fără urmă; se retrimit cu același `id` după `ticket_issued` / `order_placed` |
| `ticket_issued` înaintea `order_placed` | Se acceptă ambele, în ordinea sosirii |
| `ticket_issued` după rambursarea totală a comenzii | Biletul se naște `cancelled` |
| Rambursare parțială apoi totală | Comanda devine `refunded` abia când suma ajunge la total; biletele se anulează atunci |
| Rambursare cu 1 ban peste rest | `refund_exceeds_total` |
| `order_placed` cu același `order_ref` și alt `id` | `ref_exists`; comanda veche rămâne neschimbată |
| Eroare la păstrarea evenimentelor de teren | 503 `sink_unavailable`; nimic din lot nu s-a aplicat oglinzii; se retrimite întreg |
| Eroare la scrierea oglinzii după ce evenimentele de teren au fost păstrate | 503 `sink_unavailable`; la retrimitere cele de teren sunt `duplicates`, cele de bilete intră |
| Magazia de documente nu poate fi citită | 503 `store_unavailable` pe ușă și pe `reference` |
| Magazie de evenimente căzută la `health` | Starea 503, `ok` fals, `reachable` fals |
| Magazia în memorie trece de 200000 de evenimente | Cele mai vechi se șterg; agregatele rămân; un `id` șters retrimis se acceptă din nou |
| Două pagini `/regie` deschise | Ambele bat; `id`-urile deterministe fac ca a doua trimitere a aceleiași ferestre să fie `duplicates`; `sent_total` numără doar ce a fost acceptat |
| Pagina `/regie` se închide | Emițătorul rămâne „Pornit” în stare, dar nu mai emite; la redeschidere bătaia reia, iar recuperarea acoperă tot ce lipsește (max 23 de ore) |
| `start` pe un emițător deja pornit | Epocă nouă, `sent_total` 0, cursor la cursorul de start |
| Ceasul demo se mută cât emițătorul rulează | La următorul tick: epocă nouă; evenimentele vechi nu mai contează; ecranul arată „fără date” până la primele evenimente noi |
| Cursorul emițătorului găsit în viitor | Se aduce la „acum”, cu mesajul din ING-56 în `last_error` |
| Comutatorul `emitter_off` pornit | Emițătorul care rulează se oprește; `start` și `tick` răspund 409; `stop` și `status` merg |
| Emițătorul cu cheia greșită în configurare | 502; `last_error` conține „401”; cursorul nu se mută; cheia nu apare în răspuns |
| Sursa `live` fără niciun eveniment primit | „Fără date”: contoarele arată valoarea de „fără valoare”, chipul „Live · fără date” stacojiu, nota spune să pornești emițătorul |
| Doar porțile trimit | Sursa afișată este „mixt”; sectoarele după program (estimat); locația fără date; stocul estimat |
| Mai puțin de 100 de pinguri pe minut pe teren | Sectoare după program (estimat) |
| O celulă cu 25 de pinguri într-o fereastră de 5 minute (5 oameni) | Nu se arată (sub 20); una cu 150 (30 de oameni) se arată |
| `SCENA_LIVE_STALE_SECONDS` greșit (text, sub 5, peste 3600) | Se ignoră, 120 de secunde |
| Statisticile producătorilor nu se pot citi pe pagina „Surse de date” | „nu pot citi” și „-” în loc de numere; restul paginii se desenează |
| Browser fără clipboard | Butonul „Copiază” nu face nimic |
| Rol fără drept pe `/consola/integrare` | 403 de la poartă |
| Metodă diferită de POST pe `/api/ingest/events`, sau alta decât GET pe `health` și `reference` | Răspunsul „metodă nepermisă” al cadrului (405) |

### 6.3 Precizări

Aceste precizări câștigă peste secțiunile anterioare dacă se contrazic.

1. **Amestecul `id`-urilor emițătorului.** Nu este obligatoriu ca funcția de amestec din 5.12 să fie identică cu cea a aplicației originale; este obligatoriu ca ea să fie deterministă (aceleași intrări, aceleași `id`-uri), ca două `id`-uri diferite să nu se ciocnească în aceeași zi și ca fiecare `id` generat să aibă 6 până la 64 de caractere de forma din 4.3.1. Aceeași funcție de amestec este cea a simulării ([08 Event Control](08-event-control.md)); dacă simularea nu are una, orice amestec de text la număr întreg stabil este bun.
2. **`field` la `schema`.** Se pune numele primului câmp greșit, în ordinea câmpurilor din tabelul tipului, iar pentru câmpuri imbricate calea cu puncte (de pildă `lines.0.qty`). La un câmp în plus (nelistat) câmpul poate lipsi. La un `kind` lipsă sau necunoscut câmpul este `kind`. La o regulă dintre câmpuri (`customer_ref` la `ticket_updated`) câmpul este cel numit de regulă.
3. **Ordinea erorilor.** `errors` este sortat crescător după `index`.
4. **Ce înseamnă „acum” pentru pagini.** Pagina „Surse de date” și „Integrare” folosesc ora serverului la momentul cererii; „acum <n> s” folosește secundele întregi rotunjite.
5. **Format de dată în „Integrare”.** „<zi> <lună în litere> <an>, <HH:MM>” în ora Bucureștiului, în limba paginii (de pildă „9 iulie 2026, 21:00” în română; engleza folosește formatul ei: lună în litere, zi, an, apoi ora pe 24 de ore). Numerele folosesc separatorul de mii al limbii.
6. **Cine poate cere `health` și `reference`.** Orice producător cu cheie bună; răspunsul este același pentru toți.
7. **Un `staff_checkin` de la `porti` și unul de la `teren`** sunt aceeași formă; diferă doar `source`, cheia și tipurile permise. `teren` nu are voie să trimită nimic în afară de `staff_checkin`.
8. **Evenimentele de bilete ale stand-in-ului** au `id`-urile „standin.order_placed.<număr>”, „standin.ticket_issued.<ref>” și „standin.ticket_updated.<ref>.checked_in”; toate au peste 6 caractere și trec forma `id`. Momentul lor nu este niciodată în viitor (se limitează la „acum”).
9. **Ce nu se testează dar se construiește.** Panoul `emitter-panel` cu bătaia în browser (nu există test al lui în suita de teste unitare; este exersat în repetiția completă din scenariul de browser 29 și în scenariul 27); butonul „Copiază”; rândurile pliate (deschise/închise); toate se construiesc după secțiunea 3.
10. **Rândurile „pliate” sunt în pagină.** Conținutul unui rând pliat este în document chiar și când rândul este închis, ca un test să-i găsească cuvintele fără să-l deschidă; secțiunile pliate au `data-testid` pe elementul de rând, vizibil.
11. **Subtitlul „Integrare” are două părți.** Prima propoziție (până la primul punct urmat de spațiu) este vizibilă sub titlu; restul stă pliat sub „Despre această pagină”. Textul complet al `integ.sub` este cel din 3.1.
12. **`/consola/surse` nu are `data-testid` pe pagină.** Elementele ei testabile sunt `producer-<id>`, `curl-example` și `schema-<tip>`; pagina de integrare are `integrare`.
13. **Limbile.** Engleza se alege cu cookie-ul de limbă al aplicației ([03 Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat](03-cadru-limba-tur.md)); mesajele de eroare ale ușii (4.9) sunt doar în română, pentru că le citesc mașini.
14. **Legătura cu trecerea semnată.** Rândul „Clienți și login” și fraza 2 din „Ce nu este conectat” descriu ruta de trecere a clientului; ruta și butonul sunt construite în alte module ([01](01-poarta-roluri-qr.md), [24](24-magazin-cos-plata.md)). Acest modul nu construiește jetonul, cheia emitentului sau pagina de refuz.
15. **Evenimentele „vechi” ale magazinului stand-in** (cele de dinaintea ultimelor 23 de ore) nu intră niciodată în oglindă; cifra din „În oglindă” poate fi mai mică decât cea „prin port”, și așa trebuie să fie.
16. **Textele de pe „Surse de date” pentru un producător** („ce este”, 4.1) nu apar în tabel; sunt în date pentru un integrator și pot fi afișate în rândul pliat „Cum trimiți evenimente”.
17. **Doua ids de loc.** În `reference`, `places[].id` este exact `place` din `payment`/`stock_move`; `posts[].place` este exact `place` din `staff_checkin`.

## 7. Criterii de acceptare

Datele de la 4.8 se folosesc la fiecare grup. „Ușa” este `POST /api/ingest/events`. „Magazie de teste” este magazia cu datele demo seed-uite la 2026-11-26T12:00:00Z.

### 7.1 Grupul de teste «ușa de evenimente: cine are voie și forma cererii»

- Dacă lipsește antetul `Authorization`, atunci ușa răspunde 401 cu codul `missing_key` și antetul `WWW-Authenticate` care conține „Bearer”, și nu se păstrează nimic.
- Dacă cheia este greșită, atunci 401 `bad_key`; cheia altui producător este tot o cheie greșită (401); nimic nu se păstrează.
- Dacă producătorul este necunoscut, atunci 401 `unknown_producer`; dacă antetul `X-Scena-Producer` lipsește, tot 401; dacă un producător înregistrat nu are cheie configurată, tot 401.
- Dacă aplicația rulează în producție și `SCENA_INGEST_KEYS` este goală, atunci ușa răspunde 503 chiar și cu o cheie și fără cheie; la fel când variabila este text care nu e JSON sau când cheia ei este prea scurtă; nimic nu se păstrează.
- Dacă în loc de cheie se trimite hash-ul SHA-256 al cheii, atunci 401.
- Dacă cererea are peste 256 KB (după conținut sau după `Content-Length`), atunci 413 și nu se păstrează nimic.
- Dacă corpul este JSON stricat, atunci 400; dacă tipul este `text/plain`, atunci 415; dacă lotul este gol, lipsește `events` sau este o listă în loc de obiect, atunci 400; dacă lotul are 501 de evenimente, atunci 400 cu codul `bad_batch`.
- Dacă lotul are exact 500 de evenimente valide, atunci 200 cu `accepted` 500.
- Dacă un producător trimite peste limită, atunci limitatorul de probă cu 2 loturi și 10 evenimente pe minut primește: la momentul 0 patru evenimente trec, la 1000 ms alte patru trec, la 2000 ms unul este refuzat cu o așteptare pozitivă, alt producător trece la 2000 ms, iar primul trece din nou la 61000 ms.
- Dacă același lot de șase evenimente (poartă intrare, poartă ieșire, plată, stoc, ping, pontaj) se trimite a doua oară, atunci a doua oară `accepted` 0, `duplicates` 6, în magazie rămân 6 evenimente, iar agregatele sunt identice.
- Dacă un lot de 15 evenimente are cele 12 situații din tabelul lotului amestecat (4.8), atunci 200, `accepted` 3, `rejected` 12, motivele pe indecșii din tabel (inclusiv `duplicate_in_batch` la indexul 12 și `outside_perimeter` la 7 și 13), câmpul `wristband` la indexul 8, iar respingerile se numără pe motiv (1 `unknown_gate`, 2 `outside_perimeter`).
- Dacă `porti` trimite un eveniment cu `n` 5 și unul fără `n`, atunci primul este `weight_not_allowed` și al doilea intră; dacă `demo-emitter` trimite `n` 5, atunci intră.
- Dacă `aplicatie` trimite o plată și un ping, atunci plata este `kind_not_allowed` și pingul intră.
- Dacă ușa primește loturi (valide, cu `id` și poartă necunoscută, cu cheie greșită), atunci jurnalele nu conțin `id`-ul, poarta, hash-ul sau cheia și conțin cel puțin o linie cu tipul „ingest”.
- Dacă se trimit evenimente cu hash de brățară, de acord și de insignă, atunci hash-ul nu se găsește în agregate și nici în rândurile păstrate.
- Dacă se cere `GET /api/ingest/health` fără cheie, atunci 401; cu cheie și după un eveniment, atunci 200 cu `ok` adevărat, `sink` „memory”, `reachable` adevărat și `last_aggregate_minute` text, fără cheia în corp.
- Dacă se cere `GET /api/ingest/reference` cu o cheie greșită, atunci 401; cu cheie bună, atunci există cel puțin o poartă, primul loc are produse, sunt peste 50 de celule, lista de zone conține `z:camping` și nu conține `z:heliport`.

### 7.2 Grupul de teste «evenimentele de bilete»

- Dacă se trimite un lot cu `order_placed`, `ticket_issued`, `ticket_updated` (`checked_in`) și `order_refunded` de 1000, atunci `accepted` 4, magazia de evenimente rămâne goală, comanda `ORD-1001` are total 64900, cupon `EARLY10`, rambursat 1000, status `placed`, sursa `ticketing`, linia `bilet-3-zile` ×2; biletul `TKT-1` are `checked_in` adevărat și status `valid`; jurnalul oglinzii are 4 intrări.
- Dacă un bilet este transferat, atunci `customer_ref` se schimbă și `transferred` devine adevărat; dacă `transferred` vine fără `customer_ref`, sau `personalized` vine cu el, atunci ambele sunt `schema` pe `customer_ref`.
- Dacă un `order_placed` nu are `customer_ref`, are `total` text sau negativ, nu are linii, are cantitate 0 sau are un e-mail în loc de hash, atunci respingere `schema` pe câmpul respectiv (`customer_ref`, `total`, `lines`, `lines.0.qty`, `customer_ref`) și oglinda rămâne goală.
- Dacă un `ticket_issued` nu are `ticket_ref` sau are `sku` număr; un `ticket_updated` are `change` necunoscut sau lipsă; un `order_refunded` nu are `amount`, are `amount` zecimal sau 0, atunci `schema` pe câmpul respectiv.
- Dacă oricare dintre cele patru tipuri are un câmp în plus (`email`, `name`, `phone`, `n`, `epoch`), atunci `schema` și oglinda rămâne goală.
- Dacă un eveniment (bilete sau teren) are `v` 2, 0, „1” sau nul, atunci `unsupported_version` cu câmpul `v`; cu `v` 1 sau fără `v` intră.
- Dacă `porti` trimite un `order_placed`, atunci `kind_not_allowed`; dacă `ticketing` trimite un `gate_scan`, atunci `kind_not_allowed`; dacă `ticketing` trimite un eveniment cu `source` `porti`, atunci `source_mismatch`; `demo-emitter` poate trimite toate tipurile de bilete.
- Dacă un eveniment de bilete are `ts` cu 25 de ore în urmă sau cu 11 minute în viitor, atunci `ts_past`, respectiv `ts_future`.
- Dacă un `ticket_updated` vine pe un bilet necunoscut și un `order_refunded` pe o comandă necunoscută, atunci `unknown_ticket` la index 0 și `unknown_order` la index 1, jurnalul rămâne gol; după `order_placed` și `ticket_issued`, aceleași două evenimente intră (`accepted` 2).
- Dacă `ticket_issued` vine înaintea `order_placed`, atunci ambele intră.
- Dacă o comandă de 64900 primește rambursări de 10000, atunci comanda rămâne `placed`, biletele `valid`; 54901 în plus este `refund_exceeds_total`; 54900 în plus face comanda `refunded` cu 64900 rambursat și toate biletele `cancelled`; un bilet care sosește după aceea este `cancelled`.
- Dacă se retrimite `order_placed` cu același `order_ref` și alt `id` (total 1), sau `ticket_issued` cu alt `sku`, atunci `ref_exists` pentru ambele, totalul rămâne 64900 și `sku`-ul rămâne `bilet-3-zile`.
- Dacă un `order_placed` are un `sku` pe care Scena nu îl cunoaște, atunci este acceptat.
- Dacă aceleași patru evenimente se trimit a doua oară (alt lot), atunci `accepted` 0, `duplicates` 4, numărul de schimbări ale magaziei de documente nu crește, iar oglinda și jurnalul sunt identice.
- Dacă același `id` apare de două ori în lot (rambursare de 100), atunci al doilea este `duplicate_in_batch` și rambursarea se aplică o singură dată.
- Dacă se retrimite un lot mixt de un `gate_scan` și un `order_placed` de la `demo-emitter`, atunci prima dată `accepted` 2, a doua oară `duplicates` 2; în magazia de evenimente este un eveniment și în oglindă o comandă.
- Dacă un `order_placed` ajunge prin rută (producătorul `ticketing`, cheia lui), atunci 200, antetul `X-Scena-Schema` este „1”, răspunsul este `accepted` 1, comanda apare în magazia serverului cu sursa `ticketing`, magazia de evenimente rămâne goală; retrimis, `duplicates` 1 și tot o singură comandă.
- Dacă un lot are doar scanări la poartă, atunci numărul de schimbări al magaziei de documente nu crește.
- Dacă `ticketing` este chemat cu cheia lui `porti`, atunci 401.

### 7.3 Grupul de teste «ceasul la ușă»

- Dacă se judecă un `ts` față de ora de primire, atunci plus 10 minute și minus 24 de ore sunt `ok`, cu o milisecundă mai mult sunt `ts_future`, respectiv `ts_past`, `ts` egal cu primirea este `ok`, iar abaterea este plus 5 minute, respectiv minus 5 minute, pentru plus sau minus 5 minute.
- Dacă la ușă `ts` este primire plus 10 minute și plus 10 minute și 1 ms, atunci primul intră, al doilea `ts_future` (la indexul 1).
- Dacă `ts` este primire minus 24 de ore și minus 24 de ore și 1 ms, atunci primul intră, al doilea `ts_past`.
- Dacă o plată, o mișcare de stoc, un ping, un pontaj și două comenzi au ore în afara ferestrei, atunci motivele în ordine sunt `ts_future`, `ts_past`, `ts_future`, `ts_past`, `ts_past`, `ts_future` și nimic nu intră.
- Dacă un eveniment are `2026-07-09T21:00:00+03:00` și altul `2026-07-09T21:00:00Z` la o primire de 18:00Z, atunci primul intră păstrat ca `2026-07-09T18:00:00.000Z`, al doilea este `ts_future`.
- Dacă `ts` este `2026-07-09T21:00:00`, `2026-07-09` sau un număr, atunci `schema` pe `ts`.
- Dacă un eveniment cu `ts` `2026-07-09T20:55:00+03:00` intră la o primire de 18:00:00Z, atunci rândul păstrat are `ts` `2026-07-09T17:55:00.000Z` și `received_at` `2026-07-09T18:00:00.000Z`.
- Dacă același eveniment se retrimite la 20 de minute distanță, atunci `duplicates` 1 și `received_at` păstrat rămâne cel dintâi.
- Dacă un eveniment cu `ts` la 01:00Z pe 10 iulie și altul la 04:00Z pe 10 iulie sosesc după 07:00 ora Bucureștiului, atunci totalul pe zi are 1 pentru `2026-07-09` și 1 pentru `2026-07-10`.
- Dacă o intrare de jurnal a oglinzii se face dintr-un `order_placed` cu `ts` `2026-07-09T20:30:00+03:00`, atunci păstrează `ts` `2026-07-09T17:30:00.000Z` și `received_at` ora Scenei.
- Dacă două evenimente (unul cu 30 de minute în urmă, unul cu 1 minut în urmă) sosesc în ordini diferite, atunci agregatele pe minut sunt identice, iar `received_at` urmează sosirea (în ordinea inversă, cel vechi are `received_at` mai târziu), iar ultima primire este ora ultimului lot.
- Dacă ceasul demo este pus pe 9 iulie la 21:00 și ora reală este în noiembrie, atunci un eveniment cu ora reală minus 1 minut intră, un eveniment cu ora simulată este `ts_past`, iar `received_at` este ora reală.
- Dacă `clock_paused` este pornit și trec 3 ore reale, atunci un eveniment de „acum” minus 5 minute intră cu `received_at` egal cu ora reală, unul cu ora înghețată minus 25 de ore este `ts_past`, unul cu exact ora înghețată (cu 3 ore în urmă) intră.
- Dacă se privește trecutul cu cursorul de timp, atunci vederea nu conține un eveniment trimis după cursor, iar `received_at` și ultima primire stocate nu se schimbă.
- Dacă se calculează ziua festivalului, atunci 02:59 UTC pe 10 iulie este `2026-07-09`, 03:00 UTC este `2026-07-10`, 03:59 UTC pe 13 decembrie este `2026-12-12` și 04:00 UTC este `2026-12-13`.
- Dacă ruta primește un lot cu un câmp `received_at` și, separat, unul fără, în timp ce `clock_paused` este pornit și au trecut două ore, atunci primul este `schema` și al doilea intră cu `received_at` egal cu ora serverului.

### 7.4 Grupul de teste «generatorul de evenimente»

- Dacă generatorul rulează de două ori cu aceleași instante, atunci produce exact aceleași evenimente; cu altă sămânță, `id`-uri diferite.
- Dacă o fereastră de 60 de minute se acoperă în ticuri, atunci fiecare tic înaintează cursorul, ajunge la „acum”, fiecare eveniment trece schema strictă, toate `id`-urile sunt unice și toate au `source` `demo-emitter`.
- Dacă fereastra are 5 ore, atunci primul tic are `more` adevărat, acoperă cel mult 120 de minute și are cel mult 2000 de evenimente.
- Dacă se recuperează 3 ore, atunci la poarta 1 intrările au cel mult 130 de scanări pe minut și sunt peste 150 de minute cu scanări.
- Dacă fereastra este goală sau în viitor, atunci niciun eveniment și cursorul nu înaintează.
- Dacă fereastra de 5 minute are pinguri, atunci toate celulele lor sunt în perimetru și oamenii cu locația pornită pe minut sunt sub 60% din 80000.
- Dacă o listă de evenimente se îmbină la plafon 60, atunci are cel mult 60 de evenimente, totalurile de intrări și ieșiri pe poartă și sumele de stoc ale produselor păstrate sunt neschimbate; la un plafon de 100000 lista rămâne aceeași.

### 7.5 Grupul de teste «ruta emițătorului din Regie»

- Dacă parola este setată și cererea nu are cookie, atunci pornirea răspunde 401 și emițătorul rămâne oprit.
- Dacă se cere `tick` fără pornire, atunci 409; dacă `action` este necunoscută, atunci 400; nu se trimite nimic.
- Dacă emițătorul pornește și se bate până `more` este fals (cu ceasul demo pus pe 21:00 și cheia emițătorului în configurare), atunci fiecare tic răspunde 200, cheia nu apare în corp, `accepted` total este peste 100, `sent_total` este egal cu `accepted`, `last_error` este nul, în magazie sunt tot atâtea evenimente; următorul tic acceptă mai puțin decât primul; după oprire, `running` este fals; iar sursa de date a rămas `simulator`.
- Dacă cheia emițătorului din configurare este greșită, atunci tic-ul răspunde 502, `last_error` conține „401”, cursorul nu se mută și răspunsul nu conține cheia greșită.
- Dacă aplicația rulează în producție, atunci cheia emițătorului fără variabilă este nulă (deci 503 la tick), cu variabila goală la fel, cu variabila setată este valoarea ei; în dezvoltare este cheia de dezvoltare.

### 7.6 Grupul de teste «epocile emițătorului»

- Dacă ceasul demo se mută după ce emițătorul a trimis tot (epoca 1), atunci evenimentele lui nu se mai numără (intrații ajung 0); după o epocă nouă (2) se numără doar ale ei și totalul nu este suma celor două perioade.
- Dacă emițătorul pornește de două ori în același ceas (epocile 1 și 2), atunci intrații egalează simularea (cu cel mult numărul porților diferență), nu o dublează.
- Dacă `porti` trimite o scanare fără epocă și una cu `epoch` 3, atunci a doua este `epoch_not_allowed`; după ce ceasul se mută, scanarea reală se numără în continuare (intrați 1) și epoca veche a emițătorului nu.

### 7.7 Grupul de teste «emițătorul în toate modurile de ceas»

- Dacă emițătorul se rulează în fiecare dintre cele 24 de combinații (3 moduri de ceas, cele opt ore din 4.8; cele care ajung la minutul 1800 sau mai târziu din noapte se sar), atunci cursorul de start nu este niciodată peste ora reală și nu este mai vechi de 23 de ore; ce acoperă fiecare tic nu depășește ora reală; niciun eveniment nu este respins de ușă.
- Dacă simularea are oameni intrați, atunci s-a trimis cel puțin un eveniment, iar intrații live diferă de cei simulați cu cel mult numărul porților, și `no_data` este fals.
- Dacă simularea nu are oameni intrați, atunci nu s-a trimis nimic.
- Dacă ceasul este înainte de deschidere (13:59) sau după sfârșit (06:01), atunci cursorul de start este exact ora de acum.
- Dacă un cursor este în viitor (cu 3 ore), atunci se aduce la „acum” și `last_error` conține „Cursorul”; apoi un cursor cu o secundă în urmă rămâne neschimbat.

### 7.8 Grupul de teste «numere live»

- Dacă nu s-a ales nicio sursă, atunci sursa este `simulator`, telemetria este cea simulată, cadrul nu are `data`, iar vederea spune `simulator`.
- Dacă sursa este Live și nu a sosit niciun eveniment, atunci vederea are `source` `live`, `no_data` adevărat, `freshness_seconds` nul; contoarele „Intrați”, „Înăuntru” și a treia placă arată valoarea de „fără valoare”; chipul este „Live · fără date”, stacojiu, cu nota „niciun eveniment”.
- Dacă feed-ul nu a fost încărcat, atunci vederea tot spune „fără date” și `inside` este 0; nu se transformă în simulare.
- Dacă magazia de evenimente aruncă o eroare la citire, atunci „fără date”, nu eroare.
- Dacă ziua simulată se trimite prin ușă (emițătorul, până la 21:00), atunci s-a trimis peste 100 de evenimente, un tic nu trece de 2000 de evenimente și conține exact tipurile `gate_scan`, `stock_move`, `payment`, `location_ping`, `staff_checkin`.
- Dacă ziua a fost trimisă, atunci intrații, ieșiții și înăuntru diferă de simulare cu cel mult numărul porților (dublu pentru înăuntru), înăuntru este peste 1000, iar `entered_total` pe poartă diferă cu cel mult 1.
- Dacă ziua a fost trimisă, atunci vederea spune `live`, `freshness_seconds` 0, `stale` fals, `no_data` fals, `sectors_basis` `pings`, `sectors` neestimat, `gates_queue`, `bar_queue`, `stages`, `sanitary` estimate, toate cele patru canale active, plăți pe minut peste 0, chipul „Live · acum 0 s”, iar contorul „Înăuntru” este totalul din vedere.
- Dacă sectoarele se calculează din pinguri, atunci oamenii sectoarelor adunați sunt peste 0 și cel mult „înăuntru” plus numărul sectoarelor, iar niciun sector nu depășește capacitatea lui.
- Dacă ziua a fost trimisă, atunci toate barurile au stoc între 0 (exclusiv) și 1 și coadă cel puțin 0, iar stocul fiecărui bar diferă de cel simulat cu mai puțin de 0,02.
- Dacă se caută în vedere și în harta de căldură, atunci nu există șir de 32 sau mai multe caractere hexazecimale și nu există câmpurile `wristband`, `consent`, `device`, `barcode`, `email`.
- Dacă harta de căldură se face din pinguri, atunci este `live`, nu simulată, are celule, fiecare cu cel puțin 20 de oameni, `active_pct` nenul și numărul celulelor ascunse cel puțin 0.
- Dacă trec 3 minute fără evenimente, atunci `freshness_seconds` este 180, `stale` este adevărat, chipul este „Live · fără date de 3 min” stacojiu cu nota „Nu au mai sosit evenimente de 3 min”; cu 100 de secunde plus 30 scurse pe ecran tonul este stacojiu; cu 4 secunde textul este „Live · acum 4 s”.
- Dacă `SCENA_LIVE_STALE_SECONDS` este 30 și trec 40 de secunde, atunci `stale` este adevărat și `stale_after_seconds` este 30.
- Dacă ziua se trece a doua oară prin aceleași ferestre, atunci totalurile pe zi ale intrărilor nu se schimbă.
- Dacă emițătorul a recuperat ora 18:30, atunci ritmul fiecărei porți diferă de cel simulat cu cel mult maximul dintre 6 și 10%, ritmul este peste 10, coada estimată a porții 1 este peste 0 și ritmul de intrare al vederii este sub 120% din suma ritmurilor simulate.
- Dacă trimite doar `porti` 300 de scanări, atunci sursa este „mixt”, baza sectoarelor este programul, sectoarele, locația și stocul sunt estimate, intrați 300, înăuntru 300, chipul începe cu „Live (mixt)”, harta de căldură este goală și `active_pct` este nul.
- Dacă o celulă are 150 de pinguri (30 de oameni) și alta 25 (5 oameni) în ultimele 5 minute, atunci prima se arată, a doua nu, iar celulele ascunse sunt cel puțin 1.
- Dacă se construiește vederea live, harta de căldură și feed-ul, atunci numărul de schimbări ale magaziei de documente rămâne 0.

### 7.9 Grupul de teste «sursa de date prin operația GraphQL»

- Dacă un post, un client sau cineva fără sesiune cere `scena_setDataSource` cu „live”, atunci `ok` fals cu codul `NEAUTORIZAT` și sursa rămâne `simulator`; cu valoarea „nu” de la un organizator, `ok` fals; cu „live” de la organizator, `ok` adevărat; cu „simulator” de la proprietar, înapoi.
- Dacă sursa este Live după ce ziua a fost trimisă, atunci răspunsul `scena_control` are `source` `live`, `freshness_seconds` 0, intrații peste 1000; harta de căldură este live cu celule de cel puțin 20; niciunul dintre cele două răspunsuri nu conține hash-uri, brățări sau persoane; cheile răspunsului sunt aceleași ca în simulare.
- Dacă un post cere `scena_control` cu sursa Live, atunci primește vederea tăiată pe partea lui (domeniul „departament”) și `source` `live`.

### 7.10 Grupul de teste «magazia de evenimente Supabase»

- Dacă se adaugă 3 evenimente și baza întoarce 2 rânduri, atunci `accepted` 2 și `duplicates` 1; cererea este POST la `scena_events` cu `on_conflict=id` și `Prefer` „resolution=ignore-duplicates,return=representation”, cu antetele `apikey` și `x-scena-key`, iar corpul nu conține „wristband” sau „consent”.
- Dacă se adaugă evenimente cu ora Scenei 18:00:00Z, atunci fiecare rând trimis are `received_at` `2026-07-09T18:00:00.000Z`.
- Dacă lista este goală, atunci nu se face nicio cerere.
- Dacă baza răspunde 500, atunci adăugarea aruncă eroarea „magazie indisponibilă” cu un mesaj care spune „nu au putut fi salvate” și fără corpul răspunsului bazei.
- Dacă se citesc minute și prima pagină are 1000 de rânduri, atunci se cere și a doua (antetele `Range` 0-999 și 1000-1999), rezultatul are 1007 rânduri cu numerele făcute întregi, iar adresa conține filtrul de serii și de minute.
- Dacă se cere epoca 7, atunci seriile cerute sunt „gate_in” și „gate_in.e7”, iar rândurile se desfac în (serie, epocă); fără epocă se cere doar „gate_in”.
- Dacă se cer totalurile pe zi, ultima primire și sănătatea, atunci rezultatele sunt cele din răspunsurile bazei; cu o bază care răspunde 503, `reachable` este fals; o listă goală de zile nu face cerere.
- Dacă se numără respingeri, atunci se apelează funcția `scena_note_reject` cu `p_source`, `p_reason`, `p_n`; statisticile unui producător folosesc un `HEAD` cu „count=exact” și numărul din `Content-Range` (60 devine `rows_last_5min` 60).
- Dacă URL-ul nu începe cu `https://`, atunci construirea magaziei aruncă o eroare cu cuvântul „https”.
- Dacă se citește scriptul SQL, atunci poate rula de două ori, are securitate la nivel de rând și politici pe cheia de acces la fiecare tabel, declanșatorul pune epoca în `kind` („gate_in.e7”), minutele și zilele se țin cu declanșator, `id` este cheie primară, există index pe `received_at`, ziua se taie la 06:00 ora Bucureștiului ca în aplicație și nu există coloane pentru brățări, acorduri sau persoane.

### 7.11 Grupul de teste «poarta cu parolă și rutele de ingestie»

- Dacă se cer `/api/ingest/events`, `/api/ingest/health` și `/api/ingest/reference`, atunci sunt scutite de cookie și poarta le lasă să treacă; `/api/ingestx` și `/api/regie/emitator` primesc „neautorizat”; `/api/ingest-x/events`, `/api/graphql` și `/consola/surse` nu sunt scutite.
- Dacă aplicația rulează în producție fără parolă configurată, atunci poarta spune „indisponibil” pe `/api/ingest/events`.

### 7.12 Grupul de teste «documentația nu se desparte de cod» (contractul)

- Dacă documentul de contract și codul sunt comparate, atunci au exact cele zece tipuri, fiecare cu aceleași câmpuri, tip, obligatoriu, enumerări și exemplu, iar exemplul din document este exemplul din cod și trece schema.
- Dacă se compară motivele de respingere, atunci cele 18 coduri și textele lor sunt cele din cod; codurile erorilor HTTP sunt cele 12 din 4.9; producătorii și tipurile lor sunt cele din 4.1; limitele și versiunea sunt cele din 4.10; documentul spune ce nu cere Scena niciodată, numește `demo-emitter` și nu conține liniuță lungă.
- Dacă pagina „Surse de date” este construită, atunci lista motivelor, schemele și limitele vin din aceleași definiții ca validarea (nu din text scris de mână).

### 7.13 Grupul de teste «alinierea cu trecerea semnată» (doar ce ține de contractul din acest modul)

- Dacă documentul de contract descrie trecerea clientului, atunci jetonul are exact câmpurile `v`, `iss`, `aud`, `sub`, `iat`, `exp`, `jti`, toate obligatorii, ruta este `POST /intra/platforma`, câmpul formularului este `jeton`, limita corpului este de 4096 de caractere, durata maximă este 60 de secunde, abaterea de ceas este 5 secunde, cheia are cel puțin 32 de caractere și se numește `SCENA_ISSUER_KEYS`, iar tabelul refuzurilor are 403, 405 și 503. (Verificarea jetonului este în modulul 01; aici contează doar ca documentul să nu se despartă de cod.)

### 7.14 Scenariul de browser 09 «Ingestie de evenimente (doar serverul local)»

- Dacă testul rulează, atunci ținta este doar `localhost` sau `127.0.0.1`.
- Dacă se trimite un lot cu o cheie greșită, atunci 401 cu codul `bad_key`; fără cheie 401; cu un producător necunoscut 401.
- Dacă se cere `reference` cu cheia lui `porti`, se ia prima poartă, apoi se trimite un lot cu o scanare bună și una pe o poartă inexistentă, atunci 200 cu `accepted` 1 și un cuvânt de respingere; retrimisă scanarea bună dă `accepted` 0; `health` dă 200 cu `sink` „memory”.
- Dacă tipul cererii este `text/plain`, atunci 415; dacă lotul este gol, atunci 400.

### 7.15 Scenariul de browser 27 «Integrare: povestea pe ecran»

- Dacă organizatorul deschide `/consola/integrare` pe ecran lat în română, atunci h1 este „Integrare”; sunt vizibile cele șapte secțiuni (`flow`, `from`, `adds`, `standin`, `not`, `outbox`, `recent`), cele trei plăci de flux, ușa conține „/api/ingest/events”, rândurile `catalog`, `orders`, `tickets`, `identity` conțin „Stand-in de demo”, rândul `identity` conține textul lui, insigna `integ-standin-on` spune „Stand-in de demo activ”, în `integ-not` sunt exact 5 insigne „Neconectat”, bannerul demo este vizibil.
- Dacă se citesc numerele, atunci cele din fraza `integ-port` coincid cu „În stand-in, prin port” din rândurile comenzilor și biletelor, toate cele trei numărători ale cutiei de ieșire spun „Scrise: 0”, textul paginii nu conține liniuță lungă și nu există derulare orizontală.
- Dacă aceeași pagină se deschide în engleză, atunci h1 este „Integration”, rândurile conțin „Demo stand-in”, `integ-platform` spune „No real platform is connected”, secțiunea cutiei de ieșire conține „Prize ticket” și textul nu conține nicio literă cu diacritice românești sau liniuță lungă.
- Dacă pagina se deschide pe telefon (390 × 844) în română și în engleză, atunci nu există derulare orizontală.
- Dacă se cumpără un bilet în magazin, se pornește emițătorul, se face un tic și se oprește, atunci în „Integrare” comenzile „stand-in” din oglindă au crescut, cele „platformă” sunt 0, totalul primit a crescut, lista conține „Stand-in (demo-emitter)” și „Comandă plasată”, iar `integ-platform` rămâne „Nicio platformă reală nu este conectată”.
- Dacă apoi o „platformă” (producătorul `ticketing`, cu cheia lui) trimite un `order_placed` cu `source` `ticketing`, atunci 200 și `accepted` 1; în pagină „platformă” este 1, totalul crește cu 1, `integ-platform` spune „Primește evenimente de la o platformă”, lista conține referința și „Platformă: ticketing”, iar insigna `integ-kind-order_placed` conține totalul.
- Dacă se deschide `/consola/surse`, atunci rândul `producer-ticketing` conține „acum” și nu conține „niciodată”.
- Dacă organizatorul cere `/consola/integrare`, atunci 200 și `integrare` este vizibil; dacă un client o cere fără redirecționare, atunci 403.

### 7.16 Scenariile de browser 14, 16 și 29 (părțile care ating modulul)

- Dacă un client, un post, un artist sau echipa cer `/consola/integrare`, atunci 403; organizatorul primește 200 și poate cere `/api/regie/emitator`; fără sesiune, `/api/ingest/health` răspunde 401 (de la rută), nu redirecționare spre `/parola`.
- Dacă postul apasă „Sunt la post”, atunci pontajul trece prin ușă cu cheia serverului (scenariul 16, modulul 14).
- Dacă în repetiția completă (scenariul 29) emițătorul bate într-o filă în timp ce Integrare este deschisă și se cumpără un bilet, atunci pagina arată comanda sosind prin ușă.

## 8. Prompt de construcție

> Construiește modulul 22 „Integrare și ingestie de date live” din documentul `22-integrare-ingestie.md`. Presupune că există deja modulele 01 (poarta cu parolă și rolurile), 02 (magazia de date, jurnalul, comutatoarele, ceasul demo, sursa de date în `control.ingest`, colecțiile `platform`, `platform_journal`, `outbox`), 03 (cadrul aplicației și limba RO/EN), 04 (datele demo: porți, baruri, standuri, posturi, perimetru), 06 (structura, perimetrul), 08 (simularea telemetriei, comutatorul „Sursă date”, chipul și contoarele Event Control), 16 (lista de produse a unui loc), 24 (magazinul stand-in) și 37 (pagina `/regie`). Urmează fișierele de bază `../02-stack-si-conventii.md`, `../03-design.md`, `../04-date.md`, `../05-roluri-si-acces.md` și `../06-integrari.md`.
>
> Pași, în ordine:
> 1. Citește secțiunile 1, 2 și 4 (4.1 până la 4.10) și creează tipurile de date: producătorii (4.1), cheile și variabilele de mediu (4.2), cele zece evenimente cu validare strictă (4.3), răspunsurile (4.4), evenimentul păstrat și agregatele (4.5), starea emițătorului (4.7), motivele și erorile (4.9), limitele (4.10).
> 2. Construiește magazia de evenimente în memorie (secțiunea 5.10, prima parte) cu adăugare idempotentă pe `id`, agregate pe minut și pe zi, statistici pe producător, respingeri și sănătate; apoi, dacă ai timp, varianta Supabase (5.10, a doua parte).
> 3. Construiește autentificarea producătorilor și limitatorul de cereri (ING-03, ING-04, ING-23, secțiunea 5.8) și apoi ruta `POST /api/ingest/events` pas cu pas (secțiunile 5.2 și 5.3, ING-05 până la ING-16), cu fereastra de timp (ING-12 până la ING-14, secțiunea 5.5), idempotența (ING-10) și numărarea respingerilor (ING-22). Adaugă `GET /api/ingest/health` și `GET /api/ingest/reference` (secțiunea 5.9) și scutirea lor de poarta cu parolă (ING-34).
> 4. Construiește aplicarea evenimentelor de bilete în oglindă (secțiunea 5.7, ING-20, ING-21).
> 5. Construiește feed-ul de agregate și telemetria live (secțiunile 5.14, 5.15, ING-32 până la ING-48), cu proaspătețea și chipul (secțiunea 5.16) și epocile (secțiunea 5.17). Leagă-le de comutatorul Simulare/Live din modulul 08 și de cititorii din 5.18. Cu sursa Simulare nu citi nimic.
> 6. Construiește emițătorul demo: generatorul (secțiunea 5.12), evenimentele magazinului stand-in (secțiunea 5.13) și ruta `POST /api/regie/emitator` (secțiunea 5.11, ING-51 până la ING-56), apoi panoul din `/regie` (secțiunea 3.3).
> 7. Construiește paginile: `/consola/integrare` (secțiunea 3.1, cu numerele din 5.20) și `/consola/surse` (secțiunea 3.2, cu calculele din 5.19), cu textele RO și EN exact ca în secțiuni, cu `data-testid`-urile date, cu stările gol, încărcare, telefon și fără drept.
> 8. Pontajul `teren` (ING-57) se leagă cu modulul 14.
>
> Reguli nenegociabile: nu primi și nu păstra date personale, doar hash-uri opace care nu se păstrează (ING-17); orice câmp în plus se refuză (ING-09); ora producătorului se judecă față de ora serverului, niciodată față de ceasul demo (ING-12, ING-13, ING-35); un `id` deja păstrat nu schimbă nimic (ING-10); chei doar ca SHA-256, niciodată afișate (ING-03); nicio trimitere către un sistem din afară (ING-61); fără date nu înseamnă zero (ING-32); estimările se marchează (ING-48); în texte, fără liniuță lungă; ghilimele „ ” și diacritice cu virgulă.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.8. Ești gata când toate trec: grupurile de teste din 7.1 până la 7.13 și scenariile de browser din 7.14 până la 7.16.

## 9. Prioritate la demo

**Important.** Modulul arată că simularea este înlocuibilă cu date reale: același ecran Event Control, aceleași numere, dar din evenimente trimise prin API cu chei, cu o stare „fără date” onestă. Nu blochează restul demo-ului (Event Control merge pe simulare fără el), dar este argumentul tehnic pentru un juriu care întreabă „și cu date reale?”.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Ușa `POST /api/ingest/events` cu cei șase producători și cheile lor, validarea strictă a celor șase tipuri de teren, idempotența pe `id`, fereastra de timp și motivele de respingere (4.1 până la 4.4, 4.9, ING-01 până la ING-18); magazia în memorie cu agregate; `health` și `reference`; pagina „Surse de date” cu starea, tabelul producătorilor și contractul; emițător fără oglindă (doar gate, payment, stock, ping, pontaj) | 10 până la 14 |
| Bun | Minimul plus: cele patru tipuri de bilete și oglinda, pagina „Integrare” completă, telemetria live (5.14, 5.15) legată la modulul 08 cu „fără date”, proaspătețea și chipul, epocile, emițătorul cu ruta și panoul din `/regie`, limita de cereri, pontajul `teren`, evenimentele magazinului stand-in | 24 până la 32 |
| Complet | Bun plus: magazia Supabase cu cele patru tabele și scriptul SQL, vederea istorică pentru cursorul de timp, cititorii din 5.18 (venituri, hartă de căldură), JSON Schema generată din regulile de validare, butonul „Copiază”, unealta de linie de comandă, EN complet, jurnale fără conținut, toate cele 24 de combinații de ceas ale emițătorului și testele din 7.1 până la 7.16 | 40 până la 55 |
