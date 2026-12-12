# Modulul 24: Magazin de bilete, coș și plată simulată

Prioritate la demo: **obligatoriu**. Depinde de: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md). Folosește și: [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba RO/EN, banda „Demo”, comutatorul de limbă), [04 Start și „Pornește de la zero”](04-start-reset.md) (semănarea datelor demo), [22 Integrare și ingestie](22-integrare-ingestie.md) (trecerea de la platformă, oglinda comenzilor), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md) (sala de așteptare, pasul de verificare, magazinele de test), [25 Biletul meu și locația cu acord](25-bilet-locatie.md) (pagina biletului, plata ratelor din pagina biletului), [26 Frontrow: contul fanului](26-frontrow-nucleu.md) (cardul Frontrow de pe `/demo/client`), [33 Bucla](33-bucla.md) (atribuirea comenzii unui clip), [35 Mesajul artistului](35-mesaj-artist.md) (alegerea artistului la cumpărare, clipul cumpărătorului), [36 Prezentare pe ecrane](36-prezentare-ecrane.md) (numele clientului demo din prezentare), [17 Venituri, parteneri și raport](17-venituri-parteneri-raport.md) (citește comenzile ca venit).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde există și varianta engleză, ea apare după bara verticală sau în tabelul „RO | EN”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Sumele sunt în **bani** (1 leu = 100 bani) peste tot în date și în reguli; pe ecran se scriu în lei, cu formatul din secțiunea 5.10. Numele cu litere mici și liniuță jos (de exemplu `ticket_group`) sunt nume de câmpuri de date; codurile cu litere mari (de exemplu `OUT_OF_STOCK`) sunt coduri de eroare întoarse de operații. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Operație” înseamnă o acțiune pe care o declanșează o pagină (un buton, un formular) și care se execută pe server; modul în care o construiți (acțiune de server sau rută API) rămâne la alegerea voastră, dar intrarea, ordinea verificărilor, ieșirea și textele sunt cele de aici.

## 1. Scop

Modulul este magazinul de bilete al demonstrației: un **stand-in** (loc ținut) pentru platforma de bilete a organizatorului. În producție, pasul de cumpărare rămâne pe platforma lor, iar Cue Drop doar îl ascultă (vezi [22 Integrare și ingestie](22-integrare-ingestie.md)); în demo, acest modul joacă platforma, ca restul aplicației să aibă comenzi, bilete și planuri de rate reale în date. **Nu se încasează nimic niciodată.** Modulul face, în ordine:

1. **Catalogul** (`/magazin`): afișează biletele de 5 zile și cazările din catalogul semănat (26 de produse citite pe 26 noiembrie 2026), cu preț, taxă de rezervare, rate, stoc mic, indisponibile strânse într-un bloc pliat, filele „5 zile” și „Cazare”, rezumatul comenzii în dreapta (bară jos pe telefon) și pagini pentru alte magazine (cod în adresă).
2. **Coșul** (`/cos`): cantități, ștergere, un cupon pe comandă, totaluri, e-mailul pentru bilete, prenumele și artistul preferat (cerute la fel ca la cumpărarea demo), alegerea plății integrale sau în 2 până la 8 rate cu graficul lor, acordul opțional de marketing.
3. **Plata simulată** (`/plata-simulata`): rezumatul comenzii, banda „Plată simulată · nu se încasează nimic”, pasul simulat de verificare (doar în timpul unei lansări), butonul „Plătește (simulat)” care transformă coșul în comandă, o singură dată (idempotent).
4. **Comanda** (`/comanda/<număr>`): confirmarea, biletele emise cu legătura „Biletul meu”, planul de rate, butonul de trecere de la platformă.
5. **Lista biletelor de test** (`/bilete`): toate comenzile demo, doar pentru proprietar.
6. **Clientul demo** (`/demo/client`) și **scurtătura** `/demo/bilet`: un cumpărător inventat cumpără „Biletul de o zi” într-un singur pas.
7. **Regulile domeniului**: bani întregi, taxe, cupoane, calculul ratelor, emiterea biletelor, plata unei rate de pe bilet (interfața ei este în [25](25-bilet-locatie.md)), brățara demo cu tranzacțiile ei fixe.

### Non-scopuri

- Nu există plată reală, câmpuri de card, furnizor de plăți, rambursare, anulare de comandă, retur de stoc. Nu se trimite niciun e-mail și niciun SMS: propoziția „Biletele ajung la <e-mail>” nu este urmată de nicio trimitere.
- Catalogul nu se reîmprospătează din sursă: este un instantaneu din 26 noiembrie 2026.
- Nu există expirare a coșului, rezervare de stoc la punerea în coș, căutare, filtre sau sortare aleasă de vizitator.
- Nu se vinde upgrade de bilet, nu se editează comenzi, nu se schimbă prețuri din interfață, nu există ecran pentru crearea cupoanelor (cele 4 definiții demo sunt fixe).
- Poarta cu parolă, rolurile și sesiunea de client sunt în [01](01-poarta-roluri-qr.md); sala de așteptare, scorul anti-fraudă și pasul de verificare sunt în [23](23-lansare-anti-frauda.md); pagina „Biletul meu” este în [25](25-bilet-locatie.md); generarea clipului artistului în [35](35-mesaj-artist.md). Acest modul doar le apelează.
- Ilustrațiile desenate ale produselor (un fel de „imagine” pentru fiecare tip de bilet și de cazare) există în aplicația de referință ca bibliotecă desenată, dar **nu apar pe niciun ecran al magazinului**. Nu trebuie construite pentru demo (vezi 5.1, regula MAG-12, care păstrează doar clasificarea după nume).
- Elementele de meniu „Line-up”, „VIP”, „Camping”, „Need to know”, „Discover” și toate legăturile din subsol nu duc nicăieri; sunt text inert.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01](01-poarta-roluri-qr.md) (secțiunea 4.8). Pentru acest modul:

| Rol | Acces | Ce vede sau face | Limite |
|---|---|---|---|
| Fără sesiune | niciunul | orice cerere către paginile magazinului este trimisă la `/parola?inapoi=<calea cerută>` | după parolă ajunge la pagina cerută; „parola corectă duce la magazinul de bilete” când nu s-a cerut alta |
| Proprietar | toate paginile modulului | magazin, coș, plată, comandă (orice comandă), `/bilete`, `/demo/client`, `/demo/bilet`; poate cumpăra | singurul care vede `/bilete` și `/demo/bilet` |
| Client | `/magazin`, `/cos`, `/plata-simulata`, `/comanda/...`, `/demo/client` | cumpără; vede doar comanda al cărei e-mail este al cumpărătorului din sesiune; plătește ratele biletului lui | nu deschide `/bilete` (403) și nu vede comenzile altora (pagina „nu există”) |
| Organizator | niciuna din paginile magazinului | poarta răspunde 403 la `/magazin`, `/cos`, `/plata-simulata`, `/comanda/...`, `/bilete`, `/demo/client` | regula paginii „comandă” îl lasă să vadă orice comandă, dar poarta îl oprește înainte |
| Artist, Echipă, Marketing, Post | niciuna | poarta răspunde 403 la toate paginile magazinului | |

Răspunsul poartei pentru un rol fără drept este 403 pe pagini (și 401 pe rute `/api`); nu este sarcina acestui modul să-l producă, dar testele de acces ale modulului îl verifică (vezi 7.18). Antetul magazinului arată, pentru fiecare sesiune, doar legături pe care poarta ei le deschide (vezi 3.0).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (14), capturate din aplicația de referință:

- [/bilete · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=107-2) · 1440x1901 · pagina 09 Magazin și bilete
- [/comanda/[order] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=108-2) · 1440x1421 · pagina 09 Magazin și bilete
- [/cos · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=110-2) · 1440x1992 · pagina 09 Magazin și bilete
- [/demo/client · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=106-2) · 1440x930 · pagina 09 Magazin și bilete
- [/magazin · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=109-2) · 1440x2097 · pagina 09 Magazin și bilete
- [/plata-simulata · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=111-2) · 1440x1177 · pagina 09 Magazin și bilete
- [/magazin [tab Cazare] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=191-2) · 1440x2325 · pagina 09 Magazin și bilete
- [/bilete · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=136-2) · 375x2179 · pagina 09 Magazin și bilete
- [/comanda/[order] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=135-2) · 375x1714 · pagina 09 Magazin și bilete
- [/cos · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=133-2) · 375x2589 · pagina 09 Magazin și bilete
- [/demo/client · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=148-2) · 375x950 · pagina 09 Magazin și bilete
- [/magazin [tab Cazare] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=192-2) · 375x2694 · pagina 09 Magazin și bilete
- [/magazin · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=132-2) · 375x2853 · pagina 09 Magazin și bilete
- [/plata-simulata · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=134-2) · 375x1389 · pagina 09 Magazin și bilete
<!-- figma-end -->

### 3.0 Cadrul comun al paginilor magazinului (antet, notă, subsol, temă)

Se aplică la `/magazin`, `/cos`, `/plata-simulata`, `/comanda/<număr>` (și numai la ele; `/bilete` și `/demo/client` folosesc cadrul obișnuit al aplicației, din [03](03-cadru-limba-tur.md)). Antetul obișnuit al aplicației este ascuns pe aceste patru căi: o cale este „cale de magazin” dacă este exact `/magazin`, `/cos`, `/plata-simulata`, `/comanda` sau începe cu una dintre ele urmată de `/`. Nu sunt căi de magazin: `/`, `/bilete`, `/bilet/<cod>`, `/consola/...`, `/campanii/...`, `/cosmin`, `/magazine`.

**Tema.** Fundal aproape negru (`#0a0b0a`) cu o strălucire verde slabă sus și un strat fin de grăunți; carduri `#171917`; text `#f4f6f3`, text secundar `#d3d8d0` și `#adb5aa`; verde de acțiune `#5be04c` / `#3fc93a`; mov pentru premium `#ee95f7`; roșu `#ff7b7b`. Titlurile mari sunt în fontul **Anton** (liberă, OFL), litere mari, îngustate; rezerva este „Arial Narrow”, apoi „Impact”. Restul textului folosește fontul aplicației. Perechile de culori au contrast de cel puțin 4,5 la 1. Tema se aplică numai sub paginile magazinului; consola păstrează tema ei. Paginile coș, plată și comandă folosesc componentele sistemului de design al aplicației ([../03-design.md](../03-design.md)), cu culorile reorientate spre această temă.

**Nota stand-in** (sub antet, pe toate cele patru pagini; `role="note"`, `data-testid="shop-stand-in"`): textul în doi pași, „Stand-in de demo” (îngroșat) urmat de „În producție acest pas rămâne pe platforma de bilete; Cue Drop doar îl ascultă.” EN: „Demo stand-in” și „In production this step stays on the ticketing platform; Cue Drop only listens to it.” Textul nu are nicio liniuță de niciun fel (un test o verifică).

**Banner de lansare** (sub notă, doar când o lansare este activă și vizitatorul nu are admitere, vezi [23](23-lansare-anti-frauda.md)): card cu margine de avertizare, titlul „Lansarea biletelor e în desfășurare”, textul „Ca să cumperi, intră întâi în sala de așteptare. Când îți vine rândul, te trimitem aici.”, butonul „Mergi la sala de așteptare” spre `/lansare`. Aceste trei texte sunt scrise doar în română, în ambele limbi, în aplicația de referință; poate fi adăugată o variantă engleză, dar varianta română nu se schimbă. Fără lansare activă, bannerul nu apare.

**Antetul** (o pilulă întunecată plutitoare, sus; `<header>`):

| Element | Text RO | Text EN | Poziție | Ce face | Alte |
|---|---|---|---|---|---|
| Siglă | imagine „Beach, Please!” (text alternativ „Beach, Please!”), nume accesibil „Magazin, pagina de bilete” | „Shop, the tickets page” | stânga | legătură spre `/magazin` | înălțime 2,25 rem, lățime automată |
| Meniul festivalului | etichetă de navigare „Meniul festivalului” | „The festival menu” | după siglă; vizibil doar de la 1024 px lățime | „Bilete” (EN „Tickets”) este legătură spre `/magazin` și are `aria-current="page"` doar pe `/magazin`; apoi cinci elemente inerte: „Line-up”, „VIP”, „Camping”, „Need to know” (cu săgeată în jos), „Discover” (cu săgeată în jos) | cele cinci au `aria-disabled="true"` și titlul „Demo: pagina nu există” (EN „Demo: the page does not exist”); etichetele rămân în engleză în ambele limbi |
| Coș | nume accesibil „Coș, <n> <unitate>”, unitatea este „produs” când n este 1, altfel „produse” (inclusiv la 0) | „Cart, <n> item” / „Cart, <n> items” | dreapta | legătură spre `/cos`; pictogramă de cărucior; când coșul deschis are cel puțin o bucată devine „plin” (umplut cu verde) și arată un număr rotund cu suma cantităților | n este suma cantităților din coșul deschis al cookie-ului, 0 dacă nu există |
| Limba | comutatorul RO/EN din [03](03-cadru-limba-tur.md) | | după coș | | |
| „Intră în cont” | eticheta „Intră în cont” (text ascuns sub 768 px, rămâne pictograma de persoană), `data-testid="shop-login"` | „Log in” | extrema dreaptă | deschide un panou `dialog` cu numele „Intră în cont” | vezi tabelul de mai jos |

Panoul „Intră în cont”: antet „Cum intri” (EN „How you sign in”); listă cu un element sau două.
- „Organizator · Intră în Cue Drop” (EN „Organiser · Enter Cue Drop”), `data-testid="shop-login-organiser"`, cu atributul `data-kind`. Legătura și subtitlul depind de sesiune: proprietar: spre `/start`, subtitlu „Ești deja înăuntru: deschide pagina de start Cue Drop.” (`data-kind="owner"`); sesiune de rol care are consolă (organizator): spre `/control`, subtitlu „Deschide consola organizatorului.” (`data-kind="role"`); oricine altcineva: spre `/parola?inapoi=%2Fstart`, subtitlu „Îți cere parola organizatorului.” (`data-kind="gate"`). EN: „You are already in: opens the Cue Drop start page.”, „Opens the organiser console.”, „Asks for the organiser password.”. Legătura nu se pre-încarcă.
- „Contul meu de bilete” (EN „My ticket account”), subtitlu „Comenzile și biletele tale.” (EN „Your orders and tickets.”), `data-testid="shop-account"`. Apare doar pentru proprietar (spre `/bilete`) și pentru client (spre `/bilet/<codul ultimului bilet al cumpărătorului>` dacă are bilete, altfel spre `/demo/client`). Pentru orice alt rol elementul lipsește: nimeni nu este trimis la o pagină care îl refuză.

**Subsol** (text inert, `aria-disabled="true"` pe fiecare): coloana „Info” cu lista (etichetă de listă „Informații”, EN „Information”): „About”, „Rules & Regulations”, „Camping Regulations”, „FAQ”, „Privacy Policy”, „Refund Policy”, „Cookies Policy”; coloana „Contact”: „Media Accreditation”, „Press Accreditation”, „Volunteers”, „People with Disabilities”; sub ele, după o linie, textul „Ticketing powered by Event Platform Systems” (nume de furnizor ca text simplu, fără sigla nimănui); apoi banda demo a aplicației (de exemplu „Demo HACKSTAGE · nu este magazinul oficial”, din [03](03-cadru-limba-tur.md)). Pe telefon, când bara de comandă este jos, subsolul primește spațiu jos de 6 rem ca să nu fie acoperit.

**Titlul paginii** (fila browserului): `<titlu> · Cue Drop`, cu titlurile: „Bilete” (EN „Tickets”), „Coș” (EN „Cart”), „Plată simulată” (EN „Simulated payment”), „Comanda ta” (EN „Your order”), „Bilete de test” (EN „Test tickets”), „Biletul de o zi” (EN „The one-day ticket”).

**Stări comune.** Încărcare: schelet de pagină în timp ce se citesc datele; paginile se randează la fiecare cerere (stocul și coșul se schimbă în timpul rulării), nu din memorie. Fără drept: vezi 2 și 5.11. Telefon: nimic nu trebuie să depășească lățimea ecranului (derulare orizontală interzisă) la 390 px, pe toate paginile modulului.

### 3.1 `/magazin`: catalogul

Scop: primul lucru de pe ecran este ceva de cumpărat. Parametrul `magazin` din adresă (`/magazin?magazin=<cod>`) alege magazinul: lipsa parametrului sau valoarea goală înseamnă magazinul implicit `bp`; dacă parametrul apare de mai multe ori, se ia prima valoare.

**Antet de pagină** (de sus în jos):

| Element | RO | EN | Note |
|---|---|---|---|
| Linia evenimentului | „Beach, Please! 2027” (magazinul implicit); pentru alt magazin cu ciornă: numele evenimentului din ciornă; pentru alt magazin fără ciornă: „Bilete de test · <cod>” | „Beach, Please! 2027”; „Test tickets · <code>” | text îngroșat, 1,5 rem |
| Perioada (doar magazinul implicit) | „7-11 iulie 2027 · Nibiru, Costinești, România” | „7-11 July 2027 · Nibiru, Costinesti, Romania” | cu cratimă simplă între zile |
| Titlul h1 | „Bilete” | „Tickets” | font Anton, litere mari, 3,5 până la 5,5 rem după lățime |
| Nota prețurilor, `data-testid="bp-price-note"` | magazin implicit: „Demo · prețuri citite pe 26 noiembrie 2026”; alt magazin: „Date de test” | „Demo · prices read on 26 November 2026”; „Test data” | chenar discret lângă titlu (sub titlu pe ecrane înguste) |

**Banner informativ** (`role="note"`, margine verde): trei variante.
- Magazinul implicit: „Plata este simulată și nu se încasează nimic: biletele, coșul și comanda sunt ale demonstrației.” (EN „The payment is simulated and nothing is charged: the tickets, the cart and the order belong to the demo.”), și dedesubt un bloc pliat „De unde vin datele” (EN „Where the data comes from”) cu textul „Catalogul vine din pagina publică a magazinului, citită pe 26.11.2026. Plata este simulată și nu se încasează nimic. Stocurile mari din catalog nu sunt inventar real, de aceea nu le afișăm.” (EN „The catalogue comes from the shop's public page, read on 26.11.2026. The payment is simulated and nothing is charged. The large stock figures in the catalogue are not real inventory, so we do not show them.”).
- Alt magazin cu ciornă „Lansare într-o zi” (colecția `drafts`, cheia `launch:<cod>`): „<eveniment> · Magazin de test. Organizator inventat: <organizator>. Magazinul a fost pregătit prin Lansare într-o zi, iar biletele, prețurile și stocurile sunt de exemplu. Plata este simulată.” (numele evenimentului îngroșat; EN „<event> · Test shop. Made-up organiser: <organizer>. The shop was prepared through Launch in one day, and the tickets, prices and stock are examples. The payment is simulated.”).
- Alt magazin fără ciornă: „Bilete inventate pentru programul de test din Logistică. Plata este simulată și stocul este de exemplu.” (EN „Made-up tickets for the test programme in Logistics. The payment is simulated and the stock is an example.”).

**Magazin necunoscut.** Dacă `magazin` nu este `bp` și nu are niciun produs (nici bilet, nici cazare), pagina arată doar un banner cu „Nu există un magazin publicat cu codul „<cod>”.” (EN „There is no published shop with the code "<code>".”) și nimic altceva (fără file, fără rezumat).

**Grila.** O coloană; de la 960 px lățime două coloane: conținutul principal și rezumatul comenzii de 20 rem lățime, lipit (sticky) la 5,5 rem de sus.

**Filele** (`role="tablist"`, nume „Ce cauți”, EN „What you are looking for”): „5 zile” (EN „5-day”, id `bilete`) mereu; „Cazare” (EN „Camping”, id `cazare`) doar dacă magazinul are cel puțin un produs de cazare. Dacă există o singură filă, nu se desenează comutatorul, doar panoul. Fila activă la început este prima. Taste: săgeată dreapta/stânga mută la fila următoare/precedentă (circular), `Home` la prima, `End` la ultima, mutarea mută și focusul. O adresă cu fragmentul `#cazare` (sau `#bilete`) deschide fila respectivă, și la încărcare, și la schimbarea fragmentului. Panourile ascunse sunt randate dar ascunse (`hidden`). Secțiunea de bilete are `data-tour="shop"` (ținta turului din [03](03-cadru-limba-tur.md)) și un h2 doar pentru cititoare de ecran: „Bilete” (EN „Tickets”); cea de cazare: „Cazare” (EN „Accommodation”).

**Rafturile.** În fiecare panou: produsele **cumpărabile** (preț diferit de nul și stoc peste 0) ca zid de carduri pe toată lățimea, în ordinea `sort_order`; în raftul de bilete, cele cu nuanță „premium” (vezi MAG-12) merg sub un subtitlu „Premium” (EN „Premium”, titlu de nivel 3), după celelalte; în raftul de cazare nu există subtitlul. Produsele **necumpărabile** sunt strânse sub un singur element pliat `<details>` (`data-testid="shelf-closed"`), cu rezumatul „Indisponibile acum: <n>” (EN „Not available now: <n>”); blocul este deschis de la început doar când raftul nu are niciun produs cumpărabil. Fiecare rând din el: numele scurt al produsului și insigna roșie „Indisponibil” (EN „Unavailable”); nu are pas de cantitate.

**Cardul unui bilet** (`<article>`, `data-testid="bp-card"`, `aria-label` = numele complet, `data-tone` = `plain`, `golden` sau `premium`; cardul auriu are chenar și strălucire verde, cel premium mov):

| Poziție | Element | RO | EN | Note |
|---|---|---|---|---|
| stânga sus | Numele scurt (h3, titlul complet în atributul `title`) | de exemplu „General Access” | la fel | font Anton; vezi MAG-11 pentru calcul |
| lângă nume | Insigna de stoc mic (neon) | „Mai e doar 1 loc” / „Mai sunt doar <n> locuri” | „Only 1 place left” / „Only <n> places left” | doar dacă stocul este real și sub 25 (MAG-09) |
| sub nume | Felul | cazare: „Cazare la festival”; bilet cu 1 zi: „Abonament o zi”; bilet cu n zile: „Abonament <n> zile” | „A place to stay at the festival”; „1-day pass”; „<n>-day pass” | nu apare dacă produsul nu are zile (și nu e cazare) |
| sub fel | Taxa | „Taxă de rezervare <taxă>, adăugată în coș” | „Booking fee <fee>, added in the cart” | doar dacă taxa este peste 0 |
| sub taxă | „Detalii” (bloc pliat) | „Detalii”; „Acces: <de la> - <până la>” (date ca „7 iulie 2027”); „Taxă de rezervare: <taxă> pe bucată”; „sau în până la <n> rate” sau „Se plătește integral.” | „Details”; „Access: <from> to <to>”; „Booking fee: <fee> each”; „or in up to <n> instalments” / „Paid in full.” | apare doar dacă produsul are zile de acces sau rate; rândul de acces doar cu acces; rândul de taxă doar cu taxă peste 0; ultimul rând mereu |
| dreapta sus | Prețul | „875,55 RON” | „875.55 RON” | cifre tabulare, mare |
| sub preț | Rate | „sau în până la <n> rate” sau „plată integrală” | „or in up to <n> instalments” / „full payment” | |
| dreapta jos | Pasul de cantitate (`−  n  +`) | vezi mai jos | | |

**Pasul de cantitate al cardului.** Trei piese. „−” (nume accesibil „Scoate unul din coș: <nume complet>”, EN „Remove one from the cart: <name>”) este dezactivat când cantitatea este 0 și, apăsat, scade cu 1 cantitatea ultimei linii a produsului din coș (sub 1 linia se șterge). Numărul din mijloc (`role="status"`, nume „În coș: <n>”, EN „In the cart: <n>”) arată suma cantităților produsului în coșul deschis, 0 fără coș. „+” (nume accesibil „Adaugă în coș: <nume complet>”, EN „Add to cart: <name>”) adaugă 1. Ambele butoane sunt dezactivate cât timp o cerere este în curs (starea `aria-busy`). Un refuz apare dedesubt ca mesaj `role="alert"` legat de buton prin `aria-describedby` (identificator `err-<sku>`): vezi 5.2.1 pentru texte; un refuz al lansării (sala de așteptare, coada de verificare) apare ca un card de notificare deasupra pasului (texte în 3.0 și 5.9). Pe ecran sub 480 px cardul are o singură coloană: prețul și pasul de cantitate stau pe același rând, sub nume.

**Rezumatul comenzii** (`<aside>`, h2 „Comanda ta” / „Your order”; la 960 px și peste este un card lipit în dreapta, `data-testid="bp-order"`):
- coș gol: „Alege biletele și apar aici, cu totalul.” (EN „Pick your tickets and they show up here, with the total.”);
- coș cu produse: listă (un `<li>` pe linie) cu „<n> × <nume scurt>” și suma liniei (preț unitar × cantitate), apoi rândul „Subtotal” cu suma, apoi „Taxele de rezervare se adaugă în coș.” (EN „Booking fees are added in the cart.”);
- butonul „Continuă” (EN „Continue”; nume accesibil „Continuă spre coș”, EN „Continue to the cart”) spre `/cos`, verde, rotunjit, litere mari; el este legătură și apare mereu, chiar cu coșul gol;
- dedesubt „Plată simulată · nu se încasează nimic” (EN „Simulated payment · nothing is charged”).
**Pe telefon (sub 960 px)** cardul este ascuns și apare o **bară fixă jos** (peste banda demo): stânga eticheta „Comanda ta” și valoarea îngroșată „<n bucăți> · <subtotal>” (sau „0” când coșul e gol), dreapta butonul „Continuă” (același nume accesibil).

**Stări.** Gol: vezi „Magazin necunoscut”. Încărcare: schelet. Eroare la adăugare: mesaj lângă card (5.2.1). Telefon: carduri una pe coloană sub 480 px, bară jos, fila „Cazare” funcționează la fel.

### 3.2 `/cos`: coșul

Pași: indicatorul de pași (listă ordonată cu eticheta „Pași”) „Coș” (curent), „Plată”, „Confirmare” (EN „Cart”, „Payment”, „Confirmation”); fiecare pas are un punct numerotat 1, 2, 3; starea (`done`, `current`, `todo`) vine din poziție, pasul curent are `aria-current="step"`. Apoi h1 „Coșul tău” (EN „Your cart”).

**Coș gol** (nu există coș deschis sau nu are linii): card cu „Coșul este gol” (EN „Your cart is empty”), „Alege un bilet din magazin.” (EN „Pick a ticket from the shop.”), buton „Înapoi la bilete” (EN „Back to tickets”) spre `/magazin`. Nu se desenează restul paginii.

**Coș cu produse:** grilă cu două coloane de la 768 px (conținut și o coloană de 22 rem), o coloană pe telefon.

Coloana stângă, „Produse” (h2; EN „Items”):
- Pentru fiecare linie un card: numele complet al produsului (stânga) și suma liniei (dreapta, fără a se rupe pe două rânduri); dedesubt „<preț unitar> fiecare” (EN „<price> each”); apoi rândul de cantitate: buton „−” (nume „Scade cantitatea”, EN „Decrease quantity”), numărul (`aria-live="polite"`), buton „+” (nume „Crește cantitatea”, EN „Increase quantity”; dezactivat când cantitatea a atins stocul produsului), și în dreapta butonul discret „Șterge” (EN „Remove”). Toate trei sunt dezactivate cât timp una dintre cereri este în curs. „−” de la cantitatea 1 șterge linia. Un refuz apare dedesubt ca mesaj `role="alert"` (identificator `err-<uid>`); când apare, mesajul primește focusul și este adus în mijlocul ecranului (animat, fără animație dacă utilizatorul a cerut mișcare redusă).
- Un card „cupon”: eticheta „Cod de cupon” (EN „Coupon code”) legată de câmpul text (identificator `cupon`, nume `code`, fără completare automată), butonul „Aplică” (EN „Apply”; dezactivat în timpul cererii). Sub ele: mesajul de eroare (`role="alert"`, identificator `err-cupon`, câmpul primește `aria-invalid` și este descris de mesaj) și, după un refuz, câmpul primește focusul. Dacă există cupon aplicat: „Cupon aplicat: <coduri>. Reducerea e scăzută din total.” (EN „Coupon applied: <codes>. The discount is taken off the total.”), `data-testid="coupon-applied"`, text verde. Mereu: bloc pliat „Coduri demo de încercat” (EN „Demo codes to try”) cu paragraful `data-testid="coupon-demo"`: „Coduri demo de încercat: <listă>. Sunt făcute pentru demonstrație, nu sunt oferte reale. Un singur cupon pe comandă: un cod nou îl înlocuiește pe cel vechi.” Lista: elementele separate prin „; ”, doar codurile marcate „listate” (ANDRU27, SCENA20, BONUS50, în această ordine; VARA25 nu apare): „ANDRU27: 10% reducere”, „SCENA20: 20% reducere, primele 25 comenzi”, „BONUS50: 50 RON reducere” (RO); „ANDRU27: 10% off”, „SCENA20: 20% off, first 25 orders”, „BONUS50: 50 RON off” (EN; sumele cu punct zecimal când nu sunt întregi).

Coloana dreaptă:
- Card „Total” (h2 „Total”): lista de definiții cu rândurile (în această ordine): „Subtotal”; „Reducere cupon <cod>” cu valoarea scrisă „-<sumă>” (doar dacă reducerea este peste 0; EN „Coupon discount <code>”); „Taxă de rezervare” (mereu; EN „Booking fee”); „Taxă de platformă” (doar dacă este peste 0; EN „Platform fee”); „Taxă de rate” (doar dacă este peste 0; EN „Instalment fee”); o linie de separare; „Total” îngroșat. Sub listă insigna „Date de test” (EN „Test data”).
- Card formular de plată (formularul „Continuă spre plată”), de sus în jos:
  1. „Prenume” (EN „First name”): câmp text (identificator `first_name`, nume `first_name`, completare „given-name”, obligatoriu, 40 de caractere cel mult), cu valoarea de început din ce a răspuns deja cumpărătorul pentru acest coș (sau, pentru proprietarul care cumpără în timpul unei prezentări, prenumele clientului demo al prezentării: vezi MAG-37); sub el indiciul „Artistul te salută pe nume în mesajul de pe bilet.” (EN „The artist greets you by name in the message on the ticket.”); eroarea (identificator `err-first-name`).
  2. Grupul „Artistul tău preferat” (EN „Your favourite artist”; `data-testid="buy-artist"`): un radio pe artist; „Andru” (`data-testid="buy-artist-andru"`) este activ și poartă insigna „artistul demo” (EN „the demo artist”); „Playboi Carti” (`data-testid="buy-artist-playboi-carti"`) este dezactivat și poartă insigna „Așteaptă acordul artistului” (EN „Waiting for the artist's consent”); sub grup „Alegerea e obligatorie. După cumpărare primești un mesaj video scurt de la artist, generat cu AI, cu acordul lui.” (EN „The choice is required. After the purchase you get a short video message from the artist, generated with AI, with their consent.”); eroarea (identificator `err-artist`) dispare imediat ce un artist este ales în pagină. Alegerea de început este artistul deja ales pentru coș, dacă există.
  3. „E-mail pentru bilete” (EN „Email for the tickets”): câmp de tip e-mail (identificator `email`, completare „email”, substituent „nume@example.test”), cu valoarea de început din coș (sau, în timpul prezentării, adresa demo a clientului: vezi MAG-37); eroarea (identificator `err-email`).
  4. Doar dacă ratele sunt disponibile (vezi 5.3): grupul „Cum plătești” (EN „How you pay”) cu radiouri `installments`: „Integral, acum” (valoare 1; EN „In full, now”) și câte unul pe număr oferit: „În <n> rate, de la <sumă rată>” (EN „In <n> instalments, from <amount>”), unde suma este `installment_amount` (rata de bază, fără rest). La alegerea unui număr apare lista ordonată „Graficul ratelor” (EN „Instalment schedule”) cu rândurile „Rata <k>: <data scadenței>” și suma ratei îngroșată (EN „Instalment <k>: <date>”). Alegerea de început este numărul deja ales în coș, dacă mai este oferit, altfel „Integral”. Eroarea (identificator `err-rate`) apare sub grup.
  5. Bifa „Vreau să primesc oferte și noutăți prin e-mail. Este opțional.” (EN „I would like to receive offers and news by email. This is optional.”), nebifată la început, nume `marketing`.
  6. Eroarea generală a coșului (identificator `err-cos`, `role="alert"`), care primește focusul când este singura eroare.
  7. Bara de plată: pe telefon (sub 768 px) este fixă jos și arată „Total” cu suma și butonul; pe desktop doar butonul. Butonul mare „Continuă spre plată” (EN „Continue to payment”), cu textul „Se verifică…” (EN „Checking…”) cât timp cererea e în curs și dezactivat atunci.
  Formularul nu are validare a browserului: toate verificările sunt ale serverului.
- Legătura „Continuă cumpărăturile” (EN „Keep shopping”) spre `/magazin`.

**Stări.** Eroare: după apăsarea butonului, mesajul fiecărui câmp apare lângă câmp; primul câmp refuzat din ordinea prenume, e-mail primește focusul; un refuz fără câmp (coș) primește focusul pe mesaj. Telefon: coloanele se așază una sub alta, bara cu totalul și butonul rămân fixe jos. Fără drept: vezi 2.

### 3.3 `/plata-simulata`: plata

Pași: „Coș”, „Plată” (curent), „Confirmare”; h1 „Plată” (EN „Payment”); lățime îngustă.

**Fără ce plăti** (nu există coș deschis, ori este gol, ori îi lipsește e-mailul):
- dacă adresa are `?order=<număr>` și acel număr este o comandă existentă: card cu „Comanda <număr> este plasată” (EN „Order <number> has been placed”) și butonul „Vezi comanda” (EN „View the order”) spre `/comanda/<număr codificat>`;
- altfel: „Nu ai nimic de plătit” (EN „Nothing to pay”), „Coșul este gol sau lipsește adresa de e-mail.” (EN „The cart is empty or the email address is missing.”), buton „Înapoi la coș” (EN „Back to the cart”) spre `/cos`.

**Cu coș pregătit**, de sus în jos:
1. Notă de avertizare cu „Plată simulată · nu se încasează nimic” îngroșat și „Aceasta este o demonstrație. Nu există câmpuri de card și nu se face nicio plată reală.” (EN „Simulated payment · nothing is charged”, „This is a demonstration. There are no card fields and no real payment is made.”).
2. Card „Comanda ta” (h2; EN „Your order”) cu insigna „Date de test”; listă „<cantitate> × <nume complet>” și suma liniei; apoi lista de definiții: „Subtotal”, „Reducere cupon <cod>” cu „-<sumă>” (doar cu reducere), „Taxă de rezervare”, „Total” îngroșat (aici nu apar taxa de platformă și taxa de rate, chiar dacă ar fi peste 0); dacă s-a ales plata în rate: „În <n> rate. Prima rată, <sumă>, se plătește acum; următoarea e pe <data>.” (EN „In <n> instalments. The first, <amount>, is paid now; the next is due on <date>.”; suma este prima rată, data este scadența ratei 2); „Biletele ajung la <e-mail>.” (EN „The tickets go to <email>.”); dacă există răspunsurile din coș: „Mesaj de la <numele artistului> pentru <prenume>, pe bilet.” (EN „A message from <artist> for <name>, on the ticket.”), `data-testid="pp-pick"`.
3. Formularul de plată: dacă coșul are un pas de verificare în așteptare (vezi [23](23-lansare-anti-frauda.md)): un card cu margine de avertizare, titlul „Un pas de verificare, simulat” (EN „A verification step, simulated”), „Când sunt mulți cumpărători deodată, cerem un cod înainte de plată. Într-un magazin real ar veni pe telefon sau pe e-mail; în demo îl arătăm aici, ca să vezi pasul.” (EN „When many shoppers arrive at once, we ask for a code before payment. In a real shop it would come by phone or email; in the demo we show it here so you can see the step.”), „Cod de verificare simulat: <cod de 6 cifre>” (EN „Simulated verification code:”; codul în font monospațiat mare), eticheta „Scrie codul” (EN „Enter the code”) și câmpul numeric (identificator `verification_code`, 6 caractere cel mult, tastatură numerică, fără completare automată). Apoi butonul lat „Plătește (simulat)” (EN „Pay (simulated)”), „Se procesează…” (EN „Processing…”) în timpul cererii. Sub buton, mesajul de eroare (identificator `err-plata`, `role="alert"`, primește focusul la fiecare răspuns cu eroare) cu toate erorile (în afară de cele de coadă și de coada lentă) lipite cu spațiu; erorile de coadă și de coada lentă se arată ca carduri de notificare deasupra formularului (texte în 3.0 și 5.9: „Intră întâi în sala de așteptare”, „Comanda ta e în coada de verificare”).
4. „Înapoi la coș” (legătură, spre `/cos`).

**Stări.** Încărcare: schelet. Telefon: o coloană, nimic nu depășește ecranul.

### 3.4 `/comanda/<număr>`: confirmarea

Pași: „Coș”, „Plată”, „Confirmare” (curent); h1 „Mulțumim pentru comandă” (EN „Thank you for your order”).

**Fără drept sau comandă inexistentă.** Pagina verifică întâi dreptul de a vedea comanda (5.11); dacă sesiunea nu are voie, sau comanda nu există, se arată pagina „Pagina nu există” (cu `data-testid="not-found"`, vezi [01](01-poarta-roluri-qr.md) 3.4). Sesiunea unui alt cumpărător vede aceeași pagină ca la o comandă care nu există: nu se spune că există.

**Conținut:**
1. Card: eticheta mică „Comanda ta” (EN „Your order”); numărul comenzii mare (de exemplu `SCN-000009`); „Plasată pe <data> · <e-mail>” (EN „Placed on <date> · <email>”; data este ziua din `placed_at`, scrisă „12 iunie 2027” / „12 June 2027”; adresa se rupe oriunde dacă e lungă); insignele „Plată simulată, nu s-a încasat nimic” (verde; EN „Simulated payment, nothing was charged”) și „Date de test”; lista „<cantitate> × <nume complet>” cu suma liniei (**prețul curent al produsului** înmulțit cu cantitatea, nu un preț înghețat în comandă: vezi 6.3); lista de definiții „Subtotal”, „Reducere cupon <cod>” cu „-<sumă>” (doar cu reducere; codul vine din comandă), „Taxă de rezervare”, „Total” (din totalurile înghețate ale comenzii); dacă comanda a venit printr-un clip urmărit: „Ai ajuns aici prin clipul „<cântec>” (<artist>). Comanda se numără pentru el, în aplicația noastră: în link nu e nicio dată despre tine și nu există urmăritori de la terți.” (`data-testid="order-via-clip"`; EN „You came here through the clip “<song>” (<artist>). The order is counted for it, inside our app: the link holds no data about you and there are no third-party trackers.”); dacă există plan de rate: „Ai plătit <plătite> din <total> rate.” (EN „You have paid <paid> of <count> instalments.”).
2. Secțiunea „Biletele tale” (h2; EN „Your tickets”): fără bilete (comandă doar cu cazare): „Comanda nu cuprinde bilete, doar cazare.” (EN „This order has no tickets, only accommodation.”); altfel o listă cu un card pe bilet: numele biletului (dacă sunt mai multe: „<nume> (<i> din <n>)”, EN „<name> (<i> of <n>)”) și butonul „Biletul meu” (EN „My ticket”) spre `/bilet/<cod>`, în ordinea emiterii.
3. Cardul de trecere (`data-testid="handoff"`): vezi 5.8.
4. „Înapoi la magazin” (EN „Back to the shop”) spre `/magazin`.

**Stări.** Încărcare: schelet. Telefon: o coloană, sumele nu se rup pe rânduri.

### 3.5 `/bilete`: lista biletelor de test (doar proprietar)

H1 „Bilete” cu insigna „Date de test” alături (EN „Tickets”, „Test data”), subtitlul „Cumpărători inventați, cu e-mailuri pe example.test. Alege un bilet ca să vezi ecranul „Biletul meu”.” (EN „Made-up buyers, with email addresses on example.test. Pick a ticket to see the "My ticket" screen.”). Lățime îngustă.
- **Gol** (nicio comandă): „Nu există comenzi de test.” (EN „There are no test orders.”).
- Altfel un card pe comandă, în ordinea creșterii lui `placed_at` (șir ISO comparat lexicografic): rândul de titlu cu numele de afișare al fanului cumpărătorului (sau e-mailul dacă fanul nu are nume), insigna „Date de test” și, dacă comanda a folosit un cupon cu proprietar, insigna „cu cupon” (EN „with coupon”); linia „<e-mail> · comanda <număr> · <data> · <total>” (EN „<email> · order <number> · <date> · <total>”) urmată, dacă există plan, de „ · <plătite> din <total> rate plătite” (EN „ · <paid> of <count> instalments paid”); lista biletelor comenzii, fiecare ca legătură spre `/bilet/<cod>` cu titlul „Biletul meu” (sau „Biletul meu <i> din <n>” când sunt mai multe; EN „My ticket”, „My ticket <i> of <n>”) și dedesubt numele biletului. O comandă fără bilete are lista goală.
- Fără drept: orice altă sesiune decât proprietarul este oprită de poartă cu 403.

### 3.6 `/demo/client`: „Biletul de o zi”

Lățime de formular. H1 „Biletul de o zi” (EN „The one-day ticket”), subtitlul „Un singur pas: cumperi biletul. Restul se întâmplă pe ecran, în timp real.” (EN „One step: you buy the ticket. The rest happens on the screen, in real time.”).

- **Produsul lipsește sau nu are preț** (după „Pornește de la zero” nu a fost semănat produsul `PROGRAM_TEST_BILET_ZI_0708`): „Biletul de test nu e disponibil acum.” (EN „The test ticket is not available right now.”) și nimic altceva.
- Altfel: un card cu insignele „8 iulie 2027” (accent; EN „8 July 2027”; text fix) și „Demo” (avertizare); h2 cu numele produsului („Bilet de o zi · 8 iulie · demo”); prețul mare „120 RON” (formatul din 5.10; în EN tot „120 RON”, fiindcă suma este întreagă); nota „Plata este simulată: nu se încasează nimic. Primești un cumpărător inventat, cu adresă pe example.test, și un bilet de test fără valoare. Apoi vezi „Biletul meu” și tot ce se schimbă în program, pe ecranul tău.” (EN „The payment is simulated: nothing is charged. You get an invented buyer, with an address on example.test, and a test ticket with no value. Then you see "My ticket" and everything that changes in the programme, on your screen.”); formularul de cumpărare: grupul „Artistul tău preferat” (cu legenda, indiciul și radiourile exact ca la 3.2 punctul 2, `data-testid="buy-artist"`; aici radioul „Andru” are `required`), butonul lat „Cumpără biletul (plată simulată)” (EN „Buy the ticket (simulated payment)”), „Se cumpără…” (EN „Buying…”) în timpul cererii; eroarea (`role="alert"`) sub buton.
- Sub card: cardul **Frontrow** al clientului ([26](26-frontrow-nucleu.md)).
- **Stări:** încărcare: schelet; telefon: o coloană.

### 3.7 `/demo/bilet`: scurtătura (rută fără ecran)

Cerere GET. Doar proprietarul: oricine altcineva primește răspuns 404 cu textul „Not found”. Pentru proprietar răspunde 303 cu antetul `Cache-Control: no-store` și `Location` spre `/bilet/<cod codificat>` al biletului primului cumpărător demo (e-mail `ioana.vasilescu@example.test`, altfel primul bilet din date), sau spre `/bilete` dacă nu există niciun bilet. Doar citește. O folosesc turul și pagina Start ([03](03-cadru-limba-tur.md), [04](04-start-reset.md)).

## 4. Date

### 4.1 Ce citește și ce scrie modulul

Numele colecțiilor sunt cele din [02 Magazia de date](02-magazie-date.md), secțiunea 4.2. Formele comune (produs, coș, comandă, bilet, plan de rate) sunt în [02](02-magazie-date.md) secțiunea 4.3 și în [../04-date.md](../04-date.md); aici sunt repetate doar câmpurile de care depinde comportamentul modulului.

| Colecție | Citește | Scrie | Cheie |
|---|---|---|---|
| `products` | catalogul, stocul, ratele | stocul scade la plasarea comenzii; încărcarea catalogului (la semănare) | sku |
| `carts` | coșul cookie-ului | creează, modifică, blochează la plasare | id-ul coșului (uuid) |
| `orders` | numărătoare pentru numerotare, utilizările unui cupon, lista de pe `/bilete`, pagina comenzii | scrie comanda | numărul comenzii `SCN-<6 cifre>` |
| `tickets` | biletele unei comenzi, ale unui cumpărător | emite biletele | codul de bare (16 caractere) |
| `fans` | numele de afișare al cumpărătorului | creează sau completează profilul de fan al cumpărătorului și lista lui de bilete | id-ul fanului |
| `coupons` | proprietarul unui cod | înregistrare la semănare (codurile demo și cele personale ale campaniei) | codul cu litere mari |
| `installment_plans` | planul unei comenzi | creează planul la comenzile în rate; marchează o rată plătită | `PLAN-<număr comandă>` |
| `counters` | `demo_clients` | crește `demo_clients` la fiecare cumpărător demo nou | numele contorului |
| `mesaj_artist` | răspunsurile din coș (`cartpick:<id coș>`) și alegerea de pe bilet | scrie răspunsurile din coș (înregistrare `cart_pick`) | vezi [35](35-mesaj-artist.md) |
| `drafts` | ciorna magazinului (`launch:<cod>`) pentru bannerul unui alt magazin | nimic | [23](23-lansare-anti-frauda.md) |
| `studio_clips` | clipul prin care a venit o comandă (rândul „via clip”) | nimic | [29](29-studio-artisti.md) |
| jurnalul de evenimente | | scrie evenimentele din 4.13 | [02](02-magazie-date.md) 4.5 |

### 4.2 Produsul (câmpurile folosite)

Forma completă: [02](02-magazie-date.md) 4.3. Reguli de încărcare în 5.1 (MAG-04). `price` este în bani sau nul (nul înseamnă „nu se poate cumpăra”); `fee_amount` este în **lei** când `fee_type` este `fixed` și în **procente** când este `percent`; `stock_synthetic` este adevărat când stocul din sursă a fost un substituent; `store_code` lipsește pentru magazinul implicit `bp`.

### 4.3 Coșul

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text (uuid) | da | cheia; este valoarea cookie-ului `scena_cart` | `b2f1…` |
| `email` | text sau nul | da | adresa pentru bilete, scrisă cu litere mici, tăiată de spații | `ana@example.test` |
| `items` | listă de linii | da | fiecare linie are `uid` (uuid), `sku`, `quantity` (întreg pozitiv) | `[{uid, sku: BEACHPLEASE_2027_GA, quantity: 2}]` |
| `applied_coupons` | listă de text | da | cel mult un cod, cu litere mari | `["ANDRU27"]` |
| `installments_count` | număr întreg sau nul | da | numărul de rate ales; nul înseamnă plată integrală | 8 |
| `locked` | adevărat/fals | da | adevărat după plasarea comenzii | fals |
| `order_number` | text sau nul | da | setat la plasare; face plasarea idempotentă | `SCN-000009` |
| `attribution` | obiect | nu | `code`, `clip_id`, `fan_id`, `at`, `session`; setat o singură dată, la primul produs pus în coș după un link urmărit ([33](33-bucla.md)) | |

**Totalurile coșului** (calculate, nu stocate în coș; stocate în comandă): `subtotal`, `discount`, `booking_fee`, `platform_fee` (mereu 0), `installment_fee` (mereu 0), `grand_total`, `total_quantity` (întreg, fără sumă de bani). Toate sumele în bani.

### 4.4 Comanda

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `order_number` | text | `SCN-` plus 6 cifre | `SCN-000009` |
| `cart_id` | text | coșul sursă | |
| `email` | text | e-mailul coșului | |
| `items` | listă de linii | copia liniilor coșului (aceleași `uid`) | |
| `totals` | totalurile din 4.3, înghețate | | `grand_total: 266398` |
| `coupon_owner` | text sau nul | proprietarul cuponului (id de fan, `promo:demo` pentru codurile demo) sau nul fără cupon | `fan:demo` |
| `coupon_code` | text, doar când există cupon | codul aplicat | `ANDRU27` |
| `placed_at` | moment ISO | momentul plasării | `2026-12-01T10:00:00.000Z` |
| `synthetic` | adevărat | mereu | |
| `attribution` | obiect | doar dacă coșul purta atribuire și clipul încă contează | |

### 4.5 Biletul (ce scrie modulul)

`entity_id` (întreg: numărul biletelor existente plus 1 în clipa emiterii), `barcode` (16 caractere hexazecimale mari, aleatoare), `order_increment_id` (numărul comenzii), `customer_email` (e-mailul comenzii), `name` (numele complet al produsului), `mapping_name` (sku-ul), `status` `valid`, `checkin_done` fals, `checkin_deadline` și `personalize_deadline` (data de început a accesului minus 30 de zile, ca zi `AAAA-LL-ZZ`, sau nul când produsul nu are acces), `checkin_fee_amount` 7500 (75 lei), `allow_personalization` adevărat, `allow_checkin` adevărat, `can_download` adevărat, `available_upgrades` (lista din MAG-49), `synthetic` adevărat. Câmpurile `wristband_serial`, `valid_day`, `inside_since`, `last_gate` sunt scrise de alte module.

### 4.6 Planul de rate

`plan_id` (`PLAN-<număr comandă>`), `order_increment_id`, `customer_email`, `total_amount` (totalul comenzii, bani), `installments_count`, `paid_count` (1 la creare), `status` (`active`, apoi `completed`; valoarea `cancelled` există în model dar nu este scrisă de acest modul), `payments`: pentru fiecare rată `payment_id` (`<număr comandă>-R<k>`), `installment_number` (k de la 1), `amount` (bani), `due_date` (`AAAA-LL-ZZ`), `status` (`paid` sau `due`; `overdue` apare doar la citire, vezi MAG-58), `paid_at` (moment ISO sau nul). Rata 1 se creează `paid`, cu `paid_at` = momentul comenzii; celelalte `due`, cu `paid_at` nul.

### 4.7 Definițiile cupoanelor

Cuponele demo sunt definiții fixe ale aplicației (nu date semănate): un cod, un fel (`percent` sau `fixed`), o valoare (procente întregi pentru `percent`, **bani** pentru `fixed`), ultima zi valabilă (`AAAA-LL-ZZ`, inclusiv, UTC), o limită de utilizări (număr de comenzi sau nulă) și un semn „listat” (arătat pe pagina coșului). Valorile sunt în 4.12 b). Proprietarii (colecția `coupons`) se înregistrează la semănare, nu aici.

### 4.8 Vederile (ce primește o pagină)

- **Element de catalog**: `sku`, `name`, `group`, `price`, `fee` (taxa unei bucăți în bani), `available` (preț nenul și stoc peste 0), `installments_max` (sau nul), `low_stock` (sau nul), `visual` (tipul de ilustrație, MAG-12), `title` (numele scurt, MAG-11), `days` (sau nul), `access` (`de la` și `până la`, sau nul), `tone` (`plain`, `golden`, `premium`).
- **Vederea coșului**: `id`, `email`, `lines` (pentru fiecare: `uid`, `sku`, `name` (numele complet al produsului, sau sku-ul dacă produsul a dispărut), `quantity`, `unit_price` (prețul curent, 0 dacă produsul a dispărut), `line_total`, `max` (stocul curent, adică cât permite pasul de cantitate)), `coupons`, `totals`, `installments`: `available`, `selected` (numărul ales doar dacă este încă oferit, altfel nul) și `options` (pentru fiecare număr oferit: `count`, `installment_amount`, `schedule`).
- **Vederea comenzii**: comanda, `via_clip` (cântecul și artistul clipului, sau nul), `lines` (nume, cantitate, preț unitar curent), `tickets` (cod de bare și nume, în ordinea emiterii), `plan` (planul citit „la acest moment”, MAG-58, sau nul).

### 4.9 Cumpărătorul demo (generator fix)

Cumpărătorii inventați ai lui `/demo/client` sunt un șir determinist, numerotat cu contorul `demo_clients` (începe de la 0, crește cu 1 la fiecare cumpărător nou). Pentru al n-lea cumpărător (n de la 1):

- prenumele este elementul de rang `(n - 1) mod 20` din lista de prenume (rang de la 0): Andrei, Maria, Ioan, Elena, Mihai, Ana, Vlad, Sorina, Radu, Teodora, Cezar, Irina, Bogdan, Laura, Sergiu, Daria, Tudor, Raisa, Matei, Ilinca;
- numele de familie este elementul de rang `(parte_întreagă((n - 1) / 20) + n - 1) mod 14` din lista: Popa, Ionescu, Georgescu, Stan, Dumitru, Rusu, Munteanu, Matei, Serban, Lungu, Preda, Avram, Pavel, Toma;
- numele de afișare este „<prenume> <nume>”; e-mailul este `<prenume>.<nume>.<n>@example.test`, cu ambele nume fără semne diacritice și cu litere mici.

Primii cinci: 1 Andrei Popa (`andrei.popa.1@example.test`), 2 Maria Ionescu (`maria.ionescu.2@example.test`), 3 Ioan Georgescu (`ioan.georgescu.3@example.test`), 4 Elena Stan (`elena.stan.4@example.test`), 5 Mihai Dumitru (`mihai.dumitru.5@example.test`). Al 21-lea: Andrei Matei (`andrei.matei.21@example.test`). Numărătoarea trece înainte chiar dacă cumpărarea eșuează după generare (contorul nu se dă înapoi). „Pornește de la zero” ([04](04-start-reset.md)) readuce contorul la 0.

### 4.10 Brățara demo (date fixe)

Nu există niciun sistem real de brățări. Pentru seria `DEMO-0001` (și numai pentru ea) există șase tranzacții fixe, în această ordine; pentru orice altă serie lista este goală; fiecare citire întoarce o copie (modificarea ei nu schimbă datele). `amount` în bani.

| # | Furnizor (`vendor`) | Sumă | Acțiune (`action`) | Data | Ora |
|---|---|---|---|---|---|
| 1 | Încărcare online | 20000 | `topup` | 2027-07-07 | 15:02 |
| 2 | Bar Plaja Nord | 2500 | `purchase` | 2027-07-07 | 16:40 |
| 3 | Food Court Dune | 4200 | `purchase` | 2027-07-07 | 19:15 |
| 4 | Bar Plaja Nord | 2500 | `refund` | 2027-07-07 | 19:30 |
| 5 | Stand Merch Scena | 9000 | `purchase` | 2027-07-08 | 13:05 |
| 6 | Încărcare la punct | 10000 | `topup` | 2027-07-08 | 17:20 |

Mulțimea acțiunilor este exact `topup`, `purchase`, `refund`. Soldul și afișarea sunt în [25](25-bilet-locatie.md).

### 4.11 Cookie-urile modulului

| Cookie | Valoare | Atribute | Scris de |
|---|---|---|---|
| `scena_cart` | id-ul coșului | httpOnly, sameSite lax, cale `/`, durată 7 zile (604800 s) | adăugarea în coș, la prima adăugare și la fiecare adăugare reușită |
| sesiunea de rol (vezi [01](01-poarta-roluri-qr.md) 4.2) | rol `client` și cumpărătorul codificat | httpOnly, secure în producție, sameSite lax, cale `/`, 12 ore | cumpărarea de pe `/demo/client`, doar când sesiunea de până atunci era de rol (nu proprietar) |

### 4.12 Datele demo exacte

**a) Catalogul semănat: 26 de produse + produsul de o zi.** Sursa: „https://tickets.beach-please.ro/ro (public HTML, inline Apollo state)”, `read_at` „2026-11-26”. În tabel, `fee` este în lei pentru `fixed` sau procente pentru `percent`; prețurile în bani; „stoc încărcat” este stocul după înlocuirea substituenților (peste 100000 devine 500, marcat sintetic). Același tabel, cu alte coloane, este în [04](04-start-reset.md) secțiunea 4.4 și [02](02-magazie-date.md) secțiunea 4.12; dacă diferă, [02](02-magazie-date.md) are prioritate pentru valori, iar aici sunt numele afișate și clasificarea. Separatorul din numele produselor este o liniuță lungă: `[U+2013]` (en dash) sau `[U+2014]` (em dash), scrise așa ca documentul să nu conțină acele caractere; în aplicație se folosește caracterul respectiv, iar numele scurt (MAG-11) trebuie să funcționeze cu oricare dintre cele trei liniuțe (cratimă, en dash, em dash) înaintea lui „N Days Pass”.

| Nr. | id | sku | Nume complet | `sort_order` | Grup | Preț (bani) | Taxă | Stoc încărcat | Zile | Acces | Rate |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1865 | `BEACHPLEASE_BP_PARTY_1911_GA` | BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026 | 0 | tickets | 6288 | fixed 18.87 | 0 | 1 | 2026-11-19 până la 2026-11-20 | nu |
| 2 | 1866 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER2` | (același nume) | 0 | tickets | 8385 | fixed 25.15 | 0 | 1 | la fel | nu |
| 3 | 1867 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER3` | (același nume) | 0 | tickets | 10481 | fixed 31.44 | 0 | 1 | la fel | nu |
| 4 | 1395 | `BG_ADRIANNOROCEL_1908_CATA` | Cat. A: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | fără | fără preț | fixed 0 | 0 | | | nu |
| 5 | 1396 | `BG_ADRIANNOROCEL_1908_CATB` | Cat. B: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | fără | fără preț | fixed 0 | 0 | | | nu |
| 6 | 1397 | `BG_ADRIANNOROCEL_1908_CATC` | Cat. C: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | fără | fără preț | fixed 0 | 0 | | | nu |
| 7 | 1868 | `checkin-processing-services` | Checkin processing services | 0 | fără | 7500 | fixed 0 | 0 | | | nu |
| 8 | 1398 | `BG_ADRIANNOROCEL_1908_CATD` | Loc fără masă: Adrian Norocel @ Nibiru Beer Garden (19 august) | 0 | fără | fără preț | fixed 0 | 0 | | | nu |
| 9 | 25 | `personalization-processing-services` | Personalization processing services | 0 | fără | 7500 | fixed 0 | 0 | | | nu |
| 10 | 533 | `TICKET-UPGRADE` | Ticket Upgrade | 0 | fără | 0 | percent 30 | 0 | | | nu |
| 11 | 833 | `BEACHPLEASE_2027_GA` | BEACH PLEASE 2027: General Access [U+2013] 5 Days Pass | 1 | tickets | 87555 | fixed 100 | 500 (sursa 494111, sintetic) | 5 | 2027-07-07 până la 2027-07-12 | da, max 8, până la 2027-06-21 |
| 12 | 835 | `BEACHPLEASE_2027_GC` | BEACH PLEASE 2027: GOLDEN CIRCLE [U+2014] 5 Days Pass | 3 | tickets | 152955 | fixed 100 | 500 (495750, sintetic) | 5 | la fel | da, max 8 |
| 13 | 834 | `BEACHPLEASE_2027_GAP` | BEACH PLEASE 2027: General Access Plus [U+2013] 5 Days Pass | 4 | tickets | 93005 | fixed 100 | 500 (4998108, sintetic) | 5 | la fel | da, max 8 |
| 14 | 836 | `BEACHPLEASE_2027_VIP` | BEACH PLEASE 2027: VIP [U+2014] 5 Days Pass | 5 | tickets | 152955 | fixed 100 | 500 (499798, sintetic) | 5 | la fel | da, max 8 |
| 15 | 838 | `BEACHPLEASE_2027_UVIP` | BEACH PLEASE 2027: ULTRA VIP [U+2014] 5 Days Pass | 6 | tickets | 207455 | fixed 100 | 500 (499966, sintetic) | 5 | la fel | da, max 8 |
| 16 | 837 | `BEACHPLEASE_2027_UVIP+GC` | BEACH PLEASE 2027: ULTRA VIP + GOLDEN CIRCLE [U+2014] 5 Days Pass | 7 | tickets | 294655 | fixed 100 | 500 (499829, sintetic) | 5 | la fel | da, max 8 |
| 17 | 2028 | `BEACHPLEASE_2027_CMP_CAMPING_PLACE` | Camping Pass | 10 | accommodation | 40875 | fixed 0 | 479 | 5 | fără | nu |
| 18 | 844 | `BEACHPLEASE_GA_DAY4_PDV` | GENERAL ACCESS [U+2014] 1 Day Pass: SUNDAY, 12 JUL | 11 | fără | 59500 | fixed 0 | 0 | | 2026-07-12 până la 2026-07-13 | nu |
| 19 | 2029 | `BEACHPLEASE_2027_CMP_PREPITCHED` | Pre-Pitched Tent | 12 | accommodation | 40875 | fixed 0 | 86 | 5 | fără | nu |
| 20 | 2030 | `BEACHPLEASE_2027_CMP_GLAMPING_2P` | Glamping (2 pers) | 14 | accommodation | 231625 | fixed 0 | 14 | 5 | fără | nu |
| 21 | 2031 | `BEACHPLEASE_2027_CMP_GLAMPING_4P` | Glamping (4 pers) | 16 | accommodation | 258875 | fixed 0 | 14 | 5 | fără | nu |
| 22 | 2032 | `BEACHPLEASE_2027_CMP_SQUAD_CABIN` | Squad Cabin | 18 | accommodation | 271955 | fixed 0 | 5 | 5 | fără | nu |
| 23 | 839 | `BEACHPLEASE_UVIP_DAY4_PDV` | ULTRA VIP & GOLDEN CIRCLE [U+2014] 1 Day Pass: SUNDAY, 12 JUL | 19 | fără | 146500 | fixed 0 | 0 | | 2026-07-12 până la 2026-07-13 | nu |
| 24 | 2034 | `BEACHPLEASE_2027_CMP_TINYHOUSE` | Tiny House (by Viewbox Houses) | 22 | accommodation | 654000 | fixed 0 | 1 | 5 | fără | nu |
| 25 | 2035 | `BEACHPLEASE_2027_CMP_EXPANDABLE_CONTAINER` | Expandable Container (by Viewbox Houses) | 24 | accommodation | 817500 | fixed 0 | 1 | 5 | fără | nu |
| 26 | 2036 | `BEACHPLEASE_2027_CMP_CAMPERVAN` | Campervan Pass | 30 | accommodation | 217455 | fixed 0 | 25 | 5 | fără | nu |
| 27 | 9001 | `PROGRAM_TEST_BILET_ZI_0708` | Bilet de o zi · 8 iulie · demo | 9001 | tickets | 12000 | fixed 0 | 100 (sintetic) | 1 | 2027-07-08 până la 2027-07-08 | nu |

Produsul 27 nu este în sursă: îl adaugă programul de test ([04](04-start-reset.md) 4.10), are `store_code` `program-test`, `source` „Program de test (inventat)”, `read_at` 2026-11-10T10:00:00.000Z. Produsele 1, 2, 3 au prețul `special_from_date` și `special_to_date` nule. Dacă un câmp `installments_enabled` lipsește sau are valoarea 0, produsul nu are rate; dacă `installments_last_payment_date` vine ca „6/21/2027”, devine `2027-06-21`.

**Ce vede magazinul din acest catalog** (magazinul implicit, în ordinea `sort_order`; produsele cu `sort_order` 0 sunt toate indisponibile, deci doar în blocul pliat):

| Panou | Produs | Nume scurt | Tipul (`visual`) | Nuanță | Cumpărabil | Insignă de stoc | Fel afișat |
|---|---|---|---|---|---|---|---|
| 5 zile, raftul principal | GA | General Access | `general` | plain | da | nu | „Abonament 5 zile” |
| | GC | GOLDEN CIRCLE | `golden` | golden | da | nu | „Abonament 5 zile” |
| | GAP | General Access Plus | `plus` | plain | da | nu | „Abonament 5 zile” |
| 5 zile, sub „Premium” | VIP | VIP | `vip` | premium | da | nu | „Abonament 5 zile” |
| | UVIP | ULTRA VIP | `ultra` | premium | da | nu | „Abonament 5 zile” |
| | UVIP+GC | ULTRA VIP + GOLDEN CIRCLE | `ultra-golden` | premium | da | nu | „Abonament 5 zile” |
| 5 zile, pliat „Indisponibile acum: 3” | cele trei PARTY | BEACH, PLEASE! PARTY: General Access · 19.11.2026 | `party` | plain | nu (stoc 0) | | |
| Cazare | Camping Pass | Camping Pass | `camping` | plain | da | nu (479) | „Cazare la festival” |
| | Pre-Pitched Tent | Pre-Pitched Tent | `prepitched` | plain | da | nu (86) | |
| | Glamping (2 pers) | Glamping (2 pers) | `glamping` | plain | da | „Mai sunt doar 14 locuri” | |
| | Glamping (4 pers) | Glamping (4 pers) | `glamping` | plain | da | „Mai sunt doar 14 locuri” | |
| | Squad Cabin | Squad Cabin | `cabin` | plain | da | „Mai sunt doar 5 locuri” | |
| | Tiny House | Tiny House (by Viewbox Houses) | `tiny` | plain | da | „Mai e doar 1 loc” | |
| | Expandable Container | Expandable Container (by Viewbox Houses) | `container` | plain | da | „Mai e doar 1 loc” | |
| | Campervan Pass | Campervan Pass | `campervan` | plain | da | nu (25 nu este sub 25) | |

Produsele 4 până la 10, 18 și 23 nu apar nicăieri în magazin (fără `ticket_group`).

**b) Cupoanele.**

| Cod | Fel | Valoare | Ultima zi | Limită utilizări | Listat pe coș | Proprietar în `coupons` |
|---|---|---|---|---|---|---|
| `ANDRU27` | percent | 10 | 2027-12-31 | nelimitat | da | `fan:demo` |
| `SCENA20` | percent | 20 | 2027-12-31 | 25 de comenzi | da | `promo:demo` |
| `BONUS50` | fixed | 5000 bani (50 RON) | 2027-12-31 | nelimitat | da | `promo:demo` |
| `VARA25` | percent | 25 | 2026-06-30 (deja expirat) | nelimitat | nu | `promo:demo` |

Alte 13 coduri personale ale campaniei de clipuri ([04](04-start-reset.md) 4.5) există în `coupons` fără definiție de valoare: sunt **coduri de urmărire**, se acceptă în coș și nu scad nimic (MAG-31). Un cod demo fără intrare în `coupons` (magazie fără semănare) este acceptat tot, cu proprietarul `promo:demo`.

**c) Comenzile semănate** (la semănarea completă, înaintea oricărei cumpărări noi; detalii în [04](04-start-reset.md) 4.6): SCN-000001 Ioana Vasilescu, 1 GA, total 97555, 2026-10-20T09:15:00Z; SCN-000002 Matei Drăgan, 4 GA cu `ANDRU27`, subtotal 350220, reducere 35022, taxă 40000, total 355198, 2026-11-03T18:40:00Z; SCN-000003 Sara Popescu, 1 GA în 8 rate, total 97555, planul `PLAN-SCN-000003` cu prima rată 12197 plătită, 2026-11-10T12:05:00Z; SCN-000004 până la SCN-000008: câte un bilet „de o zi” (12000 bani) pentru Cezar Albu, Dana Preda, Emil Rusu, Flavia Nistor, Gabi Tudose (adrese `<prenume>.<nume>@example.test`), 2026-11-10T10:00:00Z. Stoc după semănare: GA 494, produsul de o zi 95. **Prima comandă nouă din magazin primește deci numărul `SCN-000009`.**

**d) Sumele folosite de teste** (toate calculate cu regulile din 5.1; „bani”):

| Situație | Subtotal | Taxă de rezervare | Reducere | Total |
|---|---|---|---|---|
| 1 × GA | 87555 | 10000 | 0 | 97555 |
| 2 × GA | 175110 | 20000 | 0 | 195110 |
| 3 × GA | 262665 | 30000 | 0 | 292665 |
| 3 × GA cu `ANDRU27` | 262665 | 30000 | 26267 (10% din 262665 = 26266,5, rotunjit în sus) | 266398 |
| 2 × GA cu `SCENA20` | 175110 | 20000 | 35022 (20%) | 160088 |
| 2 × GA cu `BONUS50` | 175110 | 20000 | 5000 | 190110 |
| 2 × GA + 1 Camping Pass, fără cupon | 215985 | 20000 | 0 | 235985 |
| 2 × GA + 1 Camping Pass cu `ANDRU27` | 215985 | 20000 | 21599 (21598,5 rotunjit în sus) | 214386 |

**e) Graficul ratelor pentru 1 × GA (total 97555) la 2026-11-01** (data comenzii este ziua 1 a fiecărei luni):

| Număr de rate | Rata de bază (`installment_amount`) | Prima rată (bază plus rest) | Restul | Ultima scadență |
|---|---|---|---|---|
| 2 | 48777 | 48778 | 1 | 2026-12-01 |
| 3 | 32518 | 32519 | 1 | 2027-01-01 |
| 4 | 24388 | 24391 | 3 | 2027-02-01 |
| 5 | 19511 | 19511 | 0 | 2027-03-01 |
| 6 | 16259 | 16260 | 1 | 2027-04-01 |
| 7 | 13936 | 13939 | 3 | 2027-05-01 |
| 8 | 12194 | 12197 | 3 | 2027-06-01 |

La 2026-11-01 sunt oferite 2, 3, 4, 5, 6, 7, 8 rate. La 2026-12-01 nu mai este oferită varianta cu 8 (a 8-a scadență, 2027-07-01, trece de 2027-06-21), dar este cea cu 7. La 2026-12-31, 3 rate au scadențele 2026-12-31, 2027-01-31, 2027-02-28 (ziua se reduce la ultima zi a lunii). **Atenție la data de azi.** Numărul maxim de rate depinde de ziua cumpărării: a n-a scadență este la n minus 1 luni după comandă și nu trebuie să treacă de 2027-06-21. Varianta cu 8 rate este oferită până la 2026-11-21 inclusiv, cea cu 7 până la 2026-12-21, cea cu 6 până la 2027-01-21 și tot așa. Un cumpărător care intră în magazin pe 2026-12-06 vede deci 2, 3, 4, 5, 6 și 7 rate. De aceea cumpărătorii demo din semănare se plasează la date fixe din trecut (Sara Popescu are 8 rate), iar testele fixează ceasul.

**f) Momentele de timp ale testelor (UTC):** `2026-11-01T00:00:00Z` (rate și brățară), `2026-11-10T10:00:00Z` (planuri de rate, plata ratei), `2026-11-26T12:00:00Z` (magazinul, coșul și plata prin funcțiile paginilor), `2026-12-01T10:00:00Z` (coș, comenzi, cupoane), `2026-12-01T00:00:00Z`, `2026-12-31T00:00:00Z`, `2027-03-01T10:00:00Z` (rată întârziată), `2027-01-01T00:00:00Z` (rată restantă), `2027-06-01T00:00:00Z` (rata aleasă nu mai este oferită), `2028-01-02T10:00:00Z` (cupon expirat între coș și plată).

### 4.13 Forma înregistrărilor scrise (jurnalul de evenimente)

Toate cu `synthetic` adevărat; forma generală este în [02](02-magazie-date.md) 4.5. `actor` este nul acolo unde nu e indicat altfel.

| Tip | `subject` | `data` | Când |
|---|---|---|---|
| `cart.created` | `cart:<id>` | `{}` | la crearea coșului |
| `cart.item_added` | `cart:<id>` | `sku`, `quantity` (cantitatea cererii, nu totalul liniei) | câte unul pe element al unei adăugări reușite |
| `cart.item_updated` | `cart:<id>` | `sku`, `quantity` (noua cantitate) | schimbare de cantitate reușită |
| `cart.item_removed` | `cart:<id>` | `sku` | ștergerea unei linii |
| `cart.email_set` | `cart:<id>` | `{}` (adresa nu se scrie în jurnal) | e-mail valid salvat |
| `cart.coupon_applied` | `cart:<id>` | `code`, `owner` | cod nou aplicat (nu și când același cod era deja aplicat) |
| `cart.installments_set` | `cart:<id>` | `count` | alegerea unui număr de rate |
| `cart.installments_cleared` | `cart:<id>` | `{}` | revenirea la plata integrală (doar dacă erau rate alese) |
| `cart.marketing_consent` | `cart:<id>` | `consent` (adevărat/fals) | la „Continuă spre plată”, înainte de ultima verificare |
| `order.placed` | `order:<număr>`, `actor` = e-mailul | `total` (bani), plus `coupon` și `discount` când există cupon | la plasare |
| `ticket.issued` | `ticket:<cod de bare>` | `order`, `sku` | câte unul pe bilet |
| `installment.plan_created` | `plan:<plan_id>`, `actor` = e-mailul | `order`, `count` | la comenzile în rate |
| `installment.paid` | `plan:<plan_id>`, `actor` = e-mailul | `installment` (numărul ratei), `simulated` adevărat | plata unei rate de după prima |

Înregistrarea din coș cu răspunsurile `cart_pick` (în `mesaj_artist`, cheia `cartpick:<id coș>`): `kind` `cart_pick`, `cart_id`, `artist` (slug, „andru”), `first_name`, `at` (moment ISO). Se rescrie la fiecare „Continuă spre plată” reușit până la verificarea prenumelui și a artistului.

## 5. Reguli

### 5.1 Reguli numerotate

**Bani și catalog**

**MAG-01.** **Bani întregi.** Orice sumă din date, din reguli și din totaluri este un număr întreg de bani. Nu se păstrează niciodată sume cu zecimale. Un total este întotdeauna egal cu suma părților lui, fără diferențe de rotunjire.

**MAG-02.** **Din lei în bani.** O sumă din sursă în lei se transformă în bani înmulțind cu 100 și rotunjind la cel mai apropiat număr întreg, jumătățile în sus, cu o toleranță de o zecime de milionime care corectează erorile zecimale (875,55 devine exact 87555; 18,87 devine 1887). La afișare, banii se transformă înapoi în lei cu cel mult două zecimale (87555 devine 875,55; 292665 devine 2926,65). Rezultat de verificare: de trei ori 87555 plus de trei ori 10000 este 292665.

**MAG-03.** **Taxa de rezervare.** Taxa unei bucăți este: 0 dacă produsul nu are preț; dacă `fee_type` este `fixed`, `fee_amount` (în lei) transformat în bani (MAG-02); dacă este `percent`, prețul în bani înmulțit cu `fee_amount` și împărțit la 100, rotunjit la cel mai apropiat ban cu jumătățile în sus (prețul 1005 cu 50% dă 503, nu 502). Exemple: GA are taxa 10000 bani; un preț de 100000 cu 30% dă 30000; un preț de 100 cu taxă fixă de 18,87 dă 1887.

**MAG-04.** **Încărcarea catalogului.** Catalogul se încarcă dintr-un document cu `source` (text), `read_at` (text) și o listă de produse. Câmpurile unui produs sunt: `product_id` (număr sau text, devine număr), `sku`, `name`, `sort_order` (număr), `ticket_group` (`tickets`, `accommodation` sau nul/lipsă), `stock` (număr), `price` (lei sau nul/lipsă), `special_from_date`, `special_to_date`, `nr_of_days`, `fee_type` (`fixed` sau `percent`, obligatoriu), `fee_amount` (număr sau nul, nul devine 0), `access_right_date_start`, `access_right_date_end`, `installments_enabled` (număr sau adevărat/fals, devine adevărat/fals), `installments_max_count`, `installments_last_payment_date`. Un document care nu respectă forma (de exemplu un produs fără `name` sau cu `sku` număr) se refuză întreg cu eroare și nu se încarcă nimic. Pentru fiecare produs: prețul se transformă în bani (nul rămâne nul); un stoc **mai mare de 100000** este un substituent și se înlocuiește cu **500**, iar `stock_synthetic` devine adevărat (altfel fals); o dată de forma `L/Z/AAAA` (de exemplu `6/21/2027`) se transformă în `AAAA-LL-ZZ` cu zerouri la început, iar o dată deja în formă ISO rămâne; produsul se stochează după `sku` (încărcarea repetată nu dublează), cu `source` și `read_at` din document. Operația întoarce numărul de produse încărcate (26 pentru catalogul demo). Valori de verificare: GA are prețul 87555, taxa 100, rate 8, ultima plată `2027-06-21`, stoc 500 sintetic; Tiny House are stocul 1, nesintetic; `TICKET-UPGRADE` are taxă de tip `percent`.

**MAG-05.** **Magazinul implicit și ordinea.** Magazinul implicit are codul `bp`; un produs fără `store_code` ține de el. Lista unui magazin conține doar produsele lui, în ordinea crescătoare a lui `sort_order`; produsele cu același `sort_order` rămân în ordinea în care au fost încărcate. Fiecare produs are o singură linie în listă; produsele fără preț rămân în listă (dar nu se pot cumpăra).

**MAG-06.** **Ce se vinde în magazin.** Pagina `/magazin` arată doar produsele cu `ticket_group` egal cu `tickets` (panoul „5 zile”) sau `accommodation` (panoul „Cazare”), în această ordine. Produsele fără grup (serviciile de check-in și personalizare, `TICKET-UPGRADE`, permisele de o zi din 2026, locurile Adrian Norocel) nu se arată niciodată.

**MAG-07.** **Cumpărabil și indisponibil.** Un produs este **disponibil** dacă are preț nenul (diferit de nul) **și** stoc strict mai mare decât 0. Altfel este indisponibil și apare doar în blocul pliat „Indisponibile acum”. Prețul 0 (nu nul) este un preț valid. O modificare a stocului sau a prețului în date se vede la următoarea cerere (nu există memorie intermediară).

**MAG-08.** **Rate arătate pe card.** `installments_max` al unui card este `installments_max_count` dacă `installments_enabled` este adevărat și `installments_max_count` este cel puțin 2; altfel nul. Cu valoare nenulă cardul arată „sau în până la <n> rate”; altfel „plată integrală”.

**MAG-09.** **Stoc mic.** Un card primește insigna de stoc mic doar dacă produsul este disponibil, stocul **nu** este sintetic și este **strict mai mic de 25**. Textul este „Mai e doar 1 loc” pentru 1 și „Mai sunt doar <n> locuri” altfel. Stocul 25 nu are insignă, stocul 24 are; stocul 0 nu are (este indisponibil); un stoc sintetic nu are niciodată, chiar dacă a fost coborât sub 25. Stocul real nu se arată niciodată ca număr în afară de această insignă.

**MAG-10.** **Zilele și accesul pe card.** `days` este `nr_of_days` dacă este peste 0, altfel nul. `access` este perechea de date de acces numai dacă ambele sunt prezente, altfel nul. Felul de pe card: „Cazare la festival” pentru grupul `accommodation` (indiferent de zile); altfel nimic dacă `days` este nul, „Abonament o zi” dacă este 1, „Abonament <n> zile” altfel. Datele din „Detalii” se scriu „7 iulie 2027” (RO) sau „7 July 2027” (EN).

**MAG-11.** **Numele scurt al cardului.** Pornind de la numele complet: (1) se scoate prefixul `BEACH PLEASE <an de 4 cifre>:` sau `BEACH, PLEASE! <an de 4 cifre>:` (cu virgula, semnul exclamării și spațiile opționale, fără a ține seama de litere mari/mici) urmat de spații; (2) se scoate sufixul „<liniuță> <cifre> Day sau Days Pass” de la sfârșit (liniuța poate fi cratimă, en dash sau em dash, cu spații opționale, fără a ține seama de litere mari/mici); (3) orice en dash sau em dash rămas în nume se înlocuiește cu „ · ” (spațiu, punct median, spațiu), cratima simplă rămâne; (4) rezultatul se taie de spații; dacă este gol, se folosește numele complet. Exemple: „BEACH PLEASE 2027: General Access [U+2013] 5 Days Pass” dă „General Access”; „…GOLDEN CIRCLE [U+2014] 5 Days Pass” dă „GOLDEN CIRCLE”; „…ULTRA VIP + GOLDEN CIRCLE [U+2014] 5 Days Pass” dă „ULTRA VIP + GOLDEN CIRCLE”; „BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026” dă „BEACH, PLEASE! PARTY: General Access · 19.11.2026”; „Glamping (2 pers)” rămâne la fel. Numele complet rămâne în atributul `title`, în `aria-label`, în coș și în comandă.

**MAG-12.** **Tipul și nuanța cardului.** Tipul (`visual`) se află din numele produsului, cu litere mici, verificând în ordine prima potrivire: conține „ultra vip” și „golden” dă `ultra-golden`; conține „ultra vip” dă `ultra`; conține „golden circle” dă `golden`; conține cuvântul întreg „vip” dă `vip`; „campervan” sau „camper van” dă `campervan`; „container” dă `container`; „tiny house” dă `tiny`; „cabin” dă `cabin`; „glamping” dă `glamping`; „pre-pitched” sau „prepitched” (cratima opțională) dă `prepitched`; „camping” dă `camping`; „access plus” dă `plus`; „party” dă `party`; altfel `camping` pentru grupul cazare și `general` pentru bilete. **Nuanța** (`tone`): `golden` pentru tipul `golden`, `premium` pentru `vip`, `ultra`, `ultra-golden`, `plain` pentru toate celelalte. Tipul nu se arată ca imagine (vezi non-scopuri); se folosește doar nuanța, pentru culoarea cardului și pentru gruparea „Premium”. Cele paisprezece tipuri posibile sunt `general`, `plus`, `golden`, `vip`, `ultra`, `ultra-golden`, `party`, `camping`, `prepitched`, `glamping`, `cabin`, `tiny`, `container`, `campervan`; biletele primesc numai tipurile `general`, `plus`, `golden`, `vip`, `ultra`, `ultra-golden`, `party`, iar cazările numai restul (cel puțin 7 tipuri distincte în catalogul demo).

**MAG-13.** **Raftul „Premium” și blocul pliat.** În raftul de bilete, cardurile disponibile cu nuanța `premium` se mută sub subtitlul „Premium”, în aceeași ordine relativă; restul rămân deasupra. Raftul de cazare nu are subtitlu. Produsele indisponibile ale oricărui raft stau în blocul „Indisponibile acum: <n>”, deschis doar când raftul nu are niciun produs disponibil. Cardul nu are preț vechi, reducere sau numărătoare inversă (nu trebuie inventate).

**MAG-14.** **Filele.** Vezi 3.1. Fila „Cazare” există doar dacă magazinul are cel puțin un produs de cazare (disponibil sau nu). Cu o singură filă nu se desenează comutatorul. Fragmentul adresei (`#cazare`, `#bilete`) deschide fila.

**MAG-15.** **Alt magazin.** `/magazin?magazin=<cod>` cu un cod diferit de `bp` arată produsele cu acel `store_code`. Fără niciun produs (nici bilet, nici cazare) pagina arată mesajul „nu există” (3.1) și nimic altceva. Cu produse, antetul arată numele evenimentului din ciornă (dacă există ciornă `launch:<cod>` în `drafts`, cu câmpurile `event` și `organizer`) sau „Bilete de test · <cod>”, iar nota prețurilor este „Date de test”. Magazinul `program-test` (programul de test) are un singur produs, biletul de o zi.

**Coș**

**MAG-16.** **Cookie-ul coșului.** Coșul unui vizitator este găsit după cookie-ul `scena_cart` (4.11). Cookie-ul se scrie la fiecare adăugare reușită, cu id-ul coșului folosit (nou sau vechi), și durează 7 zile. Un cookie cu un id care nu există sau al unui coș blocat înseamnă „niciun coș deschis”. Dacă un coș este șters din date, cookie-ul rămâne inofensiv.

**MAG-17.** **Coș deschis, coș nou.** Un coș este deschis dacă există și nu este blocat. Adăugarea în coș folosește coșul deschis al cookie-ului; dacă nu există, sau este blocat (deja plătit), creează unul nou (`cart.created`) și îl pune în cookie. După o comandă, următoarea adăugare începe deci un coș nou, cu alt id.

**MAG-18.** **Adăugarea: totul sau nimic.** O adăugare primește o listă de (sku, cantitate). Se validează **toate** elementele înaintea oricărei modificări; dacă măcar una este greșită, nu se modifică nimic (nici coșul, nici jurnalul) și se întorc toate erorile. Cantitatea dorită pentru un sku este cantitatea deja din coș plus cantitățile din cerere pentru același sku (cumulat în aceeași cerere); aceeași mărfă pune cantitatea într-o singură linie (sku-urile se unesc, linia păstrează `uid`-ul). Butonul „+” al magazinului adaugă un element cu cantitatea 1.

**MAG-19.** **Ordinea verificărilor unei linii.** Pentru un element al unei adăugări: (1) dacă cantitatea nu este un întreg strict pozitiv: `PRODUCT_NOT_FOUND` („Produsul <sku> nu există.”) dacă produsul nu există, altfel `BAD_QUANTITY` („Cantitatea trebuie să fie un număr întreg pozitiv.”), și nu se mai verifică nimic pentru acest element; (2) produsul nu există: `PRODUCT_NOT_FOUND`; (3) prețul este nul: `NOT_PURCHASABLE` („<nume> nu se poate cumpăra.”); (4) cantitatea dorită nu este întreg pozitiv: `BAD_QUANTITY`; (5) cantitatea dorită depășește stocul: `OUT_OF_STOCK` („Stoc insuficient pentru <nume>.”). Valorile 0, -1, 1,5, NaN și 501 (peste stocul de 500 al GA) se refuză. Produsul cu stoc 0 se refuză cu `OUT_OF_STOCK` și rămâne vizibil în catalog.

**MAG-20.** **Schimbarea cantității.** Pagina trimite cantitatea nouă (de la „+” sau „−”). O cantitate sub 1 la pagină înseamnă ștergerea liniei (MAG-21). Domeniul cere linia (`ITEM_NOT_FOUND`: „Linia din coș nu există.”), apoi aplică verificările (3), (4), (5) din MAG-19 pe cantitatea nouă (nu o adună): 0, -2, 0,5 și 501 se refuză și lasă coșul neschimbat. La succes scrie `cart.item_updated`.

**MAG-21.** **Ștergerea unei linii.** „Șterge” și „−” de la cantitatea 1 scot linia (`cart.item_removed`); linia inexistentă dă `ITEM_NOT_FOUND`. Coșul rămas fără linii este un coș gol (MAG-41).

**MAG-22.** **Coș inexistent, coș blocat.** Orice modificare a unui coș care nu există dă `CART_NOT_FOUND` („Coșul <id> nu există.”); a unui coș blocat dă `CART_LOCKED` („Coșul a fost deja plasat ca fiind comandă.”). Operațiile paginii care nu au cookie răspund cu „Nu ai niciun coș.” (mesaj de pagină, nu cod de domeniu).

**MAG-23.** **E-mailul.** Se taie de spații; trebuie să aibă forma „ceva fără spații sau @, apoi @, apoi ceva fără spații sau @, apoi un punct, apoi ceva fără spații sau @”; altfel `BAD_EMAIL` („Adresa de e-mail nu este validă.”). La succes se salvează cu litere mici (`cart.email_set`, fără adresă în jurnal). Adresa nu primește nimic.

**MAG-24.** **Totalurile unui coș.** `subtotal` = suma, pe linii, a prețului produsului înmulțit cu cantitatea (liniile cu produs dispărut nu se numără). `booking_fee` = suma, pe linii, a taxei unei bucăți (MAG-03) înmulțite cu cantitatea. `total_quantity` = suma cantităților. `platform_fee` și `installment_fee` sunt mereu 0. `discount` = reducerea cuponului (MAG-29), 0 fără cupon. **`grand_total` = subtotal minus reducere plus taxa de rezervare plus taxa de platformă plus taxa de rate.** Taxa de rezervare nu se reduce niciodată. Exemplu: 3 × GA dă subtotal 262665, taxă 30000, total 292665, cantitate 3. Aceleași cifre trebuie să iasă și pe oricare alt drum prin care un client extern citește coșul (graficul interogării `eps_cart` din [02](02-magazie-date.md) dă prețurile în lei: `grand_total.value`, `booking_fee`, `platform_fee`, `installment_fee`, egale cu totalurile din coș transformate în lei).

**MAG-25.** **Numărul din antet și rezumatul.** Numărul de pe coșul din antet este suma cantităților coșului deschis (0 fără coș). Rezumatul comenzii de pe `/magazin` arată pe linie „<cantitate> × <nume scurt>” și suma liniei; „Subtotal” este subtotalul coșului (fără reducere și fără taxe). Pe bara de telefon numărul din față este suma cantităților.

**Cupoane**

**MAG-26.** **Definițiile și codul normalizat.** Există patru definiții de cupon (4.12 b). Un cod scris de vizitator se normalizează: se taie de spații și se trece în litere mari („scena20” este `SCENA20`, „ andru27 ” este `ANDRU27`). Se caută definiția după codul normalizat.

**MAG-27.** **Un singur cupon pe comandă.** Coșul poartă cel mult un cod. Un cod nou valid îl **înlocuiește** pe cel vechi (`["ANDRU27"]` apoi `BONUS50` dă `["BONUS50"]`, iar reducerea devine 5000). Același cod aplicat a doua oară nu schimbă nimic și nu scrie un nou `cart.coupon_applied` (nici dacă este scris cu litere mici). Un cod refuzat (necunoscut, expirat, epuizat) lasă primul cupon la locul lui.

**MAG-28.** **Refuzurile unui cod, în ordine.** (1) Coș inexistent: `CART_NOT_FOUND`; coș blocat: `CART_LOCKED`. (2) Cod fără proprietar în `coupons` și fără definiție: `COUPON_NOT_FOUND`, „Codul <cod așa cum a fost scris, tăiat de spații> nu există.” (3) Cod cu definiție și ultima zi trecută: `COUPON_EXPIRED`, „Codul <COD> a expirat.” (4) Cod cu definiție și limita de utilizări atinsă: `COUPON_EXHAUSTED`, „Codul <COD> a fost folosit de prea multe ori.” Un cod refuzat nu schimbă coșul (comparat octet cu octet). Pagina: câmpul gol (după tăiere) dă „Scrie un cod.” (EN „Enter a code.”) la câmpul cupon, fără să se apeleze domeniul.

**MAG-29.** **Reducerea.** Pentru un cod cu definiție: dacă felul este `percent`, reducerea este subtotalul înmulțit cu procentul și împărțit la 100, rotunjită la cel mai apropiat ban cu jumătățile în sus; dacă este `fixed`, este valoarea în bani. Rezultatul se limitează între 0 și subtotal (niciodată peste subtotal, niciodată negativ): un cupon fix de 99999999 pe un subtotal de 1234 dă 1234; 150% pe 1000 dă 1000; o valoare -5 dă 0. Exemple: SCENA20 pe 175110 dă 35022; BONUS50 dă 5000; ANDRU27 pe 262665 dă 26267.

**MAG-30.** **Valabilitatea și limita.** Un cod este valabil **în toată ultima lui zi** și expiră din ziua următoare, în UTC: ANDRU27 se acceptă la 2027-12-31T23:59:59Z și se refuză la 2028-01-01T00:00:00Z. Ziua curentă este data UTC a momentului cererii. Utilizările unui cod sunt numărul comenzilor plasate cu `coupon_code` egal cu codul; limita SCENA20 este 25: după 25 de comenzi cu SCENA20 a 26-a încercare dă `COUPON_EXHAUSTED` și coșul nu primește codul. Un cupon epuizat sau expirat în timp ce stă în coș nu se mai acceptă la plată (MAG-43).

**MAG-31.** **Cod fără definiție (cod de urmărire).** Un cod care are proprietar în `coupons` dar nicio definiție (de exemplu codurile personale ale participanților la campanie) se acceptă oricând (nu expiră, nu se epuizează) și **nu scade nimic** (reducerea este 0). Se păstrează în coș și în comandă (`coupon_code`, `coupon_owner`) și servește atribuirii.

**MAG-32.** **Proprietarul cuponului.** Proprietarul unui cod este valoarea din `coupons`; dacă nu există acolo dar există definiție, este `promo:demo`. Proprietarul se scrie în jurnal la aplicare (`owner`) și în comandă (`coupon_owner`, nul fără cupon). ANDRU27 aparține lui `fan:demo`; SCENA20, BONUS50 și VARA25 aparțin lui `promo:demo`. Un cod are un singur proprietar.

**Rate**

**MAG-33.** **Când sunt oferite ratele.** Pentru un coș cu cel puțin o linie: ratele sunt oferite doar dacă **fiecare** produs din coș există, are `installments_enabled` adevărat și un `installments_max_count` nenul (și în rest nu se oferă nimic: un coș cu un bilet GA și o cazare nu are rate; un coș gol nu are rate). Numărul maxim este cel mai mic `installments_max_count` din coș; dacă este sub 2, nu se oferă nimic. Ultima zi de plată este cea mai mică `installments_last_payment_date` dintre produsele care au una. Cu coșul GA: maxim 8, ultima plată 2027-06-21.

**MAG-34.** **Graficul ratelor.** Se calculează din `grand_total` (**cu reducerea scăzută, cu taxa de rezervare inclusă**), pentru fiecare număr de rate `c` de la 2 până la maxim: rata de bază este câtul întreg al împărțirii totalului la `c`; restul este totalul minus `c` ori baza; rata 1 este baza plus restul, ratele 2 până la `c` sunt baza; suma ratelor este exact totalul. Scadența ratei `k` (de la 1) este data de azi (UTC) plus `k - 1` luni calendaristice, păstrând ziua lunii sau, dacă luna țintă nu are ziua respectivă, ultima zi a lunii (31 decembrie plus o lună este 31 ianuarie; plus două luni este 28 februarie 2027). Rata 1 are scadența în ziua comenzii. Un număr `c` se **omite** dacă scadența ultimei rate (șir de forma `AAAA-LL-ZZ`, comparat ca text) este strict după ultima zi de plată. `installment_amount` al opțiunii este rata de bază (fără rest). Disponibilitatea este adevărată dacă a rămas cel puțin o opțiune. Tabelul de la 4.12 e) dă valorile pentru 97555.

**MAG-35.** **Alegerea și anularea.** Numărul ales trebuie să fie un întreg oferit **chiar acum** (un număr din opțiunile MAG-34); altfel `INSTALLMENTS_NOT_AVAILABLE`, „Plata în <n> rate nu este disponibilă pentru acest coș.” (un număr neoferit, de exemplu 9, sau neîntreg, de exemplu 2,5, dă `INSTALLMENTS_NOT_AVAILABLE`; un coș inexistent dă `CART_NOT_FOUND`, unul blocat `CART_LOCKED`; la anulare aceleași două erori de coș). La succes se salvează numărul în coș (`cart.installments_set`) și se întoarce prima rată și graficul. Alegerea „integral” (nul sau 1) șterge numărul din coș (`cart.installments_cleared`, doar dacă era unul); fără număr ales nu se scrie nimic.

**MAG-36.** **Ratele urmăresc coșul.** Dacă după alegere coșul se schimbă (cantitate, cupon), graficul se recalculează din noul total; în vederea coșului, numărul ales apare ca ales doar dacă mai este oferit, altfel pagina arată „Integral, acum”. Dacă din cauza trecerii timpului numărul ales nu mai este oferit, plata este oprită (MAG-41) cu mesajul „Plata în <n> rate nu mai este disponibilă pentru acest coș.” la câmpul `installments`. Ratele unui coș cu cupon sunt tăiate din totalul redus (suma ratelor este mai mică decât fără cupon).

**MAG-37.** **Completarea în timpul prezentării.** Când sesiunea este a proprietarului și o prezentare este în curs (un pas curent în starea prezentării, [36](36-prezentare-ecrane.md)), formularul din coș este completat cu prenumele clientului demo al prezentării (`demoName`) și, dacă coșul nu are e-mail, cu adresa `<prenume fără semne diacritice și cu litere mici>.demo@example.test`. Răspunsurile deja salvate pentru coș au prioritate. În afara unei prezentări câmpurile pornesc goale (sau cu ce s-a salvat).

**Plata**

**MAG-38.** **„Continuă spre plată”, în ordine.** Operația face, **în această ordine și fără să se oprească la prima eroare**: (1) fără cookie sau fără coș deschis: răspunde doar cu „Coșul este gol.” la câmpul `cart` (EN „Your cart is empty.”); (2) salvează e-mailul (erorile la câmpul `email`); (3) citește `installments` din formular, un număr; dacă este întreg și cel puțin 2 alege acea rată, altfel (1, absent, nenumeric) revine la plata integrală; erorile la câmpul `installments`; (4) salvează prenumele și artistul (MAG-39); (5) dacă există oricare eroare, o întoarce pe toate împreună, **fără să scrie consimțământul și fără să treacă la plată** (ce s-a salvat la pașii 2 până la 4 rămâne salvat); (6) scrie consimțământul de marketing (`cart.marketing_consent`, adevărat doar dacă bifa `marketing` este „on”); (7) rulează verificarea de plată (MAG-41) și întoarce erorile ei, dacă are; (8) altfel merge la `/plata-simulata`.

**MAG-39.** **Prenumele și artistul.** Prenumele: textul se curăță (spațiile repetate devin unul, capetele se taie), se ia **primul cuvânt**, din el se păstrează doar literele (inclusiv cu diacritice), semnele de combinare, apostroful `'`, apostroful curbat și cratima, și se taie la cel mult 40 de caractere. Un prenume gol după curățare dă `NAME_REQUIRED`: „Scrie prenumele.” (EN „Type your first name.”) la câmpul `first_name`. Artistul trebuie să fie ales (`ARTIST_REQUIRED`: „Alege artistul tău preferat.”, EN „Choose your favourite artist.”) și să fie un artist care poate fi ales: **doar „andru” (artistul demo)**; „playboi-carti” este în listă dar închis (`ARTIST_NOT_AVAILABLE`: „Artistul acesta nu poate fi ales: așteaptă acordul lui.”, EN „This artist cannot be chosen: their consent is awaited.”). Verificarea întoarce **o singură eroare**: întâi prenumele, apoi artistul; eroarea de prenume se pune la câmpul `first_name`, orice altă eroare a perechii la câmpul `artist`. La succes se scrie înregistrarea `cart_pick` a coșului (4.13), peste una veche.

**MAG-40.** **Marketing.** Consimțământul de marketing este o alegere a cumpărătorului la plată: merge în jurnal (`cart.marketing_consent`), nu în coș. Este opțional; fără bifă se scrie `consent` fals.

**MAG-41.** **Verificarea de plată (înaintea butonului „Plătește”).** Pentru coșul cookie-ului, în ordine: nu există coș deschis sau nu are linii: `EMPTY_CART` („Coșul este gol.”) și atât; nu are e-mail: `EMAIL_REQUIRED` („Adaugă o adresă de e-mail înainte de plată.”) și atât; apoi, adunate: pentru fiecare linie, produs dispărut sau fără preț: `NOT_PURCHASABLE` („<nume sau sku> nu se poate cumpăra.”), cantitate peste stoc: `OUT_OF_STOCK`; cuponul din coș care nu mai poate fi folosit (`COUPON_EXPIRED` sau `COUPON_EXHAUSTED`); rata aleasă care nu mai este oferită: `INSTALLMENTS_NOT_AVAILABLE` („Plata în <n> rate nu mai este disponibilă pentru acest coș.”). Fără nicio eroare întoarce id-ul coșului.

**MAG-42.** **„Plătește (simulat)”.** Pași, în ordine: (1) dacă coșul cookie-ului este deja o comandă (`order_number` setat), merge direct la `/comanda/<număr>` (a doua apăsare nu face nimic nou); (2) rulează MAG-41 (erorile se întorc mapate, MAG-68); (3) rulează poarta lansării, dacă o lansare este activă ([23](23-lansare-anti-frauda.md), cu codul din câmpul `verification_code`): erorile ei (`QUEUE_REQUIRED`, `VERIFICATION_REQUIRED`, `SLOW_QUEUE` sau codul greșit) opresc plata și se arată conform 3.3; la un refuz pagina se reîmprospătează ca să arate codul simulat și anunțul de coadă; (4) plasează comanda (MAG-43 și următoarele); (5) pentru **primul bilet** al comenzii (în ordinea emiterii) înregistrează alegerea artistului din coș (prenumele și artistul, limba paginii) cu operația biletului din [35](35-mesaj-artist.md); dacă comanda nu are bilet (doar cazare) sau alegerea nu este acceptată, comanda rămâne în picioare și nu se face nimic mai departe; (6) cere clipul cumpărătorului ([35](35-mesaj-artist.md)), cu identitatea de client a cumpărătorului acelui bilet (sau a organizatorului dacă el este cel care cumpără); orice refuz sau eroare a serviciului de clipuri **nu anulează niciodată cumpărarea**; (7) merge la `/comanda/<număr codificat>`.

**MAG-43.** **Plasarea comenzii: verificări, în ordine.** (1) Coș inexistent: `CART_NOT_FOUND`. (2) Dacă coșul are deja `order_number` și comanda există, întoarce **aceeași comandă** fără să schimbe nimic (idempotent: stocul, biletele, jurnalul și numărul comenzilor rămân neschimbate; adresa de redirecționare este aceeași). (3) Coș fără linii: `EMPTY_CART`. (4) Fără e-mail: `EMAIL_REQUIRED`. (5) Se adună, pentru fiecare linie: produs dispărut `PRODUCT_NOT_FOUND` („Produsul <sku> nu mai există.”), fără preț `NOT_PURCHASABLE`, cantitate peste stoc `OUT_OF_STOCK`; plus cuponul care nu mai este valabil (`COUPON_EXPIRED` sau `COUPON_EXHAUSTED`, MAG-28 și MAG-30, la momentul plasării); dacă lista nu este goală, se întoarce și **nu se schimbă nimic** (coșul rămâne deschis, stocul intact, nicio comandă). (6) Dacă coșul are rate alese, graficul se recalculează acum și numărul ales trebuie să fie încă oferit; altfel `INSTALLMENTS_NOT_AVAILABLE` („Plata în <n> rate nu mai este disponibilă pentru acest coș.”) și nu se schimbă nimic.

**MAG-44.** **Numărul comenzii.** `SCN-` urmat de numărul comenzilor existente plus 1, scris cu 6 cifre și zerouri în față (`SCN-000001`, `SCN-000009`, `SCN-000123`). Adresa de redirecționare după plasare este `/plata-simulata?order=<număr>`.

**MAG-45.** **Totalurile înghețate.** Comanda păstrează o copie a liniilor coșului și totalurile calculate la plasare (MAG-24). Ele nu se mai recalculează niciodată (veniturile din [17](17-venituri-parteneri-raport.md) citesc `grand_total` din comenzi: suma lor este totalul vânzărilor de bilete). Coșul devine blocat și își primește `order_number`.

**MAG-46.** **Stocul.** La plasare, stocul fiecărui produs scade cu cantitatea comandată (GA: 500 minus 3 dă 497; Camping Pass: 479 minus 2 dă 477). O a doua plasare a aceluiași coș nu scade din nou. O comandă care ar depăși stocul se refuză întreagă (MAG-43 pasul 5): GA la 497 de bucăți rămase refuză 500.

**MAG-47.** **Biletele.** Pentru fiecare produs din comandă cu grupul `tickets`, se emite câte un bilet pe bucată comandată (3 × GA dau 3 bilete cu coduri de bare diferite). Produsele de cazare **nu** emit bilete. Câmpurile biletului sunt în 4.5; `barcode` are 16 caractere hexazecimale mari, aleatoare; `entity_id` crește cu 1 față de numărul biletelor existente. Pentru fiecare bilet se scrie `ticket.issued`.

**MAG-48.** **Termenele biletului.** `checkin_deadline` și `personalize_deadline` sunt data de început a accesului produsului minus **30 de zile** (2027-07-07 dă 2027-06-07; 2027-07-08 dă 2027-06-08), ca zi `AAAA-LL-ZZ` în UTC; nule dacă produsul nu are acces sau data nu poate fi citită. Taxa de check-in este 7500 bani (75 de lei) la fiecare bilet.

**MAG-49.** **Upgrade-urile biletului.** `available_upgrades` conține, în ordinea lui `sort_order`, fiecare produs `tickets` care: este altul decât produsul biletului; este în același magazin; are aceeași dată de început a accesului; are preț nenul și **strict mai mare**. Pentru fiecare: `to_mapping` (sku), `to_product_name` (numele complet), `upgrade_price` = diferența de preț plus taxa de upgrade aplicată diferenței: procentul este `fee_amount` al produsului `TICKET-UPGRADE` dacă acela este de tip `percent`, altfel 30; taxa este diferența înmulțită cu procentul și împărțită la 100, rotunjită la ban cu jumătățile în sus. Un produs cu preț nul nu are upgrade-uri. Pentru GA: GC 85020, GAP 7085, VIP 85020, UVIP 155870, UVIP+GC 269230; biletul de o zi nu are niciunul. Upgrade-ul nu se poate cumpăra în acest modul (doar se arată pe bilet, [25](25-bilet-locatie.md)).

**MAG-50.** **Fanul cumpărătorului.** La plasare, cumpărătorul este găsit după e-mail (comparat cu litere mici) sau creat (`id` de forma `fan:<uuid>`, `display_name` partea dinaintea lui „@”, restul câmpurilor nule/0, `synthetic` adevărat). După emiterea biletelor, lista `ticket_barcodes` a fanului devine reuniunea (fără dubluri) a codurilor vechi și noi. Comparațiile de e-mail sunt fără deosebire de litere mari/mici: `ANA@example.test` găsește biletele lui `ana@example.test`.

**MAG-51.** **Planul de rate la plasare.** Dacă s-a ales plata în rate, se creează planul din 4.6 din graficul recalculat la momentul plasării: `plan_id` `PLAN-<număr comandă>`, `total_amount` egal cu totalul comenzii, `installments_count` egal cu numărul ales, `paid_count` 1, `status` `active`, rata 1 plătită (cu `paid_at` = momentul comenzii), celelalte `due`; suma ratelor este egală cu totalul comenzii. Se scrie `installment.plan_created`. O comandă plătită integral nu are plan.

**MAG-52.** **Atribuirea.** Dacă coșul purta atribuire (a intrat prin linkul urmărit al unui clip, [33](33-bucla.md)) și clipul încă contează (nu a fost oprit între timp), comanda o preia; altfel comanda nu are atribuire. Pagina comenzii arată rândul „via clip” doar dacă are atribuire și clipul există.

**MAG-53.** **Jurnalul.** La plasare se scrie `order.placed` (cu `total` și, dacă există cupon, `coupon` și `discount`), apoi `ticket.issued` pentru fiecare bilet; formele sunt în 4.13. O adăugare refuzată, un cod refuzat sau o plasare refuzată nu scriu nimic.

**Pagini, acces, trecere**

**MAG-54.** **Cine vede o comandă.** Pagina `/comanda/<număr>` se arată proprietarului pentru orice comandă, organizatorului (regula paginii îi permite, dar poarta nu îl lasă să ajungă la ea, vezi 2) și clientului **numai dacă** e-mailul comenzii, cu litere mici, este egal cu e-mailul cumpărătorului din sesiunea de client; oricui altcuiva (inclusiv unui client al altui cumpărător, fără sesiune de cumpărător sau pentru o comandă care nu există) pagina îi arată „Pagina nu există”, la fel ca pentru o comandă inexistentă. Verificarea se face înainte de a citi comanda.

**MAG-55.** **Sumele din liniile comenzii.** Liniile din pagina comenzii (și din `/plata-simulata`) arată numele produsului din magazie și **prețul curent** înmulțit cu cantitatea; totalurile (subtotal, reducere, taxă, total) sunt cele înghețate în comandă (MAG-45). Dacă un produs dispare, linia arată sku-ul și suma 0.

**MAG-56.** **Pagina `/plata-simulata`.** Arată rezumatul coșului deschis doar dacă acesta are linii și e-mail; altfel cazurile din 3.3. Parametrul `order` este luat în seamă doar dacă este text (nu listă) și dacă este o comandă existentă; altfel este ignorat.

**MAG-57.** **Plata unei rate de pe bilet.** Operația „Plătește rata” a paginii biletului ([25](25-bilet-locatie.md)) este a domeniului acestui modul. Pas cu pas: (1) doar proprietarul sau sesiunea de client a cumpărătorului acelui bilet (e-mailul din sesiune egal cu `customer_email` al biletului, fără deosebire de litere) au voie; oricine altcineva (alt cumpărător, organizator, client fără cumpărător, fără sesiune) primește `NEAUTORIZAT` („Rolul tău nu are voie să facă asta.”), iar planul și jurnalul rămân neschimbate; (2) planul se află din biletul dat (nu dintr-un id trimis de pagină): dacă biletul nu există sau comanda lui nu are plan, `PLAN_NOT_FOUND` („Comanda aceasta nu este plătită în rate.”); (3) planul trebuie să fie `active` (și să aibă o rată neplătită), altfel `PLAN_NOT_ACTIVE` („Planul de rate nu mai are rate de plătit.”); (4) prima rată neplătită (în ordinea numerelor) devine `paid`, cu `paid_at` = momentul plății, `paid_count` crește cu 1, iar când `paid_count` atinge `installments_count` planul devine `completed`; se scrie `installment.paid` cu `installment` = numărul ratei și `simulated` adevărat; (5) se întoarce planul citit la acel moment (MAG-58). Nu se încasează nimic și **nu există penalizare de întârziere**: o rată întârziată se plătește ca oricare alta. Pentru un plan cu id necunoscut (apel direct la domeniu) răspunsul este `PLAN_NOT_FOUND` cu textul „Planul <id> nu există.”.

**MAG-58.** **Rata „restantă”.** La citire, o rată cu starea `due` a cărei scadență (`AAAA-LL-ZZ`) este **strict înaintea** zilei curente (UTC) apare ca `overdue`; starea `overdue` nu se stochează. Rata plătită rămâne `paid`. Pentru un plan de 4 rate al unei comenzi din 2026-11-10, citit la 2027-01-01 stările sunt `paid`, `overdue`, `due`, `due`; citit la 2027-03-01 pentru un plan de 3 rate, următoarea rată este `overdue`. „Planurile unui client” se listează după e-mail (fără deosebire de litere), sortate după `plan_id`. Suma plătită și suma rămasă a unui plan se calculează din rate și dau mereu împreună totalul planului. Următoarea rată este prima care nu este `paid` (sau nimic când planul este complet).

**MAG-59.** **Cumpărătorul demo.** Vezi 4.9. „Cumpără biletul” cumpără un singur produs, `PROGRAM_TEST_BILET_ZI_0708`, cantitate 1, prin **aceleași funcții** ca magazinul: coș nou, adăugare, e-mail al cumpărătorului generat, plasare; apoi completează profilul fanului cu numele de afișare (și orașul, dacă este dat). Fără produs: eroare `NO_DAY_TICKET`, „Biletul de o zi nu există. Cere să se pornească de la zero.” Produs necunoscut: `NO_TICKET_PRODUCT`, „Produsul <sku> nu există.” Comanda plasată dar biletul negăsit: `NO_TICKET`, „Comanda a fost plasată, dar biletul nu a apărut.” Cumpărarea verifică stocul ca orice comandă (MAG-43), dar **poarta lansării nu se aplică** pe `/demo/client`.

**MAG-60.** **O singură cumpărare pe vizitator.** În `/demo/client`, un vizitator a cărui sesiune de client are deja un bilet al produsului de o zi nu cumpără al doilea: alegerea artistului se înregistrează pe biletul existent (fără a mai genera un cumpărător) și vizitatorul ajunge la el. Fără sesiune de cumpărător (proprietar, sau client fără cumpărător), se cumpără un bilet nou.

**MAG-61.** **Cumpărarea demo, pas cu pas.** (1) Sesiunea trebuie să fie a proprietarului sau a clientului, altfel eroarea „Rolul tău nu are voie să facă asta.” (2) Artistul trebuie să fie ales și selectabil (MAG-39): altfel eroarea „Alege artistul tău preferat.” sau „Artistul acesta nu poate fi ales: așteaptă acordul lui.” în limba cererii, **înainte de orice cumpărare**. (3) Se cumpără sau se refolosește biletul (MAG-60); alegerea artistului se salvează cu biletul; eroarea domeniului (MAG-59) se întoarce ca text. (4) Se cere clipul cumpărătorului ([35](35-mesaj-artist.md)); un refuz nu anulează cumpărarea. (5) Dacă sesiunea era de rol și există secretul de sesiune, se scrie o nouă sesiune de client pentru cumpărătorul acestui bilet (4.11); proprietarul rămâne proprietar. (6) Merge la `/bilet/<cod>`.

**MAG-62.** **`/bilete` și `/demo/bilet`.** Doar proprietarul le deschide (poarta dă 403 pe `/bilete` oricărei alte sesiuni; `/demo/bilet` dă 404). Comenzile se listează sortate crescător după `placed_at`; cumpărătorul este fanul cu acel e-mail. `/demo/bilet` redirecționează cu 303 și `no-store` la biletul lui Ioana, sau la primul bilet, sau la `/bilete`.

**MAG-63.** **Trecerea de la platformă (butonul din pagina comenzii).** Textul și detaliile sunt în 5.8; regulile jetonului în [01](01-poarta-roluri-qr.md) 4.6 și 5.5.

**MAG-64.** **Brățara demo.** Vezi 4.10: tranzacțiile sunt fixe pentru `DEMO-0001`, goale pentru orice altă serie, copiate la fiecare citire.

**Limbă, format, accesibilitate**

**MAG-65.** **Formatul sumelor.** O sumă se scrie în lei: partea întreagă (fără separator de mii), apoi, dacă centimele nu sunt 0, virgula și două cifre, apoi spațiul și „RON”; centimele 0 se omit („75 RON”, „70,85 RON”, „1529,55 RON”). În limba engleză virgula devine punct („70.85 RON”). Reducerea se scrie cu un „-” în față, în afara sumei („-262,67 RON”).

**MAG-66.** **Formatul datelor.** O dată `AAAA-LL-ZZ` se scrie „<zi fără zero în față> <luna> <an>”: în română cu lunile ianuarie, februarie, martie, aprilie, mai, iunie, iulie, august, septembrie, octombrie, noiembrie, decembrie; în engleză January până la December. Ce nu are forma `AAAA-LL-ZZ` se afișează neschimbat. Data unei comenzi este ziua din `placed_at`.

**MAG-67.** **Limba mesajelor de domeniu.** Domeniul scrie mesajele de eroare în română, o singură dată. În engleză paginile le traduc după tabelul din 5.9; un mesaj necunoscut tabelului rămâne în română. Mesajele mai multor erori ale aceluiași câmp se lipesc cu un spațiu și se traduc propoziție cu propoziție.

**MAG-68.** **Erorile lângă câmp.** Fiecare cod de eroare are un câmp (tabelul din 5.9); o eroare fără câmp merge la `cart` (vârful paginii). Pentru liniile coșului, câmpul este `line:<uid>`; pentru o adăugare din catalog, `product:<sku>`. Un câmp primește toate mesajele lui, lipite.

**MAG-69.** **Focus și anunțuri.** Un mesaj de eroare are `role="alert"` și este citit când apare. Erorile fără câmp spre care să meargă tastatura (linia coșului, „Plătește”, eroarea generală) își iau focusul și se aduc în mijlocul ecranului; un cod de cupon refuzat readuce focusul în câmpul codului; prenumele refuzat primește focusul, altfel e-mailul. Animația de derulare se oprește când utilizatorul a cerut mișcare redusă.

**MAG-70.** **Etichete.** Comenzile, biletele și coșurile sunt marcate sintetice; cumpărătorii generați de aplicație au adrese pe `example.test`; insigna „Date de test” apare pe `/cos`, `/plata-simulata`, `/comanda`, `/bilete`. Nicio pagină nu cere și nu arată un număr de card.

**MAG-71.** **Legăturile antetului.** Antetul arată fiecărei sesiuni numai legături pe care poarta ei le deschide (3.0); proprietarul are „Contul meu de bilete” spre `/bilete`, clientul spre ultimul lui bilet sau `/demo/client`. Meniul „Organizator” nu deschide nicio ușă pe care poarta nu o deschide: fiecare rol primește doar o pagină a lui sau formularul de parolă.

**MAG-72.** **Telefon.** La 390 px lățime niciuna dintre paginile modulului nu are derulare orizontală (inclusiv `/magazin` cu bara de jos, `/cos`, `/plata-simulata`, `/comanda`, `/demo/client`). Sub 960 px rezumatul comenzii este bara de jos; sub 768 px bara de plată din coș este fixă jos cu totalul; sub 480 px cardul are o coloană.

**MAG-73.** **Date inventate sau publice.** Catalogul demo, cuponele și numele cumpărătorilor sunt date inventate sau citite public pe 26.11.2026; nicio parte nu reproduce material al organizatorilor în afara textelor din catalog. Sigla din antet este un desen al proiectului.

**MAG-74.** **Un singur cod pe cumpărare.** O comandă poartă cel mult un cupon (`coupon_code`); la comenzile fără cupon câmpul lipsește (nu este nul). `coupon_owner` este nul fără cupon.

**MAG-75.** **Cursul datelor în același timp.** Cererile se execută una după alta în magazie ([02](02-magazie-date.md)); doi cumpărători simultani primesc numere de comandă și cumpărători demo diferite, iar stocul nu poate fi vândut de două ori.

### 5.2 Operațiile magazinului, pas cu pas

Toate operațiile primesc limba cererii (RO sau EN, din [03](03-cadru-limba-tur.md)) și întorc o **stare**: `errors`, o hartă de la câmp la mesaj (în limba cererii, MAG-67), goală la succes. Câmpurile posibile sunt `email`, `coupon`, `installments`, `first_name`, `artist`, `line:<uid>`, `product:<sku>`, `queue`, `verification`, `slow` și `cart`. După fiecare operație care schimbă ceva, paginile magazinului se reîmprospătează (coșul din antet, rezumatul, cardurile). Nu există coduri HTTP de eroare pentru aceste operații: un refuz este un răspuns obișnuit cu `errors` nevid. Se execută una după alta (MAG-75).

#### 5.2.1 „Adaugă în coș” (butonul „+” al unui card)

Intrare: `sku` (legat de buton), cantitatea este mereu 1; contextul cumpărătorului (cookie-urile sălii de așteptare, [23](23-lansare-anti-frauda.md)); atribuirea din cookie-ul linkului urmărit ([33](33-bucla.md)). Pași: (1) dacă o lansare este activă, se cere o admitere valabilă a sălii de așteptare; fără ea, `QUEUE_REQUIRED` (câmpul `queue`; mesaj „Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul.”, EN „A launch is under way. Go to the waiting room first and come back when it is your turn.”), nimic nu se schimbă; fără lansare activă pasul nu face nimic; (2) se ia coșul deschis al cookie-ului sau se creează unul (MAG-17); (3) adăugarea cu validările MAG-18 și MAG-19; la eroare se întoarce `product:<sku>` cu mesajul (de exemplu `OUT_OF_STOCK` cu „Stoc insuficient pentru <numele complet al produsului>.”); coșul nou creat în pasul 2 rămâne creat chiar dacă adăugarea eșuează; (4) dacă este prima adăugare după un link urmărit, coșul primește atribuirea clipului, o singură dată, doar pentru un clip care încă contează ([33](33-bucla.md)); (5) se scrie cookie-ul `scena_cart` (4.11); (6) reîmprospătare. Ieșire: `errors` gol sau o eroare la `product:<sku>` sau `cart`.

#### 5.2.2 „Schimbă cantitatea” („+” și „−” din coș)

Intrare: `uid` (legat de buton), cantitatea nouă (cantitatea curentă plus sau minus 1, legată de buton). Pași: (1) fără cookie: `cart` = „Nu ai niciun coș.” (EN „You have no cart.”); (2) cantitate sub 1: se șterge linia (5.2.3); altfel se schimbă cantitatea (MAG-20); (3) eroare la `line:<uid>`; (4) reîmprospătare. „+” este dezactivat când cantitatea a atins stocul produsului, dar serverul verifică oricum (`OUT_OF_STOCK`).

#### 5.2.3 „Șterge”

Intrare: `uid`. Fără cookie: `cart` = „Nu ai niciun coș.”. Altfel se șterge linia (MAG-21); linia inexistentă dă `ITEM_NOT_FOUND` la `line:<uid>`.

#### 5.2.4 „Aplică” (cupon)

Intrare: câmpul `code`. Pași: fără cookie: `cart` = „Nu ai niciun coș.”; codul tăiat de spații este gol: `coupon` = „Scrie un cod.” (EN „Enter a code.”); altfel aplicarea din MAG-26 până la MAG-32; erorile merg la `coupon` (cele de coș, `CART_NOT_FOUND` și `CART_LOCKED`, la `cart`). Succes: coșul poartă codul; pagina arată „Cupon aplicat: <cod>. Reducerea e scăzută din total.” și rândul „Reducere cupon <cod>”.

#### 5.2.5 „Continuă spre plată”

Intrare: câmpurile formularului `first_name`, `artist`, `email`, `installments` (valoare numerică, 1 pentru integral), `marketing` („on” când bifat). Pași și ordine: MAG-38. Ieșire: la succes redirecționare spre `/plata-simulata` (starea nu se întoarce); la eroare, `errors` cu toate câmpurile refuzate.

#### 5.2.6 „Plătește (simulat)”

Intrare: câmpul `verification_code` (doar când pagina arată pasul de verificare). Pași: MAG-42. Ieșire: la succes redirecționare spre `/comanda/<număr>`; la eroare `errors`.

#### 5.2.7 „Cumpără biletul (plată simulată)” (`/demo/client`)

Intrare: câmpul `artist`. Ieșire: la succes redirecționare spre `/bilet/<cod>`; la eroare un singur text (nu o hartă): `error`. Pași: MAG-61.

#### 5.2.8 Citirile paginilor

Paginile sunt citiri curate (nu scriu nimic): `/magazin`, `/cos`, `/plata-simulata`, `/comanda/<număr>`, `/bilete`, `/demo/client`; plus rutele `/demo/bilet` (GET, 3.7) și, pentru trecere, `POST /intra/platforma` ([01](01-poarta-roluri-qr.md) 5.5). Acest modul nu are alte rute `/api`; clienții externi citesc coșul prin interogările din [02](02-magazie-date.md) (de exemplu `eps_cart`).

### 5.3 Algoritmul ratelor, pas cu pas

Intrare: coșul și momentul „acum”. (1) Coș fără linii: nu se oferă nimic. (2) Pentru fiecare linie: dacă produsul lipsește, nu permite rate sau nu are un maxim nenul, nu se oferă nimic; altfel maximul coșului este minimul dintre maximele produselor; ultima zi de plată este minimul dintre datele produselor care au una (nule ignorate). (3) Maxim sub 2: nu se oferă nimic. (4) `total` = totalul coșului cu reducere și taxă de rezervare (MAG-24). (5) Pentru `c` de la 2 la maxim: `baza` = partea întreagă din `total / c`; `restul` = `total` minus `c * baza`; lista scadențelor: pentru `k` de la 0 la `c - 1`, ziua de azi (UTC) plus `k` luni (MAG-34); suma ratei `k + 1` este `baza` plus `restul` pentru `k = 0`, `baza` altfel; dacă există ultimă zi de plată și ultima scadență este strict după ea (comparare de șiruri `AAAA-LL-ZZ`), `c` se omite; altfel se adaugă opțiunea (`count` = `c`, `installment_amount` = `baza`, graficul). (6) Rezultat: `available` (cel puțin o opțiune), `max_installments` (maximul de la pasul 2, chiar dacă unele opțiuni au fost omise; 0 când nu se oferă nimic), `options` în ordinea crescătoare a lui `c`.

Exemplu complet pentru `total` 97555 și `c` 4 la 2026-11-01: baza 24388, restul 3, ratele 24391, 24388, 24388, 24388 (suma 97555), scadențele 2026-11-01, 2026-12-01, 2027-01-01, 2027-02-01. Rata 1 se plătește la comandă; „Rata <k>: <data>” din pagină folosește aceste date.

### 5.4 Algoritmul cuponului, pas cu pas

Aplicarea unui cod pe un coș (în ordine): coș lipsă (`CART_NOT_FOUND`); coș blocat (`CART_LOCKED`); `cod` = textul tăiat și cu litere mari; proprietarul = valoarea din `coupons` sau, dacă lipsește și există definiție, `promo:demo`; fără proprietar: `COUPON_NOT_FOUND` cu textul „Codul <textul scris de vizitator, tăiat> nu există.” (atenție: textul scris, nu cel cu litere mari); `problema` = dacă codul nu are definiție, niciuna; altfel `COUPON_EXPIRED` dacă ziua UTC de azi este strict după ultima zi, altfel `COUPON_EXHAUSTED` dacă limita nu este nulă și numărul comenzilor cu acest cod este cel puțin limita; dacă există `problema`, se întoarce; dacă coșul poartă deja exact acest cod, se întoarce coșul neschimbat (fără jurnal); altfel coșul primește lista cu un singur element, codul, și se scrie `cart.coupon_applied` cu `code` și `owner`.

### 5.5 Plasarea comenzii, pe scurt (pașii MAG-43 până la MAG-53)

1) Verificări (MAG-43). 2) `cumpărător` = fanul cu e-mailul coșului sau unul nou (MAG-50). 3) Numărul comenzii (MAG-44). 4) Comanda: `order_number`, `cart_id`, `email`, copia liniilor, totalurile coșului (MAG-24), `coupon_owner`, `coupon_code` doar dacă există, `placed_at` = momentul cererii, `synthetic`, atribuire dacă există (MAG-52). 5) Coșul se salvează cu `locked` adevărat și `order_number`. 6) Dacă sunt rate: planul (MAG-51). 7) Se scrie `order.placed`. 8) Pentru fiecare linie: stocul produsului scade; dacă produsul este `tickets`, se emit biletele (MAG-47 până la MAG-49) și se scrie `ticket.issued` pentru fiecare. 9) Lista de bilete a fanului se actualizează (MAG-50). 10) Se întoarce comanda și adresa `/plata-simulata?order=<număr>`. Ordinea liniilor: cea a coșului; ordinea biletelor: linie cu linie, bucată cu bucată.

### 5.6 Plata unei rate de pe bilet (cum o vede pagina biletului)

Interfața („Plătește rata”, sumele „Plătit” și „Rămas de plătit”, „Rata <k> este plătită (simulat)”, dispariția butonului la ultima rată, mesajele) aparține [25](25-bilet-locatie.md). Datele pe care le dă acest modul: planul comenzii biletului cu ratele lui (stările `paid`, `due`, `overdue` la citire), calculele sunt: **plătit** = suma ratelor `paid`, **rămas** = totalul planului minus plătit (împreună dau mereu totalul planului), **următoarea rată** = prima rată neplătită sau nimic. Operația este MAG-57. Un plan complet (`completed`) dă `PLAN_NOT_ACTIVE` la o nouă plată și `paid_count` rămâne `installments_count`.

### 5.7 Generatorul cumpărătorului demo, pas cu pas

(1) `n` = valoarea contorului `demo_clients` plus 1; contorul se salvează cu `n`. (2) Prenumele, numele și adresa din 4.9. (3) Se creează un coș nou, se adaugă 1 bucată din produs, se salvează e-mailul generat (cu litere mici, deci neschimbat). (4) Se plasează comanda (MAG-43 și următoarele); o eroare a oricărui pas se întoarce ca text, contorul rămânând crescut. (5) Se completează profilul fanului: `display_name` = „<prenume> <nume>”, orașul numai dacă este dat. (6) Se caută biletul cumpărătorului cu `mapping_name` egal cu sku-ul; lipsa lui dă `NO_TICKET`. (7) Se întoarce cumpărătorul, codul de bare și numărul comenzii. „Cine va fi următorul cumpărător” se poate citi fără a-l crea (pentru ecrane de prezentare), din contor plus 1, fără a schimba contorul.

### 5.8 Trecerea de la platformă (cardul din pagina comenzii)

Cardul (`data-testid="handoff"`) arată insigna „Stand-in de demo” (EN „Demo stand-in”), butonul „Intră în Cue Drop din contul platformei (simulat)” (EN „Enter Cue Drop from the platform account (simulated)”; `data-testid="handoff-button"`; în curs și după succes „Se trece în Cue Drop…”, EN „Handing over to Cue Drop…”, dezactivat), eroarea (`role="alert"`, `data-testid="handoff-error"`) și nota „Simulat: aici magazinul stand-in semnează trecerea, cum ar face platforma voastră. Linkul ține un minut și merge o singură dată. Cue Drop nu primește nicio parolă.” (EN „Simulated: here the stand-in shop signs the hand-off, as your platform would. The link lasts one minute and works once. Cue Drop receives no password.”). Operația, în ordine:

1. Cheia emitentului `demo-platform` din variabila de mediu `SCENA_ISSUER_KEYS` (un obiect JSON de la nume de emitent la cheie, cel puțin 32 de caractere): dacă lipsește, eroarea „Trecerea nu este pornită pe acest server: lipsește cheia emitentului (SCENA_ISSUER_KEYS).” (EN „The hand-off is not switched on on this server: the issuer key (SCENA_ISSUER_KEYS) is missing.”) și nu se semnează nimic.
2. Comanda trebuie să existe: altfel „Comanda aceasta nu există.” (EN „This order does not exist.”).
3. Doar proprietarul sau sesiunea de client a cumpărătorului acelei comenzi (e-mailul din sesiune egal cu e-mailul comenzii, fără deosebire de litere) pot cere trecerea: altfel „Comanda aceasta nu este a sesiunii tale.” (EN „This order does not belong to your session.”).
4. Se semnează un jeton ([01](01-poarta-roluri-qr.md) 4.6) cu emitentul `demo-platform`, cu `sub` = **amprenta SHA-256 în hexazecimal cu litere mici (64 de caractere) a textului „scena-stand-in|” urmat de e-mailul comenzii tăiat de spații și cu litere mici**, `jti` = un identificator aleator de 32 de caractere (uuid fără liniuțe), `iat` = ora curentă în secunde, valabil un minut. Jetonul nu conține e-mailul.
5. `next` = `/bilet/<cod codificat>` al primului bilet al comenzii, sau `/demo/client` dacă nu are bilete.
6. Răspunsul (jeton și `next`) merge în formularul ascuns `data-testid="handoff-post"` (`method="post"`, `action` `/intra/platforma`, câmpurile ascunse `jeton` și `inapoi`), care se trimite automat; jetonul nu apare niciodată într-o adresă. Efectele (sesiunea de client, refuzurile „Trecerea a expirat”, „a fost folosită deja” etc.) sunt în [01](01-poarta-roluri-qr.md) 5.5 și [22](22-integrare-ingestie.md).

### 5.9 Erorile: câmp, text, limbă

**Câmpul fiecărui cod** (MAG-68):

| Cod | Câmp |
|---|---|
| `BAD_EMAIL`, `EMAIL_REQUIRED` | `email` |
| `COUPON_NOT_FOUND`, `COUPON_EXPIRED`, `COUPON_EXHAUSTED` | `coupon` |
| `QUEUE_REQUIRED` | `queue` |
| `VERIFICATION_REQUIRED` | `verification` |
| `SLOW_QUEUE` | `slow` |
| `INSTALLMENTS_NOT_AVAILABLE` | `installments` |
| `BAD_QUANTITY`, `OUT_OF_STOCK`, `ITEM_NOT_FOUND`, `NOT_PURCHASABLE`, `PRODUCT_NOT_FOUND` | `line:<uid>` dacă operația are un `uid`; altfel `product:<sku>` dacă are un sku; altfel `cart` |
| orice alt cod (`EMPTY_CART`, `CART_NOT_FOUND`, `CART_LOCKED`, alte coduri ale porții lansării) | `cart` |

Mesajele câmpurilor `queue`, `slow` și `verification` se arată ca carduri de notificare (3.0, 3.3), nu în linie; Cardul de notificare: titlul „Intră întâi în sala de așteptare” (EN „Go to the waiting room first”) cu mesajul și butonul „Mergi la sala de așteptare” (EN „Go to the waiting room”) spre `/lansare`, pentru `queue`; titlul „Comanda ta e în coada de verificare” (EN „Your order is in the review queue”), textul „Când sunt mulți cumpărători deodată, verificăm unele comenzi mai atent. N-ai greșit nimic și coșul tău rămâne păstrat. Vezi în sala de așteptare când îți vine rândul.” (EN „When many shoppers arrive at once, we look at some orders more closely. You did nothing wrong and your cart is kept. See in the waiting room when it is your turn.”) și butonul „Vezi locul tău” (EN „See your place”) spre `/lansare`, pentru `slow`; `verification` nu are card (pasul de verificare este vizibil în formular).

**Mesajele domeniului (română) și traducerea lor engleză** (MAG-67; „<…>” este locul unui nume sau al unui număr, păstrat la traducere):

| Română | English |
|---|---|
| Coșul a fost deja plasat ca fiind comandă. | This cart has already been placed as an order. |
| Cantitatea trebuie să fie un număr întreg pozitiv. | The quantity must be a positive whole number. |
| Linia din coș nu există. | That line is not in the cart. |
| Adresa de e-mail nu este validă. | That email address is not valid. |
| Coșul este gol. | Your cart is empty. |
| Nu ai niciun coș. | You have no cart. |
| Adaugă o adresă de e-mail înainte de plată. | Add an email address before paying. |
| Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul. | A launch is under way. Go to the waiting room first and come back when it is your turn. |
| Mai avem nevoie de un pas de verificare. Introdu codul de 6 cifre din pagina de plată. | We need one more verification step. Enter the 6-digit code from the payment page. |
| Comanda ta e în coada de verificare. Nu trebuie să faci nimic acum: te lăsăm să mergi mai departe imediat ce îți vine rândul. | Your order is in the review queue. You do not need to do anything now: we let you through as soon as it is your turn. |
| Coșul acesta nu are de făcut un pas de verificare. | This cart has no verification step to do. |
| Codul nu este cel afișat în pagină. Încearcă din nou. | The code is not the one shown on the page. Try again. |
| Planul de rate nu mai are rate de plătit. | The instalment plan has no instalments left to pay. |
| Comanda aceasta nu este plătită în rate. | This order is not paid in instalments. |
| Coșul <id> nu există. | Cart <id> does not exist. |
| Produsul <sku> nu există. | Product <sku> does not exist. |
| Produsul <sku> nu mai există. | Product <sku> no longer exists. |
| <nume> nu se poate cumpăra. | <name> cannot be bought. |
| Stoc insuficient pentru <nume>. | Not enough stock for <name>. |
| Codul <cod> nu există. | The code <code> does not exist. |
| Codul <cod> a expirat. | The code <code> has expired. |
| Codul <cod> a fost folosit de prea multe ori. | The code <code> has already been used the most times it allows. |
| Plata în <n> rate nu mai este disponibilă pentru acest coș. | Paying in <n> instalments is no longer available for this cart. |
| Plata în <n> rate nu este disponibilă pentru acest coș. | Paying in <n> instalments is not available for this cart. |
| Rolul tău nu are voie să facă asta. | Your role is not allowed to do this. (în acest modul, „Plătește rata” și „Cumpără biletul”) |

Mesajele paginii (nu ale domeniului): „Nu ai niciun coș.” / „You have no cart.”, „Coșul este gol.” / „Your cart is empty.”, „Scrie un cod.” / „Enter a code.”, „Scrie prenumele.” / „Type your first name.”, „Alege artistul tău preferat.” / „Choose your favourite artist.”, „Artistul acesta nu poate fi ales: așteaptă acordul lui.” / „This artist cannot be chosen: their consent is awaited.”. Pe `/demo/client` mesajul „Rolul tău nu are voie să facă asta.” se arată neschimbat, în română, în ambele limbi (acolo nu se traduce).

### 5.10 Formatele (sume, date, numere)

Formulele sunt MAG-65 și MAG-66. Exemple de verificare: 7500 bani este „75 RON”; 7085 este „70,85 RON” (EN „70.85 RON”); 87555 este „875,55 RON”; 152955 este „1529,55 RON”; 0 este „0 RON”; 5 bani este „0,05 RON”. Numerele din sumele pe card folosesc cifre tabulare (aliniere pe verticală). Scadențele din grafic: „Rata 2: 1 decembrie 2026” (RO) și „Instalment 2: 1 December 2026” (EN).

### 5.11 Cine poate deschide ce (rezumat executabil)

| Cale | Fără sesiune | Proprietar | Client | Organizator, artist, echipă, marketing, post |
|---|---|---|---|---|
| `/magazin`, `/cos`, `/plata-simulata` | redirect la `/parola?inapoi=...` | da | da | 403 |
| `/comanda/<număr>` | redirect | da, orice comandă | da, doar a cumpărătorului din sesiune (altfel pagina „Pagina nu există”) | 403 |
| `/demo/client` | redirect | da | da | 403 |
| `/bilete` | redirect | da | 403 | 403 |
| `/demo/bilet` | redirect | 303 spre bilet | 404 | 403 |
| Căi cu puncte de directoare (`/magazin/%2e%2e/consola`, `/magazin/..%2fconsola`) | | | refuz | refuz |

Poarta și matricea completă sunt în [01](01-poarta-roluri-qr.md); regula paginii de comandă este MAG-54. Calea unui magazin este una dintre cele patru din 3.0; `/bilete` nu este.

### 5.12 Rutele modulului (rezumat)

| Metodă și cale | Cine | Intrare | Ieșire |
|---|---|---|---|
| GET `/magazin` (`?magazin=<cod>`) | proprietar, client | cookie `scena_cart` | pagina 3.1 |
| GET `/cos` | proprietar, client | cookie | pagina 3.2 |
| GET `/plata-simulata` (`?order=<număr>`) | proprietar, client | cookie, parametrul | pagina 3.3 |
| GET `/comanda/<număr>` | proprietar, client al cumpărătorului | numărul în cale (codificat) | pagina 3.4 sau „Pagina nu există” |
| GET `/bilete` | proprietar | | pagina 3.5 |
| GET `/demo/client` | proprietar, client | | pagina 3.6 |
| GET `/demo/bilet` | proprietar | | 303 la bilet sau `/bilete`; 404 pentru alții |
| Operațiile 5.2.1 până la 5.2.7 și 5.8 | după 2 | formularele paginilor | 5.2 |
### Diagrama fluxului cumpărătorului

```mermaid
flowchart LR
  Q[Sala de așteptare, dacă lansarea e pornită] --> SH[/magazin: catalog/]
  SH --> CART[/cos: produse, cupon, rate/]
  CART --> PAY[/plata-simulata: nimic nu se încasează/]
  PAY --> ORD[Comanda și biletele cu cod de bare]
  ORD --> TK[/bilet/cod: Biletul meu, QR/]
  TK --> GATE[Poarta de acces: scanare și verdict]
  TK --> FR[Frontrow: misiuni și puncte]
```



## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri ale browserului

| Ce | Folosit pentru | Variabile de mediu (doar nume) | Dacă lipsește |
|---|---|---|---|
| Fontul Anton (liberă, OFL) | titlurile mari ale magazinului | niciuna; se descarcă la construire și se servește de aplicație | titlurile cad pe „Arial Narrow”, apoi „Impact”, apoi un font fără serife; nimic nu se oprește |
| Cheia emitentului `demo-platform` | semnarea trecerii de la platformă (5.8) | `SCENA_ISSUER_KEYS` | butonul răspunde cu mesajul „Trecerea nu este pornită…”; nu se semnează nimic; nu există variantă nesemnată |
| Secretul de sesiune | scrierea sesiunii de client după „Cumpără biletul” | `SCENA_SESSION_SECRET` (și `SCENA_PASSWORD` pentru poartă) | fără secret, cumpărarea merge dar sesiunea de client nu se scrie; vizitatorul ajunge oricum la bilet dacă poarta îl lasă |
| Serviciul de clipuri ale artistului | cererea de clip după plată sau după „Cumpără biletul” | numele sunt în [35](35-mesaj-artist.md) și [../06-integrari.md](../06-integrari.md) | un refuz, o cheie lipsă, plafonul zilnic atins sau artistul neaprobat sunt **răspunsuri, nu erori ale cumpărării**; comanda rămâne |
| Sala de așteptare și poarta anti-fraudă | doar în timpul unei lansări | vezi [23](23-lansare-anti-frauda.md) | fără lansare activă, poarta nu spune nimic |
| API-uri ale browserului | `matchMedia` pentru „mișcare redusă” (derularea mesajelor de eroare), `hashchange` pentru filele „5 zile” și „Cazare”, trimiterea automată a unui formular ascuns pentru trecere | | fără ele paginile merg, doar fără animație sau fără sărirea la fragment |

Nu există furnizor de plăți, e-mail, SMS sau serviciu de brățări. Nu se face nicio cerere către servicii externe la afișarea unei pagini a magazinului.

### 6.2 Cazuri limită

| Caz limită | Ce se întâmplă |
|---|---|
| Se apasă de două ori „Plătește (simulat)” (clic dublu, reîncercare) | A doua apăsare găsește coșul deja comandă și duce la aceeași comandă; nu se emit alte bilete, stocul nu mai scade, jurnalul are un singur `order.placed` |
| Coșul cookie-ului este deja o comandă și vizitatorul adaugă încă un bilet | Se creează un coș nou; cookie-ul primește noul id |
| Cookie cu id necunoscut sau dintr-un coș șters | Se tratează ca „niciun coș”; la adăugare se creează unul nou |
| Cantitate 0, negativă, zecimală, NaN sau peste stoc | Refuzată, coșul rămâne neschimbat, nu se scrie nimic în jurnal; peste stoc dă „Stoc insuficient pentru <nume>.” |
| Adăugare în care un element este bun și altul rău | Nu se aplică niciunul |
| Același produs adăugat de mai multe ori | O singură linie cu cantitățile adunate; aceeași linie păstrează `uid`-ul |
| Produs cu stoc 0 (PARTY) | Apare doar în „Indisponibile acum”; dacă totuși se cere adăugarea (apel direct), `OUT_OF_STOCK` |
| Produs fără preț | Nu apare în magazin; la cerere directă `NOT_PURCHASABLE` |
| Doi cumpărători iau ultimul loc | Primul reușește; al doilea primește `OUT_OF_STOCK` la plată, coșul lui rămâne deschis și neschimbat |
| Cuponul expiră sau se epuizează cât timp stă în coș | La „Continuă spre plată” și la plată apare eroarea cuponului la câmpul `coupon`; nu se plasează nicio comandă; coșul rămâne deschis cu cuponul în el (vizitatorul poate aplica alt cod, care îl înlocuiește) |
| Cod scris cu litere mici sau cu spații | Se normalizează (MAG-26) |
| Cod necunoscut | „Codul <cod> nu există.”, coșul neschimbat |
| Cod de urmărire fără definiție | Se acceptă, nu scade nimic |
| Cupon fix mai mare decât subtotalul | Reducerea este limitată la subtotal; taxa de rezervare se plătește oricum |
| Rata aleasă nu mai este oferită (a trecut timpul) | Plata este oprită cu „Plata în <n> rate nu mai este disponibilă pentru acest coș.” la câmpul `installments`; vizitatorul alege alt număr sau plata integrală |
| Coș cu bilet GA și cazare | Nu se oferă rate (cazarea nu are rate) |
| Coș cu cazare la rate alese manual (apel direct) | `INSTALLMENTS_NOT_AVAILABLE` |
| Totalul nu se împarte exact la numărul de rate | Restul merge în prima rată; suma ratelor este exact totalul |
| Scadența cade pe o zi inexistentă în luna țintă | Ultima zi a lunii (31 ianuarie plus o lună dă 28 februarie 2027) |
| Se cere plata fără e-mail | „Adaugă o adresă de e-mail înainte de plată.” la câmpul `email` |
| E-mail fără @ sau cu spații | „Adresa de e-mail nu este validă.” |
| Prenume gol sau doar semne | „Scrie prenumele.” la `first_name` |
| Prenume cu mai multe cuvinte | Se păstrează primul cuvânt, cu litere (și apostrof, cratimă), cel mult 40 de caractere |
| Artist nealeasă sau închis | Mesajul de la 5.9 la câmpul `artist`; eroarea de la „alege artistul” dispare în pagină imediat ce un artist este ales |
| Coș fără bilete (doar cazare) | Comanda se plasează, nu are bilete; pagina comenzii spune „Comanda nu cuprinde bilete, doar cazare.”; nu se înregistrează nicio alegere de artist și nu se cere niciun clip |
| Clipul artistului nu se poate genera | Comanda rămâne; biletul spune cinstit ce s-a întâmplat ([35](35-mesaj-artist.md)) |
| Lansare activă și vizitator fără admitere | Adăugarea și plata dau `QUEUE_REQUIRED` cu cardul „Intră întâi în sala de așteptare”; bannerul din 3.0 apare |
| Comandă cu verificare simulată | Codul de 6 cifre este arătat pe pagină; codul greșit dă „Codul nu este cel afișat în pagină. Încearcă din nou.” |
| `?order=` dă o comandă care nu există sau este o listă | Se ignoră; se arată „Nu ai nimic de plătit” |
| Comandă a altui cumpărător | Pagina „Pagina nu există”, ca la o comandă inexistentă |
| Numărul comenzii cu caractere speciale în adresă | Se decodifică înainte de căutare; se codifică la construirea legăturilor |
| Produsul dispare din magazie după comandă | Linia arată sku-ul și 0; totalurile comenzii rămân cele înghețate |
| Se schimbă prețul unui produs după comandă | Liniile paginii comenzii se schimbă (preț curent), totalurile nu (MAG-55) |
| Nicio comandă nu există | `/bilete` spune „Nu există comenzi de test.” |
| Magazie goală (după „Pornește de la zero” neurmat de semănare) | `/demo/client` spune „Biletul de test nu e disponibil acum.”; `/magazin` este gol (nicio carte) |
| Un plan este complet | „Plătește rata” dă `PLAN_NOT_ACTIVE`; `paid_count` nu depășește numărul de rate |
| Rată întârziată | Apare `overdue` la citire și se plătește normal, fără penalizare |
| Cumpărătorul demo n+1 când lista de prenume se termină | Prenumele revin ciclic din 20 în 20; numele de familie se decalează (4.9) |
| Sesiune de client cu cumpărător care are deja biletul de o zi | `/demo/client` nu creează alt cumpărător; duce la biletul existent |
| Stocul scade sub 25 după vânzări | Insigna de stoc mic apare doar pentru stocuri reale (nesintetice) |
| Două filtre de limbă | Mesajele din domeniu se traduc doar în EN; în RO rămân cum sunt |

### 6.3 Precizări (au prioritate față de secțiunile de mai sus și față de documentele mai vechi)

1. **Codul este adevărul.** Documentele mai vechi spun uneori „16 produse” sau „27 de produse”: catalogul sursă are 26 de produse, iar produsul de o zi este al 27-lea, adăugat de programul de test. Pe magazinul implicit se văd doar cele 14 produse cu grup (6 bilete de 5 zile, 3 PARTY indisponibile, 8 cazări).
2. **Numele produselor.** Separatorul din nume este o liniuță lungă din sursă; în documentele noastre se scrie `[U+2013]` sau `[U+2014]`. În interfața voastră puteți folosi caracterul din sursă; numele scurt (MAG-11) trebuie să funcționeze cu oricare dintre cele trei liniuțe. Regula „fără liniuță lungă în textele de interfață” se aplică textelor scrise de noi, nu numelor din catalogul sursă.
3. **Lei și bani.** Câmpul `fee_amount` este în lei pentru `fixed` și în procente pentru `percent`; nu este niciodată în bani. Prețul unui produs este în bani după încărcare.
4. **Rotunjirea.** Procentele se rotunjesc la ban cu jumătățile în sus (26266,5 devine 26267; 21598,5 devine 21599). Pentru a evita erorile zecimale, înainte de rotunjire se adună o cantitate neglijabilă (o miliardime) la rezultatul împărțirii taxelor procentuale, și o zecime de milionime la transformarea din lei.
5. **Ziua cuponului și a ratelor este în UTC.** „Azi” înseamnă data UTC a momentului cererii; nu se folosește fusul orar al României pentru valabilitatea cuponului și pentru scadențe. Datele afișate nu se mută cu fusul orar (se scrie ziua din text).
6. **Numărul de rate depinde de data de azi** (4.12 e): nu faceți teste care presupun 8 rate fără a fixa ceasul.
7. **Pagina comenzii și prețul curent.** Pagina unei comenzi arată sumele liniilor din prețul curent al produsului (nu cel de la comandă), dar totalurile din cardul de rezumat sunt cele înghețate. Dacă cele două diferă după o schimbare de preț, așa rămâne în aplicația de referință; nu trebuie „reparat” pentru demo.
8. **Câmpul `?order=`** de pe `/plata-simulata` este doar o comoditate: comanda se arată indiferent cine este vizitatorul care a ajuns acolo, dar butonul duce la `/comanda/<număr>`, care își verifică singură dreptul (MAG-54).
9. **Pagina „Pagina nu există”** de la o comandă care nu este a vizitatorului este răspunsul obișnuit al aplicației; poate veni ca pagină cu cod 200 și conținut „not found” când pagina se încarcă în flux, fiindcă răspunsul începe înainte ca verificarea să se termine. Ce contează este textul din pagină și `data-testid="not-found"`.
10. **Cardul Frontrow și butonul de trecere** sunt module separate pe aceeași pagină; modulul acesta nu le definește conținutul, doar locul.
11. **Imaginile produselor** nu apar. Dacă le adăugați, trebuie desenate în proiect (fără imagini ale organizatorilor), decorative (ascunse cititoarelor de ecran) și fără încărcare de pe alt server; nu fac parte din criteriile de acceptare.
12. **Lipsește intenționat** orice expirare a coșului și orice trimitere de e-mail; nu le adăugați.
13. **Cumpărătorul demo și lansarea.** `/demo/client` ocolește poarta lansării (MAG-59); magazinul propriu-zis nu.
14. **Transformarea adresei `/magazin?magazin=<cod>`.** Codul se citește ca text; o listă de coduri se ia după primul. Un cod gol este magazinul implicit. Codul nu se normalizează (litere mari/mici contează).
15. **Textele bannerului de lansare** (3.0) sunt scrise doar în română.
16. **Limba cererii.** Mesajele de eroare se traduc după limba cererii, nu după limba sesiunii vechi; alegerea artistului se salvează cu limba paginii de la plată.

## 7. Criterii de acceptare

Toate testele de mai jos folosesc datele din 4.12 și momentele din 4.12 f). „Magazia de test” este magazia în memorie, încărcată cu catalogul de 26 de produse; „magazia semănată” are în plus cuponele și fanul demo (4.12 b); „semănarea completă” are și comenzile din 4.12 c).

### 7.1 Grupul de teste „catalog”

- Dacă se încarcă documentul catalogului demo, atunci se încarcă 26 de produse, iar GA are prețul 87555, taxa 100 (lei), 8 rate, rate activate, ultima plată `2027-06-21`, stoc 500 sintetic, `source` egal cu sursa documentului și `read_at` „2026-11-26”.
- Dacă se citește Tiny House, atunci are stocul 1 și nu este sintetic; iar `TICKET-UPGRADE` are taxă de tip procent.
- Dacă se listează produsele, atunci sunt în ordinea crescătoare a lui `sort_order`, și există produse fără preț (care nu se pot cumpăra).
- Dacă se cere configurația magazinului, atunci are moneda `RON`, bilete activate și rambursare dezactivată.
- Dacă documentul nu respectă forma (de exemplu un produs doar cu `sku` număr), atunci încărcarea este refuzată cu eroare.

### 7.2 Grupul de teste „bani”

- Dacă se transformă 875,55 lei, atunci se obține 87555 bani, iar 292665 bani înseamnă 2926,65 lei; trei bilete GA plus trei taxe dau exact 292665.
- Dacă se calculează taxa unei bucăți, atunci GA dă 10000, un preț de 100000 cu 30% dă 30000, iar un produs fără preț dă 0.
- Dacă se rotunjește, atunci un preț de 1005 cu 50% dă 503 (502,5 în sus) și o taxă fixă de 18,87 lei dă 1887.

### 7.3 Grupul de teste „coș”

- Dacă se adaugă 3 × GA, atunci subtotalul este 262665, taxa 30000, totalul 292665, cantitatea 3, și jurnalul are un `cart.created` și un `cart.item_added`.
- Dacă o adăugare are cantitatea 0, -1, 1,5, NaN sau 501, atunci este refuzată; dacă un element bun stă lângă unul rău, atunci coșul și jurnalul rămân neschimbate; dacă o schimbare de cantitate are 0, -2, 0,5 sau 501, atunci coșul rămâne neschimbat.
- Dacă se lucrează pe coș inexistent sau cu produs inexistent, fără preț, sau cu linie inexistentă, atunci operațiile întorc codurile `CART_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `NOT_PURCHASABLE`, linia inexistentă dă eroare, iar un cod necunoscut dă `COUPON_NOT_FOUND`; nimic nu aruncă o excepție.
- Dacă se cere un produs cu stoc 0 (PARTY), atunci se refuză cu `OUT_OF_STOCK`, iar produsul rămâne în catalog.
- Dacă se aplică „andru27” (litere mici) o dată și apoi „ANDRU27”, atunci coșul are `["ANDRU27"]` și jurnalul exact un `cart.coupon_applied`.
- Dacă e-mailul este „not-an-email”, atunci `BAD_EMAIL`; dacă este „ana@example.test”, atunci reușește.
- Dacă se schimbă cantitatea unei linii la 5 și apoi se șterge linia, atunci cantitatea devine 5 și coșul rămâne fără linii.
- Dacă se adaugă GA de trei ori, atunci există o singură linie, același coș, totalul 292665 și totalul este un număr întreg.

### 7.4 Grupul de teste „cupoane”

- Dacă se aplică SCENA20 (scris „scena20”) pe 2 × GA, atunci reducerea este 20% din subtotal (35022), taxa de rezervare rămâne aceeași, iar totalul scade cu reducerea.
- Dacă se aplică BONUS50, atunci reducerea este 5000 și totalul scade cu 5000.
- Dacă un cupon fix uriaș sau unul de 150% se aplică pe 1234 sau 1000, atunci reducerea este egală cu subtotalul; dacă valoarea este -5, atunci este 0.
- Dacă codul este necunoscut, atunci `COUPON_NOT_FOUND` cu „Codul NUEXISTA nu există.” și coșul rămâne identic.
- Dacă codul este VARA25, atunci `COUPON_EXPIRED` cu „Codul VARA25 a expirat.” și coșul rămâne identic.
- Dacă se aplică ANDRU27 la 2027-12-31T23:59:00Z și la 2027-12-31T23:59:59Z, atunci reușește; dacă se aplică în ziua următoare, atunci `COUPON_EXPIRED`.
- Dacă se aplică ANDRU27 și apoi BONUS50, atunci coșul are doar `["BONUS50"]` și reducerea 5000; dacă se aplică același cod cu litere mici, atunci rămâne un singur cod.
- Dacă după ANDRU27 se aplică VARA25, atunci aplicarea eșuează și coșul păstrează `["ANDRU27"]`.
- Dacă 25 de comenzi au folosit SCENA20, atunci a 26-a aplicare dă `COUPON_EXHAUSTED` și coșul nu primește codul.
- Dacă o comandă se plasează cu SCENA20, atunci `totals` ale comenzii sunt egale cu cele ale coșului, reducerea este peste 0, `coupon_code` este „SCENA20”, iar venitul din bilete (suma `grand_total` a comenzilor) este totalul redus.
- Dacă ANDRU27 este în coș și plata se face la 2028-01-02T10:00:00Z, atunci plasarea eșuează cu `COUPON_EXPIRED`, nu există nicio comandă și coșul rămâne deschis.
- Dacă se cer rate cu SCENA20 în coș, atunci suma ratelor este egală cu totalul redus și este mai mică decât suma fără cupon.
- Dacă magazia este semănată, atunci toate cele 4 coduri demo au proprietar; dacă magazia nu a fost semănată, atunci BONUS50 tot se acceptă (cod demo cunoscut după definiție).

### 7.5 Grupul de teste „comenzi”

- Dacă se plasează 3 × GA cu ANDRU27 (proprietar `fan:1`), atunci reducerea este 26267, totalul 266398, `coupon_code` „ANDRU27”, `coupon_owner` „fan:1”, adresa de redirecționare `/plata-simulata?order=<număr>`, 3 bilete cu 3 coduri diferite, un `order.placed` și trei `ticket.issued`.
- Dacă se uită biletul, atunci termenul de check-in este 2027-06-07, taxa 7500, `order_increment_id` este numărul comenzii, iar upgrade-ul spre VIP costă 65400 + 19620 = 85020; toate upgrade-urile au preț peste 0.
- Dacă același coș se plasează de două ori, atunci a doua întoarce aceeași comandă, stocul GA este 497, există 3 bilete, 1 `order.placed`, 1 comandă.
- Dacă se plasează un coș gol, unul fără e-mail sau unul inexistent, atunci `EMPTY_CART`, `EMAIL_REQUIRED`, `CART_NOT_FOUND`, și nu există nicio comandă.
- Dacă un coș cere 500 de bucăți când au rămas 497, atunci plasarea eșuează cu `OUT_OF_STOCK`, stocul rămâne 497 și coșul nu este blocat.
- Dacă se comandă 2 × Camping Pass, atunci nu se emite niciun bilet și stocul devine 477.
- Dacă după plasare se caută biletele după „ANA@example.test”, atunci se găsesc cele 3; pentru alt e-mail, nimic; iar o nouă adăugare în coșul plasat dă `CART_LOCKED`.

### 7.6 Grupul de teste „rate și brățară”

- Dacă ceasul este 2026-11-01 și coșul are 1 GA (total 97555), atunci ratele sunt oferite, maximul este 8, opțiunile sunt 2, 3, 4, 5, 6, 7, 8; pentru 8: suma ratelor 97555, prima scadență 2026-11-01, ultima 2027-06-01, prima rată 12197, a doua 12194, `installment_amount` 12194, numerele ratelor 1 până la 8.
- Dacă ceasul este 2026-12-01, atunci opțiunea cu 8 lipsește, iar cea cu 7 există.
- Dacă ceasul este 2026-12-31, atunci cele 3 rate au scadențele 2026-12-31, 2027-01-31, 2027-02-28.
- Dacă coșul are Camping Pass, sau GA plus Camping Pass, sau este gol, atunci nu sunt rate și lista de opțiuni este goală.
- Dacă se cere brățara `DEMO-0001`, atunci are mai mult de 3 tranzacții cu acțiunile `topup`, `purchase`, `refund`; pentru o serie necunoscută lista este goală.

### 7.7 Grupul de teste „planuri de rate”

- Dacă se alege un număr neoferit (9), neîntreg (2,5) sau pe un coș inexistent, atunci `INSTALLMENTS_NOT_AVAILABLE` (și eroare de coș pentru coșul inexistent); dacă se alege 4, atunci coșul are `installments_count` 4, graficul are 4 rate și prima rată egală cu prima din grafic.
- Dacă o comandă în 8 rate se plasează la 2026-11-10T10:00:00Z, atunci planul are 8 rate, `paid_count` 1, stare `active`, stările `paid` apoi șapte `due`, `paid_at` al primei egal cu momentul comenzii, suma ratelor și `total_amount` egale cu totalul comenzii.
- Dacă o comandă este plătită integral, atunci clientul nu are niciun plan.
- Dacă un plan de 4 rate al comenzii din 2026-11-10 se citește la 2027-01-01, atunci stările sunt `paid`, `overdue`, `due`, `due`.
- Dacă un plan de 2 rate se plătește la 2026-11-20, atunci `paid_count` 2, stare `completed`, un `installment.paid` în jurnal; o nouă plată dă `PLAN_NOT_ACTIVE`; un plan necunoscut dă `PLAN_NOT_FOUND`, fără excepție.

### 7.8 Grupul de teste „plătește rata”

- Dacă cumpărătorul (e-mail „Rata@example.test”, sesiune pe „rata@example.test”) plătește rata unui plan de 3 rate, atunci `paid_count` 2, plătit și rămas dau împreună totalul planului, următoarea rată este numărul 3 și există un `installment.paid`.
- Dacă proprietarul plătește, atunci reușește.
- Dacă plătește alt cumpărător, un organizator, un client fără cumpărător sau nimeni (fără sesiune), atunci `NEAUTORIZAT`, planul rămâne identic și nu se scrie `installment.paid`.
- Dacă se plătesc a doua și a treia rată, atunci planul este `completed`, nu mai există următoare rată, rămas 0; o a patra plată dă `PLAN_NOT_ACTIVE`; `paid_count` rămâne 3.
- Dacă citirea este la 2027-03-01, atunci următoarea rată apare `overdue` și se plătește normal (`paid_count` 2).
- Dacă biletul este al unei comenzi plătite integral sau codul nu există, atunci `PLAN_NOT_FOUND`.

### 7.9 Grupul de teste „magazinul în structura paginii”

- Dacă se calculează numele scurt, atunci „…General Access [U+2013] 5 Days Pass” dă „General Access”, „…GOLDEN CIRCLE [U+2014] 5 Days Pass” dă „GOLDEN CIRCLE”, „…ULTRA VIP + GOLDEN CIRCLE [U+2014] 5 Days Pass” dă „ULTRA VIP + GOLDEN CIRCLE”, „BEACH, PLEASE! PARTY: General Access [U+2013] 19.11.2026” dă „BEACH, PLEASE! PARTY: General Access · 19.11.2026”, „Glamping (2 pers)” rămâne la fel.
- Dacă se cere nuanța, atunci `golden` dă `golden`; `vip`, `ultra`, `ultra-golden` dau `premium`; `general`, `plus`, `camping`, `glamping` dau `plain`.
- Dacă se citește catalogul, atunci GA are titlul „General Access”, 5 zile, nuanță `plain`, acces 2027-07-07 până la 2027-07-12; GC are nuanța `golden`, VIP `premium`; toate cazările au `access` nul; pagina catalogului nu conține preț vechi, reducere sau numărătoare inversă.
- Dacă se adaugă GA de două ori, atunci „cât din fiecare produs e în coș” este 2, linia de pe care „−” scoate unul există în coș.
- Dacă sesiunea este a proprietarului, atunci „Organizator · Intră în Cue Drop” duce la `/start` (`owner`); organizator: `/control` (`role`); client, artist, echipă, post: `/parola?inapoi=%2Fstart` (`gate`); fără sesiune: `gate`.
- Dacă un rol cu pagină proprie primește legătura, atunci poarta ar deschide-o; altfel este formularul de parolă. Textele „Organizator · Intră în Cue Drop” (RO) și „Organiser · Enter Cue Drop” (EN) sunt cele exacte.

### 7.10 Grupul de teste „cumpărare cap-coadă prin funcțiile paginilor”

- Dacă se adaugă 2 × GA și 1 Camping Pass (adăugările repetate unesc linia GA), se schimbă cantitatea la 3 și înapoi la 2, se aplică „andru27”, se salvează e-mailul „Cumparator.Test@example.test”, atunci coșul arată `ANDRU27`, subtotalul 2 × 87555 + 40875, taxa 20000, reducerea egală cu 10% din subtotal, totalul subtotal minus reducere plus taxa; verificarea de plată trece.
- Dacă se plătește, atunci comanda are e-mailul „cumparator.test@example.test”, totalul coșului, proprietarul cuponului `fan:demo`, două linii (cantități 2 și 1), 2 bilete (cazarea nu e bilet), niciun plan, biletele legate de e-mailul cumpărătorului, stocul GA scăzut cu 2, un `order.placed`.
- Dacă se apasă a doua oară „Plătește”, atunci răspunsul este identic cu primul și nu se emit alte bilete; după comandă coșul cookie-ului nu mai este deschis, iar următoarea adăugare începe un coș nou.
- Dacă se alege cea mai mare ofertă de rate și se plătește, atunci planul are acel număr de rate, `paid_count` 1 și 1 bilet.
- Dacă se plătește fără coș, fără e-mail ori cu coșul golit, atunci `CART_NOT_FOUND`, `EMAIL_REQUIRED`, `EMPTY_CART`, și nu există nicio comandă sau bilet; o comandă necunoscută nu are rezumat.

### 7.11 Grupul de teste „funcțiile magazinului”

- Dacă se citește catalogul, atunci biletele vin întâi, apoi cazarea, în ordinea catalogului; GA este în bilete, Glamping 2p în cazare, Camping Pass are tipul `camping`.
- Dacă se caută serviciile și permisele fără grup, atunci `checkin-processing-services`, `TICKET-UPGRADE` și `BEACHPLEASE_GA_DAY4_PDV` nu apar în magazin.
- Dacă produsul are stoc 0 sau preț nul, atunci este indisponibil (PARTY cu stoc 0; Camping Pass cu preț nul).
- Dacă se citesc taxa și ratele, atunci GA are prețul 87555, taxa 10000, rate maxime 8; Camping Pass nu are rate.
- Dacă se citește stocul mic, atunci Glamping 2p are 14 (insignă), Camping Pass 479 nu; GA (sintetic) nu, nici cu stocul coborât la 10; Camping Pass la 25 nu, la 24 da (24); la 0 este indisponibil fără insignă.
- Dacă se adaugă 2 × GA, atunci linia are prețul unitar 87555 și totalul liniei 175110; totalurile sunt 175110, 20000, taxa de platformă 0, taxa de rate 0, total 195110, cantitate 2; aceleași valori (în lei) le întoarce interogarea `eps_cart` a gemenului.
- Dacă coșul are GA, atunci ratele sunt disponibile și niciuna nu este aleasă; după alegerea ultimei opțiuni este aleasă, suma graficului este egală cu totalul coșului, iar revenirea la „integral” șterge alegerea.
- Dacă coșul are Camping Pass, atunci ratele nu sunt disponibile și alegerea a 4 rate eșuează.
- Dacă se mapează erorile, atunci `BAD_EMAIL` și `EMAIL_REQUIRED` merg la `email`, `COUPON_*` la `coupon`, `INSTALLMENTS_NOT_AVAILABLE` la `installments`, `OUT_OF_STOCK` și `BAD_QUANTITY` la `line:<uid>` cu `uid` și la `product:<sku>` cu sku, altfel la `cart`; `EMPTY_CART` și `CART_LOCKED` la `cart`; două mesaje pentru același câmp se lipesc cu un spațiu („a b”).
- Dacă e-mailul este „nu-e-adresă”, atunci `email` primește „Adresa de e-mail nu este validă.”; dacă codul este „NUEXISTA”, atunci `coupon` primește „Codul NUEXISTA nu există.”; dacă cantitatea este 0, atunci eroarea este numai la `line:<uid>`; dacă este 999999, atunci mesajul conține „Stoc insuficient”; o adăugare refuzată din catalog pune eroarea la `product:<sku>`.
- Dacă cookie-ul nu are coș sau coșul e plătit, atunci adăugarea creează un coș nou; dacă cookie-ul are un coș deschis, atunci se adaugă în el (cantitate 2); un id necunoscut sau lipsă nu dă coș deschis.
- Dacă nu există coș, atunci verificarea de plată dă `EMPTY_CART` „Coșul este gol.”; fără e-mail dă `EMAIL_REQUIRED`; cu e-mailul „Cumparator@Example.Test” trece; după ștergerea liniei nu mai trece.
- Dacă rata aleasă este cea mai mare și ceasul trece la 2027-06-01, atunci verificarea de plată eșuează și eroarea este numai la câmpul `installments`.
- Dacă se verifică ce este cale de magazin, atunci `/magazin`, `/cos`, `/plata-simulata` și `/comanda/SCN-000004` sunt; `/`, `/bilete`, `/bilet/ABC`, `/consola/suport`, `/campanii/x`, `/cosmin`, `/magazine` nu sunt.

### 7.12 Grupul de teste „tipuri de ilustrații”

- Dacă se clasifică numele, atunci „…ULTRA VIP + GOLDEN CIRCLE…” dă `ultra-golden`, „…ULTRA VIP…” dă `ultra`, „…GOLDEN CIRCLE…” dă `golden`, „…VIP…” dă `vip`, „…General Access Plus…” dă `plus`, „…General Access…” dă `general`, „Glamping (4 pers)” dă `glamping`, „Tiny House (by Viewbox Houses)” dă `tiny`, „Un produs nou” (bilet) dă `general`, „Un loc nou” (cazare) dă `camping`.
- Dacă se clasifică tot catalogul, atunci fiecare bilet primește unul din `general`, `plus`, `golden`, `vip`, `ultra`, `ultra-golden`, `party`; nicio cazare nu primește unul din acestea; cazările au cel puțin 7 tipuri distincte; sunt mai mult de 5 bilete și mai mult de 5 cazări.
- (Opțional, numai dacă s-au construit imaginile) Dacă se desenează fiecare tip, atunci desenul poartă `data-visual="<tip>"`, este decorativ, nu încarcă nimic de pe alt server și are conținut.

### 7.13 Scenariul de browser 02, „Cumpărător”

- Dacă se rulează în RO și în EN: se adaugă primul bilet, se deschide `/cos`, h1 este „Coșul tău” / „Your cart”, se completează e-mailul „cumparator-<limba>@example.test”, se răspunde la întrebările din coș (prenume „Maria” dacă este gol, artistul „Andru”), se apasă „Continuă spre plată”, apoi adresa conține `/plata-simulata` și se vede „Plată simulată · nu se încasează nimic”; se apasă „Plătește (simulat)”, adresa devine `/comanda/SCN-<cifre>`, h1 este „Mulțumim pentru comandă” / „Thank you for your order” și se vede „Plată simulată, nu s-a încasat nimic” / „Simulated payment, nothing was charged”; apoi „Biletul meu” duce la `/bilet/<cod>`. Consola browserului rămâne fără erori. (Restul scenariului, asistentul și descărcarea simulată, este în [25](25-bilet-locatie.md).)
- Dacă se parcurge același drum și se deschide biletul, atunci pagina biletului arată un cod QR cu codul scris dedesubt, iar poarta de pe `/consola/poarta` primește același cod ([25](25-bilet-locatie.md), [14](14-acreditari-poarta-teren.md)); `/demo/bilet` duce la un bilet cu QR.

### 7.14 Scenariul de browser 19, „Cupon” și „Plătește rata”

- Dacă se adaugă primul bilet și se deschide `/cos`, atunci blocul `coupon-demo` conține SCENA20, ANDRU27 și BONUS50 și nu conține VARA25; nu există niciun text „nu dă reducere” / „gives no discount”.
- Dacă se aplică „NUEXISTA”, atunci `#err-cupon` are exact „Codul NUEXISTA nu există.” (EN „The code NUEXISTA does not exist.”); după „VARA25”, exact „Codul VARA25 a expirat.” (EN „The code VARA25 has expired.”); `coupon-applied` nu există; totalul rămâne cel de dinainte.
- Dacă se aplică „scena20”, atunci `coupon-applied` conține SCENA20, rândul „Reducere cupon SCENA20” (EN „Coupon discount SCENA20”) este vizibil, reducerea este peste 0, totalul nou este totalul vechi minus reducerea și mai mic decât el.
- Dacă se continuă la plată și la confirmare, atunci totalul din `/plata-simulata` și cel din `/comanda/SCN-...` sunt cel redus (cu aceeași reducere pe confirmare).
- Dacă cumpărătorul alege o variantă cu rate (prima diferită de „Integral”), atunci prima opțiune are valoarea cel puțin 2; după comandă, pe biletul lui planul arată „1 din <n>” rate plătite și „Rămas de plătit”; apăsând „Plătește rata” până la ultima, planul spune că este complet, butonul dispare, rămas este 0 și la reîncărcare butonul rămâne absent ([25](25-bilet-locatie.md) are interfața).
- Dacă sesiunea de client a cumpărătorului deschide biletul, atunci poate plăti rata; sesiunea altui cumpărător vede pagina fără codul biletului și fără plan.

### 7.15 Scenariul de browser 39, „Magazinul ca pagina lor de bilete”

- Dacă proprietarul intră cu parola pe o instalare curată, atunci ajunge la `/magazin`; h1 este „Bilete”; `bp-price-note` are „Demo · prețuri citite pe 26 noiembrie 2026”; `shop-stand-in` este vizibil; banda demo spune „Demo HACKSTAGE · nu este magazinul oficial”; cel puțin un `bp-card` este vizibil; fără erori în consolă.
- Dacă se deschide „Intră în cont”, atunci „Organizator” duce proprietarul la `/start` (legătura are href `/start`) și „Contul meu de bilete” are href `/bilete`; apăsând „Organizator” se deschide `/start` cu `data-testid="start"`.
- Dacă o sesiune de client a cumpărătorului „meniu-bilete@example.test” deschide meniul, atunci „Organizator” are href `/parola?inapoi=%2Fstart` și subtitlul „Îți cere parola organizatorului.”; „Contul meu de bilete” are href `/demo/client`; apăsând „Organizator” se ajunge la formularul de parolă; `/start`, `/control`, `/consola` dau 403.
- Dacă se apasă „+” pe primul card, atunci numărul devine 1 (`status` „În coș: 1”) și rezumatul are 1 linie; „−” îl readuce la 0 și rezumatul spune „Alege biletele și apar aici, cu totalul.”; „Continuă spre coș” duce la `/cos`.
- Dacă limba este EN și viewportul 390 × 844: h1 „Tickets”, nota „Demo · prices read on 26 November 2026”, cardul `bp-order` este ascuns, bara de jos are „Continue to the cart”; fila „Camping” se deschide și `#cazare` este în pagină și vizibil; nimic nu depășește lățimea; meniul „Log in” arată „Organiser · Enter Cue Drop”.

### 7.16 Scenariul de browser 16, „Pe telefon (390 × 844)”

- Dacă se parcurge magazin, coș, plată, confirmare, bilet, atunci niciuna dintre paginile `/magazin`, `/cos`, `/plata-simulata`, `/comanda/...`, `/bilet/...`, `/demo/client` nu are derulare orizontală, iar consola rămâne fără erori.

### 7.17 Scenariul de browser 27 (partea magazinului), „Eticheta stand-in”

- Dacă se deschid `/magazin`, `/cos`, `/plata-simulata`, `/comanda/SCN-...` în RO, atunci `shop-stand-in` este vizibil, are `role="note"` și conține „Stand-in de demo” și „În producție acest pas rămâne pe platforma de bilete; Cue Drop doar îl ascultă.”; în EN conține „Demo stand-in” și „In production this step stays on the ticketing platform; Cue Drop only listens to it.”; textul nu are nicio liniuță; banda demo este tot acolo; pe `/start` eticheta nu există; la 390 px nimic nu depășește ecranul.

### 7.18 Scenariile de browser 14 și 28 (partea magazinului), „Acces”

- Dacă o sesiune de client cere `/magazin`, `/cos`, `/plata-simulata`, `/demo/client`, `/bilet/ABC123`, atunci poarta nu o oprește; dacă o sesiune de artist, organizator, echipă sau post cere `/magazin` (sau `/cos`, `/demo/client`), atunci primește 403; fără sesiune răspunsul este redirectul spre `/parola` (sau 401 pe `/api`); căile `/magazin/%2e%2e/consola`, `/magazin/%2E%2E/control`, `/magazin/..%2fconsola` sunt refuzate.
- Dacă un cumpărător a venit prin trecerea de la platformă (sesiune de client), atunci `/comanda/<comanda lui>` și `/bilet/<biletul lui>` arată conținutul lui; `/comanda/<comanda altcuiva>` și `/bilet/<biletul altcuiva>` arată pagina „Pagina nu există” (`not-found`).
- Dacă pe pagina comenzii proprii se apasă „Intră în Cue Drop din contul platformei (simulat)”, atunci formularul semnat se trimite la `/intra/platforma` cu câmpul `jeton`, nimic nu rămâne în adresă și cumpărătorul ajunge la biletul lui; un al doilea link cu același jeton este refuzat cu „Trecerea a fost folosită deja” / „The hand-off was already used” (vezi [01](01-poarta-roluri-qr.md)).

### 7.19 Alte scenarii care trec prin magazin

- Scenariile 11 (Bucla), 25 (Scena sigură), 27 (Integrare), 29 (Repetiție), 40 (Telecomanda, pasul 16) și 05 (Acreditare) cumpără prin același drum `/magazin` → `/cos` → `/plata-simulata` → `/comanda/SCN-<cifre>`; după fiecare cumpărare adresa trebuie să fie `/comanda/SCN-<cifre>`. În scenariul 40, pasul 16: clientul demo cumpără; prenumele este completat din prezentare, artistul este obligatoriu, iar biletul arată clipul gata imediat ([34](34-telecomanda.md), [35](35-mesaj-artist.md)).
- Ajutorul pentru teste: „adaugă primul bilet” deschide `/magazin`, apasă primul buton cu numele „Adaugă în coș” / „Add to cart” și așteaptă legătura „Coș, 1…” / „Cart, 1…”; „răspunde la coș” completează prenumele (implicit „Maria”) doar dacă este gol și bifează radioul artistului „Andru” (`buy-artist-andru`).

## 8. Prompt de construcție

> Construiești modulul 24, „Magazin de bilete, coș și plată simulată”, al aplicației Cue Drop, într-un depozit nou și gol. Codul se scrie la eveniment; nu copia cod din altă parte. Urmează [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md) și modulele de dinainte: [01](01-poarta-roluri-qr.md) (poarta, rolurile, sesiunea de client) și [02](02-magazie-date.md) (magazia, jurnalul, colecțiile `products`, `carts`, `orders`, `tickets`, `fans`, `coupons`, `installment_plans`, `counters`). Dacă ele nu sunt încă gata, creează mai întâi magazia în memorie cu jurnalul și sesiunea de client, apoi modulul.
>
> **Ce construiești.** Pagini: `/magazin` (3.1), `/cos` (3.2), `/plata-simulata` (3.3), `/comanda/<număr>` (3.4), `/bilete` (3.5, doar proprietar), `/demo/client` (3.6), ruta `/demo/bilet` (3.7), cadrul comun cu antet, notă stand-in, banner de lansare, subsol și temă (3.0). Domeniu: bani întregi și taxe (MAG-01 până la MAG-03), încărcarea catalogului (MAG-04, datele din 4.12 a), regulile cardurilor (MAG-05 până la MAG-15), coșul (MAG-16 până la MAG-25), cupoanele (MAG-26 până la MAG-32, 5.4), ratele (MAG-33 până la MAG-37, 5.3), plata și comanda (MAG-38 până la MAG-53, 5.2 și 5.5), pagina comenzii și accesul (MAG-54 până la MAG-56), plata ratei de pe bilet (MAG-57, MAG-58, 5.6), cumpărătorul demo (MAG-59 până la MAG-62, 4.9, 5.7), trecerea de la platformă (MAG-63, 5.8), brățara demo (MAG-64, 4.10), formate, erori, limbă și accesibilitate (MAG-65 până la MAG-75, 5.9, 5.10).
>
> **Pași, în ordine.** (1) Tipurile și datele: produs, coș, comandă, bilet, plan de rate (4.2 până la 4.7) și funcțiile de bani din MAG-01 până la MAG-03; scrie testele grupului 7.2. (2) Încărcarea catalogului din documentul de 26 de produse plus produsul de o zi (4.12 a) și testele din 7.1. (3) Coșul: adăugare, schimbare, ștergere, e-mail, totaluri (MAG-16 până la MAG-25) și testele din 7.3. (4) Cupoanele (4.12 b, 5.4) și testele din 7.4. (5) Ratele (5.3, 4.12 e) și testele din 7.6. (6) Plasarea comenzii cu bilete, upgrade-uri, plan de rate, fan, jurnal (5.5, 4.13) și testele din 7.5 și 7.7. (7) Planul: plata unei rate, rata restantă (MAG-57, MAG-58) și testele din 7.8. (8) Funcțiile paginilor: vederea catalogului, a coșului, a comenzii, maparea erorilor (5.9), verificarea de plată, „plătește și plasează” (MAG-38 până la MAG-42) și testele din 7.9, 7.10, 7.11 (7.12 este opțional). (9) Paginile și cadrul: tema, antetul, panoul „Intră în cont”, nota stand-in, subsolul, `/magazin` cu file, carduri, rezumat și bara de telefon, apoi `/cos`, `/plata-simulata`, `/comanda`, cu toate textele RO și EN verbatim din secțiunea 3 și din 5.9. (10) `/bilete`, `/demo/client`, `/demo/bilet`, generatorul de cumpărători demo, trecerea de la platformă (5.8) și brățara demo. (11) Accesul (2, 5.11) și testele de browser 7.13 până la 7.18. (12) Semănarea celor trei comenzi demo și a celor cinci „de o zi” se face în modulul [04](04-start-reset.md), prin aceleași funcții ca magazinul; verifică că după ea prima comandă nouă este `SCN-000009`.
>
> **Reguli care nu se negociază.** Nicio plată reală, niciun câmp de card, niciun e-mail trimis, nicio cheie sau parolă în cod sau în jurnal; sumele sunt întregi în bani (MAG-01); `grand_total` = subtotal minus reducere plus taxa de rezervare (MAG-24), taxa de rezervare nu se reduce; un singur cupon pe comandă (MAG-27); plasarea comenzii este idempotentă și nu schimbă nimic dacă eșuează (MAG-43); cumpărarea nu se anulează niciodată pentru că a eșuat clipul artistului (MAG-42); alegerea artistului și prenumele sunt obligatorii (MAG-39), iar „Playboi Carti” rămâne închis; pagina unei comenzi a altcuiva răspunde „Pagina nu există” (MAG-54); `/bilete` și `/demo/bilet` sunt doar pentru proprietar; textele din secțiunea 3 și din 5.9 se copiază exact (RO și EN), cu cifrele, punctuația și diacriticele (ș și ț cu virgulă); fără liniuță lungă în textele scrise de voi; toate datele de cumpărători sunt inventate, pe `example.test`; la 390 px fără derulare orizontală; declară în [../02-stack-si-conventii.md](../02-stack-si-conventii.md) orice bibliotecă nouă.
>
> **Teste.** Scrie un test pentru fiecare linie din secțiunea 7, cu datele din 4.12 și cu momentele din 4.12 f); ceasul se fixează în teste. Gata înseamnă că toate trec, că scenariul „cumpărător” (7.13) rulează în RO și EN fără erori în consolă și că un om poate parcurge `/magazin` → `/cos` → `/plata-simulata` → `/comanda/SCN-<cifre>` → „Biletul meu” într-un minut.

## 9. Prioritate la demo

**Obligatoriu.** Este drumul cumpărătorului: fără el nu există comenzi, bilete, planuri de rate, venituri, „Biletul meu”, atribuirea clipurilor și nicio scenă de demo cu un cumpărător. Aproape toate scenariile de browser care implică un client trec pe aici (02, 05, 11, 16, 19, 25, 27, 28, 29, 40). Dacă se renunță la ceva, se renunță la podoabe (temă, file, bara de telefon), nu la regulile domeniului.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Încărcarea catalogului (26 + produsul de o zi), bani și taxe, coș (adaugă, cantitate, șterge, e-mail), totaluri, plasarea comenzii cu bilete și stoc, idempotență, `/magazin` simplu (carduri, „+” și „−”), `/cos` cu formular (prenume, artist, e-mail, plată integrală), `/plata-simulata`, `/comanda/<număr>` cu „Biletul meu”, `/demo/client` cu generatorul de cumpărători, acces pe roluri, cele trei comenzi demo semănate | 5 până la 7 |
| Bun | Tot ce e la Minim plus: cupoane (4 coduri, reguli complete), rate (grafic, alegere, plan, plata unei rate), upgrade-urile biletelor, filele „5 zile” și „Cazare”, „Premium”, blocul „Indisponibile”, stoc mic, rezumatul cu bara de telefon, nota stand-in, panoul „Intră în cont”, EN complet, erorile pe câmp, `/bilete` și `/demo/bilet`, testele unitare din 7.1 până la 7.12 | 9 până la 12 |
| Complet | Tot ce e la Bun plus: tema întunecată completă cu Anton și nuanțele cardurilor, alte magazine prin cod (ciorne, `program-test`), trecerea de la platformă, pasul simulat de verificare și cardurile de coadă, atribuirea „via clip”, brățara demo, completarea din prezentare, accesibilitate (focus, anunțuri, mișcare redusă), toate scenariile de browser 7.13 până la 7.19 | 14 până la 18 |
