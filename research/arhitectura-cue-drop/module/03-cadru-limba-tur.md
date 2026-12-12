# Modulul 03: Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat

Prioritate la demo: **obligatoriu**. Depinde de: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md). Folosește și: [02 Magazia de date](02-magazie-date.md) (citirea evenimentului activ și a departamentelor oprite), [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (pagina `/start` poartă butonul turului), [05 Evenimente](05-evenimente.md) (linia evenimentului activ), [37 Regie și scenarii demo](37-regie-scenarii.md) (comutatorul „doar-citire” și pagina `/regie`), [08 Event Control](08-event-control.md) (țintele turului pe hartă), [10 QM](10-qm.md) (întrebarea scrisă de tur).

Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și engleză, este dată după „/ EN:”. Numele cu litere mici și liniuță jos (de exemplu `scena_lang`) sunt nume de cookie-uri, de câmpuri sau de chei, adică denumiri pe care le păstrăm; nu sunt cod. Numele cu puncte între litere mici (de exemplu `tour.next`) sunt chei de dicționar: ele apar aici doar ca să poți face legătura cu testele; nu trebuie păstrate identic, dar fiecare text de mai jos trebuie să existe în ambele limbi. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Cadrul” înseamnă tot ce înconjoară paginile: antetul, meniul, barele, bannerele, limba, componentele comune și turul. Paginile din interior sunt ale altor module.

## 1. Scop

Modulul 03 este stratul comun pe care stau toate paginile aplicației. El face șase lucruri:

1. **Rădăcina aplicației.** Un singur rând de așezare pentru toată aplicația: limba cererii citită pe server, banda de „doar-citire”, antetul site-ului, pagina, turul ghidat, urmăritorul ecranului de scenă, banda „Demo”. Titlul paginilor („<Nume> · Cue Drop”), fontul, aspectul întunecat.
2. **Antetul și cadrul consolei.** Antetul de site (pentru paginile fără cadru propriu), cadrul consolei (bara laterală cu cinci grupuri de meniu și cinci unelte, bara de sus cu „unde ești”, salt rapid și limbă, bara de file și foaia „Mai mult” pe telefon, pastila de conexiune), fiecare rol văzând doar legături pe care le poate deschide.
3. **Limba RO/EN.** Comutatorul din cookie `scena_lang`, citit pe server, deci prima afișare este deja în limba aleasă. Dicționarul în perechi RO/EN, formatele de număr, bani, dată, oră și săptămână, glosarele pentru textele construite de domeniu.
4. **Turul ghidat „Prezentare în 5 minute”.** 14 pași în trei părți (bilete, organizare, engagement), care duc singuri la fiecare pagină, arată cu un inel elementul important și spun o frază. Nu scrie nimic în date.
5. **Biblioteca de componente de design (ds și ui).** Butoane, carduri, câmpuri, tabele, foi, dialoguri, file și celelalte piese comune, cu variante și stări, plus tokenii de design (culori, tipografie, raze, spațiere, mișcare, straturi) care alcătuiesc „Titanium Dark”.
6. **Pagina „nu există”.** O singură pagină pentru adrese inexistente și pentru adrese care nu sunt deschise rolului, cu același text în ambele cazuri.

### Non-scopuri

- Nu decide cine are voie pe ce pagină: asta este poarta din [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md). Cadrul doar nu arată legături pe care poarta le-ar refuza.
- Nu are temă luminoasă și nu are comutator de temă: aplicația este doar întunecată.
- Nu are alte limbi decât română și engleză.
- Nu conține conținutul paginilor din meniu (Event Control, Oameni, Bani și celelalte): fiecare este un modul.
- Nu are notificări push și nu trimite nimic în afara aplicației.
- Turul nu apasă, nu scrie și nu trimite nimic în numele prezentatorului. Nici o dată nu se schimbă din tur.
- Meniul nu are cifre, insigne de numărare sau vreme.
- Nu traduce ce a scris un om (mesaje, note, nume proprii, nume de acte, de scene, de furnizori): textul scris de oameni rămâne cum a fost scris.
- Luminozitatea rândurilor de meniu după poziția cursorului („felinarul”) nu este desenată: în aplicația de referință există doar calculul ei, neîntrebuințat de vreun ecran. Nu trebuie construită.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru cadru:

| Sesiune | Ce vede din cadru | Limite |
|---|---|---|
| Fără sesiune | doar pagina de parolă (fără antet, fără meniu), banda „Demo” jos, limba din cookie (comutatorul nu e pe pagina de parolă) | nu vede banda „doar-citire” (cererea ei primește un refuz) |
| Proprietar (sesiunea parolei) | antetul de site cu „Start” și „Consola”; consola cu bara laterală de 29 de intrări în 5 grupuri și 5 unelte, salt rapid cu găsire; turul (butonul în `/start`, `/regie` și în meniul „…” din Event Control) | nimic ascuns de poartă |
| Organizator | consola ca proprietarul, cu logo spre `/control`; „Start” nu apare în antet | nu vede legătura „Start” |
| Post (șef sau post de teren) | antet cu logo spre pagina lui de pornire; în consolă bara de sus fără câmpul de salt rapid și fără meniu lateral | fără meniu: o sesiune legată de un post are propria cameră de control |
| Echipă | antet de site cu logo spre `/echipa`; fără „Start” și fără „Consola” | nu are meniul consolei |
| Client (cumpărător sau fan) | antet de site (în afara magazinului, care are antet propriu); logo spre `/demo/client` | fără „Start”, fără „Consola” |
| Artist | antet de site, logo spre pagina artistului | fără „Start”, fără „Consola” |
| Marketing | antet de site cu logo spre `/consola/studio/fani`; fără meniul consolei | fără „Start”, fără „Consola” |

Toate rolurile văd banda „Demo”, comutatorul RO/EN (unde pagina are antet) și pagina „nu există”.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Modulul nu are un cadru propriu: elementele lui apar în cadrele modulelor care îl folosesc.
<!-- figma-end -->

### 3.0 Așezarea rădăcinii (de sus în jos, pe orice pagină)

Documentul are `lang="ro"` la început; după încărcare atributul `lang` al documentului devine limba cererii (cookie). Fundalul și textul vin din tokeni. Corpul paginii are atributul `data-ui` cu valoarea „apple” (activează tokenii), fontul Inter, înălțime minimă tot ecranul, coloană flexibilă. Corpul are în partea de jos un spațiu egal cu înălțimea benzii „Demo” (2,25 rem plus marginea de siguranță a telefonului); pe telefon, în consolă, spațiul include și bara de file (3,25 rem).

Ordinea elementelor, de sus în jos:

1. banda „doar-citire” (apare numai cât modul de doar-citire e pornit, vezi 3.5);
2. antetul de site (vezi 3.1; nu apare pe paginile cu cadru propriu);
3. pagina (care poate include cadrul consolei);
4. cardul turului și inelul lui (numai cât turul rulează; vezi 3.10), randate în corpul documentului sau, în ecran complet de browser, în elementul pe ecran complet;
5. urmăritorul ecranului de scenă: un browser marcat de proprietar ca „ecran de scenă” îl folosește ca să urmeze telecomanda de prezentare (modulul [34 Telecomanda](34-telecomanda.md)); orice alt browser nu desenează nimic și nu cere nimic;
6. banda „Demo” fixată jos (vezi 3.5).

Metadatele implicite: titlul „Cue Drop”, descrierea „Cue Drop, platforma pentru festival. Date de test.”, indexare interzisă (nici indexare, nici urmărirea linkurilor). Un script mic rulează înainte de desenarea paginii și marchează documentul când pagina este într-un panou al peretelui regiei (vezi 3.5, „Panou”).

Fontul este Inter (latin și latin-ext, pentru diacriticele românești), servit de aplicație, nu de un CDN la cerere, cu un șir de rezervă de fonturi de sistem (vezi 4.5). Pentru studioul fanilor există și fontul de afiș Anton (greutate 400), folosit doar acolo.

### 3.1 Antetul de site

Scop: legătura înapoi și limba pe paginile care nu au cadru propriu. Este lipit sus, translucid (material „chrome”), cu o umbră fină în jos, pe un singur rând pe orice lățime.

Nu se desenează deloc (returnează nimic) când:
- calea este una din paginile magazinului: `/magazin`, `/cos`, `/plata-simulata`, `/comanda` și tot ce e sub ele (magazinul are antetul lui);
- calea este una din paginile cu cadru propriu: `/eu`, `/control`, `/consola`, `/parola`, `/regie`, `/qr`, `/prezentare/s`, `/telecomanda` și tot ce e sub ele;
- sesiunea are meniul consolei (proprietar sau organizator) și calea este exact `/start`, `/echipa` sau `/program` (acolo cadrul consolei îl înlocuiește, vezi 3.2).

Elemente, de la stânga la dreapta:

| Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Logo | pictograma de marcă și cuvântul „Cue Drop” (bold, 17 px) | la fel | stânga | link spre pagina de pornire a rolului; nume accesibil „Cue Drop, pagina de start” | nu are |
| Start | „Start” | „Start” | după logo | link spre `/start`; apare numai pentru proprietar (sau fără sesiune) și nu apare când ești deja pe `/start` | `header-start` |
| Consola | „Consola” | „Console” | după „Start” | link spre `/control`; apare numai dacă sesiunea are meniul consolei și legătura există | `header-console` |
| Notă | „Date de test” | „Test data” | împins la dreapta | text mic, estompat; ascuns vizual (rămâne pentru cititor de ecran) sub 640 px | nu are |
| Limbă | comutatorul RO/EN (3.7) | la fel | dreapta | vezi 3.7 | `lang-ro`, `lang-en` |

Starea fără sesiune: legăturile de proprietar (logo spre `/`, „Start” spre `/start`, fără „Consola”). Telefon (sub 768 px): același rând; logo-ul are zonă de atingere de 44 px; „Date de test” este ascuns vizual. Dacă pe pagină există pastila de conexiune, antetul lasă loc în colțul din dreapta (padding dreapta 2,75 rem pe telefon, 10,5 rem pe ecran lat).

Marca (logo) este un pătrat rotunjit (colțuri de 14 din 56) întunecat (#0B1220), cu contur cyan de 2 unități, în care apare un arc alb deschis care formează litera „C” deschisă spre dreapta și un punct cyan plin în dreapta arcului. Pe telefon și în antet are 1,6 rem; în bara laterală lată 2,75 rem.

### 3.2 Cadrul consolei, ecran lat (768 px și peste)

Cadrul se aplică tuturor paginilor din `/control` și `/consola` (Event Control are zona „control”, restul zona „consola”), precum și paginilor `/start`, `/echipa` și `/program` când sesiunea are meniul. Este un container flexibil (rând pe ecran lat, coloană pe telefon): bara laterală stânga, apoi coloana paginii.

**Bara laterală** (lățime 13,25 rem, lipită sus, înălțime ecran minus banda „Demo”, derulează singură, margine dreapta fină, fundal „sunken”). `data-testid="app-sidebar"`. De sus în jos:

1. **Marca.** Pictograma de marcă (2,75 rem) și cuvântul „Cue Drop” scris cu litere mici, cu un punct de mijloc „·” cyan între „cue” și „drop” („cue·drop”, 22 px, greutate 600); nume accesibil „Cue Drop”. Dedesubt, în majuscule mici (10 px, spațiere 0,06 em): „Event Operations” (EN: „Event Operations”).
2. **Evenimentul curent** (`sidebar-event`). Un card mic: un pătrat cu inițialele evenimentului (primele litere ale primelor două cuvinte, majuscule), numele evenimentului și o linie de detaliu. Pentru evenimentul demo: numele este partea dinaintea primului „ · ” din eticheta dispunerii hărții active, iar detaliul este restul (pentru dispunerea implicită: nume „Beach, Please!”, detaliu „NIBIRU, Costinești”; pentru dispunerea „Teren generic”: nume „Teren generic”, detaliu „Date de test” / EN „Test data”). Pentru un eveniment pregătit: numele lui și detaliul „Eveniment în pregătire” / EN „Event in preparation”. Dacă sesiunea poate gestiona evenimente (proprietar, organizator) cardul este link spre `/consola/evenimente`, cu un chevron la dreapta și nume accesibil „Evenimentul curent: <nume>. Deschide lista de evenimente” / EN „Current event: <name>. Open the list of events”; altfel este un text simplu cu nume accesibil „Evenimentul curent: <nume>” / EN „Current event: <name>”.
3. **Grupurile de meniu** (vezi 4.4 pentru intrări). Fiecare grup (`nav-group-<id>`, atribut `data-open`) are un buton de antet (`nav-group-btn-<id>`, `aria-expanded`, `aria-controls="nav-list-<id>"`, text eticheta grupului, chevron care se rotește când e pliat) și o listă (`id="nav-list-<id>"`, `data-open`). Fiecare intrare: pictograma de linie (1 rem) și eticheta; link; intrarea paginii curente are `aria-current="page"`, fundal tentă cyan, text cyan, contur interior cyan, greutate 600. Înălțime rând 1,6875 rem (2,125 rem sub 768 px; 44 px pe ecran atins).
4. **Instrumentele.** Titlul „Instrumente” / EN „Tools” (majuscule mici, 11 px) și lista celor cinci unelte (vezi 4.4), sub grupuri, aceeași înfățișare de rând.
5. **Sesiunea** (`sidebar-user`), lipită jos, mereu în vedere: pătrat cu pictogramă de persoană, numele rolului („Proprietar”, „Organizator”, „Echipă”, „Artist”, „Client”, „Post” / EN „Owner”, „Organiser”, „Team”, „Artist”, „Client”, „Post”) și sub el un punct verde cu nota „Date de test” / EN „Test data”; nume accesibil „Sesiunea ta” / EN „Your session”.

**Coloana paginii.** De sus în jos: bara de sus (3.3), ținta „Sari la conținut”, apoi pagina. În consolă (zona „consola”) pagina stă într-un container cu margini standard; în Event Control pagina umple tot ecranul fără container. În jurul paginii stau linia evenimentului activ și poarta de eveniment (3.8). Pastila de conexiune (3.6) stă fixă în colțul dreapta-sus (pe ecran lat) și bara de sus își lasă loc (padding dreapta 11 rem).

**Legătura „Sari la conținut”** (`skip-link`): primul lucru la care ajunge Tab pe orice pagină de consolă, înaintea meniului. Este ascunsă în afara ecranului (mutată în sus) până primește focusul; când îl primește apare în colțul stânga-sus (buton cu fundal „raised”, text 14 px, înălțime 44 px). Text „Sari la conținut” / EN „Skip to content”. Enter duce focusul la ținta de după bara de sus (un element fără oprire proprie în ordinea Tab), deci următorul Tab este primul control al paginii, nu un control din meniu sau din bara de sus.

Zona consolei își marchează rădăcina cu `data-zona` și clasa zonei; doar acest cadru folosește marcajul (nicio altă piesă nu trebuie să-l repete).

Stările cadrului: **încărcare**: cât citirea sesiunii și a magaziei nu a răspuns, bara laterală se desenează fără nicio intrare marcată și fără cardul de eveniment și sesiune, iar bara de sus se desenează ca un rând gol cu aceeași înălțime (nu poate fi apăsat). **Eroare**: cadrul nu are ecran de eroare propriu; o pagină care eșuează are pagina ei de eroare. **Fără drept**: sesiunea unui post nu are meniu (nici bară laterală, nici bară de file); un rol fără drept pe console nu ajunge aici (poarta). **Panou al peretelui regiei**: vezi 3.5.

### 3.3 Bara de sus a consolei

Doar pe ecran lat (768 px și peste); pe telefon este ascunsă (telefonul are 3.4). Nu este lipită (o tabelă își ține singură antetul sus). `data-testid="shell-topbar"`.

| Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Unde ești | „Cue Drop” apoi „/” apoi eticheta paginii curente (bold); nume accesibil al navigației „Unde ești” | „Where you are” | stânga | text; pagina curentă are `aria-current="page"` | `shell-crumb` |
| Loc pentru firimitura paginii | o firimitură a paginii (dacă pagina are una) este mutată aici, în locul etichetei de mai sus, după „Cue Drop” și un „/” | | după „Unde ești” | vezi 5.1 CAD-21 | atributul `data-crumb-slot` |
| Salt rapid | câmp text cu pictograma de lupă, substituentul „Caută în Cue Drop…” și insigna „⌘K” (nu se citește) | „Search Cue Drop…” | dreapta | vezi 3.3.1 | `quickjump` |
| Limbă | comutatorul RO/EN | | extrema dreaptă | vezi 3.7 | `lang-ro`, `lang-en` |

Eticheta paginii curente este cea mai lungă intrare din meniu și unelte ale cărei cale se potrivește (vezi CAD-17); dacă pagina nu e în meniu (de exemplu `/consola/departament/x`), „Unde ești” arată doar „Cue Drop”.

Pentru o sesiune fără meniu (post) bara nu are câmpul de salt rapid, dar are „Unde ești” (doar „Cue Drop”) și limba.

#### 3.3.1 Salt rapid

Câmp combobox (`role=combobox`, `aria-autocomplete=list`, `aria-expanded`, `aria-controls` spre listă, `aria-activedescendant` spre rândul marcat; lungimea maximă a textului 80). Nume accesibil: „Caută o pagină, un om, un post sau un loc” / EN „Search a page, a person, a post or a place” (cu găsire pe server) sau, fără găsire, „Caută o pagină din meniu” / EN „Search a page of the menu”. Lățime între 11 și 17,5 rem, fundal „canvas”, contur interior 1 px; la focus contur cyan și inel.

Panoul (apare când câmpul are focus, la clic sau după ⌘K): lățime minimă 23 rem, înălțime maximă 30 rem sau 74% din ecran, translucid, cu umbră de nivel 3. De sus în jos:

1. Antet: titlul „Caută în Cue Drop” / EN „Search Cue Drop” (19 px) și sub el „Pagini, oameni, posturi, locuri, contracte, parteneri și decizii” / EN „Pages, people, posts, places, contracts, partners and decisions” (cu găsire) sau „Navigare rapidă în meniul tău” / EN „Quick jump through your menu” (fără găsire).
2. Lista (`role=listbox`, `quickjump-list`, `aria-busy` cât se caută; atributul `data-found` cu numărul de rezultate găsite pe server când s-a răspuns). Titlul grupului de pagini „Pagini” / EN „Pages” apare numai când există și rezultate găsite. Fiecare pagină: rând `role=option` (`quickjump-option-<slug>`) cu pictograma intrării, eticheta și grupul („Acum”, „Oameni și acces”, „Bani”, „Fani și conținut”, „Platformă” sau „Instrumente”), plus o săgeată „Enter” la dreapta; rândul marcat (`aria-selected=true`) are fundal cyan întunecat și contur cyan. Rândurile găsite pe server stau sub pagini, câte un grup cu titlu (`quickjump-kind-<fel>`): „Oameni”, „Posturi”, „Departamente”, „Locuri pe hartă”, „Contracte”, „Parteneri”, „Decizii” / EN „People”, „Posts”, „Departments”, „Places on the map”, „Contracts”, „Partners”, „Decisions”. Fiecare rezultat (`quickjump-hit-<fel>`, atributul `data-href` cu adresa) are titlu și o notă publică scurtă la dreapta.
3. Rânduri speciale: „Se caută…” / EN „Searching…” cât timp serverul nu a răspuns pentru textul curent; „Căutarea nu a răspuns. Paginile din meniu rămân în listă.” / EN „The search did not answer. The pages of the menu stay in the list.” la eroare; „Nimic cu acest nume.” / EN „Nothing with this name.” când nu e nici o pagină și nici un rezultat și nu se caută (cu găsire), respectiv „Nicio pagină cu acest nume.” / EN „No page with this name.” (fără găsire).
4. O regiune de stare invizibilă (`quickjump-status`, `role=status`) care, după ce serverul a răspuns, spune „Rezultate: <n>” / EN „Results: <n>” (n numără paginile plus rezultatele găsite); altfel este goală.

Tastatură: ⌘K sau Ctrl+K oriunde în pagină (fără Alt și fără Shift) duce focusul în câmp, selectează textul și deschide panoul. Săgeată jos / sus mută rândul marcat circular (prima apăsare deschide panoul dacă era închis). Home / End (cu panoul deschis) merg la primul / ultimul rând. Enter deschide rândul marcat (dacă panoul e deschis și are rânduri). Escape închide panoul și golește textul; dacă panoul e deja închis și textul gol, scoate focusul din câmp. La pierderea focusului panoul se închide și textul se golește. Rândul marcat rămâne în vedere (derulare minimă). Apăsarea pe un rând nu ia focusul câmpului înainte de clic. Rândul marcat revine la primul când se schimbă textul.

Mouse: trecerea cu cursorul marchează rândul; clicul deschide: pagină sau rezultat, apoi panoul se închide și textul se golește.

### 3.4 Cadrul consolei pe telefon (sub 768 px)

Bara laterală se reduce la rândul mărcii (marca mică și cuvântul „Cue Drop”, sub forma antetului), iar cardul de eveniment, grupurile, sesiunea și bara de sus dispar; în locul lor:

**Bara de file** (`mobile-nav`): fixată jos, deasupra benzii „Demo”, înălțime 3,25 rem, solidă (nu translucidă), cu margine sus. Patru fișe de aceeași lățime:

| Filă | Etichetă RO | Etichetă EN | Acțiune | data-testid |
|---|---|---|---|---|
| 1 | „Event Control” | „Event Control” | link spre `/control` | `mobile-tab-harta` |
| 2 | „Ce arde azi” | „Hot right now” | link spre `/consola/semnale` | `mobile-tab-ce-arde-azi` |
| 3 | „Mesaje” | „Messages” | link spre `/consola/mesaje` | `mobile-tab-mesaje` |
| 4 | „Mai mult” | „More” | deschide foaia | `mobile-more` (cu `aria-haspopup=dialog` și `aria-expanded`) |

Primele trei sunt primele trei intrări ale grupului „Acum” (în ordinea lui), cu pictograma intrării deasupra etichetei. Fila paginii curente are `aria-current="page"`, pictograma pe pastilă cyan; dacă pagina curentă nu este una din cele trei file, este marcată „Mai mult” (`data-current=true`). Când Event Control este în modul ecran complet (`?ecran=complet`) bara de file este ascunsă.

**Foaia „Mai mult”** (`mobile-sheet`, `role=dialog`, `aria-modal=true`, nume „Meniu” / EN „Menu”): se ridică de jos peste banda „Demo”, înălțime maximă 80% din ecran, colțuri sus rotunjite, cu mâner (o linie scurtă) și o perdea întunecată în spate (apăsarea pe perdea închide). Antet cu titlul „Meniu” / EN „Menu” și butonul de închidere cu nume „Închide meniul” / EN „Close the menu”. Corpul derulează: cele cinci grupuri (aceleași ca în bara laterală, cu `mnav-group-<id>`, `mnav-group-btn-<id>`, `mnav-list-<id>`, rânduri de 44 px și text 15 px), apoi „Instrumente” cu cele cinci unelte, apoi un rând cu eticheta „Limba” / EN „Language” și comutatorul RO/EN. Foaia ia focusul (primul control), ține Tab înăuntru, se închide la Escape, la atingerea perdelei, la butonul de închidere și când se schimbă adresa; la închidere focusul se întoarce la butonul „Mai mult”.

În Event Control pe telefon comutatorul de limbă este în meniul „…” din antetul camerei (vezi modulul 08), într-un bloc „Limba” care apare doar pe telefon.

### 3.5 Bannerele și panoul peretelui

**Banda „Demo”** (`role=note`, atributul `data-demo-banner`): fixată jos pe toată lățimea, înălțime 2,25 rem (plus marginea de siguranță), text centrat de 12 px în culoarea terțiară, material translucid cu estompare, margine sus fină, strat deasupra tuturor (cel mai de sus strat). Text: „Demo HACKSTAGE · nu este magazinul oficial” / EN „HACKSTAGE demo · not the official shop”. Apare pe fiecare pagină, inclusiv pe pagina de parolă și în magazin; pe telefon în consolă bara de file stă deasupra ei și amândouă folosesc același material solid (nimic nu se citește prin ele). Aceeași frază este folosită și de paginile de răspuns fără React (vezi 5.4) și de subsolul magazinului.

**Banda „doar-citire”** (`readonly-banner`, `role=status`): primul element al paginii, deasupra antetului, text centrat, 14 px, greutate 600, culoare avertisment (chihlimbar) pe fond „sunken” cu margine jos chihlimbar. Text: „Modul doar-citire e pornit: nimeni în afară de proprietar nu poate schimba date acum.” / EN „Read-only mode is on: nobody but the owner can change data right now.” Se vede numai cât serverul spune că modul e pornit (vezi 5.3). Fără sesiune sau la orice răspuns fără succes: nu se desenează.

**Panou al peretelui regiei:** când o pagină se încarcă într-un panou al peretelui (adresa are parametrul `in=perete` sau fereastra cadrului se numește „perete”), documentul primește atributul `data-pane`; tot ce poartă atributul `data-hide-in-pane` (antetul de site, banda „Demo”, banda „doar-citire”, bara laterală, bara de sus, bara de file, linkul „Sari la conținut”) dispare, iar spațiul de jos al corpului devine zero. Se schimbă doar așezarea; nicio decizie de acces nu citește marcajul. Numele „perete” al cadrului rămâne în `window.name`, așa că marcajul supraviețuiește linkurilor urmate în panou. Linkurile spre pagini se transformă în același mod adăugând `in=perete` și păstrând interogarea și fragmentul, fără a-l adăuga de două ori (vezi 4.1).

### 3.6 Pastila de conexiune

Pastila arată dacă ecranul primește actualizări și cât de vechi este ce se vede. Se desenează în cadrul consolei (organizator, proprietar, post) și în ecranele care o cer. `data-testid="live-dot"`.

Aspect: pilulă mică (12 px, înălțime 1,125 rem) cu punct verde („bună”), fond „sunken”, contur interior; pe ecran lat este fixă în colțul dreapta-sus (sus 0,75 rem, dreapta 1 rem, strat „live”), pe telefon în rândul mărcii. Pe o pagină fără bară laterală, pe telefon, când e bine, rămâne doar punctul (textul rămâne pentru cititor de ecran).

Stările (atribut `data-state`; `data-online` fals doar la „reconnecting” și „stale”):

| Stare | Când | Text RO | Text EN | Aspect |
|---|---|---|---|---|
| `connecting` | nici o citire nu a răspuns încă | „se conectează…” | „connecting…” | punct verde |
| `fresh` | ultima citire a reușit | „actualizat acum <n> s” | „updated <n> s ago” | punct verde |
| `refreshing` | fila tocmai a revenit, citirea e pe drum | „se actualizează…” | „updating…” | punct verde |
| `paused` | fila este ascunsă | „în pauză” | „paused” | punct verde |
| `reconnecting` | ultima citire a eșuat, datele sunt încă recente | „se reconectează…” | „reconnecting…” | punct gol, fond „sunken”, text secundar |
| `stale` | datele au 15 secunde sau mai mult | „date vechi de <n> s” sub 120 s, apoi „date vechi de <n> min” (minute întregi, rotunjite în jos) | „data <n> s old” / „data <n> min old” | ton de avertisment, un triunghi cu semn de exclamare și textul, nu doar culoarea |

Titlul (tooltip): la `stale` „Ce vezi pe ecran poate fi depășit: nu au mai sosit date. Încerc din nou.” / EN „What you see may be out of date: no data has arrived. Trying again.”; altfel, cât e „online”, „Se actualizează singur” / EN „Updates by itself”; altfel „Conexiunea s-a întrerupt, încerc din nou” / EN „The connection dropped, trying again”. Pentru cititor de ecran (regiune `aria-live=polite`, ascunsă vizual) se citesc schimbările de stare, nu secundele: „Conexiunea merge, ecranul se actualizează.” / EN „The connection works, the screen is updating.”; „Conexiunea s-a întrerupt, încerc din nou.” / EN „The connection dropped, trying again.”; „Datele de pe ecran sunt vechi.” / EN „The data on screen is old.”. Peretele regiei folosește o variantă care ține doar de „a mers ultima citire”: „Online” / „Offline” (cheile `ctl.online`, `ctl.offline` din modulul 08).

Notificările de sub pastilă (cardurile „Cue Drop <oră>”) aparțin notificărilor live descrise în [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md); aici contează doar că pastila și ele sunt desenate de aceeași componentă a cadrului.

### 3.7 Comutatorul de limbă

Control segmentat cu două opțiuni (grup `role=radiogroup` cu numele „Limba” / EN „Language”; fiecare opțiune `role=radio`, `aria-checked`): „RO” (`lang-ro`, atributul `lang="ro"`) și „EN” (`lang-en`, `lang="en"`), cu un indicator care alunecă sub opțiunea aleasă (fundal cyan întunecat, contur cyan, text cyan). Lățime minimă 6,75 rem în bara de sus; pe ecran atins fiecare opțiune are lățime minimă 44 px.

Acțiune: apăsarea pe limba deja aleasă nu face nimic. Altfel comutatorul se dezactivează cât durează schimbarea, cere serverului să seteze cookie-ul `scena_lang` (vezi 5.2.1) și apoi reîmprospătează pagina curentă fără a o reîncărca complet, deci textul vine de pe server în limba nouă. Locuri unde este: antetul de site, bara de sus a consolei, foaia „Mai mult” (telefon), meniul „…” al lui Event Control (telefon), antetul magazinului, pagina `/eu` și paginile ei, telecomanda de prezentare, pagina acreditării mele.

### 3.8 Linia evenimentului activ și poarta de eveniment

Se desenează în consola organizatorului (proprietar sau organizator, doar dacă există și alt eveniment decât cel demo; altfel nimic). `data-testid="event-bar"`, cu atributul `data-event` (valoarea „demo” sau id-ul evenimentului).

- **Eveniment pregătit activ** (sus, deasupra paginii, notă cyan cu `role=status`, nume accesibil „Evenimentul în care lucrezi” / EN „The event you are working in”): „Lucrezi în evenimentul „<nume>”, în pregătire. Harta, telemetria și încasările sunt ale evenimentului de demo.” / EN „You are working in the event "<name>", in preparation. The map, the telemetry and the revenue belong to the demo event.”, link „Evenimente” / EN „Events” spre `/consola/evenimente`, buton „Înapoi la evenimentul de demo” / EN „Back to the demo event” (`event-back`), care întoarce evenimentul demo și te duce la aceeași pagină (calea curentă, dacă e sigură, altfel `/consola/evenimente`).
- **Evenimentul demo activ** (jos, sub pagină, o linie liniștită cu margine sus, nu pe Event Control și nu pe paginile evenimentelor): „Evenimentul activ: demo. Mai ai <n> în pregătire.” / EN „The active event: demo. You have <n> in preparation.” și link „Evenimente”.

**Poarta de eveniment** (`demo-only`): când un eveniment pregătit este activ și pagina nu citește evenimentul activ, pagina nu se desenează; apare un card: titlul „Pagina asta arată doar evenimentul de demo” / EN „This page shows the demo event only”, textul „Harta, telemetria, încasările și restul consolei se calculează din evenimentul de demo. Evenimentul „<nume>” e în pregătire și nu are încă date pentru ele, așa că nu le arătăm sub numele lui.” / EN „The map, the telemetry, the revenue and the rest of the console are worked out from the demo event. The event "<name>" is in preparation and has no data for them yet, so we do not show them under its name.”, o notă „Ce poți face aici pentru „<nume>”: pregăti structura, adăuga oameni, trimite invitații, vedea acreditările și lista „Gata de lucru”.” / EN „What you can do here for "<name>": prepare the structure, add people, send invitations, see the accreditations and the "Ready to work" list.”, butonul „Înapoi la evenimentul de demo” (`demo-only-back`) și butonul fantomă „Deschide evenimentul „<nume>”” / EN „Open the event "<name>"”. Paginile care citesc evenimentul activ (se desenează normal) sunt cele de sub `/consola/oameni`, `/consola/acreditari`, `/consola/evenimente` și `/consola/departament`. Fără cookie de eveniment poarta nu face nimic.

### 3.9 Pagina „nu există”

Una singură pentru: orice adresă fără pagină (stare HTTP 404) și orice pagină care se retrage cu „nu există” (o pagină a altcuiva, o pagină fără drept; în aceste cazuri starea HTTP rămâne 200 pentru că răspunsul a început deja, dar pagina este aceeași). Titlul documentului: „Pagina nu există · Cue Drop” / EN „Page not found · Cue Drop”.

Conținut (`not-found`), un card centrat vertical și orizontal, lățime „formular” (28 rem):

| Element | RO | EN | data-testid |
|---|---|---|---|
| Etichetă mică | „Eroare 404” | „Error 404” | |
| Titlu (h1) | „Pagina nu există” | „Page not found” | |
| Text | „Adresa nu există sau nu e deschisă pentru rolul tău.” | „This address does not exist, or it is not open to your role.” | |
| Buton | vezi mai jos | | `not-found-home` |

Textul este același pentru „nu există” și pentru „nu e a ta”, ca pagina să nu confirme niciodată că un departament sau o pagină a altcuiva există. Butonul are o singură destinație: pentru o sesiune de rol, pagina ei de pornire (aceeași regulă ca logo-ul antetului) cu textul „Înapoi la pagina ta” / EN „Back to your page”; pentru proprietar sau fără sesiune, `/start` cu același text, cu două excepții: în consolă (orice adresă sub `/consola`) butonul duce la `/control` cu textul „Înapoi la Event Control” / EN „Back to Event Control”; în pagina unui clip Jackpot care nu există duce la `/consola/studio/jackpot` cu „Înapoi la Jackpot UGC” / EN „Back to Jackpot UGC”. În consolă pagina se desenează în interiorul cadrului (nu ca pagină întreagă).

### 3.10 Turul ghidat „Prezentare în 5 minute”

Scop: prezentatorul parcurge cu juriul tot produsul fără să apese nimic în afară de „Înainte”. Turul este un strat deasupra paginilor: un inel în jurul elementului important și un card cu textul.

#### 3.10.1 Unde se pornește

| Loc | Element | RO | EN | data-testid |
|---|---|---|---|---|
| Pagina `/start` (prima acțiune a paginii) | buton principal, mărime medie | „Prezentare în 5 minute” | „5-minute tour” | `tour-start` |
| Pagina `/regie`, fila „Prezentare”, rândul „Prezentarea ghidată” | buton secundar mic | la fel | la fel | `tour-start` |
| Meniul „…” din antetul lui Event Control, numai dacă sesiunea poate schimba ceasul (proprietar, organizator) | buton în meniu | la fel | la fel | `tour-start` |

Sugestia butonului (atributul `title`): „Turul ghidat prin cele trei părți: bilete, organizare și engagement” / EN „A guided walk through the three parts: tickets, organisation and engagement”. Pe `/start` cardul din jurul butonului are titlul „Prezentarea ghidată” / EN „The guided presentation” și textul „<n> pași, cam <min> minute. Nu scrie nimic în date.” / EN „<n> steps, about <min> minutes. It writes nothing to the data.” cu n = 14 și min = 5 (14 pași de 21 de secunde fac 294 de secunde, rotunjit la minute întregi, cel puțin 1). Pe `/regie` rândul are titlul „Prezentarea ghidată” și textul „Turul prin produs, pas cu pas, fără să scrie în date.” / EN „The tour of the product, step by step, writing nothing to the data.”.

Apăsarea butonului pornește turul la primul pas, cu „Automat” oprit.

#### 3.10.2 Cardul turului

Un card (`tour-card`, `role=region`, nume „Prezentare ghidată” / EN „Guided tour”, atributul `data-step` cu id-ul pasului, atributul `data-dock` cu colțul) fixat pe ecran, lățime 22 rem (sau lățimea ecranului minus 2 rem), în stratul „banner” (80, același cu banda „Demo”); cardul stă deasupra benzii, la 2,9 rem de marginea de jos, nu peste ea. De sus în jos:

1. rând cu două texte: la stânga „<la> din <din>” (`tour-progress`, cifre tabulare; EN „<la> of <din>”), la dreapta „← → pentru pași, Esc oprește” / EN „Use the arrow keys for steps, Esc to stop”;
2. bară de progres fină (3 px, cyan pe „sunken”) plină până la la/din (umplerea crește în 400 ms);
3. eticheta părții (`tour-part`, atributul `data-part`): „Partea 1 din 3 · Bilete”, „Partea 2 din 3 · Organizare”, „Partea 3 din 3 · Engagement” / EN „Part 1 of 3 · Tickets”, „Part 2 of 3 · Organisation”, „Part 3 of 3 · Engagement”;
4. titlul pasului (h2, 17 px, `aria-live=polite`);
5. textul pasului (vezi 3.10.4 pentru alegerea textului);
6. dacă ținta nu e pe ecran: avertismentul `tour-missing` (`role=status`, culoare de urgență): „Elementul nu e pe ecran acum, poate e ascuns de alt panou. Poți continua.” / EN „That element is not on screen right now, another panel may be covering it. You can carry on.”;
7. nota „Turul nu schimbă nimic în date.” / EN „The tour changes nothing in the data.”;
8. rândul de jos: caseta „Automat” / EN „Auto” cu sugestia „Trece singur la pasul următor, după câteva secunde” / EN „Moves to the next step by itself after a few seconds”; la dreapta trei butoane mici: „Oprește” / EN „Stop” (liniștit, `tour-stop`), „Înapoi” / EN „Back” (secundar, `tour-back`, dezactivat la primul pas), „Înainte” / EN „Next” (principal, `tour-next`; la ultimul pas textul devine „Încheie” / EN „Finish”).

Inelul (`tour-ring`, `aria-hidden`, stratul „popover”, 50, nu prinde clicuri): chenar de 2 px cyan, rază de control, strălucire de 4 px în jurul lui, margine de 4 px în afara elementului țintă; invizibil când ținta nu e găsită sau nu e pe ecran; se mută cu o tranziție de 400 ms.

Colțul cardului: stânga-jos (bază), dreapta-jos, dreapta-sus, stânga-sus; stânga-jos și stânga-sus sunt deplasate cu lățimea barei laterale (consola) ca să nu o acopere, în afară de Event Control pe tot ecranul unde bara e acoperită și nu există deplasare. Distanța de la marginea de jos: 2,9 rem (peste banda „Demo”); de sus: 4,2 rem. Pe telefon (sub 640 px) cardul ocupă lățimea ecranului minus 1 rem, jos, fără colțuri. Intrarea cardului: se ridică 8 px și apare în 300 ms; cu „mișcare redusă” nu se animă.

#### 3.10.3 Cei 14 pași

Ordinea este fixă. „Țintă” este valoarea atributului `data-tour` pe elementul de pe pagină, în ordinea preferinței: primul găsit și vizibil (lățime mai mare ca zero) este arătat. „Pagină” este adresa la care se duce turul.

| Nr. | Id | Parte | Pagină | Ținte | Titlu RO / EN | Text RO / EN |
|---|---|---|---|---|---|---|
| 1 | shop | Bilete | `/magazin` | `shop` | „Magazinul de demo” / „The demo shop” | „Magazinul de demo ține locul platformei voastre de bilete: catalog public, plată simulată, nu se încasează nimic. În producție acest pas rămâne la voi, iar Cue Drop doar îl ascultă.” / „The demo shop stands in for your ticketing platform: public catalogue, simulated payment, nothing is charged. In production this step stays with you and Cue Drop only listens to it.” |
| 2 | ticket | Bilete | `/demo/bilet` (redirecționează la biletul de demo) | `ticket` | „Un bilet” / „A ticket” | „Comanda și biletul vin tot din stand-in; în producție le emite platforma voastră, iar Cue Drop adaugă deasupra check-in-ul, ofertele și asistentul.” / „The order and the ticket also come from the stand-in; in production your platform issues them, and Cue Drop adds the check-in, the offers and the assistant on top.” |
| 3 | integrare | Bilete | `/consola/integrare` | `integrare` | „Cum se leagă” / „How it connects” | „Magazinul de mai înainte ține locul platformei voastre. Aici vezi ce intră pe ușa de evenimente, ce adaugă Cue Drop și ce nu este conectat încă.” / „The shop you just saw stands in for your platform. Here you see what comes in through the event door, what Cue Drop adds and what is not connected yet.” |
| 4 | newevent | Organizare | `/consola/evenimente/nou` | `newevent` | „Un eveniment nou” / „A new event” | „Un eveniment nou se face în cinci pași, de la detalii la verificarea finală. Evenimentul de demo activ nu se atinge.” / „A new event is made in five steps, from the details to the final check. The active demo event is never touched.” |
| 5 | people | Organizare | `/consola/oameni` | `people` | „Oamenii” / „People” | „Toți cei care lucrează la eveniment, cu post, departament și stare. Îi adaugi de mână sau dintr-un CSV, cu previzualizare înainte să se scrie ceva.” / „Everybody who works at the event, with post, department and status. You add them by hand or from a CSV, with a preview before anything is written.” |
| 6 | gate | Organizare | `/consola/poarta` | `gate` | „Cititorul de la poartă” / „The gate reader” | „Un bilet și o insignă de staff trec prin același cititor. Răspunsul spune zona permisă sau motivul refuzului.” / „A ticket and a staff badge go through the same reader. The answer says the zone allowed or the reason for the refusal.” |
| 7 | control | Organizare | `/control?ecran=complet` (harta pe tot ecranul) | `map`, apoi `kpi` | „Event Control” / „Event Control” | „Harta pe tot ecranul, cu zonele, cifrele zilei și problemele deschise. Cifrele sunt simulate și poartă eticheta.” / „The map on the whole screen, with the zones, the numbers of the day and the open problems. The figures are simulated and say so.” |
| 8 | qm | Organizare | `/control` | `qm-panel`, apoi `qm` | „Întreabă QM” / „Ask QM” | „QM răspunde din datele evenimentului, cu sau fără cheie de model. Întrebarea e scrisă deja; o trimiți tu cu Enter.” / „QM answers from the event data, with or without a model key. The question is already written; you send it with Enter.” |
| 9 | department | Organizare | `/consola/departament/dep-74` | `department` | „Casa unui departament” / „A department home” | „Fiecare departament are casa lui: oamenii, cererile către alte departamente și, aici, clipurile de aprobat. Acesta e Social și creatori.” / „Each department has its own home: its people, its requests to other departments and, here, the clips waiting for approval. This one is Social and creators.” |
| 10 | montage | Engagement | `/consola/studio/jackpot/montaj` | `montaj` | „Montajul Jackpot” / „Jackpot montage” | „Dintr-o piesă și câteva imagini iese un video vertical, făcut în browserul tău. Sunetul și imaginile de demo sunt făcute în proiect și nu aparțin nimănui.” / „From a song and some pictures comes a vertical video, made in your browser. The demo sound and pictures are made in the project and belong to nobody.” |
| 11 | approval | Engagement | `/consola/studio` | `approval`, apoi `clips` | „Aprobarea” / „Approval” | „Un clip așteaptă un om: șeful Social Media îl aprobă sau îl respinge, iar decizia se înregistrează. Nimic nu pleacă din aplicație.” / „A clip waits for a person: the head of Social Media approves or rejects it, and the decision is recorded. Nothing leaves the app.” |
| 12 | tracked | Engagement | `/consola/studio` | `clips`, apoi `approval` | „Linkul urmărit” / „The tracked link” | „Un clip aprobat primește un link propriu spre magazinul de demo. Aplicația numără deschiderile, coșurile și comenzile care vin prin el.” / „An approved clip gets its own link to the demo shop. The app counts the opens, carts and orders that come through it.” |
| 13 | bucla | Engagement | `/consola/bucla` | `bucla` | „Tabloul Bucla” / „The Bucla dashboard” | „Posesori de bilet, clipuri făcute și aprobate, apoi deschideri, coșuri și comenzi aduse de linkuri. Cifrele sunt cele numărate în aplicație.” / „Ticket holders, clips made and approved, then the opens, carts and orders the links brought. The figures are the ones counted in the app.” |
| 14 | frontrow | Engagement | `/consola/frontrow` | `frontrow` | „Frontrow, misiuni pentru fani” / „Frontrow, missions for fans” | „Frontrow dă fanilor misiuni și un feed unde răspund la postări pentru puncte. Organizatorul aprobă postările; legarea contului și verificarea sunt simulate.” / „Frontrow gives fans missions and a feed where they reply to posts for points. The organiser approves the posts; the account link and the check are simulated.” |

Textele alternative ale cardului (vezi 5.5 pentru când se folosesc):

| Pas | Situație | Text RO | Text EN |
|---|---|---|---|
| 10 montage | „gol”: nici un artist cu model gata | „Niciun artist nu are încă modelul gata, deci nu se poate face un clip. Artistul trimite scanarea, organizatorul o aprobă, iar după scurta antrenare simulată apare aici.” | „No artist has a ready model yet, so no clip can be made. The artist sends the scan, the organiser approves it, and after the short simulated training the artist shows up here.” |
| 11 approval | „gol”: nici un clip nu așteaptă aprobarea | „Niciun clip nu așteaptă aprobarea acum. Fă un clip în Montaj și trimite-l la aprobare, apoi revino aici.” | „No clip is waiting for approval right now. Make a clip in the montage and send it for approval, then come back here.” |
| 11 approval | „făcut”: un clip a fost deja aprobat | „Un clip a fost deja aprobat, de aceea coada e goală. Treci la pasul următor, să vezi linkul lui urmărit.” | „A clip was already approved, which is why the queue is empty. Go on to the next step to see its tracked link.” |
| 12 tracked | „gol”: nici un clip aprobat | „Încă nu e aprobat niciun clip, deci nu există un link urmărit. Fă un clip în Montaj, apoi aprobă-l.” | „No clip is approved yet, so there is no tracked link. Make a clip in the montage, then approve it.” |
| 14 frontrow | „gol”: nici o postare și nici o propunere nu așteaptă | „Nicio postare și nicio propunere nu așteaptă acum. Un fan trimite un link din Frontrow și apare aici, în coadă.” | „No post and no proposal is waiting right now. A fan sends a link from Frontrow and it shows up here, in the queue.” |

Pasul 8 scrie în câmpul lui QM întrebarea pregătită „Ce probleme avem?” / EN „What problems do we have?” (prima din cele cinci întrebări pregătite ale lui QM) și nu o trimite. Pașii 11 și 12 sunt pe aceeași pagină, dar cu ținte în ordine inversă.

Elementele-țintă cu stare: pe pagina `/consola/studio` cardul coadei de aprobare poartă `data-tour="approval"`; când coada e goală are și `data-tour-empty="true"`, iar când un clip a fost aprobat are `data-tour-done="true"`. Cardul listei de clipuri poartă `data-tour="clips"` și, când nici un clip nu are link urmărit, `data-tour-empty="true"`. Pe montaj elementul cu `data-tour="montaj"` poartă `data-tour-empty="true"` când nici un artist nu are model gata. Pe `/consola/frontrow` elementul cu `data-tour="frontrow"` poartă `data-tour-empty="true"` când nici coada postărilor, nici cea a propunerilor nu are ceva. Aceste atribute sunt contractul dintre pagini (module 06, 12, 26, 29, 31, 33) și tur.

Alte ținte pe care turul le caută (în ordinea din tabel): `shop` pe secțiunea cu bilete din magazin; `ticket` pe cardul biletului; `integrare` pe pagina Integrare; `newevent` pe cardul primului pas al evenimentului nou; `people` pe cadrul paginii Oameni; `gate` pe cititorul de la poartă; `map` pe cadrul hărții din Event Control; `kpi` pe rândul cifrelor; `qm` pe balonul QM și `qm-panel` pe panoul lui; `department` pe pagina unui departament; `bucla` pe cardul pâlniei; `frontrow` pe coada de aprobare. Pe Event Control mai există ținte folosite de alte scenarii (`source`, `issues`, `time`, `safety-panel`), dar nici un pas din cei 14 nu le cere.

#### 3.10.4 Stări ale cardului

- **Normal:** titlul și textul pasului.
- **Țintă negăsită** (nu e pe pagină după 4 secunde): apare și avertismentul „Elementul nu e pe ecran acum…”.
- **Gol:** când elementul găsit, sau un părinte al lui, are `data-tour-empty="true"` și pasul are text „gol”, textul pasului este înlocuit cu cel „gol”.
- **Făcut:** când elementul găsit, sau un părinte al lui, are `data-tour-done="true"` și pasul are text „făcut”, textul „făcut” are întâietate față de „gol”.
- **Indisponibil:** un pas poate cere emițătorul demo pornit; fără el cardul spune de ce și „Înainte” merge mai departe. Cei 14 pași de acum nu au o astfel de cerință; mecanismul rămâne (vezi CAD-35).
- **Telefon:** vezi 3.10.2.
- **Ultimul pas:** butonul „Înainte” devine „Încheie”; apăsat, turul se oprește și cardul dispare.

### 3.11 Biblioteca de componente de design

Nu are pagină proprie: componentele sunt descrise aici ca piese pe care toate celelalte module le folosesc. Valorile (culori, mărimi, raze) sunt în 4.5. Fiecare piesă trebuie să existe, cu variantele și stările de mai jos.

| Componentă | Ce este | Variante | Stări și reguli |
|---|---|---|---|
| Buton | acțiune apăsabilă | `primary` (umplere cyan cu luciu, text închis), `secondary` (grafit, contur), `quiet` (doar text cyan), `destructive` (tentă roșie); mărimi `sm` (1,75 rem), `md` (2,25 rem), `lg` (2,75 rem); opțional „sticlă” (material translucid, pentru butoane peste hartă); varianta link arată la fel | apăsat: scară 0,97 în 100 ms; dezactivat: opacitate 0,45; focus de tastatură: contur de 2 px cyan, decalat 2 px, peste orice umbră de variantă; pe ecran atins zona de atingere minimă 44 px |
| Buton pictogramă | buton rotund 2 rem | | nume accesibil obligatoriu (și tooltip); hover „raised” |
| Insignă | etichetă mică | tonuri `neutral`, `brand`, `ok`, `warn`, `scarlet`, `live`; formă pilulă opțională; vechile nume (`accent`, `success`, `error`) se mapează pe `brand`, `ok`, `scarlet` | `scarlet` și `live` doar pentru urgență |
| Card | suprafață grafit cu sclipire fină sus-jos, contur de 1 px, rază 14 px | interactiv (se ridică 1 px și umbră de nivel 2 la hover, scară 0,97 la apăsare), selectat (contur și fond cyan), ton „urgent” (contur roșu estompat) | trei niveluri de text în card: titlu (15 px, 600), subtitlu (13 px), corp (12 px, culoare terțiară) |
| Panou | card cu antet propriu (titlu 19 px, subtitlu, acțiune la dreapta) și corp | „flush” (corp fără padding, pentru tabel), ton „urgent” | unitatea din care e făcută fiecare pagină |
| Câmp | input, select, textarea | mărime mică pentru select | substituent terțiar; hover contur mai deschis; focus contur cyan plus inel; invalid contur roșu; dezactivat opacitate 0,55; pe ecran atins înălțime 44 px |
| Etichetă de câmp | etichetă deasupra unui control | | text subtitlu |
| Comutator | buton `role=switch` | | oprit fond neutru, pornit verde; nume accesibil obligatoriu |
| Segmentat și file | control cu 2 sau mai multe opțiuni, cu indicator care alunecă | `radiogroup` (alegere) sau `tablist` (file; săgețile stânga-dreapta aleg vecinul și mută focusul, Home și End merg la capete, doar fila aleasă e în ordinea Tab); ton „avertisment” (alegerea e chihlimbar, pentru simulare) | |
| Filtre-link | file care sunt linkuri (adresa poartă alegerea) | pilule, cea curentă cu tentă cyan; opțional pe un rând care derulează lateral, cu cea curentă adusă în vedere | |
| Secțiuni cu file | secțiunile unei pagini lungi | pe ecran lat stau una sub alta cu linkuri de salt deasupra; pe telefon (sau oricând, la cerere) devin file, una pe ecran, celelalte rămân montate dar ascunse; adresa cu `#id` deschide secțiunea | prima desenare e decisă de stilul paginii, ca nimic să nu sară |
| Tabel | card cu antet lipit, rânduri cu linie fină, rând evidențiat la hover (doar cu mouse) | coloană numerică (aliniere dreapta, cifre tabulare), „bare” (fără chenar propriu, în interiorul unui card), limită pe telefon 10, 15 sau 20 rânduri, câmp de căutare | pe telefon (sub 640 px) devine o listă grupată de rânduri pe două linii; rolurile celulelor: `primary` (numele), `value` (numărul), `meta` (o linie), `action` (acțiunea), `detail` (doar pe ecran lat); numele coloanei este scris pe fiecare celulă în afară de prima (la randare); un `meta` „etichetat” primește numele coloanei în față |
| Buton „mai multe rânduri” | sub un tabel lung pe telefon | | „Arată încă <n>” / EN „Show <n> more” sau „Arată restul rândurilor” / EN „Show the remaining rows” (`table-more`); dispare după apăsare |
| Căutare în tabel | câmp deasupra tabelului | | substituent și nume „Caută în tabel” / EN „Search the table” (`table-search`); ascunde rândurile care nu conțin textul (fără cerere); o regiune de stare (`table-search-status`) spune „Rânduri găsite: <n>” / EN „Rows found: <n>” când textul nu e gol, altfel e goală; când textul nu e gol rândurile reținute pe telefon se deschid |
| Foaie | panou care alunecă dintr-o margine (stânga, dreapta, jos) pe material translucid, rază 18 px, umbră de nivel 3 | `from` stânga, dreapta, jos; „în ieșire” | nu întunecă și nu blochează ce e în spate |
| Antet de foaie | titlu (17 px), subtitlu opțional, buton de închidere | | nume de închidere obligatoriu |
| Perdea | strat întunecat (62% opacitate) | | doar pentru o sarcină modală (confirmare distructivă, foaia de pe telefon) |
| Dialog de confirmare | `role=alertdialog`, `aria-modal`, titlu, linie liniștită, corp, acțiuni | ton „distructiv” sau „principal” | focusul pornește pe butonul sigur („Renunț”), Tab rămâne înăuntru, Escape și clicul pe perdea închid, buton de închidere în colț (`dialog-close`, nume „Închide” / EN „Close”), la închidere focusul se întoarce la ce l-a deschis; textul implicit al butonului sigur „Renunț” / EN „Cancel” |
| Buton cu confirmare | buton de trimitere care întreabă întâi | | verificările browserului (câmp obligatoriu) vorbesc înaintea întrebării; „Da” trimite același formular cu acest buton ca trimițător; fără scripturi trimite direct |
| Foaie-formular (buton care deschide un formular în foaie) | pentru formulare secundare | | pe telefon se ridică de jos peste banda „Demo”, pe ecran lat stă la mijloc; ia focusul, ține Tab înăuntru, se închide la Escape, la butonul de închidere și la clic lângă ea; ce s-a scris se pierde la închidere; `form-sheet` |
| Popover | buton care deschide un panou sub el | aliniere stânga sau dreapta | crește din colțul butonului; se închide la Escape (și focusul se întoarce la buton), la clic în afară și când Tab iese din el; `role=dialog` cu numele butonului |
| Meniu „Mai multe acțiuni” | popover cu buton „…” | | nume accesibil „Mai multe acțiuni” / EN „More actions” |
| Tooltip | sugestie după 350 ms de hover sau focus | | copilul își păstrează numele accesibil |
| Notă | bandă colorată cu mesaj | tonuri `neutral`, `brand`, `ok`, `warn`, `scarlet` | |
| Toast | card translucid care cade de sus | pliat (doar titlul, pe un rând) | |
| Stare goală | titlu, subtitlu opțional (max 28 de caractere pe rând), acțiune opțională | | centrat |
| Schelet | dreptunghi cu strălucire care curge | pagină cu 3 rânduri implicit | `role=status`, nume „Se încarcă” / EN „Loading” |
| Cifră (KPI) | etichetă, valoare mare (32 px, tabulară), o linie de detaliu | text în loc de număr (valoare 17 px), „hint” (detaliul apare doar la hover sau focus) | o valoare lipsă („n/a”, „-” sau goală) se desenează ca o liniuță discretă cu „n/a” pentru cititor de ecran, niciodată un număr inventat |
| Rând de cifre | grilă de carduri cu cifre | „kpi” (31 px, cel mult patru), „compact” (trei pe rând pe telefon, fără detaliu) | o cifră poate fi link spre partea paginii pe care o numără |
| Listă de definiții | termen (terțiar) și valoare | „perechi” (pe telefon termenul stânga, valoarea dreapta) | |
| Pași (Stepper) | coș, plată, confirmare | pași făcuți (tentați), curent (umplut, `aria-current=step`), viitori | |
| Cronologie | linie verticală cu puncte | ton al punctului: `brand`, `ok`, `scarlet`, `neutral` | titlu, detaliu, oră |
| Firimitură | „unde sunt” | ultimul element e pagina curentă | în consolă este mutată în bara de sus (CAD-21); în alt loc stă deasupra titlului; nume „Pagina” / EN neschimbat |
| Antet de pagină | titlu (31 px), o linie de subtitlu (poate fi bloc), acțiune principală la dreapta | | subtitlul poate conține `details` |
| Container de pagină | lățime maximă din scara de tokeni | `wide` 80 rem, `page` 64 rem, `narrow` 40 rem, `form` 28 rem, `full`; „flush”; eșalonare la prima încărcare | |
| Separare în două (Split) | coloană principală și panou de context pe dreapta | „aside first” | sub principală pe ecrane înguste |
| Rând numerotat | număr în pătrat cyan, titlu, subtitlu, sfârșit | ton `urgent`, `warn`, „făcut” (opacitate 0,62) | |
| Link-card de context și bloc de context | cardul din panoul de context | | chevron cyan |
| Notă de pagină | linie liniștită la capătul paginii | | spune ce e simulat |
| „Cum se citește” | `details` cu text pliat | | rezumatul cu chevron cyan |
| Introducere | prima propoziție la vedere, restul pliat sub o linie | | taie la primul „. ” |
| Rând pliat (Fold) | secțiune secundară ca rând cu nume și cifră la dreapta, închis | | conținutul rămâne în pagină |
| Mai multe opțiuni | câmpuri opționale sub o linie | | „Mai multe opțiuni” / EN „More options” |
| Rânduri cu o acțiune | listă în care fiecare rând spune un lucru și are o singură acțiune | ton `urgent`, `warn` | |
| Selector de fișier | buton și numele fișierului ales | | „Alege fișierul” / EN „Choose file”, „Niciun fișier ales” / EN „No file chosen”; folosit în loc de controlul nativ, care e ascuns dar rămâne pentru tastatură |
| Zonă de depunere | casetă cu contur punctat | | titlu, indiciu |
| Select cu trimitere automată | select care își trimite formularul la alegere | | fără scripturi formularul păstrează butonul lui |
| Mișcare de pagină | trecere încrucișată cu ridicare de 6 px (220 ms) la fiecare navigare | la prima încărcare cardurile intră eșalonat (45 ms între ele, ridicare 10 px); după 900 ms documentul primește `data-booted` și navigările următoare doar se estompează | cu „mișcare redusă” totul devine o estompare de 200 ms |

Piesele „ui” (vechile nume, încă folosite de unele pagini) sunt aceleași componente cu nume mai vechi: buton `primary` / `ghost` (devine `secondary`) / `danger` (devine `destructive`), mărimi `md` și `lg`; insigne `neutral`, `accent`, `success`, `error`, `warn`; card cu padding de 20 px; clasa de câmp; tabelul este cel din „ds”. Noul cod poate folosi direct piesele „ds”.

## 4. Date

Modulul nu are tabele proprii în magazia de date ([../04-date.md](../04-date.md)): citește evenimentul activ, departamentele (stare activă sau oprită) și dispunerea hărții din magazie, și nu scrie nimic acolo. Tot ce ține de limbă și de tur stă în browser.

### 4.1 Ce se păstrează în browser

| Nume | Unde | Tip | Valori | Sens |
|---|---|---|---|---|
| `scena_lang` | cookie | text | „ro” sau „en”; orice altceva (sau lipsă) se citește „ro” | limba cererii; cale „/”, durată un an, `SameSite=Lax`, fără `httpOnly` (poate fi citit și de script), setat de serverul acțiunii de limbă |
| `scena.tour.v1` | `sessionStorage` al filei | JSON | obiect cu `step` (număr întreg de la 0 la 13) și `auto` (adevărat sau fals) | unde e turul și dacă merge singur; se șterge la oprire; nu se scrie în cookie, magazie sau server |
| `scena_eveniment` | cookie (citit, scris de modulul 05) | text | id de eveniment de forma „ev” plus 1 până la 4 cifre | evenimentul în care lucrează organizatorul; absent înseamnă evenimentul demo; citit doar de proprietar și organizator |
| `window.name` | numele ferestrei | text | „perete” | marcajul de panou al peretelui regiei; se păstrează între pagini |
| parametrul de adresă `in` | adresă | text | „perete” | cere modul panou pentru pagina curentă |
| parametrul de adresă `ecran` | adresă | text | „complet” | Event Control pe tot ecranul |
| antet `x-scena-path` | antet de cerere | text | calea cerută | pus de poartă, ca un strat al consolei să știe ce pagină încadrează (linia evenimentului și poarta de eveniment) |

### 4.2 Structura dicționarului

Dicționarul este o colecție de „părți” (câte una pe temă: comun, tur, control, QM, pagini, consolă, oameni, acreditări, evenimente, departament, montaj, bucla, studio, start, reset, bilet, magazin, artist, ghid, clipuri, lansare, echipă, frontrow, ops, integrare, financiar, org, posturi, registre, platformă, locație, mesaje, prezentare, regie și altele), cu aceste reguli:

- fiecare parte are două jumătăți, română și engleză, cu **aceleași chei**: o cheie care are text într-o limbă și nu în cealaltă este o eroare de construcție (verificat la compilare și de un test);
- cheile sunt unice între toate părțile (o cheie nu apare în două părți);
- cheile au forma unor nume cu puncte (de exemplu `nav.group.bani`): prefix pe temă, apoi sens;
- locurile de completat se scriu `{nume}` și trebuie să fie aceleași în ambele limbi pentru aceeași cheie; `{nume:pts}` scrie un număr ca „număr de puncte” (vezi CAD-06);
- nici o valoare engleză nu conține litere românești cu diacritice (ă, â, î, ș, ț);
- nici o valoare, în nici o limbă, nu conține liniuță lungă (nici cea scurtă folosită ca pauză);
- numele produsului este „Cue Drop”: vechiul nume „Scena” (cu majusculă, inclusiv „Scenei”) nu trebuie să rămână în nici o valoare; cuvântul comun „scena” cu literă mică pentru o scenă, sau numele unei scene („Scena 1”, „Scena Mare”, „Scena mică”, „Scena principală”), este permis;
- o cheie lipsă (în afara unei greșeli) se citește: textul din engleză, apoi cel din română, apoi cheia însăși.

Părțile și conținutul lor aparțin modulelor care le folosesc; acest modul definește mecanismul și părțile comune: `lang.*` (limba), `banner.*`, `header.*`, `nav.*` (etichetele meniului, grupurilor, uneltelor), `shell.*` (cadrul), `find.*` și `td.jump.*` (salt rapid), `a11y.*`, `table.*`, `file.*`, `dlg.*`, `sheet.*`, `live.*`, `conn.*`, `nf.*`, `tour.*`, `calm.*` (piese comune: „Despre această pagină” / EN „About this page”, „Mai multe opțiuni” / EN „More options”, „Despre această alegere” / EN „About this choice”, „Mai multe acțiuni” / EN „More actions”, „Deschide: <ce>” / EN „Open: <what>”, „Deschide” / EN „Open”), `ui.loading`.

Mai există glosare: module care traduc în engleză propoziții pe care domeniul le construiește în română (vezi CAD-08). Un glosar are potriviri exacte și șabloane în care numele și numerele capturate rămân; textul necunoscut se întoarce neschimbat.

### 4.3 Pașii turului ca date

Vezi tabelul din 3.10.3 (id, parte, pagină, ținte, texte). Proprietăți suplimentare:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text din lista de 14 | da | identitatea pasului | „control” |
| `part` | „tickets”, „organisation” sau „engagement” | da | partea; cele trei nu se amestecă | „organisation” |
| pagina | cale (un set închis de 12 căi) | da | unde duce turul | „/control” |
| zonă, loc | text | nu | nivelul hărții în Event Control (nu e folosit de cei 14 pași; mecanism păstrat) | „sector-1”, „scena-1” |
| ecran complet | adevărat sau fals | nu | adaugă `ecran=complet` | adevărat la pasul 7 |
| ținte | listă nevidă de nume | da | valori `data-tour` în ordinea preferinței | „map”, „kpi” |
| text „lipsă” | cheie | da | folosit când nici o țintă nu e găsită | „Elementul nu e pe ecran acum…” |
| text „gol” | cheie | nu | doar la pașii 10, 11, 12, 14 | vezi 3.10.3 |
| text „făcut” | cheie | nu | doar la pasul 11 | |
| întrebare scrisă | cheie | nu | doar la pasul 8 („Ce probleme avem?”) | |
| panou | „safety” | nu | deschide panoul de siguranță ca vedere (nu e folosit de cei 14) | |
| nevoie | „live-feed” | nu | pas care cere emițătorul demo pornit (nu e folosit de cei 14) | |
| text „indisponibil” | cheie | nu | folosit când „nevoie” nu e îndeplinit | |

Constante ale turului: ritmul automat este de 21 de secunde pe pas (14 pași fac 294 de secunde); fereastra de căutare a țintei este de 4 secunde, cu verificare la 200 ms; cheia de sesiune este `scena.tour.v1`.

### 4.4 Meniul consolei (intrări, rute, etichete)

Cinci grupuri, în această ordine; eticheta grupului: RO / EN.

| Grup (id) | RO | EN |
|---|---|---|
| `acum` | „Acum” | „Now” |
| `oameni` | „Oameni și acces” | „People and access” |
| `bani` | „Bani” | „Money” |
| `fani` | „Fani și conținut” | „Fans and content” |
| `platforma` | „Platformă” | „Platform” |

Intrările (29), în ordinea afișării, fiecare cu id (slug), etichetă RO, etichetă EN, rută; „Ascunsă când” spune ce departament oprit o scoate din meniu (codul departamentului din organigramă):

| Grup | Slug | RO | EN | Rută | Ascunsă când |
|---|---|---|---|---|---|
| acum | `harta` | „Event Control” | „Event Control” | `/control` | |
| acum | `ce-arde-azi` | „Ce arde azi” | „Hot right now” | `/consola/semnale` | |
| acum | `mesaje` | „Mesaje” | „Messages” | `/consola/mesaje` | |
| acum | `jurnal` | „Jurnal incidente” | „Incident log” | `/consola/jurnal` | |
| acum | `decizii` | „Decizii” | „Decisions” | `/consola/decizii` | |
| oameni | `structura` | „Structura” | „Structure” | `/consola/structura` | |
| oameni | `oameni` | „Oameni” | „People” | `/consola/oameni` | |
| oameni | `acreditari` | „Acreditări” | „Accreditations” | `/consola/acreditari` | |
| oameni | `poarta` | „Poartă” | „Gate” | `/consola/poarta` | |
| oameni | `evenimente` | „Evenimente” | „Events” | `/consola/evenimente` | |
| bani | `financiar` | „Financiar” | „Finance” | `/consola/firme` | departamentul 13 |
| bani | `venituri` | „Venituri” | „Revenue” | `/consola/venituri` | |
| bani | `parteneri` | „Parteneri” | „Partners” | `/consola/parteneri` | |
| bani | `raport` | „Raport” | „Report” | `/consola/raport` | |
| bani | `logistica` | „Logistică” | „Logistics” | `/consola/logistica` | departamentul 42 |
| fani | `studio` | „Studio” | „Studio” | `/consola/studio` | |
| fani | `studio-fani` | „Studio fani” | „Fan studio” | `/consola/studio/fani` | |
| fani | `clipuri` | „Clipuri” | „Clips” | `/consola/clipuri` | departamentul 74 |
| fani | `bucla` | „Bucla” | „The Loop” | `/consola/bucla` | |
| fani | `frontrow` | „Frontrow” | „Frontrow” | `/consola/frontrow` | |
| fani | `mesaj-artist` | „Mesajul artistului” | „Artist message” | `/consola/mesaj-artist` | |
| fani | `recomandari` | „Recomandări” | „Recommendations” | `/consola/recomandari` | departamentul 72 |
| fani | `suport` | „Suport” | „Support” | `/consola/suport` | departamentul 56 |
| platforma | `integrare` | „Integrare” | „Integration” | `/consola/integrare` | |
| platforma | `lansare` | „Lansare” | „Launch” | `/consola/lansare` | departamentul 52 |
| platforma | `anti-frauda` | „Anti-fraudă” | „Anti-fraud” | `/consola/anti-frauda` | departamentul 52 |
| platforma | `juridic` | „Juridic” | „Legal” | `/consola/juridic` | departamentul 07 |
| platforma | `creierul` | „Creierul” | „The brain” | `/consola/creierul` | |
| platforma | `qm` | „Jurnal QM” | „QM log” | `/consola/qm` | |

Cele cinci unelte (sub grupuri, titlu „Instrumente” / EN „Tools”):

| Slug | RO | EN | Rută |
|---|---|---|---|
| `start` | „Start” | „Start” | `/start` |
| `regie` | „Regie” | „Regie” | `/regie` |
| `qr` | „Coduri QR” | „QR codes” | `/qr` |
| `echipa` | „Echipa” | „Team” | `/echipa` |
| `program` | „Program” | „Line-up” | `/program` |

Toate intrările sunt „gata” (nu există intrări de tip „Urmează”). Rutele sunt toate distincte, la fel și slug-urile. Fiecare intrare are o pictogramă de linie (grilă 24, linie de 1,6, capete rotunjite), desenată pentru aplicație; pictograma `more` (trei linii orizontale) este a filei „Mai mult”; un slug fără pictogramă primește un cerc.

Etichetele grupurilor și ale intrărilor trebuie să existe în dicționar în ambele limbi; când o cheie `nav.<slug>` lipsește, meniul arată eticheta română de mai sus.

### 4.5 Tokenii de design (Titanium Dark)

Sursa: tabla aprobată „Titanium Dark” (Figma, nodul 17:12042). Aplicația este doar întunecată. Valorile de mai jos sunt cele din aplicația de referință și trebuie păstrate (un test le verifică exact). Fișierul de bază [../03-design.md](../03-design.md) se construiește din această secțiune.

**Culori primitive**

| Nume | Valoare | Folosit pentru |
|---|---|---|
| sky 50, 100, 300, 400, 500, 600, 700, 800, 900, 950 | #d9f4fc, #b8eafa, #4fd0f5, #33c6ef, #00b8eb, #0aa3d2, #0a7fa3, #0b5f7a, #1a4659, #1c3c4d | familia cyan; 500 este „Electric Cyan” |
| scarlet 300, 400, 500, 950 | #ff8e96, #ff9299, #ff747d, #3f343f | familia roșie; 500 este „Critical Red” |
| slate 0, 25, 100, 200, 300 | #ffffff, #f2f5fa, #dfe6ee, #c5d0dd, #a4b3c5 | gri deschis (text) |
| slate 600, 700, 800, 850, 900, 950 | #384758, #435266, #303b47, #202a35, #18212b, #141b24 | gri închis (suprafețe) |
| ecran | #0b1016 | fundalul unui ecran care arată o imagine sau un video, mai închis decât solul |

**Culori semantice**

| Nume | Valoare | Rol |
|---|---|---|
| canvas | #141b24 (Titanium Black) | solul paginii |
| surface | #202a35 (Graphite Surface) | cardul |
| sunken | #18212b | fântâna din interiorul unui card (pistă, insignă neutră) |
| raised | #303b47 | ce stă pe card |
| hover | #2a3542 | rând cu cursor |
| ink | #f2f5fa | text principal |
| ink-2 | #c5d0dd | text secundar |
| ink-3 | #a4b3c5 | text terțiar, estompat |
| on-brand, on-strong | #04202b | eticheta de pe umplere cyan sau roșie (închisă: alb pe #00b8eb are 2,3:1) |
| paper, paper-ink | #ffffff, #0f1b2a | hârtia unui cod QR: module închise pe zonă deschisă, indiferent de temă |
| card-border | #384758 | marginea de 1 px a cardului |
| line | rgb(164 179 197) cu opacitate 0,14 | separatoare în card |
| line-strong | aceeași culoare, opacitate 0,3 | |
| control-edge | #71839a | marginea unui câmp, casetă, pista oprită a unui comutator (3:1) |
| brand, brand-strong | #00b8eb | acțiune principală și stare aleasă |
| brand-press | #33c6ef | la apăsare |
| brand-ink | #4fd0f5 | text cyan mic pe tentă |
| brand-tint, brand-tint-2 | #1c3c4d, #1a4659 | tente cyan |
| scarlet, scarlet-strong | #ff747d | urgență |
| scarlet-press | #ff9299 | |
| scarlet-ink | #ff8e96 | text roșu mic |
| scarlet-tint | #3f343f | |
| ok | #66d6aa | verde operațional |
| ok-ink | #7dddb7 | |
| ok-tint | #294044 | |
| warn | #f1be72 | chihlimbar (avertisment; nu trebuie citit ca roșu) |
| warn-ink | #f4c784 | |
| warn-tint | #3b3d3d | |
| umplere principală | gradient vertical de la #2cc5f2 la #00a9d9; la hover de la #4fd0f5 la #0ab5e6 | butonul principal |
| sclipire | gradient vertical de la alb 4,5% la transparent, pe primele 62% | suprafețe de card |
| inel de focus | umbră de 3 px, cyan cu opacitate 0,55 | focus de tastatură |

**Materiale** (translucide; estomparea este 20 px cu saturație 1,6): subțire rgb(32 42 53) la 74%, obișnuit 86%, gros 95%; „chrome” rgb(20 27 36) la 86%; bară (telefon) rgb(20 27 36) opac; margine rgb(255 255 255) la 7%; muchie rgb(164 179 197) la 20%; fundal etichete pe hartă rgb(20 27 36) la 88%. Cu „transparență redusă” sau „contrast mai mare” cerut de sistem, materialele devin suprafețe opace, estomparea dispare, iar cu „contrast mai mare” separatoarele și marginea cardului se întăresc.

**Tipografie**

| Nume | Valoare |
|---|---|
| Familia UI și display | Inter (latin, latin-ext), apoi sistemul: -apple-system, BlinkMacSystemFont, SF Pro Text (pentru display SF Pro Display), system-ui, Segoe UI, Roboto, Helvetica Neue, Arial |
| Mono | ui-monospace, SF Mono, SFMono-Regular, Menlo, Consolas |
| Afiș (studio fani) | Anton, greutate 400 |
| caption2 | 11 px / 14 px |
| caption | 12 px / 16 px |
| footnote | 13 px / 18 px |
| body | 14 px / 20 px |
| callout | 15 px / 21 px |
| headline | 17 px / 22 px |
| title3 | 20 px / 26 px |
| title2 | 22 px / 28 px |
| title1 | 28 px / 34 px |
| large | 34 px / 40 px |

Trei niveluri de text într-un card: titlu 15 px (21 px înălțime), greutate 600, spațiere -0,01 em, culoare ink; subtitlu 13 px (18 px), greutate 400, ink-2; corp 12 px (17 px), ink-3; etichetă deasupra unei cifre („eyebrow”) 12 px, 600, ink-3. Titlu de pagină 31 px / 38 px, 600, spațiere -0,02 em; titlu de secțiune și de panou 19 px / 24 px, 600; valoarea unei cifre 32 px / 38 px (rând de cifre „kpi” 31 px / 36 px; cifră de rând obișnuit 26 px / 32 px), tabulară. Titlurile h1, h2, h3 folosesc fonta display, înălțime 1,15 și spațiere -0,014 em. Corpul de pagină: înălțime de rând 1,5, netezire de caractere activă, randare optimizată pentru lizibilitate.

**Raze**: xs 6 px, insignă 7 px, control 10 px, card 14 px, foaie 18 px, pilulă 999 px. Butoanele mici și intrările de meniu folosesc 8 px.

**Spațiere** (grilă de 4 px): 4, 8, 12, 16, 20, 24, 32, 40 px. Chenarul paginii (gutter): 1 rem sub 768 px, 1,75 rem de la 768 px în sus. Lățimi: „wide” 80 rem, „page” 64 rem, „narrow” 40 rem, „form” 28 rem.

**Umbre**: nivel 1 (carduri) = 0 1px 2px rgb(5 9 14 / 0,3) și 0 8px 22px -10px rgb(5 9 14 / 0,45); nivel 2 (card ridicat, rând apăsat) = 0 2px 4px rgb(5 9 14 / 0,32) și 0 14px 30px -10px rgb(5 9 14 / 0,55); nivel 3 (foi, popovere, panoul QM) = 0 4px 10px rgb(5 9 14 / 0,35) și 0 30px 64px -14px rgb(5 9 14 / 0,7); umbra obiectelor fără cutie (pictograme de loc, avatare, orb QM) = umbră de contur 0 3px 5px rgb(5 9 14 / 0,45). Cel mult trei niveluri.

**Mișcare**: apăsare 100 ms; rapid 160 ms; de bază 220 ms; foaie 300 ms; mișcare 400 ms; „mișcare redusă” 200 ms; eșalonare 45 ms. Curbe: standard cubic-bezier 0,25 0,1 0,25 1; ieșire 0,16 1 0,3 1; foaie 0,32 0,72 0 1; „smooth” (spring critic amortizat, fără săritură, aproximativ 400 ms; rezerva cubic-bezier 0,22 1 0,36 1); „snappy” (puțin subamortizat, aproximativ 4% depășire, pentru foi, popovere și toast; rezerva cubic-bezier 0,34 1,25 0,64 1). Nimic de nivel de UI nu durează peste 500 ms; se mișcă numai transformarea și opacitatea (singura excepție: culorile la hover, 160 ms). Cu „mișcare redusă” fiecare mișcare devine o estompare de 200 ms.

**Straturi (z)**: hartă 10, foaie 20, QM 25, bară 40, popover 50, toast 60, live 70, banner 80.

**Geometria cadrului**: bară laterală 13,25 rem; bară de sus 3,25 rem; țintă de atingere 44 px; banda „Demo” 2,25 rem plus marginea de siguranță; bara de file 3,25 rem.

**Variabilele vechi** (fond, text, accent, margine, eroare, succes, avertisment, rază) sunt mapate pe tokeni numai sub un element cu `data-ui="apple"` (rădăcina aplicației îl are), ca vechile componente să fie desenate la fel; nu trebuie redefinite în afara acelei reguli.

**Reguli de aspect** (testate): nicio culoare brută (hex), nicio curbă brută, nicio durată în milisecunde pe tranziții sau animații și nicio durată sau întârziere Tailwind brută în paginile și componentele aplicației (excepție: scena 3D și o linie marcată explicit că păstrează valoarea, cu motivul); ele vin din tokeni. Pagina de răspuns fără React (vezi 5.4) este excepția: își scrie singură cele șase culori (canvas, surface, ink, ink-3, edge, brand) cu valorile din tabel, iar un test le verifică față de tokeni.

**Contraste (WCAG AA)**: textul mic pe orice fundal pe care aplicația îl pune sub el trebuie să aibă cel puțin 4,5:1; pictogramele, bordurile, barele și textul mare cel puțin 3:1. Perechile verificate sunt cele din 7.8.

### 4.6 Datele demo exacte de care depind testele cadrului

| Dată | Valoare |
|---|---|
| Numărul de intrări de meniu | 29 (5, 5, 5, 8, 6 pe grupuri) |
| Numărul de unelte | 5 (`/start`, `/regie`, `/qr`, `/echipa`, `/program`) |
| Primele trei file ale telefonului | „Event Control”, „Ce arde azi”, „Mesaje” |
| Dispunerea demo | „Beach, Please! · NIBIRU, Costinești” (nume „Beach, Please!”, detaliu „NIBIRU, Costinești”, inițiale „BP”) |
| Zona și locul turului | zona `sector-1` (sectorul scenei) și locul `scena-1` (scena principală), ambele existente în dispunerea de mai sus; locul este în zonă |
| Departamentul pasului 9 | `dep-74`, „Social și creatori” (codul 74) |
| Locul căutat în salt rapid | „Bar 6” (id `bar-6`), deschide `/control` cu parametrii `zona` și `loc=bar-6` |
| Cumpărător pentru antet | cod bilet „A5EEE0DCF938489B” (legătura contului lui este `/bilet/A5EEE0DCF938489B`; fără bilet, `/demo/client`) |
| Roluri folosite de testul antetului | client (cu și fără subiect), artist cu subiect „sera-voinic”, echipă, organizator, post pe postul „23a.1.1.1” (cu și fără link de invitație) |
| Prag de date vechi / grație la revenire | 15 secunde / 5 secunde |
| Ritm de citire | consola la 2 secunde, pagina `/eu` la 3 secunde (pragul este de cel puțin 5 ori ritmul) |
| Eveniment de probă pentru bara laterală | „Eveniment de probă”, detaliu „Undeva”, rol „Proprietar”, notă „Date de test” |
| Formulare de test pentru limbă | cookie „en” dă engleză, „fr” sau lipsă dau română; numărul 12345 în română „12.345”, în engleză „12,345”; 125000 de bani în română conține „1.250”, în engleză conține „1,250” |

### 4.7 Forma stării turului în `sessionStorage`

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `step` | număr întreg 0 până la 13 | da | pasul curent; orice valoare în afara limitelor se aduce în limite (sub 0 devine 0, peste 13 devine 13, o valoare ne-numerică face starea invalidă) | 3 |
| `auto` | adevărat sau fals | da | pasul următor vine singur după 21 de secunde; orice altceva decât adevărat este fals | true |

Exemple: `{"step":0,"auto":false}` la pornire; `{"step":3,"auto":true}`; cu `step` 500 se salvează 13. O valoare care nu e JSON, sau cu `step` text (de exemplu „2” între ghilimele), nu pornește turul. La oprire cheia se șterge.

## 5. Reguli

### 5.1 Reguli numerate

**CAD-01.** **Ordinea rădăcinii.** Fiecare pagină se desenează în această ordine, de sus în jos: banda „doar-citire”, antetul de site, pagina, cardul turului, urmăritorul ecranului de scenă, banda „Demo”. Tot ce are nevoie de limbă (toate, în afară de documentul însuși) stă sub furnizorul de limbă, care primește limba de pe server, deci niciun element nu se desenează întâi în română și apoi în engleză. Documentul are la început `lang="ro"` și după încărcare ia limba cererii.

**CAD-02.** **Limba vine din cookie.** Limba cererii este valoarea cookie-ului `scena_lang` dacă este exact „ro” sau „en”; orice altă valoare, sau lipsa lui, înseamnă „ro”. Cookie-ul se citește pe server la prima desenare. Nu trebuie să existe o limbă „detectată” din browser. Locale pentru formate: „ro-RO” pentru română, „en-GB” pentru engleză.

**CAD-03.** **Comutatorul de limbă.** Acțiunea de limbă primește o singură valoare; dacă nu este exact „ro” sau „en” nu face nimic și nu răspunde cu eroare. Altfel scrie cookie-ul cu: cale „/”, durată 60 × 60 × 24 × 365 secunde (un an), `SameSite=Lax`, citibil de script. Nimic nu se scrie în magazie sau în altă parte pe server. După răspuns pagina curentă este reîmprospătată pe loc. Cât durează schimbarea, comutatorul este dezactivat. Apăsarea pe limba activă nu trimite nimic.

**CAD-04.** **O cheie înseamnă o pereche.** Fiecare cheie de dicționar are text nevid în română și în engleză; mulțimile de chei ale celor două limbi sunt egale. Nici o cheie nu apare în două părți ale dicționarului. Locurile `{nume}` sunt aceleași în ambele limbi. Nici o valoare engleză nu are ă, â, î, ș sau ț. Nici o valoare nu are liniuță lungă sau scurtă folosită ca pauză. Orice text nou al aplicației trebuie adăugat ca pereche, nu scris direct în pagină, cu excepția numelor proprii și a textelor scrise de oameni.

**CAD-05.** **Completarea locurilor.** Un text cu `{nume}` se completează cu valorile date; un loc fără valoare dată rămâne scris exact așa (de exemplu „3 of {of}” când lipsește al doilea număr). Valorile sunt convertite în text așa cum sunt.

**CAD-06.** **Numărul de puncte.** Locul `{nume:pts}` scrie un număr rotunjit la întreg, cu separatorul de mii al limbii și cu substantivul lui. Română: dacă valoarea absolută este exact 1, substantivul este „punct”; altfel, pentru o valoare absolută mai mare ca 0, ultimele două cifre decid: 00 sau 20 până la 99 dau „de puncte”, 01 până la 19 dau „puncte”; valoarea 0 dă „puncte”. Exemple: „1 punct”, „0 puncte”, „2 puncte”, „19 puncte”, „20 de puncte”, „100 de puncte”, „101 puncte”, „120 de puncte”. Engleză: „1 point” când valoarea absolută este 1, altfel „points”. Un număr negativ își păstrează semnul în text, iar substantivul se alege după valoarea absolută.

**CAD-07.** **Formate pe limbă.** Număr: separator de mii „.” în română și „,” în engleză („12.345” și „12,345”). Bani (păstrați în unități minore, bani): valoarea împărțită la 100, scrisă cu moneda (implicit RON) în felul limbii, fără zecimale când suma e întreagă și cu două zecimale altfel. Dată: zi, lună scrisă cu litere, an, în ora Bucureștiului („8 iulie 2026” / „8 July 2026”). Oră: 24 de ore, două cifre (14:05), în ora Bucureștiului. Săptămână (cheie ISO de forma „2026-W49”, luni până duminică): „30 nov. - 6 dec. 2026” în română și „30 Nov - 6 Dec 2026” în engleză; luna se scrie o singură dată când săptămâna rămâne în ea („1 - 7 dec. 2026”); anul se repetă când săptămâna trece peste Anul Nou; liniuța este cea simplă; o cheie care nu e săptămână se întoarce neschimbată. Lunile scurte: „ian.”, „feb.”, „mar.”, „apr.”, „mai”, „iun.”, „iul.”, „aug.”, „sept.”, „oct.”, „nov.”, „dec.” în română; „Jan”, „Feb”, „Mar”, „Apr”, „May”, „Jun”, „Jul”, „Aug”, „Sep”, „Oct”, „Nov”, „Dec” în engleză. Ora unui eveniment live se scrie „HH:MM” în ora Bucureștiului; o dată dintr-o zi diferită de cea de referință se scrie „ZZ.LL HH:MM”.

**CAD-08.** **Glosare pentru textele construite de domeniu.** Domeniul scrie o singură dată, în română, propoziții pentru toate ecranele (probleme, recomandări, scenarii, mesaje de refuz, ghid, campanii, programul, siguranța, constructorul de organigramă și altele). Pentru limba engleză, ecranul trece fiecare astfel de text printr-un glosar al temei: întâi potrivire exactă, apoi șabloane în care numele și numerele capturate rămân (numele sunt date, numerele se scriu în felul englezesc, de exemplu „12.345” devine „12,345” și „2,5” devine „2.5”). Un text pe care glosarul nu-l cunoaște se întoarce neschimbat. În română glosarul nu se aplică niciodată: textul rămâne cum l-a scris domeniul. Un glosar nu trebuie niciodată să primească un text scris de un om (mesaj, notă, nume). Un test al fiecărei teme verifică faptul că fiecare propoziție pe care domeniul o poate produce are engleză, fără litere românești rămase în afara numelor proprii.

**CAD-09.** **Titlul paginii.** Fiecare pagină își stabilește titlul prin „<titlu> · Cue Drop”, unde titlul este cel românesc sau, în engleză, cel din lista de titluri (vezi 5.7). Un titlu care nu e în listă rămâne cum a fost scris. Nu trebuie să existe titlu fix doar în română.

**CAD-10.** **Numele produsului.** Produsul se numește „Cue Drop” peste tot unde apare ca nume: titlul documentului, cuvântul de marcă din antet și din bara laterală, prima parte a „unde ești”, substituentul căutării („Caută în Cue Drop…”), numele accesibil al logo-ului („Cue Drop, pagina de start”), prima propoziție a paginii de start. Cuvântul „Scena” cu majusculă, ca nume de produs, nu trebuie să mai apară în nici un text.

**CAD-11.** **Când nu se desenează antetul de site.** Antetul de site nu se desenează: pe paginile magazinului (`/magazin`, `/cos`, `/plata-simulata`, `/comanda` și tot ce e sub ele); pe `/eu`, `/control`, `/consola`, `/parola`, `/regie`, `/qr`, `/prezentare/s`, `/telecomanda` și tot ce e sub ele; pe `/start`, `/echipa` și `/program` când sesiunea are meniul consolei. O cale se potrivește dacă este exact egală cu prefixul sau începe cu prefixul urmat de „/”: `/regie` și `/regie/perete` se potrivesc, `/regiex` nu.

**CAD-12.** **Legăturile antetului după rol.** Legăturile sunt: fără sesiune și proprietar: logo spre „/”, „Start” spre `/start`; proprietar: în plus „Consola” spre `/control` și cont spre `/bilete`; orice rol: logo spre pagina lui de pornire (client `/demo/client`; artist `/artist/<subiect>`; organizator `/control`; echipă `/echipa`; marketing `/consola/studio/fani`; post: cu link de invitație `/eu` (sau `/eu/eveniment` dacă linkul e al unui eveniment pregătit), fără link `/control`); „Start” numai pentru proprietar; „Consola” numai pentru organizator (și proprietar); „contul meu” al magazinului: proprietar `/bilete`, client la cel mai nou bilet al lui `/bilet/<cod>` sau, cât nu are nici unul, `/demo/client`, orice alt rol nimic. Un rol nu primește niciodată legătura spre „/”, spre `/bilete` sau spre `/start` (în afară de proprietar). Toate adresele din antetul unui rol trebuie să treacă de poarta lui (testat pentru fiecare rol). Legătura „Organizator · Intră în Cue Drop” de pe pagina de pornire a magazinului duce: proprietarul la `/start`; rolul organizator la `/control`; oricine altcineva la pagina de parolă, cu întoarcerea la `/start`.

**CAD-13.** **Cine are meniul consolei.** Meniul (bara laterală, bara de file, salt rapid) îl au proprietarul și rolul organizator. O sesiune legată de un post nu are meniu: are doar bara de sus fără câmp de salt rapid și fără meniu lateral. Orice alt rol nu ajunge la consolă. Decizia stă într-un singur loc și este folosită și de antet.

**CAD-14.** **Cele cinci grupuri.** Meniul are exact cinci grupuri, în această ordine, cu aceste intrări, în această ordine, cu aceste rute (4.4). Nici o rută nu s-a schimbat față de versiunile anterioare; singurele intrări adăugate sunt „Integrare”, „Mesajul artistului” și „Studio fani”; „Poarta” este în „Oameni și acces”, nu în „Instrumente”. Toate rutele și toate slug-urile sunt distincte. Eticheta afișată este cea din dicționar în limba cererii.

**CAD-15.** **Secțiuni ascunse de departamentele oprite.** O intrare din 4.4 cu o dată „Ascunsă când” dispare din meniu (bara laterală, foaia de pe telefon, salt rapid, „Unde ești”) când departamentul cu acel cod este oprit în organigramă. Un grup rămas fără intrări dispare. Intrările fără departament sunt mereu afișate. Meniul se calculează la fiecare cerere, nu se ține minte.

**CAD-16.** **Uneltele.** Cele cinci unelte (Start, Regie, Coduri QR, Echipa, Program) stau sub grupuri, sub titlul „Instrumente” / „Tools”, nu pliabile, în ordinea din 4.4. Ele fac parte din „Unde ești” și din salt rapid (grupul „Instrumente” / „Tools”).

**CAD-17.** **Intrarea paginii curente.** Dintre intrările meniului (grupurile apoi uneltele, în ordinea listei) este cea curentă aceea cu cea mai lungă rută care este egală cu calea, sau o prefixează urmată de „/”; excepția: o rută „/consola” este egală doar cu ea însăși. Dacă nici una nu se potrivește (de exemplu `/consola/departament/x`), nici o intrare nu e marcată. Exemple: `/control` și `/control/ceva` dau „Event Control”; `/consola/juridic` și `/consola/juridic/contradictii` dau „Juridic”; `/consola` și `/altceva` nu dau nimic. Intrarea curentă are `aria-current="page"` și este singura marcată.

**CAD-18.** **Grupuri pliabile.** În bara laterală și în foaia de pe telefon, „Acum” este mereu deschis la început, la fel grupul care conține pagina curentă; celelalte sunt pliate (lista rămâne în pagină, ascunsă). Un clic pe antetul unui grup îl deschide sau îl pliază și această alegere ține până când pagina curentă trece într-un alt grup, când alegerile se șterg. Antetul are `aria-expanded` și `aria-controls` spre lista lui. Dacă nici o intrare nu e curentă, doar „Acum” e deschis.

**CAD-19.** **Bara de file de pe telefon.** Sub 768 px, consola are o bară fixă jos, deasupra benzii „Demo”, cu patru fișe: primele trei intrări ale grupului „Acum” și „Mai mult”. Fila paginii curente este marcată; dacă pagina curentă nu e una din primele trei, este marcată „Mai mult”; dacă nu se știe adresa (se desenează încă), nu e marcat nimic. Bara dispare în Event Control cu ecran complet.

**CAD-20.** **Foaia „Mai mult”.** Apăsarea pe „Mai mult” deschide o foaie modală de jos cu meniul întreg (grupurile, uneltele, limba). Se închide la schimbarea adresei, la Escape, la atingerea perdelei și la butonul de închidere. Cât e deschisă, focusul rămâne înăuntru (Tab circular); la închidere se întoarce la „Mai mult”. Cele două copii ale meniului (bara laterală și foaia) nu trebuie să împartă identificatori sau `data-testid`: prefixele sunt „nav” și „mnav”.

**CAD-21.** **O singură firimitură pe pagină.** O pagină care are propria firimitură (pagină de detaliu) o desenează la ea acasă (deasupra titlului). În consolă, pe ecran lat, firimitura este mutată în locul din bara de sus; copia din pagină rămâne în HTML (fără scripturi nu se pierde nimic) dar este ascunsă cât timp bara de sus există, iar „Unde ești” al barei își ascunde eticheta curentă când locul are conținut (se vede „Cue Drop / <firimitura paginii>”). Pe telefon și într-un panou al peretelui nu există bară, deci firimitura rămâne în pagină. Locul este un element fără rol de navigare, lângă navigația barei, niciodată în interiorul ei (nu se pune navigație în navigație).

**CAD-22.** **Salt rapid: pagini.** Fără text, lista este meniul în ordinea lui (grupurile, apoi uneltele). Cu text, se compară fără diacritice și fără deosebire între litere mari și mici (textul și eticheta, de pe ambele părți, „logistica” găsește „Logistică”): întâi intrările a căror etichetă începe cu textul, apoi cele care conțin textul în etichetă sau în numele grupului, fiecare grup în ordinea meniului. Salt rapid caută numai în meniul sesiunii (după intrările ascunse de departamente), nimic în plus.

**CAD-23.** **Salt rapid: găsire.** Se pornește de la 2 caractere. Textul este tăiat la 80 de caractere. Serverul este întrebat la 220 ms după ultima tastă (o cerere nouă anulează pe cea veche) și numai cu textul, nu cu altceva. Un răspuns pentru un text mai vechi nu se desenează niciodată. Răspunsul are cel mult 5 rezultate pe fel, în ordinea fixă: oameni, posturi, departamente, locuri pe hartă, contracte, parteneri, decizii; felurile fără rezultat lipsesc. Un rezultat are numai: fel, id, titlu, notă (un singur cuvânt public: postul unei persoane, locul unui post, codul departamentului) și adresă. Nu pleacă niciodată e-mail, telefon, dată de naștere, plată, rată sau dată de angajare. Ce găsește serverul este decis pe server pentru sesiunea cererii (5.2.3); clientul doar desenează titluri și deschide adrese. O sesiune fără meniu nu are câmpul. Paginile stau înaintea rezultatelor găsite.

**CAD-24.** **Tastatura salt rapid.** Vezi 3.3.1. Comanda ⌘K / Ctrl+K funcționează oriunde pe pagina de consolă după ce pagina a pornit; dacă este apăsată prea devreme se reîncearcă (testele repetă apăsarea până când câmpul are focus). Escape din câmp: dacă panoul e deschis sau câmpul are text, îl închide și golește textul, iar focusul rămâne în câmp; dacă panoul e deja închis și câmpul gol, scoate focusul din câmp. Rândul marcat revine la primul când se schimbă textul; dacă lista se scurtează, rândul marcat nu depășește ultimul rând.

**CAD-25.** **Banda „Demo”.** Apare pe toate paginile (sub orice rol, inclusiv pe pagina de parolă), cu textul „Demo HACKSTAGE · nu este magazinul oficial” / „HACKSTAGE demo · not the official shop”, în limba cererii. Aceeași frază în română este folosită de paginile de răspuns fără React și de subsolul magazinului. Este ascunsă într-un panou al peretelui, care o arată o singură dată.

**CAD-26.** **Banda „doar-citire”.** Se desenează când modul de doar-citire este pornit. Citește starea de la server la montare, apoi la fiecare 10 secunde, apoi la fiecare anunț intern „scena:ops-changed” (proprietarul schimbă un comutator pe pagina curentă), și nu citește cât fila e ascunsă. O cerere care eșuează (cădere de rețea sau răspuns fără succes) păstrează ce se arăta. Starea inițială este „oprit”.

**CAD-27.** **Panou al peretelui.** O pagină se consideră în panou când adresa are `in=perete` sau fereastra se numește „perete”; în acest caz fereastra păstrează numele „perete”, iar documentul primește `data-pane`. Tot ce este marcat `data-hide-in-pane` (antet, benzi, bara laterală, bara de sus, bara de file, linkul „Sari la conținut”) este ascuns, iar spațiul de jos al corpului este zero. Marcajul nu influențează nici o decizie de acces.

**CAD-28.** **Pastila de conexiune.** Cele șase stări și pragurile din 3.6. Reguli: nu spune „actualizat” fără o citire reușită; nu spune „actualizat” când ultima citire reușită e veche de 15 secunde sau mai mult; o filă ascunsă este „în pauză”, nu eroare, oricât ar dura; la revenire, prima citire are 5 secunde în care se spune „se actualizează…”, apoi se spune vârsta datelor; un eveniment de vizibilitate care nu schimbă nimic nu schimbă nimic; „date vechi” se zice în secunde sub 120 de secunde și în minute întregi (în jos) de la 120. Ordinea de evaluare a stării: ascunsă înseamnă pauză; apoi (dacă fila a revenit acum mai puțin de 5 secunde și nu a răspuns nici o citire) „se actualizează…”; apoi vârsta de 15 secunde sau mai mult înseamnă date vechi; apoi o citire eșuată înseamnă „se reconectează…”; apoi, fără nici o citire reușită, „se conectează…”; altfel „actualizat”. Vârsta se măsoară de la ultima citire reușită, sau de la pornirea ecranului dacă nici una nu a reușit. Cititorul de ecran aude schimbările de stare, nu secundele. Pastila nu spune nimic despre sursa cifrelor: „Live” îl spune numai sursa de date însăși.

**CAD-29.** **Pagina „nu există”.** Un singur ecran pentru adrese fără pagină și pentru pagini care se retrag; textul este identic ca să nu confirme că ceva există. Starea HTTP este 404 pentru o adresă fără pagină și 200 când o pagină își dă seama după ce răspunsul a început (o pagină a altcuiva, o pagină fără drept). Butonul are o singură destinație, aleasă în ordinea: rol de sesiune, pagina lui de pornire, textul „Înapoi la pagina ta”; altfel destinația pasată de pagină (consola dă `/control` cu „Înapoi la Event Control”; un clip Jackpot inexistent dă `/consola/studio/jackpot` cu „Înapoi la Jackpot UGC”), altfel `/start` cu „Înapoi la pagina ta”. Un post fără link de invitație ajunge la `/control`; cu link la `/eu`. Pagina nu trebuie să arate textul implicit al cadrului tehnologic („This page could not be found”) și nici „404” gol. Pagina nu trebuie să conțină numele unui departament sau al unei pagini care nu e a rolului.

**CAD-30.** **Ordinea și părțile turului.** Turul are exact 14 pași în ordinea din 3.10.3; partea „bilete” are pașii 1 până la 3, „organizare” pașii 4 până la 9, „engagement” pașii 10 până la 14; părțile nu se amestecă. Nici un pas nu are acțiune de scriere. Numărul de pași trebuie să fie între 10 și 14, iar pașii înmulțiți cu 21 de secunde nu trebuie să depășească 5 minute (cei 14 fac 294 de secunde).

**CAD-31.** **Pornirea turului.** Turul pornește numai prin butonul „Prezentare în 5 minute”, din `/start`, `/regie` și din meniul „…” al lui Event Control (pentru cine poate schimba ceasul). Pornirea setează pasul 0, „Automat” oprit, și cere mutarea la pagina primului pas. Turul este montat o singură dată în rădăcina aplicației, deci supraviețuiește schimbării paginii.

**CAD-32.** **Starea turului.** Starea (pasul și „Automat”) stă în `sessionStorage` al filei, sub cheia `scena.tour.v1`, și în memorie, ca ecranele care reacționează la pas (QM, panoul de siguranță) să-l urmeze. Un contor de vizite crește la fiecare mutare, ca intrarea de două ori în același pas să fie două vizite. Cheia se șterge la oprire. Turul nu scrie nimic altundeva: nici cerere, nici cookie, nici magazie. O valoare stricată în `sessionStorage` nu pornește turul. Dacă `sessionStorage` e blocat, turul trăiește doar până la schimbarea paginii.

**CAD-33.** **Mutarea.** Când un pas este ales (pornire, „Înainte”, „Înapoi”, tasta), pagina este dusă la adresa lui o singură dată; o pagină doar deschisă sau reîncărcată cât turul rulează rămâne unde e. Adresa pasului este calea plus, după caz, `zona`, `loc` și `ecran=complet`. Cazuri: dacă adresa curentă este deja egală cu adresa pasului, nu se face nimic; dacă doar interogarea diferă pe aceeași cale (Event Control), adresa se schimbă fără reîncărcare și pagina primește un anunț de navigare; altfel navigare normală. Dacă pasul e pe `/control` și harta curentă este pe tot ecranul, adresa păstrează `ecran=complet` (de aceea pasul 8 rămâne pe hartă mare dacă pasul 7 a pus-o). Intrarea în același loc după un pas înapoi se mută din nou (decide vizita, nu calea).

**CAD-34.** **Găsirea țintei.** Cardul caută, la fiecare 200 ms, prima țintă din lista pasului care există în pagină și are lățime mai mare ca zero (elementul cu atributul `data-tour` de acea valoare). Când o găsește o aduce în centrul ecranului dacă e în afara lui (derulare lină, instantanee cu „mișcare redusă”) și așază inelul pe ea cu 4 px în jur. Dacă elementul dispare, caută din nou. Dacă după 4 secunde de la începutul pasului nu a găsit nimic, cardul arată avertismentul „Elementul nu e pe ecran acum…”. Inelul este vizibil numai dacă ținta are lățime pozitivă și este măcar parțial pe ecran. Cardul nu apasă, nu tastează și nu trimite nimic.

**CAD-35.** **Textul cardului.** Textul arătat este, în ordine: textul „indisponibil”, când pasul cere emițătorul demo și acesta nu rulează și pasul are un astfel de text; altfel textul „făcut”, când elementul țintă sau un părinte al lui are `data-tour-done="true"` și pasul are text „făcut”; altfel textul „gol”, când elementul țintă sau un părinte al lui are `data-tour-empty="true"` și pasul are text „gol”; altfel textul pasului. Un pas fără text „făcut” ignoră semnalul „făcut”. Fiecare pas are titlu, text și text „lipsă” în ambele limbi. Textele pasului sunt scurte: cel mult două propoziții și sub 200 de caractere; titlul sub 40; textul „gol” și „făcut” între 20 și 260 de caractere; textele nu au liniuță lungă iar cele englezești nu au diacritice. Numai patru pași au text „gol”: montajul, aprobarea, linkul urmărit și Frontrow; numai aprobarea are text „făcut”. Mecanismul „indisponibil” rămâne chiar dacă nici un pas din cei 14 nu îl folosește; starea „indisponibil” afișează textul și lasă „Înainte” să meargă mai departe, iar cardul nu mai caută țintă. Pe date proaspete, pașii 10 și 12 (montaj și link urmărit) nu inventează conținut: spun ce lipsește. Singura cerere de rețea pe care turul o poate face este citirea stării emițătorului demo (pentru un pas cu „nevoie”).

**CAD-36.** **Colțul cardului.** Cardul se așază în colțul unde acoperă cel mai puțin ținta. Ordinea de încercare: stânga-jos, dreapta-jos, dreapta-sus, stânga-sus; fără țintă și fără zone de ocolit se alege stânga-jos. Pentru fiecare colț se calculează dreptunghiul cardului: la stânga la marginea de 16 px plus decalajul din stânga (lățimea barei laterale a consolei, zero în Event Control pe tot ecranul unde bara e acoperită), la dreapta la 16 px de margine; jos la 40 plus 16 px de marginea de jos, sus la 16 plus 56 px de marginea de sus. Suprapunerea cu ținta se numără de două ori; suprapunerile cu zonele de ocolit (elementele cu `data-tour-avoid`; când valoarea e „children” contează dreptunghiurile copiilor) se adună o dată. Primul colț cu suprapunere zero este ales; dacă nu există, cel cu suprapunerea cea mai mică (la egalitate, primul din ordine). Colțul se recalculează la fiecare citire a țintei și la redimensionare și derulare.

**CAD-37.** **Tastele turului.** Ascultă în fază de captare (înaintea ecranului): Escape oprește turul (și oprește propagarea, ca Escape-ul ecranului să nu se întâmple); dacă focusul e într-un câmp care nu e `input` (textarea, select, câmp editabil), Escape rămâne al câmpului. Săgeată dreapta merge înainte, săgeată stânga înapoi. Cu Ctrl, Meta sau Alt apăsat nimic nu se întâmplă. Într-un câmp text săgețile sunt ale câmpului, cu excepția: săgeată dreapta într-un `input` gol (cursorul la capăt), săgeată stânga într-un câmp gol. Săgeata dreapta la ultimul pas, sau săgeata stângă la primul, oprește turul (nu există pas de mers).

**CAD-38.** **Automat.** Cât „Automat” e bifat, după 21 de secunde pe un pas se trece la următorul; la ultimul pas, după 21 de secunde, turul se oprește. Cronometrul pornește din nou la fiecare pas și la fiecare vizită; debifarea îl anulează. Bifarea este păstrată în starea din 4.7.

**CAD-39.** **Turul nu scrie.** Nici un fișier al turului nu importă o acțiune de server, un client de scriere sau magazia; nici un pas nu are acțiune; singura cerere este `POST /api/regie/emitator` cu acțiunea „status” (citire). Scrierile din pagină sunt numai în `sessionStorage`. Pașii cu panou sau întrebare doar arată: pagina nu apasă nimic în numele prezentatorului.

**CAD-40.** **Pasul QM.** La pasul 8 balonul QM se deschide pe Event Control și scrie în câmpul lui întrebarea „Ce probleme avem?” / „What problems do we have?” (cheia primei întrebări pregătite); la fiecare vizită a pasului textul este scris o singură dată; nimic nu e trimis; prezentatorul apasă Enter; răspunsul vine și fără cheie de model (motorul determinist). Un pas fără întrebare scrisă lasă panoul QM închis ca să nu acopere ce se arată.

**CAD-41.** **Tastatură și cititor de ecran.** Pe fiecare pagină de consolă primul Tab ajunge la „Sari la conținut”, vizibil când are focus. Orice buton ajuns cu tastatura arată un contur de 2 px solid, decalat 2 px, indiferent de umbra variantei. Un popover dă focusul butonului lui la Escape și se închide când Tab iese din el. Căutarea dintr-un tabel anunță numărul de rânduri rămase într-o regiune de stare. Pe ecran atins fiecare țintă de atingere are cel puțin 44 px înălțime (și lățime pentru segmentate, filtre, logo, cont).

**CAD-42.** **Tokeni, nu valori brute.** Orice culoare, curbă de mișcare și durată vine din tokenii din 4.5. Nu trebuie să existe culoare hex, `cubic-bezier`, durată în ms pe tranziție sau animație ori durată Tailwind brută în paginile și componentele aplicației. Singurele excepții sunt scena 3D și o linie care spune explicit de ce păstrează valoarea.

**CAD-43.** **Contrast.** Text mic pe fundalul lui: cel puțin 4,5:1; pictograme, margini, bare, text mare: cel puțin 3:1. Textul de pe umplerea cyan sau roșie este închis (alb pe #00b8eb are 2,3:1); marginea unui câmp este mai deschisă decât marginea cardului. Culoarea de avertisment (chihlimbar) trebuie să se deosebească de roșu: raportul dintre componenta verde și cea roșie a lui #f1be72 este peste 0,55, iar tenta de avertisment diferă de tenta roșie.

**CAD-44.** **Mișcare și transparență reduse.** Cu „mișcare redusă” orice mișcare devine o estompare de 200 ms; cardul turului și inelul nu se animă; derularea către țintă este instantanee. Cu „transparență redusă” sau „contrast mai mare” materialele devin opace, estomparea dispare; cu „contrast mai mare” marginile se întăresc.

**CAD-45.** **O singură zonă.** Toate paginile organizatorului stau în același cadru (o zonă „control” pentru Event Control și o zonă „consola” pentru restul); `/start`, `/echipa` și `/program` primesc același cadru fără propria lor pagină, numai pentru o sesiune care are meniul (altfel se desenează sub antetul de site).

**CAD-46.** **Evenimentul activ în consolă.** Vezi 3.8. Linia „eveniment pregătit” stă sus, linia „demo” stă jos, nu pe Event Control și nu pe paginile evenimentelor; ele apar numai când există și alt eveniment; poarta de eveniment se aplică numai când un cookie de eveniment există și evenimentul pregătit este activ, iar calea nu citește evenimentul activ.

**CAD-47.** **Tabelele pe telefon.** Sub 640 px un tabel devine o listă grupată de rânduri pe două linii, fără efecte; fiecare celulă în afară de prima poartă numele coloanei, scris la randare (nu după montare); un rând care vine din propria componentă este lăsat neatins. Pe telefon, la un tabel cu limită de 10, 15 sau 20 de rânduri, doar atâtea rânduri se văd și un buton arată restul („Arată încă <n>” cu n = rândurile peste limită, sau „Arată restul rândurilor” când numărul nu se știe). Pe ecran lat tabelul nu lățește pagina (derulează orizontal în card).

**CAD-48.** **Confirmări.** Orice acțiune care distruge ceva sau nu se poate desface ușor trece printr-un dialog de confirmare cu perdea (ștergerea din constructorul de organigramă, retragerea acordului artistului, respingerea cu motiv, „Pornește de la zero”, „Încheie” la un contract, „Scoate” la un clip, „Coduri noi” la QR). Dialogul spune într-o propoziție ce se întâmplă, are „Renunț” (butonul sigur, cu focus) și butonul de confirmare, buton de închidere în colț, închidere la Escape și la clic pe perdea.

**CAD-49.** **Fără chei pe ecran.** O cheie de dicționar nu trebuie să ajungă niciodată pe ecran în loc de text (o cheie lipsă ar apărea ca ea însăși). Pe oricare dintre paginile fără parametru, în ambele limbi, textul vizibil nu conține nici o cheie de forma prefix, punct, cuvânt (de exemplu `tour.next`).

### 5.2 Fluxuri

#### 5.2.1 Schimbarea limbii

1. Utilizatorul apasă „EN” (sau „RO”) în comutator. Dacă este limba curentă, nu se întâmplă nimic.
2. Comutatorul se dezactivează și cere serverului acțiunea de limbă cu valoarea aleasă.
3. Serverul verifică valoarea: dacă nu e exact „ro” sau „en”, se oprește fără să scrie.
4. Serverul scrie cookie-ul `scena_lang` (cale „/”, un an, `SameSite=Lax`, fără `httpOnly`).
5. Clientul reîmprospătează pagina curentă pe loc; serverul citește cookie-ul și desenează totul în limba nouă (inclusiv atributul `lang` al documentului, titlul, banda „Demo”, banda „doar-citire” și toate componentele de sub furnizorul de limbă).
6. Comutatorul revine la starea activă; opțiunea aleasă are `aria-checked="true"`.

Un test de browser verifică și că, după schimbare, cookie-ul `scena_lang` există cu valoarea „ro” sau „en” exact.

#### 5.2.2 Prima desenare a consolei

1. Rădăcina citește limba (cookie) și sesiunea (poarta a pus sesiunea în cerere).
2. Cadrul consolei se desenează cu înlocuitori (bara laterală fără intrări marcate, bara de sus ca un rând gol) cât timp sesiunea și magazia se citesc.
3. Când datele sunt gata: se alege meniul (CAD-13, CAD-15), se citește evenimentul activ (cookie `scena_eveniment`, valabil numai dacă sesiunea poate gestiona evenimente și evenimentul există; altfel evenimentul demo), se compune cardul de eveniment (3.2) și cardul de sesiune, se desenează bara de sus și pastila de conexiune.
4. Fiecare limită asincronă a cadrului primește limba ca valoare proprie (fiecare furnizor de limbă din cadru primește limba), nu doar prin furnizorul rădăcinii, ca primul HTML să fie același cu ce desenează browserul; numărul acestor limite este egal cu numărul furnizorilor.

#### 5.2.3 Salt rapid: ce face serverul, pas cu pas

Acțiunea de pe server primește un singur argument: textul. Sesiunea se citește din cerere, niciodată din argument. În ordine:

1. Fără sesiune sau argument care nu e text: lista goală.
2. Se ia textul, se taie spațiile de la capete, se păstrează cel mult primele 80 de caractere, se aduce la litere mici fără diacritice. Mai puțin de 2 caractere: lista goală.
3. Se află domeniul sesiunii (părțile organizației pe care o poate vedea). Fără domeniu (fan, artist, echipă, nimeni): lista goală.
4. Dacă este activ un eveniment pregătit (nu cel demo): lista goală (oamenii și locurile evenimentului demo nu sunt ale acestui browser).
5. Se întocmesc grupurile în ordinea fixă, fiecare cu cel mult 5 rezultate, doar dacă sesiunea are dreptul la pagina în care deschide rezultatul și rezultatul este verificat ca pagina însăși (postul unui departament oprit nu este găsit):
   - **Oameni**: dreptul la pagina Oameni; se potrivește numele persoanei (fără diacritice); înregistrarea există, are nume nevid și este în domeniul sesiunii; rezultat: titlu numele, notă titlul postului, adresă `/consola/oameni/<id post>`.
   - **Posturi**: numai pagina consolei organizatorului (dreptul „harta”); se potrivește titlul postului; notă numele afișat al locului postului; adresă `/consola/post/<id>`.
   - **Departamente**: căutarea structurii după cod și nume; fiecare, verificat cu dreptul la casa lui; titlu numele, notă codul, adresă `/consola/departament/<id>`.
   - **Locuri pe hartă**: dreptul la Event Control; locurile de muncă sortate după numele afișat (ordine românească, numerică); se potrivește numele afișat sau numele; dacă domeniul nu e „tot”, locul trebuie să fie în domeniu; nivelul trebuie să se deschidă chiar la acel loc pentru sesiune; adresa este Event Control cu `zona` (dacă locul are zonă) și `loc=<id>`; titlu numele afișat, notă numele zonei. Apoi zonele a căror nume se potrivește și care sunt permise (pentru un post, zona trebuie să conțină un loc din domeniu); adresă Event Control cu `zona`; titlu numele zonei, notă tipul zonei. Locurile vin înaintea zonelor, fără dublură, în total cel mult 5.
   - **Contracte**: dreptul la pagina Oameni; se potrivește numărul, numele firmei sau obiectul; contractul e în domeniu; titlu „<număr> · <firmă sau id firmă>”, notă obiectul, adresă `/consola/contracte/<id>`.
   - **Parteneri**: dreptul la banii; locurile partenerilor; se potrivește numele afișat; adresă `/consola/parteneri/<id>`.
   - **Decizii**: dreptul „harta”; cele mai noi 100 de decizii (pagina nu listează mai multe); se potrivește textul deciziei; notă locul; adresă `/consola/decizii#<id>`.
6. Se întoarce lista de grupuri; un fel fără rezultat nu apare. Un rezultat are exact câmpurile fel, id, titlu, notă, adresă.

Efecte: proprietarul și organizatorul găsesc tot; un șef de departament găsește oamenii departamentului lui, departamentul și locurile lui, nici un post, nici o decizie, nici un partener; un post de execuție sau un șef de echipă nu găsește nici un om și nici un contract (găsește cel mult departamentul și locul); un fan, un artist, echipa și nimeni nu găsesc nimic.

Clientul: după 220 ms de la ultima tastă și cu cel puțin 2 caractere, cere răspunsul; până vine, lista arată paginile plus „Se caută…”; la eroare arată „Căutarea nu a răspuns. Paginile din meniu rămân în listă.”.

#### 5.2.4 Mersul turului

1. Butonul „Prezentare în 5 minute” pornește starea la pasul 0, „Automat” oprit, vizită +1, și cere mutarea.
2. Cardul se montează (în corpul documentului, sau în elementul pe ecran complet când browserul este în ecran complet; pe server nu desenează nimic).
3. La montare și la fiecare vizită: dacă mutarea a fost cerută, navighează la adresa pasului (CAD-33).
4. La fiecare 200 ms: găsește ținta (CAD-34), actualizează „gol” și „făcut” (CAD-35), mută inelul și recalculează colțul cardului (CAD-36). Resturile se opresc la demontare.
5. „Înainte”: dacă mai există pas, merge la el (mutare cerută); la ultimul pas („Încheie”) oprește turul. „Înapoi”: la pasul anterior; dezactivat la primul pas. „Oprește”: șterge starea și cardul dispare.
6. Tastele (CAD-37) și „Automat” (CAD-38) fac aceleași mutări.
7. Când turul se oprește, cardul și inelul dispar; starea din `sessionStorage` este ștearsă.

### 5.3 Rute și acțiuni de server ale cadrului

| Cale sau acțiune | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/api/regie/modul` | GET | cookie-ul de sesiune (proprietar sau rol) | obiect cu un singur câmp `read_only` (adevărat sau fals) | 200 cu `Cache-Control: no-store`; 401 cu `{ "error": "Neautorizat." }` fără sesiune; o eroare cunoscută a magaziei se întoarce cu codul ei; orice altă eroare se propagă |
| `/api/regie/emitator` | POST | `{ "action": "status" }` | `{ "emitter": { "running": adevărat sau fals } }` | 403 pentru un rol care nu e organizator sau proprietar; folosit doar de un pas de tur cu „nevoie” (nici unul din cei 14); un răspuns fără succes se citește „nu rulează” |
| acțiune de server: limbă | (formular de acțiune) | text | nimic | ignoră valorile altele decât „ro” și „en” |
| acțiune de server: salt rapid | (formular de acțiune) | text | listă de grupuri (5.2.3) | sesiunea se ia din cerere |

Detalii pentru [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md): pagina de parolă și rutele lui `/api/regie/...` sunt sub poartă; cadrul presupune că poarta a pus sesiunea în cerere și antetul `x-scena-path` cu calea.

### 5.4 Pagina de răspuns fără React

Câteva răspunsuri nu sunt pagini ale aplicației (un cod vechi pe `/intra`, prea multe încercări la parolă): sunt un singur document HTML mic cu titlul „Acces · Cue Drop”, `lang` „ro” sau „en”, `robots` „noindex”, `viewport` standard. Nu poate încărca stilurile, deci poartă singur culorile: canvas #141b24, surface #202a35, ink #f2f5fa, ink3 #a4b3c5, edge #384758, brand #00b8eb (exact cele din 4.5). Conține marca, un titlu (h1), o propoziție, și sub ele banda „Demo HACKSTAGE · nu este magazinul oficial”. Nu conține liniuță lungă. Un test compară fiecare dintre cele șase culori cu tokenii.

### 5.5 Reguli de algoritm: sumar

- **Intrarea curentă**: cea mai lungă potrivire de prefix (CAD-17).
- **Salt rapid pagini**: începe-cu înaintea conține (CAD-22).
- **Colțul cardului**: scorul (suprapunere cu ținta de două ori plus suprapunerile cu zonele de ocolit), primul cu zero (CAD-36).
- **Textul cardului**: indisponibil, apoi făcut, apoi gol, apoi pasul (CAD-35).
- **Starea conexiunii**: ordinea din CAD-28.
- **Vârsta datelor**: secunde întregi (rotunjit în jos) de la ultima citire reușită, sau de la start; în minute întregi în jos de la 120 de secunde.
- **Ținte**: primul `data-tour` din listă cu lățime mai mare ca zero.
- **Rezervele de dicționar**: engleză, română, cheia.

### 5.6 Reguli de așezare pe lățimi

| Lățime | Ce se vede |
|---|---|
| 768 px și peste | bara laterală de 13,25 rem, bara de sus, pastila de conexiune fixă în colț, fără bara de file |
| sub 768 px | rândul mărcii, bara de file și foaia „Mai mult”, fără bară de sus, pastila în rândul mărcii (doar punct în afara consolei), spațiul de jos al corpului = banda + bara de file |
| sub 640 px | antetul de site ascunde „Date de test”; tabelele devin liste; cardul turului ocupă lățimea ecranului minus 1 rem |
| ecran atins | ținte de 44 px |

### 5.7 Titlurile paginilor (română în engleză)

Titlul unei pagini este „<titlu> · Cue Drop”. În engleză titlul se ia din lista de mai jos; un titlu care nu e în listă rămâne cel românesc. Lista este închisă: fiecare pagină își cere titlul prin această listă.

| RO | EN | RO | EN | RO | EN |
|---|---|---|---|---|---|
| „Ghid de testare” | „Testing guide” | „Mesajul artistului” | „Artist message” | „Biletul de o zi” | „The one-day ticket” |
| „Sala de așteptare” | „The waiting room” | „Echipa” | „The team” | „Pagina nu există” | „Page not found” |
| „Studio” | „Studio” | „Start” | „Start” | „Telecomanda” | „Remote” |
| „Ecranul de scenă” | „The stage screen” | „Prezentare” | „Pitch” | „Departament” | „Department” |
| „Jackpot UGC” | „Jackpot UGC” | „Montaj Jackpot” | „Jackpot montage” | „Clip Jackpot” | „Jackpot clip” |
| „Bucla” | „The Loop” | „Ce arde azi” | „What is burning today” | „Starea scenei” | „Stage status” |
| „Integrare” | „Integration” | „Post” | „Post” | „Salarizare” | „Payroll” |
| „Jurnal QM” | „QM log” | „Creierul” | „The brain” | „Lansare” | „Launch” |
| „Anti-fraudă” | „Anti-fraud” | „Bugete” | „Budgets” | „Clipuri” | „Clips” |
| „Constructor de organigramă” | „Org chart builder” | „Ciornă de structură” | „Structure draft” | „Structura” | „Structure” |
| „Oameni” | „People” | „Evenimente” | „Events” | „Eveniment nou” | „New event” |
| „Eveniment” | „Event” | „Postul meu în eveniment” | „My post in the event” | „Structura evenimentului” | „Event structure” |
| „Acreditări” | „Accreditations” | „Poartă” | „Gate” | „Acreditarea mea” | „My accreditation” |
| „Firme” | „Companies” | „Recomandări” | „Recommendations” | „Stoc” | „Stock” |
| „Jurnal de incident” | „Incident log” | „Decizii” | „Decisions” | „Punct de lucru” | „Work point” |
| „Incident” | „Incident” | „Mesaje” | „Messages” | „Contracte” | „Contracts” |
| „Contract” | „Contract” | „Dosar persoană” | „Person record” | „Venituri” | „Revenue” |
| „Surse de date” | „Data sources” | „Suport” | „Support” | „Juridic” | „Legal” |
| „Raport partener” | „Partner report” | „Parteneri” | „Partners” | „Facturi” | „Invoices” |
| „Raport” | „Report” | „Logistică” | „Logistics” | „Coduri QR” | „QR codes” |
| „Campanie de clipuri” | „Clip campaign” | „Participant” | „Participant” | „Înscriere” | „Sign-up” |
| „Biletul meu” | „My ticket” | „Locația mea” | „My location” | „Bilete de test” | „Test tickets” |
| „Comanda ta” | „Your order” | „Bilete” | „Tickets” | „Coș” | „Cart” |
| „Plată simulată” | „Simulated payment” | „Program” | „Programme” | „Postul meu” | „My post” |
| „Event Control” | „Event Control” | „Pagina artistului” | „The artist's page” | „Peretele regiei” | „The director's wall” |
| „Regie” | „Direction desk” | „Frontrow” | „Frontrow” | „Intră ca fan” | „Enter as a fan” |
| „Misiuni” | „Missions” | „Misiune” | „Mission” | „Panoul meu” | „My panel” |
| „Misiuni Frontrow” | „Frontrow missions” | „Feed Frontrow” | „Frontrow feed” | „Clasament Frontrow” | „Frontrow leaderboard” |
| „Shop Frontrow” | „Frontrow shop” |  |  |  |  |

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

Cadrul nu apelează servicii externe și nu citește variabile de mediu proprii (secretul sesiunii și cheile sunt ale modulului 01; ale modelelor, ale lui QM și ale vocii). Folosește:

| Ce | La ce | Rezervă |
|---|---|---|
| Fonturi (Inter, Anton) | textul aplicației; se descarcă la construire și se servesc de aplicație, nu de un CDN la cerere | șirul de fonturi de sistem din 4.5 |
| Cookie-uri (`scena_lang`, `scena_eveniment`, sesiunea) | limba, evenimentul, identitatea | fără cookie: româna, evenimentul demo, parola |
| `sessionStorage` | starea turului | blocat: turul trăiește până la schimbarea paginii |
| `window.name` și parametrul `in` | modul panou al peretelui | fără ele: cadru obișnuit |
| `history.pushState` și evenimentul `popstate` | mutarea turului în aceeași pagină (Event Control) | navigare obișnuită |
| `matchMedia` | lățimea de telefon (768 px) pentru secțiuni cu file; „mișcare redusă” pentru derulare și animații | pe server se presupune ecran lat |
| `fullscreenchange` și elementul pe ecran complet | locul unde se montează cardul turului | corpul documentului |
| `visibilitychange` | pauza pastilei de conexiune și a benzii „doar-citire” | considerat vizibil |
| `fetch` către `/api/regie/modul` | banda „doar-citire”, la 10 secunde | se păstrează ce se arăta |
| `Intl` (număr, monedă, dată, oră) | formatele din CAD-07 | |
| Tastatura (Ctrl sau ⌘ plus K, săgeți, Escape, Tab) | salt rapid, tur, dialoguri, file | |

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Cookie `scena_lang` cu o valoare necunoscută („fr”) | se citește „ro”; acțiunea de limbă nu o scrie niciodată |
| Se apasă „EN” când limba e deja „en” | nimic: nu se trimite și nu se reîmprospătează |
| Textul unei chei lipsește în engleză (greșeală) | se arată textul românesc, apoi cheia; construirea trebuie să cadă înainte (CAD-04) |
| Un loc `{nume}` fără valoare | rămâne scris cu acoladele |
| O pagină cu titlu care nu e în listă (5.7) | titlul rămâne în română și în engleză; un test cade pentru pagina nouă |
| Sesiune fără meniu (post) pe o pagină de consolă | fără bară laterală, fără bară de file, fără câmp de salt rapid; bara de sus are doar „Cue Drop” și limba |
| Departamentul 52 oprit | dispar „Lansare” și „Anti-fraudă”; grupul „Platformă” rămâne cu celelalte patru |
| Toate intrările unui grup ascunse | grupul dispare |
| Pagina curentă nu e în meniu (`/consola/departament/x`) | nici o intrare marcată; „Unde ești” arată doar „Cue Drop”; „Mai mult” este marcat pe telefon |
| Pagina curentă într-un grup pliat | grupul se deschide singur |
| Se schimbă pagina într-un alt grup după ce utilizatorul a pliat sau deschis grupuri | alegerile utilizatorului se șterg, iar regula de bază se aplică din nou |
| Foaia „Mai mult” deschisă și adresa se schimbă | foaia se închide |
| ⌘K apăsat înainte ca pagina să pornească | nu face nimic; se reîncearcă |
| Salt rapid: text de 5000 de caractere | se taie la 80; găsirea nu strică nimic |
| Salt rapid: text gol sau de un singur caracter | nimic găsit |
| Salt rapid: serverul nu răspunde | „Căutarea nu a răspuns. Paginile din meniu rămân în listă.” |
| Salt rapid: text nou înainte să vină răspunsul vechi | răspunsul vechi nu se desenează |
| Salt rapid: un eveniment pregătit este activ | nimic găsit pe server (paginile rămân) |
| Salt rapid: sesiune de fan, artist, echipă sau fără sesiune | nimic găsit |
| Salt rapid: textul căutat are diacritice („Logistică”) sau nu („logistica”) | găsește aceeași intrare |
| Antetul de site pe `/start` pentru proprietar | nu se desenează: cadrul consolei îl înlocuiește |
| Antetul de site pe `/regiex` | se desenează (prefixul nu se potrivește) |
| Banda „doar-citire” fără sesiune | cererea primește 401; banda nu apare (pagina de parolă nu o arată) |
| Banda „doar-citire” offline | rămâne cum era |
| Se citește banda într-o filă ascunsă | nu se cere nimic |
| Un panou al peretelui | fără antete, benzi, meniuri; marcajul rămâne după linkuri |
| Turul pornit și pagina reîncărcată | cardul rămâne la același pas și nu mută pagina |
| Turul pornit, apoi o filă nouă | filă fără stare: fără tur (starea e a filei) |
| Ținta unui pas nu apare în 4 secunde | cardul adaugă avertismentul și se poate continua |
| Ținta există dar e în afara ecranului | se derulează în centru; inelul e ascuns cât ținta e în afară |
| Pagina unui pas dă „nu există” (de exemplu rolul nu are drept) | cardul rămâne, avertismentul apare după 4 secunde, se continuă cu „Înainte” |
| Se apasă săgeată dreapta în câmpul QM cu text | rămâne a câmpului |
| Escape într-un câmp de text (textarea) cât turul rulează | rămâne a câmpului; Escape în rest oprește turul |
| Escape într-un `input` | oprește turul |
| Săgeată stânga la primul pas sau săgeată dreapta la ultimul | oprește turul |
| „Automat” bifat și se ajunge la ultimul pas | după 21 de secunde turul se oprește |
| Browser în ecran complet | cardul se montează în elementul pe ecran complet |
| Pasul 7 (Event Control pe tot ecranul) pe un browser fără WebGL | pagina decide ce arată harta; ținta „kpi” (cifrele) poate fi găsită când „map” nu este |
| Pasul 11 când singurul clip e deja aprobat | cardul spune că un clip a fost deja aprobat; nu spune că nimic nu așteaptă |
| Pașii 10 și 12 pe date proaspete | cardul spune ce lipsește; nu se inventează clip |
| Pasul 14 cu coada goală | cardul spune că nu așteaptă nimic; cu coada plină spune ce e Frontrow |
| Un rol care nu e organizator apasă un link de tur | turul se poate porni numai din butoanele proprietarului și organizatorului; rolurile fără pagini nu au buton |
| Pagină care nu există în consolă | pagina „nu există” în interiorul cadrului, buton spre `/control` |
| Pagină de rol altuia (departament străin) | aceeași pagină „nu există”, aceeași formulare, buton spre pagina de pornire a rolului |
| Linia evenimentului: nu există nici un alt eveniment decât cel demo | nu se desenează |
| Linia evenimentului: cookie de eveniment cu un id care nu există sau al unei sesiuni fără drept | se citește evenimentul demo |
| Telefon sub 640 px cu un tabel de 12 rânduri și limită 10 | se văd 10 rânduri, butonul „Arată încă 2” |

### 6.3 Precizări

Precizările de aici au prioritate față de secțiunile anterioare.

1. **Numărul pașilor turului este 14, nu 12.** O notă mai veche vorbește despre 12 pași; codul, testele și documentul funcțional spun 14. Se construiesc 14, în ordinea din 3.10.3, iar progresul se scrie „<la> din 14”.
2. **Ritmul „5 minute”.** Numele „Prezentare în 5 minute” este o rotunjire: 14 pași × 21 de secunde = 294 de secunde, care rotunjite în minute dau 5. Pe `/start` numărul de minute se calculează din aceeași înmulțire (nu se scrie de mână).
3. **Ce poartă meniul pe telefon.** Documentul funcțional spune „patru file”; ele sunt primele trei intrări din „Acum” plus „Mai mult”. Nu trebuie adăugate alte file.
4. **Instrumente.** În vechile documente „Poarta” era în „Instrumente”; în cod este în „Oameni și acces”. Uneltele sunt cinci (Start, Regie, Coduri QR, Echipa, Program).
5. **Studio fani.** „Studio fani” este în grupul „Fani și conținut”, imediat după „Studio”, cu ruta `/consola/studio/fani`; grupul are opt intrări.
6. **Titlu de bară laterală.** Cuvântul de marcă se desenează cu litere mici, cu un punct de mijloc cyan; textul din dicționar și numele accesibil rămân „Cue Drop”.
7. **Nu există „felinar”.** Luminozitatea rândurilor după cursor nu se desenează. Dacă cineva vrea să o adauge, formula din aplicația de referință este: luminozitatea unui rând este 1 la flacără, scade cu distanța în rânduri împărțită la 2,5 la puterea 1,5 (1 minus acest număr), se rotunjește la 40 de trepte (1/40), nu coboară sub 0,65; flacăra se apropie de țintă prin netezire exponențială cu constanta 90 ms. Nu face parte din cerințe.
8. **„Despre această pagină”.** Piesele comune „rând pliat”, „mai multe opțiuni” și „rânduri cu o singură acțiune” aparțin acestui modul; paginile le folosesc, dar le cer cu aceste etichete.
9. **Limbă pe pagini fără antet.** Pagina de parolă nu are comutator; limba ei urmează cookie-ul (cel puțin pagina arată în limba aleasă înainte).
10. **Unde stă pastila.** Ea este desenată de bara live a consolei și de ecranele care o cer; notificările de sub ea aparțin [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md) și nu trebuie amestecate cu pastila.
11. **Datele „live”.** Pastila nu spune „Live”: „Live” îl spune numai sursa de date a paginii (modulul 08).
12. **Ce ceas folosește pastila.** Pastila și vârsta datelor se calculează cu ceasul real al browserului (nu cu ceasul demo al simulării), pentru că măsoară timpul real al conexiunii; cardul turului și contoarele lui (200 ms, 4 secunde, 21 de secunde) folosesc tot ceasul browserului. Regula „domeniul nu citește ceasul de perete” ține de modulul 02 și nu se aplică acestor piese de client.
13. **Un test de „cheie brută”.** Verificarea că pe nicio pagină nu apare o cheie de dicționar folosește o formă de tip prefix plus cuvinte separate cu puncte, pentru prefixele cadrului și ale celorlalte teme principale (de exemplu tour, nav, lang, ctl, qm, ui, st).
14. **Cum rămâne cu rolul „marketing”.** Are logo spre `/consola/studio/fani` și nici „Start”, nici „Consola”; nu are meniul consolei.
15. **Poarta de eveniment și ceasul.** Poarta de eveniment (3.8) nu citește ora; se bazează numai pe cookie și pe cale.

## 7. Criterii de acceptare

Datele demo ale testelor sunt în 4.6. Fiecare linie de mai jos devine un test; testele de unitate au nevoie de un randator static de componente și de o magazie în memorie, cele de browser de aplicația pornită.

### 7.1 Grupul de teste „nav” (meniul consolei și banda demo)

- Dacă se citește meniul, atunci are cinci grupuri în ordinea „acum”, „oameni”, „bani”, „fani”, „platforma”, cu etichetele „Acum”, „Oameni și acces”, „Bani”, „Fani și conținut”, „Platformă”.
- Dacă se citesc intrările, atunci sunt 29, cu etichetele din 4.4 pe grupuri: „Event Control”, „Ce arde azi”, „Mesaje”, „Jurnal incidente”, „Decizii” / „Structura”, „Oameni”, „Acreditări”, „Poartă”, „Evenimente” / „Financiar”, „Venituri”, „Parteneri”, „Raport”, „Logistică” / „Studio”, „Studio fani”, „Clipuri”, „Bucla”, „Frontrow”, „Mesajul artistului”, „Recomandări”, „Suport” / „Integrare”, „Lansare”, „Anti-fraudă”, „Juridic”, „Creierul”, „Jurnal QM”.
- Dacă se compară cu rutele vechi, atunci nici o rută nu s-a schimbat; singurele intrări noi sunt „Integrare” (`/consola/integrare`), „Mesajul artistului” (`/consola/mesaj-artist`) și „Studio fani” (`/consola/studio/fani`); toate rutele și toate slug-urile sunt distincte.
- Dacă se verifică starea intrărilor, atunci toate sunt „gata”, prima este „Event Control” pe `/control`, iar „Ce arde azi” duce la `/consola/semnale`.
- Dacă se citește fiecare grup din dicționar, atunci are text în ambele limbi, iar cel românesc este identic cu eticheta listei.
- Dacă se citesc uneltele, atunci sunt `/start`, `/regie`, `/qr`, `/echipa`, `/program`, în ordinea aceasta, toate „gata”.
- Dacă se citește textul benzii „Demo”, atunci este exact „Demo HACKSTAGE · nu este magazinul oficial”.

### 7.2 Grupul de teste „app-sidebar” (bara laterală)

- Dacă se desenează bara laterală pe `/control`, atunci linkurile sunt cele ale celor 29 de intrări și ale celor 5 unelte, în aceeași ordine, fiecare etichetă apare ca text, iar `aria-current="page"` apare exact o dată, pe `/control`.
- Dacă se desenează pe `/control`, atunci fiecare grup are butonul `nav-group-btn-<id>` cu `aria-controls="nav-list-<id>"`; doar „acum” are `aria-expanded="true"` și `data-open="true"`.
- Dacă pagina curentă este `/consola/venituri`, atunci „bani” și „acum” sunt deschise, „fani” este pliat, iar linkul `/consola/venituri` are `aria-current="page"`.
- Dacă se verifică aspectul, atunci corpul de pagină și cadrul consolei poartă atributul `data-ui="apple"`, ambele layouturi (`/control` și `/consola`) folosesc cadrul consolei, iar tokenii nu redefinesc variabilele vechi în afara regulii cu `data-ui`.
- Dacă se verifică fișierele de aspect, atunci nu conțin liniuță lungă sau scurtă.

### 7.3 Grupul de teste „shell-topbar” (bara de sus)

- Dacă se desenează bara de sus pe `/consola/venituri` cu meniul complet, atunci „Venituri” este pagina curentă cu `aria-current="page"`, există un combobox cu `aria-expanded="false"` și `aria-autocomplete="list"`, lista (`role=listbox`) este cea controlată de combobox, opțiunile sunt exact slug-urile celor 29 de intrări și ale celor 5 unelte, în ordine, opțiunile nu sunt linkuri, iar comutatorul `lang-ro` există.
- Dacă bara primește un meniu gol (sesiune de post), atunci nu are combobox, dar are `lang-en`.
- Dacă bara primește un meniu redus la două intrări, atunci opțiunile sunt exact acele două.
- Dacă bara laterală primește un eveniment („Eveniment de probă”, „Undeva”) și o sesiune („Proprietar”, „Date de test”), atunci apar `sidebar-event` și `sidebar-user` cu aceste texte, iar linkurile din grupuri nu se schimbă.
- Dacă se citesc fișierele barei, atunci nu au liniuță lungă sau scurtă.

### 7.4 Grupul de teste „a11y-shell” (accesibilitate)

- Dacă se desenează consola, atunci „Sari la conținut” este în dicționar în ambele limbi („Sari la conținut” / „Skip to content”), stă înaintea navigației meniului, trimite la o țintă care stă după bara de sus și ia focusul fără să fie o oprire proprie.
- Dacă se verifică stilul legăturii, atunci este mutată în sus (nu ascunsă cu „display: none” sau „visibility: hidden”) și revine la focus.
- Dacă se verifică butonul la focus de tastatură, atunci are contur solid de 2 px, decalat 2 px, iar regula vine după toate umbrele variantelor.
- Dacă ecranul e atins, atunci segmentatele, filtrele, logo-ul și contul au lățime minimă de 44 px.
- Dacă se desenează căutarea din tabel, atunci există regiunea de stare `table-search-status` goală, iar „Rânduri găsite: {n}” / „Rows found: {n}” are locul `{n}` în ambele limbi.
- Dacă se citește popoverul, atunci dă focusul înapoi butonului la Escape și se închide când Tab iese din el.
- Dacă bara de sus are găsire, atunci câmpul are numele „Caută o pagină, un om, un post sau un loc”, apare regiunea de stare și nu apare nici un rezultat găsit; fără găsire câmpul are numele „Caută o pagină din meniu”.

### 7.5 Grupul de teste „ds-page” (componente de pagină)

- Dacă se desenează antetul de pagină cu titlu, subtitlu și acțiune, atunci titlul este h1, subtitlul este într-un bloc, acțiunea stă în coloana din dreapta.
- Dacă subtitlul conține un bloc (details, paragraf), atunci este într-un `div`, nu într-un `p`, și nici un `p` nu e deschis când începe `details` (altfel hidratarea cade).
- Dacă se desenează containerul cu lățime „narrow” și eșalonare, atunci iese un `main` cu lățimea și eșalonarea; cu varianta „div” (pentru o pagină care stă deja în `main`) iese un `div`.
- Dacă se desenează trei pași și al doilea este curent, atunci unul e „done”, unul „todo”, iar exact unul are `aria-current="step"`.
- Dacă se desenează firimitura cu două elemente, atunci primul e link, ultimul are `aria-current="page"`.
- Dacă se desenează cifre, definiții, cronologie, notă și filtre-link, atunci fiecare iese cu semnele lui (valoare, termen, ton, ton, `aria-current`).
- Dacă se citește dialogul de confirmare, atunci folosesc dialogul cu perdea ștergerea din constructor, retragerea acordului, respingerea cu motiv și „Pornește de la zero”, iar dialogul are `role=alertdialog`, perdea și închidere la Escape.

### 7.6 Grupul de teste „notice-page” (răspuns fără React)

- Dacă se compară cele șase culori ale paginii de răspuns cu tokenii, atunci fiecare apare în fișierul de tokeni.
- Dacă se generează pagina cu un titlu și un text, atunci conține titlul într-un h1, textul, banda „Demo”, `name="robots" content="noindex"` și nici o liniuță lungă sau scurtă.

### 7.7 Grupul de teste „quick-find” (salt rapid cu găsire)

- Dacă proprietarul caută „Bar 6”, atunci un rezultat de fel „loc” cu titlul „Bar 6” are adresă `/control?` cu `loc` egal cu id-ul locului.
- Dacă proprietarul sau organizatorul caută, cu litere mari și fără diacritice, numele unui om, atunci îl găsesc în grupul „oameni”, cu titlul numele lui și adresa `/consola/oameni/<id post>`.
- Dacă se caută „bar”, „an”, „se”, „co”, „po” ca proprietar, atunci grupurile vin în ordinea oameni, posturi, departamente, locuri, contracte, parteneri, decizii (cele goale lipsesc), fiecare are cel mult 5 rezultate, iar un rezultat are exact câmpurile fel, id, titlu, notă, adresă, cu adresa începând cu „/”; o căutare largă („an”) are și oameni și posturi.
- Dacă se caută „bar”, „an”, „ion”, „maria”, „ctr”, „sef” ca proprietar, atunci nici un rezultat nu conține e-mail, „example.test”, telefon, dată de naștere, bază de plată, telefon de serviciu, e-mail de serviciu, dată de angajare sau rată.
- Dacă un șef de departament caută, atunci găsește oamenii departamentului lui, nu pe ai altora (pe care proprietarul îi găsește după același nume), nici un post, nici o decizie, nici un partener; fiecare om găsit e în ramura lui, fiecare departament e al lui, fiecare loc este în domeniul lui (sau o zonă care conține un loc din domeniu), fiecare contract al departamentului lui.
- Dacă un post de execuție sau un șef de echipă caută, atunci nu găsește nici un om și nici un contract (cel mult departament și loc).
- Dacă un fan, un artist, echipa, nimeni (nul) sau nedefinit caută orice, atunci lista este goală.
- Dacă textul este gol, de un caracter (cu spații) sau de 5000 de caractere, atunci lista este goală.
- Dacă se citește acțiunea de pe server, atunci este marcată ca acțiune de server, citește sesiunea din cerere, primește numai textul; iar clientul nu importă domeniul.
- Dacă se citesc numele felurilor, atunci „pagini” și fiecare din cele șapte fel au nume în ambele limbi.

### 7.8 Grupul de teste „tokens-contrast” (contrast)

- Dacă se citesc tokenii, atunci culorile sunt exact: canvas #141b24, surface #202a35, raised #303b47, border #384758, brand #00b8eb, ok #66d6aa, warn #f1be72, scarlet #ff747d, ink #f2f5fa, ink-3 #a4b3c5.
- Dacă se calculează contrastul, atunci alb pe cyan este sub 4,5:1 și marginea cardului pe card este sub 3:1 (de aceea există eticheta închisă și marginea de control).
- Dacă se verifică hârtia codului QR, atunci raportul dintre cerneală și hârtie este cel puțin 7:1 și hârtia este deschisă.
- Dacă se verifică fiecare pereche text/fundal din lista semantică (ink, ink-2, ink-3 pe canvas, surface, sunken, hover, raised; brand-ink pe raised, canvas, surface, brand-tint, brand-tint-2, sunken, hover; scarlet-ink, ok-ink, warn-ink pe raised, surface, canvas, tentele lor, sunken; on-strong pe brand-strong, brand-press, scarlet-strong, scarlet-press; on-brand pe brand), atunci raportul este cel puțin 4,5:1.
- Dacă se verifică fiecare pereche grafică (brand pe surface și canvas, scarlet pe surface și canvas, ok pe surface, warn pe surface și canvas, brand-strong și scarlet-strong pe surface, ink-3 pe surface, marginea de control pe surface și canvas), atunci raportul este cel puțin 3:1.
- Dacă se compară chihlimbarul cu roșul, atunci raportul verde/roșu al lui #f1be72 este peste 0,55 și tentele sunt diferite.
- Dacă se verifică suprafețele mixte folosite de pagini (sunken, canvas, raised, brand, scarlet, ok amestecate cu surface în procentele folosite), atunci textele de pe ele sunt cel puțin 4,5:1.
- Dacă se verifică marginea cyan, chihlimbar, roșie și verde pe card, atunci fiecare este cel puțin 3:1.
- Dacă se verifică textul pe materialele translucide (subțire cu ink; obișnuit și „chrome” cu ink și ink-2; gros cu ink, ink-2, ink-3, brand-ink, scarlet-ink; fond de etichetă cu ink și ink-2) peste harta de noapte, negru pur, harta de zi și alb, atunci raportul este cel puțin 4,5:1.

### 7.9 Grupul de teste „no-raw-literals” (fără valori brute)

- Dacă se scanează paginile și componentele (fără scena 3D), atunci sunt peste 100 de fișiere și nici unul nu conține culoare hex, `cubic-bezier`, durată în ms pe tranziție sau animație ori durată sau curbă Tailwind brută, în afara liniilor marcate cu motivul.
- Dacă detectorul primește „color: #2c99d6;”, „transition: opacity 200ms ease;”, „ease: cubic-bezier(0.2, 0, 0, 1)” și o clasă de durată brută, atunci le prinde; dacă primește „color: var(--ds-brand);”, un link cu „#main”, o tranziție cu tokeni și „&#8217;”, atunci nu le prinde.

### 7.10 Grupul de teste „table-phone” (tabel pe telefon)

- Dacă se desenează un tabel cu antet „Firmă”, „Tip”, „Total” și un rând „Paza”, „Pază”, „12”, atunci prima celulă nu are etichetă, a doua are numele coloanei „Tip”, a treia „Total”, la randare.
- Dacă o celulă are rol `primary`, `meta` cu „etichetat” și `value` cu număr, atunci rolurile ajung ca atribute, `meta` etichetat cere numele coloanei în față, iar un număr nu devine singur valoare.
- Dacă tabelul are clasă, „bare”, limită pe telefon 10, căutare și 12 rânduri, atunci clasa merge pe suprafața din jurul tabelului, „bare” scoate chenarul, apare căutarea și butonul „Arată încă 2”.
- Dacă un rând vine din propria componentă, atunci rămâne neatins.

### 7.11 Grupul de teste „titanium-system” (piese comune ale aspectului)

- Dacă se desenează firimitura, atunci pagina o randează la ea (cu `nav` numit „Pagina”, primul element link, ultimul `aria-current="page"`), iar bara de sus are locul `data-crumb-slot` lângă navigația ei, nu în interiorul ei; sub bară copia din pagină este ascunsă, iar „Unde ești” își ascunde eticheta când locul nu e gol.
- Dacă se citește dialogul de confirmare, atunci are subtitlu opțional, buton de închidere (`dialog-close`) cu numele din dicționar și păstrează focusul pe butonul sigur, nu pe cel de închidere.
- Dacă se citesc regulile tabelului, atunci butonul „mai multe rânduri” este ascuns pe ecran lat și tabelul nu lățește pagina.

### 7.12 Grupul de teste „lantern” (intrarea curentă)

- Dacă se caută intrarea curentă în lista rutelor, atunci `/control` și `/control/ceva` dau prima intrare, `/consola` și `/consola/departament/x` și `/altceva` nu dau nimic, `/consola/juridic` și `/consola/juridic/contradictii` dau „Juridic”.
- Dacă se caută fișierele cu marcajul zonei, atunci unul singur (cadrul consolei) îl folosește.
- Dacă se verifică fișierele, atunci nu au liniuță lungă sau scurtă.

### 7.13 Grupul de teste „header-links” (legăturile antetului)

- Dacă se ia fiecare rol (client cu și fără subiect, artist, echipă, organizator, post cu și fără link) și bilet nul sau „A5EEE0DCF938489B”, atunci fiecare adresă din antet trece de poarta rolului.
- Dacă se verifică rolurile, atunci nici unul nu are „Start”, nici „/”, nici `/bilete`.
- Dacă sesiunea este proprietarul, atunci legăturile sunt: logo „/”, start `/start`, consola `/control`, cont `/bilete`.
- Dacă un cumpărător are bilet, atunci contul lui este `/bilet/A5EEE0DCF938489B`; fără bilet este `/demo/client`; un artist nu are cont.

### 7.14 Grupul de teste „tour-steps” (modelul turului)

- Dacă se citește lista pașilor, atunci ordinea este shop, ticket, integrare, newevent, people, gate, control, qm, department, montage, approval, tracked, bucla, frontrow; părțile sunt (3 × bilete, 6 × organizare, 5 × engagement) și nu se amestecă.
- Dacă se numără pașii, atunci sunt între 10 și 14 (14) și pașii × 21 s nu depășesc 5 minute.
- Dacă se verifică dicționarul, atunci fiecare pas are titlu, text, text „lipsă”, întrebare scrisă și text „indisponibil” (când există) în ambele limbi, iar fiecare parte are eticheta ei în ambele limbi.
- Dacă se verifică lungimea, atunci fiecare text de pas are cel mult două propoziții și sub 200 de caractere, titlul sub 40, fără liniuță lungă sau scurtă.
- Dacă se citește engleza titlurilor și textelor, atunci nu conține ă, â, î, ș, ț.
- Dacă se citesc pașii cu text „gol”, atunci sunt exact montage, approval, tracked, frontrow, fiecare cu text de peste 20 și sub 200 (montage sub 260) de caractere, maximum două propoziții (aprobare trei), fără liniuță lungă, în engleză fără diacritice; „No clip is approved yet” și „Încă nu e aprobat niciun clip” pentru tracked; „No clip is waiting for approval” și „Niciun clip nu așteaptă aprobarea” pentru approval.
- Dacă se citește textul „făcut”, atunci doar aprobarea îl are, conține „already approved” / „deja aprobat”, nu este același cu textul „gol”, iar alegerea textului dă „făcut” când ținta e și goală și făcută, „gol” când e goală și nefăcută, „făcut” când e făcută și nu e goală, iar un pas fără text „făcut” îl ignoră.
- Dacă se citește ultimul pas, atunci este „frontrow”, în partea „engagement”, cu adresa `/consola/frontrow`, țintă `frontrow`, vine după „bucla”, are în titlu și în text „Frontrow”, textul are exact două propoziții în ambele limbi, textele „gol” și corp spun „Nicio postare” / „No post”.
- Dacă se citește pasul „integrare”, atunci este imediat după „ticket”, înaintea lui „newevent”, adresa `/consola/integrare`, țintă `integrare`; textul lui conține „Cue Drop”; primele două texte (shop) spun „ține locul” / „stands in for”.
- Dacă se citește pasul „qm”, atunci vine după „control”, adresa `/control`, întrebarea scrisă este prima întrebare pregătită a lui QM (în ambele limbi există).
- Dacă se alege textul pentru un pas cu `unavailable`, atunci când pasul e sărit cu text indisponibil se arată acela.
- Dacă se verifică zona și locul de pe Event Control, atunci `sector-1` există în dispunerea demo, iar `scena-1` este un loc al ei.
- Dacă se calculează adresa unui pas, atunci `/control` dă „/control”; cu zona dă „/control?zona=sector-1”; cu zona și locul dă „/control?zona=sector-1&loc=scena-1”; cu ecran complet dă „/control?ecran=complet”; pasul „control” dă „/control?ecran=complet”; pasul „bucla” dă „/consola/bucla”.
- Dacă se parcurg pașii, atunci fiecare are cel puțin o țintă, o adresă care începe cu „/” și o cale dintre cele douăsprezece cunoscute.
- Dacă se calculează „înainte” și „înapoi”, atunci „înapoi” de la 0 este nul, de la 5 este 4; „înainte” de la ultimul este nul, de la 0 este 1; progresul pasului 2 este „3 din 14”; un pas -4 se aduce la 0, 99 la ultimul, o valoare ne-numerică la 0; ritmul automat este peste 5 secunde.
- Dacă un pas are nevoie de emițător și emițătorul nu rulează, atunci pasul se sare; cu emițătorul pornit nu; pașii de acum nu sunt sărițiți.
- Dacă se caută acțiuni în pași, atunci nici un pas nu are cheie „action”, iar panoul unui pas este doar „safety” sau lipsește.
- Dacă se salvează starea ({pas 4, automat adevărat}), atunci se citește la fel; cu pas 400 se citește ultimul; starea nulă se serializează nul; o valoare nulă, „nu e json” sau pas text („2”) nu pornește turul.
- Dacă se alege colțul cardului (ecran 1440 × 900, card 352 × 190), atunci fără țintă e stânga-jos; pentru patru ținte (jos-stânga, jos-dreapta, rând sus pe toată lățimea, sus-dreapta) colțul ales nu o acoperă; cu ținta pe tot ecranul alege oricare colț dar fără eroare; o zonă de ocolit în stânga-jos o scoate din alegere chiar fără țintă; un rând de comenzi pe tot jos alege un colț de sus; când nimic nu e liber alege cea mai mică suprapunere; între a acoperi ținta și a acoperi o comandă, acoperă comanda (rezultat dreapta-sus în exemplu); bara laterală de 240 px scoate stânga-jos pentru o țintă la 260.
- Dacă se scanează fișierele turului, atunci nici unul nu importă acțiuni de server, clienți de scriere, magazia sau jurnalul; nici o scriere de sursă de date, nici o acțiune asupra unei probleme, nici o întrebare către QM și nici o pornire sau confirmare de evacuare; există exact o singură cerere de rețea (starea emițătorului, acțiunea „status”) și nici o clic simulat sau eveniment sintetic de mouse, tastatură sau input.
- Dacă se rulează magazia turului în memorie, atunci pornirea scrie pasul 0 cu „automat” fals; mutarea la pasul 3 și bifarea lui „automat” scriu pasul 3 cu „automat” adevărat; mutarea la pasul 500 scrie pasul 13; oprirea șterge cheia; iar nici o cerere nu pleacă.
- Dacă există o stare salvată (pas 5) și se cere mutarea la pasul 6, atunci starea devine pas 6 cu „automat” fals.

### 7.15 Grupul de teste „i18n-dict” (dicționar)

- Dacă se citesc cheile, atunci sunt peste 50, au text nevid în ambele limbi, iar mulțimile de chei sunt egale.
- Dacă se citesc părțile, atunci nici o cheie nu apare în două.
- Dacă se citesc valorile engleze, atunci nici una nu conține ă, â, î, ș, ț (nici variantele cu sedilă).
- Dacă se citesc valorile, atunci nici una, în nici o limbă, nu conține liniuță lungă sau scurtă.
- Dacă se citesc locurile `{...}`, atunci sunt aceleași în ambele limbi pentru fiecare cheie.
- Dacă se completează „tour.progress” cu {la: 3, din: 10}, atunci româna dă „3 din 10” și engleza „3 of 10”; cu lipsa celui de-al doilea număr engleza dă „3 of {of}”.
- Dacă limba vine din cookie, atunci „en” dă engleză; „fr” și lipsa dau română.
- Dacă se formatează 12345, atunci româna dă „12.345” și engleza „12,345”; 125000 de bani dau în engleză un text care conține „1,250” și în română „1.250”.

### 7.16 Grupul de teste „i18n-boundary” (limba trece granițele de încărcare)

- Dacă se citește cadrul consolei, atunci numărul limitelor asincrone este egal cu numărul furnizorilor de limbă și este mai mare ca unu.
- Dacă se desenează bara live în română și în engleză, atunci titlul pastilei este „Se actualizează singur” / „Updates by itself” după limbă.

### 7.17 Grupul de teste „i18n-product-name” (numele produsului)

- Dacă se caută „Scena” sau „Scenei” cu majusculă, ca nume de produs, în toate valorile RO și EN, atunci nu se găsește nici una; regula lasă „scena mare”, „Starea scenei”, „Scena 1”, „Scena Mare”, „tabelul scena_journal”, „Scenariul de evacuare” și „X-Scena-Producer”.
- Dacă se citesc textele cheie, atunci „pz.product” este „Cue Drop” în ambele limbi, „shell.search” conține „Cue Drop”, „header.home” începe cu „Cue Drop, ”, „start.p1” începe cu „Cue Drop este” / „Cue Drop is”.
- Dacă se citesc fișierele, atunci titlul documentului este „Cue Drop”, bara laterală și bara de sus au „Cue Drop” ca nume implicit, iar antetul de site are „>Cue Drop</span>”.

### 7.18 Grupul de teste „i18n-titles” (titluri de pagină)

- Dacă se citește fiecare pagină a aplicației, atunci își ia titlul prin lista de titluri, iar titlul românesc se găsește în listă (cu engleză); nici o pagină nu are titlu fix doar în română.

### 7.19 Grupul de teste „connection” (pastila)

- Dacă nici o citire nu a răspuns, atunci starea este „connecting”, cu 0 secunde, textul „se conectează…” / „connecting…”.
- Dacă o citire reușește la T0 + 2000 ms, atunci la T0 + 5900 ms textul este „actualizat acum 3 s” / „updated 3 s ago”.
- Dacă o citire eșuează după una reușită, atunci starea este „reconnecting” cu „se reconectează…” / „reconnecting…”, nu e „online”; o citire reușită următoare readuce „fresh”, cu 0 secunde.
- Dacă ultima citire reușită e veche de 15 secunde, atunci „stale” cu 15 secunde; la 47 s „date vechi de 47 s”; la 119,999 s „date vechi de 119 s”; la 120 s „date vechi de 2 min”; la 7 min 59 s „date vechi de 7 min”; în engleză „data 7 min old”; la 14,999 s este încă „reconnecting”.
- Dacă o citire nu răspunde și nu eșuează, atunci tot devine „stale” la 15 secunde (la fel un ecran a cărui primă citire nu vine; un eșec înainte de orice succes este „reconnecting”, apoi „stale” cu vârsta măsurată de la start: 20 s dau 20).
- Dacă fila e ascunsă zece minute, atunci este „paused” și „online”; la revenire este „refreshing” cu „se actualizează…”; o citire reușită dă „fresh”; un eșec dă „date vechi de 10 min”; fără nimic după 5 secunde este „stale”.
- Dacă un eveniment de vizibilitate nu schimbă nimic (vizibil când e deja vizibil, ascuns de două ori), atunci starea întoarsă este chiar aceeași.
- Dacă se compară pragul de 15 secunde cu ritmul consolei de 2 secunde și cu cel al paginii `/eu` de 3 secunde, atunci pragul este cel puțin de 5 ori ritmul, iar grația de revenire este mai mare ca ritmul `/eu`.
- Dacă se citesc cele șapte texte de stare, atunci există în ambele limbi, fără liniuță lungă sau scurtă.

### 7.20 Grupul de teste „calm-common” (piese comune ale aspectului calm)

- Dacă se citesc cuvintele comune („Despre această pagină”, „Mai multe opțiuni” și celelalte), atunci există în ambele limbi, fără liniuță lungă, iar engleza nu are diacritice.
- Dacă se desenează un rând pliat cu nume și cifră, atunci este un `details` închis, cu nume, cifra „26” și conținutul în pagină; cu „deschis” are atributul `open`.
- Dacă se desenează rânduri cu o acțiune și „Mai multe opțiuni”, atunci lista are un singur buton pe rând, tonul „urgent” ajunge ca atribut, iar „Mai multe opțiuni” este un `summary` închis cu câmpul sub el.
- Dacă se desenează un rând de cifre „kpi” cu un hint, atunci explicația este în `title` și nu apare ca text sub cifră.

### 7.21 Grupul de teste „event-gate” (poarta de eveniment a cadrului)

- Dacă un eveniment pregătit este activ și pagina nu citește evenimentul activ, atunci apare cardul `demo-only` cu titlul, textul cu numele evenimentului, nota și cele două butoane; pe `/consola/oameni`, `/consola/acreditari`, `/consola/evenimente` și `/consola/departament/<id>` pagina se desenează normal.
- Dacă nu există cookie de eveniment sau evenimentul activ este cel demo, atunci conținutul se desenează neschimbat.

### 7.22 Scenariul de browser 12: turul de 14 pași (RO și EN)

- Dacă de la `/start` se comută limba (RO sau EN) și se apasă butonul „Prezentare în 5 minute” / „5-minute tour”, atunci apare cardul `tour-card` cu `data-step` „shop”.
- Dacă se parcurg toți cei 14 pași cu „Înainte”, atunci la fiecare pas: cardul are `data-step` egal cu id-ul pasului; adresa paginii se potrivește cu cea a pasului (pasul „ticket” ajunge pe `/bilet/<cod>`); `tour-progress` spune „<n> din 14” / „<n> of 14”; titlul h2 este cel din 3.10.3; `tour-part` spune partea lui; o țintă a pasului există pe pagină (așteptare până la 90 de secunde pentru harta 3D); `tour-missing` nu apare; cardul conține textul potrivit stării (făcut, gol sau corp).
- Dacă pasul este „control”, atunci adresa conține `ecran=complet`.
- Dacă pasul este „qm”, atunci câmpul de text al lui QM are valoarea întrebării pregătite și nu există nici un răspuns de QM (nimic trimis).
- Dacă pagina are datele de după călătoriile 10 și 11 (clipul făcut și aprobat), atunci pașii „montage” și „tracked” sunt în starea „corp”, iar pasul „approval” în starea „făcut” (nu „gol”); pasul „frontrow” poate fi în orice stare, dar textul trebuie să se potrivească cu ea.
- Dacă butonul „Înainte” este la ultimul pas, atunci scrie „Încheie” / „Finish”, iar apăsat face ca `tour-card` să dispară.
- Dacă scenariul se termină, atunci limba se readuce la română și pagina se redeschide la `/start`.

### 7.23 Scenariul de browser 15: fum pe fiecare pagină statică (RO și EN)

- Dacă se ia fiecare pagină fără parametru din aplicație (lista nu e goală, peste 40 de pagini), atunci răspunde cu stare sub 400 (sau redirecționează), nu arată „Application error” sau „This page could not be found”, nu arată o cheie de dicționar în loc de text, nu scrie erori în consola browserului și nici o cerere către același site nu cade; pe `/control` și `/regie/perete` se așteaptă 6 secunde, pe celelalte 1,5.

### 7.24 Scenariul de browser 38: salt rapid și tastatura în consolă

- Dacă proprietarul deschide `/consola/oameni` și apasă Ctrl+K, atunci câmpul `quickjump` are focus și `aria-expanded="true"`, lista arată meniul (opțiunea „oameni” vizibilă), fără rezultate găsite.
- Dacă scrie „an”, atunci apare titlul „Oameni” (`quickjump-kind-person`), cel mult 5 rezultate de fel „person”, ultima pagină stă înaintea primului rezultat găsit, iar primul are titlu de peste 3 caractere și adresă `/consola/oameni/<post>`.
- Dacă scrie numele întreg al unui om, apasă săgeată jos până îl marchează și apasă Enter, atunci rândul are `aria-selected="true"`, `aria-activedescendant` îi arată identificatorul, adresa se deschide, apare dosarul persoanei (`dosar-persoana`) și h1 este numele.
- Dacă scrie „Bar 6”, atunci apare titlul „Locuri pe hartă”, un rezultat „Bar 6”, `quickjump-status` spune „Rezultate: <n>”, iar Enter duce la `/control` cu `loc=bar-6` și o `zona`.
- Dacă limba este engleză și se caută „Bar 6”, atunci titlul grupului este „Places on the map”, iar câmpul are numele „Search a page, a person, a post or a place”; Escape închide lista (`aria-expanded="false"`).
- Dacă pe `/consola/oameni` se apasă Tab o dată, atunci `skip-link` are focus, textul „Sari la conținut”, este în ecran; Enter și apoi Tab duc focusul în `main`, nu în bara de sus și nu în meniu.
- Dacă se ajunge cu Tab la un buton (de exemplu `add-people`), atunci are contur solid de 2 px și este `:focus-visible`.
- Dacă pe `/consola/contracte` se scrie în `table-search` „zzzz-nimic”, atunci `table-search-status` spune „Rânduri găsite: 0”; după golire este gol.
- Dacă pe `/regie` se deschide „Mai multe acțiuni” cu Enter, atunci Tab rămâne în dialog; Escape îl închide și focusul se întoarce la buton; Enter îl redeschide; după cel mult 6 Tab-uri se închide.
- Dacă scenariul se termină, atunci în consolă nu s-au scris erori și nici o cerere către același site nu a căzut.

### 7.25 Scenariul de browser 14 (partea cadrului): pagina „nu există”

- Dacă un post cere `/consola/departament/dep-01` sau `/consola/venituri` (fără drept), în română și în engleză, atunci `not-found` are h1 „Pagina nu există” / „Page not found”, textul „Adresa nu există sau nu e deschisă pentru rolul tău.” / „This address does not exist, or it is not open to your role.”, corpul nu conține „This page could not be found” nici un „404” gol, butonul `not-found-home` scrie „Înapoi la pagina ta” / „Back to your page” și duce la `/control`, iar pagina nu conține numele „Direcția generală”.
- Dacă se cere o adresă care nu există deloc (`/nu-exista-asa-ceva`), atunci răspunde 404 cu aceeași pagină, h1 „Pagina nu există” și butonul spre `/start`.

### 7.26 Scenariul de browser 37 (partea cadrului): pastila unui ecran de consolă

- Dacă se deschide `/consola`, atunci `live-dot` spune „actualizat acum <n> s” și are `data-state="fresh"`.
- Dacă fila este făcută ascunsă mai mult decât pragul, atunci starea este `paused` și `data-online="true"`, iar după 17 secunde rămâne `paused`; la revenire se ajunge la `fresh` fără să se treacă prin „stale” sau „reconnecting”.
- Dacă rețeaua se întrerupe, atunci pastila spune „se reconectează…” (`reconnecting`), apoi (într-o fereastră de 30 de secunde) „date vechi de <n> s” cu `data-state="stale"` și un triunghi vizibil; la revenirea rețelei spune iar „actualizat acum <n> s”.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește cadrul aplicației Cue Drop, exact după fișierul „Modulul 03: Cadrul aplicației”. Aplicația are deja poarta cu roluri și parolă (modulul 01) și magazia de date (modulul 02). Cadrul se construiește primul din toate modulele de interfață: toate celelalte pagini stau în el. Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design” (construit din secțiunea 4.5), entitățile din „04-date” și accesul din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele din secțiunea 7:
>
> 1. **Tokenii și componentele de bază** (4.5 și 3.11): culorile, tipografia, razele, spațierea, mișcarea, straturile și geometria cadrului ca variabile; butonul, insigna, cardul, câmpul, comutatorul, segmentatul, tabelul (cu comportamentul de pe telefon), foaia, dialogul de confirmare, popoverul, tooltipul, nota, schelet, cifra, panoul, firimitura, antetul de pagină și celelalte piese. Reguli CAD-42 până la CAD-44, CAD-47, CAD-48; teste 7.8, 7.9, 7.10, 7.5, 7.11.
> 2. **Limba** (4.1, 4.2, CAD-02 până la CAD-10, 5.2.1, 5.6, 5.7): cookie-ul `scena_lang`, citit pe server, acțiunea de limbă, furnizorul de limbă pentru componentele de client, dicționarul în perechi RO/EN cu verificarea de construcție, completarea locurilor, formatele (număr, bani, dată, oră, săptămână, puncte), titlurile paginilor, glosarele ca mecanism. Teste 7.15 până la 7.18.
> 3. **Rădăcina și antetul de site** (3.0, 3.1, 3.5, CAD-01, CAD-11, CAD-12, CAD-25, CAD-26, CAD-27): ordinea din rădăcină, antetul pe roluri (cu legăturile din CAD-12), banda „Demo”, banda „doar-citire” cu ruta `GET /api/regie/modul` (5.3), modul panou. Teste 7.13, 7.6.
> 4. **Meniul și cadrul consolei** (3.2 până la 3.4, 3.7, 3.8, 4.4, CAD-13 până la CAD-21, CAD-45, CAD-46): grupurile și intrările din 4.4 cu ambele limbi, intrarea curentă (CAD-17), grupurile pliabile, unelte, bara laterală (marcă, eveniment, sesiune), bara de sus cu „Unde ești” și locul pentru firimitură, bara de file și foaia „Mai mult”, „Sari la conținut”, linia evenimentului și poarta de eveniment. Teste 7.1 până la 7.4, 7.12, 7.21.
> 5. **Salt rapid cu găsire** (3.3.1, CAD-22 până la CAD-24, 5.2.3): câmpul combobox, tastatura, acțiunea de pe server cu dreptul fiecărui fel de rezultat. Test 7.7 și scenariul 7.24.
> 6. **Pastila de conexiune** (3.6, CAD-28): mașina de stări și textele în ambele limbi. Test 7.19 și scenariul 7.26.
> 7. **Pagina „nu există”** (3.9, CAD-29): o singură pagină, trei destinații pentru buton. Scenariul 7.25.
> 8. **Turul ghidat** (3.10, 4.3, 4.7, CAD-30 până la CAD-40, 5.2.4): cei 14 pași cu textele lor exacte, cardul, inelul, colțul, tastele, „Automat”, starea în `sessionStorage`; atributele `data-tour`, `data-tour-empty`, `data-tour-done` și `data-tour-avoid` pe paginile celorlalte module, conform 3.10.3. Teste 7.14 și scenariul 7.22.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nu inventa texte de interfață (folosește-le pe cele din fișier, în română și engleză, cu diacritice cu virgulă); fiecare cheie românească are una engleză, fără diacritice în engleză și fără liniuță lungă nicăieri; niciun text de interfață nu poartă numele „Scena” ca nume de produs (se numește „Cue Drop”); nicio culoare, curbă sau durată în afara tokenilor; nicio legătură în antet pe care poarta ar refuza-o; turul nu scrie nimic în date; textul unui om nu se traduce niciodată; o cheie de dicționar nu ajunge niciodată pe ecran.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind datele demo din 4.6. Modulul e gata când toate trec, iar scenariile de browser 7.22 până la 7.26 merg în browser.

## 9. Prioritate la demo

**Obligatoriu.** Aspectul, limba și navigația sunt vizibile în orice demonstrație; fără cadru nu există nici o pagină. Turul este ce arată juriului produsul în cinci minute.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu) | tokenii și componentele de bază (buton, card, câmp, tabel, foaie, dialog, insignă), rădăcina cu banda „Demo”, antetul de site pe roluri, comutatorul RO/EN cu dicționar în perechi, bara laterală cu cele cinci grupuri și bara de sus cu „Unde ești”, pagina „nu există” | 4 ore |
| Bun (important) | bara de file și foaia „Mai mult” pe telefon, grupurile pliabile, salt rapid doar pe pagini (fără găsire), banda „doar-citire”, pastila de conexiune, turul cu cei 14 pași (card, inel, taste, „Automat”, stări „gol” și „făcut”), glosarele ca mecanism, formatele de dată și bani, accesibilitatea (Sari la conținut, focus, ținte de 44 px) | plus 4 ore |
| Complet (bonus) | salt rapid cu găsire pe server pentru toate cele șapte feluri, linia evenimentului și poarta de eveniment, modul panou al peretelui, pagina de răspuns fără React, toate testele de contrast și de valori brute, toate scenariile de browser (12, 14, 15, 37, 38), componentele rare (zonă de depunere, cronologie, rând numerotat, selector de fișier) | plus 4 ore |
