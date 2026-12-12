# Modulul 23: Lansare cu coadă și anti-fraudă

Prioritate la demo: **important**. Depinde de: [05 Evenimente](05-evenimente.md), [24 Magazin, coș și plată simulată](24-magazin-cos-plata.md). Folosește și: [01 Poarta, rolurile, codurile QR](01-poarta-roluri-qr.md) (cine poate deschide ce pagină), [02 Magazia de date](02-magazie-date.md) (colecțiile, jurnalul, GraphQL, alocarea modelului), [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba, meniul, componentele paginii), [04 Start și „Pornește de la zero”](04-start-reset.md) (datele demo pe care se sprijină testele), [09 Consola: semnale](09-consola-semnale-creier.md) (semnalele „Ce arde azi” scoase din acest modul), [10 QM](10-qm.md) (unealta de informare despre zona anti-fraudă), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (notificările lansării), [18 Juridic](18-juridic.md) (regulile și contradicțiile pe care „Lansare într-o zi” le folosește), [20 Recomandări și suport](20-recomandari-suport.md) (oferte oprite pentru un fan cu risc), [32 Campanii de clipuri](32-campanii-clipuri.md) (clasamentul din care iese un fan cu risc), [37 Regie și scenarii demo](37-regie-scenarii.md) (scenariul „Lansare cu boți”).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături acolo unde aplicația are una. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Lansarea” este momentul în care organizatorul deschide o coadă pentru biletele lui; „sala de așteptare” este pagina `/lansare`; „bătaia” (în aplicație „tick”) este un pas al cozii; „banda” este una din cele două cozi (normală sau lentă); „încercarea” este un coș pe care cineva încearcă să-l plătească. Numele cu litere mici și liniuță jos (de exemplu `too_fast`, `last_tick`) sunt chei de date, nume de reguli sau de colecții: denumiri pe care le alegem noi, nu cod. Numele operațiilor GraphQL (de exemplu `scena_startLaunch`) sunt nume de API și se păstrează exact. Codurile de eroare (de exemplu `QUEUE_REQUIRED`) sunt valori ale câmpului `code` din răspunsuri și se păstrează exact. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Numele variabilelor de mediu sunt date, valorile lor nu apar nicăieri.

## 1. Scop

Modulul acesta apără biletele în ziua în care se pun în vânzare și le arată juriului. Face opt lucruri:

1. **Pornește și oprește o lansare.** Organizatorul apasă „Pornește lansarea” pe pagina „Anti-fraudă” și alege câte persoane intră în magazin la fiecare bătaie a cozii. Cât timp lansarea e pornită, magazinul cere dovada că cumpărătorul a stat la coadă. Cât timp e oprită, magazinul merge ca de obicei și nimic din acest modul nu se amestecă.
2. **Ține o sală de așteptare corectă** la `/lansare`: fiecare vizitator primește un loc într-o coadă care doar crește ca număr de ordine, vede câte persoane sunt înaintea lui, coada avansează singură la 3 secunde, iar când îi vine rândul primește o admitere valabilă 10 minute și este trimis în magazin.
3. **Poarta de la magazin.** Cât timp lansarea e pornită, adăugarea în coș cere o admitere validă, iar plasarea comenzii cere admiterea și apoi trece încercarea prin scor.
4. **Scor anti-fraudă explicabil.** Fiecare încercare de plată primește un scor de la 0 la 100, suma punctelor a șase reguli pe care un om le poate citi și le poate schimba. Scorul duce la una din trei decizii: „trece”, „verificare” (un pas în plus, cu un cod simulat de 6 cifre) sau „coadă lentă”. Nimeni nu e blocat definitiv de un automat: un om poate debloca un fan oricând, iar AI-ul nu dă scorul și nu blochează pe nimeni.
5. **Rețele de conturi.** Pagina „Anti-fraudă” grupează cumpărătorii legați printr-un dispozitiv, un card sau adrese de e-mail asemănătoare, în grupuri de cel puțin trei, cu valori mascate și o propoziție calculată în română. Un rezumat Claude este opțional și acceptat doar dacă nu inventează niciun număr.
6. **Simulare cu boți etichetați.** Organizatorul simulează o lansare cu oameni și boți inventați („Boți simulați de noi”) care trec prin aceleași funcții ca un cumpărător real. Rezultatul este determinist pentru aceeași sămânță. Tot ce se creează e marcat sintetic.
7. **Statistici și opriri.** Pagina arată din jurnal câți sunt în coadă, câți au fost admiși, câte bilete s-au vândut, câte încercări au fost oprite și de ce regulă, cu un tabel al încercărilor oprite și un buton „Deblochează”.
8. **„Lansare într-o zi”** la `/consola/lansare`: un organizator nou lipește regulamentul, lista de bilete și lista de produse; aplicația pregătește magazinul, regulile (prin Juridic), contradicțiile și o listă de verificare; nu publică nimic până când un om nu a confirmat totul. La publicare, biletele apar sub un cod nou de magazin, fără să atingă magazinul implicit.

### Non-scopuri

- Nu se încasează niciun ban și nu se citește niciun număr de card. „Amprenta de card” este un șir inventat; magazinul nu are câmp de card și nu trimite niciodată o amprentă.
- Codul de verificare de 6 cifre este simulat: se afișează în pagina de plată, nu se trimite pe telefon sau e-mail.
- Modulul nu blochează conturi definitiv, nu șterge conturi și nu accuză pe nimeni. Mesajele către cumpărător nu conțin cuvintele „fraudă”, „bot”, „suspect”, „hoț”, „blocat” sau „interzis”.
- Modelul (Claude) nu dă scoruri, nu ia decizii și nu propune blocarea cuiva. Poate doar rescrie propoziția unei rețele, iar rescrierea e primită numai dacă fiecare număr din ea există în fapte.
- Nu există o bază de date a dispozitivelor, nu există amprentare reală a browserului, nu există detectare de IP, de proxy sau de CAPTCHA. Dispozitivul este un identificator opac dintr-un cookie.
- „Lansare într-o zi” nu face plata, stocul real sau trimiterea de e-mailuri. Stocurile și prețurile publicate sunt de exemplu și marcate sintetice.
- Magazinul în sine (coș, cupoane, rate, comanda, biletul) este modulul [24](24-magazin-cos-plata.md). Aici sunt doar cârligele anti-fraudă ale lui.
- Regulile de risc nu se pot adăuga, șterge sau redenumi: se schimbă doar punctele și numerele celor șase reguli.

## 2. Cine îl folosește

Detaliile accesului pe rute sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01](01-poarta-roluri-qr.md). Aici rămâne ce contează pentru acest modul.

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Proprietar (sesiunea cu parolă) | Toate rutele modulului și toate operațiile GraphQL ale lui | Tot ce poate organizatorul și, în plus, poate deschide și `/lansare` | Nimic interzis |
| Organizator (sesiune de rol) | `/consola/anti-frauda`, `/consola/lansare`, operațiile `scena_*` ale modulului | Pornește și oprește lansarea, schimbă ritmul, admite „acum”, schimbă regulile și pragurile, deblochează fani, simulează, pregătește și publică o lansare, confirmă și respinge reguli | Poarta de roluri îi refuză `/lansare` (403): sala de așteptare este pagina clientului. Butonul „Deschide sala de așteptare” din consolă îl duce acolo doar pe proprietar; pentru organizator rămâne 403 (vezi precizarea din 6.3) |
| Client | `/lansare`, magazinul, `scena_launch`, `scena_queueStatus`, `scena_joinQueue`, operațiile de coș și comandă cu `context` | Intră în sala de așteptare, își vede locul, primește admiterea, cumpără; poate primi pasul de verificare sau mesajul de coadă lentă | Nu vede nicio pagină din consolă și nicio altă operație a modulului |
| Artist | Nimic din acest modul | | `/lansare` și rutele consolei dau 403 |
| Echipă | Nimic din acest modul | | La fel |
| Marketing | Nimic din acest modul | | La fel |
| Post (departament) | Nimic din acest modul | | `/consola/lansare` dă 403 (verificat în scenariul de browser 14) |
| Fără sesiune | Nimic | | Poarta îl trimite la parolă (pagini) sau dă 401 (rute API) |

Toate paginile consolei sunt „doar citire” când comutatorul global de doar citire este pornit ([02](02-magazie-date.md), [03](03-cadru-limba-tur.md)); acțiunile de pornire, oprire și publicare sunt scrieri și sunt refuzate atunci, cu aceeași stare ca restul aplicației.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (5), capturate din aplicația de referință:

- [/lansare · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=88-2) · 1440x900 · pagina 10 Public și altele
- [/lansare · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=149-2) · 375x812 · pagina 10 Public și altele
- [/consola/anti-frauda · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=42-2) · 1440x900 · pagina 05 Platformă
- [/consola/lansare · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=41-2) · 1440x900 · pagina 05 Platformă
- [/consola/anti-frauda [Regulile de risc] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=182-2) · 1440x1648 · pagina 05 Platformă
<!-- figma-end -->

### 3.0 Unde apar

| Element | Valoare |
|---|---|
| `/lansare` | Sala de așteptare. h1 „Sala de așteptare” / „The waiting room”. Titlul filei: „Sala de așteptare · Cue Drop” / „The waiting room · Cue Drop”. Deasupra titlului stă bara de proaspătă a clientului (indicatorul „actualizat acum X s”, din [11](11-mesaje-jurnal.md)). Lățime îngustă, o singură coloană. |
| `/consola/anti-frauda` | Pagina „Anti-fraudă”. h1 „Anti-fraudă” / „Anti-fraud” (cheia de meniu `nav.anti-frauda`). Titlul filei: „Anti-fraudă · Cue Drop” / „Anti-fraud · Cue Drop”. Element de meniu în grupul consolei, între „Lansare” și „Juridic”. |
| `/consola/lansare` | Pagina „Lansare într-o zi” (h1). Titlul filei: „Lansare · Cue Drop” / „Launch · Cue Drop”. Element de meniu „Lansare” / „Launch” (cheia `nav.lansare`), lângă „Integrare”. Poate primi `?cod=<codul magazinului>` ca să deschidă o anumită ciornă. |
| Magazinul (`/magazin`, `/cos`, `/plata-simulata`) | Bannerul de lansare (3.2), cardurile de coadă și blocul de verificare. Rutele magazinului sunt ale [modulului 24](24-magazin-cos-plata.md). |
| Telefon (lățime sub 768 px) | Toate cele trei pagini folosesc coloana de pagină și panourile din [../03-design.md](../03-design.md): panourile se așază unul sub altul. Pe „Anti-fraudă” panoul „Lansarea” rămâne primul, apoi tabelele; tabelele urmează regula tabelelor pe telefon din [../03-design.md](../03-design.md). |
| Culori | Starea nu se spune doar prin culoare: fiecare insignă are text („Pornită”, „Oprită”, „gata”, „de rezolvat”). |

### 3.1 `/lansare` Sala de așteptare

Scop: un cumpărător așteaptă să-i vină rândul și află unde este. Pagina nu cere nume, e-mail sau altceva.

De sus în jos:

| # | Element | Text RO / EN | Poziție | Acțiune / date | data-testid |
|---|---|---|---|---|---|
| 1 | Bara de proaspătă (rol client) | cea din [11](11-mesaje-jurnal.md) | deasupra titlului | spune dacă ecranul primește actualizări | |
| 2 | Titlul paginii (h1) | „Sala de așteptare” / „The waiting room” | sus | | |
| 3 | Subtitlul | „La o lansare cu mulți cumpărători, intrăm în magazin pe rând. Rândul este demonstrativ, iar în magazin plata este simulată și nu se încasează nimic.” / „At a launch with many shoppers, we let people into the shop one by one. The queue is a demonstration, and in the shop the payment is simulated and nothing is charged.” | sub titlu | | |
| 4 | Corpul (un singur card, în una din stările de mai jos) | | sub subtitlu | | |

**Stările corpului** (corpul se schimbă la fiecare interogare; prima interogare se face la încărcarea paginii, apoi la fiecare 3 secunde):

| Stare | Când | Conținut |
|---|---|---|
| Încărcare | înainte de primul răspuns | un singur rând „Se încarcă…” / „Loading…” |
| Nicio lansare | lansarea e oprită | card cu titlul „Nicio lansare nu e în desfășurare acum” / „No launch is under way right now”, textul „Sala de așteptare se deschide doar când organizatorul pornește o lansare. Magazinul e deschis oricum.” / „The waiting room opens only when the organiser starts a launch. The shop is open anyway.” și butonul-legătură „Mergi la magazin” / „Go to the shop” spre `/magazin` |
| Sesiune invalidă | identificatorul de sesiune din cookie nu e valid (8 la 100 de caractere: litere, cifre, `_`, `-`) | card cu titlul „Nu ți-am putut da un loc” / „We could not give you a place” și textul „Sesiunea din browser nu e validă. Șterge cookie-urile acestui site și încarcă din nou pagina.” / „The session in your browser is not valid. Clear this site's cookies and load the page again.” Nu se intră în coadă. |
| În coadă | locul există și nu e admis | card cu `aria-live` politicos: eticheta mică „Sala de așteptare” / „The waiting room” (pe banda lentă: „Coada de verificare” / „The review queue”); locul mare „Locul tău: {n}” / „Your place: {n}” (`data-testid` `queue-position`; n fără separator de mii); sub el: dacă n persoane înainte = 0: „Ești următorul.” / „You are next.”; = 1: „Mai e o persoană înaintea ta.” / „There is one person ahead of you.”; altfel „Mai sunt {n} persoane înaintea ta.” / „There are {n} people ahead of you.”; pe banda lentă, încă un paragraf „Comanda ta e în coada de verificare. N-ai greșit nimic: verificăm unele comenzi mai atent când sunt mulți cumpărători deodată.” / „Your order is in the review queue. You did nothing wrong: we look at some orders more closely when many shoppers arrive at once.”; la sfârșit, mereu, „Poți lăsa pagina deschisă. Se actualizează singură la fiecare 3 secunde și te trimite în magazin când îți vine rândul.” / „You can leave this page open. It updates by itself every 3 seconds and sends you to the shop when it is your turn.” |
| Admis | locul a devenit admitere | card cu titlul „Ți-a venit rândul” / „It is your turn”, textul „Te trimitem în magazin. Admiterea e valabilă 10 minute.” / „We are sending you to the shop. The admission is valid for 10 minutes.” și butonul-legătură „Mergi la magazin” / „Go to the shop”; în aceeași clipă pagina scrie cookie-ul jetonului și navighează la `/magazin` |

Comportament la încărcare, în ordine:

1. Pagina citește cookie-ul `scena_session`; dacă lipsește, creează un identificator aleatoriu (UUID) și îl scrie (valabil 1 zi). Același lucru pentru `scena_device` (valabil 365 de zile). Cookie-urile au `path=/`, `samesite=lax` și `secure` doar pe https. Nu sunt `httpOnly`, fiindcă le scrie pagina. Valorile se codifică pentru URL la scriere și se decodifică la citire.
2. Pagina trimite serverului identificatorul sesiunii (o acțiune de server) și primește starea. Prima interogare intră în coadă dacă lansarea e pornită.
3. Dacă răspunsul e „admis” și are jeton, scrie cookie-ul `scena_queue_token` (valabil 600 s) și navighează la `/magazin`; nu mai programează interogări.
4. Altfel programează următoarea interogare peste 3 secunde. O interogare care eșuează (rețea, eroare de server) nu arată nicio eroare și nu schimbă ecranul: se reia peste 3 secunde cu ce se vedea.
5. La părăsirea paginii interogările se opresc.
6. Dacă lansarea e oprită când pagina e deschisă, pagina arată „Nicio lansare…” și continuă să interogheze; când organizatorul pornește lansarea, ecranul trece singur în „În coadă”.

Telefon: același card, pe toată lățimea coloanei. Fără drept: clientul are drept; alt rol primește 403 de la poartă (2).

### 3.2 Magazinul în timpul lansării (partea acestui modul)

Aceste trei elemente aparțin paginilor magazinului ([24](24-magazin-cos-plata.md)) și se construiesc aici, fiindcă sunt cârligele anti-fraudei.

**a) Bannerul „Lansarea biletelor e în desfășurare”.** Apare în partea de sus a tuturor paginilor magazinului, în coloana centrală de lățime maximă 64 rem, numai când lansarea e pornită și vizitatorul nu are o admitere validă (cookie-ul jetonului lipsește, a expirat sau nu se potrivește cu sesiunea). Conținut, într-un card cu chenar de avertisment: titlul „Lansarea biletelor e în desfășurare”, textul „Ca să cumperi, intră întâi în sala de așteptare. Când îți vine rândul, te trimitem aici.” și butonul „Mergi la sala de așteptare” spre `/lansare`. Aplicația nu are variantă în engleză pentru acest banner: textul rămâne în română în ambele limbi (vezi 6.3).

**b) Cardurile de coadă** (deasupra butonului de adăugare în coș și deasupra butonului de plată, când un răspuns de eroare le cere). Textul vine din dicționar:

| Card | Când | Titlu RO / EN | Text RO / EN | Buton |
|---|---|---|---|---|
| Intră întâi la coadă | eroarea de coadă (`QUEUE_REQUIRED`) | „Intră întâi în sala de așteptare” / „Go to the waiting room first” | mesajul erorii: „Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul.” (se afișează mesajul primit de la server, în limba lui) | „Mergi la sala de așteptare” / „Go to the waiting room” spre `/lansare`; cardul are `role` „alert” |
| Coadă de verificare | eroarea de coadă lentă (`SLOW_QUEUE`) | „Comanda ta e în coada de verificare” / „Your order is in the review queue” | „Când sunt mulți cumpărători deodată, verificăm unele comenzi mai atent. N-ai greșit nimic și coșul tău rămâne păstrat. Vezi în sala de așteptare când îți vine rândul.” / „When many shoppers arrive at once, we look at some orders more closely. You did nothing wrong and your cart is kept. See in the waiting room when it is your turn.” | buton secundar „Vezi locul tău” / „See your place” spre `/lansare`; cardul are `role` „status” |

Dacă un răspuns are mai multe erori de acest fel, se arată una singură, cu prioritatea: coadă, apoi coadă lentă, apoi verificare. Eroarea de verificare nu are card: se arată în formularul de plată (c). Cardurile nu conțin niciodată cuvintele „fraudă”, „bot”, „suspect”, „hoț”, „blocat”, „interzis”.

**c) Blocul „Un pas de verificare, simulat”** din formularul de plată de la `/plata-simulata`. Apare numai când coșul are o verificare de făcut (decizia „verificare”, neverificată, nedeblocată). Conținut, într-un chenar de avertisment: titlul „Un pas de verificare, simulat” / „A verification step, simulated”; textul „Când sunt mulți cumpărători deodată, cerem un cod înainte de plată. Într-un magazin real ar veni pe telefon sau pe e-mail; în demo îl arătăm aici, ca să vezi pasul.” / „When many shoppers arrive at once, we ask for a code before payment. In a real shop it would come by phone or email; in the demo we show it here so you can see the step.”; rândul „Cod de verificare simulat: <cele 6 cifre, font monospațiat, mari, cu spațiere între cifre>” / „Simulated verification code: …”; eticheta „Scrie codul” / „Enter the code” și un câmp text (`id` `verification_code`, `name` `verification_code`, tastatură numerică, fără completare automată, cel mult 6 caractere). Butonul de plată rămâne „Plătește (simulat)” / „Pay (simulated)” („Se procesează…” / „Processing…” cât lucrează). Un cod greșit sau lipsă arată sub buton mesajul erorii de verificare.

### 3.3 `/consola/anti-frauda` Anti-fraudă

Scop: organizatorul pornește lansarea, o urmărește, vede cine a fost oprit și de ce, deblochează oameni, schimbă regulile și simulează.

Antet (de sus în jos):

| # | Element | Text RO / EN | Acțiune | data-testid |
|---|---|---|---|---|
| 1 | Titlu | „Anti-fraudă” / „Anti-fraud” | | |
| 2 | Buton-legătură secundar, în dreapta titlului | „Deschide sala de așteptare” / „Open the waiting room” | `/lansare` | |
| 3 | Subtitlu | „La o lansare, fiecare comandă primește un scor din reguli explicabile: trece, verificare suplimentară sau coadă lentă. Un om hotărăște.” / „At a launch, every order gets a score from explainable rules: pass, extra check or slow queue. A person decides.” | | |
| 4 | Secțiune pliată „Despre această pagină” / „About this page” | „La o lansare, cumpărătorii intră pe rând, iar fiecare comandă primește un scor din reguli pe care le poți citi. Trei decizii: trece, verificare suplimentară sau coadă lentă. AI-ul nu dă scorul și nu blochează pe nimeni; doar grupează și explică.” / „At a launch, buyers come in one by one, and every order gets a score from rules you can read. Three decisions: pass, extra check or slow queue. The AI does not give the score and blocks nobody; it only groups and explains.” | se deschide cu clic sau Enter | |

Conținutul se citește la fiecare cerere (nu din memoria paginii); cât se încarcă, apare un schelet de pagină.

**Rândul de patru cifre** (de la stânga la dreapta; sunt valorile de la pornirea lansării încoace, numărate din jurnal; dacă lansarea nu a pornit niciodată, de la începutul timpului):

| Etichetă RO / EN | Valoare | Notă sub cifră |
|---|---|---|
| „În coadă” / „In the queue” | `in_queue` | |
| „Admiși” / „Admitted” | `admitted` | |
| „Bilete vândute” / „Tickets sold” | `sold_tickets` | |
| „Încercări oprite” / „Attempts stopped” | suma deciziilor „verificare” și „coadă lentă” | „Decizii: {pass} au trecut, {check} au primit o verificare suplimentară, {slow} au intrat în coada lentă.” / „Decisions: {pass} passed, {check} got an extra check, {slow} went into the slow queue.” |

Sub cifre, o notă: „Numărate din jurnal, de la pornirea lansării.” / „Counted from the journal, since the launch started.” Dacă oricare din încercările oprite afișate e simulată, nota continuă cu un spațiu și „O parte din date vin din „Boți simulați de noi”.” / „Part of the data comes from "Bots simulated by us".” (eticheta etichetei: „Boți simulați de noi” / „Bots simulated by us”).

**Coloana „Lansarea”** (panou, primul în ordinea paginii):

| Element | Text RO / EN | Regulă |
|---|---|---|
| Titlul panoului | „Lansarea” / „The launch” + insignă „Pornită” / „Running” (verde) sau „Oprită” / „Stopped” (neutră) | |
| Subtitlu | „Coada avansează singură la fiecare 3 secunde cât timp cineva o ține deschisă. „Admite acum” mai dă un pas la cerere.” / „The queue moves by itself every 3 seconds while someone keeps it open. "Admit now" takes one more step on request.” | |
| Câmp numeric `admit_per_tick` | etichetă „Persoane admise la fiecare 3 secunde” / „People admitted every 3 seconds”; minim 1, maxim 1000, pas 1; valoarea inițială este ritmul curent (10 când lansarea n-a pornit niciodată) | întreg între 1 și 1000 |
| Buton principal | „Pornește lansarea” / „Start the launch” când e oprită; „Schimbă ritmul” / „Change the pace” când e pornită; dezactivat cât lucrează | trimite formularul |
| Mesaj de stare (rol „status”, verde la succes, roșu la eroare) | după pornire: „Lansarea e pornită. Intră {n} persoane la fiecare 3 secunde, plus una din coada lentă la al treilea ritm.” (n este ritmul; mesajul e doar în română) | erorile: textul erorii domeniului (5.10) |
| Bloc „Acțiuni rapide” / „Quick actions” (doar când lansarea e pornită) | buton secundar „Admite acum” / „Admit now”; buton de pericol „Oprește lansarea” / „Stop the launch” | „Admite acum” dă o bătaie la cerere; „Oprește lansarea” oprește lansarea; amândouă reîmprospătează pagina |

**Mesaj de pagină liniștită** (`data-testid` `af-quiet`): apare când nu există nicio încercare oprită sau nicio rețea. Conține, în ordine și despărțite de un spațiu, „Nicio încercare oprită până acum.” / „No attempt stopped so far.” (dacă nu e nicio încercare oprită) și „Nicio rețea găsită.” / „No network found.” (dacă nu e nicio rețea). Când există și încercări, și rețele, mesajul nu apare. Listele goale nu se desenează.

**Panoul „Încercări oprite”** / „Attempts stopped” (apare dacă există cel puțin o încercare oprită sau cel puțin o regulă cu numărătoare): titlu + insignă cu numărul rândurilor din tabel (galbenă dacă > 0, verde dacă 0), subtitlu „Nimeni nu e blocat definitiv de un automat: o verificare sau o coadă mai lentă, iar un om poate debloca.” / „Nobody is blocked for good by a machine: an extra check or a slower queue, and a person can unblock.”

Tabelul (cel mult 50 de rânduri, cele mai noi primele; dispare dacă nu sunt rânduri):

| Coloană RO / EN | Conținut |
|---|---|
| „Cumpărător” / „Buyer” | e-mailul mascat (prima literă, `***`, domeniul), de exemplu „a***@example.test”; dacă încercarea e simulată, insigna galbenă „Boți simulați de noi” / „Bots simulated by us” |
| „Scor” / „Score” | scorul, îngroșat |
| „Decizie” / „Decision” | insignă: „Verificare suplimentară” / „Extra check” (galbenă) sau „Coadă lentă” / „Slow queue” (neutră) |
| „Motive” / „Reasons” | listă: pentru fiecare motiv, eticheta regulii îngroșată, apoi „({n} puncte)” (formă cu numărătorul: „(1 punct)”, „(35 de puncte)”; EN „(35 points)”), apoi propoziția regulii în cuvinte (5.5), cu cifrele ei curente |
| „Stare” / „State” | una din: „Un om a deblocat contul”, „Verificat cu codul simulat”, „Așteaptă codul de verificare”, „Admis din coada lentă”, „În coada lentă” (doar în română, în ambele limbi) |
| „Acțiune” / „Action” | butonul „Deblochează” / „Unblock” (secundar), doar dacă cumpărătorul are profil de fan și starea nu e „Un om a deblocat contul” |

Sub tabel, dacă există numărători pe reguli, o secțiune pliată „După regulă” / „By rule” cu un tabel cu coloanele „Regula” / „Rule” și „Încercări oprite” / „Attempts stopped” (numeric): eticheta regulii și numărul, în ordinea numărului descrescător, la egalitate după id-ul regulii.

**Panoul „Rețele de conturi”** / „Account networks” (doar dacă există cel puțin o rețea): titlu + insignă galbenă cu numărul; subtitlu „Grupuri de cel puțin trei cumpărători legați printr-un dispozitiv, un card sau adrese de e-mail asemănătoare. Doar le grupăm și le explicăm; un om hotărăște. Valorile sunt mascate.” / „Groups of at least three buyers linked by a device, a card or similar e-mail addresses. We only group and explain them; a person decides. Values are masked.” Pentru fiecare rețea, un card cu: propoziția calculată (titlu), apoi „Legături: <tip> <valoare mascată>, …” / „Links: …” unde tipul se scrie „dispozitiv” / „device”, „card” / „card”, „e-mail” / „e-mail”; apoi o listă de fișe, câte una pe membru: eticheta mascată și, dacă membrul are profil de fan, butonul „Deblochează”. Pagina folosește propoziția calculată, nu rezumatul Claude.

**Secțiunea pliată „Regulile de risc”** / „Risk rules” (închisă implicit; `id` `reguli`): nota „Scorul de la 0 la 100 e suma punctelor regulilor care se aplică. Vine din reguli explicabile, nu din AI. Punctele și numerele se pot schimba.” / „The score from 0 to 100 is the sum of the points of the rules that apply. It comes from explainable rules, not from AI. The points and numbers can be changed.” Apoi câte un formular pentru fiecare din cele șase reguli, în ordinea din 4.8: titlul = eticheta regulii; sub el propoziția regulii în cuvinte; câmpul „Puncte” / „Points” (număr, 0 la 100, pas 1) și câte un câmp numeric pentru fiecare număr al regulii (minim 1, pas 1), cu etichetele din tabelul de mai jos; buton secundar „Salvează” / „Save”; mesajul de stare. Mesaj de succes: „Regula e salvată.” Eroare la regulă necunoscută: „Regula nu există.” Sub formulare, un bloc cu cele două praguri: „Verificare suplimentară de la scorul” / „Extra check from score” (minim 1, maxim 99) și „Coadă lentă de la scorul” / „Slow queue from score” (minim 2, maxim 100), butonul „Salvează pragurile” / „Save the thresholds”; succes „Pragurile sunt salvate.”

| Cheia numărului | Etichetă RO / EN |
|---|---|
| `seconds` | „Secunde” / „Seconds” |
| `max_carts` | „Coșuri permise” / „Baskets allowed” |
| `window_minutes` | „Minute” / „Minutes” |
| `max_emails` | „Adrese permise” / „Addresses allowed” |
| `max_buyers` | „Cumpărători permiși” / „Buyers allowed” |
| `default_limit` | „Limita implicită” / „Default limit” |

**Secțiunea pliată „Simulează o lansare”** / „Simulate a launch” (închisă implicit; `id` `simulare`): nota „{eticheta}: oameni și boți inventați trec prin aceleași funcții ca un cumpărător real. Boții sunt rapizi, folosesc puține dispozitive, adrese asemănătoare pe example.test și cer peste limită. Tot ce se creează e marcat sintetic.” / „{label}: made-up people and bots go through the same functions as a real buyer. Bots are fast, use few devices, similar addresses on example.test and ask for more than the limit. Everything created is marked synthetic.” (cu eticheta „Boți simulați de noi” / „Bots simulated by us”). Formularul: „Oameni” / „People” (0 la 2000, implicit 40), „Boți” / „Bots” (0 la 2000, implicit 30), „Sămânță” / „Seed” (întreg, implicit 1) și butonul „Simulează o lansare” / „Simulate a launch” („Se simulează…” / „Simulating…” cât lucrează), dezactivat cât lansarea e oprită; atunci sub el apare „Pornește lansarea mai sus, apoi simulează.” / „Start the launch above, then simulate.” Mesaj de succes: „Boți simulați de noi: {încercări} încercări, {comenzi} comenzi plasate, {oprite} oprite. Scor mediu: oameni {a}, boți {b}.” (doar română; oprite = verificare plus coadă lentă).

Stări: **gol** (nicio încercare, nicio rețea): „af-quiet” și patru cifre de 0 după lansare; **încărcare**: schelet; **eroare**: mesajul rămâne la formularul care a eșuat, restul paginii nu se schimbă; **telefon**: panourile se așază vertical; **fără drept**: poarta (403 sau trimitere la parolă).

### 3.4 `/consola/lansare` Lansare într-o zi

Scop: un organizator nou lipește trei texte și vede ce lipsește ca să publice; publicarea o face un om.

Antet: titlul „Lansare într-o zi” / „Launch in one day”; subtitlul „Un organizator nou lipește regulamentul, lista de bilete și lista de produse. Cue Drop pregătește magazinul, regulile și lista de contradicții, dar nu publică nimic până când un om nu a confirmat totul.” / „A new organiser pastes the regulation, the ticket list and the product list. Cue Drop prepares the shop, the rules and the list of contradictions, but publishes nothing until a person has confirmed everything.” Prima propoziție (până la primul „. ”) este vizibilă, restul stă sub „Despre această pagină” / „About this page”.

**Rândul de patru cifre** (apare doar când există o ciornă): 

| Etichetă RO / EN | Valoare | Notă |
|---|---|---|
| „Verificare înainte de publicare” / „Check before publishing” | „{gata} / {total}” puncte de listă făcute | „publicat” / „published” dacă e publicată, altfel „pregătit, nepublicat” / „prepared, not published” |
| „Bilete” / „Tickets” | numărul de bilete bune | „{n} cu erori” / „{n} with errors” dacă există linii cu erori de bilete (n = numărul de linii cu erori), altfel „{n} bune” / „{n} good” (n = biletele bune) |
| „Reguli în așteptare” / „Rules waiting” | numărul regulilor neconfirmate | |
| „Contradicții” / „Contradictions” | numărul contradicțiilor | |

**Coloana laterală „Verificare înainte de publicare”** (panou lateral al paginii, așezat după regula paginilor cu panou lateral din [../03-design.md](../03-design.md)):

- Fără ciornă: titlul panoului și textul „Nimic pregătit încă. Încarcă exemplul sau lipește cele trei texte și apasă „Pregătește lansarea”.” / „Nothing prepared yet. Load the example or paste the three texts and press "Prepare the launch".”
- Cu ciornă: subtitlul panoului are evenimentul (îngroșat), insigna de stare („publicat” verde sau „pregătit, nepublicat” galbenă), insigna „magazin: {cod}” / „shop: {code}” și „Organizator: {nume}” / „Organiser: {name}”. Ciorna afișată este cea cerută prin `?cod=` (codul magazinului); dacă cererea nu are `cod` sau codul nu există, cea mai nouă ciornă (după `created_at`, la egalitate după id). Dacă există mai multe ciorne: „Alte pregătiri:” / „Other drafts:” urmat de legături (numele evenimentului) spre `/consola/lansare?cod=<cod magazin>`.
- Lista de verificare: patru fișe în ordinea `rules`, `conflicts`, `lines`, `products`; fiecare are eticheta, o insignă „gata” / „done” (verde) sau „de rezolvat” / „to settle” (galbenă) și propoziția de detaliu (5.13). Textele vin din domeniu, în română, și se traduc prin glosarul din 3.5.
- Rândul „Limita de bilete pe persoană:” / „Ticket limit per person:” cu o insignă cu numărul, apoi „din regulament” / „from the regulation” sau „limita standard, fiindcă regulamentul nu spune altceva” / „the standard limit, because the regulation says nothing else”.
- Blocul „Acțiuni rapide” / „Quick actions”: dacă ciorna e publicată, insigna „Publicat” / „Published” și butonul „Deschide magazinul nou” / „Open the new shop” spre `/magazin?magazin=<cod magazin>`; altfel formularul cu butonul „Publică” / „Publish” (dezactivat cât lista nu e gata) și, când nu e gata, rândul „Nu poți publica încă: {ce}.” / „You cannot publish yet: {what}.” unde {ce} sunt etichetele punctelor deschise, cu litere mici, despărțite prin virgulă și spațiu (de exemplu „reguli de confirmat, contradicții de rezolvat”).

**Panoul „Cele trei texte”** / „The three texts” (în coloana principală, deasupra rezultatelor), un formular:

| Câmp | Etichetă RO / EN | Tip | Text ajutător |
|---|---|---|---|
| `organizer` | „Organizator” / „Organiser” | text, obligatoriu | |
| `event` | „Eveniment” / „Event” | text, obligatoriu | |
| `store_code` | „Codul magazinului” / „Shop code” | text, obligatoriu, fără majusculă automată | substituent „de exemplu: festivalul-meu” / „for example: my-festival” |
| `regulament` | „Regulamentul” / „The regulation” | zonă de text, 5 rânduri, obligatorie | substituent „Lipește textul regulamentului.” / „Paste the text of the regulation.” |
| `bilete` | „Lista de bilete” / „Ticket list” | zonă de text, 3 rânduri, obligatorie | sub etichetă: „Câte un bilet pe rând, cu punct și virgulă între câmpuri: nume; preț în lei; taxă în lei; stoc; zile; rate maxime (poate lipsi); data de început (an-lună-zi).” / „One ticket per line, with semicolons between the fields: name; price in lei; fee in lei; stock; days; maximum instalments (may be left out); start date (year-month-day).”; substituent „Acces general · 3 zile; 289,00; 10; 400; 3; 3; 2027-08-05” / „General access · 3 days; 289.00; 10; 400; 3; 3; 2027-08-05” |
| `produse` | „Lista de produse (poate rămâne goală)” / „Product list (may stay empty)” | zonă de text, 4 rânduri; ascunsă sub „Mai multe opțiuni” / „More options” | sub etichetă: „Câte un produs pe rând: nume; tip (transport, cazare, fast_lane, merch); preț în lei; stoc.” / „One product per line: name; type (transport, cazare (accommodation), fast_lane, merch); price in lei; stock.”; substituent „Autocar din Cluj-Napoca; transport; 70; 40” / „Coach from Cluj-Napoca; transport; 70; 40” |

Butoane: „Pregătește lansarea” / „Prepare the launch” (principal; „Se pregătește…” / „Preparing…” cât lucrează, dezactivat) și „Încarcă exemplul” / „Load the example” (discret; completează cele șase câmpuri cu exemplul din 4.8, fără să trimită). Sub ele, nota „Încarcă exemplul: Exemplul e un festival inventat, cu o contradicție în regulament și o linie greșită în lista de bilete.” / „Load the example: The example is an invented festival, with one contradiction in the regulation and one wrong line in the ticket list.” (prefixul urmat de două puncte e eticheta butonului). Mesajul de stare (rol „status”): la succes „Pregătit: {bilete} bilete, {produse} produse, {reguli} reguli de confirmat. Nimic nu e publicat încă.” / „Prepared: {tickets} tickets, {products} products, {rules} rules to confirm. Nothing is published yet.”, la eroare textele erorilor lipite cu un spațiu (traduse în EN prin glosar), sau, dacă alocarea modelului e epuizată, „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.” Dacă modelul n-a răspuns, nota din [02](02-magazie-date.md) se adaugă după mesajul de succes (de exemplu „Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.” / „The model could not answer, so this answer comes from the rules, without the model.”).

**Rezultatele** (sub formular; apar numai cu ciornă):

1. Panoul „Bilete” / „Tickets”: titlul are insigna „{n} bune” / „{n} good” și, dacă există erori de bilete, insigna roșie „{n} cu erori” / „{n} with errors”; subtitlul „Stocurile și prețurile sunt de exemplu: la publicare produsele sunt marcate sintetice.” / „The stocks and the prices are examples: when published, the products are marked synthetic.” Tabelul biletelor bune (apare dacă există) cu coloanele „Linia” / „Line”, „Bilet” / „Ticket”, „Preț” / „Price”, „Taxă” / „Fee”, „Stoc” / „Stock”, „Zile” / „Days”, „Rate” / „Instalments”, „Începe” / „Starts”. Celulele: numărul liniei, numele, prețul ca „289 RON” sau „389,50 RON” (în EN „389.50 RON”), taxa la fel (în bani rotunjiți: 12,5 devine „12,50 RON”), stocul, zilele, ratele maxime sau „-” când lipsesc, data ca „5 august 2027” / „5 August 2027”. Sub tabel, câte un rând de eroare (rol „alert”, roșu) pentru fiecare linie greșită de bilete: „Lista de bilete, linia {n}: {mesaj}” / „Ticket list, line {n}: {message}”, apoi pentru produse „Lista de produse, linia {n}: {mesaj}” / „Product list, line {n}: {message}”. Dacă există produse: titlul „Alte produse ({n}), marcate „exemplu”” / „Other products ({n}), marked "example"” și un tabel cu „Linia”, „Produs” / „Product”, „Tip” / „Type” („transport”, „cazare” / „accommodation”, „fast lane”, „merch”), „Preț”, „Stoc”.
2. Panoul „Reguli în așteptare” / „Rules waiting” (doar dacă există reguli neconfirmate; insignă galbenă cu numărul): pentru fiecare regulă, insigna cu valoarea, insigna cu numele regulii în cuvinte (numele vine din dicționarul regulilor din [18](18-juridic.md); cheia brută la `title`), citatul „„{propoziția din regulament}”” și butoanele „Confirmă” / „Confirm” (confirmă regula) și „Deschide în Juridic” / „Open in Legal” (secundar, spre `/consola/juridic`).
3. Panoul „Contradicții” / „Contradictions” (doar dacă există; insignă galbenă): pentru fiecare contradicție, „Aceeași regulă, valori diferite:” / „The same rule, different values:” plus insigna numelui regulii; pentru fiecare regulă implicată: insigna valorii, citatul și butonul secundar „Respinge această regulă” / „Reject this rule”; la sfârșit nota „Nu alegem noi: respinge regula greșită sau corectează regulamentul și pregătește din nou.” / „We do not choose: reject the wrong rule or correct the regulation and prepare again.”

Cheile `ln.rules.none` („Toate regulile din regulament sunt confirmate.” / „All the rules of the regulation are confirmed.”) și `ln.conflicts.none` („Regulamentul nu se contrazice singur.” / „The regulation does not contradict itself.”) există în dicționar, dar pagina nu le arată: fără reguli în așteptare sau fără contradicții panoul respectiv nu se desenează, iar lista de verificare spune deja același lucru.

Stări: **gol**: fără ciornă, fișa „Nimic pregătit încă…” și formularul gol; **încărcare**: antetul, cifrele, coloana laterală și rezultatele se încarcă separat (fiecare fără schelet, doar rezultatele au schelet de pagină); **eroare**: mesajul formularului; **telefon**: panourile se așază vertical, coloana „Verificare” înaintea formularului; **fără drept**: 403 de la poartă (clientul, artistul, echipa, marketingul și postul nu intră).

### 3.5 Glosarul englez al mesajelor de domeniu

Mesajele scrise de domeniu în română (cele din lista de verificare, din erorile de pe linii și din refuzurile formularului) se afișează în engleză prin tabelul de mai jos când limba e engleza. Un mesaj care nu e în tabel se afișează neschimbat. Mesajele mai multor probleme ale aceleiași linii, lipite cu un spațiu, se traduc bucată cu bucată (se desparte după fiecare punct urmat de o literă mare).

| Română | Engleză |
|---|---|
| Scrie numele organizatorului. | Write the name of the organiser. |
| Scrie numele evenimentului. | Write the name of the event. |
| Codul magazinului are 2 până la 30 de litere mici, cifre sau cratime, de exemplu dealul-verde. | The shop code has 2 to 30 lowercase letters, digits or hyphens, for example dealul-verde. |
| Lipește textul regulamentului. | Paste the text of the regulation. |
| Lipește lista de bilete, câte unul pe linie. | Paste the list of tickets, one per line. |
| Listele sunt prea lungi. Poți lipi cel mult 100.000 de caractere în fiecare. | The lists are too long. You can paste at most 100,000 characters in each. |
| Numele biletului lipsește sau e prea lung. | The ticket name is missing or too long. |
| Prețul trebuie să fie un număr mai mare ca 0, în RON, de exemplu 199,50. | The price must be a number greater than 0, in RON, for example 199.50. |
| Taxa trebuie să fie un număr în RON, zero sau mai mare, de exemplu 7,50. | The fee must be a number in RON, zero or more, for example 7.50. |
| Stocul trebuie să fie un număr întreg, zero sau mai mare. | The stock must be a whole number, zero or more. |
| Numărul de zile trebuie să fie un număr întreg între 1 și 14. | The number of days must be a whole number between 1 and 14. |
| Ratele maxime trebuie să fie un număr întreg între 2 și 12, sau câmpul rămâne gol. | The maximum instalments must be a whole number between 2 and 12, or the field stays empty. |
| Data de început trebuie scrisă AAAA-LL-ZZ, de exemplu 2027-07-08. | The start date must be written YYYY-MM-DD, for example 2027-07-08. |
| Numele produsului lipsește sau e prea lung. | The product name is missing or too long. |
| Prețul trebuie să fie un număr în RON, de exemplu 150 sau 150,50. | The price must be a number in RON, for example 150 or 150.50. |
| Reguli de confirmat | Rules to confirm |
| Contradicții de rezolvat | Contradictions to settle |
| Linii de bilete cu erori | Ticket lines with errors |
| Produse verificate | Products checked |
| Regulamentul nu a dat nicio regulă de confirmat. | The regulation gave no rule to confirm. |
| Nicio contradicție între regulile regulamentului. | No contradiction between the rules of the regulation. |
| Toate liniile din lista de bilete sunt bune. | All the lines of the ticket list are fine. |
| Niciun bilet bun în listă, deci nu e nimic de publicat. | No good ticket in the list, so there is nothing to publish. |

Forme cu număr sau nume (locul `$1` și `$2` ia valoarea din textul românesc):

| Română | Engleză |
|---|---|
| Pregătirea $1 nu există. | The draft $1 does not exist. |
| Magazinul „$1” a fost deja publicat. | The shop "$1" has already been published. |
| Magazinul „$1” există deja. Alege alt cod. | The shop "$1" already exists. Choose another code. |
| Produsul $1 există deja în catalog. | The product $1 is already in the catalogue. |
| Numele organizatorului și al evenimentului pot avea cel mult $1 de caractere. | The names of the organiser and of the event can have at most $1 characters. |
| Linia are $1 câmpuri, iar un bilet se scrie așa: nume; preț RON; taxă RON; stoc; zile; rate maxime (poate lipsi); data de început. | The line has $1 fields, and a ticket is written like this: name; price RON; fee RON; stock; days; maximum instalments (may be left out); start date. |
| Linia are $1 câmpuri, iar un produs se scrie așa: nume; tip; preț RON; stoc. | The line has $1 fields, and a product is written like this: name; type; price RON; stock. |
| Biletul „$1” apare și pe linia $2. | The ticket "$1" also appears on line $2. |
| Tipul „$1” nu există. Alege unul dintre: $2. | The type "$1" does not exist. Choose one of: $2. |
| $1 din $2 reguli confirmate. | $1 of $2 rules confirmed. |
| 1 contradicție stă în picioare. | 1 contradiction is still standing. |
| $1 contradicții stau în picioare. | $1 contradictions are still standing. |
| 1 linie are erori și nu intră în magazin până nu o corectezi. | 1 line has errors and does not go into the shop until you correct it. |
| $1 linii au erori și nu intră în magazin până nu o corectezi. | $1 lines have errors and do not go into the shop until you correct them. |
| 1 linie din lista de produse are erori. | 1 line of the product list has errors. |
| $1 linii din lista de produse au erori. | $1 lines of the product list have errors. |
| 1 bilet și 1 produs de verificat înainte de publicare. | 1 ticket and 1 product to check before publishing. |
| 1 bilet și $1 produse de verificat înainte de publicare. | 1 ticket and $1 products to check before publishing. |
| $1 bilete și 1 produs de verificat înainte de publicare. | $1 tickets and 1 product to check before publishing. |
| $1 bilete și $2 produse de verificat înainte de publicare. | $1 tickets and $2 products to check before publishing. |

Mesajele de pe pagina „Anti-fraudă” (starea încercărilor, etichetele regulilor, propozițiile regulilor, mesajele de succes ale formularelor și erorile domeniului pentru reguli, praguri, ritm și simulare) nu au variantă în engleză în aplicație și rămân în română în ambele limbi. Textele din dicționar (3.3) sunt traduse.

## 4. Date

Colecțiile sunt cele din [02](02-magazie-date.md), secțiunea 4.2, cu numele lor snake_case: `launch`, `queue`, `counters`, `risk_rules`, `risk_config`, `attempts`, `drafts`. Entitățile comune (fani, reguli, documente, produse, beneficii, coșuri, comenzi, bilete, jurnal) sunt în [../04-date.md](../04-date.md) și în [02](02-magazie-date.md), secțiunea 4.3. Aici sunt formele proprii acestui modul.

### 4.1 Ce citește și ce scrie modulul

| Colecție | Cheia | Ce ține | Scrie | Citește |
|---|---|---|---|---|
| `launch` | `state` | comutatorul lansării | pornirea, oprirea, schimbarea ritmului | poarta, sala, consola, semnalele, QM |
| `queue` | id-ul sesiunii | un loc în coadă sau o admitere | intrarea în coadă, bătaia, mutarea în banda lentă, golirea la pornire | sala, poarta, consola, simularea |
| `counters` | `seq`, `ticks`, `last_tick` | numărul de ordine din coadă, bătăile și momentul ultimei | coada | coada |
| `risk_rules` | id-ul regulii | doar regulile schimbate de organizator (restul vin din valorile implicite) | „Salvează” | scorul, consola |
| `risk_config` | `thresholds` | cele două praguri, doar dacă au fost schimbate | „Salvează pragurile” | scorul, consola |
| `attempts` | id-ul coșului | o încercare scorată, cu motivele ei | poarta la plasarea comenzii, simularea | poarta, consola, rețelele, semnalele, QM |
| `drafts` | `launch:<codul magazinului>` | ciorna „Lansare într-o zi” | pregătirea, publicarea | pagina Lansare, semnalele |
| `fans` | id-ul fanului | `risk_score` al fanului se ridică la încercările lui scorate și se pune pe 0 la deblocare | înregistrarea încercării, deblocarea | oferte ([20](20-recomandari-suport.md)), clasament ([32](32-campanii-clipuri.md)) |
| `rules`, `documents` | id | regulamentul ciornei și regulile lui (modulul [18](18-juridic.md)) | pregătirea (prin Juridic), confirmarea, respingerea, publicarea | lista de verificare, scorul |
| `products`, `benefits` | sku, id | biletele și produsele noului magazin | publicarea | magazinul ([24](24-magazin-cos-plata.md)) |
| `carts`, `orders`, `tickets`, `coupons` | | coșul încercării, comenzile și biletele cumpărătorului, proprietarul cuponului | nu scrie | scorul |
| jurnalul | | evenimentele din 4.9 | toate | statisticile |

### 4.2 Un loc în coadă (colecția `queue`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `session_id` | text | da | cheia: identificatorul sesiunii din cookie | `3f1c...` (UUID) sau `sim1-h0` |
| `lane` | `normal` sau `slow` | da | banda | `normal` |
| `seq` | număr întreg | da | locul în rând: crește la fiecare intrare, niciodată nu scade și nu se refolosește | 14 |
| `joined_at` | moment ISO | da | când a intrat | `2026-11-26T12:00:00.000Z` |
| `admitted_at` | moment ISO sau nul | da | când a fost admis; nul cât așteaptă | |
| `expires_at` | moment ISO sau nul | da | cu 10 minute după `admitted_at`; nul cât așteaptă | |
| `synthetic` | adevărat/fals | da | adevărat pentru simulare | fals pentru un vizitator real |

Starea unui loc se calculează, nu se păstrează: `absent` (sesiunea nu e în coadă), `waiting` (neadmisă), `admitted` (admisă și `expires_at` e în viitor), `expired` (admisă și `expires_at` a trecut sau a sosit). Răspunsul stării unei sesiuni (`scena_queueStatus`, `status` din `scena_joinQueue`): `position` (1 pentru următorul de admis; 0 când e admisă sau absentă), `ahead` (câți sunt înaintea lui în aceeași bandă), `admitted` (adevărat/fals), `token` (jetonul de admitere, doar când e admis), `state` (`absent`, `waiting`, `admitted`, `expired`), `lane` (`normal`, `slow` sau nul).

### 4.3 Starea lansării și contoarele

Colecția `launch`, cheia `state`: `active` (adevărat/fals), `admit_per_tick` (întreg de la 1 la 1000), `started_at` (moment ISO sau nul). Fără intrare în magazie, starea este: oprită, ritm 10, `started_at` nul.

Contoarele (colecția `counters`, valori numere întregi, lipsa unui contor înseamnă 0):

| Cheie | Sens | Când se schimbă |
|---|---|---|
| `seq` | ultimul număr de ordine dat | crește cu 1 la fiecare intrare în oricare bandă; nu se pune pe 0 la pornirea unei lansări |
| `ticks` | câte bătăi au avut loc în lansarea curentă | crește cu 1 la fiecare bătaie (automată sau „Admite acum” sau simulare); 0 la pornirea unei lansări |
| `last_tick` | momentul ultimei bătăi automate, în milisecunde de la 1 ianuarie 1970 UTC | scris la fiecare bătaie automată; 0 la pornirea unei lansări |

### 4.4 O încercare scorată (colecția `attempts`)

Cheia este id-ul coșului. Valoarea are un obiect `attempt` și rezultatul scorării.

Câmpurile lui `attempt`:

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `session_id` | text | sesiunea din cookie (gol dacă nu există) | `sesiune-de-test-1` |
| `device_id` | text | dispozitivul din cookie; fără cookie, `fara-dispozitiv:<sesiunea>` | `dev-test-1` |
| `card_fingerprint` | text sau nul | șir opac inventat, niciodată un număr de card; magazinul web nu-l trimite, simularea și GraphQL îl pot trimite | `fp-sim1-0` |
| `email` | text | e-mailul coșului | `om.calm@example.test` |
| `name` | text | numele afișat al fanului dacă există, altfel partea dinaintea `@` | `om.calm` |
| `cart_id` | text | coșul | |
| `started_at` | moment ISO | când a fost creat coșul (din jurnal, evenimentul de creare a coșului); dacă jurnalul nu-l are, momentul trimiterii | |
| `submitted_at` | moment ISO | momentul încercării de plată | |
| `quantity` | număr întreg | numărul de bilete din coș (doar produsele din grupa de bilete) | 9 |
| `coupon_code` | text sau nul | primul cupon aplicat | `ANDRU27` |

Rezultatul scorării:

| Câmp | Tip | Sens |
|---|---|---|
| `score` | întreg 0 la 100 | suma punctelor, plafonată la 100 |
| `reasons` | listă de `{rule, label, points}` | regulile care s-au aplicat, în ordinea din lista regulilor |
| `decision` | `trece`, `verificare` sau `coada_lenta` | |
| `scored_at` | moment ISO | |
| `verification_code` | 6 cifre sau nul | codul simulat, doar la decizia `verificare` |
| `verified` | adevărat/fals | s-a introdus codul corect |
| `cleared` | adevărat/fals | un om a deblocat fanul după această încercare; nu mai contează pentru scorul fanului |
| `synthetic` | adevărat | mereu |
| `simulated` | adevărat/fals | făcută de simulare |

### 4.5 Regulile de risc și pragurile

Regulă (`risk_rules`, doar cele schimbate): `id`, `label`, `points` (întreg 0 la 100), `params` (obiect cu numere întregi de la 1 la 10000, cheile fixe ale regulii). Valorile implicite sunt în 4.8. Praguri (`risk_config`, cheia `thresholds`): `verificare` (întreg), `coada_lenta` (întreg), cu `1 <= verificare < coada_lenta <= 100`. Regulile se întorc mereu în ordinea fixă: `too_fast`, `shared_device`, `shared_card`, `similar_email`, `over_limit`, `own_code`.

### 4.6 Ciorna „Lansare într-o zi” (colecția `drafts`)

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `id` | text | `launch:` urmat de codul magazinului | `launch:dealul-verde` |
| `organizer`, `event` | text | cum au fost scrise, fără spații la capete | `Asociația Dealul Verde (inventată)` |
| `store_code` | text | cod în litere mici | `dealul-verde` |
| `products` | listă | biletele bune, fiecare cu `line`, `name`, `price` (bani), `fee_amount` (lei, număr cu zecimale), `stock`, `nr_of_days`, `installments_max_count` (sau nul), `starts_on` (`AAAA-LL-ZZ`), `sku` | |
| `benefits` | listă | produsele bune: `line`, `name`, `kind`, `value` (bani), `stock` | |
| `ticket_errors`, `product_errors` | liste de `{line, message}` | liniile greșite | |
| `document_id`, `document_name` | text | documentul regulamentului din Juridic și numele lui `Regulament · <eveniment> · <cod>` | |
| `rule_ids` | listă de text | regulile extrase | |
| `ticket_limit` | întreg | biletele pe persoană | 5 |
| `ticket_limit_source` | `regulament` sau `implicit` | de unde vine limita | `regulament` |
| `conflicts` | listă | contradicțiile (forma din [18](18-juridic.md)); pagina le recalculează la fiecare cerere | |
| `checklist` | listă de `{key, label, done, detail}` | instantaneul de la pregătire; pagina și API-ul îl recalculează | |
| `status` | `pregatit` sau `publicat` | | |
| `created_at`, `published_at` | moment ISO, moment ISO sau nul | | |

### 4.7 Cookie-urile și jetonul

| Nume | Valoare | Durată | Cine îl scrie |
|---|---|---|---|
| `scena_session` | identificator opac (UUID aleatoriu) | 1 zi | sala de așteptare |
| `scena_device` | identificator opac (UUID aleatoriu) | 365 de zile | sala de așteptare |
| `scena_queue_token` | jetonul de admitere | 600 s | sala de așteptare, la admitere |

Aceste nume sunt distincte de cookie-ul sesiunii Buclei (`scena_sid`, modulul [33](33-bucla.md)). Jetonul are forma `<expirarea în milisecunde de la 1 ianuarie 1970>.<semnătura: 64 de cifre hexazecimale>`; semnătura este HMAC-SHA256 peste textul `<sesiunea>.<expirarea>` cu secretul cozii (LAN-11).

### 4.8 Datele demo exacte

**a) Cele șase reguli implicite** (ordinea e fixă):

| `id` | Etichetă (verbatim) | Puncte | Numere (cheie: valoare) | Propoziția regulii (verbatim, cu numerele curente) |
|---|---|---|---|---|
| `too_fast` | „Cumpărare prea rapidă” | 35 | `seconds`: 8 | „Coșul a fost trimis în mai puțin de {seconds} secunde de la creare.” |
| `shared_device` | „Mai multe coșuri de pe același dispozitiv” | 30 | `max_carts`: 3, `window_minutes`: 10 | „Mai mult de {max_carts} coșuri de pe același dispozitiv în {window_minutes} minute.” |
| `shared_card` | „Același card pe mai multe adrese de e-mail” | 30 | `max_emails`: 2 | „Aceeași amprentă de card pe comenzi cu mai mult de {max_emails} adrese de e-mail diferite.” |
| `similar_email` | „Adrese de e-mail asemănătoare” | 25 | `max_buyers`: 2 | „Adrese de e-mail care diferă doar prin puncte, partea după „+” sau cifre la final, folosite de mai mult de {max_buyers} cumpărători.” |
| `over_limit` | „Peste limita de bilete pe persoană” | 40 | `default_limit`: 6 | „Biletele persoanei, cele din comenzi plus cele din coș, trec de limită. Limita e regula confirmată „tickets.limit”, iar fără ea este de {default_limit}.” |
| `own_code` | „Codul propriu folosit de cumpărător” | 20 | niciunul | „Codul personal al cumpărătorului e aplicat pe comanda lui.” |

**b) Pragurile implicite:** `verificare` 40, `coada_lenta` 70. **Ritmul implicit:** 10 persoane la o bătaie. **Bătaia automată:** la 3000 ms. **Admiterea:** 10 minute (600000 ms). **Banda lentă:** o persoană la a treia bătaie. **Limita implicită de bilete:** 6. **Ritm maxim:** 1000. **Simulare, maxim:** 2000 de oameni și 2000 de boți. **Reținerea unui fan:** de la risc 60 (regula din [20](20-recomandari-suport.md) și [32](32-campanii-clipuri.md)). **Un scor contează pentru fan:** 24 de ore.

**c) Momentul testelor:** `2026-11-26T12:00:00Z` (toate testele de domeniu și cele de GraphQL ale modulului).

**d) „Încercarea calmă” a testelor:** `session_id` `s<n>`, `device_id` `dev<n>`, `card_fingerprint` nul, `email` `persoana<n>.nume@example.test`, `name` `Persoana <n>`, `cart_id` `cart<n>`, `started_at` cu 60 de secunde înaintea momentului testului, `submitted_at` momentul testului, `quantity` 1, `coupon_code` nul (n crește la fiecare încercare creată). Un test schimbă doar câmpul de care are nevoie.

**e) Scena magazinului** (testele porții): lansare pornită cu ritm 5; sesiunea `sesiune` intră în coadă și e admisă; coșul se creează cu un minut înaintea momentului testului (un om, nu un bot), conține produsul `BEACHPLEASE_2027_GA` în cantitatea cerută și e-mailul `cumparator@example.test`; contextul este sesiunea `sesiune`, dispozitivul `dispozitiv-1` și jetonul. Produsul și datele de bază sunt cele din [04](04-start-reset.md), secțiunile 4.4 la 4.7 (între altele: produsul `BEACHPLEASE_2027_GA` costă 875,55 lei și are taxa de rezervare de 100 de lei pe bilet; fanul `fan.demo@example.test` are numele „Fan demo”; `fan:demo` este proprietarul cuponului `ANDRU27`). Testele de domeniu ale porții, scorului, cozii și simulării pornesc de la magazia semănată cu catalogul, cupoanele și fanii, fără nicio comandă. Testele de GraphQL și cele de efecte pornesc de la aceeași magazie plus cei trei cumpărători demo (Ioana Vasilescu, Matei Drăgan, Sara Popescu, comenzile `SCN-000001` la `SCN-000003`), de aceea prima comandă nouă a testelor de GraphQL are numărul `SCN-000004`. Cu semănarea completă din [04](04-start-reset.md) (opt comenzi) prima comandă nouă ar avea numărul `SCN-000009`.

**f) Fanii testelor de efecte:** `matei.dragan@example.test` (Matei Drăgan, 4 bilete semănate); `ioana.vasilescu@example.test` (Ioana Vasilescu, loc 6 în clasamentul campaniei semănate, înainte de risc; `oana.cristea@example.test` are tot locul 6 după ce Ioana iese). Campania de clipuri a testelor „clasament” are trei participanți: Ana 30000, Bogdan 20000, Carmen 10000 de vizualizări, la momentul `2026-12-30T00:00:00Z`.

**g) Exemplul „Festivalul Dealul Verde 2027”.** Câmpurile se completează cu „Încarcă exemplul”:

| Câmp | Valoare |
|---|---|
| `organizer` | `Asociația Dealul Verde (inventată)` |
| `event` | `Festivalul Dealul Verde 2027` |
| `store_code` | `dealul-verde` |

`regulament` (liniile, în ordine; liniile goale despart articolele):

1. Regulamentul Festivalului Dealul Verde 2027
2. Document inventat pentru demo. Festivalul, organizatorul și toate numele sunt fictive.
3. Articolul 1. Obiectul regulamentului.
4. Prezentul regulament se aplică Festivalului Dealul Verde 2027, organizat de Asociația Dealul Verde.
5. Articolul 2. Limita de bilete.
6. O persoană poate cumpăra maximum 5 bilete într-o singură comandă.
7. Articolul 3. Check-in.
8. Taxa de check-in este de 30 RON pe bilet.
9. Articolul 4. Personalizarea biletului.
10. Biletul se personalizează cu numele participantului până la 20 iulie 2027.
11. Articolul 5. Rambursarea biletului.
12. Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.
13. Articolul 6. Rambursarea la ghișeu.
14. Cererea de rambursare depusă la ghișeul festivalului se primește în termen de 30 zile de la achiziția biletului.
15. Articolul 7. Vârsta de acces.
16. Accesul este permis persoanelor cu vârsta de minimum 16 ani împliniți.
17. Articolul 8. Programul ghișeelor.
18. Ghișeele sunt deschise între 10:00 și 18:00.
19. Articolul 9. Brățara.
20. Soldul rămas pe brățară se rambursează în termen de 20 zile după încheierea festivalului.

`bilete` (patru linii):

| Linia | Text |
|---|---|
| 1 | `Acces general · 3 zile; 289,00; 10; 400; 3; 3; 2027-08-05` |
| 2 | `Acces general plus · 3 zile; 389,50; 10; 150; 3; 3; 2027-08-05` |
| 3 | `Bilet de o zi · sâmbătă; 129; 5; 300; 1; 2027-08-06` |
| 4 | `Bilet VIP · 3 zile; foarte scump; 20; 50; 3; 2027-08-05` (prețul nu e număr: linia e greșită) |

`produse` (cinci linii): `Autocar din Cluj-Napoca; transport; 70; 40`, `Autocar din Brașov; transport; 60; 30`, `Loc de camping lângă scenă; cazare; 120; 50`, `Fast lane · acces rapid; fast_lane; 45; 200`, `Tricou Dealul Verde; merch; 80; 100`.

Rezultatul pregătirii acestui exemplu (extractorul de reguli al [modulului 18](18-juridic.md), fără model): 3 bilete bune, 1 linie de bilete cu eroare (linia 4, mesajul începe cu „Prețul”), 5 produse, 0 erori de produse, 8 reguli de confirmat, în ordinea propozițiilor, ca perechi cheie și valoare: `tickets.limit` „5”, `checkin.fee` „30 RON”, `personalize.deadline` „2027-07-20”, `refund.deadline` „14 zile”, `refund.deadline` „30 zile”, `age` „16”, `other.time` „10:00”, `wristband.deadline` „20 zile”; sku-urile `DEALUL_VERDE_ACCES_GENERAL_3_ZILE` (28900 de bani, taxă 10 lei, stoc 400), `DEALUL_VERDE_ACCES_GENERAL_PLUS_3_ZILE` (38950, 10, 150), `DEALUL_VERDE_BILET_DE_O_ZI_SAMBATA` (12900, 5, 300); beneficiile cu valorile 7000, 6000, 12000, 4500 și 8000 de bani (transport, transport, accommodation, fast_lane, merch); lista de verificare inițială cu detaliile „0 din 8 reguli confirmate.”, „1 contradicție stă în picioare.”, „1 linie are erori și nu intră în magazin până nu o corectezi.” și „3 bilete și 5 produse de verificat înainte de publicare.” (ultimul punct, `products`, este deja făcut); o contradicție (cheia `refund.deadline`, valorile „14 zile” și „30 zile”), limita 5 din regulament. Mesajul de pe pagină: „Pregătit: 3 bilete, 5 produse, 8 reguli de confirmat. Nimic nu e publicat încă.” Cu linia 4 corectată (de exemplu „499” în loc de „foarte scump”), contradicția rezolvată prin respingerea uneia din cele două reguli și celelalte reguli confirmate, ciorna se publică și catalogul magazinului `dealul-verde` are 4 bilete și 5 produse.

**h) Textele testelor „Lansare într-o zi”** (altele decât exemplul): regulamentul de test are cinci propoziții: „Regulamentul festivalului de test.”, „Un cumpărător poate lua maximum 4 bilete.”, „Cererea de rambursare se depune în termen de 14 zile de la achiziție.”, „Cererea de rambursare se depune în termen de 30 zile de la achiziție.”, „Taxa de check-in este de 20 RON.”; varianta fără contradicție are doar primele trei. Biletele: `Acces general · 3 zile; 349,50; 12,5; 800; 3; 4; 2027-08-12` și `Bilet de o zi; 150; 0; 300; 1; 2027-08-13`. Produsele: `Autocar din Cluj; transport; 80; 40` și `Fast lane; fast_lane; 60; 100`. Organizatorul `Asociația Test`, evenimentul `Festivalul de Test 2027`, codul `festival-test`. Documentul se numește `Regulament · Festivalul de Test 2027 · festival-test`. Cele două sku-uri rezultate: `FESTIVAL_TEST_ACCES_GENERAL_3_ZILE` și `FESTIVAL_TEST_BILET_DE_O_ZI`.

**i) Valori de control ale simulării** (magazie proaspătă a testelor, lansare pornită la `2026-11-26T12:00:00Z`; un constructor care reproduce corect algoritmul din 5.8 trebuie să obțină exact aceste valori):

| Oameni | Boți | Sămânță | Ritm | Admiși | Bătăi | Încercări | trece / verificare / coadă lentă | Comenzi | Bilete | Scor mediu oameni / boți |
|---|---|---|---|---|---|---|---|---|---|---|
| 40 | 30 | 1 | 10 | 70 | 7 | 70 | 40 / 0 / 30 | 40 | 88 | 0 / 98 |
| 20 | 20 | 5 | 10 | 40 | 4 | 40 | 20 / 0 / 20 | 20 | 54 | 0 / 98 |
| 20 | 14 | 42 | 5 | 34 | 7 | 34 | 20 / 0 / 14 | 20 | 49 | 0 / 96 |
| 10 | 12 | 11 | 4 | 22 | 6 | 22 | 10 / 0 / 12 | 10 | 27 | 0 / 96 |
| 15 | 15 | 9 | 5 | 30 | 6 | 30 | 15 / 0 / 15 | 15 | 45 | 0 / 97 |

La prima linie (40, 30, 1, 10): `in_queue` 30; numărătorile pe reguli, în ordine, `over_limit` 30, `too_fast` 30, `similar_email` 28, `shared_card` 26, `shared_device` 21; o singură rețea cu 30 de membri, 6 legături, 0 comenzi, 0 bilete și 30 de încercări, cu propoziția „Rețea de 30 cumpărători legați prin 3 dispozitive comune, 2 carduri comune și o familie de adrese de e-mail asemănătoare. 30 de încercări de cumpărare, 0 comenzi plasate și 0 bilete.” La seria a doua (20, 20, 5, 10): `over_limit` 20, `too_fast` 20, `similar_email` 18, `shared_card` 16, `shared_device` 11, `in_queue` 20. La a treia (20, 14, 42, 5): 14, 14, 12, 10, 5 pentru aceleași reguli, în aceeași ordine ca la prima serie, `in_queue` 14, 49 de bilete vândute. Mesajul consolei pentru prima serie: „Boți simulați de noi: 70 încercări, 40 comenzi plasate, 30 oprite. Scor mediu: oameni 0, boți 98.”

**j) Scenariul „Lansare cu boți”** ([37](37-regie-scenarii.md)): la secunda 0 pornește lansarea cu ritm 10; la 6 s primul val (20 de oameni, 5 boți, sămânța 101); la 16 s al doilea (15, 15, 102); la 26 s al treilea (10, 25, 103); la 40 s lansarea se oprește.

### 4.9 Forma înregistrărilor scrise

Toate evenimentele de jurnal ale modulului au `synthetic` adevărat și momentul `at` al cererii. Plicul (`type`, `actor`, `subject`, `data`, `synthetic`, `at`, `seq`) este cel din [02](02-magazie-date.md), secțiunea 4.5.

| `type` | `actor` | `subject` | `data` | Când |
|---|---|---|---|---|
| `launch.started` | cine a pornit (organizatorul) | `launch` | `admit_per_tick` | pornirea unei lansări oprite (nu și schimbarea ritmului) |
| `launch.stopped` | cine a oprit | `launch` | obiect gol | oprirea unei lansări pornite (o a doua oprire nu scrie) |
| `queue.joined` | nul | `session:<id>` | `lane` (`normal` sau `slow`), `requeued` (adevărat dacă sesiunea avea deja un loc), `simulated` | fiecare loc nou, inclusiv cel din banda lentă |
| `queue.admitted` | nul | `session:<id>` | `lane`, `simulated` | fiecare persoană admisă la o bătaie |
| `risk.scored` | nul | `cart:<id coș>` | `session_id`, `score`, `decision`, `reasons` (lista cu `rule`, `label`, `points`), `simulated` | fiecare încercare scorată |
| `risk.verified` | e-mailul cumpărătorului | `cart:<id coș>` | `simulated` | codul corect introdus (o singură dată) |
| `risk.cleared` | cine a deblocat | id-ul fanului | `previous_score` | deblocarea unui fan |
| `risk.rules_changed` | cine a schimbat | `risk-rule:<id regulă>` | `rule`, `before` (`points`, `params`), `after` (la fel) | „Salvează” reușit la o regulă |
| `risk.rules_changed` | cine a schimbat | `risk-thresholds` | `before` (cele două praguri), `after` | „Salvează pragurile” reușit |
| `launch.prepared` | numele organizatorului | id-ul ciornei | `store_code`, `products`, `benefits`, `rules`, `conflicts`, `line_errors` | pregătire reușită |
| `launch.replaced` | nul | id-ul ciornei vechi | `store_code` | o ciornă nepublicată cu același cod e înlocuită |
| `launch.published` | cine a publicat | id-ul ciornei | `store_code`, `products`, `benefits`, `ticket_limit` | publicare reușită |

Notificările acestor evenimente către roluri sunt în [11](11-mesaje-jurnal.md) (în [02](02-magazie-date.md), secțiunea 5.8): `launch.started` și `launch.stopped` către organizator și client, `risk.scored` către organizator (decizia „trece” doar „quiet”), `queue.joined` și `queue.admitted` „quiet” pentru toți.

## 5. Reguli

### 5.1 Reguli numerotate

**Lansarea și coada**

**LAN-01.** **Două stări, oprită implicit.** Lansarea este fie pornită, fie oprită. Fără nicio înregistrare în magazie este oprită, cu ritmul 10 și `started_at` nul. Cât lansarea e oprită, nimic din acest modul nu se amestecă în magazin: poarta nu cere nimic, bannerul nu apare, coada nu avansează, sala de așteptare spune că nu e nicio lansare și nu pune pe nimeni la coadă.

**LAN-02.** **Ritmul.** Ritmul este un număr întreg între 1 și 1000. Orice altceva (zero, negativ, cu zecimale, peste 1000, gol, text) trebuie refuzat cu codul `BAD_RATE` și mesajul „Ritmul de admitere trebuie să fie un număr întreg între 1 și 1000.”, fără nicio schimbare a stării. Prin GraphQL un ritm lipsă sau nul înseamnă „păstrează ritmul curent” (10 la prima pornire); pe formularul consolei un câmp gol este refuzat.

**LAN-03.** **Pornirea.** Dacă lansarea e oprită, „Pornește lansarea” trebuie să: șteargă toate locurile din coadă, pune `ticks` și `last_tick` pe 0, păstra `seq` neatins (numerele de ordine nu se refolosesc niciodată), pune lansarea pe pornită cu ritmul dat și `started_at` momentul cererii, și scrie un singur `launch.started`. Dacă lansarea e deja pornită, aceeași acțiune trebuie să schimbe doar ritmul, fără alt eveniment, fără golirea cozii și fără schimbarea lui `started_at`.

**LAN-04.** **Oprirea.** Oprirea trebuie să pună lansarea pe oprită și să scrie un singur `launch.stopped`; o a doua oprire nu schimbă nimic și nu scrie nimic. Coada rămâne cum era, ca să o poată citi consola. Încercările scorate rămân.

**LAN-05.** **Locuri în două benzi, cu număr de ordine care doar crește.** Fiecare intrare în coadă (în banda normală sau, după scor, în cea lentă) primește `seq` = valoarea contorului `seq` plus 1, iar contorul se salvează. Locul unei persoane este numărul persoanelor din aceeași bandă care așteaptă și au `seq` mai mic, plus 1; `ahead` este numărul acela fără plus 1. Banda normală și cea lentă au locuri independente.

**LAN-06.** **Intrarea e idempotentă.** O sesiune care are deja un loc (în așteptare sau admisă și neexpirată) păstrează locul: starea ei se întoarce fără nicio scriere. O sesiune a cărei admitere a expirat trebuie să intre din nou la sfârșitul benzii normale, cu `seq` nou și un `queue.joined` cu `requeued` adevărat. O sesiune nouă primește `queue.joined` cu `requeued` fals.

**LAN-07.** **Bătaia.** O bătaie trebuie să: nu facă nimic (și să întoarcă 0) dacă lansarea nu e pornită; crească `ticks` cu 1 (chiar dacă nimeni nu așteaptă); admită primele `admit_per_tick` persoane din banda normală în ordinea lui `seq`; dacă noul `ticks` se împarte exact la 3, să admită în plus cea mai veche persoană din banda lentă (dacă există); să pună fiecărei persoane admise `admitted_at` = momentul bătăii și `expires_at` = momentul bătăii plus 10 minute; să scrie câte un `queue.admitted` pentru fiecare; să întoarcă numărul celor admiși.

**LAN-08.** **Bătaia automată și cea la cerere.** Sala de așteptare trebuie să dea bătaia singură: la fiecare interogare, dacă lansarea e pornită și au trecut cel puțin 3000 ms de la `last_tick`, se scrie `last_tick` = momentul de acum și se dă o bătaie; altfel nu se întâmplă nimic. Butonul „Admite acum” trebuie să dea o bătaie imediat, fără să citească și fără să schimbe `last_tick`. Prima interogare după pornire dă bătaia imediat (`last_tick` este 0).

**LAN-09.** **Admiterea durează 10 minute.** Starea „admis” durează până la `expires_at`. După aceea starea este „expirat”: persoana nu mai are loc, nu mai are jeton valabil și, când mai vine pe sala de așteptare, intră din nou la coadă (LAN-06).

**LAN-10.** **Jetonul de admitere.** Jetonul este `<expirarea în milisecunde>.<semnătura>`; semnătura este HMAC-SHA256, scrisă în 64 de cifre hexazecimale mici, peste textul `<id sesiune>.<expirarea>`. El este valabil doar pentru sesiunea lui, doar până la expirare (în clipa expirării nu mai e valabil) și doar dacă expirarea e număr întreg sigur și semnătura se potrivește la comparare în timp constant. Orice jeton lipsă, gol, fără punct pe poziția 1 sau mai târziu, cu expirare nenumerică sau cu semnătură de altă lungime este refuzat fără excepție. Jetonul nu depinde de starea cozii: o admitere valabilă rămâne valabilă și dacă lansarea se repornește.

**LAN-11.** **Secretul cozii.** Semnătura se face cu secretul din variabila de mediu `SCENA_QUEUE_SECRET`; dacă lipsește, cu o valoare derivată din `SCENA_SESSION_SECRET` (HMAC-SHA256 cu cheia această valoare, peste textul `scena-queue`, scris în 64 de cifre hexazecimale); dacă lipsesc amândouă, în producție aplicația trebuie să arunce eroarea „Lipsește SCENA_QUEUE_SECRET (sau SCENA_SESSION_SECRET).”, iar în afara producției se folosește un secret de dezvoltare cunoscut public (`scena-dev-queue-secret`). Un jeton făcut cu secretul public nu trebuie să fie primit niciodată în producție. Schimbarea secretului invalidează toate jetoanele vechi.

**LAN-12.** **Sesiunea.** În sala de așteptare identificatorul sesiunii trebuie să aibă între 8 și 100 de caractere dintre litere latine, cifre, `_` și `-`; altfel starea este „invalid” și nu se intră în coadă. Prin GraphQL (`scena_joinQueue`) identificatorul fără spații la capete trebuie să fie nevid și de cel mult 200 de caractere, altfel eroarea `BAD_SESSION` cu mesajul „Sesiunea nu are un id valid.”

**Poarta din magazin**

**LAN-13.** **Poarta nu face nimic fără lansare.** Cât lansarea e oprită, verificările de la adăugarea în coș și de la plasarea comenzii trebuie să întoarcă „nimic de obiectat” și să nu scrie nimic (nici încercări, nici jurnal).

**LAN-14.** **Adăugarea în coș cere admitere.** Cât lansarea e pornită, adăugarea în coș trebuie refuzată cu `QUEUE_REQUIRED` (mesajul din 5.4) dacă jetonul lipsește, e greșit, e expirat sau aparține altei sesiuni. Coșul nu se creează și nu se schimbă la un refuz.

**LAN-15.** **Plasarea comenzii: ordinea verificărilor.** Cât lansarea e pornită, plasarea comenzii trebuie să verifice, în ordine: (1) coșul nu există sau are deja număr de comandă: nimic de obiectat (comanda își răspunde singură; plasarea e idempotentă); (2) jeton invalid: `QUEUE_REQUIRED`; (3) coșul nu are e-mail: nimic de obiectat (comanda își dă singură eroarea); (4) încercarea se scorează sau se reia (LAN-28); (5) decizia: deblocată sau „trece”: nimic de obiectat; „verificare”: LAN-30; „coadă lentă”: LAN-31.

**LAN-16.** **Mesaje calme.** Niciun mesaj către cumpărător nu trebuie să conțină cuvintele „fraudă”, „bot”, „suspect”, „hoț”, „blocat” sau „interzis”. Mesajul de coadă lentă trebuie să spună că nu trebuie să facă nimic și că i se dă drumul când îi vine rândul.

**Scorul**

**LAN-17.** **Scorul e suma punctelor, plafonată la 100.** Scorul unei încercări este suma punctelor regulilor care se aplică, cel mult 100. O regulă cu 0 puncte nu se aplică niciodată. Motivele se păstrează în ordinea fixă a regulilor (4.5), fiecare cu `rule`, `label`, `points`. Scorarea citește magazia și nu scrie nimic; încercarea însăși nu se numără printre „celelalte” când e deja în magazie (se compară după id-ul coșului).

**LAN-18.** **Pragurile sunt incluse în decizia mai gravă.** Scorul egal cu pragul `coada_lenta` sau mai mare dă „coadă lentă”; altfel scorul egal cu pragul `verificare` sau mai mare dă „verificare”; altfel „trece”. Cu pragurile implicite: 39 trece, 40 verificare, 69 verificare, 70 coadă lentă.

**LAN-19.** **`too_fast`.** Se aplică dacă diferența dintre `submitted_at` și `started_at` este strict mai mică decât `seconds` secunde (implicit 8): 7,999 s se aplică, 8,000 s nu.

**LAN-20.** **`shared_device`.** Se numără coșurile distincte: cel al încercării plus cele ale altor încercări scorate cu același `device_id` și `started_at` cel mult cu `window_minutes` minute (implicit 10) înaintea momentului scorării, inclusiv limita. Se aplică dacă numărul este strict mai mare decât `max_carts` (implicit 3), deci al patrulea coș.

**LAN-21.** **`shared_card`.** Doar dacă încercarea are amprentă de card. Se numără e-mailurile distincte (fără spații, cu litere mici): al încercării plus cele ale altor încercări cu aceeași amprentă. Se aplică dacă numărul este strict mai mare decât `max_emails` (implicit 2), deci a treia adresă.

**LAN-22.** **`similar_email`.** Familia unui e-mail se obține astfel: fără spații la capete, litere mici; partea dinaintea primului `@` fără tot ce urmează după primul `+` și fără puncte; apoi fără cifrele de la sfârșit (dacă nu rămâne nimic, partea întreagă); apoi `@` și domeniul. Se numără cumpărătorii distincți (e-mailul fără spații, cu litere mici, neatins altfel): al încercării plus cei din alte încercări plus cei din toate comenzile plasate, dacă familia lor e aceeași. Se aplică dacă numărul este strict mai mare decât `max_buyers` (implicit 2), deci al treilea.

**LAN-23.** **`over_limit`.** Persoana se recunoaște după e-mailul normalizat (fără spații, litere mici, fără puncte și fără partea de după `+` în partea locală). Se aplică dacă numărul biletelor ei din magazie plus `quantity` este strict mai mare decât limita. Limita este cea mai mică valoare întreagă pozitivă dintre regulile confirmate `tickets.limit` valabile azi și nelegate de anumite produse (o regulă cu `applies_to_skus` nevid, cum e cea a unui alt organizator, nu e limita acestui magazin); dacă nu există niciuna, este numărul regulii `default_limit` (implicit 6). O regulă neconfirmată nu contează.

**LAN-24.** **`own_code`.** Se aplică dacă încercarea are un cod de cupon, cuponul există (căutat cu litere mari și fără spații) și proprietarul lui are același e-mail normalizat ca cumpărătorul. Proprietarul este un profil de fan (se ia e-mailul lui) sau, dacă proprietarul e însuși un e-mail, acela. Un cupon fără proprietar sau cu alt proprietar nu aplică regula.

**Încercarea, verificarea, deblocarea**

**LAN-25.** **Înregistrarea încercării.** O încercare scorată trebuie să: se păstreze în `attempts` sub id-ul coșului (înlocuind una veche a aceluiași coș), scrie `risk.scored`, creeze profilul de fan dacă lipsește (cu numele din încercare) sau doar să-i ridice `risk_score` dacă există, și, la decizia „coadă lentă”, să mute sesiunea în banda lentă (LAN-31). Numele unui fan existent nu se schimbă niciodată.

**LAN-26.** **Riscul fanului.** `risk_score` al fanului este cel mai mare scor dintre încercările lui nedeblocate scorate în ultimele 24 de ore (la exact 24 de ore încă contează). Nu scade singur din cauza unei încercări noi mai calme; scade doar când trec 24 de ore (la următoarea înregistrare) sau când un om îl deblochează. De la risc 60 un fan nu primește oferte ([20](20-recomandari-suport.md)) și iese din clasamentul campaniilor ([32](32-campanii-clipuri.md)), iar clipurile lui sunt marcate „reținute”.

**LAN-27.** **Codul de verificare e simulat și stabil.** Codul unei încercări „verificare” are 6 cifre: primele 8 cifre hexazecimale ale HMAC-SHA256 cu secretul cozii peste textul `verification|<id coș>`, citite ca număr, modulo 1.000.000, completate cu zerouri la stânga. Același coș are mereu același cod; coșuri diferite au coduri diferite. Codul nu se trimite nicăieri: pagina de plată îl arată.

**LAN-28.** **Reluarea scorării.** La o nouă încercare de plasare pe același coș: dacă încercarea păstrată e „trece” și cantitatea, e-mailul sau cuponul s-au schimbat, se scorează din nou și se înlocuiește; dacă încercarea păstrată e „verificare” sau „coadă lentă”, se păstrează neschimbată, chiar dacă s-a schimbat coșul; dacă nimic nu s-a schimbat, se păstrează.

**LAN-29.** **Încercarea așa cum o văd regulile.** `quantity` este suma cantităților din coș ale produselor din grupa „bilete”. `started_at` este momentul evenimentului de creare a coșului din jurnal (cel mai nou pentru acel coș), iar dacă nu există, momentul cererii. `device_id` fără cookie devine `fara-dispozitiv:<sesiunea>`. `card_fingerprint` din magazinul web este mereu nul (nu există câmp de card), deci `shared_card` nu se aplică niciodată din magazinul web, doar din GraphQL și simulare.

**LAN-30.** **Decizia „verificare”.** Dacă încercarea e verificată sau deblocată: trece. Dacă cererea are un cod nevid (fără spații), codul se confirmă: corect trece, greșit dă eroarea din 5.6. Altfel eroarea `VERIFICATION_REQUIRED` cu mesajul „Mai avem nevoie de un pas de verificare. Introdu codul de 6 cifre din pagina de plată.” Codul confirmat o dată nu se mai cere (scrie un singur `risk.verified`).

**LAN-31.** **Decizia „coadă lentă”.** La scorare sesiunea trebuie mutată la sfârșitul benzii lente (admiterea ei, dacă avea una, se retrage; `seq` nou; `queue.joined` cu `lane` lentă). Cât timp nu a fost admisă din banda lentă, plasarea trebuie refuzată cu `SLOW_QUEUE`; după ce o bătaie a admis-o din banda lentă (la fiecare a treia bătaie, câte una), plasarea trece. Încercarea nu se rescorează cât așteaptă. Un om care a deblocat fanul lasă comanda să treacă.

**LAN-32.** **Deblocarea.** „Deblochează” trebuie să pună `risk_score` al fanului pe 0, să marcheze `cleared` toate încercările lui nedeblocate (după e-mail, fără diferență de litere), să scrie `risk.cleared` cu `previous_score` și să lase încercările să rămână în tabel cu starea „Un om a deblocat contul”. Un id necunoscut dă eroarea `FAN_NOT_FOUND` cu mesajul „Fanul {id} nu există.” O încercare nouă și calmă după deblocare nu ridică riscul.

**LAN-33.** **Nimeni nu e blocat definitiv de un automat.** Efectele unui scor mare sunt doar: pasul de verificare, coada lentă, ofertele oprite și clasamentul. Un om poate oricând debloca. AI-ul nu dă scoruri și nu blochează pe nimeni.

**Reguli de risc și praguri**

**LAN-34.** **Editarea unei reguli.** Se schimbă doar punctele (întreg între 0 și 100) și numerele existente ale regulii (întregi între 1 și 10000); o regulă necunoscută dă `RULE_NOT_FOUND` („Regula {id} nu există.”), punctele greșite `BAD_POINTS` („Punctele trebuie să fie un număr întreg între 0 și 100.”), o cheie de număr care nu există la regulă `BAD_PARAM` („Regula „{eticheta}” nu are parametrul „{cheia}”.”), o valoare greșită `BAD_PARAM` („Valoarea „{cheia}” trebuie să fie un număr întreg între 1 și 10000.”). La orice eroare nu se schimbă nimic și nu se scrie nimic. La succes se păstrează regula schimbată (restul rămân cele implicite) și se scrie `risk.rules_changed`.

**LAN-35.** **Editarea pragurilor.** Ambele sunt întregi, `verificare` cel puțin 1, `coada_lenta` cel mult 100, `verificare` strict mai mic decât `coada_lenta`; altfel `BAD_THRESHOLDS` cu mesajul „Pragurile sunt numere întregi între 1 și 100, iar coada lentă începe mai sus decât verificarea.”, fără nicio schimbare. La succes se scrie `risk.rules_changed` cu `risk-thresholds`.

**Rețele, simulare, statistici**

**LAN-36.** **Rețele.** O rețea este un grup de cel puțin 3 cumpărători legați (direct sau în lanț) prin același dispozitiv, aceeași amprentă de card sau aceeași familie de e-mail; două cumpărători legați nu fac rețea. Nimic nu se decide pe baza rețelelor: se arată doar cine e legat. Valorile se arată mascate, niciodată întregi (5.7).

**LAN-37.** **Rezumatul Claude nu inventează numere.** Propoziția unei rețele este cea calculată. Un rezumat al modelului se primește doar dacă nu e gol și fiecare șir de cifre din el apare în faptele rețelei; la orice altceva (text gol, număr inventat, eroare, refuz) rămâne propoziția calculată. Fără cheia Anthropic (`ANTHROPIC_API_KEY` lipsă sau doar spații) nu se alege niciun model.

**LAN-38.** **Simularea e deterministă și etichetată.** Aceeași sămânță, aceleași numere și aceeași stare dau același rezultat; altă sămânță dă alt rezultat. Tot ce creează simularea (locuri, încercări, comenzi, bilete, profile de fani, evenimente de jurnal) este marcat sintetic, iar încercările lor sunt marcate „simulate” și apar cu eticheta „Boți simulați de noi”. Simularea cere lansarea pornită.

**LAN-39.** **Statistici din jurnal.** Cifrele paginii se numără din jurnal, de la `started_at` încoace: `in_queue` este numărul `queue.joined` minus numărul `queue.admitted` (cel puțin 0), `admitted` numărul `queue.admitted`, `sold_tickets` numărul `ticket.issued`, deciziile din `risk.scored`. Numărătoarea pe reguli numără câte încercări oprite (verificare sau coadă lentă) a avut fiecare regulă; o încercare cu două motive se numără la amândouă.

**LAN-40.** **Tabelul opririlor.** Cuprinde încercările „verificare” și „coadă lentă” scorate de la `since` încoace, cele mai noi primele (la egalitate scorul mai mare mai sus), cel mult 50 pe pagină. E-mailul se arată mascat.

**Cookie-uri și mesaje**

**LAN-41.** **Cookie-urile.** `scena_session` (1 zi), `scena_device` (365 de zile), `scena_queue_token` (600 s), toate cu `path=/` și `samesite=lax`, `secure` doar pe https. Valorile sunt opace; nu conțin date personale. Magazinul trimite serverului sesiunea, dispozitivul și jetonul din ele și, la plată, codul de verificare.

**LAN-42.** **Sala de așteptare dă ce a promis.** O interogare eșuată a paginii nu strică ecranul. Nicio interogare nu pune în coadă o sesiune invalidă. Pagina nu arată niciodată jetonul.

**LAN-43.** **Fără linii de pauză.** Niciun text nou al modulului nu trebuie să conțină linia de pauză lungă sau cea mijlocie (testele verifică toate fișierele paginilor și ale domeniului). Folosește virgulă, două puncte, punct sau punctul de mijloc.

**Lansare într-o zi**

**LAN-44.** **Nimic nu se publică singur.** Pregătirea doar citește cele trei texte și scrie ciorna, documentul și regulile lui, neconfirmate. Publicarea cere ca un om să fi confirmat toate regulile, să fi hotărât toate contradicțiile și să fi corectat toate liniile. Catalogul magazinului implicit nu se atinge.

**LAN-45.** **Codul magazinului.** Se aduce la litere mici și trebuie să aibă 2 până la 30 de caractere: prima literă mică sau cifră, apoi litere mici, cifre sau cratime. `bp` și `program-test` sunt rezervate. Un cod este luat dacă există un produs cu acel `store_code` sau dacă ciorna cu acel cod e deja publicată; o ciornă nepublicată cu același cod se înlocuiește (se șterg regulile, documentul și ciorna veche, se scrie `launch.replaced`).

**LAN-46.** **Sku-ul.** Sku-ul unui bilet este codul magazinului cu majuscule și `_` în loc de `-`, apoi `_`, apoi numele biletului: fără diacritice, cu majuscule, orice șir de caractere care nu sunt litere sau cifre devine un singur `_`, fără `_` la capete, cel mult 40 de caractere (dacă nu rămâne nimic: `BILET`). Dacă sku-ul există deja în aceeași ciornă, primește `_2`, `_3` și așa mai departe.

**LAN-47.** **Regulile unui organizator nu ating alt magazin.** Regulile regulamentului unei lansări primesc `applies_to_skus` cu sku-urile ei (sau, fără bilete bune, cu un înlocuitor care nu înseamnă „toate biletele”: codul cu majuscule și `_`, apoi `_FARA_PRODUSE`). Limita de bilete a unei lansări nu schimbă limita de la scor a magazinului implicit.

**LAN-48.** **Lista de verificare are patru puncte** (5.13) și se recalculează din magazie la fiecare cerere: o confirmare sau o respingere schimbă răspunsul pe loc. Ciorna este „gata” numai când toate patru sunt făcute.

**LAN-49.** **Publicarea refuzată.** Cât lista nu e gata, `scena_publishLaunch` și butonul „Publică” trebuie refuzate cu `NOT_READY`, câte o eroare pentru fiecare punct deschis, cu mesajul „{eticheta}: {detaliul}”. Nu se adaugă niciun produs.

**LAN-50.** **Publicarea reușită** (5.13): produsele și beneficiile apar sub codul nou, marcate sintetice, limita rămâne ca regulă confirmată, se scrie `launch.published`; a doua publicare dă `ALREADY_PUBLISHED`.

**LAN-51.** **Listele lipite.** Se citesc linie cu linie (5.12): o linie greșită nu le scoate din joc pe cele bune și stă în picioare ca eroare cu numărul liniei, iar ciorna nu se poate publica cât există o astfel de linie. Comentariile (linii care încep cu `#`) și liniile goale se ignoră, dar se numără la numărul liniei.

**LAN-52.** **Alocarea modelului.** „Pregătește lansarea” citește regulamentul cu extractorul din [18](18-juridic.md) (model Claude dacă există cheie, altfel potrivire de tipare). Se numără în alocarea `extract`: 6 cereri la 10 minute pe sesiune; peste aceasta, mesajul „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.” Citirea modelului se face fără să se țină magazia (cât așteaptă modelul nimic nu e blocat), iar scrierea ciornei se face apoi într-o muncă scurtă. Dacă modelul eșuează, rezultatul vine din reguli, iar mesajul adaugă nota din [02](02-magazie-date.md).

**LAN-53.** **Semnale.** Modulul trebuie să dea consolei ([09](09-consola-semnale-creier.md)) trei semnale (5.15).

### 5.2 Coada pas cu pas

1. **Intrarea unei sesiuni:** se calculează starea locului existent; dacă locul există și nu e „expirat”, se întoarce starea lui și gata. Altfel: `seq` nou, loc nou `normal`, `admitted_at` și `expires_at` nule, `synthetic` = (cel cerut, altfel cel al locului vechi, altfel fals); se scrie `queue.joined`; se întoarce starea.
2. **Mutarea în banda lentă:** se face mereu un loc nou `slow` cu `seq` nou, `admitted_at` nul, `synthetic` ca mai sus; se scrie `queue.joined` cu `lane` lentă și `requeued` adevărat dacă sesiunea avea un loc.
3. **Bătaia:** vezi LAN-07. Locurile admise păstrează `lane` și primesc `admitted_at` și `expires_at`.
4. **Starea unei sesiuni:** fără loc: `absent`, poziția 0. Cu loc admis și `expires_at` în viitor: `admitted`, poziția 0, `ahead` 0, `token` semnat pentru `expires_at`, `lane`. Cu loc admis dar `expires_at` trecut: `expired`, fără jeton. Cu loc neadmis: `waiting`, `ahead` = câte locuri neadmise din aceeași bandă au `seq` mai mic, poziția `ahead` + 1.
5. **Bătaia automată:** vezi LAN-08.

### 5.3 Sala de așteptare: o interogare

1. Lansarea e oprită: răspunsul este „inactiv”.
2. Identificatorul sesiunii e invalid (LAN-12): răspunsul este „invalid” (poziția 0, neadmis, fără jeton, nu e în banda lentă).
3. Se dă bătaia automată dacă e cazul (LAN-08).
4. Se citește starea sesiunii; dacă e `absent` sau `expired`, sesiunea intră în coadă (la sfârșitul benzii normale).
5. Răspunsul: activ, `state` „admitted” sau „waiting”, `position`, `ahead`, `admitted`, `token` (doar dacă e admis), `slow` adevărat dacă banda e cea lentă.

Bătaia se dă înaintea intrării, așa că o sesiune nouă nu e admisă chiar la prima ei interogare.

### 5.4 Poarta la coș și comandă (mesajele)

| Cod | Mesaj (verbatim) | Când |
|---|---|---|
| `QUEUE_REQUIRED` | „Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul.” | lansare pornită și jeton lipsă, greșit, expirat sau de altă sesiune |
| `VERIFICATION_REQUIRED` | „Mai avem nevoie de un pas de verificare. Introdu codul de 6 cifre din pagina de plată.” | decizia „verificare”, fără cod |
| `SLOW_QUEUE` | „Comanda ta e în coada de verificare. Nu trebuie să faci nimic acum: te lăsăm să mergi mai departe imediat ce îți vine rândul.” | decizia „coadă lentă”, încă neadmis din banda lentă |

Pe paginile magazinului, codurile se transformă în câmpuri de eroare: `QUEUE_REQUIRED` în `queue`, `VERIFICATION_REQUIRED` în `verification`, `SLOW_QUEUE` în `slow` ([24](24-magazin-cos-plata.md)). Formularul de plată afișează sub buton mesajele altor câmpuri decât `queue` și `slow`; cardurile din 3.2 afișează `queue` și `slow`.

### 5.5 Propoziția unei reguli (consolă)

Fiecare regulă are o propoziție în română care folosește numerele ei curente (tabelul din 4.8). Ea apare în tabelul opririlor (după fiecare motiv) și în formularul regulii. Când o regulă lipsește din configurare (nu se întâmplă cu cele șase), se afișează doar eticheta ei.

### 5.6 Verificarea simulată

Confirmarea codului (la plată sau din simulare) trebuie să: dea `NO_VERIFICATION` cu mesajul „Coșul acesta nu are de făcut un pas de verificare.” dacă încercarea lipsește sau nu e „verificare”; întoarcă succes fără să scrie dacă e deja verificată; dea `VERIFICATION_REQUIRED` cu mesajul „Codul nu este cel afișat în pagină. Încearcă din nou.” dacă codul (fără spații) nu e cel salvat; altfel să marcheze `verified` și să scrie `risk.verified`. Codul afișat pe pagina de plată este cel al încercării (doar cât e „verificare”, neverificată și nedeblocată).

### 5.7 Rețelele de conturi: algoritmul

1. Se strâng cumpărătorii: din toate încercările scorate (indiferent de vârstă sau de deblocare) și din toate comenzile plasate, e-mailul fără spații, cu litere mici. Se numără încercările fiecăruia.
2. Din fiecare încercare ies trei „legături candidate”: dispozitivul (`device_id`), amprenta de card (doar dacă există) și familia de e-mail (LAN-22). Din fiecare comandă iese familia de e-mail a cumpărătorului.
3. O legătură contează doar dacă are cel puțin 2 cumpărători. Cumpărătorii aceleiași legături se unesc într-un grup (grupare cu „găsește și unește”; rădăcina grupului este șirul cel mai mic în ordine alfabetică).
4. Se păstrează grupurile de cel puțin 3 cumpărători. Membrii se sortează alfabetic. Legăturile unui grup sunt legăturile cu cel puțin un membru în grup; fiecare se arată ca `{type, value_hint}`: tipul e `device`, `card` sau `email`; pentru `email` valoarea mascată este cea a familiei (de exemplu „d***@example.test”), pentru celelalte cea opacă mascată. Legăturile se sortează după tip, apoi după valoarea mascată.
5. Mascarea unui e-mail: fără spații, litere mici, prima literă a părții locale, `***`, apoi `@` și domeniul (dacă există). Mascarea unui șir opac: la cel mult 5 caractere, prima literă și `…`; altfel primele 3 caractere, `…`, ultimele 2 (`fp-0123456789abcdef` devine `fp-…ef`, `dev-comun-123456` devine `dev…56`, `abc` devine `a…`).
6. `orders` = numărul comenzilor plasate ale membrilor, `tickets` = numărul biletelor lor, `attempts` = suma încercărilor lor.
7. Fiecare membru este `{fan_id, label}` dacă are profil de fan, altfel `{email, label}`, cu `label` mascat. În răspunsurile publice nu apare niciodată un e-mail întreg dintr-o rețea decât la membrii fără profil, în câmpul `email` al operației GraphQL.
8. `id` = `net:` urmat de primele 10 cifre hexazecimale ale SHA-1 peste membrii sortați uniți cu `|`. Rețelele se sortează după numărul de membri descrescător, apoi după `id`.
9. Propoziția: „Rețea de {n} cumpărători legați prin {legături}. {încercări}, {comenzi} și {bilete}.” Legăturile apar în ordinea dispozitiv, card, e-mail, doar cele care există, unite prin virgulă și, la ultima, „ și ”. Formele: un dispozitiv: „un dispozitiv comun”, mai multe: „{n} dispozitive comune”; un card: „un card comun”, mai multe: „{n} carduri comune”; o familie: „o familie de adrese de e-mail asemănătoare”, mai multe: „{n} familii de adrese de e-mail asemănătoare”. De la 20 în sus, numărul cere „de” înaintea substantivului („25 de dispozitive comune”, „20 de comenzi plasate”). Numărătorile finale: „1 încercare de cumpărare” / „{n} încercări de cumpărare”; „1 comandă plasată” / „{n} comenzi plasate”; „1 bilet” / „{n} bilete”; la 0 se scrie „0 comenzi plasate” și „0 bilete”. Exemple verbatim: „Rețea de 3 cumpărători legați prin un dispozitiv comun și un card comun. 3 încercări de cumpărare, 0 comenzi plasate și 0 bilete.” și „Rețea de 5 cumpărători legați prin 2 dispozitive comune și o familie de adrese de e-mail asemănătoare. 1 încercare de cumpărare, 20 de comenzi plasate și 1 bilet.” Propoziția nu are linii de pauză.
10. **Rezumatul Claude** (doar la `scena_networks`, câmpul `summary`): cererea către model are mesajul de sistem de mai jos, 300 de jetoane și un singur mesaj de utilizator „Fapte: {fapte unite prin ` | `}” urmat de două linii noi, „Ciorna:” și propoziția calculată. Faptele sunt, în ordine: „{n} cumpărători”, „{n} încercări”, „{n} comenzi”, „{n} bilete”, câte un „legătură {tip}: {valoarea mascată}” pentru fiecare legătură și propoziția calculată. Dacă modelul refuză sau se oprește din lipsă de jetoane, rezultatul e gol. Mesajul de sistem (verbatim): „Rezumi în română, în două propoziții cel mult, o grupare de comenzi pe care sistemul a găsit-o după reguli. Spui doar ce arată faptele, calm. Nu acuzi pe nimeni, nu folosești cuvintele „fraudă”, „hoț” sau „bot”, nu spui că cineva a greșit. Spui că un om hotărăște ce urmează. Nu dai niciun scor și nu propui blocarea cuiva. Nu adaugi niciun număr care nu apare în fapte. Nu folosești liniuțe lungi. Răspunzi doar cu textul final.” Operația se numără în alocarea `write` (20 la 10 minute pe sesiune, [02](02-magazie-date.md)).

### 5.8 Simularea: algoritmul exact

**Intrări și verificări, în ordine.** (1) `humans`, `bots` și `seed` trebuie să fie numere întregi, altfel `BAD_SIMULATION` cu „Numărul de oameni, de boți și sămânța trebuie să fie numere întregi.” (2) `humans` și `bots` între 0 și 2000, altfel `BAD_SIMULATION` cu „Oamenii și boții trebuie să fie între 0 și 2000.” (3) cel puțin unul nenul, altfel `BAD_SIMULATION` cu „Alege cel puțin un om sau un bot de simulat.” (4) lansarea trebuie să fie pornită, altfel `LAUNCH_NOT_ACTIVE` cu „Pornește lansarea înainte să o simulezi.” La orice refuz nu se scrie nimic.

**Generatorul de numere.** Generatorul este cel cunoscut ca „mulberry32”, pornit din `seed` ca număr întreg fără semn pe 32 de biți. La fiecare cerere: starea crește cu `0x6d2b79f5` (modulo 2 la puterea 32); se ia t = starea; t = înmulțirea întreagă pe 32 de biți a lui (t XOR (t deplasat la dreapta cu 15)) cu (t SAU 1); t = t XOR (t plus înmulțirea întreagă pe 32 de biți a lui (t XOR (t deplasat la dreapta cu 7)) cu (t SAU 61)); rezultatul este ((t XOR (t deplasat la dreapta cu 14)) citit fără semn) împărțit la 4294967296, deci un număr real în [0, 1). Toate deplasările sunt fără semn. „Între a și b” înseamnă a plus partea întreagă a produsului dintre rezultat și (b minus a plus 1).

**Pașii.**

1. Se fac persoanele simulate: întâi `humans` oameni (indici 0 până la humans minus 1, sesiunea `sim<seed>-h<indice>`), apoi `bots` boți (sesiunea `sim<seed>-b<indice>`). Etichetă comună: `sim<seed>`.
2. Se amestecă lista cu algoritmul Fisher-Yates: pentru i de la ultimul indice până la 1, j = partea întreagă a (rezultat · (i + 1)), se schimbă elementele i și j.
3. Fiecare persoană, în ordinea amestecată, intră în coadă ca sintetică, la momentul cererii.
4. Se dau bătăi (admitere normală, ca la LAN-07) cât timp mai există în banda normală cineva cu sesiunea începând cu `sim<seed>-` care nu a fost admis, cel mult 100000 de bătăi. Se numără bătăile (`ticks` din răspuns) și admiții (suma întoarsă de bătăi, inclusiv cei din banda lentă admiși la a treia bătaie a contorului global).
5. Persoanele se iau în ordinea locului lor în coadă (după `seq`). Cine nu e admis sau nu are jeton este sărit. Pentru fiecare: indicele i; prenumele = lista de prenume la poziția i modulo 16: Andrei, Maria, Ioan, Elena, Mihai, Ana, Vlad, Sorina, Radu, Teodora, Cezar, Irina, Bogdan, Laura, Sergiu, Daria; numele = lista de nume la poziția (partea întreagă a lui i împărțit la 16, plus i) modulo 12: Popa, Ionescu, Georgescu, Stan, Dumitru, Rusu, Munteanu, Matei, Serban, Lungu, Preda, Avram.
6. E-mailul: pentru un om, `<prenume cu litere mici>.<nume cu litere mici>.<litere(i)>@example.test`, unde litere(i) scrie pe i în baza 26 cu cifrele a până la z, 0 este „a”, 25 este „z”, 26 este „ba” (deci fără cifre). Pentru un bot, `<prefix><i>@example.test` cu prefixul dat de i modulo 4: `bilet`, `bilet.`, `b.ilet`, `bilet+`.
7. Secundele de la crearea coșului: om între 25 și 150, bot între 1 și 6 (se trage din generator). Cantitatea: om între 1 și 4, bot între 7 și 10 (se trage după secunde). Extragerile se fac în ordinea acestor persoane, fiecare după cele ale celei dinainte.
8. Contextul: sesiunea persoanei; dispozitiv: om `sim<seed>-dev-h<i>` (unul al lui), bot `sim<seed>-dev-b<i modulo 3>` (trei dispozitive pentru toți boții); amprentă de card: om nulă, bot `fp-sim<seed>-<i modulo 2>`; jetonul admiterii.
9. Se creează un coș cu momentul de creare cu secundele trase înaintea momentului cererii, se adaugă produsul `BEACHPLEASE_2027_GA` în cantitatea trasă și se pune e-mailul de oaspete la momentul cererii; dacă una din acestea eșuează (de exemplu stoc insuficient), persoana e sărită și nu se numără.
10. Se trece coșul prin poartă (plasarea, cu încercarea marcată „simulată”) și se numără o încercare. Se citește încercarea păstrată: se crește numărătoarea deciziei ei și se adaugă scorul la lista omului sau a botului.
11. Un om care e întrebat de cod (eroarea `VERIFICATION_REQUIRED`) introduce codul păstrat și poarta se reia; un bot nu introduce niciodată codul.
12. Dacă nu mai e nicio eroare, se plasează comanda (numără ca o comandă; o comandă eșuată, de exemplu din lipsă de stoc, nu se numără).
13. Rezumatul: `humans`, `bots`, `admitted`, `ticks`, `attempts`, `by_decision` (trece, verificare, coada_lenta), `orders`, `tickets` (biletele noi emise de la începutul simulării), `average_score` (media scorurilor oamenilor și a boților, rotunjită la întreg, 0 dacă nu sunt) și `label` „Boți simulați de noi”.

Rezultatele așteptate pentru câteva intrări sunt în 4.8, punctul i.

### 5.9 Statistici și tabelul opririlor: forma

Statisticile (cu `since`) întorc `in_queue`, `admitted`, `sold_tickets`, `stopped` (listă de `{rule, label, count}`, descrescător după `count`, la egalitate crescător după `rule`) și `by_decision`. Lista încercărilor oprite (cu `since` și `limit`) întoarce, pentru fiecare încercare: `cart_id`, `at` (momentul scorării), `buyer` (e-mail mascat), `fan_id` (sau nul), `score`, `decision` (`verificare` sau `coada_lenta`), `reasons` (câte `{rule, label, points, text}`, cu `text` = propoziția regulii din 5.5), `status` și `simulated`. `status` este: „Un om a deblocat contul” dacă `cleared`; la „verificare”: „Verificat cu codul simulat” dacă e verificată, altfel „Așteaptă codul de verificare”; la „coadă lentă”: „Admis din coada lentă” dacă sesiunea are loc în banda lentă și e admisă, altfel „În coada lentă”. Pentru interogarea GraphQL, `since` lipsă sau care nu se poate citi înseamnă începutul zilei curente în UTC; `limit` implicit 50, negativ înseamnă 0.

### 5.10 Acțiunile consolei „Anti-fraudă” (acțiuni de server, nu rute HTTP)

| Acțiune | Intrare | Ce face | Răspuns |
|---|---|---|---|
| „Pornește lansarea” / „Schimbă ritmul” | `admit_per_tick` (număr; gol sau text devine „nu e număr”) | LAN-02, LAN-03 | succes „Lansarea e pornită. Intră {n} persoane la fiecare 3 secunde, plus una din coada lentă la al treilea ritm.” sau mesajele erorii (aici un câmp gol dă „Ritmul de admitere trebuie să fie un număr întreg între 1 și 1000.”) |
| „Oprește lansarea” | nimic | LAN-04 | reîmprospătează pagina |
| „Admite acum” | nimic | o bătaie la cerere (LAN-08) | reîmprospătează pagina |
| „Deblochează” | id-ul fanului | LAN-32 | reîmprospătează pagina |
| „Salvează” (regulă) | `id`, `points`, câte un `param_<cheie>` pentru fiecare număr al regulii | LAN-34; un câmp gol devine „nu e număr” și e refuzat | „Regula e salvată.” sau mesajul erorii |
| „Salvează pragurile” | `verificare`, `coada_lenta` | LAN-35 | „Pragurile sunt salvate.” sau mesajul erorii |
| „Simulează o lansare” | `humans`, `bots`, `seed` | 5.8 | „Boți simulați de noi: {încercări} încercări, {comenzi} comenzi plasate, {oprite} oprite. Scor mediu: oameni {a}, boți {b}.” sau mesajul erorii |

Toate acțiunile folosesc „organizator:demo” ca autor în jurnal. După fiecare, pagina `/consola/anti-frauda` și paginile din aplicație se reîmprospătează.

### 5.11 „Pregătește lansarea”, pas cu pas

1. Pe formular: alocarea modelului `extract` (LAN-52); la depășire se întoarce mesajul de limită și nu se mai face nimic.
2. Formularul este „gata” dacă organizatorul și evenimentul nu sunt goale, codul magazinului e valid, lista de bilete nu e goală, iar regulamentul are text și nu depășește limitele documentului (nume de cel mult 200 de caractere, text de cel mult 200000). Numai atunci se cheamă extractorul, fără magazie. Un formular care nu e gata ajunge direct la pasul 3, care îl refuză fără să întrebe extractorul.
3. În magazie, în ordine: se verifică intrările (în ordinea: organizator lipsă `ORGANIZER_REQUIRED` „Scrie numele organizatorului.”; eveniment lipsă `EVENT_REQUIRED` „Scrie numele evenimentului.”; cod invalid `STORE_CODE_INVALID` „Codul magazinului are 2 până la 30 de litere mici, cifre sau cratime, de exemplu dealul-verde.” sau cod luat `STORE_CODE_TAKEN` „Magazinul „{cod}” există deja. Alege alt cod.”; regulament gol `REGULATION_REQUIRED` „Lipește textul regulamentului.”; bilete goale `TICKETS_REQUIRED` „Lipește lista de bilete, câte unul pe linie.”; nume prea lungi `TEXT_TOO_LONG` „Numele organizatorului și al evenimentului pot avea cel mult 200 de caractere.”; liste prea lungi `TEXT_TOO_LONG` „Listele sunt prea lungi. Poți lipi cel mult 100.000 de caractere în fiecare.”); toate erorile se întorc deodată, fără nicio scriere.
4. O ciornă nepublicată cu același cod se șterge (LAN-45).
5. Se citesc cele două liste (5.12) și se fac sku-urile (LAN-46).
6. Regulamentul se trece prin Juridic ca document cu numele `Regulament · <eveniment> · <cod>` și setul de date „lansare”; regulile acceptate rămân neconfirmate și primesc `applies_to_skus` (LAN-47). Documentul prea mare dă eroarea lui din Juridic.
7. Se calculează contradicțiile doar între regulile acestui document și limita (cea mai mică `tickets.limit` din regulile acceptate; fără ea 6, cu sursa „implicit”).
8. Se salvează ciorna (cu lista de verificare calculată) și se scrie `launch.prepared`.

### 5.12 Citirea celor două liste

**Comun.** Textul se desparte în linii (la fiecare linie nouă, cu sau fără retur de car); fiecare linie se taie la capete; liniile goale și cele care încep cu `#` se ignoră, dar numărul liniei rămâne cel din textul întreg (de la 1); câmpurile se despart la `;` și se taie la capete.

**Lista de bilete.** O linie are 6 sau 7 câmpuri: nume; preț RON; taxă RON; stoc; zile; (rate maxime, poate lipsi); data de început. Cu 7 câmpuri al șaselea sunt ratele (poate fi gol); cu 6 nu există rate. Alt număr de câmpuri: eroare „Linia are {n} câmpuri, iar un bilet se scrie așa: nume; preț RON; taxă RON; stoc; zile; rate maxime (poate lipsi); data de început.” Problemele unei linii se adună în ordinea de mai jos, lipite cu un spațiu într-un singur mesaj: numele lipsește sau are peste 120 de caractere: „Numele biletului lipsește sau e prea lung.”; prețul nu e număr sau nu e mai mare ca 0: „Prețul trebuie să fie un număr mai mare ca 0, în RON, de exemplu 199,50.”; taxa nu e număr (zero e bun): „Taxa trebuie să fie un număr în RON, zero sau mai mare, de exemplu 7,50.”; stocul nu e număr întreg (zero e bun): „Stocul trebuie să fie un număr întreg, zero sau mai mare.”; zilele nu sunt întreg între 1 și 14: „Numărul de zile trebuie să fie un număr întreg între 1 și 14.”; ratele, dacă sunt scrise, nu sunt întreg între 2 și 12: „Ratele maxime trebuie să fie un număr întreg între 2 și 12, sau câmpul rămâne gol.”; data nu e o zi reală scrisă AAAA-LL-ZZ: „Data de început trebuie scrisă AAAA-LL-ZZ, de exemplu 2027-07-08.”; numele (fără diferență de litere) a apărut deja pe o linie bună: „Biletul „{nume}” apare și pe linia {n}.” Un bilet bun primește prețul în bani (rotunjit) și taxa în lei. O linie cu probleme nu intră în listă.

**Lista de produse.** O linie are exact 4 câmpuri: nume; tip; preț RON; stoc, altfel „Linia are {n} câmpuri, iar un produs se scrie așa: nume; tip; preț RON; stoc.” Tipul (fără diferență de litere) este `transport`, `cazare` (devine `accommodation`), `fast_lane` sau `merch`; altfel „Tipul „{tip}” nu există. Alege unul dintre: transport, cazare, fast_lane, merch.” Numele ca la bilete („Numele produsului lipsește sau e prea lung.”), prețul număr (zero e bun): „Prețul trebuie să fie un număr în RON, de exemplu 150 sau 150,50.”, stocul întreg zero sau mai mare.

**Numere zecimale.** Spațiile se șterg. Dacă textul arată ca 1 până la 3 cifre urmate de unul sau mai multe grupuri de câte exact 3 cifre după punct, cu zecimale după virgulă opționale, punctele sunt separatori de mii și se șterg; deci `199.555` se citește 199555, iar `199.5` și `199,5` se citesc 199,5. Virgula devine punct. Rezultatul trebuie să fie cifre cu cel mult 2 zecimale; altfel nu e număr (`199,555`, `abc` și textul gol nu sunt numere). Numerele întregi sunt doar cifre (fără semn și fără zecimale). O zi reală înseamnă luna 1 la 12 și ziua existentă în acea lună (30 februarie nu e zi).

### 5.13 Lista de verificare și publicarea

**Cele patru puncte** (în ordinea `rules`, `conflicts`, `lines`, `products`):

| Cheie | Etichetă | Gata când | Detaliu |
|---|---|---|---|
| `rules` | „Reguli de confirmat” | nicio regulă a documentului nu e neconfirmată | fără reguli: „Regulamentul nu a dat nicio regulă de confirmat.”; altfel „{c} din {t} reguli confirmate.” |
| `conflicts` | „Contradicții de rezolvat” | nicio contradicție între regulile documentului | „Nicio contradicție între regulile regulamentului.” sau „1 contradicție stă în picioare.” / „{n} contradicții stau în picioare.” |
| `lines` | „Linii de bilete cu erori” | nicio linie de bilete cu eroare | „Toate liniile din lista de bilete sunt bune.” sau „1 linie are erori și nu intră în magazin până nu o corectezi.” / „{n} linii au erori și nu intră în magazin până nu o corectezi.” |
| `products` | „Produse verificate” | cel puțin un bilet bun și nicio eroare în lista de produse | cu erori de produse: „1 linie din lista de produse are erori.” / „{n} linii din lista de produse au erori.”; fără bilete bune: „Niciun bilet bun în listă, deci nu e nimic de publicat.”; altfel „{n} bilete și {m} produse de verificat înainte de publicare.” (cu „1 bilet” și „1 produs” la singular) |

Ciorna este „gata” când toate patru sunt făcute. Limita este cea mai mică `tickets.limit` din regulile documentului care mai există (o regulă respinsă dispare și limita poate reveni la 6).

**Confirmarea și respingerea unei reguli** sunt ale [modulului 18](18-juridic.md): „Confirmă” pune `confirmed_by`; „Respinge această regulă” șterge regula din magazie și lasă urma în jurnal. Pagina Lansare apelează aceleași acțiuni cu autorul „organizator:demo”.

**Publicarea** (butonul „Publică”), pas cu pas, cu oprire la prima eroare:
1. Ciorna nu există: `DRAFT_NOT_FOUND`, „Pregătirea {id} nu există.”
2. Ciorna e deja publicată: `ALREADY_PUBLISHED`, „Magazinul „{cod}” a fost deja publicat.”
3. Lista nu e gata: câte un `NOT_READY` pentru fiecare punct deschis, cu mesajul „{eticheta}: {detaliul}”.
4. Un sku al ciornei există deja în catalog: `SKU_EXISTS`, „Produsul {sku} există deja în catalog.”
5. Se creează produsele: `product_id` = cel mai mare existent plus poziția (de la 1), `sort_order` la fel față de cel mai mare existent, grupa „bilete”, taxă fixă în lei, stocul și zilele din listă, stoc sintetic, fără date speciale, dreptul de acces de la `starts_on` până la `starts_on` plus (zile minus 1), rate activate doar dacă există rate maxime, ultima dată de plată în rate cu o zi înaintea `starts_on`, sursa „Lansare într-o zi · {organizator} (inventat)”, `read_at` momentul publicării, `store_code` codul.
6. Se creează beneficiile: id `benefit:<cod>:<numele fără diacritice, cu litere mici, orice grup de caractere care nu sunt litere sau cifre devine un `-`, fără `-` la capete; dacă nu rămâne nimic: produs>`, cu `-2`, `-3` la coliziune; `conditions` nul, `example` adevărat, `store_code` codul; `kind` ca în listă (`transport`, `accommodation`, `fast_lane`, `merch`).
7. Limita: dacă printre regulile documentului există o `tickets.limit` confirmată cu valoarea limitei, aceea rămâne; altfel se creează o regulă confirmată (de organizatorul care publică) cu `key` `tickets.limit`, `statement` „Limita standard din Cue Drop: {n} bilete pe persoană.”, `value` = limita, `document` „Valoare implicită din Cue Drop”, `source_sentence` „Regulamentul nu fixează o limită de bilete, așa că se aplică limita standard de {n} bilete pe persoană.”, `applies_to_skus` ca la LAN-47.
8. Ciorna devine „publicat”, cu `published_at`, limita și sursa ei, iar regula limitei se adaugă la `rule_ids`; se scrie `launch.published`.

Magazinul nou se deschide la `/magazin?magazin=<cod>` ([24](24-magazin-cos-plata.md)); recomandările ([20](20-recomandari-suport.md)) nu iau produsele lui în ofertele magazinului implicit.

### 5.14 API-ul GraphQL al modulului

Ruta și verificările sunt cele din [02](02-magazie-date.md), secțiunile 5.6 și 5.7; aici sunt operațiile. Erorile de utilizator nu se aruncă: vin în `user_errors` (listă de `{code, message}`), iar un id necunoscut dă `null` sau listă goală. Cantitățile și ritmurile sunt `Float`, ca valorile 0, -1 sau 1,5 să ajungă la domeniu.

| Operație | Intrări | Ieșire | Rol |
|---|---|---|---|
| `scena_launch` | nimic | `{active, admit_per_tick, started_at}` | client, organizator |
| `scena_queueStatus` | `sessionId` | `{position, ahead, admitted, token, state, lane}`; sesiune necunoscută: `position` 0, `state` `absent`, `token` nul | client, organizator |
| `scena_joinQueue` | `sessionId` | `{status, user_errors}` (starea ca mai sus); în schema aplicației câmpul se numește `status` | client, organizator |
| `scena_startLaunch` | `admitPerTick` (opțional) | `{launch, user_errors}` | organizator |
| `scena_stopLaunch` | nimic | `{launch, user_errors}` | organizator |
| `scena_admitNext` | nimic | `{admitted, launch}` (numărul admișilor la această bătaie) | organizator |
| `scena_riskRules` | nimic | cele șase reguli, câte `{id, label, points, params (listă de {key, value}), sentence}` | organizator |
| `scena_riskThresholds` | nimic | `{verificare, coada_lenta}` | organizator |
| `scena_setRiskRule` | `id`, `points` (opțional), `params` (listă de `{key, value}`, opțională) | `{rule, user_errors}`; la eroare `rule` nul | organizator |
| `scena_setThresholds` | `verificare`, `coadaLenta` | `{thresholds, user_errors}` (la eroare, pragurile neschimbate) | organizator |
| `scena_clearRisk` | `fanId` | `{fan_id, risk_score, user_errors}`; id necunoscut: `fan_id` și `risk_score` nule și `FAN_NOT_FOUND` | organizator |
| `scena_simulateLaunch` | `humans`, `bots`, `seed` | `{simulation, user_errors}`; `simulation` are câmpurile din 5.8, punctul 13, și `label` | organizator |
| `scena_launchStats` | `since` (opțional) | `{in_queue, admitted, sold_tickets, stopped, by_decision}` | organizator |
| `scena_stoppedAttempts` | `since`, `limit` (implicit 50) | lista din 5.9 | organizator |
| `scena_networks` | nimic | rețelele: `{id, members (listă de {fan_id, email, label}, cu fan_id sau email nul; la reconstrucție e-mailul trebuie mascat exact ca în consolă, aplicația veche îl dădea întreg), links, orders, tickets, attempts, explanation, summary}`; `summary` este propoziția calculată sau rezumatul acceptat (5.7, punctul 10) | organizator (alocarea `write`) |
| `scena_launchDrafts` | nimic | toate ciornele, cele mai noi primele | organizator |
| `scena_launchDraft` | `id` | ciorna sau nul | organizator |
| `scena_prepareLaunch` | `organizer`, `event`, `storeCode`, `regulament`, `bilete`, `produse` (poate lipsi) | `{draft, user_errors}`; la eroare `draft` nul | organizator (alocarea `extract`) |
| `scena_publishLaunch` | `id` | `{draft, user_errors}`; ciorna se întoarce și la `NOT_READY` | organizator |

Ciorna din GraphQL (`scena_LaunchDraft`) are: `id`, `organizer`, `event`, `store_code`, `products` (cu `line`, `sku`, `name`, `price` și `fee` în lei ca numere cu zecimale, `stock`, `nr_of_days`, `installments_max_count`, `starts_on`), `benefits` (`line`, `name`, `kind`, `value` în lei, `stock`), `ticket_errors`, `product_errors` (`line`, `message`), `document_name`, `rule_ids`, `ticket_limit`, `ticket_limit_source`, `conflicts`, `checklist`, `ready` (adevărat doar dacă ciorna e „pregătit” și lista e gata, calculat acum), `pending_rules` (cu `status` `pending`), `status`, `created_at`, `published_at`; `conflicts`, `checklist`, `ticket_limit` și `pending_rules` se calculează la interogare. Confirmarea și respingerea regulilor se fac prin `scena_confirmRule` și `scena_rejectRule` ([18](18-juridic.md)).

Contextul cumpărătorului din coș și comandă (`eps_addProductsToCart`, `eps_placeRedirectPaymentOrder`) este `{session_id, device_id, card_fingerprint, queue_token, verification_code}`, toate opționale. Cât lansarea e oprită, contextul se ignoră. Fără context, în lansare, ambele operații dau `QUEUE_REQUIRED`.

### 5.15 Semnale, QM, scenariu

- **Semnale** ([09](09-consola-semnale-creier.md)): (a) „Lansare în desfășurare: {n} încercare oprită” / „încercări oprite”, gravitate 2, doar cât lansarea e pornită, numărând încercările nedeblocate cu decizia „verificare” sau „coadă lentă” scorate de la pornire; detaliul „Încercările au primit un pas în plus sau au mers în coada lentă. Un om poate debloca un cont.”; trimitere `/consola/anti-frauda`. (b) „Rețea de {n} conturi legate între ele”, gravitate 2, câte unul pe rețea, cu propoziția calculată ca detaliu, trimitere `/consola/anti-frauda`. (c) „Lansarea „{eveniment}” nu e pregătită”, gravitate 1, câte unul pe ciornă nepublicată a cărei listă de verificare nu e gata, cu detaliul „De rezolvat: {punctele deschise, cu litere mici, unite prin virgulă}.” și trimitere `/consola/lansare?cod=<cod magazin>`. Regulile unui regulament de lansare nu se numără și la semnalul de reguli în așteptare al Juridicului.
- **QM** ([10](10-qm.md)): zona „anti-fraudă” a uneltei de informare răspunde „Anti-fraudă: lansarea {e pornită|e oprită}, {n} sesiuni în coadă, {n} încercări notate, {n} oprite sau verificate. Demo.” / „Anti-fraud: the launch is {on|off}, {n} sessions in the queue, {n} attempts scored, {n} stopped or checked. Demo.”
- **Scenariul „Lansare cu boți”** ([37](37-regie-scenarii.md)): pașii din 4.8, punctul j; lansarea se pornește cu ritm 10 și se oprește la sfârșit, deci după scenariu lansarea e oprită, cu un `launch.started` și un `launch.stopped`.

## 6. Integrări și cazuri limită

### 6.1 Integrări

| Integrare | Folosință | Variabile de mediu (doar numele) | Limite și rezervă |
|---|---|---|---|
| Modelul Claude (Anthropic) | (a) rezumatul opțional al unei rețele (`scena_networks`, câmpul `summary`); (b) citirea regulamentului la „Pregătește lansarea”, prin extractorul din [18](18-juridic.md) | `ANTHROPIC_API_KEY` | Clientul modelului este cel unic al aplicației ([02](02-magazie-date.md), DAT-24): limită de timp, reîncercări puține, comutatorul „apeluri către model oprite” și numărătoarea. Fără cheie, sau când modelul e oprit, expiră, e aglomerat ori eșuează: propoziția calculată (rețele) sau extractorul pe tipare (regulament); la regulament mesajul primește nota „Modelul nu a putut răspunde…” (3.4). Citirea modelului nu ține magazia. Alocările: `extract` 6 la 10 minute, `write` 20 la 10 minute, pe sesiune. |
| Secretul cozii | semnarea jetoanelor de admitere și a codurilor de verificare | `SCENA_QUEUE_SECRET`, `SCENA_SESSION_SECRET`, `NODE_ENV` | LAN-11: în producție, fără niciunul, eroare; în afara producției, secret public de dezvoltare |
| Browserul | `document.cookie` (cele trei cookie-uri), generarea unui UUID aleatoriu pentru sesiune și dispozitiv, temporizatorul de 3 secunde al paginii, navigarea la `/magazin` | | Un browser fără generator de UUID nu poate folosi sala de așteptare; nu există rezervă. Cookie-urile blocate: pagina scrie, dar nu le poate citi la următoarea interogare și primește mereu alt loc; nu e eroare tratată. |
| Juridic ([18](18-juridic.md)) | documentul regulamentului, regulile extrase, contradicțiile, confirmarea și respingerea | | Modulul 18 trebuie să existe pentru „Lansare într-o zi”; fără el, partea „Lansare într-o zi” nu se poate construi |
| Magazinul ([24](24-magazin-cos-plata.md)) | coș, comandă, bilete, produse, cupoane | | Poarta stă la adăugarea în coș și la plasarea comenzii; magazinul întoarce codurile `QUEUE_REQUIRED`, `VERIFICATION_REQUIRED`, `SLOW_QUEUE` către pagini |
| Nicio plată, niciun e-mail, niciun SMS | | | Totul e simulat |

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Lansarea e oprită și cineva deschide `/lansare` | Cardul „Nicio lansare nu e în desfășurare acum”; nu se creează niciun loc în coadă |
| Lansarea e pornită și cineva intră pe `/magazin` fără admitere | Bannerul „Lansarea biletelor e în desfășurare”; la adăugare în coș, cardul „Intră întâi în sala de așteptare” și coșul nu se schimbă |
| Lansarea se oprește cât cineva e în coadă | Coada rămâne în magazie (pentru consolă); sala spune „Nicio lansare…”; magazinul nu mai cere nimic; jetoanele nu mai contează |
| Lansarea se repornește (după oprire) | Coada se golește, `ticks` și `last_tick` merg pe 0, `seq` continuă; cine are jeton valabil (10 minute) poate cumpăra în continuare; cine era în coadă primește alt loc la următoarea interogare a paginii |
| Lansarea e pornită și se apasă din nou „Pornește lansarea” (acum „Schimbă ritmul”) | Se schimbă doar ritmul; nici coada, nici `started_at` nu se ating; nu se scrie niciun `launch.started` |
| „Admite acum” când nimeni nu așteaptă | `ticks` crește cu 1, nimeni nu e admis, nu se scrie nimic în jurnal |
| „Admite acum” cu lansarea oprită | Nu face nimic (0 admiși); butonul oricum nu e afișat |
| Aceeași sesiune cere de două ori sala | Același loc; nu se scrie al doilea `queue.joined` |
| Admiterea expiră cât cumpărătorul se gândește | Jetonul nu mai e valabil: plasarea dă `QUEUE_REQUIRED`; cardul îl trimite la coadă, unde primește un loc nou la sfârșit |
| Cookie-ul sesiunii lipsește la o cerere de magazin | Jetonul nu poate fi verificat: `QUEUE_REQUIRED` |
| Jetonul unei sesiuni folosit cu altă sesiune | Refuzat (`QUEUE_REQUIRED`) |
| Jeton cu expirarea modificată de mână | Semnătura nu se mai potrivește: refuzat |
| Coș cu e-mail lipsă | Nu se scorează și nu se scrie nicio încercare; comanda își dă singură eroarea |
| Coș inexistent sau deja plasat | Poarta nu obiectează (comanda e idempotentă și răspunde și fără jeton) |
| Coșul calm își schimbă cantitatea de la 1 la 8 după o încercare „trece” | Se scorează din nou; ajunge la „verificare” (40 de puncte) |
| Coș în „verificare” sau „coadă lentă” își schimbă conținutul | Decizia rămâne cea veche (nu se rescorează) |
| Cod de verificare scris cu spații în jur | Se taie spațiile; codul corect trece |
| Cod de verificare greșit sau cu mai puține cifre | `VERIFICATION_REQUIRED` cu „Codul nu este cel afișat în pagină. Încearcă din nou.”; câmpul rămâne |
| Încercare în coada lentă și organizatorul deblochează fanul | Comanda trece (încercarea e marcată „cleared”) |
| Un fan deblocat cumpără din nou calm | Riscul rămâne 0 |
| Fan cu mai multe încercări în ultimele 24 de ore | `risk_score` e cel mai mare scor dintre cele nedeblocate; încercările mai vechi de 24 de ore nu mai contează |
| Regula are 0 puncte | Nu se aplică niciodată |
| Praguri `verificare` ≥ `coada_lenta`, în afara 1 la 100 sau cu zecimale | `BAD_THRESHOLDS`, neschimbate |
| Număr de regulă 0, negativ, cu zecimale sau peste 10000 | `BAD_PARAM`, neschimbat |
| Cheie de număr care nu există la acea regulă (prin GraphQL) | `BAD_PARAM` cu numele regulii și al cheii |
| Simulare cu lansarea oprită | `LAUNCH_NOT_ACTIVE`; formularul are butonul dezactivat și un rând explicativ |
| Simulare cu 0 oameni și 0 boți, numere negative, cu zecimale, peste 2000 sau sămânță nenumerică | `BAD_SIMULATION`, nimic scris |
| Simulare cu doar oameni | Toți trec și cumpără; scorul mediu al boților e 0 |
| Simulare cu doar boți | Aproape niciunul nu cumpără; scorul mediu al oamenilor e 0 |
| Simulare mare (2000 + 2000) | Biletele pot ajunge la stocul produsului: coșurile care nu mai pot primi produsul sunt sărite, comenzile eșuate nu se numără |
| Altă simulare cu aceeași sămânță pe aceeași magazie | Sesiunile și e-mailurile au aceleași nume; locurile existente rămân, e-mailurile colizionează cu cele de la prima rulare (rețeaua crește); rezultatul nu e garantat identic cu prima rulare |
| Tabelul opririlor are peste 50 de rânduri | Se arată doar cele mai noi 50; insigna numără rândurile arătate |
| E-mail cu partea locală goală sau fără `@` la mascare | Prima literă lipsește (șir gol), apoi `***`; fără `@` nu se adaugă domeniu |
| Două rețele cu același număr de membri | Se ordonează după `id` |
| Rețea cu membri fără profil de fan | Membrul are `email` în loc de `fan_id`; consola nu-i arată butonul „Deblochează” |
| Rezumatul modelului conține un număr nou, e gol sau modelul eșuează | Se arată propoziția calculată |
| `since` nevalid la GraphQL | Începutul zilei curente (UTC) |
| Cod de magazin cu majuscule la „Pregătește” | Se aduce la litere mici |
| Cod de magazin rezervat (`bp`, `program-test`), deja în catalog sau deja publicat | `STORE_CODE_TAKEN` |
| A doua pregătire cu același cod, ciorna nepublicată | O înlocuiește pe prima (reguli, document, ciornă); se scrie `launch.replaced` |
| Pregătire cu regulament fără nicio regulă | Lista are punctul „Reguli de confirmat” gata, cu „Regulamentul nu a dat nicio regulă de confirmat.” |
| Pregătire fără niciun bilet bun | „Produse verificate” rămâne deschis cu „Niciun bilet bun în listă, deci nu e nimic de publicat.”; nu se poate publica |
| `?cod=` care nu există | Se arată cea mai nouă ciornă |
| Publicare când limita regulamentului a fost respinsă | Limita revine la 6 și se publică regula standard confirmată |
| Publicare a unui sku care a apărut între timp în catalog | `SKU_EXISTS` |
| Publicare de două ori | `ALREADY_PUBLISHED` |
| O linie de bilete cu 6 sau 7 câmpuri dar cu al șaselea gol | Fără rate (6 câmpuri: fără rate; 7 câmpuri cu al șaselea gol: fără rate) |
| `199.555` într-o listă | Se citește 199555 (punctul cu exact trei cifre după el este separator de mii) |
| Alocarea `extract` epuizată | Mesajul de limită; nimic scris |
| Mod doar citire pornit | Acțiunile de scriere sunt refuzate cu starea standard (423 pe GraphQL) |

### 6.3 Precizări

Precizările de mai jos câștigă în fața oricărui text mai vechi din acest fișier sau din alt document.

1. **Organizatorul și `/lansare`.** Poarta de roluri nu lasă un organizator (sesiune de rol) pe `/lansare`; el primește 403. Numai proprietarul și clientul intră. Butonul „Deschide sala de așteptare” din „Anti-fraudă” se construiește oricum, spre `/lansare`, fără să schimbe poarta.
2. **Bannerul din magazin** nu are variantă în engleză în aplicația existentă. Se construiește cu textul românesc din 3.2; o variantă în engleză („Ticket launch is under way”, „To buy, go to the waiting room first. When it is your turn, we send you here.”, „Go to the waiting room”) este permisă, dar nu e cerută.
3. **Numele câmpurilor GraphQL.** Fișierul [02](02-magazie-date.md) descrie `scena_joinQueue` ca întorcând `{queue, user_errors}` și `scena_admitNext` ca întorcând `{admitted, user_errors}`. În aplicație, câmpul stării din `scena_joinQueue` este `status`, iar `scena_admitNext` întoarce `{admitted, launch}`. Se construiesc așa; codul și testele sunt adevărul.
4. **Chei de dicționar nefolosite.** `af.live`, `af.k.networks`, `af.k.networks.d`, `af.chip.hold`, `ln.rules.none` și `ln.conflicts.none` există în dicționar, dar nu apar pe nicio pagină. Textele lor: „Lansare live” / „Launch live”; „Rețele” / „Networks”; „grupuri de conturi legate” / „groups of linked accounts”; „de verificat” / „to check”; cele două din 3.4. Nu trebuie afișate.
5. **Ceasul.** Paginile și acțiunile web folosesc momentul real al cererii; operațiile GraphQL folosesc ceasul pe care îl dă gazda ([02](02-magazie-date.md), 5.9). Toate momentele de aici (bătaie, expirare, vârsta unui scor) sunt comparate cu acel ceas al cererii.
6. **Numărul `ticks`** este global: o simulare și „Admite acum” îl cresc la fel ca bătaia automată. De aceea banda lentă poate primi o persoană la o bătaie dată de simulare.
7. **O lansare nu șterge încercările.** Pornirea golește coada și contoarele de bătăi, dar nu `attempts`, nu fanii și nu jurnalul. Cifrele paginii („În coadă”, „Admiși”, „Bilete vândute”, deciziile) se calculează doar de la `started_at`; tabelul opririlor la fel; rețelele și semnalul (b) din 5.15 folosesc toate încercările, oricât de vechi.
8. **Sesiunea botului simulat nu are cookie.** Persoanele simulate nu trec prin cookie-uri; poarta primește contextul lor direct.
9. **`position` la o persoană admisă este 0**, nu 1. Pagina arată „Locul tău: {n}” doar în starea „În coadă”, deci n e cel puțin 1.
10. **Limitele câmpurilor HTML sunt doar sugestii.** Câmpul de ritm (1 la 1000), punctele (0 la 100), numerele regulilor (minim 1), pragurile (1 la 99 și 2 la 100), oamenii și boții (0 la 2000) au limite și în formular, dar domeniul decide și întoarce mesajele din 5.1. Un câmp gol la ritm, la puncte, la numere sau la praguri este citit ca „nu e număr” și refuzat.
11. **Mesajele consolei „Anti-fraudă”** (succes, erori, stări, etichetele regulilor, propozițiile regulilor) sunt doar în română și apar la fel în limba engleză. Mesajele paginii „Lansare” se traduc prin glosarul din 3.5.
12. **Alocarea modelului** pentru „Pregătește lansarea” se socotește înainte de orice altă verificare a formularului: și un formular greșit consumă o cerere din cele 6.
13. **`ready` din GraphQL** este adevărat doar dacă ciorna e „pregătit” și lista e gata acum; după publicare este fals.
14. **Beneficiile publicate** pe magazinul nou au `example` adevărat și apar pe pagina „Lansare” ca „marcate „exemplu””. Biletele au `stock_synthetic` adevărat.
15. **Unde apare numărul comenzii.** Prima comandă nouă a testelor depinde de câte comenzi are magazia de start (3 sau 8, vezi 4.8, punctul e); testele nu trebuie să-l scrie de mână, ci să-l ia din magazie, în afară de cel de GraphQL care presupune magazia cu 3 comenzi.
16. **Rolul bătăii automate.** Fără un vizitator care ține deschisă sala de așteptare, coada nu avansează (nu există un ceas pe server care să dea bătăi). Asta e voit: „Coada avansează singură la fiecare 3 secunde cât timp cineva o ține deschisă.” De aceea „Admite acum” există.
17. **Mărci de timp.** Toate momentele din magazie sunt șiruri ISO în UTC cu milisecunde (`2026-11-26T12:00:00.000Z`), cu excepția lui `last_tick`, care e număr de milisecunde.

## 7. Criterii de acceptare

Testele se scriu pe datele din 4.8 (momentul `2026-11-26T12:00:00Z`, „încercarea calmă”, scena magazinului, exemplul și textele de test). „Magazie goală” înseamnă o magazie fără date semănate; „magazie semănată” înseamnă cea din 4.8, punctul e.

### 7.1 Grupul de teste „coada”

- Dacă trei sesiuni a, b, c intră pe rând, atunci locurile lor sunt 1 (ahead 0), 2 (ahead 1), 3 (ahead 2), neadmise, fără jeton.
- Dacă aceeași sesiune intră a doua oară la 5 secunde distanță, atunci rămâne pe locul 1, în coadă sunt 2 locuri și jurnalul are două `queue.joined`.
- Dacă se întreabă de o sesiune necunoscută, atunci starea este poziția 0, ahead 0, neadmis, fără jeton, `absent`, bandă nulă.
- Dacă ritmul e 2 și 3 sesiuni așteaptă, atunci o bătaie admite 2 (întoarce 2), cele două au `admitted`, `state` „admitted”, poziția 0 și un jeton cu forma „cifre, punct, 64 de cifre hexazecimale”, a treia e pe locul 1 cu ahead 0 și jurnalul are 2 `queue.admitted`.
- Dacă lansarea nu e pornită, atunci o bătaie întoarce 0 și nimeni nu e admis.
- Dacă ritmul e 1, 4 sesiuni normale și 2 în banda lentă așteaptă, atunci: bătaia 1 admite 1, bătaia 2 admite 1 și prima din banda lentă tot nu e admisă, bătaia 3 admite 2 (una normală și prima lentă), a doua lentă rămâne pe locul 1, bătăile 4 și 5 n-o admit, bătaia 6 o admite.
- Dacă o admitere a expirat (11 minute mai târziu), atunci starea este „expired”, fără jeton, iar o nouă intrare o pune din nou „waiting” pe locul 1.

### 7.2 Grupul de teste „jetonul”

- Dacă un jeton e făcut pentru o sesiune și momentul e înainte de expirare (inclusiv la o milisecundă înainte), atunci e valabil pentru acea sesiune.
- Dacă momentul e exact expirarea sau după ea, atunci jetonul nu e valabil; valabilitatea e de 600000 ms.
- Dacă jetonul e folosit cu altă sesiune, atunci nu e valabil.
- Dacă expirarea unui jeton e înlocuită cu una mai târzie și semnătura rămâne, atunci nu e valabil.
- Dacă jetonul e `null`, lipsă, gol, „abc”, „.”, „x.y”, „123.” sau „99999999999999.zz”, ori sesiunea e nulă, atunci nu e valabil și nu se aruncă nicio excepție.
- Dacă secretul cozii se schimbă, atunci jetoanele făcute cu secretul vechi nu mai sunt valabile, cele noi sunt, iar la revenirea la secretul vechi revin cele vechi.

### 7.3 Grupul de teste „lansarea”

- Dacă nu s-a pornit nimic, atunci starea este oprită, ritm 10, `started_at` nul.
- Dacă se pornește cu ritmul 5 și coada avea un loc vechi, atunci starea este activă, ritm 5, `started_at` momentul pornirii, coada e goală și jurnalul are un `launch.started`.
- Dacă se pornește a doua oară cu ritmul 20, atunci ritmul devine 20, `started_at` rămâne și jurnalul tot are un singur `launch.started`.
- Dacă ritmul e 0, -1, 1,5 sau 5000, atunci pornirea e refuzată și lansarea rămâne oprită.
- Dacă lansarea se oprește de două ori, atunci a doua oprire reușește fără efect și jurnalul are un singur `launch.stopped`.

### 7.4 Grupul de teste „regulile de risc ca date”

- Dacă nu s-a schimbat nimic, atunci regulile sunt, în ordine, `too_fast` 35, `shared_device` 30, `shared_card` 30, `similar_email` 25, `over_limit` 40, `own_code` 20, fiecare cu etichetă și propoziție nevide.
- Dacă `too_fast` primește 50 de puncte și 5 secunde, atunci regula e schimbată, propoziția conține „5 secunde”, `own_code` rămâne cea implicită și jurnalul are un `risk.rules_changed` cu punctele 35 înainte și 50 după.
- Dacă punctele sunt -1, 101 sau 1,5, ori un număr necunoscut sau 0, ori regula nu există (`RULE_NOT_FOUND`), atunci totul e refuzat, regulile rămân cele implicite și jurnalul nu are `risk.rules_changed`.
- Dacă pragurile implicite sunt 40 și 70 și se schimbă în 30 și 60, atunci se păstrează; dacă se încearcă 70/40, 50/50, 0/50, 20/101 sau 20,5/60, atunci sunt refuzate și rămân 30/60, iar jurnalul are un singur `risk.rules_changed`.

### 7.5 Grupul de teste „scorul”

- Dacă încercarea e calmă, atunci scorul e 0, fără motive, „trece”.
- Dacă `started_at` e cu 7999 ms înaintea trimiterii, atunci `too_fast` se aplică (35 de puncte, scor 35); la 8000 ms nu se aplică.
- Dacă două alte coșuri cu același dispozitiv sunt în ultimele 10 minute, atunci al treilea coș nu aplică `shared_device`; cu un al treilea coș vechi și un al patrulea nou, aplică (30 de puncte).
- Dacă coșurile sunt mai vechi de 10 minute sau pe alt dispozitiv, atunci regula nu se aplică.
- Dacă două adrese au aceeași amprentă, atunci a treia adresă diferită aplică `shared_card` (30 de puncte); o altă amprentă sau amprentă nulă nu aplică.
- Dacă `Ana.Pop+bilet@Example.test` se normalizează, atunci e `anapop@example.test`; `ana.pop3@example.test` are familia `anapop@example.test`; `1234@example.test` are familia `1234@example.test`.
- Dacă `anapop1@` și `ana.pop2@example.test` există, atunci o încercare cu `ana.pop2` nu aplică `similar_email` (doar doi cumpărători), iar una cu `ana.pop+x@example.test` aplică (25 de puncte); `altcineva@` și un alt domeniu nu aplică.
- Dacă două comenzi plasate au `dan.m1@` și `dan.m2@example.test`, atunci o încercare cu `danm3@example.test` aplică `similar_email`.
- Dacă `quantity` e 6, atunci nu se aplică `over_limit`; la 7 se aplică (40 de puncte). Dacă cumpărătorul `cumpar.tor@example.test` are 4 bilete și cere 3, atunci se aplică și cu `cumpartor@example.test` și cu `cumpartor+x@example.test`.
- Dacă există o regulă `tickets.limit` cu valoarea 4, neconfirmată, atunci limita rămâne 6; după confirmare e 4, cantitatea 5 aplică `over_limit`, cantitatea 4 nu.
- Dacă cuponul `VLAD1` e al fanului `vlad.cod@example.test`, atunci o încercare cu e-mailul `vladcod+bilete@example.test` și cuponul `vlad1` aplică `own_code` (20 de puncte); alt e-mail, cupon inexistent sau fără cupon nu aplică.
- Dacă se aplică `too_fast`, `shared_device`, `shared_card`, `similar_email` și `over_limit` deodată (35+30+30+25+40 = 160), atunci scorul e 100 și decizia „coadă lentă”.
- Dacă `over_limit` are pe rând 39, 40, 69 și 70 de puncte, atunci deciziile sunt „trece”, „verificare”, „verificare”, „coadă lentă”.
- Dacă pragurile devin 30 și 35, atunci o încercare doar cu `too_fast` (35) devine „coadă lentă”.
- Dacă o regulă are 0 puncte, atunci nu se aplică.
- Dacă încercarea e deja în magazie, atunci nu se numără pe sine la „celelalte”.
- Dacă se scorează, atunci nu se scrie nimic: `attempts` rămâne gol și jurnalul nu crește.

### 7.6 Grupul de teste „poarta”

- Dacă lansarea nu e pornită, atunci adăugarea și plasarea nu obiectează și nu se scrie nicio încercare.
- Dacă lansarea e pornită și jetonul lipsește, e `gunoi`, ori sesiunea nu se potrivește, atunci rezultatul e exact `QUEUE_REQUIRED`; cu jetonul bun nu obiectează.
- Dacă momentul e peste 11 minute după admitere, atunci adăugarea dă `QUEUE_REQUIRED`.
- Dacă lansarea se oprește, atunci adăugarea trece din nou fără jeton.
- Dacă încercarea e calmă, atunci plasarea trece și încercarea e păstrată cu „trece” și scor 0.
- Dacă coșul are 9 bilete (40 de puncte), atunci plasarea dă `VERIFICATION_REQUIRED`; un cod de „12” tot `VERIFICATION_REQUIRED`; codul afișat trece; apoi nu se mai cere.
- Dacă `over_limit` valorează 80 de puncte, atunci plasarea dă `SLOW_QUEUE` cu mesajul care conține „Comanda ta e în coada de verificare” și niciunul din cuvintele „fraud”, „bot”, „suspect”, „hoț”; sesiunea e în banda lentă și neadmisă; încă o încercare dă tot `SLOW_QUEUE`; după încă trei bătăi date la rând, banda lentă ajunge la a treia bătaie a lansării, sesiunea e admisă din ea și plasarea trece.
- Dacă un om a marcat încercarea ca deblocată, atunci o comandă „coadă lentă” trece.
- Dacă după o încercare calmă se adaugă 8 bilete (cantitatea ajunge la 9), atunci plasarea e rescorată și cere verificare.
- Dacă coșul nu există sau nu are e-mail, atunci poarta nu obiectează și nu scrie nicio încercare.
- Dacă coșul are număr de comandă, atunci plasarea trece fără să mai ceară nimic.
- Dacă aceeași încercare se înregistrează din nou direct, atunci în `attempts` rămâne o singură intrare pentru acel coș.

### 7.7 Grupul de teste „încercările înregistrate”

- Dacă o încercare se înregistrează (`started_at` cu 1000 ms înainte, `ruxi@example.test`, nume „Ruxi”), atunci scorul e 35, decizia „trece”, fără cod, `cleared` fals, sintetică; `risk.scored` are scorul, decizia, `session_id` și motivul `too_fast` cu 35; fanul are `risk_score` 35 și numele „Ruxi”.
- Dacă fanul are o încercare de 65 și apoi una calmă, atunci `risk_score` rămâne 65 și riscul recent e 65; peste 25 de ore e 0.
- Dacă fanul `fan.demo@example.test` există deja, atunci numele „Fan demo” nu se schimbă.
- Dacă o încercare dă 45 de puncte, atunci decizia e „verificare”, codul are 6 cifre și e cel al coșului, alt coș are alt cod, iar codul e „în așteptare” pe pagina de plată.
- Dacă se dă un cod greșit, atunci apare `VERIFICATION_REQUIRED` și codul rămâne în așteptare; cu codul corect (chiar cu spații în jur) reușește; a doua confirmare nu scrie încă un `risk.verified`; un coș necunoscut nu se poate confirma.
- Dacă o sesiune admisă primește „coadă lentă”, atunci este în banda lentă, „waiting”, neadmisă; la bătaia 2 tot nu e admisă, la bătaia 3 e admisă din banda lentă.
- Dacă decizia e „trece”, atunci nu se cere cod, nu se mută nimeni în coadă și nu e nimic în așteptare.
- Dacă un om deblochează fanul (`marius@example.test`, risc 65), atunci riscul fanului e 0, toate încercările lui sunt „cleared”, jurnalul are un `risk.cleared` cu `previous_score` 65 și autorul dat; o încercare nouă calmă lasă riscul 0.
- Dacă deblocarea se cere cu e-mailul în loc de id, atunci reușește; un id necunoscut dă `FAN_NOT_FOUND`, nu excepție.

### 7.8 Grupul de teste „efecte între funcții”

- Dacă fanul Matei are risc 59, atunci primește în continuare oferte; la 60 nu mai primește nicio ofertă.
- Dacă un fan cu risc 90 e deblocat, atunci ofertele lui revin.
- Dacă fanul Ana (30000 de vizualizări) are risc 75, atunci clasamentul devine Bogdan loc 1, Carmen loc 2, pagina ei are „reținut”, fără loc și fără premiu, iar clipurile ei sunt reținute cu motivul „Un om verifică contul”; pagina lui Bogdan nu e reținută.
- Dacă riscul Anei e 59, atunci rămâne pe locul 1.
- Dacă Ana e deblocată, atunci clasamentul revine la Ana, Bogdan, Carmen și clipurile ei nu mai sunt marcate.

### 7.9 Grupul de teste „rețelele de conturi”

- Dacă trei cumpărători (`a@`, `b@`, `c@example.test`) folosesc dispozitivul `dev-comun-123456`, atunci există o rețea cu 3 membri, legătura `device` cu valoarea mascată `dev…56` și 3 încercări.
- Dacă doar doi cumpărători sunt legați, atunci nu e rețea; cu al treilea e.
- Dacă A și B au dispozitivul `x1`, B și `tom1@` au cardul `fp-aaaa1111`, iar `tom1@` și `tom.2@example.test` sunt aceeași familie, atunci e o rețea cu 4 membri și legături de tip `card`, `device`, `email`.
- Dacă există grupuri de 3, 4 și 2 cumpărători, atunci se arată rețelele de 4 și 3, în această ordine.
- Dacă `dan.m1@example.test` are o comandă de 2 bilete și `dan.m2@` și `danm3@example.test` au încercări, atunci rețeaua are 3 membri, legătura `email` cu `d***@example.test`, 1 comandă și 2 bilete.
- Dacă dispozitivul e `dispozitiv-secret-77` și amprenta `fp-0123456789abcdef`, atunci textul rețelei nu conține niciuna din aceste valori, nici `sofia.mare1@example.test` sau `sofiamare@example.test`; legăturile sunt `card`, `device`, `email`; toate etichetele membrilor conțin `***`; `Ana.Pop@Example.test` se mascează „a***@example.test”, `fp-0123456789abcdef` „fp-…ef”, `abc` „a…”.
- Dacă membrii au profil de fan, atunci fiecare are un `fan_id` care începe cu `fan:`.
- Dacă o rețea are 3 membri, un dispozitiv și un card, 3 încercări, 0 comenzi și 0 bilete, atunci propoziția e „Rețea de 3 cumpărători legați prin un dispozitiv comun și un card comun. 3 încercări de cumpărare, 0 comenzi plasate și 0 bilete.”; propoziția și `id` sunt aceleași la a doua calculare. Dacă datele sunt 5 cumpărători, două dispozitive, o familie, 1 încercare, 20 de comenzi și 1 bilet, atunci propoziția e „Rețea de 5 cumpărători legați prin 2 dispozitive comune și o familie de adrese de e-mail asemănătoare. 1 încercare de cumpărare, 20 de comenzi plasate și 1 bilet.”
- Dacă propoziția e calculată, atunci nu conține linie de pauză lungă sau mijlocie.
- Dacă nu există scriitor, atunci rezumatul e propoziția calculată; dacă rezumatul modelului folosește doar numere din fapte („Trei cumpărători folosesc același dispozitiv, în 3 încercări. Un om hotărăște ce urmează.”), atunci e primit; dacă conține „12”, e gol sau modelul aruncă o eroare, atunci rămâne propoziția calculată.
- Dacă se strâng faptele unei rețele, atunci toate numerele din ele sunt dintre 3, 0 și 56; dacă `ANTHROPIC_API_KEY` lipsește sau e doar spații, atunci nu se alege niciun model.

### 7.10 Grupul de teste „simularea”

- Dacă simularea rulează de două ori cu sămânța 7 (40 de oameni, 30 de boți), atunci rezumatele și statisticile sunt identice; cu sămânța 8 rezumatul diferă.
- Dacă sămânța e 3, atunci scorul mediu al boților e mai mare decât al oamenilor, cel puțin 70, iar al oamenilor sub 40.
- Dacă sunt 20 de oameni și 20 de boți, atunci admiși 40, încercări 40, comenzi 20, „trece” 20, „verificare” plus „coadă lentă” 20, biletele cel puțin 20, iar toți cumpărătorii cu comenzi au un punct în adresă și nu încep cu „bilet”.
- Dacă sunt 10 oameni, 12 boți și ritm 4, atunci bătăile sunt 6 (22 împărțit la 4, rotunjit în sus), jurnalul are cel puțin 22 `queue.joined`, exact 22 `risk.scored`, iar unele locuri sunt în banda lentă.
- Dacă se simulează, atunci toate încercările sunt sintetice și simulate, toate locurile, comenzile, biletele și evenimentele `cart.`, `order.`, `ticket.`, `queue.`, `risk.`, `launch.` sunt sintetice; eticheta e „Boți simulați de noi”; există cel puțin o rețea cu cel puțin 9 membri (6 oameni, 9 boți) și textul rețelelor nu conține „bilet” urmat de cifră.
- Dacă lansarea nu e pornită, atunci simularea dă `LAUNCH_NOT_ACTIVE`; dacă e pornită, perechile (0, 0), (-1, 3), (1,5, 3), (5000, 1) și o sămânță care nu e număr dau refuz și nu se scrie nicio încercare.
- Dacă sunt doar 8 oameni, atunci 8 comenzi și 8 „trece”; dacă sunt doar 10 boți, atunci mai puțin de 3 comenzi și scorul mediu al oamenilor 0.
- Dacă se rulează seria cu sămânța 9 (15 oameni, 15 boți, ritm 5) și `since` e începutul timpului, atunci `admitted` e 30, `in_queue` este numărul deciziilor „coadă lentă”, `sold_tickets` este egal cu biletele din rezumat, `by_decision` este cel din rezumat, există numărători pe reguli în ordine descrescătoare, cu „Peste limita de bilete pe persoană” și „Cumpărare prea rapidă” cu numărătoare pozitivă.
- Dacă `since` e cu o secundă după simulare, atunci toate numărătorile sunt 0, la fel ca într-o magazie goală.
- Dacă se citește tabelul opririlor după (5 oameni, 12 boți), atunci rândurile sunt simulate, cu cumpărător mascat (`***`), cu cel puțin un motiv, cu `fan_id`, cel puțin unul are starea „În coada lentă”, iar textul nu conține o adresă „bilet” urmată de cifră.
- Dacă se rulează seriile din 4.8, punctul i, atunci rezumatele au exact valorile de acolo.

### 7.11 Grupul de teste „GraphQL: lansare, coadă, reguli, simulare” (gemenul)

- Dacă se citește `scena_launch` la început, atunci e `{active: fals, admit_per_tick: 10, started_at: nul}`; după `scena_startLaunch` cu 3, e activ cu 3 și momentul; după oprire, inactiv.
- Dacă ritmul e 0, atunci răspunsul nu are `errors` GraphQL, `user_errors[0].code` e `BAD_RATE` și lansarea rămâne inactivă.
- Dacă două sesiuni intră (ritm 1), atunci a e pe locul 1 și b pe 2; a doua intrare a lui a rămâne pe 1; o bătaie admite 1; a are `admitted`, `state` „admitted”, poziția 0 și jeton de forma „cifre, punct, 64 hex”; b e pe locul 1, ahead 0.
- Dacă ID-urile sunt necunoscute, atunci nu există `errors` GraphQL: sesiunea necunoscută are poziția 0, `state` `absent`, jeton nul; rețelele sunt goale; `scena_joinQueue` cu „   ” dă `BAD_SESSION`; `scena_clearRisk` pe un fan inexistent dă `fan_id` și `risk_score` nule și `FAN_NOT_FOUND`; `scena_setRiskRule` pe o regulă inexistentă dă `rule` nul și `RULE_NOT_FOUND`.
- Dacă se citesc regulile, atunci ordinea e cea din 4.8, `too_fast` are 35 de puncte și numărul `seconds` 8, pragurile sunt 40/70; după schimbarea lui `too_fast` (50, `seconds` 5) propoziția conține „5 secunde”; pragurile 30/60 se salvează, 80/60 dă `BAD_THRESHOLDS` și pragurile rămân 30; punctele 500 dau `BAD_POINTS` cu `rule` nul.
- Dacă lansarea e oprită, atunci un coș și o comandă fără context reușesc, cu număr de comandă care începe cu `SCN-`.
- Dacă lansarea e pornită (ritm 5), atunci adăugarea fără jeton dă `QUEUE_REQUIRED` cu mesaj care conține „sala de așteptare” și `total_quantity` 0; plasarea fără jeton dă comandă nulă și `QUEUE_REQUIRED`; un jeton `gunoi` dă `QUEUE_REQUIRED`.
- Dacă o sesiune admisă folosește jetonul ei, atunci adăugarea și plasarea reușesc (număr de comandă cu `SCN-`); cu altă sesiune dă `QUEUE_REQUIRED`.
- Dacă o comandă de 9 bilete e plasată la un minut după coș, atunci primul răspuns dă `VERIFICATION_REQUIRED` și comandă nulă; codul de 6 cifre e în încercare; un cod greșit dă tot `VERIFICATION_REQUIRED`; codul corect dă comandă.
- Dacă un coș deja plasat primește din nou plasarea după pornirea lansării, atunci răspunde fără jeton cu aceeași comandă (în magazia cu 3 comenzi: `SCN-000004`).
- Dacă se simulează (20 oameni, 14 boți, sămânța 42) cu lansarea oprită, atunci `simulation` e nul și `LAUNCH_NOT_ACTIVE`; cu lansarea pornită (ritm 5) răspunsul are 20 și 14, 20 de comenzi, eticheta „Boți simulați de noi” și scor mediu al boților mai mare decât al oamenilor; statisticile de la 2026-01-01 au `admitted` 34, „trece” 20 și numărători pe reguli; `scena_stoppedAttempts` cu limita 3 are 3 rânduri cu cumpărător mascat și cel puțin un motiv; `scena_networks` are cel puțin o rețea cu cel puțin 14 membri, `summary` egal cu `explanation` și niciun text „bilet” urmat de cifră.
- Dacă scriitorul de rezumate întoarce un text cu numere din fapte („O grupare de 3 cumpărători pe același dispozitiv; un om hotărăște.”), atunci `summary` e acel text; dacă întoarce „O grupare de 77 de cumpărători.”, atunci `summary` e `explanation`.
- Dacă un fan are risc 80 și se apelează `scena_clearRisk`, atunci răspunsul are id-ul fanului, risc 0 și fără erori, iar fanul are riscul 0.

### 7.12 Grupul de teste „sala de așteptare, cookie-uri și magazin” (interfață)

- Dacă lansarea nu e pornită, atunci sala răspunde „inactiv” și nu se pune nimeni în coadă.
- Dacă lansarea e pornită cu ritm 1, a avut loc prima bătaie și altcineva e în coadă, atunci o sesiune nouă e „waiting”, pe locul 2, ahead 1, neadmisă, fără jeton, nu e în banda lentă; a doua interogare dă tot locul 2; în coadă sunt 2 locuri.
- Dacă ritmul e 1 și o sesiune e în coadă, atunci la 3 secunde ecranul unei alte sesiuni arată „waiting” pe locul 1 (prima a fost admisă); la 4 secunde o nouă interogare nu dă bătaie (0); la 6,1 secunde alta e „admitted” și are jeton care începe cu cifre și punct.
- Dacă identificatorul sesiunii e gol, „scurt”, cu spații, un număr, nul sau de 101 caractere, atunci starea e „invalid” și nu se intră în coadă; un identificator valid trece.
- Dacă o admitere a expirat și trec 11 minute, atunci sala pune sesiunea din nou la coadă (`waiting`).
- Dacă un loc e mutat în banda lentă, atunci sala arată `slow` adevărat și „waiting”.
- Dacă cookie-urile sunt `scena_session`, `scena_device` și `scena_queue_token`, atunci contextul cumpărătorului are `session_id`, `device_id`, `queue_token`, `card_fingerprint` nul și `verification_code` fără spații („123456” din „ 123456 ”); fără cookie-uri totul e nul.
- Dacă nu e lansare, atunci sala nu e necesară; cu lansare pornită și fără cookie, e necesară; cu jeton valabil și sesiune potrivită nu e necesară; cu altă sesiune e necesară; după oprire nu e necesară.
- Dacă lansarea nu e pornită, atunci adăugarea în coș merge cu sau fără context, ca înainte.
- Dacă lansarea e pornită și nu e jeton, atunci adăugarea dă `QUEUE_REQUIRED`, câmpul de eroare e doar `queue` și nu se creează niciun coș.
- Dacă cumpărătorul are jeton și un coș calm, atunci plătește.
- Dacă cumpărătorul are 9 bilete, atunci prima plată dă `VERIFICATION_REQUIRED` (câmpul `verification`); codul afișat e din 6 cifre; un cod greșit nu trece, cel afișat trece și apoi nu mai e nimic în așteptare.
- Dacă decizia e „coadă lentă”, atunci eroarea e `SLOW_QUEUE`, în câmpul `slow`.
- Dacă eroarea e `queue`, atunci cardul trimite la `/lansare` și conține „sala de așteptare”; dacă e `slow`, atunci cardul conține „Comanda ta e în coada de verificare” și „N-ai greșit nimic” și niciun cuvânt din „fraud”, „bot”, „suspect”, „hoț”, „blocat”, „interzis”; dacă e `verification` sau nu există nicio eroare de acest fel, atunci cardul nu desenează nimic; alegerea de mesaj este coadă, apoi coadă lentă, apoi verificare.
- Dacă se citesc fișierele paginilor, componentelor și domeniului acestui modul, atunci niciunul nu conține linie de pauză lungă sau mijlocie; sunt cel puțin 20 de fișiere.

### 7.13 Grupul de teste „citirea listei de bilete și a celei de produse”

- Dacă linia este `Acces general · 3 zile; 349,50; 12,5; 800; 3; 4; 2027-07-08`, atunci biletul are preț 34950 de bani, taxă 12,5 lei, stoc 800, 3 zile, 4 rate maxime, începe la 2027-07-08, linia 1, fără erori.
- Dacă ratele lipsesc (câmp gol sau câmp absent), atunci `installments_max_count` e nul la ambele linii.
- Dacă o listă are o linie bună, una goală, una cu „mult”, „zece” și „8 iulie” și una cu `1.250,5`, atunci cele bune intră (a doua cu preț 125050), o eroare pe linia 3 cu „Prețul”, „Stocul” și „AAAA-LL-ZZ” în mesaj.
- Dacă o linie are 3 câmpuri, alta o zi inexistentă (2027-02-30), alta rate 1, iar `Z` apare apoi și ca `z`, atunci erorile sunt pe liniile 1, 2, 3 și 5; prima spune „3 câmpuri”; a patra spune „linia 4”; singurul bilet bun e `Z`.
- Dacă textul e gol sau doar comentarii și spații, atunci nu sunt nici bilete, nici erori.
- Dacă produsele sunt de tipurile transport, cazare, fast_lane și MERCH, atunci tipurile devin `transport`, `accommodation`, `fast_lane`, `merch` cu valorile 8000, 15050, 6000, 9000 de bani și stocurile 40, 10, 100, 50.
- Dacă un produs are tipul „magie” sau prețul gol, atunci erorile sunt pe liniile 1 și 2, prima menționează „transport, cazare, fast_lane, merch”, iar cel bun rămâne.
- Dacă se citesc `199,50`, `1.250,5`, `199.5`, atunci rezultatul e 199,5, 1250,5, 199,5; `199,555`, `abc` și gol nu sunt numere.

### 7.14 Grupul de teste „pregătirea unei lansări”

- Dacă se pregătește lansarea cu textele de test din 4.8, punctul h, atunci ciorna e „pregătit”, documentul are numele `Regulament · Festivalul de Test 2027 · festival-test` și setul „lansare”, are mai mult de 3 reguli extrase, toate neconfirmate, numărul produselor din magazie rămâne același, sku-urile sunt `FESTIVAL_TEST_ACCES_GENERAL_3_ZILE` și `FESTIVAL_TEST_BILET_DE_O_ZI`, 2 beneficii.
- Dacă regulamentul spune „maximum 4 bilete”, atunci limita e 4 din regulament; cu un regulament fără limită, e 6 „implicit”.
- Dacă regulamentul are două termene de rambursare diferite, atunci contradicția are cheia `refund.deadline`; setul inventat din Juridic rămâne cu 4 contradicții, iar setul „lansare” are doar `refund.deadline`.
- Dacă lista de bilete are o linie stricată, atunci lista de verificare are cele patru chei în ordinea `rules`, `conflicts`, `lines`, `products`, cele nefăcute sunt `rules`, `conflicts`, `lines`, iar eroarea e pe linia 3.
- Dacă regulile unei lansări se confirmă, atunci toate au `applies_to_skus` nevid și limita magazinului implicit rămâne 6.
- Dacă organizatorul și evenimentul sunt goale, regulamentul și biletele la fel, atunci erorile sunt, în ordine, `ORGANIZER_REQUIRED`, `EVENT_REQUIRED`, `REGULATION_REQUIRED`, `TICKETS_REQUIRED`; codul `bp` sau `program-test` dă `STORE_CODE_TAKEN`; „Cod Cu Spații” dă `STORE_CODE_INVALID`; magazia rămâne cu cele două documente din Juridic.
- Dacă se pregătește a doua oară pentru același cod cu un regulament fără contradicție, atunci rămâne o singură ciornă, regulile sunt mai puține, un singur document de set „lansare” și fără contradicții.
- Dacă ciorna are regulile neconfirmate și o contradicție, atunci lista nu e gata cu `rules` și `conflicts` deschise; după respingerea uneia din cele două reguli și confirmarea celorlalte, `ready` e adevărat, `open` gol, limita 4 din regulament; dacă regula `tickets.limit` e respinsă, limita devine 6.
- Dacă ciorna nu există, atunci `DRAFT_NOT_FOUND`, nu excepție.

### 7.15 Grupul de teste „publicarea”

- Dacă o regulă e neconfirmată, atunci publicarea e refuzată cu `NOT_READY`, mesajele conțin „Reguli de confirmat” și nu se adaugă produse.
- Dacă toate regulile sunt confirmate dar contradicția stă, atunci mesajele conțin „Contradicții de rezolvat” și nu „Reguli de confirmat”.
- Dacă o linie de bilete e stricată, atunci o singură eroare, cu „Linii de bilete cu erori” și „1 linie are”.
- Dacă o linie de produse e stricată (`Ceva; magie; 10; 5`), atunci eroarea conține „Produse verificate”.
- Dacă ciorna nu există, atunci `DRAFT_NOT_FOUND`.
- Dacă publicarea reușește, atunci catalogul implicit și beneficiile implicite rămân identice; sub `festival-test` sunt biletele „Acces general · 3 zile” și „Bilet de o zi”, cu `store_code` și stoc sintetic; primul are preț 34950, taxă fixă 12,5, 3 zile, 4 rate maxime, dreptul de acces 2027-08-12 până la 2027-08-14; beneficiile sunt transport (exemplu) și fast_lane (exemplu); ciorna e „publicat”; un cod necunoscut nu are produse.
- Dacă ciorna a avut limita 4, atunci există o regulă `tickets.limit` cu valoarea 4, confirmată, iar limita magazinului implicit rămâne 6.
- Dacă regulamentul nu fixează limita, atunci se creează regula confirmată `tickets.limit` cu 6, confirmată de cel care publică, cu `applies_to_skus` nevid.
- Dacă publicarea a reușit, atunci jurnalul are un `launch.published`, a doua publicare dă `ALREADY_PUBLISHED` și tot sunt doar 2 produse sub cod.
- Dacă s-a publicat, atunci produsele noi nu intră în ofertele magazinului implicit, iar 2 bilete de o zi se pot cumpăra (total 30000 de bani) și se emit 2 bilete cu acel sku.
- Dacă un cod e publicat, atunci nu mai poate fi luat (eroarea conține „există deja”), iar un alt cod merge.

### 7.16 Grupul de teste „exemplul Festivalul Dealul Verde 2027”

- Dacă se pregătește exemplul, atunci există o contradicție cu cheia `refund.deadline` și valorile „14 zile” și „30 zile”, o linie de bilete greșită (linia 4, mesaj cu „Prețul”), nicio eroare de produse, 3 bilete, 5 beneficii și limita 5.
- Dacă se citește exemplul, atunci organizatorul conține „inventată” și regulamentul „Document inventat pentru demo”.
- Dacă prima publicare e încercată, atunci e refuzată; după corectarea liniei 4 („499”), pregătirea din nou, respingerea uneia din regulile care se contrazic și confirmarea tuturor regulilor, publicarea reușește, `dealul-verde` are 4 produse cu stoc sintetic.

### 7.17 Grupul de teste „GraphQL: lansare într-o zi”

- Dacă se pregătește exemplul, atunci ciorna are id `launch:dealul-verde`, stare „pregatit”, `ready` fals, limita 5 din regulament, 3 bilete (primul „Acces general · 3 zile”, preț 289, stoc 400), o eroare de bilet, o contradicție, mai mult de 5 reguli în așteptare, lista cu cele patru chei și nimic publicat.
- Dacă se citesc ciornele, atunci lista are `launch:dealul-verde` cu starea „pregatit”; după id se citește evenimentul „Festivalul Dealul Verde 2027”.
- Dacă se pregătește cu linia 4 corectată și se cere publicarea, atunci răspunsul are cel puțin două erori `NOT_READY` și ciorna rămâne „pregatit”; după respingerea unei reguli din contradicție și confirmarea regulilor, `ready` e adevărat, fără contradicții și fără reguli în așteptare; publicarea reușește, ciorna e „publicat”, iar magazinul are 4 produse.
- Dacă id-ul e necunoscut sau câmpurile sunt goale, atunci nu apar erori GraphQL: ciorna e nulă, `DRAFT_NOT_FOUND` cu mesajul „Pregătirea launch:nu nu există.”, iar pregătirea cu `bp` și câmpuri goale dă `draft` nul și `STORE_CODE_TAKEN` printre erori.

### 7.18 Grupul de teste „semnale, scenariu, securitate și limbă”

- Dacă există o încercare „verificare” nedeblocată și lansarea nu e pornită, atunci nu e niciun semnal anti-fraudă; după pornirea lansării cu un minut înainte, e un semnal de gravitate 2 cu titlul „Lansare în desfășurare: 1 încercare oprită” și trimitere la `/consola/anti-frauda`; după deblocare nu mai e.
- Dacă trei conturi folosesc același dispozitiv, atunci e un semnal de gravitate 2 cu titlul „Rețea de 3 conturi legate între ele”.
- Dacă o ciornă are de rezolvat ceva, atunci e un semnal de gravitate 1 cu titlul „Lansarea „Festivalul de Test 2027” nu e pregătită”, trimitere la `/consola/lansare?cod=<codul>` (codul din trimitere reface id-ul ciornei), detaliul conține „reguli de confirmat”, iar regulile ei nu apar ca „în așteptare” la Juridic.
- Dacă o încercare a Ioanei Vasilescu e scorată „coadă lentă” (10 bilete, cumpărate sub o secundă), atunci riscul ei e reținut, nu mai are oferte, are loc `null` și „reținută” în campanie, iar cei de după ea urcă (Oana Cristea pe locul 6); semnalul „Lansare în desfășurare: 1 încercare oprită” apare; după ce un om o deblochează, ofertele, locul 6 și lipsa semnalului revin.
- Dacă scenariul „Lansare cu boți” rulează automat, atunci se termină, lansarea e oprită, jurnalul are un `launch.started` și un `launch.stopped`, cel puțin 90 de `queue.joined`, cel puțin un `queue.admitted`, peste 20 de încercări, unele oprite și toate cele oprite au cel puțin un motiv, iar comenzile sunt mai multe de 8.
- Dacă scenariul pornește cu un mod necunoscut, atunci `BAD_MODE`; cu modul „manual” pornește, iar o a doua pornire e refuzată; scenariul „Lansare cu boți” (id `lansare-cu-boti`) este al treilea în lista scenariilor.
- Dacă în producție lipsesc ambele secrete, atunci cererea secretului cozii aruncă o eroare care conține „SCENA_QUEUE_SECRET”; cu doar `SCENA_SESSION_SECRET` se obține un secret de 64 de caractere, diferit de cel public; cu `SCENA_QUEUE_SECRET` se folosește acela; un jeton făcut cu secretul public nu e primit în producție.
- Dacă ruta GraphQL primește `scena_startLaunch` printr-un POST de tip formular (sau cu tip de conținut text simplu), atunci răspunde 415 și lansarea nu se pornește; dacă primește `scena_stopLaunch` printr-un GET, atunci răspunde 405; `scena_launch` prin POST JSON dă `{active: fals}` ([02](02-magazie-date.md)).
- Dacă limba e engleza, atunci mesajele de refuz ale formularului („Scrie numele organizatorului.” etc.), liniile greșite și toate cele patru puncte ale listei de verificare în toate stările au engleză fără diacritice românești; `2 din 5 reguli confirmate.` devine „2 of 5 rules confirmed.” și `1 contradicție stă în picioare.` devine „1 contradiction is still standing.”; un mesaj necunoscut rămâne neschimbat (nu are traducere).
- Dacă meniul consolei are grupul cu „Integrare”, „Lansare”, „Anti-fraudă”, „Juridic”, „Creierul”, „Jurnal QM”, atunci elementele duc la `/consola/lansare` și `/consola/anti-frauda`.
- Dacă se citesc fișierele paginii „Lansare” și ale domeniului, atunci niciunul nu conține linie de pauză lungă sau mijlocie.

### 7.19 Scenariul de browser „03. Lansare”

- Dacă se deschide `/lansare` cu lansarea oprită, atunci titlul h1 e „Sala de așteptare”, se vede „Nicio lansare nu e în desfășurare acum” și legătura „Mergi la magazin”, iar consola browserului nu are erori.
- Dacă se deschide `/consola/lansare` și se apasă „Încarcă exemplul”, atunci câmpul „Eveniment” are „Festivalul Dealul Verde 2027”; după „Pregătește lansarea” apare mesajul „Pregătit: 3 bilete, 5 produse, 8 reguli de confirmat. Nimic nu e publicat încă.”, butonul „Publică” e dezactivat și se vede „Lista de bilete, linia 4:”.

### 7.20 Scenariul de browser „14. Acces” (rândurile acestui modul)

- Dacă sesiunea e de client, atunci `/lansare` trece de poartă; dacă e de post, atunci `/consola/lansare` e refuzat (403).
- Dacă comutatorul de doar citire e pornit și organizatorul pornește scenariul „Lansare cu boți” prin GraphQL, atunci răspunsul e 423, nimic nu pornește, iar după oprirea comutatorului proprietarul îl poate porni ([37](37-regie-scenarii.md)).

### 7.21 Scenariul de browser pentru coadă (de construit, descris ca date)

Aplicația existentă nu are un scenariu de browser pentru coadă; cele de mai jos sunt cerute de acest document, pe baza regulilor.

- Dacă proprietarul pornește lansarea (ritm 1) și un client deschide `/lansare`, atunci vede „Locul tău: 1” cu `data-testid` `queue-position`; după cel mult 6 secunde vede „Ți-a venit rândul” și ajunge pe `/magazin`.
- Dacă lansarea e pornită și clientul intră direct pe `/magazin` fără admitere, atunci vede bannerul „Lansarea biletelor e în desfășurare”, iar la „adaugă în coș” vede cardul „Intră întâi în sala de așteptare”.
- Dacă proprietarul simulează 10 oameni și 25 de boți, atunci „Încercări oprite” arată un număr mare, tabelul are rânduri cu „Boți simulați de noi”, iar un clic pe „Deblochează” schimbă starea în „Un om a deblocat contul”.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Lansare cu coadă și anti-fraudă” al aplicației Cue Drop, exact după fișierul „Modulul 23”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal, GraphQL și alocările modelului (modulul 02), cadrul cu limba RO/EN și meniul (modulul 03), datele demo (modulul 04), evenimentele (modulul 05), Juridic cu extractorul de reguli și contradicțiile (modulul 18) și magazinul cu coș, comandă și plată simulată (modulul 24). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Starea și coada** (secțiunile 4.2, 4.3, 5.2, regulile LAN-01 la LAN-09): lansarea, locurile din două benzi, numărul de ordine care doar crește, bătaia, bătaia automată la 3 secunde, expirarea la 10 minute, jurnalul.
> 2. **Jetonul** (LAN-10, LAN-11, 4.7): HMAC-SHA256, valabil pentru sesiunea lui, 10 minute, secretul din variabilele de mediu, cu eroare în producție când lipsește.
> 3. **Regulile de risc și scorul** (4.5, 4.8 punctul a, LAN-17 la LAN-24, 5.5): cele șase reguli cu punctele și numerele implicite, pragurile 40 și 70, editarea cu validările din LAN-34 și LAN-35.
> 4. **Încercările, verificarea și deblocarea** (4.4, LAN-25 la LAN-33, 5.6): înregistrarea, riscul fanului pe 24 de ore, codul simulat de 6 cifre, banda lentă, deblocarea.
> 5. **Poarta din magazin** (LAN-13 la LAN-16, 5.4): cârligele din coș și din plasarea comenzii, cu verificările în ordinea din LAN-15 și mesajele exacte; modulul 24 le apelează.
> 6. **Sala de așteptare `/lansare`** (3.1, 5.3, LAN-12, LAN-41, LAN-42): cele patru stări, interogarea la 3 secunde, cookie-urile, trimiterea în magazin.
> 7. **Magazinul în lansare** (3.2): bannerul, cardurile de coadă, blocul „Un pas de verificare, simulat”.
> 8. **Rețelele, simularea și statisticile** (5.7, 5.8, 5.9, LAN-36 la LAN-40): grupare cu „găsește și unește”, mascări, propoziția exactă, generatorul „mulberry32”, simularea cu valorile de control din 4.8 punctul i.
> 9. **Pagina „Anti-fraudă”** (3.3, 5.10) cu toate formularele și mesajele.
> 10. **„Lansare într-o zi”** (3.4, 5.11 la 5.13, LAN-44 la LAN-52, 3.5): citirea listelor, pregătirea prin Juridic, lista de verificare, publicarea.
> 11. **GraphQL** (5.14), **semnalele** (5.15) și **scenariul „Lansare cu boți”** (4.8 punctul j).
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nu inventa texte de interfață (folosește-le pe cele din fișier, în română și engleză); niciun mesaj către cumpărător nu are cuvintele „fraudă”, „bot”, „suspect”, „hoț”, „blocat” sau „interzis”; AI-ul nu dă scoruri și nu blochează pe nimeni, iar un om poate oricând debloca; nu scrie în nicio parte un număr de card, un cod real sau un secret; fără cheia Anthropic totul trebuie să meargă cu propozițiile calculate și cu extractorul pe tipare; toate datele create de simulare sunt marcate sintetice și etichetate „Boți simulați de noi”; nu pune linii de pauză în texte.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele din secțiunea 4.8 și formele de înregistrări din 4.9. Modulul e gata când toate trec, iar scenariile de browser din 7.19 și 7.21 merg în browser.

## 9. Prioritate la demo

**Important.** Coada și anti-fraudă sunt momentul demo care apără biletele: juriul vede o sală de așteptare corectă, apoi o lansare cu boți în care fiecare oprire are motivul scris și un om poate debloca. „Lansare într-o zi” arată că un organizator nou poate fi gata într-o zi, cu un om care confirmă tot înainte de publicare. Fără acest modul, magazinul (modulul 24) merge, dar apărarea biletelor și „lansarea cu boți” din regie dispar.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu pentru modul) | lansarea pornită/oprită, coada cu bătaia automată și admiterea cu jeton de 10 minute, sala de așteptare `/lansare`, poarta la coș și comandă, bannerul și cardul „Intră întâi în sala de așteptare”, panoul „Lansarea” al paginii „Anti-fraudă” | 4 ore |
| Bun (important) | scorul cu cele șase reguli și pragurile, pasul de verificare simulat, banda lentă, deblocarea, tabelul opririlor și cifrele din jurnal, editarea regulilor, simularea cu boți etichetați și scenariul „Lansare cu boți” | plus 5 ore |
| Complet (bonus) | rețelele de conturi cu propoziția calculată (și rezumatul opțional Claude), „Lansare într-o zi” cu pregătirea prin Juridic, lista de verificare și publicarea, glosarul englez al mesajelor, semnalele și operațiile GraphQL ale întregului modul | plus 6 ore |
