# Modulul 25: Biletul meu și locația cu acord

Prioritate la demo: **important**. Depinde de: [24 Magazin, coș și plată simulată](24-magazin-cos-plata.md) (biletul, comanda și planul de rate vin de acolo), [02 Magazia de date](02-magazie-date.md), [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md). Folosește și: [06 Structura și deciziile](06-structura-decizii.md) (zonele perimetrului, sectoarele, scenele, porțile, barurile, blocurile sanitare și punctele de top-up), [08 Event Control](08-event-control.md) (telemetria și ceasul simulat din care vin oamenii și cozile), [03 Cadrul aplicației](03-cadru-limba-tur.md) (aspect, RO/EN, pagina „nu există”), [07 Harta 3D](07-harta-3d.md) și [06](06-structura-decizii.md) (stratul „Heatmap locație” al organizatorului consumă ce produce acest modul), [14 Acreditări, poarta și oamenii de pe teren](14-acreditari-poarta-teren.md) (anunțurile pe zonă folosesc acordul și poziția de aici), [17 Venituri, parteneri și raport](17-venituri-parteneri-raport.md) (cifrele de afluență ale partenerilor folosesc celulele de aici), [22 Integrare și ingestie](22-integrare-ingestie.md) (sursa „live” a celulelor), [26 Frontrow: contul fanului](26-frontrow-nucleu.md), [35 Mesajul artistului](35-mesaj-artist.md), [21 Siguranța publicului](21-siguranta-publicului.md), [19 Logistică și program](19-logistica-program.md) și [20 Recomandări și suport](20-recomandari-suport.md) (blocurile care stau și ele pe pagina biletului).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și engleză, ea e dată după „ / ”. Numele cu litere mici și liniuță jos (de exemplu `given_at`) sunt nume de câmpuri, de chei de date sau de operații, adică denumiri pe care le alegem noi, nu cod. Atributele `data-testid` sunt date ca să se poată scrie aceleași teste automate. „Cumpărătorul” este persoana al cărei e-mail e pe comandă; „deținătorul” este cumpărătorul sau proprietarul cu parolă. „Perimetrul” este zona în care are voie să existe o poziție (secțiunea 5.2). „Celula” este un pătrat de 4 unități ale planului. „Acord” înseamnă una din cele două alegeri ale participantului (locația, ofertele). Cuvântul „simulat” înseamnă că numerele vin dintr-un calcul determinist din ceasul demo și din telemetria modulului 08, nu de la telefoane reale.

## 1. Scop

Modulul are două pagini ale cumpărătorului și un strat de date despre locație pe care îl citesc și alte module.

1. **„Biletul meu” (`/bilet/<cod>`).** Arată biletul ca să fie arătat la poartă: numele de pe bilet, un cod QR care conține exact codul de bare, codul scris sub el, butonul „Descarcă biletul” (simulat), starea biletului (comanda, termenul de personalizare, check-in făcut sau nu, termenul și taxa de check-in) și nota „Date de test: bilet sintetic, fără valoare.”. Pe aceeași pagină stau, în ordine fixă, blocuri care aparțin altor module (anunțuri, înștiințări, cardul de alegere după un incident, mesajul artistului, planul de rate, cardul Frontrow, campania, recomandările, asistentul „Întreabă”); acest modul doar le găzduiește (secțiunea 3.1).
2. **„Locația mea” (`/bilet/<cod>/locatie`).** Pagina de locație cu acord explicit: două acorduri separate și egale (locația și ofertele), hartă proprie în perimetrul festivalului, cozi estimate la baruri, toalete și puncte de top-up, prieteni care s-au adăugat reciproc, harta aglomerației pe celule de cel puțin 20 de oameni. Fără acord pagina nu primește nicio poziție, nicio coadă, niciun prieten.
3. **Regulile de confidențialitate.** Datele păstrate despre locația unei persoane sunt numai: cele două acorduri cu momentele lor, codul de prieten, codurile adăugate și un comutator de demo. Nu se păstrează niciodată o poziție: pozițiile se calculează din simulare în clipa în care se arată. Organizatorul primește doar celule și totaluri, niciodată o persoană.
4. **Serviciile de locație pentru alte module.** Perimetrul, populația simulată pe celule, poziția simulată a unei persoane, agregarea cu prag minim de 20 de oameni și harta terenului pentru participant sunt folosite de anunțurile pe zonă (14), de cifrele partenerilor (17), de sfaturile din raport (17), de emițătorul de evenimente demo (22) și de heatmap-ul organizatorului (06, 07, 08). Secțiunea 5.10 le listează.
5. **Operațiile GraphQL de locație** (șase), cu controlul de acces pe bilet (secțiunea 5.9).

### Non-scopuri

- Nu se colectează poziția reală a unui telefon. Nu se folosește geolocalizarea browserului și nu se cere nicio permisiune de locație de la browser. Tot ce arată pagina de locație e simulat și o spune pe ecran („Date simulate”).
- Nu se păstrează vreo poziție, vreun traseu sau vreo urmă de poziții, nici în magazie, nici în jurnal, nici în răspunsul către organizator.
- Biletul nu afișează ziua la care e valabil ca rând separat și nu afișează soldul brățării. Câmpul `valid_day` și seria brățării (`wristband_serial`) există pe bilet ([02](02-magazie-date.md), secțiunea 4.3), dar pagina „Biletul meu” nu le arată. Nu trebuie adăugate la reconstrucție fără o decizie nouă (întrebare deschisă 1).
- Nu se emit și nu se anulează bilete aici (modulul 24), nu se transferă bilete, nu se scanează la poartă (modulul 14).
- Nu se plătesc rate aici: butonul „Plătește rata” și planul sunt ale modulului 24; această pagină doar le găzduiește (secțiunea 3.1).
- Pagina `/qr` (codurile de intrare pe roluri) NU aparține acestui modul: e în [01](01-poarta-roluri-qr.md). Aici „QR” înseamnă doar codul QR al biletului.
- Nu există ștergere automată a datelor de locație după un termen. Singurele ștergeri sunt retragerea acordului (nu șterge înregistrarea) și „Pornește de la zero” pe grupul „Oameni” ([04](04-start-reset.md)). Textele de acord nu spun un termen de păstrare, fiindcă nu există unul (întrebare deschisă 2).
- Textele de acord sunt text de demo, neverificat juridic, și trebuie să o spună (secțiunea 5.1, BIL-27).
- Nu există test de browser pentru pagina de locație în depozitul vechi; verificările de la 7.16 sunt scrise din cod.

## 2. Cine îl folosește

Matricea completă e în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01](01-poarta-roluri-qr.md) (secțiunea 4.8 și POA-23). Aici sunt doar rândurile acestui modul.

| Rol | Acces | Ce vede sau face | Limite |
|---|---|---|---|
| Client (cumpărător), pe biletul lui | `/bilet/<cod>` și `/bilet/<cod>/locatie`; operațiile `scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside` cu codul biletului lui | tot ce descriu secțiunile 3.1 și 3.2; își dă și își retrage acordurile, își adaugă prieteni, apasă proba de demo „Simulează că am ieșit pe poartă” | nu vede nimic despre alte bilete; pagina biletului altcuiva e „nu există” (404 cu pagina „nu există”); în modul doar-citire nu scrie ([02](02-magazie-date.md)) |
| Client cu sesiune fără cumpărător (`sub` = „-”) | poarta îl lasă pe `/bilet`, dar nu deține niciun bilet | paginile biletelor sunt „nu există”; operațiile de locație cu orice cod răspund „Rolul tău nu are voie să facă asta.” (mutații) sau nul (citire) | nimic de scris |
| Proprietar (sesiunea cu parolă) | totul: deschide orice bilet și orice pagină de locație, rulează orice operație | pentru operațiile de locație acționează ca și cumpărătorul biletului cerut (adresa e cea de pe bilet); poate apăsa orice buton al participantului | e singurul care vede și lista `/bilete` și butonul „Înapoi la lista de bilete de test” |
| Organizator | poarta îl refuză pe `/bilet` (403, „Rolul tău nu are acces la această pagină.”); în GraphQL poate rula `scena_locOverview` și nimic din operațiile de participant (403, „Rolul „organizator” nu poate apela „<operație>”.”) | vede doar celule și totaluri (secțiunea 5.8) | nu deschide pagina de locație nici ca proprietar de bilet: aceasta cere un bilet deținut, iar organizatorul nu are bilet; pagina de bilet are însă regula de vedere „organizator sau deținător” (BIL-01), utilă doar dacă poarta se schimbă |
| Artist, Echipă, Post | poarta refuză `/bilet` (403) și operațiile de locație (403) | nimic | nu pot nici `scena_locOverview` |
| Marketing | nicio operație GraphQL | nimic | |
| Fără sesiune | pagina: redirecționare la `/parola`; API: 401 | nimic | |

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (4), capturate din aplicația de referință:

- [/bilet/[barcode] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=104-2) · 1440x2553 · pagina 09 Magazin și bilete
- [/bilet/[barcode]/locatie · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=105-2) · 1440x900 · pagina 09 Magazin și bilete
- [/bilet/[barcode] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=137-2) · 375x2766 · pagina 09 Magazin și bilete
- [/bilet/[barcode]/locatie · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=138-2) · 375x1111 · pagina 09 Magazin și bilete
<!-- figma-end -->

Convenții comune: titlul filei browserului este „Biletul meu” / „My ticket” pentru `/bilet/<cod>` și „Locația mea” / „My location” pentru `/bilet/<cod>/locatie`, urmat de sufixul obișnuit al aplicației ([03](03-cadru-limba-tur.md)). Ambele pagini se randează pe server la fiecare cerere (nu se țin în cache, fiindcă biletul, planul și ceasul simulat se schimbă) și, cât timp se pregătește conținutul, arată schelet de pagină (PageSkeleton). Pagina biletului folosește lățimea „formular”, pagina de locație lățimea „îngustă” (tokenii din [03](03-cadru-limba-tur.md)); amândouă „flush” (fără chenar suplimentar). Limba vine din cookie-ul de limbă al aplicației (RO implicit); fiecare text de mai jos are varianta RO și, după „ / ”, EN. Sub 768 px ambele pagini sunt o singură coloană și nu trebuie să aibă derulare pe orizontală (testul de telefon, 7.13).

### 3.1 `/bilet/<cod>` „Biletul meu”

Scop: cumpărătorul își arată biletul și își vede starea; de aici ajunge la locație și la celelalte funcții ale lui. `<cod>` este codul de bare al biletului (16 caractere hexazecimale mari), codificat în URL; la citire se decodifică procentual.

Ordinea verticală a elementelor (o singură coloană, spațiu de 1,5 rem între blocuri):

| Nr. | Bloc | Text RO | Text EN | Ce face | `data-testid` |
|---|---|---|---|---|---|
| 1 | Banner de anunțuri (modul [21](21-siguranta-publicului.md)/[14](14-acreditari-poarta-teren.md)) | „Anunțuri” (lista) | „Announcements” | cel mai grav anunț care îl privește pe acest bilet, ca bandă; dedesubt „Anunțuri” pliabil; nu apare când nu e niciun anunț valid | `announcements`, `announcement-banner`, `announcements-toggle` |
| 2 | Bara „live” (sondă de evenimente a rolului client cu subiectul = codul biletului) | pastila de conexiune și toasturile | idem | afișează notificările în timp real; nu e subiectul acestui modul | `live-dot`, `live-toasts` |
| 3 | Cardul de incident (doar dacă biletului i s-a oferit o alegere; modul [21](21-siguranta-publicului.md)) | textul ofertei, alegerile, „Trimite cererea” / „Confirmă alegerea” | „Send the request” / „Confirm the choice” | alegerea cumpărătorului după o întrerupere | din modulul 21 |
| 4 | Înștiințările necitite ale biletului (modul [19](19-logistica-program.md)) | „Anunț”, „Am înțeles” | „Notice”, „Got it” | `Am înțeles` marchează citit și reîncarcă pagina | din modulul 19 |
| 5 | **Cardul biletului** (`data-tour="ticket"`) | vezi tabelul de mai jos | | | `ticket-qr`, `ticket-code` |
| 6 | Cardul mesajului artistului (modul [35](35-mesaj-artist.md)) | | | apare doar când biletul are un mesaj | din modulul 35 |
| 7 | Cardul „Plata în rate” (doar dacă comanda are plan) | vezi mai jos | | | `plan-sums`, `pay-installment`, `installment-paid` |
| 8 | Secțiunea „Mai mult pentru tine” | „Mai mult pentru tine” | „More for you” | titlu de nivel 2 (`id` = `mai-mult`) | |
| 8a | Rând-legătură către locație | titlu „Locația mea în festival”, text „Harta ta, cozile de la baruri, toalete și top-up, și prietenii tăi. Doar dacă vrei tu, și doar în perimetrul festivalului.” | „My location at the festival”, „Your map, the queues at bars, toilets and top-up, and your friends. Only if you want it, and only inside the festival perimeter.” | click sau Enter duce la `/bilet/<cod>/locatie`; cardul întreg e legătura; la dreapta o săgeată decorativă | |
| 8b | Cardul Frontrow pe bilet (modul [26](26-frontrow-nucleu.md)) | | | | din modulul 26 |
| 8c | Slotul campaniei (modul [32](32-campanii-clipuri.md)) | „Campanie: {titlu}”, „Participă” | „Campaign: {title}”, „Join” | doar când e o campanie pentru acest cumpărător | din modulul 32 |
| 9 | Slotul de recomandări (modul [20](20-recomandari-suport.md)) | „Îți lipsește” | „What you are missing” | | din modulul 20 |
| 10 | Blocul „Întreabă ceva despre bilet” (modul [20](20-recomandari-suport.md)) | „Întreabă ceva despre bilet” | „Ask something about the ticket” | | din modulul 20 |
| 11 | Legătura „înapoi” | vezi regula BIL-12 | | | |

Cheia de dicționar `tk.loc.open` („Deschide locația mea” / „Open my location”) există în dicționar, dar pagina nu o folosește; rândul 8a nu are etichetă „Deschide”. Nu trebuie adăugată.

**Cardul biletului (rândul 5), de sus în jos:**

| Element | Text RO | Text EN | Poziție și detalii | Acțiune | `data-testid` |
|---|---|---|---|---|---|
| Supratitlu | „Biletul meu” | „My ticket” | text mic, deasupra titlului | | |
| Titlu (h1) | numele de pe bilet (`name`, de exemplu „BEACH PLEASE 2027: General Access - 5 Days Pass”) | același (e dată) | titlul paginii | | |
| Bloc QR | | | centrat, grid cu spațiu mic, text centrat | | `ticket-qr` |
| Imaginea QR | | `aria-label` „Cod QR al biletului” / „QR code of the ticket” | `role=img`; SVG desenat pe server, lățime 100% cu maximum 15 rem, margine interioară 0,75 rem, chenar fin, fundal alb; trebuie să fie mai lată de 150 px pe un ecran obișnuit | nimic | |
| Codul scris | codul de bare întreg, de pildă 16 caractere | idem | sub QR, litere cu spațiere 0,04 em, cifre tabulare (`ds-num`) | selectabil | `ticket-code` |
| Indiciu | „Arată codul la poartă. Poarta primește și codul scris de mână.” | „Show the code at the gate. The gate also takes it typed by hand.” | sub cod | | |
| Buton | „Descarcă biletul” | „Download the ticket” | lățime întreagă, mare, primar; sub bloc, cu spațiu 1 rem | click arată sub el, cu `role=status` și text centrat: „Descărcare simulată. În demo nu se generează un fișier.” / „Simulated download. The demo does not generate a file.” (nu se descarcă nimic, nu se cheamă serverul) | |
| Rândul „Comanda” | „Comanda” | „Order” | pereche termen-valoare, valoarea = numărul comenzii (de pildă `SCN-000004`) | | |
| Rândul „Personalizare până la” | „Personalizare până la” | „Personalise until” | valoarea = data din `personalize_deadline` scrisă în format scurt al limbii, sau „nestabilit” / „not set” | | |
| Rândul „Check-in” | „Check-in” | „Check-in” | insignă: „făcut” (ton succes) dacă `checkin_done` e adevărat, altfel „nefăcut” (ton avertisment); EN „done” / „not done” | | |
| Rândul „Termen de check-in” | „Termen de check-in” | „Check-in deadline” | data din `checkin_deadline` sau „nestabilit” / „not set” | | |
| Rândul „Taxa de check-in” | „Taxa de check-in” | „Check-in fee” | suma din `checkin_fee_amount` (în bani) formatată ca RON în limba paginii, de pildă „75,00 RON” | | |
| Notă | „Date de test: bilet sintetic, fără valoare.” | „Test data: a synthetic ticket with no value.” | sub rânduri, text de corp | | |

Formatele: datele se scriu cu formatul scurt al limbii (funcția comună de dată a modulului 20, „showDateIn”: RO „12 iul. 2027” sau echivalentul pe care îl produce acea funcție; se copiază de acolo), sumele cu formatul comun de RON al aceluiași modul. Acest modul nu redefinește formatele.

**Cardul „Plata în rate” (rândul 7)** apare doar când comenzii biletului îi corespunde un plan de rate. Logica de plată e a modulului 24; aici e ce se vede (e2e „Plătește rata”, 7.14):

| Element | Text RO | Text EN | Detalii |
|---|---|---|---|
| Titlu (h2, `id` = `rate`; cardul are `aria-labelledby` = `rate`) | „Plata în rate” | „Payment in instalments” | |
| Rezumat | „Ai plătit {paid} din {count} rate. Totalul comenzii este {total}.” | „You have paid {paid} of {count} instalments. The order total is {total}.” | `paid` = rate plătite, `count` = numărul de rate, `total` = totalul planului în RON |
| Sume | „Plătit: {paid}. Rămas de plătit: {left}.” | „Paid: {paid}. Left to pay: {left}.” | `data-testid` = `plan-sums` |
| Următoarea rată | „Următoarea rată: {amount}, scadentă pe {due}{overdue}.” cu `overdue` = „ (restantă)” dacă rata e restantă, altfel gol | „Next instalment: {amount}, due on {due}{overdue}.” cu „ (overdue)” | întâia rată care nu e plătită |
| Plan complet | „Planul este plătit integral.” | „The plan is paid in full.” | în locul rândului „Următoarea rată” când nu mai e nicio rată de plătit |
| Buton | „Plătește rata” (în curs: „Se plătește…”) | „Pay the instalment” („Paying…”) | apare doar dacă mai e o rată de plătit ȘI sesiunea poate plăti (deținătorul biletului: cumpărătorul sau proprietarul); lățime întreagă, secundar; `data-testid` = `pay-installment` |
| Notă sub buton | „Plată simulată, nu se încasează nimic. Așa vei plăti rata și într-un magazin real, dar aici nu există card și nu se face nicio plată reală.” | „Simulated payment, nothing is charged. A real shop would take the instalment the same way, but here there is no card and no real payment.” | împreună cu butonul |
| Dacă nu poate plăti | „Rata o plătește cumpărătorul biletului.” | „The buyer of the ticket pays the instalment.” | apare când mai e o rată, dar sesiunea nu e a deținătorului |
| Confirmare | „Rata {n} este plătită (simulat). Plătit: {paid}. Rămas: {left}.” sau, la ultima rată, „Rata {n} este plătită (simulat). Planul este plătit integral.” | „Instalment {n} is paid (simulated). Paid: {paid}. Left: {left}.” / „Instalment {n} is paid (simulated). The plan is paid in full.” | `role=status`, ton succes, `data-testid` = `installment-paid`; rămâne după ce butonul a dispărut |
| Eroare | textul erorii serverului, tradus în limba paginii | | `role=alert`, ton eroare |

Starea paginii biletului:

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină |
| Normal | cum e descris mai sus |
| Bilet inexistent sau al altcuiva | pagina „nu există” a aplicației (titlul „Pagina nu există” / „Page not found”, `data-testid` = `not-found`, [03](03-cadru-limba-tur.md)); nu se dă nicio informație despre existența biletului |
| Gol | nu există stare goală: biletul există sau pagina e „nu există” |
| Eroare | o eroare la scrierea intenției de „reglare a clipului de mesaj” (blocul 6) nu trebuie să ascundă biletul (BIL-02) |
| Fără drept la poartă | 403 de la poartă pentru organizator, artist, echipă, post |
| Telefon (<768 px) | o coloană; fără derulare pe orizontală nici înainte, nici după ce asistentul răspunde |

### 3.2 `/bilet/<cod>/locatie` „Locația mea”

Scop: cumpărătorul alege dacă îi pornește locația și dacă primește oferte, apoi își vede harta, cozile, prietenii și aglomerația. Pagina e a deținătorului: nu o deschide nimeni altcineva.

Ordinea verticală (o singură coloană, spațiu de 1 rem):

1. **Firimitura**: `nav` cu `aria-label` „Pagina” / „Page”, cu o legătură „‹ Biletul meu” / „‹ My ticket” spre `/bilet/<cod>`.
2. Bannerul de anunțuri ([21](21-siguranta-publicului.md)/[14](14-acreditari-poarta-teren.md)), același ca la 3.1 rândul 1.
3. **Pagina participantului** (`data-testid` = `participant-page`): antet, file, conținutul filei alese.

**Antetul**

| Element | Text RO | Text EN | Detalii |
|---|---|---|---|
| Supratitlu | „Locația mea” | „My location” | |
| Titlu (h1) | „Festivalul, pe harta ta” | „The festival, on your map” | |
| Insignă de avertisment | „Date simulate” | „Simulated data” | mereu vizibilă |
| Ceas | „ora simulată {clock}” | „simulated time {clock}” | `clock` = ora ceasului de control în format `HH:MM` (ceasul demo din [08](08-event-control.md), nu ora reală), rotunjită la minut |
| Stare conexiune | „se actualizează” (ton succes) / „conexiune întreruptă” (ton eroare) | „updating” / „connection lost” | `aria-live=polite`; „conexiune întreruptă” după un sondaj care a eșuat, revine la „se actualizează” după primul sondaj reușit |

**Filele** (listă de file, `role=tablist`, `aria-label` = „Locația mea” / „My location”; stilul „derulabil” pe telefon):

| Fila (id) | Etichetă RO | Etichetă EN |
|---|---|---|
| `harta` | „Hartă” | „Map” |
| `baruri` | „Baruri” | „Bars” |
| `prieteni` | „Prieteni” | „Friends” |
| `aglomeratie` | „Aglomerație” | „Crowd” |
| `acord` | „Acorduri” | „Consent” |

Fila inițială: „Hartă” dacă locația e pornită la încărcare, altfel „Acorduri”. Tastatură: doar fila aleasă are `tabindex` 0; săgețile stânga și dreapta aleg vecina și mută focusul, `Home` și `End` merg la capete (circular la săgeți), `aria-selected` urmează alegerea.

**Eroare comună** (deasupra conținutului filei, `role=alert`, ton eroare): apare după o acțiune care a eșuat; textul este prima eroare primită (tradusă, 5.1 BIL-44) sau „Nu s-a putut face.” / „That could not be done.” când nu e text. Rămâne până la următoarea acțiune.

#### 3.2.1 Fila „Acorduri” (`acord`)

Două carduri de acord, în ordinea: locația, ofertele; apoi nota; apoi, doar cu locația pornită, cardul de probă pentru demo.

**Card de acord** (`data-testid` = `consent-locatie` și `consent-oferte`; `aria-labelledby` către titlu):

| Element | Locația | Ofertele | Detalii |
|---|---|---|---|
| Titlu (h2) | „Locația mea în festival” / „My location at the festival” | „Oferte pe baza locației” / „Offers based on location” | |
| Primul paragraf (vizibil mereu) | „Dacă accepți, aflăm unde ești doar cât ești în perimetrul festivalului: festivalul propriu-zis, campingul, cele două parcări, stația de autocare și zona de lăsare a pasagerilor. Nu colectăm nimic după gard.” / „If you agree, we learn where you are only while you are inside the festival perimeter: the festival itself, the camping, the two car parks, the coach station and the passenger drop-off area. We collect nothing beyond the fence.” | „Acesta este un acord separat de cel pentru locație. Dacă accepți, îți putem arăta oferte și sugestii de lângă tine, de exemplu un bar fără coadă.” / „This consent is separate from the one for location. If you agree, we can show you offers and suggestions near you, for example a bar with no queue.” | |
| Restul textului, pliat în „Tot textul acordului” / „The full consent text” (element `details`; la deschidere arată paragrafele rămase) | 3 paragrafe, mai jos | 1 paragraf, mai jos | |
| Starea | „Acum: **pornit**” / „Now: **on**” sau „Acum: **oprit**” / „Now: **off**” | la fel | `data-testid` = `consent-state` |
| Indiciu (doar la oferte și doar când locația e oprită) | | „Ofertele merg doar cât ai și locația pornită.” / „Offers work only while your location is on too.” | |
| Două butoane egale (grup cu `aria-label` „Alegerea pentru {titlul}” / „Your choice for {title}”) | „Da, pornesc locația” / „Yes, turn location on” și „Nu, mulțumesc” / „No, thanks” | „Da, vreau oferte” / „Yes, I want offers” și „Nu, mulțumesc” / „No, thanks” | grilă de două coloane egale, aceeași mărime și același stil (secundar); `aria-pressed` este adevărat pe „Da” când acordul e pornit, pe „Nu” când e oprit; butonul în vigoare are o bifă „✓” înaintea textului și chenar mai închis, nu culoarea de brand (ca starea curentă să nu pară cea recomandată); amândouă dezactivate cât timp o acțiune e în curs |

Paragrafele pliate ale locației (verbatim RO / EN):
1. „La ce folosește: harta mea, cât de aglomerate sunt barurile, toaletele și punctele de top-up, și prietenii care au acceptat și ei.” / „What it is for: my map, how busy the bars, toilets and top-up points are, and the friends who agreed too.”
2. „Organizatorii văd zone și numere de oameni, nu persoane. O zonă cu mai puțin de 20 de oameni nu li se arată.” / „The organisers see areas and numbers of people, not persons. An area with fewer than 20 people is not shown to them.”
3. „Dacă alegi Nu, brățara, încărcarea ei și biletele merg la fel. Poți schimba alegerea oricând, aici.” / „If you choose No, your wristband, its top-up and your tickets work the same. You can change your choice at any time, here.”

Paragraful pliat al ofertelor: „Merge doar cât ai și locația pornită. Dacă alegi Nu, nu pierzi nimic din restul funcțiilor. Poți retrage acordul oricând.” / „It works only while your location is on too. If you choose No, you lose nothing of the other features. You can withdraw it at any time.”

Acțiuni: „Da” trimite `scena_locSetConsent` cu `kind` = „locatie” sau „oferte” și `on` = adevărat; „Nu” cu `on` = fals; după răspuns se reîncarcă imediat vederea (sondaj la cerere). Apăsarea pe butonul deja în vigoare este permisă și nu schimbă nimic (nu scrie în jurnal).

**Nota** (`data-testid` = `consent-note`, text mic): „Textele de acord sunt text de demo, neverificat juridic. Brățara, încărcarea ei și biletele merg la fel, oricare ar fi alegerea ta.” / „The consent texts are demo text, not checked by a lawyer. Your wristband, its top-up and your tickets work the same whatever you choose.” Propoziția trebuie să conțină exact fragmentul „text de demo, neverificat juridic” (constanta notei de demo, 5.1 BIL-27) și, în engleză, fragmentul „demo text”.

**Cardul „Probă pentru demo”**, doar când locația e pornită: titlu (h2) „Probă pentru demo” / „A try for the demo”; sub el „Ca să vezi ce se întâmplă când ieși din perimetru, fără să ieși de-adevăratelea.” / „To see what happens when you leave the perimeter, without really leaving.”; un buton secundar cu textul „Simulează că am ieșit pe poartă” / „Simulate that I went out through the gate” când starea mea nu e „în afara perimetrului”, respectiv „Simulează că am intrat înapoi” / „Simulate that I came back in” când e. Click trimite `scena_locSimOutside` cu `outside` = adevărat în primul caz și fals în al doilea.

#### 3.2.2 Starea „Locația e oprită” (pe filele Hartă, Baruri, Prieteni, Aglomerație când locația nu e pornită)

Card (`data-testid` = `locked`): titlu (h2) „Locația e oprită” / „Location is off”; paragraful „Fără acord nu pierzi nimic din brățară, din încărcare sau din bilet. Pierzi doar acestea:” / „Without consent you lose nothing of your wristband, top-up or ticket. You lose only these:”; lista cu buline (în ordine):

1. „Harta mea, cu locul în care ești în festival, în camping și în parcări.” / „My map, with where you are in the festival, the camping and the car parks.”
2. „Cât de plin și cât de lung e la bare, la toalete și la punctele de top-up, cu timpul de așteptare estimat.” / „How full and how long the queues are at the bars, toilets and top-up points, with the estimated wait.”
3. „Prietenii: îi vezi pe hartă pe cei care te-au adăugat și ei și au locația pornită.” / „Friends: you see on the map those who added you too and have their location on.”
4. „Harta aglomerației, cu zonele mai pline și mai libere.” / „The crowd map, with the fuller and the emptier areas.”

Dedesubt, butonul mare, pe toată lățimea, „Pornește locația” / „Turn location on”: click trimite acordul „locatie” = da și duce imediat la fila „Hartă”. Cât timp răspunsul întârzie, fila „Hartă” arată încă acest card.

#### 3.2.3 Fila „Hartă” (`harta`), cu locația pornită

De sus în jos:
- Dacă starea mea e „în afara perimetrului”: card (`data-testid` = `outside-note`) cu titlul „Ești în afara perimetrului” / „You are outside the perimeter” și textul „Ești în afara perimetrului festivalului. Aici nu colectăm locația ta și nu o arătăm nimănui. Când intri din nou, harta revine singură.” / „You are outside the festival perimeter. Here we do not collect your location and we show it to nobody. When you come back in, the map returns by itself.”
- Altfel: rândul „Ești în: **<zona>**” / „You are in: **<zone>**” (`data-testid` = `where-am-i`), unde zona e numele celei mai mici zone numite care conține punctul (sector, camping, parcare, stația de autocare, drop-off), sau „Festival, între sectoare” / „Festival, between sectors” când punctul e în perimetrul festivalului dar în niciun sector.
- Harta participantului (3.2.7) cu poziția mea (dacă e în perimetru) și prietenii vizibili, cu `aria-label` „Harta mea: perimetrul festivalului, cu locul tău” / „My map: the festival perimeter, with your place”.
- Textul mic „Perimetrul: festivalul, campingul, cele două parcări, stația de autocare și zona de lăsare a pasagerilor. În afara lui nu colectăm locația.” / „The perimeter: the festival, the camping, the two car parks, the coach station and the passenger drop-off area. Outside it we do not collect location.”
- Dacă ofertele sunt pornite (ambele acorduri): card (`data-testid` = `offers`) cu titlul „Pentru tine, acum” / „For you, now” și lista ofertelor (5.7). Altfel textul „Ofertele de lângă tine sunt oprite. Le pornești la „Acorduri”.” / „Offers near you are off. You turn them on under "Consent".”

#### 3.2.4 Fila „Baruri” (`baruri`)

Text mic deasupra: „Estimări simulate din plățile pe minut și din oamenii din jurul fiecărui loc. Nu se uită la poziția nimănui.” / „Simulated estimates from the payments per minute and the people around each place. Nobody's position is looked at.” Apoi trei secțiuni, în ordinea baruri, toalete, top-up, fiecare cu titlu (h3) „Baruri” / „Bars”, „Toalete” / „Toilets”, „Puncte de top-up” / „Top-up points”; o secțiune fără niciun loc nu se desenează deloc. În fiecare secțiune cel mult 8 rânduri (`data-testid` = `queue-row`), sortate așa: dacă am poziție, după distanța dreaptă de la mine la loc (cel mai apropiat primul); dacă nu am (ies din perimetru), după timpul de așteptare crescător; la egalitate, după nume (ordine românească, numerele ca numere: „Bar 2” înaintea lui „Bar 10”). Dacă am poziție, primul rând al fiecărei secțiuni poartă mica etichetă „cel mai aproape” / „nearest” după nume.

Rândul unui loc:
- Linia de sus: numele (în RO cum e în date; în EN numele comune ale perimetrului sunt traduse, restul trec prin glosarul comun al consolei) și o insignă: „indisponibil” / „out of order” (ton eroare) dacă blocul e scos din funcțiune; altfel „fără coadă” / „no queue” (ton succes) când așteptarea rotunjită e 0 sau mai mică; altfel „cam {n} min” / „about {n} min” cu tonul eroare de la 8 minute în sus, avertisment de la 4 până la 7, succes sub 4.
- O bară subțire de umplere, lățime = umplerea ×100 %, cel puțin 2 %, culoarea după scara de căldură (3.2.8), decorativă.
- Linia de jos (text mic): pentru un loc indisponibil „Blocul e scos din funcțiune acum.” / „This block is out of order now.”; altfel „{queue} la coadă · {umplere} · {rate} {unitate} pe minut” / „{queue} in the queue · {fullness} · {rate} {unit} a minute”, unde `umplere` e „plin” / „full” de la umplere 0,75, „destul de ocupat” / „fairly busy” de la 0,4 până sub 0,75, „liber” / „free” sub 0,4; `unitate` e „vizite” / „visits” pentru toalete și „plăți” / „payments” pentru baruri și top-up. `rate` e numărul pe minut cu o zecimală, scris cu punct zecimal în ambele limbi.

#### 3.2.5 Fila „Prieteni” (`prieteni`)

1. Card cu: „Codul tău pentru prieteni:” / „Your code for friends:”; codul în font monospațiu mare cu spațiere (`data-testid` = `my-code`) sau, dacă încă nu există, „se creează la prima alegere” / „it is made at your first choice”; sub el „Îl vezi pe hartă pe un prieten doar dacă v-ați adăugat unul pe altul și amândoi aveți locația pornită.” / „You see a friend on the map only if you added each other and both of you have location on.”
2. Formular „Adaugă un prieten cu codul lui” / „Add a friend with their code” (`label` legat de câmpul cu `id` = `cod-prieten`): câmp text monospațiu, `maxlength` 12, fără completare automată și fără corectură ortografică, text-indicator „ABC123”, tot ce se scrie se face literă mare pe loc; buton „Adaugă” / „Add” (activ doar dacă nu e o acțiune în curs și câmpul tăiat de spații nu e gol). Trimiterea (click sau Enter) apelează `scena_locAddFriend`; rezultatul (mesajul de succes sau prima eroare) apare dedesubt ca notă (`role=status`, text mic), iar câmpul se golește. O eroare apare și în alerta comună de sus.
3. Rând mic: „Coduri de demo, pentru prieteni simulați:” / „Demo codes, for simulated friends:” urmat de trei butoane-text în monospațiu: „DEMOAN (Ana)”, „DEMOTU (Tudor)”, „DEMOIR (Irina)”; click pune codul în câmp (nu trimite).
4. Secțiunea „Adăugați de tine” / „Added by you” (h3; `aria-label` „Prieteni adăugați” / „Added friends”): dacă nu e nimeni „Încă nu ai adăugat pe nimeni.” / „You have not added anyone yet.”; altfel o listă, un rând pentru fiecare cod adăugat, în ordinea adăugării: codul în monospațiu, apoi, doar dacă prietenul se vede, „· <eticheta>” (de pildă „· Ana (simulat)” / „· Ana (simulated)” sau „· Prieten K7M2PQ” / „· Friend K7M2PQ”), apoi la dreapta o insignă „îl vezi” / „visible” (succes) sau „în așteptare” / „waiting” (neutru) și un buton-text „scoate” / „remove” (dezactivat cât o acțiune e în curs) care apelează `scena_locRemoveFriend`.

#### 3.2.6 Fila „Aglomerație” (`aglomeratie`)

Harta participantului cu stratul de celule și poziția mea (fără prieteni), `aria-label` „Aglomerația din festival, pe celule” / „The crowd at the festival, by cells”; dedesubt o legendă (decorativă, `aria-hidden`): „mai liber” / „emptier”, o bară cu degrade de la culoarea 0 la 0,5 la 1 a scării de căldură, „mai plin” / „fuller”; dedesubt textul mic „Se văd doar zonele cu cel puțin 20 de oameni cu locația pornită. Numere simulate, nimeni nu poate fi recunoscut.” / „Only areas with at least 20 people with location on are shown. Simulated numbers, nobody can be recognised.” Când nu e nicio celulă de cel puțin 20, harta apare fără celule, fără mesaj separat.

#### 3.2.7 Harta participantului (desen)

Un desen vectorial (`role=img`, `data-testid` = `participant-map`), lățime 100 %, înălțime automată, colțuri rotunjite, chenar fin, umbră ușoară. Caseta de vedere este caseta minimă a zonelor perimetrului mărită cu 3 unități pe fiecare latură. Se desenează în această ordine (cele de mai târziu peste cele de dinainte):

1. **Zonele**: pentru fiecare zonă a perimetrului (cele 6) și fiecare sector. Sector: umplere culoarea de brand la 8 % opacitate, contur culoarea „ink-3” la 45 %, grosime 0,25, linie întreruptă „1 1”. Zona „zona:perimetru”: umplere culoarea de fundal „canvas” opacitate 1, contur brand grosime 0,45. Celelalte zone ale perimetrului (camping, parcări, stație, drop-off): umplere culoarea de avertisment la 12 %, contur brand grosime 0,45.
2. **Celulele aglomerației** (doar pe fila Aglomerație): pentru fiecare celulă un pătrat cu latura 4 centrat pe (x, z); `k` = n împărțit la cel mai mare n dintre celulele arătate (cel puțin 1); culoarea = scara de căldură la `k`; opacitatea = 0,35 plus 0,5 ori `k`.
3. **Numele zonelor** care nu sunt sectoare și nu sunt perimetrul: text centrat orizontal pe zonă; dacă suprafața casetei zonei e sub 150 de unități pătrate (zone mici) textul stă sub zonă (la z maxim plus 3,2) cu corp 2,6, altfel în mijlocul zonei cu corp 3,4; text de culoarea „ink-2” cu contur de culoarea suprafeței (grosime 0,5) ca să se citească.
4. **Locurile terenului**: pentru fiecare scenă un dreptunghi rotunjit de 6 pe 3,2 unități centrat pe punct, cu conturul brand (0,4), și dedesubt (la z plus 5,2) numele scenei cu corp 2,8; pentru fiecare poartă un cerc de rază 1,6 cu conturul de avertisment (0,4), fără nume.
5. **Prietenii vizibili**: cerc de rază 1,9 de culoarea „ok” cu contur de culoarea suprafeței (0,6) și deasupra (la z minus 3) eticheta, corp 3, culoarea „ok-ink”.
6. **Eu**: cerc exterior de rază 4,2, culoarea „scarlet” la 20 %; cerc interior de rază 2,2 plin „scarlet”, contur 0,7; deasupra (la z minus 4,8) eticheta „Eu” / „Me”, corp 3,2, îngroșat. Grupul are `data-testid` = `me-dot`. Se desenează doar când am poziție.

Harta nu trebuie să conțină nimic despre personal, posturi, departamente sau titulari (testul 7.12).

#### 3.2.8 Scara de căldură

Trei opriri de culoare, cu interpolare liniară pe canale și rotunjire: 0 = (64, 92, 255) violet-albastru, 0,5 = (255, 46, 160) magenta, 1 = (255, 214, 0) galben. Valoarea se limitează la 0 până la 1 (o valoare nefinită se citește 0). La 0 culoarea este exact (64, 92, 255), la 1 și peste 1 exact (255, 214, 0). Culoarea se scrie ca „rgb(r g b)”.

#### 3.2.9 Stările paginii de locație

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină; după randarea pe server, vederea inițială e deja în pagină |
| Locația oprită, fără înregistrare | fila „Acorduri” alese; codul de prieten „se creează la prima alegere”; nu există înregistrare în magazie (citirea nu scrie) |
| Locația pornită, în perimetru | cum sunt descrise filele |
| Locația pornită, ieșit pe poartă (simulat) | cardul „Ești în afara perimetrului”; la „Baruri” rândurile sunt sortate după așteptare; hartă fără punctul „Eu” |
| Sondaj eșuat | „conexiune întreruptă”; ultima vedere rămâne pe ecran |
| Fără drept | pagina „nu există” (organizator sau bilet străin); 403 de la poartă pentru artist, echipă, post |
| Telefon (<768 px) | o coloană, filele derulabile pe orizontală în interiorul lor, butoanele de acord rămân pe două coloane egale |

## 4. Date

Entitățile partajate (bilet, comandă, plan de rate, jurnal) sunt în [../04-date.md](../04-date.md) și în [02](02-magazie-date.md). Colecția acestui modul este `locatie` (cheia: adresa cumpărătorului, cu litere mici și fără spații la capete).

### 4.1 Colecția `locatie` (o înregistrare pe cumpărător)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `email` | text | da | adresa cumpărătorului, normalizată (litere mici, tăiată); și cheia | `ioana.vasilescu@example.test` |
| `code` | text de 6 caractere | da | codul pe care îl dă prietenilor; generat o singură dată, unic între toate înregistrările și diferit de cele trei coduri de demo | `K7M2PQ` |
| `locatie` | acord (4.2) | da | acordul de locație | |
| `oferte` | acord (4.2) | da | acordul de oferte | |
| `friends` | listă de coduri de 6 caractere | da | codurile adăugate de acest participant, în ordinea adăugării, fără dubluri, cel mult 20 | `["DEMOAN","K7M2PQ"]` |
| `demo_outside` | adevărat/fals | da | comutatorul de demo „am ieșit pe poartă”; nu e un acord | fals |
| `updated_at` | moment ISO | da | ultima scriere în înregistrare | `2026-07-09T21:00:00.000Z` |

### 4.2 Un acord (încorporat în înregistrare)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `on` | adevărat/fals | da | singurul lucru pe care îl citește restul aplicației | adevărat |
| `given_at` | moment ISO sau nul | da | ultima dată când a fost dat; nul dacă niciodată | `2026-07-09T20:00:00.000Z` |
| `withdrawn_at` | moment ISO sau nul | da | ultima dată când a fost retras; nul dacă niciodată | `2026-07-09T20:05:00.000Z` |

Un acord nou (înainte de prima alegere) este oprit cu ambele momente nule.

### 4.3 Ce se păstrează și ce nu (răspuns la „ce se stochează”)

Se păstrează: adresa cumpărătorului (cheie, deja cunoscută din comandă), codul de prieten, codurile adăugate, cele două acorduri cu momentele lor, comutatorul de demo, `updated_at` și, în jurnalul comun, câte o linie la fiecare schimbare de acord (4.6). **Nu se păstrează**: nicio poziție, niciun traseu, niciun loc, nicio listă de persoane într-o zonă, niciun răspuns al organizatorului. Pozițiile se calculează la cerere din ceasul simulat și din codul de prieten (5.5) și se pierd imediat după ce s-au arătat.

### 4.4 Datele citite din alte module

| Colecție sau sursă | Folosit pentru | Modul |
|---|---|---|
| `tickets` (bilet: `barcode`, `name`, `order_increment_id`, `customer_email`, `personalize_deadline`, `checkin_done`, `checkin_deadline`, `checkin_fee_amount`) | pagina biletului; deținătorul biletului | [24](24-magazin-cos-plata.md), [02](02-magazie-date.md) secțiunea 4.3 |
| `installment_plans` (plan pe comandă) | cardul „Plata în rate” | [24](24-magazin-cos-plata.md) |
| Zonele terenului (`zona:perimetru`, `zona:camping`, `zona:parcare-mare`, `zona:parcare-mica`, `zona:autobuze`, `zona:drop-off` și cele patru sectoare) | perimetrul, harta, numele zonei | [06](06-structura-decizii.md) secțiunea 4.5.7 |
| Punctele de lucru de tip scenă, poartă, sector, bar, bloc sanitar | harta participantului, cozile | [06](06-structura-decizii.md) secțiunea 4.5.5 |
| Decorul „top-up” (5 puncte, doar pe dispunerea Beach) | cozile de top-up | [06](06-structura-decizii.md) secțiunea 4.3.2 și 4.5.6 |
| Telemetria și ceasul de control | oamenii pe sector, la porți, pe scene, starea blocurilor sanitare, oamenii din incintă | [08](08-event-control.md) |
| Jurnalul de evenimente (doar scriere) | liniile de acord | [02](02-magazie-date.md) secțiunea 4.5 |

### 4.5 Datele demo exacte

**Momentele folosite de teste.** Ziua de festival de test este joi, 9 iulie 2026, cu câmpurile UTC citite ca ceas de perete; „la 22:00” înseamnă 2026-07-09T22:00:00Z; ore peste 24 sunt noaptea următoare (24:30 = 10 iulie 00:30, 27:00 = 10 iulie 03:00, tot ziua de festival 9 iulie, fiindcă ziua de festival se schimbă la 06:00). Minutul de festival al unui moment este numărul de minute de la miezul nopții care începe ziua de festival (de la 360 la 1800); la 22:00 este 1320, la 27:00 este 1620. Magazia semănată la 2026-11-26T12:00:00Z ([04](04-start-reset.md), [02](02-magazie-date.md) secțiunea 4.12), dispunerea implicită „Beach, Please! · NIBIRU, Costinești”.

| Momente de test | Folosite la |
|---|---|
| 14:30, 16:00, 18:30, 21:00, 22:30, 24:30, 27:00 | simularea pe celule (toate), pozițiile |
| 18:30 până la 27:00 (ultimele cinci) | legătura cotă și oameni din incintă |
| 20:00, 20:01, 20:02, 20:05 | acordul și jurnalul |
| 21:00 | fără acord, ieșire din perimetru, citirea nu scrie |
| 22:00 | cozile, organizatorul, prietenii, accesul |

**Adrese de test.** Unitare: `a@example.test` până la `h@example.test`, `p0@example.test` până la `p11@example.test`, `nou@example.test`. De acces: cumpărătorii `ana.client@example.test`, `bob.client@example.test`, `cara.client@example.test` (fiecare cu un bilet BEACHPLEASE_2027_GA, fără cupon, cumpărat la 2026-11-26T12:00:00Z; ceasul de test al răspunsurilor GraphQL este 22:00 al zilei de test). Biletul de demo al ghidului: cumpărătorul `ioana.vasilescu@example.test` ([02](02-magazie-date.md), [04](04-start-reset.md)); `/demo/bilet` ([03](03-cadru-limba-tur.md)) duce la primul său bilet.

**Prietenii simulați** (coduri rezervate; niciun cod real nu poate fi la fel):

| Cod | Nume | Locația pornită | Efect |
|---|---|---|---|
| `DEMOAN` | Ana | da | se vede pe hartă oricui o adaugă, când poziția ei e în perimetru |
| `DEMOTU` | Tudor | da | la fel |
| `DEMOIR` | Irina | nu | cine o adaugă nu vede nimic; în listă rămâne „în așteptare” |

Etichetele pe hartă: „Ana (simulat)” / „Ana (simulated)”, „Tudor (simulat)” / „Tudor (simulated)”.

**Perimetrul** (șase zone; conturile exacte în [06](06-structura-decizii.md) secțiunea 4.5.7): `zona:perimetru` (0,0) (100,0) (100,100) (0,100); `zona:camping` (7,-26) (50,-26) (50,-5) (7,-5); `zona:parcare-mare` (-70,-26) (-12,-26) (-12,-13) (-70,-13); `zona:parcare-mica` (-70,-8) (-52,-8) (-52,4) (-70,4); `zona:autobuze` (-24,-9) (-14,-9) (-14,-1) (-24,-1); `zona:drop-off` (-28,2) (-22,2) (-22,6) (-28,6). Heliportul `zona:heliport` (centrul (-38,-4)), drumurile, marea și golurile dintre zone NU sunt în perimetru. Puncte verificate de teste: înăuntru (50,50), (20,-10), (-40,-20), (-60,-2), (-19,-5), (-25,4); în afară (-38,-4), (-74,5; 40), (120,50), (20,-2), (-5,50), (101,50).

**Locurile cu coadă pe dispunerea Beach** (nume afișate și poziții; sursa: [06](06-structura-decizii.md) secțiunea 4.5.5 și 4.5.6): baruri: „Bar VIP” (14,55), „Bar 2” (36,40), „Bar 3” (48,72), „Bar 4” (64,77), „Bar 5” (39,13), „Bar 6” (72,15), „Bar 7” (89,39), „Coffee / Bar” (47,44); blocuri sanitare „Bloc sanitar 1” până la „Bloc sanitar 8”: (5,20), (73,12), (4,56), (66,72), (30,50), (86,40), (48,90), (90,70); puncte de top-up „Top-up 1” până la „Top-up 5”: (16,4), (73,17), (48,59), (88,67), (92,36). Total: 21 de locuri cu coadă (8 + 8 + 5). Testul cere „mai mult de 8”.

**Constantele modulului.**

| Constantă | Valoare |
|---|---|
| Latura celulei | 4 unități |
| Pragul minim al unei celule arătate | 20 de oameni |
| Cota locației active | de la 0,35 la 0,55 (5.3) |
| Durata unui interval de poziție | 10 minute |
| Ponderea intervalelor „ieșit prin gard” | 0,05 |
| Cel mult prieteni adăugați | 20 |
| Perioada sondajului paginii | 5000 ms |
| Alfabetul codului de prieten | `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (31 de caractere: fără I, L, O, 0, 1) |

### 4.6 Forma înregistrărilor scrise

**Linia de jurnal la o schimbare de acord** (jurnalul comun, [02](02-magazie-date.md) secțiunea 4.5):

| Câmp | Valoare |
|---|---|
| `type` | `locatie.acord_dat` când acordul trece din oprit în pornit; `locatie.acord_retras` când trece din pornit în oprit |
| `actor` | `participant:<codul de prieten al persoanei>` (niciodată adresa) |
| `subject` | `locatie:<codul de prieten>` |
| `data` | obiect cu o singură cheie: `kind` = `locatie` sau `oferte` |
| `synthetic` | adevărat |
| `at` | momentul acțiunii |

Exemplu: `{type: locatie.acord_dat, actor: participant:K7M2PQ, subject: locatie:K7M2PQ, data: {kind: locatie}}`. Linia nu trebuie să conțină adresa, nicio poziție și nicio altă cheie în `data`. Un „Nu” dat când acordul era deja oprit și un „Da” dat când era deja pornit NU scriu nicio linie.

**Răspunsul `scena_locMe`** (vederea participantului, un singur obiect JSON; câmpurile exacte):

| Câmp | Sens |
|---|---|
| `at` | momentul vederii (ISO) |
| `clock` | ora ceasului de control, `HH:MM` |
| `simulated` | mereu adevărat |
| `note` | „text de demo, neverificat juridic” |
| `consents` | două elemente, în ordinea `locatie`, `oferte`; fiecare: `kind`, `state` (`on`, `given_at`, `withdrawn_at`), `title`, `body` (lista paragrafelor românești), `yes`, `no` |
| `active` | adevărat dacă locația e pornită |
| `offers_on` | adevărat dacă ambele acorduri sunt pornite |
| `code` | codul de prieten sau nul când nu există încă înregistrare |
| `me` | `status` (`oprit`, `in_perimetru` sau `in_afara`), `x`, `z`, `zone` (nume sau nul), `message` (text sau nul) |
| `friends` | prietenii vizibili: `label`, `simulated`, `x`, `z` |
| `added` | toate codurile adăugate: `code`, `visible` |
| `demo_friend_codes` | `["DEMOAN","DEMOTU","DEMOIR"]` |
| `heat` | celulele arătate: `x`, `z`, `n` (gol când locația e oprită) |
| `queues` | locurile cu coadă (5.6; gol când locația e oprită) |
| `offers` | textele ofertelor (gol când nu sunt pornite ambele acorduri) |
| `ground` | `bounds` (patru numere), `zones` (`id`, `name`, `type`, `polygon`), `places` (`id`, `kind` scena sau poarta, `name`, `x`, `z`) |
| `lost` | lista celor patru texte „ce pierzi fără acord” (3.2.2) |

**Răspunsul organizatorului `scena_locOverview`**: cele 11 chei ale secțiunii 5.8 și nimic altceva.

**Răspunsul unei mutații de locație**: `ok` (adevărat/fals), `message` (text sau nul), `user_errors` (listă de `{code, message}`).

## 5. Reguli

### 5.1 Reguli numerotate

**BIL-01.** **Cine vede pagina biletului.** Pagina `/bilet/<cod>` se arată doar dacă regula de vedere a paginii „bilet” ([01](01-poarta-roluri-qr.md), POA-23) o permite: proprietarul cu parolă, organizatorul (regula de vedere îl lasă, dar poarta îl oprește mai devreme, de aceea nu ajunge niciodată aici) sau clientul care deține biletul (adresa din sesiunea lui este adresa de pe bilet, comparată cu litere mici și fără spații la capete). Altfel pagina este „nu există” (pagina `not-found`), nu un mesaj de refuz.

**BIL-02.** **Ordinea la încărcarea paginii biletului.** Trebuie să se facă, în ordine: (1) se decodifică procentual `<cod>`; (2) se încearcă „reglarea” mesajului artistului pentru acest bilet (modulul 35) și orice eroare a acestei încercări se ignoră: o magazie care nu poate fi scrisă acum nu trebuie să ascundă biletul; (3) se citește magazia; (4) se aplică regula de vedere (BIL-01); (5) se caută biletul, iar dacă nu există pagina e „nu există”; (6) se citește planul de rate al comenzii, înștiințările necitite ale biletului (fără cele de incident), oferta de alegere după incident și alegerea deja făcută; (7) se desenează QR-ul; (8) se desenează pagina.

**BIL-03.** **Ce conține codul QR.** QR-ul trebuie să conțină exact codul de bare al biletului, ca text, nimic altceva (nu o adresă, nu o semnătură): poarta caută biletul după același cod, deci a scana QR-ul și a scrie codul de mână sunt aceeași intrare. Desenul este SVG produs pe server, cu margine de un modul, corecție de erori nivel M, module închise la culoarea `#04121a` pe fundal alb `#ffffff` (ca să se citească cu camera pe un proiector). Același desenator se folosește la `/qr` ([01](01-poarta-roluri-qr.md)). Pentru două coduri diferite desenul trebuie să fie diferit (testul 7.13 compară modulele desenate).

**BIL-04.** **Codul scris.** Sub QR stă codul de bare exact cum e în bilet (`ticket-code`), iar sub el indiciul „Arată codul la poartă. Poarta primește și codul scris de mână.”

**BIL-05.** **„Descarcă biletul” este simulat.** Butonul nu cheamă serverul și nu produce fișier; doar arată mesajul „Descărcare simulată. În demo nu se generează un fișier.”, care rămâne pe ecran.

**BIL-06.** **Starea biletului.** Cele cinci rânduri sunt, în ordine: Comanda, Personalizare până la, Check-in, Termen de check-in, Taxa de check-in. Un termen lipsă se scrie „nestabilit” / „not set”. Taxa se scrie din bani ca RON (75,00 RON pentru 7500 de bani). Insigna de check-in e „făcut” (succes) numai când `checkin_done` e adevărat.

**BIL-07.** **Ziua și brățara nu se afișează.** Pagina nu trebuie să afișeze `valid_day` sau soldul brățării. Ziua se vede doar în numele biletului când numele o conține (de pildă pentru biletele de o zi din catalog).

**BIL-08.** **Nota de date de test.** Sub rânduri apare mereu „Date de test: bilet sintetic, fără valoare.”

**BIL-09.** **Planul de rate.** Cardul apare numai când comenzii biletului îi corespunde un plan. „Următoarea rată” este prima rată (în ordinea numerelor) cu starea diferită de plătit; „(restantă)” se adaugă când starea ei e restantă. Butonul „Plătește rata” apare doar dacă mai e o rată și sesiunea e a deținătorului; fără drept apare „Rata o plătește cumpărătorul biletului.” După plata ultimei rate butonul dispare, apare „Planul este plătit integral.” și confirmarea rămâne. Logica plății este în [24](24-magazin-cos-plata.md): doar deținătorul poate plăti, nu se încasează nimic, rata plătită e prima rată neplătită, iar o eroare a serverului se arată în cardul de rate ca alertă.

**BIL-10.** **Legătura către locație.** Rândul „Locația mea în festival” trebuie să ducă la `/bilet/<cod>/locatie`, cu codul codificat pentru URL.

**BIL-11.** **Ordinea blocurilor.** Ordinea de la 3.1 este fixă: anunțuri, bara live, cardul de incident, înștiințările, cardul biletului, mesajul artistului, planul de rate, „Mai mult pentru tine” (locație, Frontrow, campanie), recomandări, „Întreabă”, legătura înapoi.

**BIL-12.** **Legătura „înapoi”.** Pentru proprietar: „Înapoi la lista de bilete de test” / „Back to the list of test tickets” spre `/bilete`. Pentru cumpărătorul care deține biletul: „Înapoi la comandă” / „Back to the order” spre `/comanda/<număr comandă>`. Pentru oricine altcineva nu apare nicio legătură.

**BIL-13.** **Pagina de locație e a deținătorului.** `/bilet/<cod>/locatie` trebuie să fie „nu există” pentru oricine nu deține biletul, inclusiv organizatorul, și pentru un cod care nu e un bilet. Proprietarul cu parolă o deschide (ca și cum ar fi cumpărătorul). Un cod de prieten nu e un bilet și nu deschide nimic.

**BIL-14.** **Vederea inițială și sondajul.** Pagina de locație primește vederea inițială calculată pe server la momentul cererii; apoi clientul cere aceeași vedere (`scena_locMe`) la fiecare 5000 ms și imediat după fiecare acțiune. Sondajul nu trebuie să ruleze cât fila browserului e ascunsă (se reprogramează fără cerere) și trebuie să ruleze imediat când fila redevine vizibilă. Un sondaj care primește nul, o eroare sau un obiect fără formă validă pune „conexiune întreruptă”, păstrează vederea veche și reprogramează; unul reușit pune „se actualizează”. Sondajul este o citire: nu scrie nimic (BIL-18).

**BIL-15.** **Două acorduri separate, egale.** Există exact două acorduri, `locatie` și `oferte`. Nu fac parte din termenii biletului. „Da” și „Nu” trebuie să fie două butoane de aceeași mărime și același stil; nici unul nu e împins; starea în vigoare e marcată cu bifă și chenar mai închis, nu cu culoarea de brand. Oricare se poate schimba oricând, imediat, fără confirmare.

**BIL-16.** **Starea de la început.** Fără înregistrare, ambele acorduri sunt oprite. Citirea vederii unui cumpărător fără înregistrare NU creează înregistrare. Înregistrarea (și codul de prieten) se creează la prima acțiune care o cere: prima alegere de acord (chiar și un „Nu”), prima adăugare de prieten sau prima apăsare a probei de demo.

**BIL-17.** **Retragerea locației retrage și ofertele.** La `locatie` = oprit se oprește și `oferte` în aceeași operație; ofertele pornite când locația e oprită sunt permise (se salvează), dar nu produc nimic până nu e pornită și locația. Pentru oferte trebuie ambele acorduri (`offers_on`).

**BIL-18.** **Citirea nu scrie.** Vederea participantului, harta organizatorului și populația nu trebuie să schimbe nimic în magazie, nici pentru un cumpărător cu acord, nici pentru unul fără înregistrare (testul numără scrierile: zero).

**BIL-19.** **Jurnalul de acord.** Fiecare schimbare reală de acord scrie o linie (4.6), cu codul de prieten, niciodată adresa, nicio poziție. Când retragerea locației oprește și ofertele, se scriu două linii (întâi pentru `locatie`, apoi pentru `oferte`), dacă ofertele erau pornite. Fără schimbare, fără linie.

**BIL-20.** **Momentele acordului.** La pornire: `on` = adevărat, `given_at` = momentul, `withdrawn_at` rămâne cum era. La oprire: `on` = fals, `withdrawn_at` = momentul, `given_at` rămâne cum era. `updated_at` al înregistrării se pune la momentul schimbării.

**BIL-21.** **Tip de acord necunoscut.** Un `kind` care nu e `locatie` sau `oferte` se refuză cu codul `ACORD_NECUNOSCUT` și mesajul „Acordul acesta nu există.” fără să schimbe nimic.

**BIL-22.** **Codul de prieten.** Codul are 6 caractere din alfabetul de 31 de caractere și se generează determinist din adresa normalizată (5.4), cu o încercare nouă dacă a fost luat de altcineva sau e unul din cele trei coduri de demo. Odată dat, nu se mai schimbă.

**BIL-23.** **Normalizarea și forma unui cod introdus.** Textul introdus se taie la capete, se face literă mare și i se scot toate spațiile. Forma validă: exact 6 caractere, fiecare literă mare A până la Z sau cifră 0 până la 9. Un cod valid ca formă poate conține și I, L, O, 0, 1 (cele generate nu le conțin), ceea ce nu e o eroare.

**BIL-24.** **Adăugarea unui prieten, verificările în ordine.** (1) Forma: dacă nu e validă, eroarea `COD_INVALID`, „Codul are șase caractere, litere și cifre.”; (2) dacă e propriul cod: `COD_PROPRIU`, „Acesta e codul tău. Dă-l prietenilor.”; (3) dacă e deja în listă: succes, fără schimbare; (4) dacă lista are deja 20: `PREA_MULTI`, „Poți avea cel mult 20 de prieteni.”; (5) altfel se adaugă la sfârșit și se salvează. Înregistrarea participantului se creează dacă nu exista (BIL-16), chiar dacă adăugarea e refuzată la pasul 2 sau mai târziu.

**BIL-25.** **Răspunsul la adăugare nu spune nimic despre cod.** Pentru un cod care există, unul care nu există și unul care nu e încă acceptat răspunsul e același, cuvânt cu cuvânt: „Gata. Îl vezi pe hartă când și el te adaugă cu codul tău și are locația pornită.” Nu se spune niciodată al cui e un cod.

**BIL-26.** **Scoaterea unui prieten.** Codul se normalizează ca la BIL-23; dacă nu există înregistrare sau codul nu e în listă, răspunsul e succes fără schimbare (nu se creează înregistrare); altfel se scoate. Nu există eroare.

**BIL-27.** **Nota de demo.** Fiecare text de acord și pagina poartă nota „text de demo, neverificat juridic”; răspunsul vederii o are în câmpul `note`. Textele de buton: pentru fiecare acord „Da” începe cu „Da” și „Nu” începe cu „Nu” (testul 7.4).

**BIL-28.** **Cine vede un prieten real.** Un prieten real apare pe hartă doar dacă TOATE sunt adevărate: eu am locația pornită; prietenul are locația pornită; prietenul are codul meu în lista lui (v-ați adăugat reciproc); prietenul e în perimetru (nu e ieșit și nu e într-un interval „în afară”). Dacă oricare lipsește, prietenul nu se vede, fără nicio explicație despre el: în `added` apare cu `visible` = fals.

**BIL-29.** **Prietenii simulați.** `DEMOAN` și `DEMOTU` au locația pornită și se văd oricui i-a adăugat și are locația pornită, când poziția lor simulată e în perimetru; `DEMOIR` nu se vede niciodată. Un cod necunoscut (nici simulat, nici real) nu se vede. Etichetele: „Ana (simulat)”, „Tudor (simulat)”; un prieten real: „Prieten <cod>” / „Friend <cod>”.

**BIL-30.** **Fără acord, nimic nu se calculează.** Cu locația oprită, vederea conține textele de acord, lista „ce pierzi”, harta terenului (`ground`) și codurile de demo, iar `me` = {status „oprit”, x, z, zone și message nule}, `friends`, `added`, `heat`, `queues`, `offers` goale. Numerele din spatele lor nici nu se calculează.

**BIL-31.** **Poziția mea.** Cu locația pornită, poziția se calculează din cheia = codul meu de prieten și minutul de festival (5.5). Dacă `demo_outside` e adevărat sau intervalul curent e „ieșit prin gard”, starea e `in_afara`, cu `x`, `z`, `zone` nule și mesajul „Ești în afara perimetrului festivalului. Aici nu colectăm locația ta și nu o arătăm nimănui. Când intri din nou, harta revine singură.” Altfel `in_perimetru`, cu `x`, `z`, `zone` (5.5) și `message` nul.

**BIL-32.** **Comutatorul de demo.** `scena_locSimOutside` setează `demo_outside` fără să fie un acord; nu se scrie în jurnal. Nu schimbă nimic dacă valoarea cerută e deja cea curentă. Pe ecran butonul cere `outside` = adevărat când starea mea nu e `in_afara` și fals când e. Dacă starea `in_afara` vine din intervalul „ieșit prin gard” (nu din comutator), apăsarea trimite fals și nu schimbă nimic vizibil.

**BIL-33.** **Perimetrul.** Poziții și celule există doar în cele șase zone ale perimetrului (festivalul, campingul, parcarea mare, parcarea mică, stația de autocare, drop-off). Un punct în afara lor nu există pentru simulare, pentru agregare și pentru API.

**BIL-34.** **Prag minim.** O celulă cu mai puțin de 20 de oameni (după rotunjirea la întreg) nu se arată nimănui, nici participantului, nici organizatorului, nici partenerilor. Totalul „active” se arată numai dacă el însuși e cel puțin 20, altfel nul.

**BIL-35.** **Cozile nu se uită la poziția nimănui.** Coada unui loc se calculează numai din oamenii din jurul locului luați din telemetrie (sectoarele, repartizate pe locuri după distanță, ca în [08](08-event-control.md)), nu din participanții cu locația pornită. Rezultatul e același oricâți participanți au locația pornită (testul 7.7).

**BIL-36.** **Ofertele.** Se arată numai când ambele acorduri sunt pornite și locația e pornită. Conținut în 5.7.

**BIL-37.** **Organizatorul primește doar celule și totaluri.** Forma răspunsului e fixă (5.8); nu poate conține nicio cheie care numește o persoană (lista de 20 de chei interzise în 5.8) la nicio adâncime și nicio valoare care e adresă, cod de prieten sau cod de bilet. Operația nu primește niciun argument care numește o persoană.

**BIL-38.** **Numărul de participanți reali nu schimbă răspunsul organizatorului.** Răspunsul pentru organizator vine din populația simulată, nu din participanții cu acord; să dai acordul nu trebuie să schimbe nicio cifră a lui (testul 7.11).

**BIL-39.** **Acces pe operație.** Regulile din 5.9, pe lângă poartă. Un cumpărător nu poate citi, schimba acordul, adăuga prieteni sau seta comutatorul de demo cu biletul altuia; un cod de prieten nu e un bilet.

**BIL-40.** **Un acord nu se poate da în locul altuia.** O mutație de acord pe biletul altcuiva răspunde `ok` = fals și nu creează nicio înregistrare.

**BIL-41.** **Cota locației active.** 5.3.

**BIL-42.** **Etichetele de simulare.** Pagina de locație trebuie să arate mereu insigna „Date simulate”, ceasul simulat și textele care spun că cifrele sunt simulate (cozi, aglomerație). Organizatorul primește `simulated` = adevărat și eticheta `simulat` când sursa e simulată, respectiv `live` când celulele vin din pinguri ([22](22-integrare-ingestie.md)).

**BIL-43.** **Limba.** Domeniul răspunde o singură dată, în română; pagina alege textul din dicționar după ce a primit (RO sau EN). Textele de acord, lista „ce pierzi” și mesajele răspunsurilor trebuie să fie în dicționar cu aceeași română ca în domeniu (testul 7.15). Un text pe care pagina nu-l cunoaște se arată așa cum a venit.

**BIL-44.** **Traducerea răspunsurilor la acțiuni.** Perechile (text din domeniu, cheie): „Nu s-a putut trimite. Încearcă din nou.” (`loc.err.send`), „Acordul acesta nu există.” (`loc.err.consent`), „Codul are șase caractere, litere și cifre.” (`loc.err.codeShape`), „Acesta e codul tău. Dă-l prietenilor.” (`loc.err.codeOwn`), „Gata. Îl vezi pe hartă când și el te adaugă cu codul tău și are locația pornită.” (`loc.friend.waiting`), „Festival, între sectoare” (`loc.map.between`). Șabloanele cu număr sau nume se potrivesc pe model: „Poți avea cel mult {n} de prieteni.” → „You can have at most {n} friends.”; ofertele „<nume>: aproape fără așteptare, cam {n} min. Merită acum.” → „<nume>: almost no wait, about {n} min. Worth it now.” și „<nume>: încarcă brățara acum, așteptare cam {n} min.” → „<nume>: top up your wristband now, wait about {n} min.”; „<Nume> (simulat)” → „<Nume> (simulated)”; „Prieten <COD>” → „Friend <COD>”. În EN numele locurilor: „Parcare mare” → „Large car park”, „Parcare mică” → „Small car park”, „Stația de autocare” → „Coach station”, „Perimetrul festivalului” → „Festival perimeter”; celelalte nume trec prin glosarul comun al consolei ([03](03-cadru-limba-tur.md)) și, dacă nu au traducere, rămân.

**BIL-45.** **Eroarea la acțiune.** Dacă un apel eșuează la rețea sau poarta/serverul răspunde cu eroare de transport, răspunsul pentru pagină e `ok` = fals cu mesajul „Nu s-a putut trimite. Încearcă din nou.” Dacă serverul răspunde cu un corp fără `user_errors`, la fel.

**BIL-46.** **Păstrare.** Datele de locație nu au termen de ștergere. Se șterg doar la „Pornește de la zero” pe grupul de resetare „Oameni aduși de organizator și acorduri de locație” ([04](04-start-reset.md)). Retragerea acordului nu șterge înregistrarea (codul și prietenii rămân), dar face ca nimic să nu se mai calculeze pentru acea persoană.

**BIL-47.** **Cine mai folosește locația.** Alte module trebuie să citească acordul și poziția doar prin serviciile din 5.10, nu prin copii proprii. În special anunțurile pe zonă arată un anunț de zonă ca bandă numai cui are locația pornită și e în zonă; ceilalți îl găsesc în listă.

**BIL-48.** **Telefon.** Ambele pagini trebuie să nu aibă derulare pe orizontală la 390 px lățime (testul de telefon).

**BIL-49.** **Accesibilitate.** Butoanele de acord au `aria-pressed`; lista de file are rol de listă de file cu săgeți, `Home`, `End`; starea conexiunii e `aria-live`; mesajele de eroare au `role=alert`, cele de reușită `role=status`; harta e `role=img` cu nume; bara de umplere și legenda sunt decorative.

**BIL-50.** **Un cod de bilet cu caractere speciale.** `<cod>` din URL se codifică la scriere și se decodifică la citire peste tot (legătura spre locație, firimitura, legătura înapoi, cererile GraphQL poartă codul decodificat).

### 5.2 Perimetrul și testul „în perimetru”

Perimetrul este reuniunea celor șase conturi din 4.5. Un punct (x, z) este în perimetru dacă este în interiorul a cel puțin unuia dintre ele (test „punct în poligon”, același ca la zonele din [06](06-structura-decizii.md)). Caseta perimetrului (`bounds`) este `[minim x, minim z, maxim x, maxim z]` peste toate colțurile celor șase conturi. Pe un magazin cu dispunerea „generică” există doar pătratul festivalului, iar zonele camping, parcări etc. lipsesc; atunci perimetrul e doar pătratul. Un test al modulului 22 (emițătorul, referința celulelor) cere aceeași listă de șase identificatori.

### 5.3 Cota locației active

Cota (partea oamenilor din incintă care au locația pornită) este, pentru minutul de festival `m`: 0,35 plus 0,2 ori e la puterea minus pătratul lui ((m minus 1320) împărțit la 200), limitată la intervalul de la 0,35 la 0,55. Rezultă: cel puțin 0,35 oricând, exact 0,55 la 22:00 (minutul 1320), mai mare la 22:00 decât la 15:00. Este o cifră de demo, simulată. Organizatorul vede `active_pct` = cota ×100 rotunjită la întreg (de la 35 la 55 în simulare).

### 5.4 Funcțiile deterministe (hash și număr unitar)

Toate alegerile „la întâmplare” ale modulului sunt funcții pure de text și număr, ca aceleași numere să iasă la fiecare cerere și pe orice mașină.

- **Hash de 32 de biți al unui text și al unui sămânță întreagă.** Se pornește de la 2166136261 combinat prin XOR cu sămânța, în aritmetică fără semn pe 32 de biți. Pentru fiecare unitate de cod UTF-16 a textului: XOR cu unitatea, apoi înmulțire cu 16777619 modulo 2 la puterea 32. La final: XOR cu rezultatul deplasat la dreapta cu 15 biți; înmulțire cu 2246822519 modulo 2 la puterea 32; XOR cu rezultatul deplasat la dreapta cu 13 biți; rezultatul fără semn.
- **Numărul unitar** `unit(text, sămânță)` = hash împărțit la 4294967296; este în intervalul [0, 1).
- **Netezire** `smoothstep(a, b, x)`: t = (x minus a) împărțit la (b minus a) limitat la [0, 1]; rezultatul t·t·(3 minus 2t); dacă b ≤ a rezultatul e 1 pentru x ≥ b, altfel 0.
- **Codul de prieten** (BIL-22): cheia = adresa normalizată. Pentru `sare` = 0, 1, 2, … : `h` = hash(cheia, 7919 plus `sare`); pentru fiecare dintre cele 6 poziții: caracterul = alfabet[h modulo 31]; apoi h = ((h XOR (h deplasat la dreapta cu 11)) înmulțit cu 2654435761) modulo 2 la 32. Dacă codul există deja la o altă înregistrare sau e unul din `DEMOAN`, `DEMOTU`, `DEMOIR`, se trece la `sare` următor. Nu se cere ca hash-ul să dea aceleași valori ca alt hash: se cere doar să fie determinist, uniform și ca același cumpărător să primească același cod în aceeași magazie semănată.

### 5.5 Populația simulată, celulele și poziția unei persoane

**Intrarea.** Momentul `now`; ceasul de control `clock` ([08](08-event-control.md): ora demo, cu decalajul setat sau înghețată când ceasul e pe pauză); minutul de festival `m` al lui `clock`; telemetria la `now` (oamenii din incintă `inside`, oamenii pe fiecare sector, intrările pe minut la porți, publicul pe fiecare scenă, starea blocurilor sanitare); `cota` din 5.3.

**Celulele de bază.** Latura celulei: 4. Centrul celulei cu indicele întreg `i` este `i·4 + 2`. „Celulele unui contur” = toate celulele cu centrul înăuntrul conturului ȘI în perimetru, parcurse pentru `ix` de la partea întreagă (rotunjire în jos) a lui `minim x` împărțit la 4 până la cea a lui `maxim x` împărțit la 4, inclusiv, și pentru fiecare `ix`, `iz` de la partea întreagă a lui `minim z` împărțit la 4 până la cea a lui `maxim z` împărțit la 4, inclusiv (caseta = caseta perimetrului). „Cutia festivalului” = celulele conturului `zona:perimetru`.

**Împărțirea unui număr de oameni peste celule** (`împarte`): date o listă de centre, un număr de oameni `P` și o greutate pentru fiecare centru (implicit 1): dacă lista e goală sau `P` ≤ 0 sau suma greutăților ≤ 0, nu se adaugă nimic; altfel fiecare centru primește `P` · greutate / suma. Adunările pe același centru se însumează.

**Simularea (sursa implicită):**
1. Atracția unui punct: `trage(x, z)` = 1 plus, pentru fiecare scenă a magaziei (toate punctele de lucru de tip scenă), (1,2 plus 3 · publicul scenei / publicul maxim) · e la puterea minus ((x minus x_scenă)² plus (z minus z_scenă)²) / (2 · 81); publicul unei scene lipsă din telemetrie e 0; publicul maxim e maximul publicurilor, cel puțin 1.
2. Sectoarele: pentru fiecare sector din telemetrie care are un dreptunghi (`x0, z0, x1, z1`), se iau celulele din cutia festivalului cu `x0 ≤ x < x1` și `z0 ≤ z < z1`, și se împarte `oamenii sectorului · cota` cu greutatea `trage`. Se însumează oamenii sectoarelor care au dreptunghi (`înSectoare`).
3. Printre sectoare: celulele din cutia festivalului care nu sunt în niciun dreptunghi de sector primesc, cu greutate 1, `max(0, inside minus înSectoare) · cota`.
4. În perimetru dar în afara gardului: `sosiri` = suma intrărilor pe minut la toate porțile. `frecvența` = numărul de oameni de azi al programului (modulul 08, „prezența”). `camperi` = prezența · 0,08 · limitat la [0,15 ; 1] al expresiei (1 minus inside / (prezența · 0,6)). Se împarte, cu greutate 1 pe celulele fiecărui contur și înmulțit cu `cota`: campingul primește `camperi`; parcarea mare `sosiri · 25 · 0,6`; parcarea mică `sosiri · 25 · 0,4`; stația de autocare `sosiri · 8 · 0,25`; drop-off `sosiri · 5 · 0,15`. Zonele pe care magazia nu le are se sar.
5. Rezultatul: lista celulelor cu cineva așteptat (`raw`: `x`, `z`, `n` neîntregi), sortată crescător după `x`, apoi după `z`; `cumulat` = sumele parțiale ale lui `n` în această ordine; `total` = suma; `inside` = oamenii din incintă ai telemetriei; `active_inside` = `inside · cota` rotunjit; `live` = fals.

**Sursa „live”** (doar când telemetria spune că datele sunt live; module 22): se ia din fluxul live viteza pe minut a pingurilor de locație pe ultimele 5 minute pentru fiecare referință. O referință de celulă se adaugă ca atare dacă e în perimetru și se numără la „pe teren” dacă e în conturul festivalului; o referință de zonă se împarte, cu greutate 1, peste celulele zonei. Cota devine `limitat(pe_teren / inside, 0, 1)` când `inside` > 0, altfel 0; `active_inside` = minimul rotunjit dintre `pe_teren` și `inside`; `live` = adevărat. Fără pinguri, `total` e 0 și organizatorul primește `active_pct` nul, fără celule.

**Alegerea unei celule după greutate** (`alege`): pentru `r` în [0, 1): dacă `total` ≤ 0, nicio celulă; altfel `țintă` = `r · total`; prima celulă a cărei sumă parțială este strict mai mare decât `țintă` (căutare binară; dacă nu există se ia ultima).

**Poziția unei persoane** (funcție pură de cheie și minutul `m`; cheia este codul de prieten al persoanei, respectiv codul de demo al unui prieten simulat): intervalul `k` = partea întreagă a lui `m / 10`; `f` = (m minus 10·k) / 10. Un „loc de interval” pentru cheia `c` și intervalul `j`: dacă `unit(c + "|out", j)` < 0,05 sau nu există celulă pentru `alege(unit(c + "|cell", j))`, locul este „ieșit prin gard”; altfel centrul celulei alese deplasat cu `(unit(c + "|x", j) minus 0,5) · 4 · 0,8` pe x și `(unit(c + "|z", j) minus 0,5) · 4 · 0,8` pe z; dacă punctul rezultat nu e în perimetru, se ia centrul celulei. Poziția: dacă `outside` (comutatorul) → niciuna; dacă locul intervalului `k` e „ieșit prin gard” → niciuna; dacă `f` < 0,5 sau locul intervalului `k`+1 e „ieșit” → locul intervalului `k`; altfel se interpolează liniar între locul `k` și locul `k`+1 cu `t` = netezire(0,5 ; 1 ; f); dacă punctul interpolat e în perimetru se ia, altfel locul `k` când `t` < 0,5, altfel locul `k`+1.

**Numele zonei mele** (`zone`): toate zonele numite ale perimetrului plus sectoarele ale căror contururi conțin punctul; se alege cea cu caseta de cea mai mică suprafață (lățime × înălțime a casetei); numele ei. Dacă nu există nume sau numele este „Perimetrul festivalului”, rezultatul e „Festival, între sectoare”.

### 5.6 Cozile la baruri, toalete și top-up

Modelul fiecărui fel (rată = partea oamenilor din jur care plătesc sau vizitează într-un minut; serviciu = câți poate servi un loc într-un minut): bar rată 0,0055, serviciu 30; toaletă rată 0,003, serviciu 20; top-up rată 0,0012, serviciu 8.

Oamenii din jurul unui loc: pentru fiecare sector `s` se ia `oamenii s` din telemetrie (0 dacă lipsește); fiecare sector își împarte oamenii peste locurile de același fel cu greutăți invers proporționale cu pătratul distanței plus 25, normalizate la suma 1 (distanța de la un loc la un sector este distanța la dreptunghiul sectorului, 0 înăuntru; [08](08-event-control.md) definește aceeași pondere pentru baruri și standuri); oamenii din jurul locului `j` = suma peste sectoare a `oamenii s · greutatea(s, j)`.

Pentru un loc cu `n` oameni în jur (nerotunjit): `pe minut brut` = `n · rată`; `ρ` = `pe minut brut / serviciu`; `așteptare` = limitat la [0 ; 20] al lui `0,4 · (1 plus 7 · ρ²)`; `pe_minut` = `pe minut brut` rotunjit la o zecimală; `umplere` = limitat la [0 ; 1] al lui `ρ / 1,5` (nerotunjit); `coadă` = rotunjit al minimului dintre `pe minut brut · așteptare` și `n · 0,2`; `wait_min` = `așteptare` rotunjită la minut; `nearby` = `n` rotunjit.

Locurile (în ordinea listei): barurile în ordinea id-urilor (numerele ca numere: `bar-2` înaintea lui `bar-10`), blocurile sanitare la fel, apoi, doar pe dispunerea Beach, punctele de top-up „Top-up 1” până la „Top-up 5” în ordinea decorului. `status`: `ok` pentru baruri și top-up; pentru un bloc sanitar starea din telemetrie (`ok`, `aglomerat` sau `indisponibil`; implicit `ok`). Câmpurile unui loc: `id`, `kind` (`bar`, `toalete`, `topup`), `name`, `x`, `z`, `nearby`, `per_minute`, `fullness`, `queue`, `wait_min`, `status`.

### 5.7 Ofertele

Când ambele acorduri sunt pornite, lista `offers` conține, în ordine: (1) pentru barul cu cel mai mic `wait_min` dintre cele cu status diferit de `indisponibil` (la egalitate după nume în ordine românească cu numere ca numere): „<nume>: aproape fără așteptare, cam <wait_min> min. Merită acum.”; (2) pentru punctul de top-up cu cel mai mic `wait_min` (aceeași regulă): „<nume>: încarcă brățara acum, așteptare cam <wait_min> min.” Dacă nu există top-up (altă dispunere), doar prima propoziție. Fără acorduri: lista e goală și pagina spune „Ofertele de lângă tine sunt oprite. Le pornești la „Acorduri”.”

### 5.8 Răspunsul organizatorului (`scena_locOverview`)

Operația primește un singur argument opțional `cells` (adevărat/fals) și nu primește nimic care să numească o persoană. Răspunsul are exact aceste 11 chei: `at` (ISO), `clock` (`HH:MM`), `simulated` (adevărat în simulare), `label` (`simulat` sau `live`), `cell` (latura, 4), `min_cell` (20), `active_pct` (întreg sau nul), `inside`, `active_inside`, `cells` (lista `{x, z, n}`, goală dacă `cells` nu s-a cerut adevărat), `totals` (`shown_cells`, `hidden_cells`, `active`).

**Agregarea** (singurul drum prin care pozițiile ies din simulare): se iau celulele populației cu `n` rotunjit la întreg; se păstrează doar cele cu `n` > 0; `cells` = cele cu `n` ≥ 20; `hidden_cells` = câte au rămas în afară (cu 1 până la 19); `active` = suma tuturor (și a celor ascunse) dacă suma ≥ 20, altfel nul. Rotunjirea este cea obișnuită (jumătatea în sus). `shown_cells` = lungimea listei `cells` din agregare chiar când răspunsul nu o include.

**Chei interzise** la orice adâncime a răspunsului (lista care apără forma): `email`, `name`, `code`, `barcode`, `ticket`, `participant`, `participants`, `friend`, `friends`, `holder`, `post_id`, `person`, `people`, `user`, `id`, `sub`, `position`, `positions`, `track`, `path`. Cheile permise (listă albă a testului): `at`, `clock`, `simulated`, `label`, `cell`, `min_cell`, `active_pct`, `inside`, `active_inside`, `cells`, `totals`, `x`, `z`, `n`, `shown_cells`, `hidden_cells`, `active`. Orice cheie nouă care numește o persoană trebuie să oprească construirea răspunsului (în limbajul de reconstrucție: un tip de ieșire care se anulează la compilare, sau o verificare la execuție, plus testul de pe lista albă).

**Cine o primește.** Proprietarul și organizatorul; nu clientul, artistul, echipa, postul (403 la poartă).

### 5.9 Operațiile GraphQL de locație și controlul accesului

| Operație | Tip | Intrare | Ieșire | Cine |
|---|---|---|---|---|
| `scena_locMe` | citire | `barcode` | vederea participantului (4.6) sau nul | deținătorul biletului |
| `scena_locOverview` | citire | `cells` (opțional) | răspunsul organizatorului (5.8) sau nul | proprietar, organizator |
| `scena_locSetConsent` | scriere | `barcode`, `kind` (`locatie` sau `oferte`), `on` | `ok`, `message` nul, `user_errors` | deținătorul biletului |
| `scena_locAddFriend` | scriere | `barcode`, `code` | `ok`, `message` (textul „Gata. …”), `user_errors` | deținătorul biletului |
| `scena_locRemoveFriend` | scriere | `barcode`, `code` | `ok`, `message` nul, `user_errors` | deținătorul biletului |
| `scena_locSimOutside` | scriere | `barcode`, `outside` | `ok`, `message` nul, `user_errors` | deținătorul biletului |

Verificările la o operație de participant, în ordine:
1. Poarta și matricea de operații ([02](02-magazie-date.md) DAT-67): fără sesiune 401; organizatorul primește 403 „Rolul „organizator” nu poate apela „<operație>”.” pentru cele cinci operații de participant; artistul, echipa și postul primesc 403 pe toate cele șase; marketingul 403 pe orice operație `scena_*`; un client primește 403 dacă `barcode` e al unui bilet pe care nu-l deține; cererea care nu se poate citi primește 403 „Cererea nu poate fi citită.”
2. Rezolvatorul verifică încă o dată deținerea: sesiunea trebuie să dețină biletul. Dacă nu: citirea întoarce nul, mutațiile `ok` = fals, `message` nul și o eroare `NEAUTORIZAT` cu mesajul „Rolul tău nu are voie să facă asta.”
3. Adresa folosită pentru înregistrare: pentru proprietar, adresa cumpărătorului de pe bilet; pentru client, adresa din sesiune (ambele sunt aceeași pentru un bilet deținut). Un client cu `sub` „-” nu are adresă: toate operațiile refuză.
4. Se execută operația (BIL-16 până la BIL-32).
5. `scena_locOverview`: nul pentru oricine nu e proprietar sau organizator.

Fiecare mutație este un singur lucru în magazie, scris atomic ([02](02-magazie-date.md)). Mesajul de succes la `scena_locAddFriend` e cel din BIL-25; la celelalte mutații `message` e nul.

### 5.10 Servicii oferite altor module

Modulul trebuie să ofere, ca funcții ale domeniului, următoarele, fiindcă alte module le folosesc cu același sens:

| Serviciu | Ce face | Folosit de |
|---|---|---|
| perimetrul (lista celor șase zone, testul „punct în perimetru”, caseta) | 5.2 | 22 (emițătorul, referința, validarea pingurilor), 14, 06 |
| populația la un moment (5.5) | celulele așteptate și totalul | 14 (anunțuri pe zonă), 17 (parteneri, sfaturi), 22 (emițătorul), organizatorul |
| poziția unei chei la un moment (5.5) | poziția simulată sau nimic | 14 (anunțuri pe zonă: doar pentru cine are locația pornită) |
| agregarea cu prag 20 (5.8) | celulele arătabile și totalul | 17 (afluența partenerilor: nicio cifră sub 20), 07, 06, 08 (heatmap) |
| înregistrarea unei adrese (citire) | acordul și codul | 14 |
| harta terenului pentru participant (zonele perimetrului, sectoarele, scenele și porțile) | `ground` | 14 (pagina `/eu`) |
| pragul minim și lungimea intervalului de poziție | 20 și 10 minute | 17 |

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

- **Nicio permisiune de browser.** Nu se folosește `navigator.geolocation` și nu se cere nicio permisiune. Poziția e simulată pe server.
- **Biblioteca de cod QR.** Se folosește o bibliotecă de generare QR (în aplicația veche, pachetul „qrcode”); trebuie declarată conform Art. 5.3 ([../02-stack-si-conventii.md](../02-stack-si-conventii.md)). Desenul se produce pe server.
- **Fără chei și variabile de mediu** în acest modul. Sursa „live” a celulelor depinde de ingestie ([22](22-integrare-ingestie.md)); fără ea, simulare.
- **Browser.** `visibilitychange` pentru oprirea sondajului când fila e ascunsă; `fetch` către `/api/graphql` cu `cache: no-store`; `localStorage` nu e folosit de acest modul (anunțurile își țin singure evidența, modulul 14).
- **GraphQL** cu operații numite (`ScenaLocMe`, `ScenaLocOverview`, `ScenaLocConsent`, `ScenaLocAdd`, `ScenaLocRemove`, `ScenaLocOutside`); clientul consideră un răspuns reușit doar dacă transportul e 2xx și lista `errors` lipsește sau e goală.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Cumpărător fără înregistrare deschide pagina | vedere cu locația oprită, cod nul, fără scriere |
| „Nu” la prima alegere | se creează înregistrarea (cod nou), acord oprit, nicio linie în jurnal |
| „Da” de două ori la rând | a doua nu scrie nimic (nici jurnal, nici `updated_at`) |
| Retragerea locației cu ofertele pornite | ambele oprite, două linii în jurnal (locatie, apoi oferte) |
| Retragerea locației cu ofertele oprite | o singură linie |
| Ofertele pornite cu locația oprită | se salvează, dar nu apar oferte; la repornirea locației ambele sunt pornite |
| Cod de prieten cu litere mici sau spații („ab c123 ”) | se normalizează la „ABC123” |
| Cod de 5 sau 7 caractere sau cu semne | `COD_INVALID` |
| Propriul cod | `COD_PROPRIU` |
| Același cod adăugat de două ori | a doua oară succes fără schimbare, același mesaj |
| Al 21-lea prieten | `PREA_MULTI`; al 20-lea trece |
| Cod care nu există | același răspuns ca pentru unul real; în listă rămâne „în așteptare” |
| Prietenul meu și-a oprit locația | dispare de pe hartă, fără explicație; în listă „în așteptare” |
| Prietenul meu nu m-a adăugat | nu îl văd; „în așteptare” |
| Eu am locația oprită | nu văd pe nimeni, chiar dacă ne-am adăugat |
| `DEMOIR` adăugată | rămâne „în așteptare” |
| Ieșit pe poartă (demo) | `me` = `in_afara`, mesajul „Ești în afara perimetrului …”, niciun punct „Eu”, prietenii mei reali tot nu mă văd |
| Prietenul meu real a apăsat „Simulează că am ieșit pe poartă” | nu îl văd |
| Aglomerație cu toate celulele sub 20 | hartă fără celule, fără mesaj |
| Organizator cere `scena_locMe` | 403 la poartă; rezolvatorul întoarce oricum nul |
| Cumpărătorul A cere vederea biletului lui B | nul; mutațiile `ok` = fals cu `NEAUTORIZAT`, nicio înregistrare creată |
| Pagina de locație a unui bilet inexistent | „nu există” |
| Sondaj pe fila ascunsă | nu se face; la revenire se face imediat |
| Răspuns de sondaj fără forma așteptată | „conexiune întreruptă”, vederea veche rămâne |
| Ceasul demo pe pauză | minutul de festival e înghețat, deci pozițiile se opresc din mișcare |
| Minut de festival la 06:00 (360) sau la 30:00 (1800) | funcționează la fel; cota la 360 e 0,35 |
| Telemetrie cu zero oameni | nicio celulă; `active` nul; cozile cu `nearby` 0 și așteptare minimă (0,4 minute, rotunjit 0) |
| Bloc sanitar scos din funcțiune | rând cu „indisponibil”, „Blocul e scos din funcțiune acum.” |
| Dispunere generică (fără zone de perimetru în afară de festival) | perimetrul e doar pătratul; fără camperi, fără parcări; fără top-up |
| Nume de loc fără traducere în EN | rămâne cum e în date |
| Două înregistrări cu același cod | nu se poate: codul se verifică la generare |
| Cod de bilet cu caractere de URL | se codifică/decodifică (BIL-50) |
| Reset „Oameni” | șterge înregistrările; codurile se regenerează determinist la prima alegere |
| Mutație cu magazie doar-citire | refuzată de regula generală ([02](02-magazie-date.md)) |

### 6.3 Precizări (câștigă față de secțiunile anterioare)

1. **Pagina biletului nu afișează ziua și soldul brățării** (BIL-07, non-scop): dacă o echipă vrea să le afișeze, e o decizie nouă.
2. **Fila alesă la încărcare** se hotărăște o singură dată: dacă locația se oprește de pe alt dispozitiv, fila nu se schimbă singură, dar fiecare filă în afară de „Acorduri” arată cardul „Locația e oprită”.
3. **După „Pornește locația”** pagina trece pe „Hartă” fără să aștepte răspunsul; până vine el, fila arată cardul „Locația e oprită” cu butonul dezactivat.
4. **O eroare apare în două locuri** pe fila „Prieteni”: alerta comună de sus și nota de sub formular (aceeași propoziție). Alerta rămâne după schimbarea filei, până la următoarea acțiune.
5. **Numerele zecimale** (`rate` la cozi) se scriu cu punct, în ambele limbi.
6. **Ordinea listei de prieteni** este ordinea adăugării; ordinea prietenilor vizibili pe hartă urmează aceeași ordine.
7. **Un singur punct „Eu”** pe hartă și nicio urmă a pozițiilor trecute.
8. **Ceasul antetului** folosește ceasul de control (ora demo), nu ora reală.
9. **Ordinea cozilor** pe fila „Baruri” (distanță, apoi nume) este doar de prezentare; datele din `queues` rămân în ordinea 5.6.
10. **Textul consimțământului** din dicționar și cel din domeniu trebuie să rămână identice în română; dacă una din părți se schimbă, testul 7.15 pică.
11. **Heatmap-ul organizatorului** (stratul „Heatmap locație”) este desenat de modulele 06, 07 și 08; aici se definește doar ce primesc ele (5.8). Testul care desenează un pătrat pe celulă pe harta plată e numărat la 7.12 ca verificare a datelor, desenul fiind al modulului 06.
12. **Biletul pentru care nu există niciun plan de rate** nu arată cardul „Plata în rate”.
13. **Dacă un detaliu nu e în acest fișier** și privește biletul sau plata, câștigă [24](24-magazin-cos-plata.md); dacă privește locația, câștigă acest fișier.

## 7. Criterii de acceptare

Datele sunt cele din 4.5. „Ora X” înseamnă momentul de test X din ziua de test.

### 7.1 Grupul de teste „perimetrul”
- Dacă se cere lista zonelor perimetrului, atunci sunt exact `zona:autobuze`, `zona:camping`, `zona:drop-off`, `zona:parcare-mare`, `zona:parcare-mica`, `zona:perimetru` (în ordine alfabetică) și nimic altceva.
- Dacă se verifică punctele (50,50), (20,-10), (-40,-20), (-60,-2), (-19,-5), (-25,4), atunci sunt în perimetru.
- Dacă se verifică punctele (-38,-4) (heliport), (-74,5; 40), (120,50), (20,-2), (-5,50), (101,50), atunci nu sunt în perimetru.

### 7.2 Grupul de teste „cota cu locația activă”
- Dacă minutul de festival parcurge de la 360 la 1800 din 5 în 5, atunci cota e între 0,35 și 0,55.
- Dacă se compară 22:00 cu 15:00, atunci cota la 22:00 e mai mare, iar la 22:00 e 0,55 cu precizie de două zecimale.

### 7.3 Grupul de teste „simularea pe celule”
- Dacă se calculează populația la 14:30, 16:00, 18:30, 21:00, 22:30, 24:30 și 27:00, atunci există celule și niciun centru de celulă nu e în afara perimetrului.
- Dacă se calculează populația la 18:30 până la 27:00 cu aceeași telemetrie, atunci `inside` e cel al telemetriei, suma celulelor din pătratul 0 până la 100 diferă de `inside · cota` cu mai puțin de 2, iar cota e între 0,35 și 0,55.
- Dacă se agregă populația la orele de test, atunci nicio celulă arătată nu are sub 20 de oameni, cel puțin într-o oră există celule ascunse, iar `active` e nul sau egal cu suma tuturor celulelor rotunjite.
- Dacă o populație are două celule de 9,4 și 8,2 oameni, atunci nu iese nicio celulă, `hidden_cells` e 2 și `active` nul; dacă are celule de 19,4 și 20,4, atunci iese doar cea de 20, cu centrul ei.
- Dacă se cer poziții pentru 150 de chei la fiecare oră de test, atunci toate pozițiile existente sunt în perimetru, există și poziții lipsă (ieșiri prin gard), pozițiile existente sunt mai multe decât cele lipsă, iar cu `outside` adevărat poziția e mereu lipsă.
- Dacă se cere de două ori poziția aceleiași chei în același moment, atunci rezultatul e identic.
- Dacă se verifică centrele celulelor, atunci fiecare centru e la `i·4 + 2` pe ambele axe (latura 4).

### 7.4 Grupul de teste „acordul”
- Dacă `a@example.test` nu are înregistrare, atunci nu are acord de locație; dacă dă locația și ofertele, atunci amândouă sunt pornite; dacă retrage locația la 20:05, atunci `locatie.on` e fals cu `withdrawn_at` = 20:05, `oferte.on` e fals, iar un tip „nu-exista” e refuzat.
- Dacă `b@example.test` alege „Nu” la început, atunci jurnalul nu primește nicio linie; dacă apoi pornește la 20:01 și oprește la 20:02, atunci jurnalul primește exact `locatie.acord_dat` și `locatie.acord_retras`, fără adresa lui în text și cu `data` având doar cheia `kind`.
- Dacă se cer textele de acord ale unui cumpărător nou, atunci `note` e „text de demo, neverificat juridic”, acordurile sunt `locatie` și `oferte` în această ordine, iar la fiecare, textul lui „Da” și al lui „Nu” se potrivește cu „Da … Nu”.

### 7.5 Grupul de teste „fără acord”
- Dacă `d@example.test` cere vederea la 21:00, atunci `active` e fals, `me` e {oprit, x nul, z nul, zone nul, message nul}, `heat`, `queues` și `friends` sunt goale, iar `lost` are mai mult de două texte.

### 7.6 Grupul de teste „ieșirea din perimetru”
- Dacă `e@example.test` pornește locația la 21:00, atunci starea lui începe cu `in_`; dacă pornește comutatorul „am ieșit pe poartă”, atunci `me` are `in_afara`, x și z nule, iar mesajul conține „în afara perimetrului”; dacă îl oprește, atunci starea e `in_perimetru`.

### 7.7 Grupul de teste „cozile”
- Dacă un bar are 500 de oameni în jur față de 6000, atunci cu 6000 așteptarea, coada și plățile pe minut sunt mai mari; cu 1 miliard de oameni așteptarea nu depășește 20 de minute.
- Dacă 12 participanți (`p0` până la `p11`) pornesc locația la 22:00, atunci cozile locurilor rămân identice, iar lista conține și baruri, și toalete, și top-up.
- Dacă `f@example.test` și `g@example.test` pornesc locația la 22:00, atunci fiecare vede mai mult de 8 cozi și cozile lor sunt identice.

### 7.8 Grupul de teste „citirea nu scrie”
- Dacă se cere vederea participantului pentru `h@example.test` (cu acord) și pentru `nou@example.test` (fără înregistrare) și harta organizatorului cu celule, atunci numărul de scrieri în magazie e 0.

### 7.9 Grupul de teste „accesul” (participantul își vede doar datele)
- Dacă clientul Ana cere `scena_locMe` pentru biletul ei, atunci primește o vedere cu `simulated` adevărat și `active` fals.
- Dacă clientul Ana cere vederea biletului lui Bob, atunci primește nul și matricea de operații refuză cererea; la fel Bob pe biletul Anei; fără sesiune 401; organizatorul, artistul, echipa și postul sunt refuzați; un cod de bilet inexistent dă nul.
- Dacă Ana dă acord cu biletul lui Bob, atunci `ok` e fals și nu apare nicio înregistrare pentru Bob; cu biletul ei `ok` e adevărat și `locatie.on` e adevărat; un client cu `sub` „-” nu poate schimba nimic.

### 7.10 Grupul de teste „codul de prieten”
- Dacă Ana adaugă codul real al lui Bob și apoi un cod inexistent „ZZZZZZ”, atunci cele două răspunsuri sunt identice; până nu o adaugă și Bob, Ana nu vede pe nimeni și nici Bob pe Ana; după ce Bob o adaugă (cu locația pornită la amândoi), Ana vede un prieten cu eticheta „Prieten <codul lui Bob>”; dacă Bob oprește locația, prietenul dispare, iar `added` arată două intrări cu `visible` fals.
- Dacă Bob și Cara se adaugă reciproc și au locația pornită, iar Ana adaugă codul lui Bob fără să aibă locația pornită, atunci Ana nu vede pe nimeni; un cod de prieten dat ca `barcode` dă nul la citire și `ok` fals la comutatorul de demo, iar înregistrarea Carei nu se schimbă.
- Dacă Ana (cu locația pornită) adaugă `DEMOAN`, `DEMOTU`, `DEMOIR`, atunci toți prietenii vizibili sunt simulați, sunt cel mult doi, iar `DEMOIR` e `visible` fals; propriul cod, „abc”, „!!!!!!” și „1234567” sunt refuzate.

### 7.11 Grupul de teste „organizatorul nu primește persoane”
- Dacă trei cumpărători au locația pornită, Ana are și ofertele și se adaugă prieteni, atunci răspunsul `scena_locOverview` cu `cells` adevărat (pentru organizator și pentru proprietar) are numai chei din lista albă, nicio cheie din lista interzisă, nicio adresă, niciun cod de bilet, niciun cod de prieten, niciun „@”, iar fiecare celulă are exact `n`, `x`, `z` și `n` ≥ 20.
- Dacă se construiește răspunsul cu și fără celule, atunci fără celule lista e goală, totalurile sunt identice, `simulated` e adevărat, `active_pct` e între 35 și 55, iar cheile sunt exact cele 11.
- Dacă trei cumpărători dau acordul, atunci răspunsul organizatorului nu se schimbă deloc.
- Dacă organizatorul încearcă cele patru operații de participant (vedere, acord, adăugare prieten, comutator de demo), atunci toate sunt refuzate; `scena_locOverview` îi e permis; clientul, artistul, echipa și postul sunt refuzați la `scena_locOverview`.

### 7.12 Grupul de teste „pagina participantului” și „harta participantului”
- Dacă se verifică drumul `/bilet/<cod>/locatie`, atunci clientul îl deschide, organizatorul și artistul nu; deținătorul biletului îl deține, alt client și organizatorul nu.
- Dacă se desenează harta cu poziția mea, un prieten „Ana (simulat)” și celule, atunci desenul conține `me-dot`, textul „Ana (simulat)”, numele „Beach, Please! Stage”, nu conține cuvintele „post”, „holder”, „departament”, iar zonele includ cele șase ale perimetrului.
- Dacă se verifică scara de căldură, atunci 0 dă (64, 92, 255), 1 și 2 dau (255, 214, 0).
- Dacă harta plată primește o listă de celule, atunci desenează câte un pătrat pe celulă, doar pentru celule de cel puțin 20, cu `data-testid` = `location-heat` și atributul `data-cell`; fără celule sau cu stratul oprit nu desenează nimic; niciun centru de celulă nu e dincolo de gard (desenul e al modulului 06).

### 7.13 Scenariul de browser 02 (cumpărătorul, codul QR) și scenariul de telefon 16
- Dacă cumpărătorul `qr-bilet@example.test` cumpără un bilet și deschide „Biletul meu”, atunci adresa e `/bilet/<cod>`, `ticket-qr` conține imaginea cu numele „Cod QR al biletului”, modulele desenate sunt cele ale codului de bare și diferă de cele ale „<cod>X”, sub ea e `ticket-code` cu exact codul, imaginea e mai lată de 150 px.
- Dacă apasă „Descarcă biletul”, atunci apare „Descărcare simulată. În demo nu se generează un fișier.”
- Dacă tastează același cod la poartă (`/consola/poarta`, poarta 1, zona „perimetru”, sens „in”, „Validează”), atunci prima citire e „Permis”.
- Dacă deschide `/demo/bilet` (ca proprietar), atunci ajunge la o pagină de bilet cu QR.
- Dacă limba e EN, atunci imaginea QR are numele „QR code of the ticket” și blocul conține „Show the code at the gate. The gate also takes it typed by hand.”
- Dacă un cumpărător cu telefon parcurge magazinul până la bilet, atunci `/bilet/<cod>` nu are derulare pe orizontală, nici după ce asistentul răspunde la „Pot transfera biletul altcuiva?”.

### 7.14 Scenariul de browser 19 (plătește rata) și scenariul 28 (trecerea de la platformă)
- Dacă cumpărătorul `rate-e2e@example.test` plătește în rate și deschide biletul, atunci cardul „Plata în rate” arată „Ai plătit 1 din <n> rate.”, „Rămas de plătit” în sume și nota „Plată simulată …”; la fiecare „Plătește rata” apare „Rata <k> este plătită (simulat)” și rezumatul crește; după ultima, butonul dispare, apare „Planul este plătit integral.” și „Rata <n> este plătită (simulat). Planul este plătit integral.”, iar sumele spun „Rămas” 0; după reîncărcare butonul tot lipsește.
- Dacă un client al altui cumpărător (`altcineva@example.test`) deschide biletul, atunci nu vede nici codul, nici cardul de rate, nici butonul; clientul cumpărătorului îl vede și plătește rata 2 („Rata 2 este plătită (simulat)”).
- Dacă o sesiune de client născută din trecerea de la platformă (fără parolă) deschide biletul și comanda ei, atunci le vede; biletul și comanda altui cumpărător sunt „nu există” (`not-found`); `/consola/integrare` îi dă 403.

### 7.15 Grupul de teste „româna din dicționar este cea a domeniului”
- Dacă se compară titlul, paragrafele, „Da” și „Nu” ale fiecărui acord din dicționarul RO cu cele ale domeniului, atunci sunt identice, iar nu există un paragraf în plus în dicționar.
- Dacă se citește nota paginii, atunci în RO conține „text de demo, neverificat juridic”, în EN conține „demo text”.

### 7.16 Verificări suplimentare pe ecran (scrise din cod, fără test vechi)
- Dacă locația e oprită, atunci filele Hartă, Baruri, Prieteni și Aglomerație arată `locked` cu lista celor patru texte; „Pornește locația” duce la fila Hartă.
- Dacă locația e pornită, atunci fila „Acorduri” arată cardul „Probă pentru demo”; dacă e oprită, nu.
- Dacă ofertele sunt oprite, atunci pe fila Hartă apare „Ofertele de lângă tine sunt oprite. Le pornești la „Acorduri”.”; dacă sunt pornite, `offers` listează barul cel mai liber și punctul de top-up cel mai liber.
- Dacă adaug un prieten cu codul „  ab12cd ”, atunci se trimite „AB12CD”; câmpul se golește după trimitere; răspunsul afișat e „Gata. Îl vezi pe hartă când și el te adaugă cu codul tău și are locația pornită.”
- Dacă apăs „scoate” pe un rând, atunci rândul dispare după următoarea reîncărcare; pentru un cod care nu e în listă nu apare nicio eroare.
- Dacă fila browserului e ascunsă, atunci nu se fac cereri de sondaj; la revenire se face una imediat.
- Dacă butonul de acord în vigoare e apăsat din nou, atunci starea nu se schimbă și jurnalul rămâne neschimbat.
- Dacă e ieșit pe poartă, atunci fila „Baruri” sortează după așteptare și nu arată „cel mai aproape”.
- Dacă bara de file primește săgeata dreapta pe ultima filă, atunci focusul trece la prima.

### 7.17 Teste ale sursei live (modulul 22, pentru ce produce acest modul)
- Dacă sursa e „live” și au sosit pinguri, atunci răspunsul organizatorului are `simulated` fals, `label` „live”, celule cu cel puțin 20, și textul lui nu conține niciun șir hexazecimal lung.
- Dacă o celulă are 150 de pinguri pe 5 minute (30 de oameni pe minut) și alta 25 (5 pe minut), atunci prima apare, a doua nu, iar `hidden_cells` ≥ 1.
- Dacă sursa e „live” și nu a sosit niciun ping, atunci `active_pct` e nul și lista de celule goală.
- Dacă se citește vederea live, harta de căldură și fluxul, atunci numărul de scrieri în magazie e 0.

## 8. Prompt de construcție

> Construiești modulul 25 „Biletul meu și locația cu acord” din Cue Drop. Există deja: 01 (poartă, roluri, sesiune de client, pagina „nu există”), 02 (magazia cu colecțiile `tickets`, `installment_plans`, `locatie`, jurnalul și API-ul GraphQL), 03 (cadrul, RO/EN, tokeni, componente), 06 (zonele, sectoarele, scenele, porțile, barurile, blocurile sanitare, punctele de top-up), 08 (telemetria și ceasul de control), 24 (comanda, biletul, planul de rate, rata plătită). Citește întâi `../02-stack-si-conventii.md`, `../03-design.md`, `../04-date.md`, `../05-roluri-si-acces.md`. Declară biblioteca de cod QR conform Art. 5.3. Nu scrie cod în documentație; scrie cod doar în aplicația nouă, după start.
>
> Pași, în ordine:
> 1. Datele (secțiunea 4): colecția `locatie` cu câmpurile din 4.1 și 4.2 și forma liniei de jurnal din 4.6; datele demo din 4.5 (prietenii simulați, constantele).
> 2. Funcțiile deterministe (5.4): hash, număr unitar, netezire, generarea codului de prieten.
> 3. Perimetrul (5.2) peste zonele din modulul 06.
> 4. Populația simulată și agregarea cu prag 20 (5.5 și 5.8), cota (5.3), poziția unei chei, numele zonei.
> 5. Cozile (5.6) și ofertele (5.7).
> 6. Regulile de acord, prieteni, comutator de demo și vederea participantului (BIL-15 până la BIL-32; 4.6).
> 7. Răspunsul organizatorului cu lista albă și lista interzisă (5.8, BIL-37, BIL-38).
> 8. Cele șase operații GraphQL și controlul accesului în doi pași, poartă și rezolvator (5.9, BIL-39, BIL-40, BIL-45).
> 9. Pagina `/bilet/<cod>` (3.1, BIL-01 până la BIL-12, BIL-50): cardul biletului cu QR-ul desenat pe server (BIL-03), butonul „Descarcă biletul” simulat, cele cinci rânduri de stare, cardul „Plata în rate” (cu logica modulului 24), rândul-legătură către locație și locurile pentru blocurile celorlalte module, în ordinea BIL-11.
> 10. Pagina `/bilet/<cod>/locatie` (3.2, BIL-13, BIL-14, BIL-42 până la BIL-44, BIL-48, BIL-49): antet, cinci file, cardurile de acord cu butoane egale, starea „Locația e oprită”, harta participantului (3.2.7, 3.2.8), cozile, prietenii, aglomerația, sondajul la 5000 ms care se oprește pe fila ascunsă. Textele din dicționar identice cu cele din domeniu (7.15).
> 11. Serviciile pentru alte module (5.10).
> Reguli nenegociabile: nicio poziție nu se păstrează; fără acord nu se calculează nimic pentru acea persoană; Da și Nu sunt egale vizual; răspunsul la adăugarea unui prieten nu spune nimic despre cod; organizatorul primește doar celule de cel puțin 20 și totaluri; citirea nu scrie; fără geolocalizare reală; textele de acord spun că sunt text de demo; fără cratime lungi (em dash) în texte; diacritice cu virgulă (ș ț).
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.5. Gata când toate trec.

## 9. Prioritate la demo

**Important.** Biletul cu QR-ul este un moment-cheie (cel scanat la poartă, [14](14-acreditari-poarta-teren.md)) și pagina de locație cu acord explicit este un punct tare de confidențialitate, dar demo-ul principal (Event Control, QM, regia) nu depinde de ea. Biletul trebuie să existe oricum, fiindcă de la el se ajunge la Frontrow, la asistent și la rate.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | `/bilet/<cod>` cu cardul biletului (QR, cod, cinci rânduri de stare, „Descarcă biletul” simulat, notă), regula „nu există” pentru bilet străin, legătura către locație; pagina de locație doar cu cele două carduri de acord, starea „Locația e oprită” și cardul „Probă pentru demo”; colecția `locatie`, liniile de jurnal, operațiile `scena_locMe` și `scena_locSetConsent`; fără hartă, fără cozi | 4 până la 6 |
| Bun | Minim plus populația simulată pe celule, poziția determinist, harta participantului, fila „Baruri” cu cozile și ofertele, fila „Prieteni” cu cele trei coduri de demo, `scena_locOverview` cu lista albă, cardul „Plata în rate” | 10 până la 14 |
| Complet | Bun plus fila „Aglomerație”, scara de căldură, toate tastele și stările din 3.2, sursa „live” a celulelor din pinguri, serviciile pentru anunțuri, parteneri și emițător, traducerea EN completă și toate testele din secțiunea 7 | 18 până la 24 |

## Întrebări deschise

1. Biletul nu afișează ziua valabilă și soldul brățării (cum cerea schița de scop), deși câmpurile `valid_day` și `wristband_serial` există. Se adaugă sau rămâne ca în cod?
2. Textele de acord nu spun cât timp se păstrează datele și nu există ștergere automată; o versiune cu valoare juridică ar avea nevoie de un termen (cum ar trebui să arate?).
3. Linia unui acord adăugată de proprietar pe biletul altcuiva (sesiunea cu parolă) folosește adresa de pe bilet, fără a se nota în jurnal că a acționat proprietarul.
