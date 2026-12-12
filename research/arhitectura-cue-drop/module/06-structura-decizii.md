# Modulul 06: Structura evenimentului, harta plată, constructorul de organigramă, registrul deciziilor

Prioritate la demo: **obligatoriu**. Depinde de: [05 Evenimente](05-evenimente.md) (evenimentul activ și șabloanele de organigramă), [02 Magazie de date](02-magazie-date.md) (stocarea, jurnalul, API-ul), [01 Poarta, roluri, QR](01-poarta-roluri-qr.md) (rolurile și drumurile permise), [03 Cadru, limbă, tur](03-cadru-limba-tur.md) (aspectul paginilor, RO/EN). Folosește și: [07 Harta 3D](07-harta-3d.md) (aceleași date de hartă, mersul oamenilor pe alei), [08 Event Control](08-event-control.md) (găzduiește harta plată, panoul unui loc și explorerul de organizație), [10 QM](10-qm.md) (scrie decizii luate prin operația de înregistrare din STR-37 și citește structura), [12 Oameni](12-oameni.md) (titularii reali ai posturilor), [13 Departamente și arborele echipei](13-departamente-echipa.md) (vederea „Arbore” a paginii Structura și pagina unui departament), [14 Acreditări, poartă, teren](14-acreditari-poarta-teren.md), [19 Logistică și program](19-logistica-program.md) (programul scenelor arătat în panoul unui loc), [21 Siguranța publicului](21-siguranta-publicului.md) (decizii de incident), [37 Regie și scenarii](37-regie-scenarii.md) (cele opt proceduri live ca scenarii).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: secțiunea 1 spune ce face modulul și ce nu face; secțiunea 2 spune cine îl vede; secțiunea 3 descrie fiecare ecran de sus în jos, cu textele exacte; secțiunea 4 are datele (inclusiv toate cele 48 de locuri cu coordonate, cele 12 direcții, 84 de departamente, 168 de echipe și rețeta celor 959 de posturi); secțiunea 5 are regulile numerotate (STR-01 și următoarele) și fluxurile pas cu pas; secțiunea 6 are cazurile limită și precizările (care câștigă peste restul); secțiunea 7 are criteriile de acceptare, câte o linie pe test; secțiunea 8 este promptul pe care îl lipești în asistentul AI; secțiunea 9 spune cât se construiește și în cât timp. Nu există cod în acest fișier: tot ce e aici se construiește la eveniment.

## 1. Scop

Modulul este **scheletul** peste care stau restul aplicației: spune ce posturi există, cine răspunde cui, unde pe teren stă fiecare post și ce s-a hotărât, de cine și de ce. Face șapte lucruri:

1. **Structura evenimentului**: 12 direcții, 84 de departamente, 168 de echipe (subdepartamente), 959 de posturi, 48 de puncte de lucru și 8 proceduri live, ca date de pornire fixe (secțiunea 4.5). Un post este un loc în structură, nu un om: titularul, înlocuitorul, angajatorul și tura sunt inventate și marcate „Date de test”.
2. **Pagina „Structura evenimentului”** (`/consola/structura`): cifrele structurii, explorarea pe niveluri, căutarea unui titular, a unui titlu de post sau a unui departament, pornirea și oprirea departamentelor, și comutatorul Listă/Arbore (vederea Arbore este descrisă în modulul 13).
3. **Pagina unui post** (`/consola/post/[id]`) și **pagina unui punct de lucru** (`/consola/punct/[id]`), cu redenumirea și mutarea locului pe teren.
4. **Harta plată a terenului**: un desen SVG al terenului (pătrat de la 0 la 100, plus împrejurimi), construit doar din „datele hărții” (locuri, zone, garduri, oameni de tură, insigne). Aceeași hartă se folosește în Event Control (modulul 08) și în panourile de loc; harta 3D (modulul 07) citește aceleași date și deschide aceleași panouri.
5. **Registrul deciziilor** (`/consola/decizii`): cine a propus, cine a hotărât, ce variante au fost, ce s-a ales și de ce, ce a fost înlocuit. O decizie nu se șterge și nu se modifică: se înlocuiește cu una nouă. Aceleași reguli de „cine poate hotărî” se aplică și deciziilor scrise de QM, de incidente, de reguli și de proceduri.
6. **Constructorul de organigramă** (`/consola/structura/constructor`): editarea structurii active (redenumire, adăugare, mutare prin tragere sau din meniu, ștergere cu listă de blocaje, scene noi, anulare și refacere pe ultimii 20 de pași, jurnal), plus **ciorne** de structură pentru alte evenimente (`/consola/structura/constructor/ciorna/[id]`): un șablon și o listă de schimbări, comparate cu structura activă și aplicate în doi pași, cu întoarcere.
7. **Structura unui eveniment pregătit** (`/consola/evenimente/[id]/structura`): o variantă mică a constructorului, pe un eveniment care nu este cel activ (redenumire, ștergere de post sau echipă fără oameni, adăugare de post), cu previzualizare obligatorie.

### Non-scopuri

- Modulul **nu** conține vederea „Arbore” a echipei, pagina unui departament și explorerul de organizație din Event Control: sunt în [13 Departamente și arborele echipei](13-departamente-echipa.md) și [08 Event Control](08-event-control.md). Aici se descrie doar locul în care pagina Structura le găzduiește.
- Modulul **nu** desenează harta 3D, nu calculează mulțimea, camerele, evacuarea sau harta de căldură a locației ([07 Harta 3D](07-harta-3d.md), [21 Siguranța publicului](21-siguranta-publicului.md), [25 Biletul meu și locația](25-bilet-locatie.md)). Harta plată primește aceste straturi gata calculate și le desenează.
- Modulul **nu** conține motorul care trimite oameni dintr-un loc în altul, mersul lor pe alei și „golul” lăsat la locul de plecare ca logică de timp: harta plată desenează ce primește (modulul 07 și 08 descriu mersul). Aici se descrie doar cum stau oamenii în inel la un loc și cum se arată golul.
- Modulul **nu** gestionează persoane reale: titularii adevărați ai posturilor sunt în [12 Oameni](12-oameni.md); aici titularul este cel inventat al postului.
- Modulul **nu** are autentificare proprie, nu trimite mesaje și nu încasează nimic. Nu există nicio imagine de hartă: nu se folosește vreo hartă reală a vreunui festival ca imagine, doar forme proprii.
- Constructorul **nu** schimbă punctele de lucru în afara scenelor (nu se adaugă bare, porți, sectoare din constructor) și **nu** mută șefii de departament, directorii și directorul general (se schimbă prin structura de deasupra lor).
- Pe un eveniment pregătit **nu** se mută posturi, nu se adaugă departamente, locuri sau scene: asta cere constructorul complet, care lucrează doar pe evenimentul activ.
- Registrul deciziilor **nu** are funcție de ștergere sau de editare (singura excepție este decizia luată într-o simulare, pe care sfârșitul simulării o retrage din registru în jurnal; vezi STR-35).

## 2. Cine îl folosește

Detaliile despre roluri și drumuri sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Verificarea are trei straturi: poarta de drumuri (403 pentru un rol care nu are voie pe drumul respectiv), pagina (404 când sesiunea nu are voie să vadă pagina) și operația (refuz cu text când o acțiune e cerută de un rol fără drept).

| Rol | Acces | Ce vede și ce face | Limite |
|---|---|---|---|
| Proprietar (sesiune cu parolă) | tot | Toate paginile modulului, toate operațiile, constructorul pe toată organizația, ciornele, aplicarea și revenirea | Singurul care trece de toate verificările |
| Organizator | tot | La fel ca proprietarul. Autor în jurnal: „organizator” (deciziile scrise din pagină apar cu autorul `organizator:demo`) | Nu are parolă; intră cu cod QR sau link |
| Șef de departament (sesiune legată de un post de nivel „Șef departament”) | doar `/consola/structura/constructor` (exact, cu sau fără bară finală), `/control` și `/eu` | În constructor vede și editează doar departamentul lui: echipele și posturile de sub el, nu departamentul însuși și nu posturile de nivelul lui sau mai sus. Nu vede ciorne, șabloane, scene, „Structura anterioară”. Poate anula doar schimbările lui | Orice altă cale (`/consola`, `/consola/structura`, `/consola/structura/constructor/ciorna/...`) este refuzată cu 403 |
| Alt post (sesiune legată de un post sub nivelul „șef de departament”) | `/control`, `/eu`; poarta lasă și `/consola/structura/constructor` | La constructor pagina răspunde 404 (nu e editor). Restul modulului nu îl vede | Orice altă cale din modul: 403 |
| Echipă, client, artist, marketing | nimic din modul | Paginile `/consola/structura`, `/consola/decizii`, `/consola/punct/...`, `/consola/post/...` sunt refuzate | 403 la poartă; operațiile de API răspund 403, iar rezolvatorii întorc rezultat gol sau eroarea „Rolul tău nu are voie să facă asta.” cu codul `NEAUTORIZAT` |
| Fără sesiune | nimic | Pagini: redirecționare la parolă; operații de API: 401 | |

Cine poate **scrie** ce: redenumirea și mutarea unui loc, pornirea și oprirea unui departament, propunerea, hotărârea și înlocuirea unei decizii cer rolul organizator (sau proprietar). Constructorul cere să fii „editor” (proprietar, organizator sau șef de departament, vezi STR-40); ciornele, șabloanele, aplicarea și revenirea cer editor cu domeniul „toată organizația”. Structura unui eveniment pregătit cere dreptul de a administra evenimente (proprietar sau organizator; modulul 05).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (11), capturate din aplicația de referință:

- [/consola/structura · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=14-2) · 1440x1292 · pagina 02 Oameni și acces
- [/consola/structura/constructor · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=15-2) · 1440x932 · pagina 02 Oameni și acces
- [/consola/structura [Listă] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=169-2) · 1440x1375 · pagina 02 Oameni și acces
- [/consola/decizii · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=9-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/post/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=11-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/punct/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=12-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/decizii [Filtrează] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=193-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/post [tab Decizii] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=168-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/post [tab Lanțul de comandă] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=166-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/post [tab Subordonați] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=167-2) · 1440x1142 · pagina 01 Event Control (Acum)
- [/consola/punct [Redenumește și mută] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=187-2) · 1440x900 · pagina 01 Event Control (Acum)
<!-- figma-end -->

Convenții valabile pentru toate ecranele: textele sunt date în română și engleză (RO | EN); „Date de test” este o insignă fixă pe paginile cu posturi; stările de **încărcare** folosesc scheletul de pagină al cadrului (modulul 03) cât timp se citesc datele; stările de **eroare** sunt cele din tabelele fiecărui ecran; pe **telefon** (sub 768 px) coloanele se pun una sub alta, nu apare derulare pe orizontală, iar acțiunile care la desktop apar la trecerea mouse-ului apar la atingerea rândului; la **fără drept**, vezi secțiunea 2. Textele nu conțin linii lungi de pauză.

### 3.1 `/consola/structura` (vederea Listă)

Scop: cifrele structurii, explorarea pe niveluri, căutarea și pornirea/oprirea departamentelor. Titlul paginii în browser: „Structura · Cue Drop” (EN: „Structure · Cue Drop”). Pagina se deschide pe vederea **Arbore** (modulul 13); vederea Listă se cere cu `?vedere=lista`. Alți parametri: `q` (textul căutat), `nod` (nodul deschis în arbore; ignorat în Listă).

De sus în jos, în vederea Listă:

| Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Titlu | „Structura evenimentului” | „The structure of the event” | antet, stânga | | |
| Subtitlu (o frază, pliabil) | „Direcții, departamente și posturi. Un post e un loc în structură, nu un om.”; pliat sub „Despre această pagină”: „Titularii, înlocuitorii, angajatorii și turele sunt inventate: date de test. Un departament oprit dispare de pe hartă, din oamenii de tură, își pierde pagina și secțiunea din meniu.” | „Divisions, departments and posts. A post is a place in the structure, not a person.”; „About this page”: „The holders, stand-ins, employers and shifts are invented: test data. A department that is switched off disappears from the map and from the people on shift, and loses its page and its menu section.” | antet | Deschide/închide partea pliată | |
| Buton antet | „Constructor de organigramă” | „Org chart builder” | antet, dreapta, buton secundar | Duce la `/consola/structura/constructor` | |
| Comutator vedere | „Cum vezi structura”: „Listă” / „Arbore” | „How you see the structure”: „List” / „Tree” | sub antet; grup de două butoane radio | Alegerea se scrie în adresă (`vedere=lista`; pentru Arbore se șterge parametrul); la schimbare se păstrează `q`, se șterge `nod` | `vedere-lista`, `vedere-arbore` |
| Rând de cifre (4 carduri) | „Direcții” 12; „Departamente” 84 cu detaliul „84 pornite, 168 subdepartamente”; „Posturi” 959; „Puncte de lucru” 48 | „Divisions”, „Departments” („84 switched on, 168 sub-departments”), „Posts”, „Work points” | sub comutator | Doar citire. Numerele se scriu cu formatul limbii (ro-RO sau en-GB). „pornite” = departamentele cu `enabled` adevărat | |
| Panou „Organizația, nivel cu nivel” | titlul panoului „Organizația, nivel cu nivel”; subtitlu „Alege o direcție ca să se deschidă sub ea departamentele, apoi subdepartamentele, șefii de echipă și oamenii. Cei de tură acum sunt primii.” | „The organisation, level by level”; „Pick a division to open its departments under it, then the sub-departments, the team leads and the people. Those on shift now come first.” | sub cifre | Conține formularul de căutare și explorerul | regiune cu eticheta „Organizația” („The organisation”) |
| Formular de căutare (GET, rol „search”) | etichetă „Caută un titular, un titlu de post sau un departament”; substituent „de exemplu: Stage Manager sau curățenie”; buton „Caută” | „Search for a holder, a post title or a department”; „for example: Stage Manager or cleaning”; „Search” | în panou | Trimite `q` și un câmp ascuns `vedere=lista`; pagina se reîncarcă cu rezultatele | |
| Explorerul de organizație | descris în [08 Event Control](08-event-control.md) (nivel cu nivel, cu linkuri spre posturi) | | în panou | Rădăcina începe de la „Evenimentul”; posturile duc la `/consola/post/<id>` | |
| Panou rezultate (doar dacă `q` nu e gol) | titlu „Rezultate pentru „{q}””, eticheta „Rezultatele căutării” | „Results for "{q}"”, „Search results” | sub explorer | Vezi mai jos | `rezultate-posturi` pe lista de posturi |
| Secțiune pliată | rezumat „Pornește sau oprește departamente” | „Switch departments on or off” | jos | Deschide lista celor 12 direcții cu departamentele lor | |
| Linii „Vezi și” | „Vezi și” cu linkuri către Oameni, Acreditări, Firme, Event Control (un link lipsește dacă sesiunea nu are voie la pagina respectivă) | „See also” | jos | | `tb-context` |

**Rezultatele căutării**, în ordine:

- Dacă textul căutat (nu e gol, dar are un singur caracter după plierea diacriticelor și a literelor mari), apare „Scrie cel puțin două litere.” („Type at least two letters.”).
- Departamentele găsite, câte o linie: „Departament:” urmat de linkul „{cod} · {nume}” către `/consola/departament/<id>`.
- Posturile găsite (cel mult 40), câte un rând: linkul titlului postului către `/consola/post/<id>`, titularul, numele afișat al locului.
- Dacă sunt mai multe de 40: „Sunt mai multe rezultate. Scrie mai mult ca să le restrângi.” („There are more results. Type more to narrow them down.”).
- Dacă textul are cel puțin 2 caractere și nu s-a găsit nimic: „Nu am găsit nimic.” („Nothing found.”).

**Secțiunea pliată „Pornește sau oprește departamente”**: pentru fiecare direcție, un titlu „{nr}. {nume}” și lista departamentelor ei. Rând de departament: linkul „{cod} · {nume}” către pagina departamentului (doar dacă e pornit; oprit se arată ca text simplu, estompat la 60%), o insignă „Pornit” (verde) sau „Oprit” (neutră), textul „{n} subdepartamente, {m} de posturi” („{n} sub-departments, {m} posts”), și la dreapta un buton fantomă „Oprește” (pentru unul pornit) sau „Pornește” (pentru unul oprit), cu eticheta de acces „Oprește departamentul {nume}” / „Pornește departamentul {nume}” (EN „Switch off the department {name}” / „Switch on the department {name}”). Apăsarea trimite operația din STR-07. Un utilizator fără drept de organizator nu produce nicio schimbare și nu vede mesaj.

Stări: **gol** nu există (structura are mereu 12 direcții). **Eroare de citire**: pagina cade pe pagina de eroare a cadrului. **Telefon**: cardurile de cifre se pun 2 pe rând, rândul de departament se rupe pe mai multe linii, butonul rămâne la dreapta.

### 3.2 `/consola/structura/constructor`

Scop: editarea structurii active ca arbore (direcții › departamente › echipe › posturi). Titlu în browser: „Constructor de organigramă” („Org chart builder”). Parametru: `eroare=ciorna` (apare după o ciornă care nu s-a putut face).

Pagina se deschide doar pentru un „editor” (STR-40); altfel răspunde 404.

De sus în jos:

| Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|
| Fir de navigare | „Structura” (link către `/consola/structura`) › „Constructor” | „Structure” › „Builder” | | |
| Titlu | „Constructor de organigramă” | „Org chart builder” | | |
| Explicație pliabilă | rezumat „Cum funcționează”; text: pentru proprietar/organizator „Editezi toată organizația.”, pentru șef de departament „Editezi doar sub departamentul „{nume}”: echipele și posturile lui.”, apoi „Fiecare schimbare intră în jurnal cu numele tău și poate fi anulată (ultimii 20 de pași). Un post nu se șterge cât timp ceva încă se leagă de el; serverul spune ce. Date de test: titularii sunt inventați.” | „How it works”; „You are editing the whole organisation.” / „You are editing only under the department "{name}": its teams and posts.”; „Every change goes into the log under your name and can be undone (the last 20 steps). A post is not deleted while something is still tied to it; the server says what. Test data: the holders are invented.” | | |
| Card „Structura anterioară” (doar pentru editor „toată organizația” și doar dacă există o structură păstrată după o aplicare) | titlu „Structura anterioară”; conținutul componentei de revenire (3.3.2) | „The previous structure” | | `previous-structure` |
| Secțiuni (taburi) | etichetă a grupului „Constructorul, pe secțiuni”; tabul 1 „Structura de acum”; tabul 2 „Eveniment nou din șablon” cu numărul ciornelor lângă nume (doar pentru domeniul „toată organizația”) | „The builder, by section”; „The structure now”; „A new event from a template” | Tabul 2 se deschide singur când `eroare=ciorna`. Dacă e un singur tab (șef de departament), se arată fără taburi | `tab-structura`, `tab-sablon` |

**Tab „Structura de acum”**: cardul cu eticheta „Constructor” care conține arborele (3.2.1).

**Tab „Eveniment nou din șablon”** (card cu eticheta „Șabloane”, `templates`):

- Titlu „Eveniment nou din șablon”; text „Alegi un tip de eveniment și primești o ciornă de structură: un șablon și lista schimbărilor tale, previzualizabilă și comparabilă cu cea activă. Previzualizare, nu înlocuiește structura activă: evenimentul activ rămâne cel de acum.” (EN: „Pick a kind of event and you get a structure draft: a template and the list of your changes, which you can preview and compare with the active one. A preview, it does not replace the active structure: the active event stays the one it is now.”).
- La `eroare=ciorna`: mesaj de alertă „Nu s-a putut face ciorna (nume lipsă sau prea multe ciorne).” („The draft could not be made (a missing name or too many drafts).”).
- Formular (`template-form`): grup „Tipul de eveniment” („Kind of event”) cu cinci cartonașe radio (câte unul pe șablon, `data-template` = id-ul șablonului, primul bifat implicit, obligatoriu). Fiecare cartonaș: nume, descriere, și linia „{d} direcții, {dep} departamente, {s} subdepartamente, {p} de posturi, {l} puncte de lucru.” (EN „{d} divisions, {dep} departments, {s} sub-departments, {p} posts, {l} work points.”) cu mărimile din 4.5.9. Apoi câmpul „Numele evenimentului” („Name of the event”, obligatoriu, cel mult 80 de caractere, fără completare automată) și butonul „Fă ciorna” („Make the draft”).
- Dacă există ciorne: titlul „Ciornele tale” („Your drafts”) și lista (`drafts`), câte o linie: linkul numelui ciornei către `/consola/structura/constructor/ciorna/<id>`, apoi „· șablon {nume șablon} · 1 schimbare / {n} schimbări” („· template {name} · 1 change / {n} changes”). Ordinea: cele mai noi întâi.

#### 3.2.1 Arborele constructorului

Un singur element de arbore (`ul` cu rol „tree”, eticheta „Organigrama”, `builder-tree`), cu elemente `li` cu rol „treeitem”, `aria-level` = adâncime + 1, `aria-expanded` pentru nodurile care se pot deschide, atributul `data-node` = „{fel}:{id}” (fel: direction, department, subdepartment, post, workpoint).

**Bara de unelte** (rol „toolbar”, eticheta „Anulare și refacere”): butonul „Anulează” (EN „Undo”, scurtătură Ctrl sau Cmd + Z), butonul „Refă” („Redo”, Ctrl sau Cmd + Shift + Z; nu există în ciornă), nota „Ultimii 20 de pași se pot anula; fiecare schimbare e în jurnal, cu autorul.” (la ciornă: „Ciorna ține {n} peste șablon.” cu „1 schimbare” / „{n} schimbări”), indicatorul „Se lucrează…” cât o operație e în curs; la dreapta, trei butoane: „Direcțiile” (deschide doar cele 12 direcții), „Și departamentele” (deschide direcțiile și departamentele), „Restrânge tot” (închide totul); grup cu eticheta „Deschide nivelurile”. Pe telefon aceste trei butoane și nota stau într-un meniu cu butonul „…” (eticheta „Deschide nivelurile”, `builder-view-menu`).

**Mesajul ultimei operații** (`builder-message`, regiune cu rol „status”, politicos): succes = textul rezultat al operației în verde; eroare = bloc roșu cu prima eroare și, dacă sunt mai multe, o listă cu toate. Textele din server sunt românești; în EN se traduc prin dicționarul din 6.3.

**Rândurile arborelui**:

| Nivel | Titlu | Meta (text mic) | Se trage? | Buton „Adaugă” creează |
|---|---|---|---|---|
| Direcție | „{nr}. {nume}” | „Director: {titlu post}, {titular}” sau nimic | nu | departament |
| Departament | „{cod} · {nume}” | „Șef: {titlu post}, {titular}” sau insigna „fără șef” (avertisment) | da | echipă („echipă (subdepartament)”) |
| Echipă (subdepartament) | numele echipei | „{n} posturi”, plus „ · {repartizare} ×{unități}” când repartizarea nu e „Central” | da | șef de echipă |
| Post | titlul postului | „{nivel} · {titular} · {loc} {id}” (nivelul din „Direcție generală, Director, Șef departament, Șef echipă, Execuție”) | da, doar nivelurile „Șef echipă” și „Execuție” | „post de execuție”, doar sub un șef de echipă |

Fiecare rând are: un mâner „⋮” (doar la cele care se trag), butonul-titlu (`data-row`, `data-kind`, `data-id`; click deschide sau închide, iar la un post de execuție fără copii deschide redenumirea), săgeata „▸/▾”, meta, și patru butoane de acțiune care apar la trecerea mouse-ului, la focus sau (pe ecrane fără mouse) la atingerea rândului: „Redenumește”, „Adaugă” (dacă are sens), „Mută…” (dacă se poate trage), „Șterge”; etichetele de acces: „Redenumește {nume}”, „Adaugă {fel} sub {nume}”, „Mută {nume}”, „Șterge {nume}” (EN: „Rename {name}”, „Add a {kind} under {name}”, „Move {name}”, „Delete {name}”). Pe ecrane fără mouse rândul are înălțimea minimă de 44 px.

**Tragere** (API-ul de tragere al browserului, fără bibliotecă): se poate pune un post pe o echipă sau pe alt post, o echipă pe un departament, un departament pe o direcție; orice altă combinație nu se acceptă (nu apare marcajul). Țintă validă în timpul tragerii: chenar punctat și textul „Lasă aici”. Lăsarea trimite operația „mută” din STR-44. Aceleași mutări se fac și cu „Mută…”.

**Panourile de sub rând** (un singur panou deschis o dată):
- **Redenumire**: câmp „Nume nou” (cel mult 80 de caractere, completat cu numele fără paranteza finală „(id)”), butoane „Salvează” (dezactivat dacă numele e gol) și „Renunț”; Enter salvează, Escape renunță.
- **Adăugare**: câmp „Numele noului {fel}” (fel = „departament”, „echipă (subdepartament)”, „șef de echipă”, „post de execuție”), butoane „Adaugă” și „Renunț”. După succes, nodul părinte se deschide.
- **Mutare**: listă „Mută în” cu opțiunea „Alege destinația…” și grupuri: pentru un post, pe fiecare departament, opțiunile „Echipa „{nume}”” și, pentru un post de execuție, și „Sub „{titlu}” ({id}), {loc}” pentru fiecare șef de echipă; pentru o echipă, grupul „Departamente”; pentru un departament, grupul „Direcții” („{nr}. {nume}”); butoane „Mută aici” și „Renunț”.
- **Ștergere**: fereastră de confirmare „Ștergi {nume}?”. Cât timp se verifică: „Verific ce depinde de „{nume}”…” și butonul „Șterge definitiv” dezactivat. Apoi „Ștergi „{nume}”?”, „Se șterg: {listă}.” (cu „1 post” / „{n} posturi”, „{n} subdepartament(e)”, „{n} departament(e)”, „{n} direcție/direcții”, „{n} loc/locuri”; posturile apar mereu, restul doar dacă n>0), iar dacă ceva ține ștergerea: „Nu se poate șterge acum, fiindcă:” cu lista motivelor, butonul „Șterge definitiv” dezactivat. Nota „Ștergerea se poate anula din „Anulează”, dar numai cât e printre ultimii 20 de pași.” Textul de eroare al serverului apare roșu dacă impactul nu se poate calcula.

**Tastatură în arbore**: săgeată jos/sus mută focusul între rânduri; săgeată dreapta deschide un nod închis; săgeată stânga închide unul deschis; F2 deschide redenumirea; Delete deschide ștergerea; Ctrl/Cmd+Z anulează, cu Shift refă (nu în câmpurile de text sau liste).

**Coloana din dreapta** (pe desktop, lipită sus și derulabilă; pe telefon sub arbore):

- **Scene** (`builder-scenes`, secțiune pliată „Scene” cu numărul lor; apare doar pentru editor „toată organizația”): nota „O scenă nouă primește singură echipa tehnică a unei scene (scenă, sunet, lumini, video, backline, stage management, front of stage), cu aceleași ierarhii.”; lista scenelor cu numărul de posturi („{n} posturi”) și butoanele „Redenumește” (eticheta „Redenumește scena {nume}”; câmpul „Nume nou pentru {nume}” și „OK”) și „Șterge” (eticheta „Șterge scena {nume}”; fereastra „Ștergi „{nume}”?” cu textul „Ștergi scena „{nume}” și cele {n} posturi ale ei? Dacă are program, titulari de tură sau decizii pe registru, serverul te oprește și spune de ce.” și butonul „Șterge scena”); formularul „Nume (gol: următorul număr)” cu substituentul „Scenă 7” și butonul „Adaugă scenă”.
- **Verificări** (`builder-issues`, card, titlul „Verificări”, eticheta „Probleme ale structurii”): fără probleme „Nicio problemă: toți au un singur șef, fără cercuri.”; erori „Eroare: {text}” (roșu); avertismente „Atenție: {text}” (galben); „Și încă {n}.” când sunt mai multe de 25 din fiecare fel.
- **Jurnal** (`builder-log`, doar pe structura activă, secțiune pliată „Jurnal” cu numărul de linii; eticheta „Jurnalul schimbărilor”): „Nicio schimbare încă.” sau lista (cele mai noi întâi, cel mult 20), câte o linie „{HH:MM} · {autor sau „sistem”} · {anulare | refacere | ciornă aplicată | revenire} · {text}” (pentru o editare simplă nu se scrie felul). Ora este cea din marcajul ISO (UTC).

Stări: **gol** (organizație fără departamente) nu apare; **eroare** = mesajul din `builder-message`; **telefon**: arborele se indentează cu o treaptă mai îngustă, meta trece pe rând propriu, iar coloana din dreapta cade sub arbore.

### 3.3 `/consola/structura/constructor/ciorna/[id]`

Scop: o ciornă (șablon plus schimbări) arătată ca previzualizare, comparată cu structura activă. Titlu în browser: „Ciornă de structură” („Structure draft”). Doar editor cu domeniul „toată organizația”; altfel 404. Ciorna inexistentă: 404.

De sus în jos:

1. Fir de navigare „Structura” › „Constructor” › „Ciornă”, titlul „Ciornă de structură”.
2. **Banner de avertisment** (`draft-banner`, rol „note”): „**Previzualizare, nu înlocuiește structura activă până o aplici.** Aceasta e o ciornă pentru „{nume}”, făcută din șablonul „{șablon}” și {1 schimbare | {n} schimbări}. Evenimentul activ rămâne cel de acum și nu e atins de nimic din ce faci aici, până apeși „Aplică pe evenimentul activ” și confirmi.” (EN: „**A preview, it does not replace the active structure until you apply it.** This is a draft for "{name}", made from the template "{template}" and {changes}. The active event stays the one it is now and nothing you do here touches it, until you press "Apply to the active event" and confirm.”). Dacă unele schimbări nu se mai aplică, sub banner apare alerta „{n} schimbări din ciornă nu se mai aplică (de exemplu: {mesaj}).”.
3. **Card „Comparație cu structura activă”** (`compare`): titlul „Față de structura activă”; tabel cu coloanele „Ce”, „Activă”, „Ciornă” și rândurile „Direcții”, „Departamente”, „Subdepartamente”, „Posturi”, „Puncte de lucru” (numerele cu format de limbă), apoi rândul „Contracte și firme afectate” (`affected-row`): activă 0, ciornă „{n} contracte · {m} firme” („1 contract” / „1 firmă” la singular) și, dacă sunt, un detaliu pliat „Cine sunt (departamentul lor nu există în ciornă)” cu „Firme: {listă}.” și „Contracte: {listă cu ;}.”. Apoi „Pe direcții (departamente · posturi)”: pentru fiecare direcție activă, „{departamente} · {posturi}” la activă și la ciornă, sau insigna „nu există” când direcția lipsește din ciornă. Apoi două coloane: „Doar în structura activă” (lista „{cod} · {nume}” a departamentelor care nu sunt în ciornă, sau „Niciun departament.”; cu textul explicativ „Departamente care nu sunt în ciornă:”) și „Doar în ciornă” (departamente noi „{cod} · {nume} (nou)” și redenumiri „{nume vechi} → {nume nou}”, sau „Niciun departament nou sau redenumit.”). La final linia mică „Posturi: {a} doar în cea activă, {d} doar în ciornă, {r} redenumite, {m} mutate. Locuri: {fel} {activ} → {ciornă} · ...”.
4. **Card „Aplică pe evenimentul activ”**: textul „Structura evenimentului activ devine cea din ciornă, fără să rămână nimic legat de ce dispare: ture, trimiteri, linkuri de telefon, firme, salarizare, stocuri. Pornești de la o previzualizare, apoi confirmi în doi pași.”; componenta de aplicare (3.3.1); iar dacă există structură anterioară, sub o linie, componenta de revenire (3.3.2).
5. **Card „Editează ciorna”**: textul „Aceleași unelte ca la structura activă. Se salvează doar șablonul și lista schimbărilor, nu o a doua copie a posturilor. Aplicarea pe evenimentul activ e în cardul de mai sus.” și arborele constructorului (3.2.1) legat de ciornă (fără „Refă”, fără jurnal, cu scene permise).
6. Buton fantomă „Șterge ciorna” (eticheta „Șterge ciorna {nume}”): șterge ciorna și duce la `/consola/structura/constructor`.

#### 3.3.1 Aplicarea în doi pași (`apply-draft`)

- Butonul principal „Aplică pe evenimentul activ” (`apply-look`; după o previzualizare se numește „Privește din nou”) și nota „Mai întâi vezi ce se schimbă. Nu se aplică nimic până nu confirmi, de două ori.” Pe telefon butonul stă lipit jos, deasupra barei de taburi, iar previzualizarea se aduce în vedere.
- După apăsare: secțiunea `apply-preview` (eticheta „Ce se schimbă”, titlul „Ce se schimbă pe evenimentul activ”). Dacă nu diferă nimic: „Ciorna e la fel cu structura activă. Nu e nimic de aplicat.”. Altfel liste: „Direcții: {înainte} → {după}.” (doar dacă s-au adăugat, scos sau redenumit direcții) + „Adăugate: …” „Scoase: …” „Redenumite: a → b”; „Departamente: {a} → {d}.” cu aceleași; „Echipe: {a} → {d} ({x} adăugate, {y} scoase, {z} redenumite).”; „Posturi: {a} → {d} ({x} adăugate, {y} scoase, {z} redenumite, {m} mutate).”; „Locuri: {a} → {d}.” cu delta; listele lungi se taie la 6 nume cu „{lista} și încă {n}”. Apoi `apply-people`: „**{n}** persoane afectate (titlul se schimbă, postul se mută sau dispare): {nume, titlu; ...}.” (la 1: „persoană afectată”). Dacă pleacă rânduri de salarizare: „Ciorna de salarizare se recalculează din posturi: {n} rânduri ies, în total {suma} (valori de demo).”, suma în lei întregi („{n} lei”) în RO și în moneda EN în limba engleză.
- Alerte roșii: schimbări care nu se mai aplică; „Schimbarea e prea mare ca structura de dinainte să se poată păstra și restaura în demo. Fă ciorna mai mică.” când restaurarea ar depăși 120.000 de caractere; blocaje (`apply-blockers`): „Nu se poate aplica acum, fiindcă ar rămâne legături către ce dispare:” și lista motivelor.
- Dacă nu e nimic care blochează (nici gol, nici prea mare, nici schimbări neaplicabile): butonul roșu „Continuă spre confirmare” (`apply-continue`) și „Structura de dinainte rămâne păstrată: poți reveni la ea.”
- Confirmarea (fereastră): titlul „Confirmi aplicarea?”, textul „Ciorna „{nume}” devine structura evenimentului activ: {x} posturi adăugate, {y} scoase, {z} redenumite, {p} persoane afectate.”, nota „Se scrie o singură linie în jurnal, cu numele tău. Cu „Revino la structura anterioară” o poți desface, atâta timp cât nimeni nu schimbă structura după aceea.”, butonul „Da, aplic ciorna”.
- Rezultat (`apply-message`): succes „Ciorna „{nume}” e acum structura evenimentului activ.” (rol „status”) sau eroarea cu lista (rol „alert”). După succes pagina se reîncarcă.

#### 3.3.2 Revenirea (`revert-apply`)

Linia „Ciorna „{nume}” a fost aplicată la {HH:MM} de {autor}. Structura de dinainte e păstrată.” (EN „The draft "{name}" was applied at {time} by {by}. The earlier structure is kept.”), butonul secundar „Revino la structura anterioară” (`revert-look`). După apăsare, dacă structura a fost schimbată între timp: alerta „Structura a fost schimbată după aplicare. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo.”; dacă ce a creat aplicarea e deja legat de ceva: „Nu se poate reveni acum, fiindcă ce a creat aplicarea e deja legat de ceva:” cu lista; altfel butonul roșu „Continuă spre confirmare” (`revert-continue`) și fereastra „Revii la structura anterioară?” cu textul „Structura evenimentului activ devine cea de dinainte de ciorna „{nume}”. Se scrie o linie în jurnal.” și butonul „Da, revin”. Rezultat: „Structura de dinaintea ciornei „{nume}” e din nou cea activă.”

### 3.4 `/consola/evenimente/[id]/structura`

Scop: schimbări mici pe structura unui eveniment pregătit, cu previzualizare obligatorie. Titlu în browser: „Structura evenimentului” („Event structure”). Doar cine administrează evenimente; altfel 404; eveniment inexistent: 404. Parametri: `act` (rename, remove, add), `cod`, `nume`, `ok` (1 aplicat, 2 anulat), `e` (coduri de eroare separate prin virgulă, cel mult 5).

De sus în jos:

| Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|
| Fir | linkul numelui evenimentului către `/consola/evenimente/<id>` | | | |
| Titlu și subtitlu | „Structura evenimentului”; „{nume eveniment} · {n} posturi în {m} echipe” | „Event structure”; „{n} posts in {m} teams” | | |
| Dacă evenimentul nu are șablon | avertisment „Alege mai întâi șablonul de organigramă.” și butonul „Alege șablonul” către `/consola/evenimente/<id>?pas=2` | „Choose the organigram template first.”; „Choose the template” | | `se-pick-template` |
| Notă de domeniu | „Aici schimbi structura șablonului, doar pentru acest eveniment: redenumești orice, ștergi un post sau o echipă fără oameni pe ea și adaugi un post sub o echipă. Mutările, departamentele noi și scenele cer constructorul complet, care lucrează doar pe evenimentul de demo. Nu se schimbă nimic fără previzualizare.” | „Here you change the template's structure for this event only: rename anything, remove a post or a team that has nobody on it, and add a post under a team. Moves, new departments and scenes need the full builder, which works on the demo event only. Nothing changes without a preview.” | | `se-scope` |
| Confirmări | `ok=1`: „Schimbarea a fost aplicată și trecută în jurnal.”; `ok=2`: „Ultima schimbare a fost anulată.” | „The change was applied and written in the journal.”; „The last change was taken back.” | | `se-done`, `se-undone` |
| Erori (rol „alert”) | câte un paragraf pe cod din `e` (cele cunoscute în 6.3, altfel „Schimbarea nu a mers.”) | | | `se-errors` |
| Card „O schimbare” | titlul „O schimbare”; formular GET: „Ce faci” (listă: „Redenumește”, „Șterge”, „Adaugă un post”), „Codul” (obligatoriu, cu listă de sugestii: toate echipele, departamentele și posturile evenimentului, valoarea = id-ul, textul = numele), „Numele nou” (cel mult 80 de caractere), buton „Previzualizează”; sub formular nota „Codul e al unui post (ca pe pagina Oameni), al unei echipe (sub-3a) sau al unui departament (dep-03). La „Adaugă un post” codul e al echipei sau al postului sub care se pune, iar numele e titlul postului nou.” | „One change”; „What to do”: „Rename”, „Remove”, „Add a post”; „Code”; „New name”; „Preview”; „The code is a post's (as on the People page), a team's (sub-3a) or a department's (dep-03). For "Add a post" the code is the team or post it goes under, and the name is the title of the new post.” | Trimite `act`, `cod`, `nume` | `se-form`, `se-preview` |
| Card „Ce se schimbă” (doar când `act` și `cod` sunt date) | titlul „Ce se schimbă”. Dacă codul nu există: „În structura acestui eveniment nu există nimic cu codul „{cod}”.” Dacă previzualizarea e refuzată: textul codului de eroare (`se-refused`). Altfel: propoziția „Redenumești „{cod}” în „{nume}”.” / „Ștergi „{cod}”, cu tot ce atârnă de el (posturile unei echipe).” / „Adaugi postul „{nume}” sub „{cod}”.” (`se-label`); linia „Posturi adăugate: {a} · posturi șterse: {p} · echipe șterse: {e} · nume schimbate: {r}.”; dacă sunt blocaje: „Nu se poate, pentru că:” cu lista („Oameni pe posturile care ar dispărea: {n}. Mută-i întâi din pagina Oameni.”, „Înregistrări ale oamenilor care trimit la posturile ce ar dispărea (invitații, acreditări, oameni scoși de pe ele): {n}. Istoricul nu se rescrie, deci postul rămâne.”, sau mesajul serverului pentru cererile de trimitere deschise); altfel formular de confirmare cu butonul „Aplică schimbarea” și linkul „Renunță” | „What changes”; „You rename "{code}" to "{name}".”; „You remove "{code}", with everything that hangs from it (the posts of a team).”; „You add the post "{name}" under "{code}".”; „Posts added: {a} · posts removed: {p} · teams removed: {e} · names changed: {r}.”; „It cannot be done, because:”; „Apply the change”; „Cancel” | Formularul de confirmare poartă ascunse `id`, `act`, `cod`, `nume` și amprenta previzualizării `fp` | `se-preview-card`, `se-blockers`, `se-apply` |
| Card „Schimbările făcute” | titlul „Schimbările făcute”; „{n} din cel mult 120 schimbări peste șablon.”; fără schimbări: „Nicio schimbare încă: structura e cea a șablonului.”; altfel ultimele 8 linii din jurnal, cele mai noi întâi: „„{cod}” redenumit în „{nume}”.”, „„{cod}” șters.”, „Post nou „{nume}” sub „{cod}”.”, „Ultima schimbare a fost anulată.”; dacă există schimbări, butonul fantomă „Anulează ultima schimbare” | „Changes made”; „{n} of at most {max} changes on top of the template.”; „No change yet: the structure is the template's.”; „Undo the last change” | | `se-history`, `se-undo` |

Stări: după fiecare acțiune serverul redirecționează la aceeași pagină cu `ok=1`, `ok=2` sau `e=...`, deci reîncărcarea arată din nou răspunsul. Pe telefon formularul „O schimbare” se pune pe o singură coloană.

### 3.5 `/consola/decizii`

Scop: registrul deciziilor și formularul de propunere. Titlu în browser: „Decizii” („Decisions”). Doar organizator sau proprietar (altfel 404). Parametri (toți opționali, goi = ignorați): `dep` (id departament), `punct` (id loc), `post` (id post).

| Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|
| Titlu | „Registrul deciziilor” | „The decision register” | | |
| Subtitlu (o frază, pliabil) | „Cine a propus, cine a hotărât și ce s-a înlocuit. O decizie nu se șterge și nu se modifică.”; pliat sub „Despre această pagină”: „Aici sunt deciziile propuse de un post și hotărâte de altul, hotărârea unui incident și schimbarea unei reguli. Cine propune nu poate hotărî, iar cine hotărăște trebuie să fie deasupra lui în lanțul de comandă sau numit de procedura live. Date de test.” | „Who proposed, who decided and what was replaced. A decision is never deleted or edited.”; „Here are the decisions proposed by one post and taken by another, the ruling on an incident and the change of a rule. Whoever proposes cannot decide, and whoever decides must be above them in the chain of command or named by the live procedure. Test data.” | | |
| Buton antet | „Event Control” | „Event Control” | Duce la `/control` | |
| Patru carduri | „Decizii afișate”, „De hotărât”, „Luate”, „Înlocuite” cu valorile din STR-59 | „Decisions shown”, „To decide”, „Taken”, „Replaced” | | `decizii-kpis` |
| Coloana principală (secțiune cu eticheta „Decizii”) | titlul „Decizii” | „Decisions” | | |
| Filtre (secțiune pliabilă, deschisă când un filtru e activ) | rezumat „Filtrează”; formular GET (rol „search”): „Departament” (toate sau „{cod} · {nume}”, ordonate după cod), „Punct de lucru” (toate sau numele afișat), „Post (ID)” (text), buton „Filtrează”; prima opțiune „Toate” | „Filter”; „Department”; „Work point”; „Post (ID)”; „All” | Trimite `dep`, `punct`, `post` | |
| Listă goală | „Nicio decizie scrisă încă.” sau, cu filtre, „Nicio decizie pentru filtrele alese.” | „No decision written yet.” / „No decision for the chosen filters.” | | |
| Fișe de decizie | vezi 3.10; sub fiecare, în funcție de stare: pentru una deschisă, titlul „Hotărăște” și formularul de hotărâre; pentru una luată și nenlocuită, o secțiune pliată „Înlocuiește cu o decizie nouă” cu formularul de înlocuire; pentru una deja înlocuită nimic | „Decide”; „Replace with a new decision” | | `decizie` (pe fiecare fișă) |
| Coloana din dreapta | titlul „Propune o decizie”, subtitlul „Propunerea intră în registru. Hotărârea o ia un om.”, formularul de propunere | „Propose a decision”; „The proposal goes into the register. A person makes the decision.” | | id `propune` |

**Formularul de propunere** (câmpurile care se văd întâi, apoi „Mai multe opțiuni” pliat):

| Câmp (nume) | Etichetă RO | Etichetă EN | Obligatoriu | Note |
|---|---|---|---|---|
| `what` | „Ce trebuie hotărât” | „What needs deciding” | da | text |
| `proposed_by` | „Propus de postul (ID)” | „Proposing post (ID)” | da | substituent „de exemplu 30a.1” („for example 30a.1”); se completează cu `post` din adresă când există |
| `options` | „Variantele” | „The options” | da | zonă de text, 3 rânduri; substituent „Reluăm setul | Publicul rămâne în zonă” pe prima linie și „Oprim seara | Fanii primesc o altă zi” pe a doua; indiciu „Una pe linie: varianta, o bară verticală, apoi ce urmează din ea.” (EN „One per line: the option, a vertical bar, then what follows from it.”) |
| `where` (în „Mai multe opțiuni”, buton „Mai multe opțiuni”) | „Unde” | „Where” | nu | listă cu toate locurile (numele afișat), implicit „central” |
| `based_on` | „Pe ce se bazează” | „What it is based on” | nu | text |
| `tasks` | „Sarcinile, una pe linie (nu e obligatoriu)” | „The tasks, one per line (optional)” | nu | zonă de text, 2 rânduri |

Buton „Scrie propunerea” („Write the proposal”), dezactivat cât se trimite. Rezultat în rol „status”: succes verde „Propunerea e scrisă: decizie-0001.” (EN „The proposal is written: decizie-0001.”) sau eroare roșie cu primul mesaj de eroare (5.2).

**Formularul de hotărâre** (sub o decizie deschisă): ascuns `id`; „Hotărăște postul (ID)” (`decided_by`, obligatoriu, substituent „de exemplu D5”), „Varianta aleasă” (`chosen`, listă cu variantele deciziei), „De ce” (`why`, obligatoriu), în „Mai multe opțiuni”: „Ce s-a schimbat (nu e obligatoriu)” (`changed`); buton „Hotărăște”; succes „Hotărât: decizie-0001.” (EN „Decided: decizie-0001.”).

**Formularul de înlocuire** (în secțiunea „Înlocuiește cu o decizie nouă”): ascuns `id`; „Propune postul (ID)” (`proposed_by`, obligatoriu), „Hotărăște postul (ID)” (`decided_by`, obligatoriu), „Varianta aleasă” (`chosen`), „De ce se înlocuiește” (`why`, obligatoriu), în „Mai multe opțiuni”: „Ce s-a schimbat (nu e obligatoriu)”; buton fantomă „Înlocuiește decizia”; succes „Decizia nouă: decizie-0002.” (EN „The new decision: decizie-0002.”).

Fiecare dintre cele trei formulare trimite operația corespunzătoare din 5.4. Când rolul nu are drept: mesajul „Rolul tău nu are voie să facă asta.”.

Stări: **încărcare** = scheletul paginii; **gol** = mesajele de mai sus; **telefon**: coloana din dreapta cade sub listă, formularele pe o coloană; o legătură de forma `/consola/decizii?post=<id>#<id decizie>` deschide fișa cu acel id și o aduce în vedere.

### 3.6 `/consola/punct/[id]`

Scop: tot ce se întâmplă la un loc, plus redenumirea și mutarea lui. Titlu în browser: „Punct de lucru” („Work point”). Organizator sau proprietar. Id inexistent: 404. Id-ul din adresă se decodifică (`scena-1`, `bloc-sanitar-3`).

De sus în jos: linkul „Înapoi la hartă” („Back to the map”) către `/consola`; apoi pe desktop două coloane (conținut, apoi 20 rem pentru „Redenumește și mută”), pe telefon una sub alta. Coloana principală este panoul unui loc (3.9), fără link de închidere și fără link „Deschide pagina punctului”. Coloana mică (`punct-edit`) este o secțiune pliată „Redenumește și mută” („Rename and move”) cu textul „Numele nou apare în program și în transporturi. Poziția rămâne în pătratul de la 0 la 100 al terenului.” („The new name shows in the programme and in the transports. The position stays inside the 0 to 100 square of the ground.”) și două formulare mici:

- **Redenumire**: câmpul „Numele afișat” („Display name”, cel mult 80 de caractere, completat cu numele afișat actual), butonul fantomă „Redenumește”; succes „Redenumit.” („Renamed.”), eroare roșie cu mesajul serverului.
- **Mutare**: grup „Poziția pe teren, de la 0 la 100” („Position on the ground, from 0 to 100”) cu câmpurile numerice „Spre dreapta” („To the right”, `x`) și „Spre josul hărții” („Down the map”, `z`), minimum 0, maximum 100, pas 0,1; butonul fantomă „Mută”; succes „Mutat.” („Moved.”), eroare roșie cu mesajul serverului.

Ambele operații sunt descrise în STR-08 și STR-09; după succes se reîmprospătează toată consola (numele nou apare pe hartă, în program și în transporturi).

### 3.7 `/consola/post/[id]`

Scop: un singur post, cu lanțul de comandă, subordonații și deciziile lui. Titlu în browser: „Post” („Post”). Organizator sau proprietar; id inexistent: 404. Deasupra: linkul „Înapoi la structură” („Back to the structure”) către `/consola/structura`.

| Element | Conținut RO | Conținut EN | Note |
|---|---|---|---|
| Antet | titlul = titlul postului; subtitlu cu insigne: nivelul („Direcție generală”, „Director de direcție”, „Șef de departament”, „Șef de echipă”, „Execuție”) cu ton accent; „De tură acum” (verde) sau „Nu e de tură acum” (neutru); „Date de test”; textul „ID {id}” | „General management”, „Division director”, „Head of department”, „Team lead”, „Staff”; „On shift now” / „Not on shift now”; „Test data”; „ID {id}” | Tura se judecă la ora curentă UTC: A 07:00 până la 15:00, B 15:00 până la 23:00, C 23:00 până la 07:00, birou 09:00 până la 18:00; un post al unui departament oprit nu e de tură |
| Card cu detalii | „Titular” (numele; dacă postul nu are o persoană reală, urmat de „(inventat)”; apoi „ · ” și linkul „Dosarul persoanei” către `/consola/oameni/<id post>`, `dosar-link`), „Înlocuitor” (numele sau „Execuția nu are înlocuitor numit.”), „Angajator”, „Tură” („Tura A, 07:00 până la 15:00” etc.), „Punct de lucru” (link către pagina locului, numele afișat), „Direcție”, „Departament” (link „{cod} · {nume}” sau „Directorii de direcție nu țin de un departament.”), „Subdepartament” (numele echipei sau „Postul nu ține de o echipă.”), „Responsabilitate” | „Holder”, „Stand-in” („Staff posts have no named stand-in.”), „Employer”, „Shift” („Shift A, 07:00 to 15:00”), „Work point”, „Division”, „Department” („Division directors do not belong to a department.”), „Sub-department” („The post does not belong to a team.”), „Responsibility” | Titularul real vine din [12 Oameni](12-oameni.md) dacă postul are o persoană; altfel cel inventat |
| Taburi (eticheta „Secțiunile postului”) | „Raportare și escaladare”, „Lanțul de comandă”, „Subordonați” (cu numărul), „Decizii” (cu numărul) | „Reporting and escalation”, „Chain of command”, „Direct reports”, „Decisions” | Primul tab e deschis implicit; un fragment din adresă care numește un element dintr-un tab îl deschide |
| Tab „Raportare și escaladare” | „Raportează către” (titlul șefului din document), „Când raportează”, „Situație de escaladat”, „Cui escaladează” | „Reports to”, „When it reports”, „Situation to escalate”, „Escalates to” | |
| Tab „Lanțul de comandă” (`lant`) | lista ordonată a șefilor, de la cel mai apropiat până la directorul general, fiecare „{titlu}” (link către postul lui), „, {titular}”; la vârf: „Este postul de la vârf: răspunde mandatului organizatorului.” | „This is the post at the top: it answers to the mandate of the organiser.” | Nu conține postul însuși |
| Tab „Subordonați” (`subordonati`) | titlul „Subordonați direcți ({n})”; lista „{titlu}, {titular}” (link) în ordinea documentului; gol: „Nimeni nu răspunde direct acestui post.” | „Direct reports ({n})”; „Nobody answers directly to this post.” | |
| Tab „Decizii” | titlul „Decizii”; cel mult 10 decizii (cele mai noi întâi) în care postul a propus, a hotărât sau a fost informat: linkul „{ce}” către `/consola/decizii?post=<id post>#<id decizie>`, urmat de „, {loc}” și „, ales: {varianta}” sau „, încă nehotărâtă”; gol: „Postul nu a propus, nu a hotărât și nu a fost informat de nicio decizie.”; buton secundar mic „Propune o decizie de la acest post” către `/consola/decizii?post=<id>` | „, chosen: {chosen}” / „, not decided yet”; „The post has proposed, decided or been informed of no decision.”; „Propose a decision from this post” | |

Stări: **telefon**: rândurile etichetă/valoare se pun una sub alta (eticheta de 11 rem la stânga doar de la 640 px în sus).

### 3.8 Harta plată a terenului (componenta comună)

Harta plată este un singur desen SVG, făcut pe server dintr-un singur obiect de date (secțiunea 4.3.4), fără imagini și fără script (legăturile sunt linkuri obișnuite). Etichetă de acces: „Harta de sus a terenului festivalului” („Top-down map of the festival ground”), `data-testid="ground-map"`. Cine o găzduiește primește de la ea doar două lucruri: ce se deschide la un loc și la un om (adresa se dă de gazdă), și opțional straturi. În Event Control: adresele sunt `/control?loc=<id loc>` și `/control?post=<id post>`; pe pagina de consolă: `/consola?punct=<id>` și `/consola/post/<id>`.

**Parametrii** pe care îi poate primi: datele hărții; locul selectat; adresele; (Event Control:) umplerea fiecărui sector de la 0 la 1, gravitatea (1 până la 3) problemei deschise a fiecărui loc, un incident raportat de pe teren (cu o etichetă), zona deschisă (id și mulțimea locurilor din ea), caseta vizibilă (`viewBox`), indicatorul „umple spațiul” (sheet-ul umple cutia în care stă), reacții la clic pe zonă și pe loc (gazda decide ce se deschide, linkul nu se mai urmează), a doua linie a etichetei fiecărei scene (actul de acum sau cel de după), harta de căldură a locației (celule de cel puțin 20 de oameni), mulțimea ca puncte moi, traseele de evacuare și ieșirile, marcajele camerelor simulate și conul camerei active, mulțimea de oameni aflați pe drum (nu se mai desenează în inele) și stratul care îi desenează.

**Ordinea straturilor** (de jos în sus):
1. Fundalul: un dreptunghi uriaș (de la -300 la 400 pe x, de la -200 la 300 pe z) în culoarea de fundal a paginii.
2. Pătratul terenului (0 până la 100) pe suprafață, cu contur de culoarea mărcii, subțire; **nu** pe dispunerea „generică”.
3. Decorul (pentru dispunerea „Beach, Please! 2026”): zone ca dreptunghiuri rotunjite în gri deschis (camping, parc de distracții, joacă, spital, VIP vest, magazin, teren de sport, plajă), marea în nuanța de apă, calea ferată ca linie punctată, drumurile (fără DN 39) ca linii groase rotunjite, gara cu eticheta „Gara Costinești”; nimic alt din decor (aleile, sensurile giratorii, domurile, cablurile, parcările, heliportul, mașinile nu se desenează pe harta plată; aleile servesc doar mersului oamenilor). Când o zonă e deschisă, tot decorul se estompează (opacitate 32%, saturație 15%).
4. Sectoarele: pentru fiecare sector cu zonă, un dreptunghi în culoarea de nuanță a mărcii, sau colorat după umplere (STR-23); pentru dispunerea generică, patru cadrane de 50 pe 50 (sector-1 în colțul 0,0, sector-2 în 50,0, sector-3 în 0,50, sector-4 în 50,50).
5. Harta de căldură a locației (celule pătrate colorate de la rece la cald, opacitate 45% până la 85% după număr), mulțimea ca puncte moi, camerele simulate (con și punct, marcate ca simulate), traseele de evacuare (linie scarlet cu săgeată animată, cerc scarlet la ieșiri).
6. Conturul zonelor (doar când gazda dă reacția la clic pe zonă; fără perimetru): poligon transparent cu contur punctat; zona deschisă are contur continuu de culoarea mărcii și umplere ușoară; la trecere se arată titlul „{nume} ({tip}): deschide zona”.
7. Locurile (48), fiecare un grup cu `data-work-point="<id>"`: legătura (cu formă, etichetă, inel de selecție), inelul de alertă, marcajul de incident, insigna, golurile oamenilor plecați și oamenii de tură. Un loc din afara zonei deschise se estompează la fel ca decorul.
8. Stratul de oameni pe drum, dacă există.

**Casetă (`viewBox`)**: pentru dispunerea generică „0 0 100 100”; pentru restul „-16 -28 136 140” (cuprinde marea, calea ferată, gara și o parte din camping și parcare). Detalii despre încadrarea unei zone: STR-26.

**Formele locurilor** (în unități ale terenului, centrul formei = coordonatele locului; umplere culoarea suprafeței, contur culoarea mărcii dacă nu se spune altfel):

| Fel | Formă |
|---|---|
| scenă | dreptunghi cu colțuri rotunjite 0,9: „mare” 13 × 6, „medie” 9,5 × 4,6, „acoperită” 7 × 4,4, „platformă” 4,4 × 3; fără mărime: scena-1 e „mare”, restul „medie”; contur 0,5 |
| poartă | arc (poartă) lat de 6 și înalt de 5: de la (x-3; z+1,8) în sus la (x-3; z-0,6), arc cu razele 3 și 2,6, în jos la (x+3; z+1,8); contur 0,45 |
| bar | cerc de rază 1,7 |
| stand | pătrat de 2,6 |
| bloc sanitar | dreptunghi 3,6 × 3 cu colțuri 0,5 și contur gri (culoarea secundară a textului) |
| magazin | romb cu vârfurile la ±1,9 |
| punct info | cerc de rază 1,6 cu contur verde |
| clădirea de comandă | dreptunghi 10 × 6 cu acoperiș triunghiular (vârf la z-5,2, baza la z-2, lățime 11,6) |
| sector | nu are formă (zona lui e dreptunghiul de la nivelul 4); are doar o zonă de clic cerc de rază 5,5 |

**Etichete**: scenele, porțile, clădirea de comandă și sectoarele au mereu etichetă; barurile, standurile, blocurile sanitare, magazinele și punctele info au etichetă doar când zona în care stau e deschisă (altfel numele se vede la trecerea mouse-ului, în titlul legăturii). Textul: pentru clădirea de comandă cuvântul „Comandă” (EN „Command”) ales din dicționar, nu numele afișat; în zonă deschisă, numele afișat întreg; altfel eticheta scurtă (STR-18). Mărimea fontului: sector 2,6 (greutate 500, culoare secundară); scenă, poartă, comandă 2,1 (1,8 dacă textul are peste 18 caractere); restul 1,7. Poziția pe verticală față de centru: scenă mare (sau scena-1) +4,6; alte scene +3,9; comandă +6,4; poartă -3,4; restul +3,6; sectorul chiar în centru. Eticheta e centrată, cu contur de culoarea suprafeței (0,5) ca să se citească peste desen, și nu primește clic.

**A doua linie de sub scenă** (doar Event Control): textul gazdei, fontul 1,5, greutate 600, culoare de avertisment, la +6,6 pentru scena mare sau +5,9 pentru alta, la +5,4 pentru alt fel.

**Legătura unui loc**: eticheta de acces „{nume afișat}: {posturi}” + „, {n} de rezolvat” când are insignă; unde „{posturi}” este „{n} posturi la comandă” pentru clădirea de comandă și „{n} de tură acum” pentru restul (EN „{n} posts at command”, „{n} on shift now”, „{n} to resolve”). Titlul (tooltip) „{nume} ({posturi})”. Un clic simplu duce la adresa gazdei; dacă gazda dă reacția la clic pe loc, linkul nu se urmează.

**Selecție**: locul selectat are un cerc punctat de culoarea mărcii (rază 8,2 pentru scenă, 7 pentru sector, 5 pentru restul, contur 0,5).

**Insigna** (`data-badge="<total>"`): apare când un loc are semnale sau sarcini deschise (total mai mare ca 0): cerc de rază 1,5, scarlet dacă are cel puțin un semnal, altfel de avertisment, cu numărul în el (font 1,6, greutate 700). Poziție față de centru: scenă (+5; -3), comandă (+5,6; -4,6), restul (+2,2; -2,2).

**Inelul de alertă** (`data-alert="1|2|3"`): cerc fără umplere, rază 8 la scenă și 4,6 la restul, contur 0,5 scarlet pentru gravitatea 3, de avertisment pentru 1 și 2; (pulsează).

**Marcajul de incident** (`data-incident="<id loc>"`): un cerc cu semnul „!” deasupra locului (la z-8,4 pentru sector, z-6,4 pentru restul), rol „button”, focusabil, se deschide cu clic, Enter sau Spațiu; titlul și eticheta sunt textul dat de gazdă.

**Oamenii**: STR-20.

**Zone deschisă**: atributul `data-zone="<id zonă>"` pe element; locurile primesc `data-in-zone="1|0"`.

Stări: **gol** (nicio persoană de tură): harta se desenează fără puncte; **eroare**: harta nu cade niciodată: gazda primește datele sau nu o montează; **telefon**: harta ocupă lățimea disponibilă, înălțimea urmează proporția casetei.

### 3.9 Panoul unui loc (componenta comună)

Aceeași componentă se arată pe `/consola/punct/[id]` și ca panou lateral în Event Control și în harta 3D (cu butonul „Închide” și linkul „Deschide pagina punctului” când gazda le dă). Conținut, în ordinea cerută:

1. Antet: numele afișat (titlu), insigna cu felul („Clădirea de comandă”, „Scenă”, „Sector”, „Poartă”, „Bar”, „Stand”, „Bloc sanitar”, „Magazin”, „Punct info”; EN „The command building”, „Stage”, „Sector”, „Gate”, „Bar”, „Stand”, „Toilet block”, „Shop”, „Info point”), insigna „Date de test” și, dacă numele afișat diferă de cel din document, „În document: {nume}” („In the document: {name}”). La dreapta, linkul „Închide” (eticheta „Închide panoul”) dacă gazda dă o adresă de închidere. Sub antet, linkul „Deschide pagina punctului” dacă gazda dă adresa paginii.
2. „Ce se întâmplă acum” (mereu): pentru o scenă, blocul `program-punct` cu „Acum cântă: {act}, {HH:MM} până la {HH:MM}” sau „Acum nu cântă nimeni.”, „Urmează: {act}, {oră}” sau „Nu mai urmează niciun act.”, și „Azi pe scenă: {act} ({HH:MM}), ...” când există acte azi; apoi semnalele locului (fiecare cu insigna „Urgent” (gravitate 3, roșu), „Important” (2, galben) sau „De urmărit” (1), titlul, detaliul și linkul „Rezolvă”) sau „Nimic nu arde aici.”
3. „De tură acum” (nu pentru clădirea de comandă; `de-tura`): lista celor de tură „{titular}” (link către post), titlul, insigna turei („Tura A” etc., doar partea de dinaintea virgulei); gol: „Nimeni nu e de tură aici în acest moment.”
4. „Posturile punctului ({n})” (pentru comandă „Posturile clădirii de comandă ({n})”): grupuri pe departamente (pliabile, sortate după cod; cele fără departament, directorii, sub „Directori de direcție”) cu „{cod} · {nume} ({k})”, în interior fiecare post „titlu” (link), titularul și „nivel, tura {A|B|C}” sau „nivel, birou”; sub grup linkul „Pagina departamentului”; gol: „Niciun post aici.” (departamentele oprite lipsesc).
5. „Decizii luate aici” (doar dacă există): lista „{ce}” (link către `/consola/decizii?punct=<id loc>#<id decizie>`) cu „, ales: {varianta}” sau „, încă nehotărâtă”.
6. „Sarcini deschise” (doar dacă există): titlul sarcinii și „{responsabil}, termen {termen}”.
7. „Transport” (doar dacă există): „{etichetă}” și „din {punct de plecare}, {ora plecării}”.
8. „Contracte” (doar dacă există): lista documentelor din care vin sarcinile locului, cu link la `/consola/juridic`.
9. „Ultimele evenimente” (doar dacă există, cel mult 8, cele mai noi după momentul lor, fără cele din viitorul clipei): titlul și ora („{zi} {lună}, HH:MM”, fus Europe/Bucharest) și detaliul.
10. O singură linie finală `punct-nothing`: „Nimic deocamdată la: {listă}.” cu numele secțiunilor goale dintre „Decizii luate aici”, „Sarcini deschise”, „Transport”, „Contracte”, „Ultimele evenimente” (o secțiune fără conținut nu are titlu).

### 3.10 Fișa unei decizii

Elementul `details` cu `id` = id-ul deciziei, `data-testid="decizie"`, deschis când decizia nu e luată. Rezumatul: titlul = „ce trebuie hotărât”, sub el „{id}, {loc}”, la dreapta insigna de stare (după prioritate): „Înlocuită” (avertisment, dacă a fost înlocuită), „Luată” (succes, dacă e luată), „Deschisă” (accent), și un chevron. Conținutul (listă de definiții):

| Rând | Etichetă RO | Etichetă EN | Valoare |
|---|---|---|---|
| Unde | „Unde” | „Where” | linkul numelui locului către `/consola/punct/<id>` |
| Propusă de | „Propusă de” | „Proposed by” | „{titlu post}, {titular}” (link către post) sau „nu e în structură”, apoi „({data propunerii})” |
| Pe ce se bazează | „Pe ce se bazează” | „What it is based on” | textul sau „nu e scris” |
| Sursa datelor (doar dacă decizia are sursă sau a fost luată într-o simulare) | „Sursa datelor” | „Data source” | `decizie-sursa` cu `data-source="simulator|live"`: insigna „Date simulate” (avertisment) / „Date live” (succes); pentru o simulare: „Luată în simulare” sau „Luată într-o simulare încheiată” |
| Variantele | „Variantele” | „The options” | lista; fiecare „{varianta}: {consecința}” (fără „: ” dacă n-are consecință); cea aleasă în aldine și cu sufixul „ (aleasă)” („ (chosen)”) |
| Hotărâtă de | „Hotărâtă de” | „Decided by” | „{post}, {titular} ({data})” sau „nu a hotărât încă nimeni” |
| Ales | „Ales” | „Chosen” | varianta sau „nimic încă” |
| De ce | „De ce” | „Why” | textul sau „nimic încă” |
| Informate | „Informate” | „Informed” | lista posturilor informate sau „nimeni” |
| Sarcini | „Sarcini” | „Tasks” | listă cu buline sau „nicio sarcină” |
| Ce s-a schimbat | „Ce s-a schimbat” | „What changed” | textul sau „nimic scris” |
| Procedura (doar dacă are) | „Procedura” | „Procedure” | id-ul procedurii (de exemplu `proc-3`) |
| Înlocuiește (doar dacă înlocuiește una) | „Înlocuiește” | „Replaces” | link la `#<id>`, „{id}: {varianta aleasă}” |
| Înlocuită de (doar dacă a fost înlocuită) | „Înlocuită de” | „Replaced by” | link la `#<id>` |

Datele se scriu „{zi} {lună} {an}, HH:MM” în fusul Europe/Bucharest, în limba curentă; înainte de hotărâre data lipsește și apare „încă nu” („not yet”). Sub rânduri: nota „Date de test. O decizie nu se șterge și nu se modifică: se înlocuiește cu una nouă.” („Test data. A decision is never deleted or edited: it is replaced with a new one.”) și, după ea, copiii dați de pagină (formularele). O adresă care se termină cu `#<id decizie>` deschide fișa și o aduce în vedere, și la încărcare, și la schimbarea fragmentului (atributul `data-target="true"` se pune pe fișă).

### 3.11 Mișcarea și tastatura hărții plate

Aceste reguli (descrise în detaliu la STR-26 până la STR-30) sunt ale ecranului hărții plate din Event Control, dar sunt testate în acest modul:

- Trage cu mouse-ul sau cu degetul mută harta; ciupitura cu două degete apropie sau depărtează; rotița apropie sau depărtează (numai cu harta activă, în ecran complet sau cu Ctrl/Cmd); dublu clic pe teren gol apropie de două ori în punctul respectiv; săgețile sau W A S D, ținute apăsate, o mută; plus și minus apropie și depărtează; F pune harta pe tot ecranul; Escape iese din ecran complet sau urcă un nivel.
- Butoanele ecranului hărții, cu etichetele din Event Control: „Apropie” („Zoom in”, titlul „Apropie (tasta +; rotița, când harta e activă)”), „Depărtează” („Zoom out”), „Vedere de ansamblu” („Overview”), „Ecran complet” („Full screen”, titlul „Harta pe tot ecranul (tasta F; Esc iese)”), „Ieși din ecran complet” („Exit full screen”), grupul de săgeți „Deplasare pe hartă” cu „Mută harta spre stânga / dreapta / în sus / în jos”, comutatorul „Legendă” („Legend”) și „Heatmap locație”.
- **Legenda** (regiune cu eticheta „Legenda hărții” și `map-legend`, titlul „Legendă”): pentru fiecare fel de loc, o pictogramă mică și numele („Scenă”, „Sector”, „Poartă”, „Bar”, „Stand”, „Bloc sanitar”, „Magazin”, „Punct info”, „Clădirea de comandă”), apoi „Un om de tură acum: vestă albastră pentru departamentul ales, gri în rest”, „Cifra de pe etichetă: semnale și sarcini deschise.”, apoi „Mulțimea: 1 siluetă ≈ {n} ({m} siluete acum). Cu vestă: oameni de tură.” sau „Mulțimea apare cu numerele din Event Control.”. În Event Control, legenda numește doar ce e pe hartă acum, sub „Pe hartă acum”: culoarea unui sector („Culoarea unui sector: cât de plin e ({sursa}).”), „Siluetele sunt o estimare desenată din cifrele sectoarelor, nu poziții reale.”, harta de căldură, „Inel colorat pe un loc: o problemă deschisă acolo.”, „Linie cu oameni pe alei: cei trimiși, pe drum.”, „Con pe hartă: câmpul unei camere simulate.”, „Trasee marcate: căile de evacuare spre ieșiri.”

### 3.12 Selectorul de departament

Componentă mică lângă hartă (formular GET către `/consola`): grupul „Arată un departament pe teren” cu lista „Departament” („Toate departamentele” sau „{cod} · {nume} ({n pe teren})”, doar departamentele pornite cu oameni pe teren acum), câmp ascuns `punct` când un loc e selectat, butonul „Arată” și, dacă un departament e ales, linkul „Toate” (către `/consola`, păstrând `punct`). Sub formular, linia (`linie-departament`, rol „status”) „{Departament}: {n} în Sectorul 1, {m} în Sectorul 2.” (STR-24) și nota „Fiecare punct colorat e un om de tură acum, fiecare culoare un departament. Posturile de la clădirea de comandă nu apar pe teren: le găsești în panoul clădirii. Date de test.”.

## 4. Date

Entitățile partajate (evenimente, persoane, program, jurnal) sunt descrise în [../04-date.md](../04-date.md); aici sunt cele ale acestui modul. Toate colecțiile intră în instantaneul magaziei ([02 Magazie de date](02-magazie-date.md)); posturile se salvează fără numele câmpurilor și cu fiecare text lung o singură dată (instantaneul întreg rămâne sub 700 KB, partea de posturi sub 260 KB).

### 4.1 Entitățile structurii

**Direcție** (`directions`, 12): câmpurile se citesc din tabelul 4.5.1.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text, `dir-<nr>` | da | cheia | `dir-5` |
| nr | număr întreg de la 1 la 12 | da | numărul din document, ordinea de afișare | 5 |
| name | text | da | numele direcției | „Producție tehnică” |
| head_title | text | da | titlul conducătorului, așa cum îl scrie documentul | „Director producție tehnică” |
| mandate | text | da | mandatul pe scurt | „Disponibilitatea scenelor și compatibilitatea tehnică” |

**Departament** (`departments`, 84):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text, `dep-<cod>` | da | cheia | `dep-63` |
| direction_id | text | da | direcția | `dir-9` |
| code | două cifre, de la `01` la `84` (la adăugare până la `99`) | da | codul din document | `63` |
| name | text | da | numele | „Curățenie” |
| head_title | text | da | titlul șefului | „Manager curățenie” |
| reports_to | text | da | titlul celui căruia îi raportează șeful | „Director servicii de amplasament” |
| enabled | adevărat/fals | da | un departament oprit iese din oamenii de tură, de pe hartă, își pierde pagina și secțiunea din meniu | adevărat |

**Subdepartament / echipă** (`subdepartments`, 168):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text, `sub-<număr cod><a|b>` (la adăugare literele de la a la z) | da | cheia | `sub-63a` |
| department_id | text | da | departamentul | `dep-63` |
| name | text | da | numele echipei | „Zone publice” |
| lead_title | text | da | titlul șefului de echipă | „Șef echipă curățenie public” |
| post_a, post_b | text | da (gol la echipe făcute în constructor) | titlurile celor două posturi de execuție | „Agent curățenie teren”, „Operator utilaj curățenie” |
| deployment | text | da | unde stă echipa: „Central”, „Scenă”, „Sector”, „Poartă”, „Bar”, „Stand”, „Bloc sanitar”, „Magazin”, „Punct info” | „Sector” |
| units | număr întreg, cel puțin 1 | da | câte copii are echipa (una pe loc) | 4 |
| escalates_when | text | da | când escaladează | „zonă insalubră” |
| escalation_target | text | da | destinația | „Șef departament; directorul direcției dacă se depășește mandatul” |

**Post** (`posts`, 959):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | cheia: `DG`, `D2` până la `D12`, `F<cod>`, `<cod><a|b>.<n>`, `<cod><a|b>.<n>.<1|2>.<k>` sau `n-<număr>` pentru un post făcut în constructor | `63a.1.1.1` |
| title | text, cel mult 80 de caractere la redenumire | da | titlul | „Agent curățenie teren” |
| boss_id | text sau nimic | da | postul căruia îi răspunde; doar `DG` nu are | `63a.1` |
| reports_to | text | da | titlul șefului (urmărește titlul acestuia) | „Șef echipă curățenie public” |
| direction_id | text | da | direcția | `dir-9` |
| department_id | text sau nimic | da | departamentul; gol la cei 11 directori de direcție | `dep-63` |
| subdepartment_id | text sau nimic | da | echipa; gol la directorul general, directori și șefi de departament | `sub-63a` |
| level | unul din: direcție generală, director de direcție, șef de departament, șef de echipă, execuție | da | nivelul | execuție |
| work_point_id | text | da | locul unde stă | `sector-1` |
| responsibility | text | da | responsabilitatea; la un post făcut în constructor: „Adăugat în constructor: responsabilitatea se completează.” | „Curăță aleile și zonele de staționare.” |
| reports_when | text | da | când raportează | „La deschiderea punctului, în timpul serviciului și la închiderea turei.” |
| escalate_situation | text | da | situația de escaladat | „zonă insalubră” |
| escalate_to | text | da | cui escaladează | „Șef direct; Șef departament; directorul direcției dacă se depășește mandatul” |
| holder | text, două cuvinte | da | titularul inventat (4.5.10) | „Ilinca Pufulescu” |
| substitute | text sau nimic | da | înlocuitorul inventat; doar de la șef de echipă în sus | „Corina Zburdalnic” |
| employer | text | da | angajatorul: „Organizator” sau o firmă inventată (4.5.10) | „Curat Demo Cinci SRL” |
| shift | A, B, C sau birou | da | tura | A |
| synthetic | adevărat | da | marchează datele inventate | adevărat |

**Punct de lucru** (colecția de puncte de lucru, 48):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text: numele din document fără diacritice, cu litere mici, grupuri de caractere care nu sunt litere sau cifre înlocuite cu „-”, fără „-” la capete | da | cheia | `bloc-sanitar-3` |
| kind | central, scena, sector, poarta, bar, stand, bloc_sanitar, magazin, punct_info | da | felul | scena |
| name | text | da | numele din document; nu se schimbă niciodată (posturile sunt legate de id) | „Scenă 1” |
| display_name | text, cel mult 80 de caractere | da | numele pe care îl folosește organizatorul; pornește egal cu cel de pe dispunerea aleasă | „Beach, Please! Stage” |
| x, z | număr de la 0 la 100, cu o zecimală | da | poziția (x spre dreapta, z spre josul hărții) | 24; 79 |
| rect | x0, z0, x1, z1 | doar sectoare | zona sectorului | 4; 55; 40; 92 |
| facing | n, s, e, w, sw | doar scene | partea spre care privește fața (peretele LED) | n |
| size | mare, medie, acoperita, platforma | doar scene | mărimea desenată | mare |

**Procedură live** (`procedures`, 8): `id` (`proc-1` până la `proc-8`), `situation`, `notices`, `first_responder`, `coordinates_with`, `decides`, `records` (toate text, din document; 4.5.8).

**Decizie** (`decisions`, pornește goală):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text, „decizie-” și patru cifre | da | cheia, în ordinea creării | `decizie-0001` |
| what | text, spațiile multiple strânse la unul | da | ce trebuie hotărât | „Reluăm setul după pauză?” |
| where_work_point_id | text | da | locul | `scena-1` |
| proposed_by_post_id | text | da | postul care propune | `30a.1` |
| based_on | text | da (poate fi gol) | pe ce se bazează | „Raportul Stage Managerului” |
| options | listă de {label, consequence} | da, cel puțin una cu label negol | variantele | „Mută cu o oră”, „Autocarele pleacă mai târziu.” |
| decided_by_post_id | text sau nimic | da | cine a hotărât | `D5` |
| chosen | text sau nimic | da | eticheta variantei alese | „Mută cu o oră” |
| why | text sau nimic | da | de ce | „Publicul rămâne în siguranță.” |
| informed_post_ids | listă de text | da | posturile informate (fără dubluri) | [`F5`] |
| tasks | listă de text | da | sarcinile | [„Anunță publicul”] |
| changed | text | da | ce s-a schimbat | „Setul începe cu o oră mai târziu.” |
| created_at | moment ISO | da | când a fost propusă | `2026-11-26T12:00:00.000Z` |
| decided_at | moment ISO sau nimic | da | când a fost luată | |
| supersedes_id | text sau nimic | da | decizia pe care o înlocuiește | |
| procedure_id | text sau nimic | da | procedura live pe care o urmează | `proc-3` |
| data_source | simulator sau live | nu (lipsește la înregistrări vechi) | de unde veneau numerele din Event Control la propunere; se rescrie la hotărâre | `simulator` |
| sim_run | text | nu | simularea în care s-a luat | |
| origin | text | nu | ecranul care a scris decizia: `qm`, `evacuare`, `incident`, `regula`... | `incident` |

Cine a înlocuit o decizie nu se păstrează pe ea: se află căutând decizia al cărei `supersedes_id` este id-ul ei.

### 4.2 Entitățile constructorului

| Entitate | Câmpuri | Note |
|---|---|---|
| Editor | by (text: `owner`, `organizator` sau `post:<id>`), label (nume pe ecran: „Proprietar”, „Organizator” sau „{titlu}, {titular}”), scope („toată organizația” sau un departament) | Calculat pe server din sesiune; nimic trimis de browser nu îl decide |
| Operație | una din: redenumește (nod, nume), adaugă (fel: departament / subdepartament / post; părinte; nume), mută (nod, destinație), șterge (nod), adaugă scenă (nume opțional) | Un nod este {fel: direction, department, subdepartment, post, workpoint; id de cel mult 80 de caractere}. Un nume primit de la browser are cel mult 400 de caractere (apoi se taie la 80 la curățare) |
| Intrare de patch | colecție, id, „înainte”, „după”, indicator de schimbare | La creare/ștergere: înregistrarea întreagă pe o parte și nimic pe cealaltă; la schimbare doar câmpurile care diferă (un câmp care nu exista are valoarea specială „absent”) |
| Linie de istoric | seq, moment, autor (id), autor (nume), fel (edit, undo, redo, apply, revert), text | Din jurnal; doar ultimele 20 de editări se pot anula |
| Ciornă (colecția de ciorne) | id (`ciorna-<n>`), name (cel mult 80), template (id șablon), ops (listă de operații, cel mult 120), created_at, created_by, updated_at | Cel mult 6 ciorne. Nu se păstrează o a doua copie a posturilor |
| Structură păstrată (colecția de structuri păstrate, o singură înregistrare cu id `latest`) | draft_id, draft_name, applied_at, applied_by, by_label, applied_seq (secvența din jurnal a aplicării), patch (fără posturile scoase), removed_posts (împachetate), strings | Cel mult 120.000 de caractere JSON; se șterge la revenire |
| Șablon | id, name, blurb, reguli: keep (câte locuri din fiecare fel rămân), drop_departments (coduri), exec_per_team (cel mult atâția executanți sub fiecare șef de echipă sau „toți”) | 4.5.9 |
| Previzualizare de aplicare | draft_id, draft_name, empty, sizes {before, after}, directions/departments/places {added, removed, renamed}, subdepartments și posts {added, removed, renamed, moved}, people {affected, names (cel mult 12 + „și încă n”)}, payroll {rows_removed, total_removed}, blockers, too_big, skipped, fingerprint | Amprenta: cod de 8 caractere hexazecimale, FNV-1a pe 32 de biți (început 0x811c9dc5, înmulțire 0x01000193) al textului JSON din [id ciornă, momentul ultimei modificări, numărul de operații, lista schimbărilor ca [colecție, id, schimbare?, 0/1 dacă există „după”, 0/1 dacă există „înainte”, JSON-ul „după”]] |
| Comparație | totals (5 rânduri: Direcții, Departamente, Subdepartamente, Posturi, Puncte de lucru), directions (id, nume, numărătoare activă, numărătoare ciornă sau nimic), departments {only_active, only_draft (liste „{cod} · {nume}”, cel mult 40, apoi „… și încă n”), renamed}, places (fel, activ, ciornă; sortat după fel), posts {only_active, only_draft, retitled, moved}, affected {contracts {count, names}, firms {count, names}} | Contractele și firmele „afectate” sunt cele al căror departament nu există în ciornă |
| Editare pe eveniment pregătit | lista `edits` (operații) pe înregistrarea evenimentului | Cel mult 120; structura evenimentului = șablonul plus aceste operații |

### 4.3 Entitățile hărții

**4.3.1 Zonă**: id (`zona:<nume>` sau id-ul locului pentru un sector), name, type, polygon (listă de puncte [x; z]), inside (adevărat dacă toate punctele sunt între 0 și 100), public_facts (listă de {label, value, source}).

**4.3.2 Element de decor**: id, kind (unul din: sea, beach, boat, road, railway, station, crossing, parking, dropoff, heliport, bus_stop, camping, alley, roundabout, tent, booth, amusement, hype, ferris, tower, dome, court, hospital, vip, shop, medical, topup, atm, cable, town), label sau nimic, x, z (centrul; la o linie, primul punct), w și h (zonă, pentru unități), path (linie), r (lățimea liniei sau raza), rows (rânduri de mașini sau corturi).

**4.3.3 Segment de gard**: x0, z0, x1, z1, tone (main = perimetrul, light = jurul zonelor mici).

**4.3.4 Date ale hărții (ce primește desenul)**: at (momentul, ISO), layout (generic sau beach-please-2026), zones, fences, work_points, people, departments, department_id, department_name, by_work_point, central_posts.

| Parte | Câmpuri |
|---|---|
| Loc | id, kind, name, display_name, x, z, rect, facing, size, signals (semnale deschise), tasks (sarcini deschise care nu sunt deja semnale), total (suma lor), on_duty (oameni de tură acum; mereu 0 la clădirea de comandă), posts (câte posturi are locul) |
| Om | post_id, holder, title, department_id, department_code, department_name, work_point_id (unde stă acum), home_work_point_id (doar dacă nu e la locul lui), lit (aprins: nu s-a ales departament sau e al departamentului ales; și, la o sesiune cu domeniu, doar posturile din domeniu), moving_from, left_at, arrives_at (doar cât merge) |
| Departament pentru selector | id, code, name, on_ground (oameni pe teren acum); doar cele pornite și cu cel puțin un om; sortate după cod |
| by_work_point | pentru departamentul ales: {work_point_id, display_name, count}, cei mai mulți întâi, la egalitate după nume (comparație „ro”, numerică); gol când nu e ales niciunul |

La un departament ales care nu există, datele se citesc ca și cum nu ar fi ales niciunul. Oamenii sunt un rând fiecare, nu posturile (cel mult 147 la un moment normal); întregul obiect are sub 80.000 de caractere JSON.

### 4.4 Mărci în `counters` (magazie)

| Cheie | Valoare | Sens |
|---|---|---|
| structura_seed_version | 1 | Versiunea structurii semănate. O stocare cu altă valoare (sau fără) primește structura din nou și o pierde pe cea veche; una cu valoarea 1 nu se atinge |
| structura_layout_seed | 2 | Versiunea dispunerii implicite la care a fost adusă stocarea |
| structura_layout | 1 sau 2 | Dispunerea curentă: 1 generică, 2 „Beach, Please! 2026” |
| structura_employers_version | 2 | O stocare mai veche are doar angajatorii recalculați, fără să piardă structura |
| decision_seq | număr | Ultimul număr de decizie; dacă lipsește, pornește de la numărul de decizii existente |
| structura_post_seq | număr | Următorul număr pentru un post făcut în constructor (`n-1`, `n-2`...) |
| structura_draft_seq | număr | Următorul număr de ciornă |

### 4.5 Datele demo exacte

Toate datele de mai jos sunt cele din care pornește aplicația și pe care le presupun testele. Sursa lor, „documentul organigramei”, este un fișier de date cu patru foi (12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi) și opt proceduri; el nu se găsește altundeva, așa că se reconstruiește aici din tabele și din rețeta 4.5.4.

#### 4.5.1 Cele 12 direcții

| Nr. | id | Direcție | Conducător (titlul din document) | Mandat | Departamente | Subdepartamente |
|---|---|---|---|---|---|---|
| 1 | dir-1 | Conducere și coordonare | Director general | Mandate și priorități | 6 | 12 |
| 2 | dir-2 | Juridic și autorizare | Director afaceri juridice și instituționale | Avize, contracte și drepturi | 6 | 12 |
| 3 | dir-3 | Finanțe și achiziții | Director economic | Buget, lichiditate și angajamente | 7 | 14 |
| 4 | dir-4 | Artistic și artiști | Director artistic și relații cu artiștii | Lineup, program și servicii artiști | 8 | 16 |
| 5 | dir-5 | Producție tehnică | Director producție tehnică | Disponibilitatea scenelor și compatibilitatea tehnică | 9 | 18 |
| 6 | dir-6 | Infrastructură și logistică | Director infrastructură și logistică | Predarea terenului și utilitățile | 8 | 16 |
| 7 | dir-7 | Siguranță și medical | Director siguranță operațională | Coordonarea siguranței, fără a prelua decizia clinică | 7 | 14 |
| 8 | dir-8 | Acces și mobilitate | Director operațiuni public | Accesul și mobilitatea participanților | 8 | 16 |
| 9 | dir-9 | Baruri, alimentație și mediu | Director servicii de amplasament | Funcționarea serviciilor pentru public | 6 | 12 |
| 10 | dir-10 | Parteneriate comerciale | Director comercial | Venituri comerciale și obligații către parteneri | 6 | 12 |
| 11 | dir-11 | Marketing și media | Director marketing și media | Mesaje, audiențe și livrări media | 5 | 10 |
| 12 | dir-12 | Personal, tehnologie și date | Director resurse și sisteme | Personal disponibil, comunicații, sisteme și date | 8 | 16 |

Directorul fiecărei direcții de la 2 la 12 este postul `D<nr>` (de exemplu `D5`, cu titlul din coloana „Conducător”); direcția 1 este condusă de postul `DG` („Director general”), care raportează către „Mandatul organizatorului”.

#### 4.5.2 Cele 84 de departamente

Coloana „Postul șefului” dă id-ul și titlul postului de nivel „șef de departament” (la departamentul 01, directorul general). Șeful `F<n>` raportează către `D<direcția>`, cu excepția departamentelor direcției 1 (02 până la 06) ale căror șefi raportează direct către `DG`. Coloanele „Echipa a” și „Echipa b” sunt numele celor două echipe ale departamentului (id-urile `sub-<n>a` și `sub-<n>b`).

| Cod | id | Departament | Dir. | Postul șefului (id: titlu) | Echipa a | Echipa b | Posturi | din care la Central |
|---|---|---|---|---|---|---|---|---|
| 01 | dep-01 | Direcție generală | 1 | DG: Director general | Cabinet executiv | Guvernanță | 7 | 7 |
| 02 | dep-02 | Producție executivă | 1 | F2: Producător executiv | Integrare producție | Control livrare | 7 | 7 |
| 03 | dep-03 | Planificare centrală | 1 | F3: Manager PMO | Calendar general | Documentație | 7 | 7 |
| 04 | dep-04 | Operațiuni de zonă | 1 | F4: Director operațiuni teren | Operare sectoare | Predare ture | 16 | 4 |
| 05 | dep-05 | Event Control | 1 | F5: Manager Event Control | Dispecerat | Situație operațională | 7 | 7 |
| 06 | dep-06 | Continuitate și criză | 1 | F6: Manager continuitate | Planuri alternative | Exerciții și recuperare | 7 | 7 |
| 07 | dep-07 | Juridic și contracte | 2 | F7: Director juridic | Contracte comerciale | Contestații și daune | 7 | 7 |
| 08 | dep-08 | Autorizații și avize | 2 | F8: Manager autorizare | Dosare | Condiții și inspecții | 7 | 7 |
| 09 | dep-09 | Relații instituționale | 2 | F9: Manager relații instituționale | Autorități | Locație și comunitate | 7 | 7 |
| 10 | dep-10 | Asigurări și daune | 2 | F10: Manager asigurări | Acoperire | Daune | 7 | 7 |
| 11 | dep-11 | Drepturi muzicale și media | 2 | F11: Manager drepturi | Muzică și repertorii | Imagine și difuzare | 7 | 7 |
| 12 | dep-12 | Protecția datelor | 2 | F12: Manager confidențialitate | Procese și furnizori | Cereri și incidente | 7 | 7 |
| 13 | dep-13 | Finanțe și controlling | 3 | F13: Director financiar | Buget | Prognoză | 7 | 7 |
| 14 | dep-14 | Trezorerie și plăți | 3 | F14: Trezorier-șef | Lichiditate | Execuție plăți | 7 | 7 |
| 15 | dep-15 | Facturare și încasări | 3 | F15: Manager creanțe | Emiterea facturilor | Colectare | 7 | 7 |
| 16 | dep-16 | Contabilitate și fiscalitate | 3 | F16: Contabil-șef | Contabilitate furnizori | Închidere și fiscalitate | 7 | 7 |
| 17 | dep-17 | Achiziții | 3 | F17: Manager achiziții | Selecție | Comenzi | 7 | 7 |
| 18 | dep-18 | Administrare furnizori | 3 | F18: Manager contractori | Monitorizare servicii | Variații și recepție | 7 | 7 |
| 19 | dep-19 | Reconciliere și decontări | 3 | F19: Manager reconciliere | Încasări pe canale | Decontări parteneri | 7 | 7 |
| 20 | dep-20 | Direcție artistică | 4 | F20: Director artistic | Curatoriere | Orar artistic | 7 | 7 |
| 21 | dep-21 | Booking | 4 | F21: Director booking | Talente internaționale | Confirmări și opțiuni | 7 | 7 |
| 22 | dep-22 | Artist advancing | 4 | F22: Head of Artist Advancing | Avans tehnic | Avans logistic | 7 | 7 |
| 23 | dep-23 | Artist liaison și backstage | 4 | F23: Manager backstage | Relație artist | Backstage de scenă | 22 | 4 |
| 24 | dep-24 | Travel și hoteluri | 4 | F24: Travel Manager | Călătorii | Cazare | 7 | 7 |
| 25 | dep-25 | Transport artiști | 4 | F25: Artist Transport Manager | Dispecerat auto | Flotă VIP | 7 | 7 |
| 26 | dep-26 | Artist hospitality | 4 | F26: Artist Hospitality Manager | Cabine | Catering artiști | 7 | 7 |
| 27 | dep-27 | Artist Settlement | 4 | F27: Artist Settlement Manager | Verificare contract show | Închidere show | 7 | 7 |
| 28 | dep-28 | Direcție tehnică | 5 | F28: Director tehnic | Proiectare sisteme | Recepție tehnică | 7 | 7 |
| 29 | dep-29 | Producție de scenă | 5 | F29: Manager producție scene | Pregătire scenă | Planificare locală | 37 | 1 |
| 30 | dep-30 | Stage Management | 5 | F30: Head of Stage Management | Desfășurare live | Comenzi spectacol | 37 | 1 |
| 31 | dep-31 | Audio și RF | 5 | F31: Head of Audio | Sunet de scenă | Sisteme și spectru | 22 | 4 |
| 32 | dep-32 | Lumini | 5 | F32: Head of Lighting | Design și programare | Operare și mentenanță | 37 | 1 |
| 33 | dep-33 | Video și LED | 5 | F33: Head of Video | Ecrane și semnal | Redare conținut | 37 | 1 |
| 34 | dep-34 | Rigging și structuri | 5 | F34: Manager structuri | Inginerie | Montaj suspendări | 7 | 7 |
| 35 | dep-35 | Backline și changeovers | 5 | F35: Backline Manager | Instrumente | Schimbări scenă | 37 | 1 |
| 36 | dep-36 | Scenografie și efecte | 5 | F36: Manager scenografie și efecte | Decor | Efecte speciale | 7 | 7 |
| 37 | dep-37 | Site planning | 6 | F37: Manager proiectare amplasament | Plan general | Circulații și interfețe | 7 | 7 |
| 38 | dep-38 | Construcții temporare | 6 | F38: Manager construcții | Montaj infrastructură | Perimetre și dotări | 7 | 7 |
| 39 | dep-39 | Energie și combustibil | 6 | F39: Manager energie | Distribuție | Generare și rezerve | 7 | 7 |
| 40 | dep-40 | Apă și drenaj | 6 | F40: Manager utilități apă | Alimentare | Evacuare și pluvial | 7 | 7 |
| 41 | dep-41 | Iluminat amplasament și mentenanță | 6 | F41: Facilities Manager | Iluminat teren | Intervenții | 7 | 7 |
| 42 | dep-42 | Logistică marfă | 6 | F42: Freight Manager | Transport și documente | Curte logistică | 7 | 7 |
| 43 | dep-43 | Depozite și utilaje | 6 | F43: Warehouse Manager | Gestiune | Utilaje și retur | 7 | 7 |
| 44 | dep-44 | Montaj și demontaj | 6 | F44: Build & Break Manager | Succesiune lucrări | Dezafectare și predare | 7 | 7 |
| 45 | dep-45 | Event Safety și SSM | 7 | F45: Director siguranță | Siguranța evenimentului | Sănătate și securitate în muncă | 7 | 7 |
| 46 | dep-46 | Securitate și pază | 7 | F46: Manager securitate | Perimetru și control | Zone restricționate | 7 | 7 |
| 47 | dep-47 | Crowd management | 7 | F47: Crowd Safety Manager | Fluxuri public | Fața scenei | 35 | 1 |
| 48 | dep-48 | Incendii și urgențe | 7 | F48: Manager pregătire urgențe | Prevenire | Legătură intervenție | 7 | 7 |
| 49 | dep-49 | Medical | 7 | F49: Director medical | Posturi medicale | Echipe mobile | 7 | 7 |
| 50 | dep-50 | Welfare și safeguarding | 7 | F50: Manager welfare | Sprijin participanți | Protecție și reunificare | 7 | 7 |
| 51 | dep-51 | Meteo și riscuri de mediu | 7 | F51: Manager monitorizare mediu | Observație meteo | Impact operațional | 7 | 7 |
| 52 | dep-52 | Ticketing și box office | 8 | F52: Ticketing Manager | Inventar bilete | Ghișee | 7 | 7 |
| 53 | dep-53 | Acreditări | 8 | F53: Accreditation Manager | Drepturi acces | Emiterea legitimațiilor | 7 | 7 |
| 54 | dep-54 | Operațiuni porți | 8 | F54: Gate Operations Manager | Scanare | Brățări | 33 | 1 |
| 55 | dep-55 | Mobilitate public și parcări | 8 | F55: Director mobilitate | Transport colectiv | Parcări și trafic | 7 | 7 |
| 56 | dep-56 | Guest Services | 8 | F56: Guest Services Manager | Informare | Obiecte și servicii | 16 | 4 |
| 57 | dep-57 | Accesibilitate | 8 | F57: Manager accesibilitate | Planificare accesibilitate | Asistență în teren | 7 | 7 |
| 58 | dep-58 | Camping | 8 | F58: Camping Manager | Recepție camping | Sectoare camping | 7 | 7 |
| 59 | dep-59 | Experiență public și semnalistică | 8 | F59: Manager experiență public | Orientare | Experiență teren | 7 | 7 |
| 60 | dep-60 | Baruri și băuturi | 9 | F60: Bar Operations Director | Servire | Stocuri băuturi | 44 | 4 |
| 61 | dep-61 | Food Court | 9 | F61: Food Court Manager | Relații operatori food | Operare standuri | 34 | 4 |
| 62 | dep-62 | Igienă alimentară | 9 | F62: Manager calitate alimentară | Audit operatori | Trasabilitate și sesizări | 7 | 7 |
| 63 | dep-63 | Curățenie | 9 | F63: Manager curățenie | Zone publice | Spații interioare | 24 | 4 |
| 64 | dep-64 | Toalete și dușuri | 9 | F64: Manager facilități sanitare | Blocuri sanitare | Service sanitar | 28 | 4 |
| 65 | dep-65 | Deșeuri și mediu | 9 | F65: Manager sustenabilitate | Colectare și sortare | Returnare și impact | 7 | 7 |
| 66 | dep-66 | Sponsorship Sales | 10 | F66: Director parteneriate | Prospectare | Negociere | 7 | 7 |
| 67 | dep-67 | Brand Account Management | 10 | F67: Head of Brand Accounts | Livrare parteneriate | Raportare parteneri | 7 | 7 |
| 68 | dep-68 | Activări de brand | 10 | F68: Brand Production Manager | Producție standuri | Execuție promoțională | 7 | 7 |
| 69 | dep-69 | VIP și corporate | 10 | F69: Director hospitality comercial | Vânzări corporate | Servicii lounge | 7 | 7 |
| 70 | dep-70 | Merchandising | 10 | F70: Director merchandising | Produs și stoc | Magazine și merch artiști | 13 | 4 |
| 71 | dep-71 | Marketplace | 10 | F71: Marketplace Manager | Concesiuni retail | Operare târg | 7 | 7 |
| 72 | dep-72 | Marketing și brand | 11 | F72: Director marketing | Brand și design | Campanii | 7 | 7 |
| 73 | dep-73 | Performance și CRM | 11 | F73: Head of Growth | Achiziție digitală | Retenție | 7 | 7 |
| 74 | dep-74 | Social și creatori | 11 | F74: Head of Social | Canale proprii | Creatori | 7 | 7 |
| 75 | dep-75 | PR și comunicare publică | 11 | F75: Director comunicare | Presă | Informare publică | 7 | 7 |
| 76 | dep-76 | Foto, video și broadcast | 11 | F76: Director producție media | Captură și regie | Postproducție și arhivă | 7 | 7 |
| 77 | dep-77 | HR și administrare | 12 | F77: Director resurse umane | Recrutare | Administrare personal | 7 | 7 |
| 78 | dep-78 | Workforce și voluntari | 12 | F78: Workforce Manager | Planificare ture | Voluntariat | 7 | 7 |
| 79 | dep-79 | Crew Services | 12 | F79: Crew Services Manager | Mese și odihnă | Dotări și mobilitate crew | 7 | 7 |
| 80 | dep-80 | IT și rețele | 12 | F80: Manager infrastructură IT | Rețele teren | Suport | 7 | 7 |
| 81 | dep-81 | Radio și comunicații | 12 | F81: Manager comunicații radio | Planificare și service | Distribuție stații | 7 | 7 |
| 82 | dep-82 | Cashless și POS | 12 | F82: Payments Operations Manager | Terminale comercianți | Solduri și top-up | 7 | 7 |
| 83 | dep-83 | Platforme digitale și securitate IT | 12 | F83: Director platforme digitale | Produs digital | Operare și securitate | 7 | 7 |
| 84 | dep-84 | Date și evaluare | 12 | F84: Head of Insights | Analiză operațională | Cercetare și bilanț | 7 | 7 |

Totalul: 83 de șefi de departament, 11 directori de direcție, 1 director general (95 de posturi „de sus”) și 864 de posturi de echipă, adică 959.

#### 4.5.3 Cele 168 de echipe

Coloanele „Post A” și „Post B” dau titlul și, între paranteze, câte posturi de acel fel are **fiecare copie** a echipei (implicit 1 și 1; excepțiile sunt echipele „Fluxuri public” 2 și 1, „Scanare” 3 și 1, „Servire” 3 și 1, „Zone publice” 3 și 1). „Repartizare × unități” spune unde stă echipa: „Central × 1” înseamnă o singură copie, la clădirea de comandă; „Scenă × 6” înseamnă șase copii, câte una la Scenă 1 până la Scenă 6; analog pentru Sector × 4, Poartă × 4, Punct info × 4, Bar × 8, Stand × 10, Bloc sanitar × 8, Magazin × 3. Titlul șefului de echipă este cel din coloana a patra. Șeful departamentului este titlul din 4.5.2.

| id echipă | Dep. | Echipa | Titlul șefului de echipă | Post A (număr) | Post B (număr) | Repartizare × unități | Când escaladează |
|---|---|---|---|---|---|---|---|
| sub-1a | 01 | Cabinet executiv | Șef de cabinet | Consilier executiv (1) | Secretar de cabinet (1) | Central × 1 | decizie fără titular |
| sub-1b | 01 | Guvernanță | Secretar general | Referent mandate (1) | Referent decizii (1) | Central × 1 | mandat depășit |
| sub-2a | 02 | Integrare producție | Producător asociat | Producător de teren (1) | Asistent producție (1) | Central × 1 | cerințe incompatibile |
| sub-2b | 02 | Control livrare | Manager livrare | Coordonator repetiții (1) | Inspector de recepție (1) | Central × 1 | recepție respinsă |
| sub-3a | 03 | Calendar general | Planificator principal | Planificator producție (1) | Planificator operațiuni (1) | Central × 1 | întârziere pe drumul critic |
| sub-3b | 03 | Documentație | Responsabil documente | Controlor versiuni (1) | Secretar proiect (1) | Central × 1 | două versiuni active |
| sub-4a | 04 | Operare sectoare | Manager de zonă | Inspector teren (1) | Runner operațional (1) | Sector × 4 | sector indisponibil |
| sub-4b | 04 | Predare ture | Coordonator predări | Operator registru (1) | Asistent de tură (1) | Central × 1 | poziție critică neacoperită |
| sub-5a | 05 | Dispecerat | Șef dispecerat | Dispecer radio (1) | Operator incidente (1) | Central × 1 | incident cu impact în mai multe zone |
| sub-5b | 05 | Situație operațională | Ofițer de serviciu | Analist situație (1) | Operator jurnal operațional (1) | Central × 1 | raportări contradictorii |
| sub-6a | 06 | Planuri alternative | Coordonator continuitate | Analist dependențe (1) | Planificator continuitate (1) | Central × 1 | alternativă indisponibilă |
| sub-6b | 06 | Exerciții și recuperare | Coordonator exerciții | Facilitator exercițiu (1) | Analist recuperare (1) | Central × 1 | condiții de reluare neconfirmate |
| sub-7a | 07 | Contracte comerciale | Avocat coordonator comercial | Consilier contracte (1) | Paralegal (1) | Central × 1 | clauză în afara mandatului |
| sub-7b | 07 | Contestații și daune | Avocat coordonator litigii | Consilier litigii (1) | Referent dosare (1) | Central × 1 | notificare cu termen |
| sub-8a | 08 | Dosare | Coordonator avizare | Specialist documentații (1) | Desenator tehnic (1) | Central × 1 | dosar incomplet la termen |
| sub-8b | 08 | Condiții și inspecții | Coordonator conformare | Inspector intern (1) | Referent avize (1) | Central × 1 | condiție de deschidere neîndeplinită |
| sub-9a | 09 | Autorități | Ofițer legătură instituții | Referent corespondență (1) | Coordonator întâlniri (1) | Central × 1 | solicitare oficială urgentă |
| sub-9b | 09 | Locație și comunitate | Responsabil relație locație | Agent relații proprietar (1) | Agent relații vecini (1) | Central × 1 | restricție nouă asupra terenului |
| sub-10a | 10 | Acoperire | Coordonator polițe | Specialist asigurări (1) | Referent certificate (1) | Central × 1 | acoperire lipsă |
| sub-10b | 10 | Daune | Coordonator daune | Constatator (1) | Administrator dosar daună (1) | Central × 1 | eveniment potențial asigurat |
| sub-11a | 11 | Muzică și repertorii | Coordonator licențiere | Specialist repertoriu (1) | Administrator licențe (1) | Central × 1 | repertoriu neacoperit |
| sub-11b | 11 | Imagine și difuzare | Editor drepturi | Specialist clearance (1) | Documentarist media (1) | Central × 1 | publicare fără acord |
| sub-12a | 12 | Procese și furnizori | Coordonator privacy | Analist date personale (1) | Referent furnizori (1) | Central × 1 | colectare nouă neanalizată |
| sub-12b | 12 | Cereri și incidente | Coordonator cazuri privacy | Agent cereri (1) | Analist incidente date (1) | Central × 1 | acces neautorizat suspectat |
| sub-13a | 13 | Buget | Controller principal | Analist buget (1) | Analist costuri (1) | Central × 1 | depășire de buget |
| sub-13b | 13 | Prognoză | Manager planificare financiară | Analist venituri (1) | Analist marjă (1) | Central × 1 | scădere materială a marjei |
| sub-14a | 14 | Lichiditate | Coordonator cash-flow | Analist trezorerie (1) | Operator bănci (1) | Central × 1 | deficit prognozat |
| sub-14b | 14 | Execuție plăți | Șef operațiuni bancare | Operator plăți (1) | Verificator plăți (1) | Central × 1 | schimbare de cont sau plată respinsă |
| sub-15a | 15 | Emiterea facturilor | Șef facturare | Operator facturare (1) | Referent clienți (1) | Central × 1 | diferență față de contract |
| sub-15b | 15 | Colectare | Coordonator încasări | Agent colectare (1) | Analist creanțe (1) | Central × 1 | restanță contestată |
| sub-16a | 16 | Contabilitate furnizori | Șef contabilitate furnizori | Contabil furnizori (1) | Referent documente (1) | Central × 1 | factură duplicată |
| sub-16b | 16 | Închidere și fiscalitate | Coordonator închidere | Contabil general (1) | Specialist fiscal (1) | Central × 1 | document fiscal lipsă |
| sub-17a | 17 | Selecție | Șef sourcing | Achizitor tehnic (1) | Achizitor servicii (1) | Central × 1 | ofertă unică pentru serviciu critic |
| sub-17b | 17 | Comenzi | Coordonator aprovizionare | Operator comenzi (1) | Expeditor achiziții (1) | Central × 1 | livrare neconfirmată |
| sub-18a | 18 | Monitorizare servicii | Coordonator contractori | Inspector prestații (1) | Referent pontaje externe (1) | Central × 1 | prestație sub contract |
| sub-18b | 18 | Variații și recepție | Coordonator recepții | Evaluator costuri (1) | Administrator recepții (1) | Central × 1 | supliment fără comandă |
| sub-19a | 19 | Încasări pe canale | Șef reconciliere venituri | Analist ticketing financiar (1) | Analist cashless (1) | Central × 1 | diferență neexplicată |
| sub-19b | 19 | Decontări parteneri | Coordonator decontări | Analist concesiuni (1) | Referent deconturi (1) | Central × 1 | sold contestat |
| sub-20a | 20 | Curatoriere | Curator principal | Curator scenă (1) | Cercetător muzical (1) | Central × 1 | gol în lineup |
| sub-20b | 20 | Orar artistic | Șef programare | Programator concerte (1) | Editor program (1) | Central × 1 | suprapunere cu impact major |
| sub-21a | 21 | Talente internaționale | Senior Talent Buyer | Agent booking (1) | Asistent agenții (1) | Central × 1 | ofertă peste plafon |
| sub-21b | 21 | Confirmări și opțiuni | Manager rezervări artistice | Agent opțiuni (1) | Administrator oferte (1) | Central × 1 | retragere artist |
| sub-22a | 22 | Avans tehnic | Technical Advance Lead | Advance producer (1) | Referent rider (1) | Central × 1 | cerință tehnică nerezolvată |
| sub-22b | 22 | Avans logistic | Hospitality Advance Lead | Coordonator itinerare (1) | Administrator fișe artiști (1) | Central × 1 | itinerar neconfirmat |
| sub-23a | 23 | Relație artist | Artist Liaison Lead | Artist liaison (1) | Runner artist (1) | Central × 1 | artist absent la apel |
| sub-23b | 23 | Backstage de scenă | Backstage Captain | Coordonator acces backstage (1) | Asistent backstage (1) | Scenă × 6 | acces blocat |
| sub-24a | 24 | Călătorii | Travel Desk Lead | Agent zboruri (1) | Referent documente călătorie (1) | Central × 1 | conexiune pierdută |
| sub-24b | 24 | Cazare | Coordonator hoteluri | Agent rooming (1) | Agent sosiri târzii (1) | Central × 1 | hotel suprarezervat |
| sub-25a | 25 | Dispecerat auto | Șef dispecerat artiști | Dispecer curse (1) | Agent întâmpinare (1) | Central × 1 | întârziere față de soundcheck |
| sub-25b | 25 | Flotă VIP | Căpitan șoferi | Șofer artist (1) | Responsabil vehicule (1) | Central × 1 | vehicul indisponibil |
| sub-26a | 26 | Cabine | Șef cabine | Responsabil cabină (1) | Asistent aprovizionare (1) | Central × 1 | cerință de cabină neîndeplinită |
| sub-26b | 26 | Catering artiști | Chef coordonator artiști | Bucătar artiști (1) | Ospătar backstage (1) | Central × 1 | alergen neclar |
| sub-27a | 27 | Verificare contract show | Coordonator verificare onorarii | Analist onorarii (1) | Referent avansuri (1) | Central × 1 | diferență de sold |
| sub-27b | 27 | Închidere show | Settlement Lead | Settlement rep (1) | Administrator semnături (1) | Central × 1 | decont nesemnat |
| sub-28a | 28 | Proiectare sisteme | Inginer-șef sisteme | Inginer integrare (1) | Proiectant tehnic (1) | Central × 1 | incompatibilitate între sisteme |
| sub-28b | 28 | Recepție tehnică | Manager teste | Inginer test (1) | Tehnician documentație (1) | Central × 1 | test de acceptanță eșuat |
| sub-29a | 29 | Pregătire scenă | Stage Production Manager | Coordonator furnizori scenă (1) | Asistent producție scenă (1) | Scenă × 6 | echipament critic nelivrat |
| sub-29b | 29 | Planificare locală | Coordonator resurse scenă | Planificator echipe (1) | Coordonator load-in (1) | Scenă × 6 | ferestre de montaj incompatibile |
| sub-30a | 30 | Desfășurare live | Stage Manager | Assistant Stage Manager (1) | Stage timekeeper (1) | Scenă × 6 | artist sau scenă nepregătită |
| sub-30b | 30 | Comenzi spectacol | Show Caller | Operator cue sheets (1) | Operator intercom (1) | Scenă × 6 | comandă neconfirmată |
| sub-31a | 31 | Sunet de scenă | Audio Crew Chief | Inginer FOH (1) | Inginer monitoare (1) | Scenă × 6 | semnal degradat |
| sub-31b | 31 | Sisteme și spectru | Coordonator RF | Tehnician RF (1) | Inginer sistem PA (1) | Central × 1 | interferență sau abatere de nivel |
| sub-32a | 32 | Design și programare | Lighting Director | Designer lumini (1) | Programator consolă (1) | Scenă × 6 | fișier de show incompatibil |
| sub-32b | 32 | Operare și mentenanță | Șef echipă lumini | Operator lumini (1) | Tehnician lumini (1) | Scenă × 6 | aparat indisponibil |
| sub-33a | 33 | Ecrane și semnal | Video Crew Chief | Tehnician LED (1) | Inginer semnal (1) | Scenă × 6 | semnal absent |
| sub-33b | 33 | Redare conținut | Playback Lead | Operator media server (1) | Tehnician ingest (1) | Scenă × 6 | conținut lipsă la probă |
| sub-34a | 34 | Inginerie | Inginer coordonator structuri | Proiectant structuri (1) | Inspector structuri (1) | Central × 1 | modificare neavizată |
| sub-34b | 34 | Montaj suspendări | Head Rigger | Rigger (1) | Ground rigger (1) | Central × 1 | discordanță cu planul |
| sub-35a | 35 | Instrumente | Backline Crew Chief | Tehnician instrumente (1) | Tehnician DJ (1) | Scenă × 6 | instrument incompatibil |
| sub-35b | 35 | Schimbări scenă | Stagehand Captain | Stagehand (1) | Tehnician patch (1) | Scenă × 6 | schimbare întârziată |
| sub-36a | 36 | Decor | Scenograf-șef | Constructor decor (1) | Recuziter (1) | Central × 1 | element incompatibil cu scena |
| sub-36b | 36 | Efecte speciale | Coordonator SFX | Operator efecte autorizat (1) | Tehnician control SFX (1) | Central × 1 | condiții de utilizare neconfirmate |
| sub-37a | 37 | Plan general | Arhitect coordonator | Desenator CAD (1) | Topograf (1) | Central × 1 | conflict de amplasare |
| sub-37b | 37 | Circulații și interfețe | Coordonator proiectare fluxuri | Proiectant circulații (1) | Coordonator rețele (1) | Central × 1 | traseu tehnic intersectat |
| sub-38a | 38 | Montaj infrastructură | Șef șantier | Montator structuri temporare (1) | Dulgher (1) | Central × 1 | front de lucru indisponibil |
| sub-38b | 38 | Perimetre și dotări | Șef amenajări | Montator împrejmuiri (1) | Montator mobilier (1) | Central × 1 | element lipsă la recepție |
| sub-39a | 39 | Distribuție | Electrician-șef | Electrician distribuție (1) | Tehnician măsurători (1) | Central × 1 | alimentare instabilă |
| sub-39b | 39 | Generare și rezerve | Coordonator generatoare | Operator generator (1) | Responsabil combustibil (1) | Central × 1 | rezervă sub pragul planificat |
| sub-40a | 40 | Alimentare | Șef rețea apă | Instalator (1) | Tehnician puncte apă (1) | Central × 1 | punct public indisponibil |
| sub-40b | 40 | Evacuare și pluvial | Șef drenaj | Operator pompe (1) | Tehnician canalizare (1) | Central × 1 | acumulare de apă pe traseu |
| sub-41a | 41 | Iluminat teren | Șef iluminat perimetral | Electrician teren (1) | Tehnician turnuri lumină (1) | Central × 1 | sector întunecat |
| sub-41b | 41 | Intervenții | Șef mentenanță | Tehnician facilități (1) | Dispecer mentenanță (1) | Central × 1 | defect care închide o zonă |
| sub-42a | 42 | Transport și documente | Coordonator expediții | Agent transport (1) | Referent vamal (1) | Central × 1 | marfă reținută |
| sub-42b | 42 | Curte logistică | Yard Manager | Agent sloturi (1) | Marshal logistic (1) | Central × 1 | blocaj la recepție |
| sub-43a | 43 | Gestiune | Șef depozit | Gestionar (1) | Picker (1) | Central × 1 | stoc critic indisponibil |
| sub-43b | 43 | Utilaje și retur | Coordonator utilaje | Stivuitorist (1) | Agent retur (1) | Central × 1 | utilaj indisponibil |
| sub-44a | 44 | Succesiune lucrări | Coordonator montaj | Planificator șantier (1) | Inspector predare front (1) | Central × 1 | lucrări concurente incompatibile |
| sub-44b | 44 | Dezafectare și predare | Coordonator demontaj | Inspector teren (1) | Agent restituire (1) | Central × 1 | daună sau bun neridicat |
| sub-45a | 45 | Siguranța evenimentului | Event Safety Lead | Consilier siguranță (1) | Inspector siguranță (1) | Central × 1 | condiție nesigură |
| sub-45b | 45 | Sănătate și securitate în muncă | Coordonator SSM | Specialist instruire (1) | Inspector contractori (1) | Central × 1 | incident de muncă |
| sub-46a | 46 | Perimetru și control | Șef dispozitiv pază | Agent control (1) | Agent perimetru (1) | Central × 1 | incident de securitate |
| sub-46b | 46 | Zone restricționate | Șef tură securitate | Agent backstage (1) | Operator supraveghere (1) | Central × 1 | acces neautorizat |
| sub-47a | 47 | Fluxuri public | Șef sector public | Steward (2) | Observator flux (1) | Sector × 4 | flux care nu se mai descarcă |
| sub-47b | 47 | Fața scenei | Front of Stage Supervisor | Steward front of stage (1) | Agent legătură public (1) | Scenă × 6 | persoană în dificultate |
| sub-48a | 48 | Prevenire | Coordonator prevenire incendii | Inspector prevenire (1) | Tehnician dotări (1) | Central × 1 | cale de intervenție compromisă |
| sub-48b | 48 | Legătură intervenție | Coordonator operațional urgențe | Ofițer legătură intervenție (1) | Responsabil punct întâlnire (1) | Central × 1 | solicitare de intervenție |
| sub-49a | 49 | Posturi medicale | Medic coordonator de tură | Medic de post (1) | Asistent medical (1) | Central × 1 | agravare sau capacitate depășită |
| sub-49b | 49 | Echipe mobile | Coordonator medical mobil | Cadru medical mobil (1) | Dispecer medical (1) | Central × 1 | transfer necesar |
| sub-50a | 50 | Sprijin participanți | Șef punct welfare | Lucrător welfare (1) | Agent orientare servicii (1) | Central × 1 | persoană în pericol |
| sub-50b | 50 | Protecție și reunificare | Safeguarding Lead | Responsabil caz (1) | Agent reunificare (1) | Central × 1 | minor separat |
| sub-51a | 51 | Observație meteo | Meteorolog coordonator | Meteorolog de serviciu (1) | Tehnician senzori (1) | Central × 1 | avertizare relevantă |
| sub-51b | 51 | Impact operațional | Coordonator impact meteo | Analist teren (1) | Ofițer alertare (1) | Central × 1 | prag din plan atins |
| sub-52a | 52 | Inventar bilete | Ticketing Lead | Administrator cote (1) | Analist distribuție (1) | Central × 1 | supravânzare suspectată |
| sub-52b | 52 | Ghișee | Box Office Supervisor | Casier bilete (1) | Agent excepții (1) | Central × 1 | lot de bilete respins |
| sub-53a | 53 | Drepturi acces | Coordonator permisiuni | Administrator profiluri (1) | Verificator liste (1) | Central × 1 | drept sensibil neaprobat |
| sub-53b | 53 | Emiterea legitimațiilor | Șef birou acreditări | Operator badge (1) | Agent predare (1) | Central × 1 | badge pierdut |
| sub-54a | 54 | Scanare | Șef poartă | Operator scanner (3) | Agent redirectare (1) | Poartă × 4 | validări repetat eșuate |
| sub-54b | 54 | Brățări | Coordonator brățări | Operator brățări (1) | Gestionar brățări (1) | Poartă × 4 | diferență de inventar |
| sub-55a | 55 | Transport colectiv | Coordonator shuttle | Dispecer mobilitate (1) | Agent stație (1) | Central × 1 | cerere peste capacitatea disponibilă |
| sub-55b | 55 | Parcări și trafic | Șef parcări | Agent parcare (1) | Ofițer legătură trafic (1) | Central × 1 | coadă ajunsă pe drumul public |
| sub-56a | 56 | Informare | Șef punct informații | Agent informații (1) | Agent suport digital (1) | Punct info × 4 | informații contradictorii |
| sub-56b | 56 | Obiecte și servicii | Responsabil Lost & Found | Agent obiecte găsite (1) | Operator lockere (1) | Central × 1 | bun revendicat de mai multe persoane |
| sub-57a | 57 | Planificare accesibilitate | Coordonator acces incluziv | Evaluator acces (1) | Editor informații acces (1) | Central × 1 | traseu accesibil întrerupt |
| sub-57b | 57 | Asistență în teren | Șef echipă accesibilitate | Agent platformă (1) | Agent asistență (1) | Central × 1 | adaptare solicitată indisponibilă |
| sub-58a | 58 | Recepție camping | Șef recepție camping | Agent check-in (1) | Agent suport camping (1) | Central × 1 | parcelă indisponibilă |
| sub-58b | 58 | Sectoare camping | Șef sector camping | Steward camping (1) | Inspector facilități camping (1) | Central × 1 | facilitate indisponibilă |
| sub-59a | 59 | Orientare | Coordonator wayfinding | Designer semnalistică (1) | Montator indicatoare (1) | Central × 1 | indicator eronat |
| sub-59b | 59 | Experiență teren | Coordonator experiență zone | Auditor trasee (1) | Agent amenajări public (1) | Central × 1 | traseu fără orientare |
| sub-60a | 60 | Servire | Șef de bar | Barman (3) | Barback (1) | Bar × 8 | produs epuizat |
| sub-60b | 60 | Stocuri băuturi | Coordonator aprovizionare baruri | Gestionar băuturi (1) | Tehnician răcire (1) | Central × 1 | defecțiune frigorifică |
| sub-61a | 61 | Relații operatori food | Coordonator comercianți food | Agent onboarding food (1) | Agent amplasare (1) | Central × 1 | operator absent |
| sub-61b | 61 | Operare standuri | Șef stand alimentar | Bucătar stand (1) | Operator servire (1) | Stand × 10 | stand fără utilități |
| sub-62a | 62 | Audit operatori | Coordonator igienă | Inspector igienă (1) | Tehnician temperaturi (1) | Central × 1 | abatere de temperatură |
| sub-62b | 62 | Trasabilitate și sesizări | Coordonator calitate produse | Specialist alergeni (1) | Agent trasabilitate (1) | Central × 1 | produs suspect |
| sub-63a | 63 | Zone publice | Șef echipă curățenie public | Agent curățenie teren (3) | Operator utilaj curățenie (1) | Sector × 4 | zonă insalubră |
| sub-63b | 63 | Spații interioare | Șef housekeeping | Agent housekeeping (1) | Agent consumabile (1) | Central × 1 | spațiu nepredat înainte de utilizare |
| sub-64a | 64 | Blocuri sanitare | Șef bloc sanitar | Agent igienizare (1) | Agent consumabile sanitare (1) | Bloc sanitar × 8 | bloc indisponibil |
| sub-64b | 64 | Service sanitar | Coordonator service sanitar | Operator vidanjare (1) | Tehnician cabine (1) | Central × 1 | rezervor aproape de limita de serviciu |
| sub-65a | 65 | Colectare și sortare | Șef salubritate | Agent colectare (1) | Operator sortare (1) | Central × 1 | capacitate de stocare depășită |
| sub-65b | 65 | Returnare și impact | Coordonator economie circulară | Operator pahare (1) | Analist mediu (1) | Central × 1 | ridicare întârziată |
| sub-66a | 66 | Prospectare | Șef vânzări sponsori | Business developer (1) | Analist inventar drepturi (1) | Central × 1 | exclusivitate conflictuală |
| sub-66b | 66 | Negociere | Director conturi strategice | Account executive (1) | Specialist propuneri (1) | Central × 1 | beneficiu promis fără capacitate |
| sub-67a | 67 | Livrare parteneriate | Account Director | Brand account manager (1) | Account assistant (1) | Central × 1 | beneficiu în întârziere |
| sub-67b | 67 | Raportare parteneri | Coordonator raportare sponsori | Analist parteneriate (1) | Documentarist activări (1) | Central × 1 | livrabil contestat |
| sub-68a | 68 | Producție standuri | Producător activări | Coordonator montaj stand (1) | Tehnician activare (1) | Central × 1 | stand nepregătit |
| sub-68b | 68 | Execuție promoțională | Șef activare | Brand ambassador (1) | Responsabil sampling (1) | Central × 1 | coadă care afectează circulația |
| sub-69a | 69 | Vânzări corporate | Manager vânzări corporate | Agent pachete VIP (1) | Administrator rezervări (1) | Central × 1 | rezervări suprapuse |
| sub-69b | 69 | Servicii lounge | Lounge Manager | Gazdă VIP (1) | Ospătar lounge (1) | Central × 1 | serviciu premium indisponibil |
| sub-70a | 70 | Produs și stoc | Manager produs merch | Designer merch (1) | Gestionar merch (1) | Central × 1 | stoc insuficient |
| sub-70b | 70 | Magazine și merch artiști | Șef magazin merch | Vânzător merch (1) | Agent merch artiști (1) | Magazin × 3 | diferență la inventar |
| sub-71a | 71 | Concesiuni retail | Coordonator concesiuni | Agent expozanți (1) | Administrator loturi (1) | Central × 1 | lot incompatibil cu contractul |
| sub-71b | 71 | Operare târg | Șef sector retail | Agent suport expozanți (1) | Inspector standuri (1) | Central × 1 | stand depășește zona |
| sub-72a | 72 | Brand și design | Director de creație | Designer grafic (1) | Copywriter (1) | Central × 1 | material contrar identității aprobate |
| sub-72b | 72 | Campanii | Manager campanii | Media planner (1) | Traffic manager (1) | Central × 1 | lansare fără aprobare |
| sub-73a | 73 | Achiziție digitală | Performance Lead | Specialist paid media (1) | Analist conversie (1) | Central × 1 | cost peste ținta aprobată |
| sub-73b | 73 | Retenție | CRM Lead | Specialist e-mail (1) | Operator CRM (1) | Central × 1 | segmentare incorectă |
| sub-74a | 74 | Canale proprii | Social Media Lead | Editor social (1) | Community manager (1) | Central × 1 | informație falsă cu impact |
| sub-74b | 74 | Creatori | Creator Partnerships Lead | Agent creatori (1) | Editor conținut live (1) | Central × 1 | material fără drepturi |
| sub-75a | 75 | Presă | Press Office Lead | Ofițer presă (1) | Coordonator interviuri (1) | Central × 1 | solicitare sensibilă |
| sub-75b | 75 | Informare publică | Purtător de cuvânt | Redactor comunicări (1) | Ofițer informare locală (1) | Central × 1 | incident cu impact public |
| sub-76a | 76 | Captură și regie | Regizor transmisie | Operator cameră (1) | Fotograf oficial (1) | Central × 1 | restricție de filmare |
| sub-76b | 76 | Postproducție și arhivă | Postproduction Supervisor | Editor video (1) | Administrator media (1) | Central × 1 | material lipsă sau corupt |
| sub-77a | 77 | Recrutare | Manager recrutare | Recruiter (1) | Agent onboarding (1) | Central × 1 | post critic vacant |
| sub-77b | 77 | Administrare personal | Manager administrare HR | Inspector resurse umane (1) | Specialist salarizare (1) | Central × 1 | pontaj contestat |
| sub-78a | 78 | Planificare ture | Șef planificare personal | Planificator ture (1) | Operator check-in staff (1) | Central × 1 | post fără acoperire |
| sub-78b | 78 | Voluntariat | Coordonator voluntari | Căpitan voluntari (1) | Voluntar informare (1) | Central × 1 | voluntar lipsă sau sarcină în afara instruirii |
| sub-79a | 79 | Mese și odihnă | Manager cantină crew | Bucătar crew (1) | Agent servire crew (1) | Central × 1 | echipă fără acces la masă |
| sub-79b | 79 | Dotări și mobilitate crew | Coordonator servicii crew | Agent uniforme (1) | Dispecer transport crew (1) | Central × 1 | tură de noapte fără transport |
| sub-80a | 80 | Rețele teren | Inginer-șef rețea | Inginer rețea (1) | Tehnician fibră (1) | Central × 1 | pierdere conectivitate critică |
| sub-80b | 80 | Suport | Service Desk Lead | Agent helpdesk (1) | Tehnician IT teren (1) | Central × 1 | mai multe puncte afectate |
| sub-81a | 81 | Planificare și service | Coordonator rețea radio | Tehnician radio (1) | Programator stații (1) | Central × 1 | zonă fără acoperire |
| sub-81b | 81 | Distribuție stații | Șef magazie radio | Gestionar stații (1) | Tehnician baterii (1) | Central × 1 | tură fără stații funcționale |
| sub-82a | 82 | Terminale comercianți | POS Supervisor | Tehnician POS (1) | Agent suport comercianți (1) | Central × 1 | serie de tranzacții eșuate |
| sub-82b | 82 | Solduri și top-up | Șef punct cashless | Operator top-up (1) | Agent rambursări (1) | Central × 1 | sold neconcordant |
| sub-83a | 83 | Produs digital | Product Lead | Dezvoltator aplicație (1) | Editor aplicație (1) | Central × 1 | informație publicată incorect |
| sub-83b | 83 | Operare și securitate | Responsabil securitate IT | Inginer operare (1) | Analist securitate (1) | Central × 1 | incident digital suspectat |
| sub-84a | 84 | Analiză operațională | BI Lead | Analist BI (1) | Inginer date (1) | Central × 1 | indicator critic fără date |
| sub-84b | 84 | Cercetare și bilanț | Research Lead | Cercetător public (1) | Analist evaluare (1) | Central × 1 | rezultate incompatibile cu sursele |

#### 4.5.4 Rețeta celor 959 de posturi

Din tabelele de mai sus, posturile se obțin astfel (rezultatul este exact cel al documentului: 959 de posturi, 11 directori, 83 de șefi de departament, 276 de șefi de echipă, 588 de posturi de execuție; verifică numerele după generare):

1. `DG` („Director general”, nivel „direcție generală”, departament `dep-01`, direcție `dir-1`, fără echipă, loc `central`, fără șef, „Raportează către” = „Mandatul organizatorului”, responsabilitate „Aprobă bugetul, mandatul directorilor și deciziile care afectează întreaga ediție.”, când raportează „Comitet săptămânal; briefing zilnic în producție și bilanț final.”, escaladează „Decizie care depășește mandatul ediției” către „Organizator / proprietar”).
2. `D2` până la `D12` (nivel „director de direcție”, fără departament și fără echipă, loc `central`, șef `DG`, „Raportează către” „Director general”, responsabilitate „<mandatul direcției>. Decide prioritățile și alocă resursele între departamente.”, când raportează „Săptămânal în pregătire; zilnic și la predarea turei în producție.”, escaladează „Conflict între direcții, termen sau buget depășit” către „Director general”).
3. Pentru fiecare departament, în ordinea codurilor: șeful `F<n>` (nivel „șef de departament”, loc `central`, șef `D<direcția>` sau `DG`; la 01 nu există `F1`, rolul îl are `DG`).
4. Pentru fiecare echipă `a`, apoi `b`, a fiecărui departament, în ordinea codurilor, și pentru fiecare copie `k` de la 1 la „unități”: întâi șeful de echipă cu id `<n><a|b>.<k>` (n = codul fără zero în față; titlul din tabel; loc = `central` dacă repartizarea e „Central”, altfel locul numărul `k` din felul respectiv: la „Scenă” `scena-k`, la „Sector” `sector-k`, la „Poartă” `poarta-k`, „Punct info” `punct-info-k`, „Bar” `bar-k`, „Stand” `stand-k`, „Bloc sanitar” `bloc-sanitar-k`, „Magazin” `magazin-k`; șef = `F<n>`, la departamentul 01 `DG`; „Raportează către” = titlul șefului), apoi `nA` posturi „Post A” cu id `<șef>.1.<i>` (i de la 1 la nA) și `nB` posturi „Post B” cu id `<șef>.2.<i>`; toate posturile de execuție stau la același loc ca șeful lor și răspund șefului lor, cu **o singură excepție**: la echipa „Voluntariat” (78b) postul „Voluntar informare” `78b.1.2.1` răspunde postului `78b.1.1.1` („Căpitan voluntari”). Directorul general și directorii nu au echipă (`subdepartment_id` gol); un șef de departament nu are echipă; toate celelalte posturi au echipa lor.
5. Ordinea posturilor în document (și deci ordinea listelor și indicele folosit pentru titular, înlocuitor, tură): `DG`, `D2` până la `D12`, apoi pentru fiecare departament în ordinea codurilor: `F<n>` (mai puțin la 01), apoi echipa a (copiile în ordine; în fiecare copie: șeful, executanții A, executanții B), apoi echipa b.
6. Textele „Responsabilitate”, „Când raportează”, „Situație de escaladat” și „Cui escaladează” sunt texte de document. Reguli care le acoperă (un constructor poate genera restul, dar acestea sunt cele pe care le verifică testele sau ecranele): „Când raportează” al unui post de echipă este unul dintre 14 texte fixe pe departament (de exemplu pentru scene „La load-in, probă, înainte de set și la predarea scenei.”, pentru curățenie „La deschiderea punctului, în timpul serviciului și la închiderea turei.”, pentru porți „Înainte de deschiderea porților, în vârfurile de flux și la predare.”); „Situația de escaladat” al unui post de echipă este câmpul „Când escaladează” al echipei; „Cui escaladează” al unui șef de echipă este „Destinația funcțională” a echipei (în 136 de cazuri „Șef departament; directorul direcției dacă se depășește mandatul”, în 30 „Event Control dacă incidentul afectează publicul, alte zone sau continuitatea”, în 2 „Coordonator medical pentru decizia clinică; Event Control pentru resurse și impact operațional”), iar al unui executant începe cu „Șef direct; ” urmat de aceeași destinație; „Responsabilitate” al unui șef de echipă este „Repartizează activitatea, verifică rezultatele și predă situația pentru <numele echipei cu litere mici>.”, iar al șefului de departament „Răspunde de <cele două echipe>. Decide resursele și acceptă livrările echipelor.” (de exemplu F63: „Răspunde de zone publice și spații interioare. Decide resursele și acceptă livrările echipelor.”). Un post de execuție are o frază scurtă proprie (de exemplu `63a.1.1.1`: „Curăță aleile și zonele de staționare.”; `30a.1.1.1`: „Pregătește următoarea intrare.”; `7a.1.2.1`: „Ține registrul de semnături.”). Aceste fraze scurte nu sunt testate individual; se pot scrie cu AI, în română corectă și fără linii lungi de pauză.

Câte posturi are fiecare loc: clădirea de comandă 530; fiecare scenă 39 (13 echipe × 3 posturi: la scenă stau echipele 23b „Backstage de scenă”, 29a, 29b, 30a, 30b, 31a, 32a, 32b, 33a, 33b, 35a, 35b, 47b); fiecare sector 12 (04a, 47a cu 4 și 63a cu 5); fiecare poartă 8 (54a și 54b cu câte 4); fiecare bar 5; fiecare stand 3; fiecare bloc sanitar 3; fiecare magazin 3; fiecare punct info 3.

#### 4.5.5 Cele 48 de puncte de lucru

Ordinea în magazie este cea a primei apariții în documentul posturilor (începe cu „Central”). Coordonatele „generic” sunt ale dispunerii „Teren generic” (pătrat de test, fără decor); coordonatele „Beach” sunt ale dispunerii implicite „Beach, Please! · NIBIRU, Costinești” (așezare după harta publică 2026, estimată cu ochiul, cu eroare de cel mult două unități; ediția următoare: 7–11 iulie 2027). Pe dispunerea Beach, numele afișat al clădirii de comandă este „Comandă” (și este la (18; 8)); numele fără mențiune sunt „Bar 2”, „Bloc sanitar 1” etc., egale cu cele din document. Un loc făcut în constructor (o scenă nouă) nu are intrare pe nicio dispunere și rămâne unde a fost pus.

| id | Fel | Nume în document | x generic | z generic | Nume afișat (Beach) | x | z | Detalii (față, mărime, zonă) | Posturi |
|---|---|---|---|---|---|---|---|---|---|
| scena-1 | scena | Scenă 1 | 50 | 12 | Beach, Please! Stage | 24 | 79 | față n; mărime mare | 39 |
| scena-2 | scena | Scenă 2 | 20 | 24 | Essence Stage | 88 | 18 | față sw; mărime medie | 39 |
| scena-3 | scena | Scenă 3 | 80 | 24 | Nibiru Arena | 55 | 81 | față n; mărime mare | 39 |
| scena-4 | scena | Scenă 4 | 16 | 56 | The Fool Stand-up Comedy | 74 | 60 | față w; mărime acoperita | 39 |
| scena-5 | scena | Scenă 5 | 84 | 56 | Eclipse Music Spot | 59 | 33 | față s; mărime platforma | 39 |
| scena-6 | scena | Scenă 6 | 50 | 46 | The Bus | 30 | 40 | față s; mărime platforma | 39 |
| sector-1 | sector | Sector 1 | 28 | 30 | Zona Beach, Please! Stage | 24 | 68 | zonă x 4 până la 40, z 55 până la 92 | 12 |
| sector-2 | sector | Sector 2 | 72 | 30 | Zona Nibiru Arena | 54 | 72 | zonă x 40 până la 68, z 58 până la 92 | 12 |
| sector-3 | sector | Sector 3 | 28 | 68 | Centru și Food Corner | 54 | 36 | zonă x 34 până la 72, z 10 până la 56 | 12 |
| sector-4 | sector | Sector 4 | 72 | 68 | Zona Essence și est | 82 | 32 | zonă x 72 până la 96, z 8 până la 58 | 12 |
| poarta-1 | poarta | Poartă 1 | 50 | 97 | Intrarea de nord-vest | 2 | 1 | - | 8 |
| poarta-2 | poarta | Poartă 2 | 22 | 95 | Fast Lane nord-vest | 7 | 5 | - | 8 |
| poarta-3 | poarta | Poartă 3 | 78 | 95 | Intrarea de sud-est | 96 | 93 | - | 8 |
| poarta-4 | poarta | Poartă 4 | 97 | 40 | Fast Lane sud-est | 91 | 90 | - | 8 |
| bar-1 | bar | Bar 1 | 37 | 27 | Bar VIP | 14 | 55 | - | 5 |
| bar-2 | bar | Bar 2 | 63 | 27 | Bar 2 | 36 | 40 | - | 5 |
| bar-3 | bar | Bar 3 | 30 | 43 | Bar 3 | 48 | 72 | - | 5 |
| bar-4 | bar | Bar 4 | 70 | 43 | Bar 4 | 64 | 77 | - | 5 |
| bar-5 | bar | Bar 5 | 36 | 60 | Bar 5 | 39 | 13 | - | 5 |
| bar-6 | bar | Bar 6 | 64 | 60 | Bar 6 | 72 | 15 | - | 5 |
| bar-7 | bar | Bar 7 | 12 | 40 | Bar 7 | 89 | 39 | - | 5 |
| bar-8 | bar | Bar 8 | 88 | 40 | Coffee / Bar | 47 | 44 | - | 5 |
| stand-1 | stand | Stand 1 | 42 | 76 | Food Corner 1 | 52 | 24 | - | 3 |
| stand-2 | stand | Stand 2 | 46 | 76 | Food Corner 2 | 56 | 24 | - | 3 |
| stand-3 | stand | Stand 3 | 50 | 76 | Food Corner 3 | 60 | 24 | - | 3 |
| stand-4 | stand | Stand 4 | 54 | 76 | Food Corner 4 | 64 | 24 | - | 3 |
| stand-5 | stand | Stand 5 | 58 | 76 | Food Corner 5 | 68 | 24 | - | 3 |
| stand-6 | stand | Stand 6 | 42 | 80 | Food Corner 6 | 52 | 29 | - | 3 |
| stand-7 | stand | Stand 7 | 46 | 80 | Food Corner 7 | 56 | 29 | - | 3 |
| stand-8 | stand | Stand 8 | 50 | 80 | Food Corner 8 | 60 | 29 | - | 3 |
| stand-9 | stand | Stand 9 | 54 | 80 | Food Corner 9 | 64 | 29 | - | 3 |
| stand-10 | stand | Stand 10 | 58 | 80 | Food Corner 10 | 68 | 29 | - | 3 |
| bloc-sanitar-1 | bloc_sanitar | Bloc sanitar 1 | 6 | 32 | Bloc sanitar 1 | 5 | 20 | - | 3 |
| bloc-sanitar-2 | bloc_sanitar | Bloc sanitar 2 | 94 | 30 | Bloc sanitar 2 | 73 | 12 | - | 3 |
| bloc-sanitar-3 | bloc_sanitar | Bloc sanitar 3 | 6 | 70 | Bloc sanitar 3 | 4 | 56 | - | 3 |
| bloc-sanitar-4 | bloc_sanitar | Bloc sanitar 4 | 94 | 70 | Bloc sanitar 4 | 66 | 72 | - | 3 |
| bloc-sanitar-5 | bloc_sanitar | Bloc sanitar 5 | 34 | 8 | Bloc sanitar 5 | 30 | 50 | - | 3 |
| bloc-sanitar-6 | bloc_sanitar | Bloc sanitar 6 | 66 | 8 | Bloc sanitar 6 | 86 | 40 | - | 3 |
| bloc-sanitar-7 | bloc_sanitar | Bloc sanitar 7 | 36 | 90 | Bloc sanitar 7 | 48 | 90 | - | 3 |
| bloc-sanitar-8 | bloc_sanitar | Bloc sanitar 8 | 64 | 90 | Bloc sanitar 8 | 90 | 70 | - | 3 |
| magazin-1 | magazin | Magazin 1 | 44 | 66 | Fashion Street 1 | 27 | 29 | - | 3 |
| magazin-2 | magazin | Magazin 2 | 50 | 66 | Fashion Street 2 | 32 | 29 | - | 3 |
| magazin-3 | magazin | Magazin 3 | 56 | 66 | Nibiru Merch Store | 58 | 75 | - | 3 |
| punct-info-1 | punct_info | Punct info 1 | 50 | 90 | Info | 93 | 53 | - | 3 |
| punct-info-2 | punct_info | Punct info 2 | 26 | 86 | Check-in și bilete | 92 | 97 | - | 3 |
| punct-info-3 | punct_info | Punct info 3 | 74 | 86 | Info sud | 50 | 62 | - | 3 |
| punct-info-4 | punct_info | Punct info 4 | 50 | 56 | Info est | 70 | 52 | - | 3 |
| central | central | Central | 90 | 90 | Comandă | 18 | 8 | - | 530 |

Subtitlurile celor două dispuneri: „Beach, Please! · NIBIRU, Costinești” cu „așezare după harta publică 2026 · ediția următoare: 7–11 iulie 2027”, și „Teren generic” cu „pătrat de test, fără decor”.

Reguli ale dispunerii (verificate de teste): toate pozițiile sunt între 0 și 100; două puncte nu stau la mai puțin de 2 unități unul de altul; centrul fiecărui sector este în interiorul zonei lui, iar zona conține cel puțin o scenă sau un stand; scenele au mărimile: două mari (scena-1, scena-3), una medie (scena-2), una acoperită (scena-4), două platforme (scena-5, scena-6); scena-1 și scena-3 privesc spre n, scena-2 spre sw, scena-4 spre w, scena-5 și scena-6 spre s.

#### 4.5.6 Decorul dispunerii Beach (65 de elemente)

Pe harta plată se desenează doar o parte (3.8); restul este folosit de harta 3D, de zonele din 4.5.7 și de aleile pe care merg oamenii (rețeaua de alei = elementele de fel `alley`). Nimic din decor nu este punct de lucru (niciun id de aici nu este id de loc). Liniile se dau ca puncte (x; z); „lățime” este grosimea liniei sau raza unui sens giratoriu; zonele sunt dreptunghiuri date prin colțurile lor.

| id | Fel | Etichetă | Geometrie |
|---|---|---|---|
| sea | sea | Marea Neagră | zonă x 104 până la 150, z -30 până la 110 |
| beach | beach | Plaja | zonă x 100 până la 104, z -30 până la 110 |
| boat-1 | boat | - | punct (107; 85) |
| boat-2 | boat | - | punct (111; 88) |
| dn39 | road | DN 39 | linie: (-74,5; -30) → (-74,5; 110); lățime 5 |
| acces | road | - | linie: (-72; 8) → (-5; 8) → (2; 3); lățime 2,2 |
| cale-ferata | railway | Calea ferată Costinești–Constanța | linie: (-3,7; -30) → (-3,7; 110); lățime 3,5 |
| trecere | crossing | - | punct (-4; 7) |
| gara | station | Gara Costinești | zonă x -12 până la -6, z 96 până la 104 |
| parcare-mare | parking | Parcare | zonă x -70 până la -12, z -26 până la -13; 3 rânduri |
| parcare-mica | parking | Parcare mică | zonă x -70 până la -52, z -8 până la 4; 2 rânduri |
| heliport | heliport | Heliport | punct (-38; -4); rază 4 |
| autobuze | bus_stop | Stația de autocare | zonă x -24 până la -14, z -9 până la -1 |
| drop-off | dropoff | Drop-off | zonă x -28 până la -22, z 2 până la 6 |
| camping | camping | Camping | zonă x 7 până la 50, z -26 până la -5; 6 rânduri |
| emil-costinescu | road | Str. Emil Costinescu | linie: (99; 47) → (99; 70); lățime 1,6 |
| henri-coanda | road | Str. Henri Coandă | linie: (60; 103) → (90; 103); lățime 2,4 |
| costinesti | town | Costinești | punct (75; 109) |
| corturi-nv | tent | Control | zonă x 10,5 până la 13,5, z 3 până la 10 |
| corturi-se | tent | Control | zonă x 84 până la 88, z 83 până la 87 |
| bilete | booth | Bilete | zonă x 90 până la 95, z 95 până la 99 |
| promenada-nord | alley | - | linie: (25; 14) → (72; 14); lățime 2,4 |
| pe-jos-gara | alley | - | linie: (-8; 100) → (-1,2; 97) → (-1,2; 12) → (2; 1); lățime 1,6 |
| pe-jos-henri | alley | - | linie: (88; 103) → (93; 99) → (96; 93); lățime 1,6 |
| aleea-vest | alley | - | linie: (2; 1) → (14; 20) → (21; 34) → (24; 57); lățime 2,4 |
| aleea-mediana | alley | - | linie: (10; 39) → (45; 39); lățime 2,2 |
| aleea-sud | alley | - | linie: (45; 62) → (86; 62); lățime 2,4 |
| promenada-est | alley | - | linie: (86; 30) → (86; 70) → (96; 93); lățime 2,4 |
| diagonala-1 | alley | - | linie: (24; 57) → (45; 62); lățime 2 |
| diagonala-2 | alley | - | linie: (24; 57) → (36; 45); lățime 2 |
| sens-1 | roundabout | - | punct (21; 34); rază 3 |
| sens-2 | roundabout | - | punct (24; 57); rază 3 |
| sens-3 | roundabout | - | punct (47; 38); rază 3 |
| sens-4 | roundabout | - | punct (64; 52); rază 3 |
| amusement | amusement | Amusement Park | zonă x 22 până la 35, z 3 până la 13 |
| hype | hype | Hype Play | zonă x 69 până la 82, z 67 până la 91 |
| dinner | dome | Dinner in the Sky | punct (16; 30); rază 2 |
| ferris | ferris | Roata | punct (26; 32) |
| lidl-tower | tower | Lidl Tower | punct (45; 52) |
| cablu-turn | cable | - | linie: (45; 52) → (34; 37); lățime 0,3 |
| cablu-ne | cable | - | linie: (79; 15) → (94; 53); lățime 0,3 |
| nibiru-teatru | dome | Nibiru Space Theatre | punct (70; 44); rază 6 |
| dom-1 | dome | - | punct (54; 48); rază 3 |
| dom-2 | dome | - | punct (62; 47); rază 3 |
| dom-se | dome | - | punct (87; 90); rază 4 |
| baschet | court | Baschet | zonă x 39 până la 43, z 25 până la 29 |
| padel | court | Padel | zonă x 45 până la 49, z 26 până la 30 |
| roller | court | Roller Rink | zonă x 9 până la 15, z 37 până la 43 |
| mitroi | dome | Domeniile Mitroi | punct (38; 13); rază 2 |
| spital | hospital | Spital de campanie | zonă x 2,5 până la 9, z 31 până la 42 |
| vip-vest | vip | Zona VIP | zonă x 3,5 până la 13, z 45 până la 70 |
| vip-nibiru-1 | vip | VIP | punct (46; 78); rază 2 |
| vip-nibiru-2 | vip | VIP | punct (64; 76); rază 2 |
| lidl | shop | Magazin Lidl | zonă x 94 până la 101, z 25 până la 33 |
| medical-1 | medical | Medical | punct (82; 12) |
| medical-2 | medical | Medical | punct (93; 72) |
| medical-3 | medical | Medical | punct (93; 86) |
| medical-4 | medical | Medical | punct (47; 58) |
| topup-1 | topup | Top-up | punct (16; 4) |
| topup-2 | topup | Top-up | punct (73; 17) |
| topup-3 | topup | Top-up | punct (48; 59) |
| topup-4 | topup | Top-up | punct (88; 67) |
| topup-5 | topup | Top-up | punct (92; 36) |
| atm-1 | atm | ATM | punct (25; 12) |
| atm-2 | atm | ATM | punct (89; 75) |

#### 4.5.7 Zonele terenului și gardurile

Zonele (în ordinea în care apar în date): perimetrul, cele patru sectoare (sortate după id), cele două zone de mâncare, apoi zonele din decor. `inside` este adevărat dacă toate punctele zonei sunt între 0 și 100. Zonele de mai jos sunt pe dispunerea Beach; pe cea generică există doar perimetrul și sectoarele care au zonă (adică niciunul, fiindcă zonele sectoarelor sunt doar pe Beach).

| id | Nume | Tip | Contur (colțuri) | În incintă | Fapte publice |
|---|---|---|---|---|---|
| `zona:perimetru` | Perimetrul festivalului | Perimetru | (0; 0) (100; 0) (100; 100) (0; 100) | da | „Suprafață: aprox. 21 hectare” (sursa „presă, 2026 (anunțat public)”); „Public anunțat pe zi: aprox. 150.000 (anunțat de organizatori)” (sursa „TVR Info și Rador, iulie 2026; o altă sursă spune 30.000 până la 80.000”) |
| `sector-1` | Zona Beach, Please! Stage | Sector | (4; 55) (40; 55) (40; 92) (4; 92) | da | nimic |
| `sector-2` | Zona Nibiru Arena | Sector | (40; 58) (68; 58) (68; 92) (40; 92) | da | nimic |
| `sector-3` | Centru și Food Corner | Sector | (34; 10) (72; 10) (72; 56) (34; 56) | da | nimic |
| `sector-4` | Zona Essence și est | Sector | (72; 8) (96; 8) (96; 58) (72; 58) | da | nimic |
| `zona:food-nord` | Food Corner nord | Zonă de mâncare | (42; 9,5) (71; 9,5) (71; 15) (42; 15) | da | nimic |
| `zona:food-centru` | Food Corner centru | Zonă de mâncare | (50; 21) (71; 21) (71; 32) (50; 32) | da | nimic |
| `zona:vip-vest` | Zona VIP vest | Zonă VIP | (3,5; 45) (13; 45) (13; 70) (3,5; 70) | da | nimic |
| `zona:hype-play` | Hype Play | Zonă de joacă | (69; 67) (82; 67) (82; 91) (69; 91) | da | nimic |
| `zona:amusement` | Amusement Park | Parc de distracții | (22; 3) (35; 3) (35; 13) (22; 13) | da | nimic |
| `zona:spital` | Spital de campanie | Spital de campanie | (2,5; 31) (9; 31) (9; 42) (2,5; 42) | da | nimic |
| `zona:camping` | Camping | Camping | (7; -26) (50; -26) (50; -5) (7; -5) | nu | „Operator: LUN.R CAMP”; „Distanța până la festival: la 200 m de punctul de acces în festival”; „Parcelă pentru cort propriu: 3×3 m”; „Loc pentru campervan: 4×8 m, cel mult 4 pasageri”; „Tipuri de cazare: cort pre-montat (2 pers.), glamping (2 sau 4 pers.), Squad Cabin (4), container (2 sau 4), Premium Studio (2), Tiny House (2 până la 4), container extensibil (4 până la 6)”; „Capacitate: nepublicată” (sursa „organizatorii nu au anunțat-o”); toate cu sursa „pagina publică de camping a organizatorilor”, mai puțin capacitatea |
| `zona:parcare-mare` | Parcare mare | Parcare | (-70; -26) (-12; -26) (-12; -13) (-70; -13) | nu | „Ce spune ghidul: parcare păzită, zone de parcare și zone de lăsare a pasagerilor (drop-off)” (sursa „ghidul organizatorilor”); „Capacitate: nepublicată” |
| `zona:parcare-mica` | Parcare mică | Parcare | (-70; -8) (-52; -8) (-52; 4) (-70; 4) | nu | la fel |
| `zona:autobuze` | Stația de autocare | Stație de autocare | (-24; -9) (-14; -9) (-14; -1) (-24; -1) | nu | „Autobuze shuttle: peste 100 de autobuze” (sursa „site-ul oficial”); „Capacitate: nepublicată” |
| `zona:drop-off` | Drop-off | Drop-off | (-28; 2) (-22; 2) (-22; 6) (-28; 6) | nu | „Ce spune ghidul…” și „Capacitate: nepublicată” |
| `zona:heliport` | Heliport | Heliport | octogon cu raza 4 în jurul punctului (-38; -4): (-34; -4) (-35,17; -1,17) (-38; 0) (-40,83; -1,17) (-42; -4) (-40,83; -6,83) (-38; -8) (-35,17; -6,83) | nu | „Capacitate: nepublicată” |

Formula octogonului: pentru i de la 0 la 7, punctul (x + r·cos(i·45°); z + r·sin(i·45°)). Zonele nu includ drumuri, calea ferată, gara, străzile, plaja și marea. Tipul unei zone-sector este „Sector”. Un loc „stă într-o zonă” dacă punctul lui e în interiorul conturului; sectorul stă în zona lui proprie plus toate locurile (în afară de sectoare) din contur.

**Garduri** (doar pe Beach; 287 de segmente: 126 „main” și 161 „light”): fiecare latură a unui contur se taie în bucăți de aproximativ 3 unități (numărul de bucăți = lungimea rotunjită la întreg după împărțire la 3, cel puțin 1); o bucată al cărei mijloc e la mai puțin de 5 unități de o intrare nu se desenează (deschidere). Intrările sunt (2; 1) și (96; 93). Se desenează: perimetrul (tone main, cu deschiderile la cele două intrări), conturul zonelor `vip-vest`, `spital`, `camping`, `parcare-mare`, `parcare-mica` (tone light, fără deschideri) și, în spatele celor patru scene ale programului (scena-1 până la scena-4), câte o linie (tone light). Linia din spatele unei scene: jumătatea lățimii = mare 9, medie 6, acoperită 5, platformă 3; direcția „în spate” este opusul fețului (n → (0; 1), s → (0; -1), e → (-1; 0), w → (1; 0), sw → (0,57; -0,82)); centrul liniei = (x + bx·(0,6·jumătate + 2); z + bz·(0,6·jumătate + 2)); linia merge pe perpendiculara pe „în spate” (px = -bz, pz = bx) de la centru - jumătate·p până la centru + jumătate·p. O scenă fără față sau fără mărime nu primește gard. Pe dispunerea generică nu există garduri.

#### 4.5.8 Cele opt proceduri live

Textele documentului (coloanele: situație, cine observă, primul responsabil, cu cine coordonează, cine decide în simulare, ce se consemnează):

| id | Situație | Cine observă | Primul responsabil | Cu cine coordonează | Cine decide în simulare | Ce se consemnează |
|---|---|---|---|---|---|---|
| proc-1 | Headliner întârziat | Artist liaison | Manager backstage | Booking, Stage Manager, Event Control, comunicare | Director artistic pentru program, director general dacă se schimbă angajamentele ediției | Orar confirmat, acord agent, versiune publicată |
| proc-2 | Poarta pierde conexiunea | Operator scanner | Șef poartă | IT, ticketing, crowd management, Event Control | Manager porți aplică alternativa prevăzută în plan; Event Control coordonează impactul între porți | Interval, porți afectate, validări de reconciliat |
| proc-3 | Întrerupere de spectacol | Orice membru al echipei | Event Control și Stage Manager prin canalul convenit | Siguranță, producție, artist, comunicare | Titularul desemnat în procedura de oprire a ediției; Stage Manager transmite decizia scenei | Ora, decident, confirmări și condiții de reluare |
| proc-4 | Solicitare medicală | Participant sau membru al personalului | Dispecer medical conform circuitului local | Coordonator medical; Event Control pentru acces și resurse | Personalul medical competent pentru conduita clinică | Evidență clinică separată; impact operațional minimal în jurnal |
| proc-5 | Grup sanitar indisponibil | Agent igienizare | Șef bloc sanitar | Service sanitar, manager zonă, Guest Services | Manager facilități sanitare decide intervenția și comunică disponibilitatea | Bloc afectat, alternativă accesibilă, ora redeschiderii |
| proc-6 | Sponsor solicită livrabil suplimentar | Brand account manager | Account Director | Producție activări, juridic, controlling | Director comercial în limitele mandatului; financiar aprobă impactul bugetar | Cost, aprobare, anexă și termen |
| proc-7 | Factură contestată | Contabil furnizori | Șef contabilitate furnizori | Achiziții, recepții, contract owner | Responsabilul de recepție confirmă prestația; financiarul aprobă plata conform mandatului | Comandă, dovadă recepție, diferență, soluție |
| proc-8 | Incident cu date personale | Agent suport sau analist securitate | Responsabil securitate IT și manager confidențialitate | Juridic, furnizor implicat, conducere | Responsabilii desemnați aplică procedura de incident și evaluează obligațiile | Cronologie, sisteme afectate, acces restrâns la dosar |

**Distribuția** fiecărei proceduri (posturile care o joacă, după titlu, locul unde se petrece și ce scrie). „Aici” înseamnă postul cu titlul respectiv de la locul procedurii; fără „aici”, postul cu titlul respectiv de la clădirea de comandă (sau, dacă nu există acolo, primul din document).

| Proc. | Loc | Observă | Primul responsabil | Coordonează cu | Decid | Varianta aleasă |
|---|---|---|---|---|---|---|
| proc-1 | scena-1 | Artist liaison | Manager backstage | Director booking; Stage Manager (aici); Manager Event Control; Director comunicare | Director artistic; Director general | 1 |
| proc-2 | poarta-2 | Operator scanner (aici) | Șef poartă (aici) | Manager infrastructură IT; Ticketing Manager; Crowd Safety Manager; Manager Event Control | Gate Operations Manager | 1 |
| proc-3 | scena-3 | Operator cue sheets (aici) | Stage Manager (aici) | Manager Event Control; Manager producție scene; Artist Liaison Lead; Director comunicare | Director siguranță | 2 |
| proc-4 | sector-2 | Agent curățenie teren (aici) | Dispecer medical | Coordonator medical mobil; Manager Event Control | Director medical | 1 |
| proc-5 | bloc-sanitar-5 | Agent igienizare (aici) | Șef bloc sanitar (aici) | Coordonator service sanitar; Guest Services Manager; Director operațiuni teren | Manager facilități sanitare | 1 |
| proc-6 | central | Brand account manager | Account Director | Brand Production Manager; Director juridic; Controller principal | Director comercial | 1 |
| proc-7 | central | Contabil furnizori | Șef contabilitate furnizori | Manager achiziții; Coordonator recepții; Manager contractori | Director financiar | 2 |
| proc-8 | central | Analist securitate | Responsabil securitate IT | Director juridic; Manager confidențialitate; Director general | Manager confidențialitate | 1 |

Primul decident din listă este cel care hotărăște în rularea automată. Pentru ca distribuția să se rezolve, structura trebuie să conțină posturile cu aceste titluri exacte (cele care nu sunt în tabelele 4.5.2 și 4.5.3 se adaugă ca posturi de execuție sau titluri de echipă la departamentele potrivite; testul cere ca toate cele opt distribuții să se rezolve și ca fiecare să aibă cel puțin 2 posturi de coordonare). Cele opt scenarii ale modulului 37 și testele lor se bazează pe ele.

**Opțiunile, motivul, sarcinile și „ce s-a schimbat”** ale fiecărei proceduri (indicele variantei alese este cel din coloana de mai sus, numărat de la 1):

| Proc. | Variante („etichetă”: consecință) | De ce (motivul hotărârii) | Sarcini | Ce s-a schimbat |
|---|---|---|---|---|
| proc-1 | 1 „Mută concertul și anunță publicul”: Programul se mută, iar autocarele și sarcinile se mută odată cu el. 2 „Scurtează setul și păstrează ora de final”: Ora de final rămâne, setul e mai scurt, iar agentul artistului trebuie să accepte. 3 „Păstrează programul și așteaptă confirmarea”: Nimic nu se schimbă până ajunge artistul. | Programul rămâne corect pentru public și pentru echipe, iar angajamentele ediției nu se schimbă. | Confirmă noua oră cu agentul artistului; Publică versiunea nouă a programului | Orarul confirmat și versiunea publicată a programului. |
| proc-2 | 1 „Treci la alternativa din plan, scanare locală”: Intrarea merge mai departe, iar validările se reconciliază după reluarea conexiunii. 2 „Redirecționează publicul către alte porți”: Coada se mută la porțile vecine, iar Event Control urmărește aglomerația. | Alternativa din plan păstrează fluxul public fără să încarce celelalte porți. | Notează intervalul fără conexiune; Reconciliază validările după reluarea conexiunii | Intervalul, porțile afectate și validările de reconciliat. |
| proc-3 | 1 „Oprește spectacolul acum”: Scena se golește pe cale controlată, iar reluarea cere o decizie nouă. 2 „Pauză scurtă, cu publicul anunțat”: Spectacolul se reia numai după confirmarea siguranței. | O pauză scurtă dă timp verificării fără să mute publicul din loc. | Transmite decizia scenei prin Stage Manager; Anunță publicul și artistul | Ora, decidentul, confirmările și condițiile de reluare. |
| proc-4 | 1 „Trimite echipa medicală mobilă”: Echipa ajunge la sector, iar Event Control deschide drumul de acces. 2 „Îndrumă persoana spre postul medical”: Persoana e însoțită până la postul medical cel mai apropiat. | Conduita clinică o stabilește personalul medical, iar echipa mobilă ajunge cea mai repede. | Deschide accesul echipei medicale; Notează impactul operațional fără date clinice | Evidența clinică rămâne separată; în jurnal doar impactul operațional. |
| proc-5 | 1 „Cheamă service-ul sanitar și indică blocul vecin”: Publicul e îndrumat spre alternativa accesibilă cât durează intervenția. 2 „Închide blocul până la remediere”: Blocul nu mai primește public, iar Guest Services anunță alternativa. | Publicul are o alternativă accesibilă, iar intervenția începe imediat. | Cheamă service-ul sanitar; Anunță alternativa accesibilă | Blocul afectat, alternativa accesibilă și ora redeschiderii. |
| proc-6 | 1 „Acceptă livrabilul, cu anexă la contract”: Costul intră în buget, iar financiarul aprobă impactul. 2 „Refuză livrabilul suplimentar”: Contractul rămâne neschimbat, iar sponsorul primește o ofertă pentru ediția viitoare. | Cererea se încadrează în mandatul comercial, cu impactul bugetar aprobat separat. | Pregătește anexa la contract; Cere aprobarea financiară a costului | Costul, aprobarea, anexa și termenul. |
| proc-7 | 1 „Plătește partea necontestată”: Diferența rămâne în discuție până la confirmarea recepției. 2 „Oprește plata până se confirmă recepția”: Nimic nu se plătește până când responsabilul de recepție confirmă prestația. | Plata se aprobă numai pe baza dovezii de recepție. | Cere dovada de recepție; Notează diferența contestată | Comanda, dovada de recepție, diferența și soluția. |
| proc-8 | 1 „Aplică procedura de incident și restrânge accesul”: Dosarul are acces restrâns, iar obligațiile de notificare se evaluează. 2 „Monitorizează și revino cu o evaluare”: Nu se schimbă nimic până la evaluare, cu risc ca termenele să se strângă. | Procedura de incident cere acces restrâns la dosar de la început. | Restrânge accesul la dosar; Evaluează obligațiile de notificare | Cronologia, sistemele afectate și accesul restrâns la dosar. |

#### 4.5.9 Cele cinci șabloane

| id | Nume (RO / EN) | Descriere (RO / EN) | Reguli | Mărime rezultată (direcții / departamente / echipe / posturi / locuri) |
|---|---|---|---|---|
| festival-100k | Festival 100k+ / Festival 100k+ | „Organigrama de acum, fără nicio reducere: 12 direcții, toate departamentele, șase scene.” / „The org chart as it is now, with nothing cut: 12 divisions, every department, six stages.” | niciuna | 12 / 84 / 168 / 959 / 48 |
| festival-20k | Festival mediu 20k / Mid-size festival 20k | „Trei scene, două sectoare, o treime din baruri și standuri; fără departamentele care există doar la scară mare.” / „Three stages, two sectors, a third of the bars and stands; without the departments that only exist at large scale.” | păstrează: 3 scene, 2 sectoare, 3 porți, 4 baruri, 5 standuri, 4 blocuri sanitare, 2 magazine, 2 puncte info; scoate departamentele din lista de scară; toți executanții | 12 / 71 / 142 / 663 / 26 |
| concert-arena | Concert în arenă / Arena concert | „O scenă, două sectoare, două porți; fără camping, construcții temporare, apă și iluminat de amplasament.” / „One stage, two sectors, two gates; no camping, temporary structures, water or site lighting.” | păstrează: 1 scenă, 2 sectoare, 2 porți, 3 baruri, 3 standuri, 3 blocuri sanitare, 1 magazin, 1 punct info; scoate lista mică; toți executanții | 12 / 67 / 134 / 529 / 17 |
| clasica-amfiteatru | Seară de muzică clasică în amfiteatru / Classical music evening in an amphitheatre | „O scenă, un sector, o poartă; echipe mai mici (doi oameni sub fiecare șef), fără food court, merch și parteneriate comerciale mari.” / „One stage, one sector, one gate; smaller teams (two people under each lead), no food court, merch or large commercial partnerships.” | păstrează: 1 scenă, 1 sector, 1 poartă, 1 bar, 0 standuri, 2 blocuri sanitare, 0 magazine, 1 punct info; scoate lista liniștită; cel mult 1 executant sub fiecare șef de echipă | 11 / 56 / 111 / 291 / 8 |
| conferinta | Conferință / Conference | „O sală principală, o poartă, două puncte de informare; fără partea artistică, baruri, scenografie și camping.” / „One main hall, one gate, two information points; no artistic side, bars, set design or camping.” | păstrează: 1 scenă, 1 sector, 1 poartă, 0 baruri, 2 standuri, 2 blocuri sanitare, 0 magazine, 2 puncte info; scoate lista de conferință; cel mult 1 executant | 11 / 42 / 84 / 225 / 10 |

Listele de departamente scoase (coduri): lista de scară = 03, 06, 09, 19, 24, 25, 36, 59, 71, 73, 79, 83, 84; lista mică = lista de scară plus 58, 38, 40, 41; lista liniștită = lista mică plus 04, 55, 62, 66, 67, 68, 69, 70, 75, 76, 82; lista de conferință = 20, 21, 22, 23, 24, 25, 26, 27, 29, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 47, 55, 58, 60, 62, 64, 65, 68, 69, 70, 71, 72, 73, 74, 76, 82, 83, 84, 03, 06, 09, 19.

**Cum se reduce o structură** (în această ordine): (1) din fiecare fel de loc se păstrează primele N, după numărul din nume (un fel nenumit păstrează toate; Central nu se numără); (2) un departament din lista de scoase pleacă împreună cu echipele și posturile lui; (3) un post de la un loc scos pleacă; (4) dacă regula „executanți pe echipă” e dată, sub fiecare șef de echipă rămân doar primii N executanți, după id (comparație numerică pe fragmente), cu tot ce atârnă de ei; (5) tot ce răspundea unui post scos pleacă, repetat până nu mai pleacă nimic; (6) o echipă care nu e „Central” și n-a mai rămas cu nimeni dispare, iar una care rămâne are acum atâtea unități câți șefi de echipă are (cel puțin 1); (7) o direcție fără niciun departament pleacă împreună cu directorul ei și cu toate posturile ei (direcția 1 rămâne mereu prin departamentul 01).

#### 4.5.10 Titulari, înlocuitori, angajatori și ture inventate

**Numele**: 40 de prenume și 40 de nume de familie inventate (fără sens real). Al n-lea nume (n de la 0 la 1599) este prenumele cu indicele n mod 40 și numele cu indicele (r + p·7) mod 40, unde p = n mod 40 și r = n împărțit întreg la 40. Se garantează 1600 de nume distincte.

Prenumele, în ordine: Ilinca, Matei, Ecaterina, Rareș, Anamaria, Tudor, Corina, Vlad, Maria, Sorin, Alexia, Cătălin, Teodora, Bogdan, Raluca, Mircea, Daria, Lucian, Oana, Florin, Sânziana, Horia, Irina, Adrian, Larisa, Cosmin, Nicoleta, Răzvan, Elena, Dorian, Georgiana, Silviu, Paula, Nelu, Cristina, Emanuel, Viorica, Costin, Ancuța, Petru.

Numele de familie, în ordine: Pufulescu, Zburdalnic, Gogoșaru, Tărâmescu, Fulgerean, Ciripescu, Pătrunjel, Nostimescu, Răsfățatu, Bâzâitoru, Scânteieru, Mămăligescu, Cătrănescu, Cucurigu, Dăngănel, Fluturescu, Gâlgâitoru, Hățișanu, Izvoraș, Jucăușescu, Lunecuș, Moțăitoru, Nălucescu, Omătescu, Perișor, Răcnitu, Șoptescu, Țârâitoru, Umbrelaru, Vântureanu, Zăpăcescu, Bălăbănel, Clopoțelu, Dumbrăvescu, Fâlfâitoru, Ghiocelu, Harnicescu, Ițișoru, Licuricescu, Mărgeleanu.

**Titularul** postului cu indicele i în documentul posturilor (de la 0): numele numărul (i mod 1600). **Înlocuitorul** (de la șeful de echipă în sus; execuția n-are): numele numărul ((i·7 + 523) mod 1600) (niciodată egal cu titularul). Cu 959 de posturi, toți titularii sunt diferiți.

**Tura**: la clădirea de comandă „birou”; la orice alt loc, pentru al k-lea post al locului (de la 0, în ordinea documentului), tura din rotația A, B, C: A pentru k mod 3 = 0, B pentru 1, C pentru 2 (deci la fiecare loc cele trei ture diferă între ele cu cel mult 1). Ferestrele orare, pe orele UTC ale momentului: A de la 07:00 inclusiv până la 15:00 exclusiv, B de la 15:00 până la 23:00, C de la 23:00 până la 07:00 (peste miezul nopții), birou de la 09:00 până la 18:00.

**Angajatorul**: „Organizator” pentru orice post de la clădirea de comandă. Pentru un post de pe teren, primul furnizor din lista de mai jos care se potrivește (departament, plus rol sau loc când se cere); dacă nu se potrivește niciunul, „Organizator”:

| Furnizor | Departamente | Condiție suplimentară |
|---|---|---|
| Paza Demo Unu SRL | 46, 47 | |
| Paza Demo Nord SRL | 54 | titlul postului conține „scanner”, „șef poartă” sau „redirectare” (fără deosebire de litere) |
| Medic Demo Doi SRL | 49 | |
| Lumini Demo Alfa SRL | 32 | |
| Scena Demo Trei SRL | 29, 31, 33, 34, 35, 36 | |
| Băuturi Demo Eta SRL | 60 | |
| Catering Demo Delta SRL | 61 | doar la standurile 6 până la 10 |
| Gustări Demo Patru SRL | 61 | |
| Curat Demo Cinci SRL | 63 | |
| Sanitar Demo Șase SRL | 64 | |

Toate sunt vădit fictive (conțin „Demo” și se termină în „SRL”). Medicii stau doar la clădirea de comandă, deci „Medic Demo Doi SRL” nu apare la niciun post de pe teren. Un post făcut în constructor primește titular, înlocuitor, angajator și tură din aceleași reguli, cu indicele = numărul de posturi de la momentul adăugării și cu indicele în loc = câte posturi are deja locul.

#### 4.5.11 Posturi și valori pe care le folosesc testele

| Post | Titlu | Șef | Loc | Echipă / departament |
|---|---|---|---|---|
| `DG` | Director general | nimeni | central | `dep-01`, `dir-1` |
| `D2` | Director afaceri juridice și instituționale | `DG` | central | |
| `D4` | Director artistic și relații cu artiștii | `DG` | central | |
| `D5` | Director producție tehnică | `DG` | central | |
| `D9` | Director servicii de amplasament | `DG` | central | |
| `F5` | Manager Event Control | `DG` | central | `dep-05` |
| `F7` | Director juridic | `D2` | central | `dep-07` |
| `F13` | Director financiar | `D3` | central | `dep-13` |
| `F20` | Director artistic | `D4` | central | `dep-20` |
| `F21` | Director booking | `D4` | central | |
| `F23` | Manager backstage | `D4` | central | |
| `F25` | Artist Transport Manager | `D4` | central | |
| `F28` | Director tehnic | `D5` | central | |
| `F30` | Head of Stage Management | `D5` | central | |
| `F31` | Head of Audio | `D5` | central | |
| `F45` | Director siguranță | `D7` | central | |
| `F46` | Manager securitate | `D7` | central | |
| `F47` | Crowd Safety Manager | `D7` | central | |
| `F54` | Gate Operations Manager | `D8` | central | |
| `F56` | Guest Services Manager | `D8` | central | |
| `F60` | Bar Operations Director | `D9` | central | |
| `F63` | Manager curățenie | `D9` | central | `dep-63` |
| `F75` | Director comunicare | `D11` | central | |
| `30a.1` | Stage Manager | `F30` | scena-1 | `sub-30a` „Desfășurare live” |
| `30a.2` | Stage Manager | `F30` | scena-2 | `sub-30a` |
| `30a.1.1.1` | Assistant Stage Manager | `30a.1` | scena-1 | |
| `30b.5` | Show Caller | `F30` | scena-5 | `sub-30b` „Comenzi spectacol” |
| `30b.5.1.1` | Operator cue sheets | `30b.5` | scena-5 | lanț: `30b.5`, `F30`, `D5`, `DG` |
| `23a.1` | Artist Liaison Lead | `F23` | central | `sub-23a` „Relație artist” |
| `23a.1.1.1` | Artist liaison | `23a.1` | central | |
| `54a.1` | Șef poartă | `F54` | poarta-1 | `sub-54a` „Scanare” |
| `54a.1.1.1` | Operator scanner | `54a.1` | poarta-1 | |
| `63a.1.1.1` | Agent curățenie teren | `63a.1` | sector-1 | angajator „Curat Demo Cinci SRL” |
| `31a.1` | Audio Crew Chief | `F31` | scena-1 | |
| `31a.1.1.1` | Inginer FOH | `31a.1` | scena-1 | |

Valori verificate de teste: departamentul `dep-63` are 24 de posturi (23 în echipe și șeful), echipele „Zone publice” și „Spații interioare”, șeful `F63`; scena-2 are 39 de posturi din departamentele 23, 29, 30, 31, 32, 33, 35, 47 (departamentul 29 are 6); un bar are 5 posturi; Central are 530; la ora 12:30 UTC sunt 147 de oameni de tură pe teren, la 03:10 și 23:10 sunt 135, la 08:10, 12:10, 16:10 și 20:10 sunt 147; 16 departamente au oameni pe teren la 12:30; datele hărții la 12:30 au sub 80.000 de caractere JSON.

#### 4.5.12 Momentele de ceas ale testelor

| Constantă | Valoare | Folosit pentru |
|---|---|---|
| ora standard a testelor | 26 noiembrie 2026, 12:00 UTC | decizii, constructor, jurnal |
| prânz | 26 noiembrie 2026, 12:30 UTC | oameni pe teren, harta, panouri (A și birou sunt de tură) |
| noapte | 26 noiembrie 2026, 02:30 UTC și 04:00 UTC | doar tura C este de tură |
| ceasul de festival | 7 și 8 iulie 2027 (ex.: 8 iulie 2027, 21:45 UTC: pe scena-1 cântă „Trupa Nisipul Cântă”; 7 iulie 2027, 10:00 UTC: urmează „Formația Ceasul Verde”) | panoul unei scene |
| 9 iulie 2026, 22:00 UTC | datele hărții pentru testele de zone | |

### 4.6 Forma înregistrărilor scrise

**Decizie propusă** (exemplu, cu intrările din testul de propunere): id `decizie-0001`; what „Reluăm setul după pauză?”; where_work_point_id `scena-1`; proposed_by_post_id `30a.1`; based_on „Raportul Stage Managerului”; options [{label „Mută cu o oră”, consequence „Autocarele pleacă mai târziu.”}, {label „Anulează”, consequence „Fanii aleg altă zi.”}]; decided_by_post_id nimic; chosen nimic; why nimic; informed_post_ids []; tasks []; changed „”; created_at momentul; decided_at nimic; supersedes_id nimic; procedure_id nimic; data_source după sursa curentă a datelor (simulator sau live); sim_run doar dacă o simulare e pornită.

**Decizie luată** (aceeași înregistrare după hotărâre): decided_by_post_id `D5`; chosen „Mută cu o oră”; why „Publicul rămâne în siguranță.”; informed_post_ids [`F5`]; tasks [„Anunță publicul”]; changed „Setul începe cu o oră mai târziu.”; decided_at momentul; data_source rescris cu sursa de la hotărâre; sim_run rămâne cel de la propunere.

**Decizie înlocuitoare**: id nou (următorul), what ca la cea veche (sau cel dat), where ca la cea veche, proposed_by_post_id dat, based_on „Înlocuiește <id vechi>” (sau cel dat), options ca la cea veche (sau cele date), decided_by_post_id dat, chosen, why, informed_post_ids dat, tasks dat, changed dat, created_at = decided_at = momentul, supersedes_id = id vechi, procedure_id ca la cea veche. Cea veche rămâne exact cum era.

**Evenimente de jurnal ale modulului** (tip: subiect: date; „sintetic” adevărat la toate):

| Tip | Subiect | Actor | Date |
|---|---|---|---|
| `decision.proposed` | `decision:<id>` | postul care propune | decision_id, work_point_id, what, post_id, procedure_id |
| `decision.informed` | `decision:<id>` | postul care propune | decision_id, work_point_id, what, informed (câte posturi s-au adăugat) |
| `decision.taken` | `decision:<id>` | postul care hotărăște (la o decizie scrisă de un ecran: persoana de la consolă) | decision_id, work_point_id, what, chosen, post_id, procedure_id; la una înregistrată de un ecran: și source (`incident`, `regula`...) |
| `decision.superseded` | `decision:<id nou>` | postul care hotărăște | decision_id, supersedes_id, work_point_id, what, chosen, post_id |
| `decision.withdrawn` | | | decizia întreagă, scrisă de sfârșitul unei simulări (descrisă în modulul 37) |
| `workpoint.moved` | `workpoint:<id>` | `organizator:demo` | work_point_id, from_x, from_z, x, z |
| `workpoint.renamed` | `workpoint:<id>` | `organizator:demo` | work_point_id, from, to |
| `department.toggled` | `department:<id>` | `organizator:demo` | department_id, enabled |
| `layout.applied` | `layout` | `organizator:demo` | layout, changed (scris doar când s-a schimbat ceva) |
| `procedure.noticed` | `procedure:<id>` | postul care observă | procedure_id, work_point_id, post_id, title „<titlu post> observă: <situația cu prima literă mică>”, detail „<titular> (date de test), la <loc>.” |
| `procedure.recorded` | `procedure:<id>` | postul care a hotărât | procedure_id, work_point_id, decision_id, title „Decizie scrisă: <ce>”, detail „Se consemnează: <ce se consemnează cu prima literă mică>.” |
| `structura.edit` | `structura:<tip operație>` | autorul (`owner`, `organizator`, `post:<id>`) | op, label, patch, by_label |
| `structura.undo`, `structura.redo` | `structura:undo` / `structura:redo` | autorul | target (seq), label („Anulat: …” / „Refăcut: …”), by_label |
| `structura.draft_created` | `draft:<id>` | autorul | draft_id, template, name, by_label |
| `structura.draft_edited` | `draft:<id>` | autorul | draft_id, label, by_label |
| `structura.draft_deleted` | `draft:<id>` | autorul | draft_id, by_label |
| `structura.draft_applied` | `draft:<id>` | autorul | draft_id, draft_name, label, by_label, departments_added, departments_removed, departments_renamed, posts_added, posts_removed, posts_renamed, people_affected |
| `structura.draft_reverted` | `draft:<id>` | autorul | draft_id, draft_name, label, by_label |
| `evenimente.structure_edited` | id eveniment | nimeni | event_id, label, op (rename, delete, add sau undo), code, name, by |

Titlurile acestor evenimente în fluxul live al organizatorului (modulul 02/11): „Decizie propusă”, „Decizie luată”, „Decizie înlocuită”, „Punct mutat pe teren”, „Punct redenumit” (și, când nu există formă proprie, „Sarcină nouă din contract”, „Sarcină actualizată”, „Program mutat”, „Artistul a anunțat organizatorul”, „Hotărâre luată”, „Incident rezolvat”).

## 5. Reguli

### 5.1 Reguli numerotate

**STR-01.** **Cine are voie.** Paginile `/consola/structura`, `/consola/decizii`, `/consola/punct/[id]`, `/consola/post/[id]` și toate operațiile de scriere ale structurii și deciziilor sunt ale organizatorului și ale proprietarului. Orice alt rol trebuie să primească 403 la poartă, 404 din pagină sau refuzul „Rolul tău nu are voie să facă asta.” (cod `NEAUTORIZAT`) din operație, și nu trebuie să schimbe nimic: nici structura, nici registrul, nici jurnalul. Rezolvatorii de citire răspund gol (nu eroare) unui rol fără drept.

**STR-02.** **Datele de pornire sunt exacte.** O stocare nouă trebuie să aibă exact 12 direcții, 84 de departamente, 168 de echipe, 959 de posturi, 48 de puncte de lucru și 8 proceduri. Semănarea este versionată: la o stocare cu versiunea structurii diferită sau lipsă, structura veche (direcții, departamente, echipe, posturi, locuri, proceduri) se șterge și se pune cea nouă; deciziile luate **nu** se șterg. La o stocare cu versiunea curentă nu se schimbă nimic și nu se scrie nimic (a doua rulare scrie zero modificări). Ce a schimbat un organizator (un departament oprit, un loc mutat sau redenumit) rămâne la rulări repetate.

**STR-03.** **Un post e un loc, nu un om.** Titularul, înlocuitorul, angajatorul și tura sunt inventate din id (4.5.10), au `synthetic` adevărat și se arată cu „Date de test”. Cele 959 de nume de titulari trebuie să fie diferite, de două cuvinte fiecare; înlocuitorul nu este niciodată titularul; execuția nu are înlocuitor.

**STR-04.** **Lanțul de comandă.** Fiecare post trebuie să aibă șef direct existent, în afară de `DG`; lanțul fiecărui post trebuie să ajungă la `DG` fără bucle. Un post are direcție, departament (în afară de cei 11 directori de direcție) și punct de lucru care există; echipa lipsește doar la directorul general, directori și șefi de departament. `DG` este singurul post „Director general”, în direcția 1, departamentul 01, la central.

**STR-05.** **Turele.** Tura A este de la 07:00 la 15:00, B de la 15:00 la 23:00, C de la 23:00 la 07:00, biroul de la 09:00 la 18:00, toate după ora UTC a momentului (limita de început inclusivă, cea de sfârșit exclusivă). La orice moment cel puțin o tură este de tură; la 03:30 și 23:30 doar C, la 08:30 doar A, la 12:30 A și birou, la 16:30 B și birou, la 20:30 doar B. Un departament oprit nu are pe nimeni de tură. Oamenii „pe teren” sunt posturile de tură **de la alt loc decât clădirea de comandă**; un post de la clădirea de comandă nu apare niciodată pe hartă.

**STR-06.** **Angajatorul.** Posturile de la clădirea de comandă au angajatorul „Organizator”. Un post de pe teren are furnizorul inventat al serviciului lui (4.5.10), sau „Organizator” dacă niciun furnizor nu se potrivește. Furnizorii sunt vădit fictivi. Pentru departamentele 47, 63 și 64 toate posturile de pe teren au furnizorul „Paza Demo Unu SRL”, „Curat Demo Cinci SRL”, respectiv „Sanitar Demo Șase SRL”. O stocare cu versiunea de angajatori mai mică își recalculează doar angajatorii, scriind doar posturile care se schimbă (idempotent).

**STR-07.** **Pornirea și oprirea unui departament.** Operația cere rol organizator și un id de departament existent (altfel eroarea `DEPARTMENT_NOT_FOUND`, „Departamentul {id} nu există.”). Dacă starea cerută e cea de acum, nu se scrie nimic. Altfel se schimbă `enabled` și se scrie evenimentul `department.toggled`. Efectele: departamentul oprit nu mai are oameni de tură, dispare de pe hartă și din selector, nu mai apar posturile lui în panoul unui loc, nu mai are pagină, iar secțiunea din meniu a consolei care îi corespunde dispare: juridic (departamentul 07), suport (56), clipuri (74), recomandări (72), anti-fraudă (52), lansare (52), logistică (42), financiar (13). La pornire revin toate. Un post al unui departament oprit nu apare în căutare (departamentul se găsește, posturile lui nu).

**STR-08.** **Redenumirea unui loc.** Numele se curăță: marginile se taie, spațiile multiple devin unul. Un nume gol după curățare, de peste 80 de caractere sau care nu e text este refuzat cu `BAD_NAME` („Scrie un nume de cel mult 80 de caractere.”); un loc necunoscut cu `WORK_POINT_NOT_FOUND` („Punctul de lucru {id} nu există.”). Un nume egal cu cel de acum nu schimbă și nu scrie nimic. Altfel: `display_name` se schimbă (numele din document rămâne), fiecare act de program legat de loc primește scena cu numele nou, fiecare transport care pleacă din numele vechi pleacă din cel nou, se scrie `workpoint.renamed` (din, în). Posturile rămân legate de id. O rulare nouă a semănării nu desface numele nou.

**STR-09.** **Mutarea unui loc.** Pozițiile trebuie să fie două numere finite (altfel `BAD_POSITION`, „Poziția trebuie să fie două numere.”). Fiecare se rotunjește la o zecimală (înmulțire cu 10, rotunjire, împărțire la 10) și apoi se strânge între 0 și 100 (150 devine 100, -20 devine 0, 33,349 devine 33,3, 66,66 devine 66,7). Se scrie `workpoint.moved` (din, în). Mutarea și redenumirea trec prin salvare și încărcare.

**STR-10.** **Dispunerea terenului.** Există două dispuneri: „beach-please-2026” (implicită; cod 2) și „generic” (cod 1). Aplicarea unei dispuneri (`layout.applied`, cu numărul de locuri schimbate) pune pe fiecare loc poziția, numele afișat, zona (la sectoare), fața și mărimea (la scene) din dispunere, iar scenele din program și punctele de plecare ale transporturilor urmează noile nume; ce a tras sau redenumit organizatorul înainte se înlocuiește, ce face după rămâne. Aplicată pe o stocare deja pe ea, nu scrie nimic (schimbate: 0). O dispunere necunoscută: `LAYOUT_NOT_FOUND` („Dispunerea {id} nu există.”). Un loc făcut în constructor (fără intrare în dispunere) își păstrează poziția, fața și mărimea. O stocare de pe dispunerea generică, fără mărcile de dispunere, primește Beach la prima rulare a semănării și apoi rămâne cum a lăsat-o organizatorul. O stocare nouă pornește direct pe Beach, cu marca `structura_layout_seed` egală cu 2.

**STR-11.** **Poziții valide.** Toate pozițiile locurilor sunt în pătratul 0 până la 100; două locuri nu stau la mai puțin de 2 unități unul de altul pe dispunerea Beach. Fiecare dintre cele 48 de locuri trebuie să aibă coordonate în dispunerea Beach (și în cea generică).

**STR-12.** **Zonele.** Zonele sunt cele din 4.5.7, cu id-uri unice, nume și tip negoale, contur de cel puțin 4 puncte. Perimetrul **nu** este o zonă selectabilă (nu are formă clicabilă și parametrul `perimetru` nu deschide nimic). O zonă se identifică în adresă prin id fără prefixul `zona:` (`camping`; la sector, id-ul locului, `sector-2`); se acceptă ambele forme. Un loc se deschide în **cea mai mică zonă** (după aria casetei care o înconjoară) al cărei contur îl cuprinde, fără perimetru: bar-7 în sector-4, scena-1 în sector-1, poarta-1 în nicio zonă. Locurile dintr-o zonă sunt aceleași după regula din browser și după cea din server (testul din 7): pentru un sector, locul lui propriu plus orice loc care nu e sector și al cărui punct este în contur (algoritmul „raza spre dreapta”: se numără încrucișările; muchiile sunt tratate pe jumătate deschis); pentru perimetru, toate cele 48.

**STR-13.** **Gardurile** sunt cele din 4.5.7 (deschidere de 5 unități la cele două intrări, 287 de segmente pe Beach, niciunul pe generică).

**STR-14.** **Faptele publice ale zonelor.** O zonă arată doar ce au anunțat organizatorii, cu sursă, și niciodată o cifră pe care telemetria să o folosească sau un număr „live”. Capacitatea necunoscută se scrie „Capacitate: nepublicată”. Fiecare fapt are sursa negoală. Zona camping are 6 fapte, parcările și drop-off 2, heliportul 1, autobuzele 2, perimetrul 2, restul niciunul.

**STR-15.** **Harta plată se hrănește doar din datele hărții** (4.3.4): niciodată din stocare, nici direct din colecții. Se desenează ca SVG pe server, fără imagini (niciun `img`, `image`, `.png`, `.jpg`, `.webp`), fără script; fiecare loc și fiecare om este un link. O hartă desenată altfel (3D) primește aceleași date și deschide aceleași panouri. Datele conțin un rând pe om (cel mult 147 la un moment normal), niciodată cele 959 de posturi, și rămân sub 80.000 de caractere JSON.

**STR-16.** **Caseta hărții.** „-16 -28 136 140” pe Beach (cuprinde marea, calea ferată, gara, parte din camping și parcare), „0 0 100 100” pe generică.

**STR-17.** **Formele.** După 3.8; dimensiunile sunt cele din tabel. Harta desenează exact 48 de grupuri `data-work-point`, câte unul pe loc.

**STR-18.** **Etichete scurte și numele pe hartă.** Eticheta scurtă a unui loc mic este prefixul felului și numărul din numele **din document**: bar „B”, stand „St”, bloc sanitar „WC”, magazin „M”, punct info „i” (bar 3 → „B3”, bloc sanitar 8 → „WC8”, magazin 1 → „M1”). Locurile mari (scene, porți, sector, comandă) și orice loc fără număr sau fără prefix folosesc numele afișat întreg („Scena de lângă lac”). Un nume afișat nou apare imediat pe hartă.

**STR-19.** **Insigne și inele.** Insigna unui loc arată `total` = semnale + sarcini deschise care nu sunt deja semnale; nu apare la 0. Locul selectat are inel punctat; fără selecție nu există niciun element cu linie punctată (în afară de cele din straturile de decor care nu se desenează). Un semnal nou de la un artist (anulare) ridică insigna scenei lui cu 1.

**STR-20.** **Oamenii pe hartă.** Fiecare om de tură este un punct (un link către post, `data-person="<id post>"`) în culoarea departamentului lui: nuanța = (cod × 47) mod 360, saturație 75%, luminozitate 62%. Un om aprins (departamentul ales sau toate; în sesiune cu domeniu doar postul din domeniu) are raza 0,75 și opacitate 1, `data-lit="1"`; ceilalți raza 0,45, opacitate 0,2, `data-lit="0"`. Oamenii unui loc stau într-un **inel** în jurul formei: razele de bază sunt scenă 6,4, sector 5, poartă 3,6, bar 3,1, stand 2,7, bloc sanitar 3, magazin 3, punct info 3, comandă 6 (comanda nu primește oameni). Locurile din inel se calculează așa: inelul 0 are 7 locuri, inelul r are 7 + 5·r locuri, raza inelului r este raza de bază + 1,6·r, unghiul locului i din inelul r este -90° + 360°·i / (numărul de locuri) + 0,4 radiani·r (0,4 radiani, nu grade); coordonatele (centru x + rază·cos, centru z + rază·sin). Se umple inelul 0, apoi 1 ș.a.m.d. până se epuizează oamenii. Aceiași oameni cad mereu pe aceleași locuri (douăzeci de oameni dau douăzeci de locuri diferite; zero oameni dau zero locuri). La un loc stau întâi cei **ale căror posturi aparțin locului** (și cei plecați: locul lor rămâne ocupat, ca cei rămași să nu se mute), apoi cei trimiși acolo. Cine e plecat (sau pe drum) lasă un **gol** la locul lui din inelul de acasă: un cerc fără umplere, cu contur punctat în nuanța departamentului (saturație 55%, luminozitate 45%), grosime 0,3, linie 0,5 pe 0,4, rază 0,75 (aprins) sau 0,45, opacitate 0,85 sau 0,2, titlul „Loc liber: {nume} e plecat”. Un om cu mers activ nu se mai desenează în inel (îl desenează stratul de mers).

**STR-21.** **Selecția.** Un clic pe un loc îl selectează prin adresa gazdei (`?punct=<id>` pe pagina de consolă, `?loc=<id>` în Event Control); elementele selectate au inel punctat. Un clic pe un om duce la pagina postului (`/consola/post/<id>`) sau, în Event Control, deschide postul.

**STR-22.** **Modul zonă.** Când o zonă e deschisă, tot ce nu e în ea (decorul, sectoarele în afara ei, locurile și oamenii din afară) se estompează (opacitate 32% și saturație 15% la loc, 20% la om), iar locurile din ea sunt luminate și toate au eticheta lor întreagă. Zona deschisă are `data-zone`; locurile au `data-in-zone` „1” sau „0”.

**STR-23.** **Culoarea unui sector.** Fără date de umplere: culoarea de nuanță a mărcii. Cu umplere u (de la 0 la 1): k = strâns între 0 și 1 al valorii (u − 0,45) împărțit la 0,5; culoarea = nuanță (150 − 150·k) grade, saturație 85%, luminozitate 50%, transparență 0,08 + 0,3·k. Elementul are `data-fill` cu u cu două zecimale; trecerea de la o culoare la alta durează cât mișcările standard ale sistemului de design.

**STR-24.** **Departamentul ales și linia lui.** Un departament ales care nu există se ignoră. Cu unul ales, doar oamenii lui sunt aprinși, ceilalți estompați; linia de lângă hartă este „{Departament}: {n} în {Loc}, {m} în {Loc}.” (cei mai mulți întâi; la egalitate după numele afișat, comparație „ro” numerică); „{Departament}: nimeni pe teren acum.” când nimeni; fără departament ales nu există linie. Exemplu, la 12:30 UTC pe dispunerea generică: „Curățenie: 1 în Sectorul 1, 1 în Sectorul 2, 1 în Sectorul 3, 1 în Sectorul 4.”; pe dispunerea Beach, la același moment: „Curățenie: 1 în Centru și Food Corner, 1 în Zona Beach, Please! Stage, 1 în Zona Essence și est, 1 în Zona Nibiru Arena.” (numele alese de organizator nu primesc articol; numerele depind de moment). Curățenia are oameni în fiecare dintre cele patru sectoare la 03, 08, 12, 16, 20.

**STR-25.** **Articolul hotărât.** După „în” numele unui loc ia articolul hotărât al felului lui când începe cu cuvântul felului: „Sector” → „Sectorul”, „Scenă” → „Scena”, „Poartă” → „Poarta”, „Bar” → „Barul”, „Stand” → „Standul”, „Bloc sanitar” → „Blocul sanitar”, „Magazin” → „Magazinul”, „Punct info” → „Punctul info”; un nume ales de organizator (de exemplu „Scena de lângă lac”) și clădirea de comandă rămân cum sunt.

**STR-26.** **Mișcarea hărții plate.** Harta arată o casetă în unități ale terenului. Reguli: (1) caseta se face de forma ferestrei: se lărgește sau se înalță în jurul centrului până are raportul ferestrei; raport neutilizabil lasă caseta cum e; (2) caseta nu e niciodată mai lată decât harta întreagă și nu e niciodată mai aproape decât lățimea întreagă împărțită la 8 (apropiere maximă 8×), păstrează forma hărții întregi și centrul ei nu iese din harta întreagă (mereu o parte din teren e în cadru); valorile care nu sunt numere cad pe harta întreagă; o casetă deja bună se întoarce neschimbată; (3) deplasarea cu un număr de unități respectă aceleași limite; (4) apropierea cu un factor mai mare ca 1 se face în jurul unui punct al ferestrei (dat ca parte din lățime și înălțime, implicit mijlocul), astfel încât punctul de sub cursor rămâne sub cursor; un factor care nu e număr pozitiv nu schimbă nimic; (5) unitățile pe pixel = lățimea casetei / min(lățimea ferestrei, înălțimea ferestrei · lățimea casetei / înălțimea casetei), cu minimum 1 pixel; (6) un cadru de săgeată ținută mută caseta cu lățimea casetei · 0,5 · min(max(dt; 0); 0,1) secunde, pe diagonală înmulțit cu rădăcina pătrată a lui ½; „sus” e în sus pe foaie; (7) caseta unei zone: lățimea = max(lățimea zonei / (0,85 · banda liberă), înălțimea zonei / 0,85 · raportul), unde banda liberă = 1 − partea acoperită la stânga − partea acoperită la dreapta (fiecare cel mult 0,6, banda cel puțin 0,25), înălțimea = lățimea / raport, centrul zonei stă la mijlocul benzii libere: x = centrul zonei x − lățimea · (stânga + 1 − dreapta) / 2, z = centrul zonei z − înălțimea / 2; raportul este al hărții întregi sau cel dat de fereastră.

**STR-27.** **Tastatura hărții.** O tastă este a hărții doar dacă: nu are Ctrl, Cmd sau Alt, nu a fost deja luată de altcineva (turul ghidat ia săgețile stânga și dreapta), nu e în compunere de text, și ținta nu este un câmp de text, o zonă de text, o listă derulantă, un element editabil sau ceva din interiorul unui element cu rol de casetă de text, căutare, combo, listă, glisor, câmp numeric, meniu, bară de meniu, bară de taburi, grup de radio, arbore, grilă, dialog sau alertă-dialog (sau cu `aria-modal`). `F` (litera mare sau mică) comută ecranul complet de oriunde (în afara celor de mai sus). Săgețile și `W` `A` `S` `D` mută harta, `+` / `=` apropie, `-` / `_` depărtează, doar cât timp harta are focusul sau e în ecran complet (altfel săgețile derulează pagina). Eliberarea unei taste cere direcția indiferent de context (ca harta să nu rămână blocată dacă focusul s-a mutat).

**STR-28.** **Rotița.** Rotița apropie sau depărtează harta doar cu harta activă (focus sau ecran complet) sau cu Ctrl sau Cmd apăsat (ciupitura de pe trackpad vine ca Ctrl); altfel pagina derulează. Pasul unei rotițe: delta tăiat între -40 și 40, înmulțit cu 0,0027 (rotiță simplă) sau 0,012 (cu Ctrl sau Cmd); apropierea este exponențiala negativă a pasului (zoom = e la puterea minus pas). O crestătură de mouse (100 sau 120, tăiată la 40) mișcă aproximativ 11% (între 10% și 12%); un delta mic mișcă mai puțin; un singur eveniment nu valorează niciodată mai mult decât o crestătură; ciupitura (delta 2) rămâne sub 3% pe eveniment și pasul e proporțional cu gestul.

**STR-29.** **Escape.** În ecran complet, Escape iese din ecran complet și nimic altceva; în afara lui urcă un nivel (loc, zonă, festival) când există unul, altfel nu face nimic.

**STR-30.** **Ecranul complet.** Se scrie în adresă (`?ecran=complet`) și se citește din ea; altă valoare sau absența înseamnă ecran normal; parametrii existenți (zona, locul, momentul, postul) se păstrează la setare și la ștergere; setat de două ori scrie o singură dată. La înălțimea ferestrei sub 800 px, numerele și panoul din dreapta pornesc pliate în ecran complet (la 800 px sau peste, deschise). Niciun fișier al ecranului hărții nu scrie în magazie.

**STR-31.** **Propunerea unei decizii.** Verificările, în această ordine: „ce” gol după curățare (marginile tăiate, spațiile multiple unul) → `WHAT_REQUIRED` „Scrie ce trebuie hotărât.”; locul necunoscut → `WORK_POINT_NOT_FOUND` „Punctul de lucru {id} nu există.”; postul propunător necunoscut → `POST_NOT_FOUND` „Postul {id} nu există.”; nicio variantă cu etichetă negoală → `OPTIONS_REQUIRED` „Scrie cel puțin o variantă.”; un post informat necunoscut → `POST_NOT_FOUND`; o procedură necunoscută → `PROCEDURE_NOT_FOUND` „Procedura {id} nu există.”. La eșec nu se scrie nimic. La succes: id-ul următor (STR-34), starea „deschisă” (fără hotărâtor, ales, motiv, dată), sursa datelor și simularea din momentul propunerii (STR-36), evenimentul `decision.proposed`. Etichetele și consecințele variantelor, `ce se bazează`, sarcinile și posturile informate se curăță la fel (spații strânse, goale aruncate).

**STR-32.** **Hotărârea.** Ordinea verificărilor: decizia necunoscută → `DECISION_NOT_FOUND` „Decizia {id} nu există.”; deja luată → `ALREADY_DECIDED` „Decizia a fost luată: nu se mai schimbă. O poți înlocui cu una nouă.”; postul hotărâtor necunoscut → `POST_NOT_FOUND`; hotărâtorul este propunătorul → `SELF_APPROVAL` „Cine propune nu poate și hotărî. Hotărăște un post de deasupra lui în lanțul de comandă sau cel numit de procedură.”; hotărâtorul nu are dreptul → `NOT_ENTITLED` „„{titlu hotărâtor}” nu e în lanțul de comandă al celui care a propus și nu e numit de procedură, deci nu poate hotărî aici.”; varianta nu e una propusă (comparație exactă după curățare) → `CHOSEN_NOT_AN_OPTION` „Alege una dintre variantele propuse.”; motiv gol → `WHY_REQUIRED` „Scrie de ce.”; un post informat necunoscut → `POST_NOT_FOUND`. **Are dreptul** un post dacă este în lanțul de comandă al propunătorului (șeful lui, șeful șefului, până la `DG`), **sau** dacă decizia urmează o procedură live și (a) procedura numește postul ca hotărâtor (distribuția din 4.5.8, rezolvată la locul deciziei) sau (b) textul „Cine decide în simulare” al procedurii conține titlul postului (comparație fără diacritice și fără deosebire de litere). La succes: se completează hotărâtorul, varianta, motivul, `informed` (reuniunea celor de dinainte cu cele date, fără dubluri), sarcinile (cele vechi plus cele date), „ce s-a schimbat”, data, sursa datelor rescrisă la cea din momentul hotărârii (simularea rămâne cea de la propunere), și se scrie `decision.taken`. Exemple: `D5` poate hotărî o decizie propusă de `30a.1` (lanț `F30`, `D5`, `DG`), `F63` nu, `30a.2` (alt Stage Manager) nu.

**STR-33.** **Înlocuirea.** Se poate înlocui doar o decizie luată (altfel `NOT_DECIDED` „Decizia nu a fost luată încă, deci nu are ce înlocui. Hotărăște-o.”), și o singură dată (altfel `ALREADY_SUPERSEDED` „Decizia a fost deja înlocuită. Înlocuiește-o pe cea mai nouă.”). Ordine: decizia necunoscută; nu e luată; deja înlocuită; postul propunător necunoscut (`POST_NOT_FOUND`); aceleași reguli de „cine hotărăște” ca la STR-32, cu propunătorul din cerere; variante (date sau cele vechi; nicio variantă → `OPTIONS_REQUIRED`); varianta aleasă din ele; motiv; posturi informate. Decizia nouă este creată și hotărâtă în același moment și are `supersedes_id`; cea veche rămâne **exact** ca înainte (aceeași reprezentare). Se scrie `decision.superseded`. Cine a înlocuit o decizie se află căutând după `supersedes_id`.

**STR-34.** **Registrul nu se șterge.** Nu există nicio operație de ștergere, modificare sau editare a unei decizii (testul caută în modul nume cu „delete”, „remove”, „edit” sau „update” și nu trebuie să găsească niciunul). Numerotarea: următorul număr = valoarea mărcii `decision_seq` (sau numărul de decizii existente dacă marca lipsește) plus 1, scris ca „decizie-” și patru cifre cu zerouri în față (`decizie-0001`, `decizie-0002`...); marca se rescrie.

**STR-35.** **Excepția simulării.** O decizie luată într-o simulare ale cărei efecte le ia sfârșitul simulării iese din registru și intră întreagă în jurnal ca `decision.withdrawn`; una al cărei efect a rămas după simulare rămâne în registru cu eticheta „Luată într-o simulare încheiată”. Cât simularea e pornită, fișa are „Luată în simulare”.

**STR-36.** **Sursa datelor.** Fiecare decizie poartă `data_source` (simulator sau live) din setarea de integrare la momentul propunerii (rescris la hotărâre) și, într-o simulare, `sim_run`. Fișa arată insigna „Date live”/„Date simulate” pe baza **înregistrării**, nu a setării de acum, în ambele limbi; „Date live” nu trebuie să conțină cuvântul „simulat”, în nicio limbă. O înregistrare mai veche, fără sursă, nu primește nicio etichetă și își păstrează textul (de exemplu „Event Control (date simulate), problema „x”.”).

**STR-37.** **Decizii scrise de alte ecrane.** QM, incidentele, evacuarea și schimbarea unei reguli scriu o decizie **deja luată** (id-ul următor, aceeași schemă) prin operația de înregistrare: nu se aplică regulile de „cine hotărăște” (ecranul care a scris a verificat deja cine are voie), nu se refuză nimic, se scrie `decision.taken` cu `source` (de exemplu `incident`, `regula`) și `origin` pe decizie. Exemplu din teste: hotărârea unui incident de la artistul „Trupa Nisipul Cântă” (întârziere de 120 de minute, varianta „muta:120”) scrie o singură decizie cu locul `scena-1`, propunător `23a.1.1.1`, hotărâtor `F20`, varianta „Mută cu …”, cel puțin 4 sarcini, informate `F25`, `F28`, `F75`, `F56`; schimbarea regulii „checkin.fee” la 15 scrie o decizie la `central`, propunător `F7`, hotărâtor `D2`, varianta „Schimbă în 15”, „ce s-a schimbat” conține „checkin.fee”; o schimbare refuzată (valoare goală) nu scrie nimic.

**STR-38.** **Variantele scrise în formular.** Câte o variantă pe linie, „varianta | ce urmează din ea”: textul dinaintea primei bare verticale este eticheta, restul (cu eventualele alte bare) este consecința; ambele se taie; o linie fără bară are consecința goală; o linie fără etichetă nu produce variantă. Exemplu: „A | b | c” dă eticheta „A” și consecința „b | c”; „ | nimic” nu dă nimic; o listă goală dă nicio variantă. Câmpul „Sarcini” (și „Pe ce se bazează”) se despart pe linii, cele goale se aruncă.

**STR-39.** **Procedurile live, în cinci pași.** Pe baza distribuției din 4.5.8: (1) postul care observă scrie `procedure.noticed` despre locul procedurii; (2) primul responsabil propune o decizie cu ce = situația, locul = al procedurii, propunător = primul responsabil, „pe ce se bazează” = „Procedura live „{situația}”: a observat {titlul observatorului} ({id observator}).”, variantele și sarcinile procedurii, `procedure_id`; (3) posturile de coordonare sunt informate (toate odată); (4) primul decident al procedurii hotărăște prin regulile STR-32, cu varianta și motivul din distribuție; (5) se scrie `procedure.recorded` cu titlul „Decizie scrisă: {ce}” (eroare `NOT_DECIDED` „Decizia nu a fost luată încă.” dacă decizia nu e luată). Dacă un post al distribuției lipsește din structură: `CAST_INCOMPLETE` „Posturile procedurii „{situația}” nu sunt toate în structură.”; procedură necunoscută: `PROCEDURE_NOT_FOUND`. După rularea celor cinci pași există exact o decizie, luată, cu informații în ordinea posturilor de coordonare, iar evenimentele apar în ordinea `procedure.noticed`, `decision.proposed`, `decision.informed`, `decision.taken`, `procedure.recorded`, toate despre același loc.

**STR-40.** **Cine poate edita structura.** Editorul se calculează pe server din sesiune, niciodată din ce trimite browserul: proprietarul (autor `owner`, „Proprietar”) și organizatorul (autor `organizator`, „Organizator”) au domeniul „toată organizația”; o sesiune de post al cărui post există și are nivelul „șef de departament” are domeniul „departamentul lui” (autor `post:<id>`, nume „{titlu}, {titular}”); orice altă sesiune (client, artist, echipă, post sub nivelul șef de departament, post inexistent, fără sesiune) nu e editor.

**STR-41.** **Validarea structurii.** După fiecare operație structura se validează. **Erori** (o operație care ar produce o eroare nouă este refuzată și tot ce a scris se întoarce): un post cu șef care nu mai există („Postul „{titlu}” ({id}) răspunde unui post care nu mai există.”); un șef care nu e de nivel strict mai înalt (excepție: un post de execuție poate răspunde altui post de execuție; „Postul „{titlu}” ({id}) are șef „{șef}”, care nu e de nivel mai înalt.”); post fără direcție („… nu are direcție.”); post într-un departament inexistent („… e într-un departament care nu există.”); post într-o echipă inexistentă („… e într-un subdepartament care nu există.”); post al cărui departament diferă de al echipei („… e într-un alt departament decât echipa lui.”); post la un loc inexistent („… stă la un punct de lucru care nu există.”); nicio rădăcină („Niciun post nu e în vârful structurii.”); mai multe rădăcini („{n} posturi nu răspund nimănui; trebuie să fie unul singur.”); un cerc în lanțul de șefi („Lanțul de șefi se închide în cerc la postul {id}.”); o echipă fără departament („Subdepartamentul „{nume}” nu are departament.”); un departament fără direcție („Departamentul „{nume}” nu are direcție.”). **Avertismente**: departament fără șef („Departamentul „{nume}” nu are șef.”), șef fără titular („Șeful departamentului „{nume}” nu are titular.”), echipă fără niciun post („Subdepartamentul „{nume}” nu are niciun post.”). O problemă are cheia „cod + fel de nod + id”; o eroare „nouă” este una a cărei cheie nu exista înainte. Structura de pornire și toate șabloanele nu au nicio eroare. Refuzul are codul `INVALID` și textul „Schimbarea lasă structura nevalidă: {mesaj}”.

**STR-42.** **Redenumirea în constructor.** Numele: tăiat, spații strânse, 1 până la 80 de caractere, altfel `BAD_NAME`. Drepturile se verifică după nume (STR-44 pentru reguli). Un nume egal nu schimbă nimic (răspuns „Nicio schimbare.”, nimic în jurnal). Mesajele de succes: „Direcția „{vechi}” se numește acum „{nou}”.”, „Departamentul …”, „Subdepartamentul …”, „Postul „{vechi}” ({id}) se numește acum „{nou}”.” (și subordonații cu `reports_to` egal cu titlul vechi primesc titlul nou), „Locul „{vechi}” se numește acum „{nou}”.” (la loc: ca STR-08, programul și transporturile urmează). Un nod inexistent: `NOT_FOUND` „Postul {id} nu există.” etc.

**STR-43.** **Adăugarea.** (a) **Departament** sub o direcție (doar domeniul „toată organizația”; părintele trebuie să fie o direcție, altfel `BAD_PARENT` „Un departament se adaugă sub o direcție.”): codul nou = cel mai mare cod existent + 1 (cel mult 99, altfel `NO_CODE` „Nu mai există coduri de departament libere (01 până la 99).”), scris pe două cifre; șeful nou raportează directorului direcției (sau, dacă direcția n-are director, directorului general, altfel `NO_DIRECTOR`); se creează departamentul `dep-<cod>` („Șef {nume}” ca titlu al șefului, `enabled` adevărat) și postul `F<cod fără zero>` (nivel șef de departament, loc central, `responsibility` „Adăugat în constructor: responsabilitatea se completează.”); mesaj „Departament nou „{nume}” ({cod}) sub „{direcție}”, cu șeful lui.” (b) **Subdepartament** sub un departament (părintele altfel `BAD_PARENT` „Un subdepartament se adaugă sub un departament.”; departamentul trebuie să aibă un șef, altfel `NO_HEAD` „Departamentul „{nume}” nu are șef: adaugă întâi un șef, apoi o echipă.”): id = prima literă liberă din a până la z (`sub-<n><literă>`; niciuna → `NO_ID` „Departamentul are deja prea multe subdepartamente.”), un șef de echipă „Șef de echipă” cu id `<n><literă>.1`, repartizare „Central”, unități 1, câmpurile text goale; mesaj „Subdepartament nou „{nume}” în „{departament}”, cu un șef de echipă.” (c) **Post sub o echipă**: un nou șef de echipă (`n-<număr>`, șef = șeful departamentului, loc = al unui șef de echipă existent al echipei, altfel central); mesaj „Post nou „{titlu}” ({id}), șef de echipă în „{echipă}”.” (d) **Post sub un post** de nivel „șef de echipă”: un executant (nivelul următor, aceeași echipă, același departament, aceeași direcție, același loc ca șeful); sub un post de execuție sau mai sus de „șef de echipă” nu se adaugă nimic (`BAD_PARENT` „Sub un șef de departament sau mai sus se adaugă o echipă (un subdepartament), nu un post.”); un post fără echipă → `BAD_PARENT` „Postul acesta nu e într-o echipă.”; mesaj „Post nou „{titlu}” ({id}) sub „{șef}”.” Orice post nou are titular, înlocuitor, angajator și tură din 4.5.10, `reports_when` gol, `escalate_to` = titlul șefului, `synthetic`. Un id care există deja → `ID_TAKEN` („Departamentul {id} există deja.” / „Postul {id} există deja.”). La părinte necunoscut sau de alt fel: `BAD_PARENT` „Un post se adaugă sub un subdepartament sau sub un alt post.”

**STR-44.** **Mutarea.** (a) **Drepturi**: proprietar și organizator mută orice; un șef de departament mută doar echipe și posturi din departamentul lui, nu departamentul însuși, nu posturile de nivelul lui sau mai sus și numai în interiorul departamentului lui; un refuz are `REFUSED` „Nu ai voie să schimbi asta: șeful unui departament editează doar sub departamentul lui, iar organizatorul și proprietarul tot.” (b) **Post**: șefii de departament, directorii și `DG` nu se mută (`CANNOT_MOVE` „Șefii de departament, directorii și directorul general nu se mută: se schimbă prin structura de deasupra lor.”). Destinația unui post: o echipă (un șef de echipă își schimbă echipa și raportează șefului noului departament, `NO_HEAD`; un executant intră la șeful de echipă cu cei mai puțini subordonați direcți din echipa nouă, la egalitate cel cu id-ul mai mic în ordine numerică, `NO_LEAD`) sau alt post (care nu poate fi el însuși sau unul din subordinea lui, `CYCLE` „Un post nu poate răspunde unui post de sub el: ar ieși un cerc.”; trebuie să fie de nivel mai înalt, cu excepția a doi executanți, `LEVEL` „„{șef}” nu e de nivel mai înalt decât „{post}”.”; sub un șef de departament sau mai sus stau doar șefii de echipă ai departamentului lui, `LEVEL` „Sub un șef de departament stau șefii de echipă ai departamentului lui: mută echipa într-un subdepartament.”; șeful nou trebuie să aibă echipă). Orice altă destinație: `BAD_TARGET` „Un post se mută într-un subdepartament sau sub alt post.” Un post mutat duce cu el tot ce e sub el (aceeași echipă, același departament, aceeași direcție), își păstrează id-ul, titularul și locul; mesaj „Postul „{titlu}” ({id}), cu titularul lui {titular}, răspunde acum lui „{șef}” ({id șef}).”. Mutat unde este deja (același șef și aceeași echipă): nu se schimbă nimic. (c) **Echipă** → departament (`BAD_TARGET` „Un subdepartament se mută într-un departament.”; `NO_HEAD` „Departamentul „{nume}” nu are șef căruia să-i raporteze echipele.”): echipa și posturile ei trec în noul departament și noua direcție, șefii echipei raportează noului șef; mesaj „Subdepartamentul „{nume}” ({n} posturi) e acum în „{departament}”.” (d) **Departament** → direcție (doar domeniul „toată organizația”; `BAD_TARGET` „Un departament se mută sub o direcție.”; `NO_DIRECTOR` „Direcția „{nume}” nu are director.”): departamentul și toate posturile lui trec în noua direcție, `reports_to` și șeful departamentului urmează directorul noii direcții; mesaj „Departamentul „{nume}” ({n} posturi) e acum în direcția „{direcție}”.” (e) Orice altceva nu se mută din arbore: `BAD_TARGET` „Asta nu se mută din arbore.”

**STR-45.** **Ștergerea și blocajele.** Ce se șterge: un post (doar fără subordonați: `HAS_CHILDREN` „„{titlu}” ({id}) are {n} subordonat/subordonați: mută-i sau șterge-i întâi.”); o echipă cu toate posturile ei; un departament cu echipele și posturile lui; o direcție cu departamentele, echipele și posturile ei; un loc cu posturile lui (clădirea de comandă nu: `CANNOT_DELETE` „Clădirea de comandă nu se șterge.”). Ștergerea ia un **grup închis**: dacă un post din afara grupului răspunde unui post care s-ar șterge, `HAS_CHILDREN` „{Un post de | {n} posturi de} în afara grupului răspund unor posturi care s-ar șterge (de exemplu „{titlu}”, {id}): mută-le întâi.” (De aceea `DG` nu se poate șterge.) La ștergerea unui loc cu echipe repartizate, fiecare echipă își scade unitățile cu numărul de șefi de echipă șterși, dar nu sub 1. **Blocajele** (calculate pe structura vie; o ciornă nu are): tabelul 5.3. Un blocaj dă eroarea `BLOCKED_<cod>` cu mesajul lui; toate blocajele se întorc odată, iar fereastra de confirmare arată lista. Mesajul de succes: „Șters postul „{titlu}” ({id}).” sau „Șters {locul|subdepartamentul|departamentul|direcția} „{nume}” cu {n} post/posturi.”

**STR-46.** **Scena nouă.** Doar domeniul „toată organizația” (`REFUSED` pentru un șef de departament). Numele: cel dat (curățat) sau, dacă lipsește sau e gol, „Scenă {n+1}” unde n este cel mai mare număr de la sfârșitul numelor din document ale scenelor; un nume deja luat (același id) → `ID_TAKEN` „Există deja un loc cu numele „{nume}”.”. Modelul: scena cu cele mai multe posturi (la egalitate, id-ul cel mai mic); dacă nicio scenă nu are echipă → `NO_MODEL` „Nicio scenă nu are echipă tehnică de copiat.” Numărul instanței = numărul de la sfârșitul numelui, altfel n+1. Se copiază posturile modelului: fiecare șef de echipă `<echipă>.<k>` devine `<echipă>.<instanță>` (dacă există deja: `ID_TAKEN` „Postul {id} există deja: alege alt număr pentru scenă.”), fiecare executant păstrează sufixul după id-ul șefului; locul nou: fel „scena”, numele și numele afișat cele alese, față „n”, mărime „medie”, poziția = primul punct liber pe o grilă (z de la 20 la 90 din 5 în 5, în interiorul lui x de la 10 la 90 din 5 în 5) aflat la cel puțin 10 unități de orice alt loc, altfel (50; 50). Titularul, înlocuitorul, angajatorul și tura se recalculează (indice = numărul de posturi de dinainte + poziția în copiere; tura = rotația cu indicele în loc). Fiecare echipă atinsă își crește unitățile cu 1. O scenă nouă are 39 de posturi în 13 echipe cu aceleași ierarhii (de exemplu `30a.7` cu șeful `F30`, `30a.7.1.1` sub ea) și 39 de titulari diferiți. Mesaj: „Scenă nouă „{nume}”, cu echipa tehnică din „{model}”: {n} posturi în {m} echipe.” Anularea scoate scena și cele 39 de posturi și readuce unitățile (de exemplu `sub-30a` înapoi la 6), refacerea le pune la loc; o scenă nouă păstrează poziția, fața și mărimea după o schimbare de dispunere. Jurnalul unei scene noi rămâne sub 60.000 de caractere.

**STR-47.** **Istoricul și anularea.** Fiecare editare reușită scrie `structura.edit` cu operația, textul, autorul și ce a schimbat (ca „patch”: înainte și după, doar câmpurile care diferă). O editare fără nicio schimbare nu scrie nimic. Anularea reia, înapoi, ultima editare nu încă anulată; refacerea o reia înainte; o editare nouă șterge ce se putea reface; doar ultimii 20 de pași se pot anula (după 25 de editări se anulează exact 20 și numele rămâne cel al celei de-a cincea); **bariera**: o aplicare sau o revenire de ciornă golește istoricul de anulat. Un șef de departament anulează sau refă doar editările lui (`REFUSED` „Poți anula sau reface doar schimbările tale.”). O anulare sau refacere care ar șterge ceva încă legat (de exemplu un post nou către care Event Control a trimis oameni) este refuzată cu lista blocajelor (la anulare, turele nu blochează, fiindcă titularii sunt inventați). Mesajele: „Anulat: {text}”, „Refăcut: {text}”; „Nu mai e nimic de anulat.”, „Nu mai e nimic de refăcut.” Rezultatul se validează la fel ca o editare (`INVALID` „Nu se poate: {mesaj}”).

**STR-48.** **Ciornele.** O ciornă este un id de șablon plus lista de operații (cel mult 120), niciodată o copie a posturilor: ocupă câțiva kilobiți (un șablon cu cinci scene adăugate rămâne sub 2000 de caractere pentru toate ciornele și sub 6000 de caractere în plus în instantaneu). Se construiește în memorie la fiecare citire: șablonul redus plus operațiile reluate cu drepturi pe tot; operațiile care nu se mai aplică se raportează ca „sărite”. Operațiile unei ciorne: aceleași ca la structura activă; una care nu se aplică nu se păstrează; una fără efect nu se păstrează. Cel mult 6 ciorne. Doar domeniul „toată organizația” le face, editează, anulează și șterge; erorile (cu codurile `REFUSED`, `NO_TEMPLATE`, `BAD_NAME`, `TOO_MANY`, `NOT_FOUND`, `TOO_LONG`, `NOTHING`) au mesajele de la 5.4. Structura activă nu se atinge. Ciornele trec prin salvare și încărcare; jurnalul păstrează autorul (`structura.draft_created`, `structura.draft_edited`, `structura.draft_deleted`).

**STR-49.** **Șabloanele.** Cele cinci șabloane sunt reduceri **prin reguli** (nu mână) ale organigramei complete (4.5.9). Rezultatul este mereu valid (un singur vârf, fără cercuri, nimeni fără șef), același la fiecare construire, iar mărimile cresc în ordinea: conferință și clasică sub arenă, arenă sub festival mediu, festival mediu sub festival mare; toate cele patru reduse au mai puțin de 84 de departamente. La festivalul mediu: 3 scene, 2 sectoare, 4 baruri, 5 standuri; `sub-30a` are 3 unități; `scena-3` are 39 de posturi și `scena-4` niciunul. Conferința nu are departamentul 21 și nu are baruri; arena are o singură scenă.

**STR-50.** **Comparația ciornei** (4.2): contractele și firmele **afectate** sunt cele al căror departament nu există în ciornă (față de ele însele nu e afectat nimic; fără conturi, rândul e gol); numele din listă se taie la 40; contractele sunt numite „{firmă} · {obiect}”, sortate după id numeric, firmele după nume (comparație „ro”). „Locuri” se compară pe fel (sortate după fel), „Posturi” numără: doar în activă, doar în ciornă, cu titlu schimbat, mutate (alt șef sau altă echipă dar același titlu).

**STR-51.** **Aplicarea unei ciorne, în doi pași.** Doar domeniul „toată organizația” (`REFUSED` „Doar organizatorul și proprietarul aplică o ciornă pe evenimentul activ.”). Pasul 1, previzualizarea, doar citește (nu scrie nimic, nici în structură, nici în jurnal, nici în structura păstrată) și calculează: diferențele pe direcții, departamente, echipe, posturi, locuri (adăugate/scoase/redenumite/mutate), persoanele afectate (titularii posturilor scoase, redenumite sau mutate, în forma „{titular}, {titlu}”, cel mult 12 numite apoi „și încă n”), rândurile de salarizare care pleacă (din ciorna de salarizare calculată din posturi, cu suma totală), blocajele (STR-45 plus: cereri de trimitere încă deschise către sau dinspre un post sau un loc care dispare, în stările „cerut”, „primit”, „pe drum” sau „ajuns”: „O cerere de trimitere e încă deschisă spre sau dinspre ce dispare (cerută de Event Control, cu răspunsul încă în așteptare sau omul pe drum).” / „{n} cereri de trimitere sunt încă deschise …”; linkuri de telefon `/eu` nerevocate și neexpirate ale posturilor care dispar: „Un link de telefon (/eu) al unor posturi care dispar mai deschide pagina. Revocă-l în „Coduri QR”.” / „{n} linkuri de telefon …”), mărimea („prea mare” dacă structura păstrată ar depăși 120.000 de caractere JSON) și amprenta. Pasul 2, aplicarea, cere amprenta previzualizării. Verificări în ordine: ciornă cu schimbări neaplicabile → `DRAFT_STALE` „Ciorna are schimbări care nu se mai aplică ({mesaj}). Repar-o înainte.”; nimic de aplicat → `NOTHING` „Ciorna e la fel cu structura activă: nu e nimic de aplicat.”; amprentă diferită → `CHANGED` „Ciorna sau structura s-au schimbat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă.”; blocaje → câte o eroare `BLOCKED_<cod>` pentru fiecare; prea mare → `TOO_BIG` „Schimbarea e prea mare ca structura de dinainte să se poată păstra și restaura în demo. Fă ciorna mai mică.” Dacă totul e în regulă: structura activă devine cea din ciornă (se scriu doar înregistrările care diferă; o scenă sau un punct de plecare care poartă numele vechi al unui loc redenumit urmează numele nou), se validează (`INVALID` „Nu se poate aplica: {mesaj}”, cu tot cu întoarcere), se scrie **o singură linie** `structura.draft_applied` (actor = autorul, cu numărătorile) și se păstrează structura de dinainte ca „structură păstrată” (id `latest`; patch fără posturile scoase, care se împachetează). După aplicare, aceeași ciornă nu mai are nimic de aplicat. Sub 120.000 de caractere, structura păstrată trece prin salvare și încărcare. Șefii de departament și orice alt rol nu pot nici previzualiza, nici aplica, nici reveni.

**STR-52.** **Revenirea.** Doar domeniul „toată organizația” (`REFUSED` „Doar organizatorul și proprietarul pot reveni la structura anterioară.”); fără structură păstrată: `NOTHING` „Nu există o structură anterioară de restaurat.” Previzualizarea arată numărul `later_edits` (câte evenimente `structura.edit`, `structura.undo`, `structura.redo` sau `structura.draft_applied` au venit după aplicare) și blocajele (STR-45 și cele de trimitere/link, pentru ce a creat aplicarea). Revenirea: `later_edits` mai mare ca 0 → `LATER_EDITS` „Structura a fost schimbată de {n} ori după aplicare. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo.”; blocaje → lista; altfel se întoarce patch-ul, se validează (`INVALID` „Nu se poate reveni: {mesaj}”), se scrie `structura.draft_reverted` și se șterge structura păstrată; a doua revenire eșuează (nu mai e nimic). După revenire aceeași ciornă se poate aplica din nou.

**STR-53.** **Structura unui eveniment pregătit.** Structura unui eveniment este șablonul lui plus operațiile lui (cel mult 120). Se pot: redenumi orice nod; șterge un **post** sau o **echipă** (dacă nu stă nimeni pe ele și nu au istoric); adăuga un post sub o echipă sau sub un post. Orice altă operație: `OP_NOT_ALLOWED` „Asta nu se poate face pe un eveniment pregătit: aici se redenumește, se șterge un post sau o echipă fără oameni și se adaugă un post sub o echipă.” Codul unui nod este id-ul lui (post, echipă, departament, direcție sau loc). Previzualizarea (read-only) cere dreptul de a administra evenimente (`NOT_ALLOWED`), un eveniment existent (`EVENT_NOT_FOUND`) cu șablon ales (`NO_TEMPLATE`), o operație permisă, sub limita de 120 (`EDIT_LIMIT`), care schimbă ceva (`NOTHING` „Schimbarea nu schimbă nimic.”). Blocaje proprii: oameni care stau pe posturile care dispar (`holder`), oameni care au stat pe ele sau invitații și acreditări făcute pentru ele (`history`, istoricul nu se rescrie), cereri de trimitere deschise (`dispatch_request`; linkurile de telefon nu se verifică aici). Aplicarea cere amprenta previzualizării (`EDIT_STALE` „Structura sau schimbarea s-au modificat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă.”), refuză la blocaje, adaugă operația în lista evenimentului și scrie `evenimente.structure_edited`. Anularea scoate ultima operație (`NOTHING` „Nu e nimic de anulat.” sau, la pagină, „Nu e nimic de schimbat sau de anulat.”), refuzată dacă ar lua un post de la cineva care stă pe el. Erorile apar în pagină prin codul lor, cu textele din 3.4 și 6.3.

**STR-54.** **Căutarea.** Cel puțin 2 caractere după plierea diacriticelor și a literelor mari (litere cu diacritice se pliază la baza lor; „Cătălin” se găsește cu „catalin”); mai scurt sau gol nu găsește nimic. Posturile: se caută în „{titular} {titlu}”; sunt omise cele ale unui departament oprit; se listează cel mult 40 (al 41-lea găsit pune `truncated`). Departamentele: se caută în „{cod} {nume}” (și „63” găsește `dep-63`; „curatenie” găsește exact `dep-63`). Un text fără potrivire (de exemplu „xqzxqzxqz”) dă liste goale.

**STR-55.** **Paginile unui post și ale unui loc.** Postul: lanțul de comandă începe cu șeful direct și urcă până la `DG` (nu conține postul), se oprește la o buclă dacă datele ar avea una; subordonații sunt cei cu `boss_id` egal cu al postului, în ordinea documentului; decizii: cele 10 cele mai noi unde postul a propus, a hotărât sau a fost informat; „Escaladare” = textele postului. Un id necunoscut dă eroarea `POST_NOT_FOUND` „Postul {id} nu există.” (pagina 404). Locul: posturile (grupate pe departament, sortate după cod; fără cele ale departamentelor oprite), cei de tură, programul scenei (acum cântă, urmează; „azi” = actele din ziua curentă a programului), semnalele, sarcinile deschise (doar cele „de făcut” legate de loc, direct sau prin actul de program), transporturile (la clădirea de comandă toate; altfel cele legate de loc), deciziile (10), ultimele 8 evenimente (cele ale locului, cele mai noi după moment, fără cele din viitorul clipei), contractele (din sarcinile locului), insigna. Programul unei scene: act curent = primul act neanulat cu `starts_at ≤ acum < ends_at` (ora de perete, ora UTC a momentului), următorul = primul neanulat cu `starts_at > acum`. Un bar nu are program; scena-2 are 39 de posturi și, dacă departamentul 29 e oprit, 33.

**STR-56.** **Text și limbă.** Toate textele de interfață au variantă română și engleză; „Date de test” apare pe paginile cu posturi și pe fișele de decizie; niciun text nu conține linii lungi de pauză; numerele se scriu cu formatul limbii. Mesajele serverului sunt în română; în engleză se traduc prin dicționarul din 6.3 (fraze fixe și forme cu nume sau numere, numele și codurile rămân cum sunt).

**STR-57.** **Mărimi.** Datele hărții rămân sub 80.000 de caractere JSON; instantaneul stocării cu structura rămâne sub 700 KB (partea de posturi sub 260 KB); cele 959 de posturi trec întregi prin instantaneu scris ca JSON și înapoi (egale la citire). Instantaneul de pe un server la distanță salvat de o versiune veche primește structura nouă la citire, o salvează o singură dată (versiunea rândului crește cu 1) și a doua citire nu mai scrie nimic.

**STR-58.** **Acces la operații (API).** Fiecare operație din 5.4 refuză un rol fără drept înainte de orice altă verificare și lasă stocarea, registrul și jurnalul neschimbate. Operațiile de citire ale rolurilor cu domeniu (post legat de un departament sau de un post) sunt permise pentru departamentul sau postul lor, prin domeniul lor, și întorc null pentru restul.

**STR-59.** **Cardurile registrului.** Pagina Decizii arată cel mult 100 de decizii (cele mai noi). „Decizii afișate” = câte rânduri se arată; „De hotărât” = câte dintre ele nu au dată de hotărâre; „Înlocuite” = câte au o decizie care le înlocuiește; „Luate” = afișate minus de hotărât minus înlocuite (o decizie înlocuită este și ea hotărâtă, dar se numără doar la „Înlocuite”). Cifrele se calculează pe rândurile arătate, nu pe tot registrul.

### 5.2 Fluxuri pas cu pas

**5.2.1 Propune o decizie (pagina Decizii).** (1) Rolul trebuie să fie organizator sau proprietar, altfel răspunsul este eroarea „Rolul tău nu are voie să facă asta.” și nimic nu se scrie. (2) Câmpurile formularului se transformă: `where` și `proposed_by` (tăiat) rămân text; `options` se desparte pe linii, fiecare linie se taie, cele goale se aruncă, apoi se aplică STR-38; `tasks` pe linii, fără cele goale; `based_on` ca atare. (3) Se rulează STR-31. (4) La eroare, formularul arată prima eroare. (5) La succes, lista se reîmprospătează și formularul arată „Propunerea e scrisă: {id}.”.

**5.2.2 Hotărăște.** Același tipar cu STR-32; câmpurile `id`, `decided_by` (tăiat), `chosen`, `why`, `changed`. Succes: „Hotărât: {id}.”; fișa trece din „Deschisă” în „Luată”, iar formularul de hotărâre dispare și apare secțiunea „Înlocuiește cu o decizie nouă”.

**5.2.3 Înlocuiește.** Câmpurile `id`, `proposed_by`, `decided_by`, `chosen`, `why`, `changed` (tăiate unde e cazul); STR-33. Succes: „Decizia nouă: {id nou}.”; decizia veche trece în „Înlocuită”, cu „Înlocuită de”, iar cea nouă are „Înlocuiește”.

**5.2.4 Redenumește un loc / mută un loc (pagina `/consola/punct/[id]`).** Rolul organizator sau proprietar (altfel eroarea de rol); STR-08 sau STR-09 (la mutare, `x` și `z` se citesc ca numere din text; un câmp gol devine 0); la succes toată consola se reîmprospătează; formularul arată „Redenumit.” sau „Mutat.”, la eroare mesajul serverului.

**5.2.5 Pornește sau oprește un departament (pagina Structura).** Rolul organizator sau proprietar, altfel nimic (fără mesaj); `id` și `enabled` („da” pornește, orice altceva oprește); STR-07; toată consola se reîmprospătează.

**5.2.6 O operație a constructorului.** (1) Browserul trimite o operație ca date (nimic din ea nu e crezut): tipurile acceptate sunt cele din 4.2, câmpurile necunoscute se aruncă, un nod are un fel din cele cinci și un id negol de cel mult 80 de caractere, un nume nu are mai mult de 400 de caractere; orice altceva: „Schimbarea cerută nu se înțelege.” (2) Serverul calculează editorul din sesiune (fără editor: „Nu ai voie să schimbi structura.”). (3) Se aplică operația pe structura activă (cu verificarea blocajelor la ștergere) sau pe ciorna cerută. (4) La eroare: prima eroare drept mesaj, toate erorile drept listă dacă sunt mai multe. (5) La succes: textul operației drept mesaj, pagina se reîncarcă. Căile de reîmprospătare: tot constructorul. Aplicarea și revenirea reîmprospătează și toată consola și Event Control.

**5.2.7 Ce ar însemna o ștergere (înainte de confirmare).** Browserul cere impactul (fel și id); serverul calculează numărătorile (posturi, echipe, departamente, direcții, locuri) și blocajele, fără să scrie; refuzul de drept sau nodul necunoscut/necopiabil se întoarce ca eroare cu mesajul lor.

**5.2.8 Fă o ciornă.** Formularul (`template`, `name`) este trimis la server; se creează ciorna (STR-48), iar browserul este redirecționat la `/consola/structura/constructor/ciorna/<id>`; la orice eșec, la `/consola/structura/constructor?eroare=ciorna`. Ștergerea unei ciorne duce la `/consola/structura/constructor`.

**5.2.9 Harta se construiește (datele hărții).** Pentru un moment `acum` și un filtru de departament: (1) departamentul ales se ignoră dacă nu există; (2) insignele fiecărui loc se calculează o singură dată (semnalele de azi, plus sarcinile „de făcut” legate de loc și care nu sunt deja semnal); (3) oamenii „pe teren” sunt posturile de tură (ora UTC a lui `acum`) ale departamentelor pornite, la alt loc decât clădirea de comandă; un post trimis de Event Control în altă parte este raportat la destinație (cu `moving_from` cât merge) și apoi, după întoarcere, la locul lui; (4) un om apare ca un rând doar dacă are departament; (5) `on_duty` și `posts` per loc; (6) lista departamentelor pentru selector; (7) `by_work_point`; (8) `central_posts` = numărul de posturi de la clădirea de comandă. Dacă momentul în care sunt citite mersurile diferă de cel al turelor (ceasul demo), mersul se citește la momentul real.

**5.2.10 Mersul pe harta plată.** Harta plată primește în plus, la fiecare scrutare, plasamentele oamenilor trimiși și le arată: aceleași două funcții de mers ca harta 3D (poziția la un moment și fereastra de timp, descrise în [07 Harta 3D](07-harta-3d.md)), aceeași rută pe aleile dispunerii (liniile de fel „alley”, convertite în unități ale lumii cu aceeași conversie ca 3D), aceeași fereastră de timp cu capetele lente și aceeași abatere laterală. Un om cu plasament are locul în inelul destinației (de unde pleacă, plecarea de la locul lui de acasă începe din locul lui din inel, plecarea de aiurea din centrul locului plus deplasarea lui personală). Nimic nu ține un ceas: unde stă cineva este o funcție de momentul cerut. Cu „mai puțină mișcare” cerută, momentul se rotunjește în jos la una din cinci părți ale mersului. Stratul de mers nu trebuie să ia un clic de la niciun control (nu primește evenimente de mouse). Detalii și teste: modulul 07.

### 5.3 Blocajele unei ștergeri (referințe)

Fiecare rând este un blocaj cu cod și mesaj; numele și numărătorile se adaugă; listele de nume iau primele 3 și apoi „și încă n”. În mesaje, „{n}” este o cifră, iar forma singular/plural se alege după număr.

| Cod | Se verifică la | Condiție | Mesaj (RO) |
|---|---|---|---|
| `on_shift` | post | un titular al grupului e de tură acum (ceasul de control), într-un departament pornit; nu la anulare | „{n} titular e / titulari sunt de tură acum ({nume}). Așteaptă sfârșitul turei sau mută postul.” |
| `deployed` | post | un post e trimis acum de Event Control altundeva | „{n} post e / posturi sunt trimise acum de Event Control în altă parte ({nume}).” |
| `open_issue` | post | postul apare în lanțul unei probleme deschise din Event Control (cel care a observat, primul responsabil, cel care decide, coordonatori, informați) | „Apare în lanțul a {n} problemă deschisă / probleme deschise din Event Control.” |
| `open_handoff` | post | o predare deschisă îl are expeditor sau destinatar | „{n} predare deschisă îl / predări deschise îl are ca expeditor sau destinatar.” |
| `unpaid_invoice` | post | o factură neplătită are aprobarea postului | „{n} factură neplătită are / facturi neplătite au aprobarea lui.” |
| `contract_owner` | post | postul răspunde de un contract neîncheiat | „Răspunde de {n} contract activ / contracte active.” |
| `stock_request` | post | o cerere de marfă „cerută” a postului așteaptă răspuns | „{n} cerere de marfă / cereri de marfă făcute de el așteaptă un răspuns.” |
| `decisions` | post | postul apare în decizii (propunător, hotărâtor, informat) | „Apare în {n} decizie înregistrată / decizii înregistrate; registrul nu se șterge, deci postul rămâne.” |
| `messages` | post | postul apare în mesaje sau fire | „Apare în istoricul mesajelor ({n} mesaj/mesaje, {m} fir/fire); istoricul nu se rescrie.” |
| `closed_handoffs` | post | apare în predări închise | „Apare în {n} predare închisă / predări închise din istoric.” |
| `stock_moves` | post | a făcut mișcări de stoc | „A făcut {n} mișcare de stoc / mișcări de stoc pe registru.” |
| `department_contracts` | departament | contracte ale departamentului | „{n} contract aparține / contracte aparțin departamentului.” |
| `department_firms` | departament | firme administrate de el | „{n} firmă e administrată / firme sunt administrate de departament.” |
| `department_budget` | departament | buget alocat | „Departamentul are un buget alocat.” |
| `department_handoffs` | departament | predări deschise | „{n} predare deschisă privește / predări deschise privesc departamentul.” |
| `department_threads` | departament | fire de mesaje | „{n} fir de mesaje îl are / fire de mesaje îl au ca participant.” |
| `programme` | loc | acte din program pe scenă | „{n} act din program cântă / acte din program cântă pe această scenă.” |
| `place_decisions` | loc | decizii la loc | „Apare în {n} decizie înregistrată / decizii înregistrate.” |
| `place_firms` | loc | firme care lucrează acolo | „{n} firmă lucrează / firme lucrează acolo.” |
| `place_contracts` | loc | contracte active legate de loc | „{n} contract activ e legat / contracte active sunt legate de loc.” |
| `place_stock` | loc | mișcări sau cereri de stoc | „Are mișcări sau cereri de stoc pe registru.” |
| `dispatch_request` | aplicare/revenire | cerere de trimitere deschisă | mesajele din STR-51 |
| `phone_link` | aplicare/revenire | link `/eu` deschis | mesajele din STR-51 |

Refuzul complet se scrie „Nu se poate șterge: {mesajele, separate prin spațiu}”. O echipă nou-creată, fără nicio trimitere, se șterge cu tot cu postul ei (când titularul ei inventat nu e de tură). Ștergerea unui departament cu contracte nu se face; ștergerea unui loc cu program nu se face; ștergerea unui post din decizii sau din mesaje nu se face nici în afara turei.

### 5.4 Operațiile serverului (API)

Pagina folosește operații ale serverului (în aplicația demo, acțiuni de server legate de formulare); un rebuild le poate face rute HTTP sau mutații GraphQL, cu aceleași intrări, ieșiri și coduri. Toate cer rol organizator (sau proprietar); constructorul cere „editor” (STR-40). Un rol fără drept primește `{ error: "Rolul tău nu are voie să facă asta." }` (constructorul: „Nu ai voie să schimbi structura.”).

| Operație | Intrare | Ieșire | Erori |
|---|---|---|---|
| Pornește/oprește departament | `id`, `enabled` („da” sau altceva) | nimic (consola se reîmprospătează) | refuz silențios |
| Redenumește loc | `id`, `name` | `{ done: true }` sau `{ error }` | `WORK_POINT_NOT_FOUND`, `BAD_NAME` |
| Mută loc | `id`, `x`, `z` | `{ done: true }` sau `{ error }` | `WORK_POINT_NOT_FOUND`, `BAD_POSITION` |
| Propune decizie | `what`, `where`, `proposed_by`, `based_on`, `options` (text), `tasks` (text) | `{ done: true, id }` sau `{ error }` | `WHAT_REQUIRED`, `WORK_POINT_NOT_FOUND`, `POST_NOT_FOUND`, `OPTIONS_REQUIRED`, `PROCEDURE_NOT_FOUND` |
| Hotărăște | `id`, `decided_by`, `chosen`, `why`, `changed` | `{ done: true, id }` sau `{ error }` | `DECISION_NOT_FOUND`, `ALREADY_DECIDED`, `POST_NOT_FOUND`, `SELF_APPROVAL`, `NOT_ENTITLED`, `CHOSEN_NOT_AN_OPTION`, `WHY_REQUIRED` |
| Înlocuiește | `id`, `proposed_by`, `decided_by`, `chosen`, `why`, `changed` | `{ done: true, id }` (id-ul cel nou) sau `{ error }` | `DECISION_NOT_FOUND`, `NOT_DECIDED`, `ALREADY_SUPERSEDED`, `POST_NOT_FOUND`, `SELF_APPROVAL`, `NOT_ENTITLED`, `OPTIONS_REQUIRED`, `CHOSEN_NOT_AN_OPTION`, `WHY_REQUIRED` |
| Rulează o operație de constructor | operația (4.2), ciorna sau nimic | `{ ok, message }` sau `{ ok: false, error, list }` | coduri din STR-41 până la STR-46 |
| Anulează | ciorna sau nimic | la fel | `NOTHING`, `REFUSED`, blocaje |
| Refă | nimic (doar structura activă) | la fel | la fel |
| Impactul unei ștergeri | fel, id | `{ ok, impact: { counts, blockers } }` sau `{ ok: false, error }` | `REFUSED`, `NOT_FOUND`, `HAS_CHILDREN` |
| Fă ciornă | `template`, `name` | redirecționare | vezi 5.2.8 |
| Șterge ciornă | `id` | redirecționare | |
| Previzualizează aplicarea | id ciornă | `{ ok, preview }` | `REFUSED`, `NOT_FOUND` |
| Aplică | id ciornă, amprenta | `{ ok, message }` sau erori | STR-51 |
| Previzualizează revenirea | nimic | `{ ok, draft_name, applied_at, by_label, blockers, later_edits }` | STR-52 |
| Revino | nimic | `{ ok, message }` | STR-52 |
| Aplică o schimbare pe eveniment | `id`, `act`, `cod`, `nume`, `fp` | redirecționare la pagina structurii cu `ok=1` sau `e=<coduri>` | STR-53 |
| Anulează ultima schimbare pe eveniment | `id` | redirecționare cu `ok=2` sau `e=` | STR-53 |

**Interogări și mutații GraphQL** (aceleași reguli de acces; la un rol fără drept, o interogare întoarce null, listă goală sau `{ text: "", posts: [], departments: [], truncated: false }` pentru căutare, iar o mutație întoarce `user_errors` cu `{ code: "NEAUTORIZAT", message: "Rolul tău nu are voie să facă asta." }` și nu schimbă nimic; la nivelul porții, clientul, artistul și echipa primesc 403, fără sesiune 401, iar alias sau fragment nu ocolesc poarta):

| Nume | Argumente | Ieșire |
|---|---|---|
| `scena_map` | `department_id` (opțional) | datele hărții (4.3.4) |
| `scena_structure` | nimic | cele 12 direcții cu departamentele (numere de echipe și posturi), fără posturi |
| `scena_department` | `id` | departamentul (modulul 13); permis și prin domeniul unei sesiuni |
| `scena_post` | `id` | post, direcție, departament, echipă, loc, lanț, subordonați, escaladare, decizii (10); permis și prin domeniu |
| `scena_workPoint` | `id` | locul, grupurile de posturi, cei de tură, programul, transporturile, sarcinile, semnalele, deciziile, evenimentele, documentele, insigna |
| `scena_decisions` | `department_id`, `work_point_id`, `post_id`, `limit` (tăiat între 0 și 500, număr întreg) | deciziile, cele mai noi întâi, fiecare cu `superseded_by_id` |
| `scena_search` | `text` | `{ text, posts, departments, truncated }` |
| `scena_renameWorkPoint` | `id`, `name` | `{ work_point, user_errors }` |
| `scena_moveWorkPoint` | `id`, `x`, `z` | `{ work_point, user_errors }` |
| `scena_setDepartmentEnabled` | `id`, `enabled` | `{ department, user_errors }` |
| `scena_proposeDecision` | `what`, `where_work_point_id`, `proposed_by_post_id`, `based_on`, `options` (listă `{label, consequence}`), `informed_post_ids`, `tasks`, `procedure_id` | `{ decision, user_errors }` |
| `scena_decide` | `id`, `decided_by_post_id`, `chosen`, `why`, `changed`, `tasks`, `informed_post_ids` | `{ decision, user_errors }` |
| `scena_supersede` | `id`, `proposed_by_post_id`, `decided_by_post_id`, `chosen`, `why`, `what`, `based_on`, `options`, `changed`, `tasks`, `informed_post_ids` | `{ previous, next, user_errors }` |

Autorul scris în jurnal pentru operațiile de aici este `organizator:demo`.

## 6. Integrări și cazuri limită

### 6.1 Integrări externe și API-uri de browser

Modulul **nu** apelează niciun serviciu extern și nu folosește nicio variabilă de mediu proprie. Depinde de:

| Ce | Pentru ce | Cum se comportă când lipsește |
|---|---|---|
| Magazia de date și jurnalul (modulul 02) | citirea și scrierea tuturor colecțiilor, jurnalul `decision.*`, `workpoint.*`, `structura.*` | Fără ea modulul nu pornește |
| Sursa datelor (modulul 22, setarea „simulator” sau „live”) | eticheta „Date simulate” / „Date live” a deciziilor | Lipsește → implicit simulator |
| Ceasul de control și simularea (modulele 08 și 37) | tura „acum”, momentul hărții, `sim_run` | Lipsește → ora curentă UTC |
| Programul, sarcinile, transporturile (modulul 19) | panoul unui loc, redenumirea unui loc (scena din program, plecarea transporturilor) | Lipsește → panoul nu arată programul |
| Oameni (modulul 12) | titularul real al unui post în pagina postului; blocajele „oameni pe post” pentru evenimente pregătite | Lipsește → titularul inventat |
| Firme, contracte, buget, facturi, stoc (module 15 și 16), mesaje (11), predări (11), Event Control (08), trimiteri (14) | doar pentru lista de blocaje la ștergere și aplicare | Lipsesc → blocajele respective nu apar |
| Salarizare (modulul 16) | numărul și suma rândurilor care pleacă într-o previzualizare | Lipsește → rândul nu apare |
| Poarta de drumuri și sesiunea (modulul 01) | drepturile din secțiunea 2 | Fără ea orice rol ar vedea tot, deci modulul 01 este obligatoriu înainte |

API-uri ale browserului: tragerea cu mouse-ul (evenimentele de tragere HTML) în constructor; evenimente de pointer (mouse, atingere, ciupitură cu două degete) și de rotiță pentru harta plată; API-ul de ecran complet pentru butonul „Ecran complet” (starea e însă în adresă); `ResizeObserver` pentru a ști forma ferestrei hărții; tastatura. Nu se folosește nicio bibliotecă de tragere; harta plată se desenează cu elemente SVG obișnuite. Timpul unei operații de constructor este cel al serverului; browserul arată „Se lucrează…”.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Un departament oprit e ales în filtrul hărții | Filtrul se ignoră (se citește ca „toate”); departamentul nu apare în selector |
| Un loc fără oameni de tură | Inelul lui e gol; `on_duty` este 0; eticheta de acces spune „0 de tură acum” |
| Clădirea de comandă | Nu are niciodată oameni pe hartă (`on_duty` 0); eticheta spune „{n} posturi la comandă” (530) |
| Un id necunoscut în `/consola/punct/[id]` sau `/consola/post/[id]` | Pagina 404 |
| `?dep`, `?punct`, `?post` necunoscute în `/consola/decizii` | Filtrul nu găsește nimic: „Nicio decizie pentru filtrele alese.” |
| `?punct=` gol | Ignorat (filtru neactiv) |
| Decizie cu „propus de” egal cu „hotărăște” | `SELF_APPROVAL`, nimic scris |
| Hotărâre pe decizie deja luată | `ALREADY_DECIDED`; varianta și motivul rămân cum erau |
| Înlocuirea unei decizii deja înlocuite | `ALREADY_SUPERSEDED`: se înlocuiește cea mai nouă |
| Două propuneri la rând | Id-urile cresc: `decizie-0001`, `decizie-0002` |
| Decizie dintr-un ecran (QM, incident, regulă) | Apare în registru, la locul ei, cu `origin`; nu apare de două ori în fluxul live (un singur eveniment `decision.taken`) |
| Decizie scrisă pentru organizator | Apare în fluxul live al organizatorului (titlurile „Decizie propusă”, „Decizie luată”, fiecare cu locul ei), nu în cel al clientului |
| Locul cu 0 decizii | Panoul nu are secțiunea „Decizii luate aici” |
| Redenumire locul cu spații în plus | „  Scena   Principală ” devine „Scena Principală” |
| Mutare cu `x` gol | 0 |
| Un loc nou (scenă din constructor) | Nu are intrare în dispunere; la schimbare de dispunere rămâne neschimbat |
| Constructor: un șef de departament cere altceva decât departamentul lui | `REFUSED`; la `/consola/structura` 403 |
| Constructor: aceeași operație de două ori fără schimbare | Răspuns „Nicio schimbare.”, nimic în jurnal |
| Constructor: o ștergere cu blocaje | Lista blocajelor; nimic nu se șterge; butonul „Șterge definitiv” rămâne dezactivat |
| Constructor: anularea unei editări după o aplicare de ciornă | Nu se mai poate (bariera), „Nu mai e nimic de anulat.” |
| Șablon: nume ciornă gol sau peste 80 | `BAD_NAME`; browserul merge la `?eroare=ciorna` |
| A 7-a ciornă | `TOO_MANY` |
| Aplicare cu o ciornă egală cu structura activă | `NOTHING`; previzualizarea arată „Ciorna e la fel cu structura activă. Nu e nimic de aplicat.” |
| Aplicare după ce ciorna sau structura s-au schimbat | `CHANGED` (amprentă veche) |
| Șablon „Concert în arenă” aplicat pe structura de pornire | Previzualizarea arată peste 100 de posturi scoase și blocaje; aplicarea e refuzată cu lista; structura rămâne neschimbată, nu se păstrează nimic |
| Șablon „Conferință” | Previzualizarea e „prea mare” pentru structura păstrată (`too_big`), deci nu se poate aplica |
| Eveniment pregătit fără șablon | Pagina cere alegerea șablonului; formularele nu apar |
| Eveniment pregătit: ștergere de post cu om pe el | Blocaj `holder`: „Oameni pe posturile care ar dispărea: {n}. Mută-i întâi din pagina Oameni.” |
| Un browser fără WebGL sau cu „mai puțină mișcare” | Harta plată e cea afișată (modulul 07); harta nu cade |
| Fereastră sub 800 px înălțime în ecran complet | Numerele și panoul din dreapta pornesc pliate |
| Un clic după tragerea hărții | Clicul care urmează unei trageri se aruncă (nu deschide zona sau locul de sub cursor) |
| Dublu clic pe un loc, o zonă, un link sau un buton | Nu apropie; doar pe teren gol, factor 2 |

### 6.3 Precizări (câștigă peste secțiunile de mai sus)

1. **Cum se numără oamenii „de tură acum”** pe hartă: ora UTC a momentului dat hărții (ceasul demo), nu ora locală a browserului; pagina postului folosește ora curentă reală, nu ceasul demo.
2. **Fusul orar al datelor** din fișa unei decizii și din „Ultimele evenimente” este Europe/Bucharest; ora din jurnalul constructorului este cea din marcajul ISO (UTC, caracterele 11 până la 16).
3. **Ce înseamnă „sesiune legată de un post”**: sesiunea unui om din echipă care a intrat prin linkul sau codul QR al postului (modulul 01). Poarta de drumuri nu citește nivelul postului: lasă drumul `/consola/structura/constructor` pentru orice sesiune de post cu subiect valid (și pentru un post care nu mai există), iar pagina decide (404 dacă nu e șef de departament). O sesiune de post fără post (subiectul „-”) este refuzată la poartă.
4. **Constructorul în ciornă**: în ciornă nu există „Refă” (butonul lipsește). Comanda de la tastatură Ctrl+Shift+Z nu trebuie să refacă nimic pe structura activă din interiorul unei ciorne (în aplicația demo ea apelează refacerea structurii active, ceea ce e o scăpare: la rebuild comanda trebuie ignorată în ciornă).
5. **Un executant mutat „sub un post”** poate fi mutat doar sub un șef de echipă (sau, între executanți, sub alt executant) și nu poate depăși echipa lui decât prin mutarea la o echipă.
6. **Locul unui post nou** în constructor nu se mută odată cu mutarea postului între echipe: mutarea schimbă șeful, echipa, departamentul și direcția, nu `work_point_id`.
7. **Ordinea listelor**: direcțiile după număr; departamentele după cod (comparație de text); echipele în ordinea creării; posturile unei echipe, în arbore, după id cu comparație numerică pe fragmente („30a.2” înaintea lui „30a.10”); decizii după `created_at` descrescător, apoi id descrescător; scenele din panoul „Scene” după id cu comparație numerică; ciornele după `created_at` descrescător.
8. **`limit` la decizii**: pagina cere cel mult 100; operația GraphQL taie la 0 până la 500; fără limită, 200.
9. **Zona deschisă și panourile din părți** (`free`, acoperirea din dreapta): `free` este partea din lățime pe care panoul din stânga o lasă liberă (1 = niciun panou); partea acoperită la stânga = 1 − `free`, tăiată între 0 și 0,6; acoperirea din dreapta tăiată între 0 și 0,6; banda liberă cel puțin 0,25. Testele: fără panouri zona stă la 0,5 din lățime; cu stânga 30% la 0,65; cu stânga 30% și dreapta 25% la 0,525; doar dreapta 25% la 0,375; zona de 24 × 50 unități la 85% are foaia de aproximativ 59 de unități înălțime (între 50/0,9 și 50/0,8), centrul zonei sector-4 la (84; 33).
10. **Dicționarul mesajelor constructorului în engleză.** Mesajele serverului sunt românești. În engleză se arată prin tabelele de mai jos; ce nu e în ele rămâne în română. Numele, codurile și numerele rămân. Tabel 1, fraze fixe:

| RO | EN |
|---|---|
| Nu ai voie să schimbi structura. | You may not change the structure. |
| Schimbarea cerută nu se înțelege. | The requested change could not be understood. |
| Nu înțeleg ce vrei să ștergi. | It is not clear what you want to delete. |
| Nu s-a putut. | It could not be done. |
| Nu s-a putut aplica. | It could not be applied. |
| Asta nu se mută din arbore. | This cannot be moved from the tree. |
| Ciorna e la fel cu structura activă: nu e nimic de aplicat. | The draft is the same as the active structure: there is nothing to apply. |
| Ciorna nu există. | The draft does not exist. |
| Ciorna sau structura s-au schimbat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă. | The draft or the structure changed since the preview. Look again at what changes, then confirm. |
| Clădirea de comandă nu se șterge. | The command building cannot be deleted. |
| Departamentul are deja prea multe subdepartamente. | The department already has too many sub-departments. |
| Direcția nu are director și structura nu are director general: nu am cui să raportez șeful departamentului. | The division has no director and the structure has no managing director: there is nobody for the head of the department to report to. |
| Doar organizatorul și proprietarul aplică o ciornă pe evenimentul activ. | Only the organiser and the owner apply a draft to the active event. |
| Doar organizatorul și proprietarul editează ciornele. | Only the organiser and the owner edit drafts. |
| Doar organizatorul și proprietarul fac structuri pentru alte evenimente. | Only the organiser and the owner make structures for other events. |
| Doar organizatorul și proprietarul pot reveni la structura anterioară. | Only the organiser and the owner can go back to the previous structure. |
| Doar organizatorul și proprietarul șterg ciornele. | Only the organiser and the owner delete drafts. |
| Nicio scenă nu are echipă tehnică de copiat. | No stage has a technical team to copy. |
| Nu ai voie să schimbi asta. | You may not change this. |
| Nu ai voie să schimbi asta: șeful unui departament editează doar sub departamentul lui, iar organizatorul și proprietarul tot. | You may not change this: the head of a department edits only under their own department, the organiser and the owner everything. |
| Nu există o structură anterioară de restaurat. | There is no previous structure to restore. |
| Nu mai e nimic de anulat. | There is nothing left to undo. |
| Nu mai există coduri de departament libere (01 până la 99). | There are no free department codes left (01 to 99). |
| Operație necunoscută. | Unknown operation. |
| Postul acesta nu e într-o echipă. | This post is not in a team. |
| Poți anula sau reface doar schimbările tale. | You can undo or redo only your own changes. |
| Schimbarea e prea mare ca structura de dinainte să se poată păstra și restaura în demo. Fă ciorna mai mică. | The change is too large for the earlier structure to be kept and restored in the demo. Make the draft smaller. |
| Sub un șef de departament sau mai sus se adaugă o echipă (un subdepartament), nu un post. | Under a head of department or above, a team (a sub-department) is added, not a post. |
| Sub un șef de departament stau șefii de echipă ai departamentului lui: mută echipa într-un subdepartament. | Under a head of department sit the team leads of that department: move the team into a sub-department. |
| Subdepartamentul nu există. | The sub-department does not exist. |
| Un departament se adaugă sub o direcție. | A department is added under a division. |
| Un departament se mută sub o direcție. | A department is moved under a division. |
| Un post nu poate răspunde unui post de sub el: ar ieși un cerc. | A post cannot answer to a post below it: that would make a circle. |
| Un post se adaugă sub un subdepartament sau sub un alt post. | A post is added under a sub-department or under another post. |
| Un post se mută într-un subdepartament sau sub alt post. | A post is moved into a sub-department or under another post. |
| Un subdepartament se adaugă sub un departament. | A sub-department is added under a department. |
| Un subdepartament se mută într-un departament. | A sub-department is moved into a department. |
| Șablonul nu există. | The template does not exist. |
| Proprietar / Organizator (autorii din jurnal) | Owner / Organiser |
| Nicio schimbare. | No change. |
| Nu se poate. | It cannot be done. |
| Nu mai e nimic de refăcut. | There is nothing left to redo. |
| Ultima schimbare a fost anulată. | The last change was undone. |
| Ultima schimbare a ciornei a fost anulată. | The last change of the draft was undone. |
| Niciun post nu e în vârful structurii. | No post is at the top of the structure. |
| Departamentul are un buget alocat. | The department has an allocated budget. |
| Are mișcări sau cereri de stoc pe registru. | It has stock movements or requests on the register. |
| Șefii de departament, directorii și directorul general nu se mută: se schimbă prin structura de deasupra lor. | Heads of department, directors and the managing director are not moved: they change through the structure above them. |

Tabel 2, forme cu nume sau numere (numele, codurile și numerele sunt păstrate; pentru numărători, singular sau plural după număr):

| Formă RO | EN |
|---|---|
| {Direcția/Departamentul/Subdepartamentul} „{a}” se numește acum „{b}”. | {Division/Department/Sub-department} "{a}" is now called "{b}". |
| Postul „{a}” ({id}) se numește acum „{b}”. | Post "{a}" ({id}) is now called "{b}". |
| Locul „{a}” se numește acum „{b}”. | Place "{a}" is now called "{b}". |
| Departament nou „{n}” ({cod}) sub „{d}”, cu șeful lui. | New department "{n}" ({cod}) under "{d}", with its head. |
| Subdepartament nou „{n}” în „{d}”, cu un șef de echipă. | New sub-department "{n}" in "{d}", with a team lead. |
| Post nou „{t}” ({id}), șef de echipă în „{e}”. | New post "{t}" ({id}), team lead in "{e}". |
| Post nou „{t}” ({id}) sub „{s}”. | New post "{t}" ({id}) under "{s}". |
| Scenă nouă „{n}”, cu echipa tehnică din „{m}”: {p} posturi în {e} echipe. | New stage "{n}", with the technical team of "{m}": {p} posts in {e} teams. |
| Postul „{t}” ({id}), cu titularul lui {h}, răspunde acum lui „{s}” ({id}). | Post "{t}" ({id}), with its holder {h}, now reports to "{s}" ({id}). |
| Subdepartamentul „{n}” ({k} posturi) e acum în „{d}”. | Sub-department "{n}" ({k} posts) is now in "{d}". |
| Departamentul „{n}” ({k} posturi) e acum în direcția „{d}”. | Department "{n}" ({k} posts) is now in the division "{d}". |
| Șters {postul/locul/subdepartamentul/departamentul/direcția} „{n}” (…) cu {k} posturi. | Deleted {the post/the place/the sub-department/the department/the division} "{n}" (…) with {k} posts. |
| Anulat: … / Refăcut: … | Undone: … / Redone: … |
| Ciorna „{n}” e acum structura evenimentului activ. | The draft "{n}" is now the structure of the active event. |
| Structura de dinaintea ciornei „{n}” e din nou cea activă. | The structure from before the draft "{n}" is the active one again. |
| Ciorna are schimbări care nu se mai aplică ({m}). Repar-o înainte. | The draft has changes that no longer apply ({m}). Fix it first. |
| Structura a fost schimbată de {k} ori după aplicare. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo. | The structure was changed {k} times after the apply. Reverting would undo more than the apply; it cannot be done in the demo. |
| Sunt deja {k} ciorne: șterge una înainte să faci alta. | There are already {k} drafts: delete one before making another. |
| O ciornă ține cel mult {k} de schimbări; fă una nouă din șablon. | A draft holds at most {k} changes; make a new one from the template. |
| Postul {id} există deja: alege alt număr pentru scenă. | Post {id} already exists: choose another number for the stage. |
| Departamentul „{n}” nu are șef căruia să-i raporteze echipa / echipele. | The department "{n}" has no head for the team / teams to report to. |
| Subdepartamentul „{n}” nu are șef de echipă: adaugă unul, apoi mută postul. | The sub-department "{n}" has no team lead: add one, then move the post. |
| „{a}” nu e de nivel mai înalt decât „{b}”. | "{a}" is not of a higher level than "{b}". |
| „{t}” ({id}) are {k} subordonat/subordonați: mută-i sau șterge-i întâi. | "{t}" ({id}) has {k} report/reports: move or delete them first. |
| Schimbarea lasă structura nevalidă: {m} | The change leaves the structure invalid: {m} |
| Nu se poate șterge: {m}. / Nu se poate aplica: {m} / Nu se poate reveni: {m} | It cannot be deleted: … / It cannot be applied: … / It cannot be reverted: … |
| {Direcția/Departamentul/Subdepartamentul/Postul/Punctul de lucru} {x} nu există. | {Division/Department/Sub-department/Post/Work point} {x} does not exist. |
| {Departamentul/Postul} {x} există deja. | {Department/Post} {x} already exists. |
| Scrie un nume de cel mult {k} de caractere. | Write a name of at most {k} characters. |
| Departamentul „{n}” nu are șef. | The department "{n}" has no head. |
| Departamentul „{n}” nu are șef: adaugă întâi un șef, apoi o echipă. | The department "{n}" has no head: add a head first, then a team. |
| Există deja un loc cu numele „{n}”. | There is already a place named "{n}". |
| Mesajele de validare (STR-41) | aceleași propoziții în engleză: „Post "{t}" ({id}) reports to a post that no longer exists.”, „… has the boss "{s}", who is not of a higher level.”, „… has no division.”, „… is in a department that does not exist.”, „… is in a sub-department that does not exist.”, „… is in a different department from its team.”, „… stands at a work point that does not exist.”, „{k} posts report to nobody; there must be exactly one.”, „The chain of bosses closes in a circle at post {id}.”, „The sub-department "{n}" has no department.”, „The department "{n}" has no division.”, „The head of the department "{n}" has no holder.”, „The sub-department "{n}" has no post.” |
| Blocajele din 5.3 | aceleași propoziții în engleză, de exemplu „{k} holders are on shift now ({nume}). Wait for the end of the shift or move the post.”, „{k} posts are sent elsewhere by Event Control now ({nume}).”, „It appears in the chain of {k} open issues in Event Control.”, „It appears in {k} recorded decisions; the register is not deleted, so the post stays.”, „It appears in the message history ({k} messages, {m} threads); the history is not rewritten.”, „{k} acts of the programme play on this stage.”; „… și încă {n}” devine „… and {n} more” |

11. **Telefonul**: nicio pagină a modulului nu are derulare pe orizontală sub 768 px; arborele constructorului are un meniu „…” pentru deschiderea nivelurilor; butonul de aplicare a ciornei stă lipit jos.
12. **Cuvinte care nu se traduc**: „Event Control”, „QM”, „Beach, Please! Stage”, numele de locuri ale dispunerii, numele firmelor inventate, titlurile posturilor și numele titularilor inventați rămân identice în ambele limbi.
13. **Ce nu e un fapt al acestui modul** (și nu se inventează aici): umplerea sectoarelor, gravitatea alertelor, mulțimea, camerele, evacuarea și harta de căldură sunt calculate în alte module; harta plată le primește ca parametri.
14. **Dacă un test de mai jos și o frază din secțiunile 3 până la 5 par să nu se potrivească, testul câștigă.**

## 7. Criterii de acceptare

Datele sunt cele din 4.5; „magazia standard” înseamnă o stocare cu structura de pornire și datele de pornire ale celorlalte module, pe dispunerea Beach (cu excepția grupurilor care spun „generică”, adică aceeași stocare cu dispunerea „Teren generic” aplicată).

### 7.1 Grupul de teste «datele de pornire ale structurii»

1. Dacă se pornește aplicația cu stocare goală, atunci există exact 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi, 48 de puncte de lucru, 8 proceduri, iar marca `structura_seed_version` este 1.
2. Dacă semănarea rulează a doua oară peste o stocare deja semănată, atunci nu se scrie nicio modificare și instantaneul stocării este identic cu cel de dinainte.
3. Dacă un organizator oprește departamentul `dep-63` și semănarea rulează din nou, atunci `dep-63` rămâne oprit.
4. Dacă o stocare salvată de o versiune veche (cu alte colecții de structură, fără marca de versiune) primește semănarea, atunci vechile departamente, echipe, locuri, persoane și asignări dispar, rămân 84 de departamente, 959 de posturi, 48 de locuri, marca de versiune e 1, iar vechile colecții nu mai apar nici în instantaneul următor.
5. Dacă același upgrade rulează peste o stocare cu program legat de numele vechi al unei scene, atunci scena din program primește numele „Beach, Please! Stage”, legătura `scena-1`, iar nicio scenă din program nu se mai numește „Scenă 1”.
6. Dacă o stocare veche nu are nicio colecție de structură, atunci prima rulare a semănării îi dă cele 959 de posturi.

### 7.2 Grupul de teste «legăturile dintre posturi»

7. Dacă se cer posturile fără șef, atunci rezultatul este exact `DG`, iar fiecare alt post are un șef care există.
8. Dacă se urmărește lanțul de șefi al fiecărui post, atunci nu există nicio buclă și fiecare lanț se termină în `DG`.
9. Dacă se verifică fiecare post, atunci are direcție și punct de lucru existente; departamentul și echipa există când sunt date; lipsa echipei apare doar la nivelurile direcție generală, director de direcție și șef de departament; există 11 directori de direcție și 83 de șefi de departament.
10. Dacă se caută „Director general”, atunci există un singur post, `DG`, cu nivel direcție generală, `dir-1`, `dep-01`, la `central`.

### 7.3 Grupul de teste «datele inventate»

11. Dacă se iau titularii celor 959 de posturi, atunci sunt 959 de nume diferite, toate sintetice, de câte două cuvinte.
12. Dacă se citește înlocuitorul, atunci de la șeful de echipă în sus există și diferă de titular, iar la execuție este nimic.
13. Dacă se citesc angajatorii, atunci posturile de la `central` au „Organizator”, furnizorii de pe teren sunt exact cei din 4.5.10 fără „Medic Demo Doi SRL”, toți conțin „Demo” și se termină în „SRL”, departamentul 47 are doar „Paza Demo Unu SRL”, 63 doar „Curat Demo Cinci SRL”, 64 doar „Sanitar Demo Șase SRL”.
14. Dacă se numără turele pe loc, atunci `central` are doar „birou”, iar fiecare alt loc are doar A, B, C cu diferența dintre cea mai mare și cea mai mică numărătoare cel mult 1.
15. Dacă se cere cine e de tură la 03:30, 08:30, 12:30, 16:30, 20:30 și 23:30 UTC, atunci tipurile de tură sunt respectiv {C}, {A}, {A, birou}, {B, birou}, {B}, {C}.
16. Dacă un departament e oprit, atunci nimeni din el nu mai e de tură (departamentul 63 avea oameni de tură la 12:30 înainte).

### 7.4 Grupul de teste «punctele de lucru pe terenul nostru» și «programul legat de ele»

17. Dacă dispunerea e „generică”, atunci fiecare loc are exact poziția din dispunerea generică (4.5.5): `scena-1` (50; 12) cu numele afișat „Scenă 1” și fără zonă, `central` (90; 90), `stand-6` (42; 80), `bloc-sanitar-8` (64; 90); există 48 de intrări.
18. Dacă dispunerea e Beach, atunci scenele din program poartă exact numele „Beach, Please! Stage” (`scena-1`), „Essence Stage” (`scena-2`), „Nibiru Arena” (`scena-3`), „The Fool Stand-up Comedy” (`scena-4`), iar un act „Trupa Nisipul Cântă” există.
19. Dacă se citesc transporturile și sarcinile unui act, atunci un transport are `work_point_id` `scena-1` și toate sarcinile legate de un act al scenei au `scena-1`.

### 7.5 Grupul de teste «propunerea», «decizia», «înlocuirea» (registrul)

20. Dacă se propune „Reluăm setul după pauză?” la `scena-1` de `30a.1` cu două variante, atunci decizia are id `decizie-0001`, nu are hotărâtor, ales, dată sau înlocuire, are 2 variante, jurnalul are `decision.proposed` cu `decision_id` și `work_point_id`, iar următoarea propunere are id `decizie-0002`.
21. Dacă „ce” e „  ” sau nu sunt variante sau varianta are doar spații, atunci eroarea e `WHAT_REQUIRED` sau `OPTIONS_REQUIRED`; locul necunoscut dă `WORK_POINT_NOT_FOUND`, propunătorul necunoscut `POST_NOT_FOUND`, un informat necunoscut o eroare, o procedură necunoscută `PROCEDURE_NOT_FOUND`, și nu există nicio decizie în registru.
22. Dacă `30a.1` încearcă să hotărască propria decizie, atunci răspunsul e `SELF_APPROVAL` și decizia rămâne deschisă.
23. Dacă `F63` (șeful curățeniei) sau `30a.2` (alt Stage Manager) hotărăște decizia lui `30a.1`, atunci răspunsul e `NOT_ENTITLED`, decizia rămâne deschisă și nu există `decision.taken` în jurnal.
24. Dacă `D5` hotărăște cu varianta „Mută cu o oră”, motivul „Publicul rămâne în siguranță.”, „ce s-a schimbat” „Setul începe cu o oră mai târziu.”, sarcina „Anunță publicul” și informatul `F5`, atunci decizia are `decided_by_post_id` `D5`, `chosen`, `why`, `decided_at` egal cu momentul, `informed_post_ids` [`F5`], `tasks` [„Anunță publicul”], iar jurnalul are `decision.taken` cu `post_id` `D5` și `work_point_id` `scena-1`.
25. Dacă decizia urmează o procedură care numește hotărâtorul (headliner întârziat, propusă de `23a.1.1.1`, hotărâtor `F20`), atunci `F20` poate hotărî chiar dacă nu e în lanț; dacă decizia urmează „Întrerupere de spectacol” (text care conține „Stage Manager”) și hotărâtorul e `F63`, atunci răspunsul e `NOT_ENTITLED`.
26. Dacă decizia e luată sau necunoscută, hotărâtorul necunoscut, varianta „Altceva”, motivul gol, atunci erorile sunt respectiv `ALREADY_DECIDED`, `DECISION_NOT_FOUND`, `POST_NOT_FOUND`, `CHOSEN_NOT_AN_OPTION`, `WHY_REQUIRED`, iar varianta rămâne cea aleasă prima dată.
27. Dacă se informează `F5` de două ori înainte de hotărâre, atunci lista are `F5` o singură dată; un post necunoscut e refuzat; după hotărâre informarea dă `ALREADY_DECIDED`.
28. Dacă se înlocuiește o decizie luată cu una nouă (propune `30a.1`, hotărăște `DG`, varianta „Anulează”, motiv „S-a schimbat vremea.”), atunci cea nouă are `supersedes_id`, `decided_by_post_id` `DG` și `where` `scena-1`; cea veche e identică caracter cu caracter cu cea de dinainte; sunt 2 decizii; `decision.superseded` e în jurnal cu `supersedes_id`.
29. Dacă înlocuirea are aceleași persoane ca propunător și hotărâtor, un hotărâtor din afara lanțului, o variantă din afara listei sau o decizie necunoscută, atunci erorile sunt `SELF_APPROVAL`, `NOT_ENTITLED`, `CHOSEN_NOT_AN_OPTION` și eșec, și nu se scrie nimic; a doua înlocuire a aceleiași decizii dă `ALREADY_SUPERSEDED`; înlocuirea uneia deschise dă `NOT_DECIDED`.
30. Dacă se caută în modulul de decizii vreun nume cu „delete”, „remove”, „edit” sau „update”, atunci nu există niciunul.

### 7.6 Grupul de teste «jurnalul deciziilor» și «deciziile în paginile structurii»

31. Dacă un artist raportează o întârziere de 120 de minute și organizatorul hotărăște incidentul, atunci registrul are o decizie cu `where` `scena-1`, propunător `23a.1.1.1`, hotărâtor `F20`, varianta care începe cu „Mută cu”, ce conține „Trupa Nisipul Cântă”, cel puțin 1 variantă, cel puțin 4 sarcini, informați `F25`, `F28`, `F75`, `F56`; jurnalul are un `decision.taken` cu sursa „incident”; filtrul pe `scena-1` o găsește.
32. Dacă se schimbă regula „checkin.fee” la 15, atunci registrul are o decizie cu `where` `central`, propunător `F7`, hotărâtor `D2`, varianta „Schimbă în 15” și „ce s-a schimbat” care conține „checkin.fee”; o schimbare cu valoarea „  ” nu scrie nimic; filtrul pe `scena-1` nu o găsește.
33. Dacă există o decizie la `scena-1` (propusă de `30a.1`, hotărâtă de `D5` cu informatul `F5`, la 12:00) și alta la `poarta-1` (propusă de `54a.1` la 13:00), atunci lista completă e [a doua, prima]; filtrul pe `scena-1` dă prima; pe `dep-30` prima; pe `dep-54` a doua; pe post `D5` și pe post `F5` prima; pe un post necunoscut nimic; cu `limit` 1 un singur rând.
34. Dacă un organizator propune și hotărăște, atunci fluxul live al organizatorului primește „Decizie propusă” și „Decizie luată”, ambele cu `work_point_id` `scena-1`, fluxul clientului primește nimic, iar o decizie înregistrată de un ecran adaugă un singur eveniment (2 în total pentru organizator).
35. Dacă o decizie e luată la `scena-1`, atunci panoul locului `scena-1` o listează, `scena-2` nu, pagina departamentului `dep-30` o listează, `dep-63` nu, pagina postului `D5` o listează.
36. Dacă se parsează variantele „Reluăm setul | Publicul rămâne”, „Oprim”, „ | nimic” și „A | b | c”, atunci rezultatul e [„Reluăm setul” cu „Publicul rămâne”], [„Oprim” cu consecința goală], [„A” cu „b | c”], iar lista goală dă nimic.

### 7.7 Grupul de teste «arborele», «un post», «un departament», «un punct de lucru», «oamenii de pe teren», «datele hărții», «căutarea» (pe dispunerea generică)

37. Dacă se citește arborele, atunci sunt 12 direcții numerotate de la 1 la 12, 84 de departamente, 168 de subdepartamente, iar suma posturilor departamentelor plus 11 este 959; prima direcție se numește „Conducere și coordonare” cu conducătorul „Director general”; departamentele nu conțin lista posturilor.
38. Dacă se citește postul `30b.5.1.1`, atunci titlul e „Operator cue sheets”, lanțul e [`30b.5`, `F30`, `D5`, `DG`], nu are subordonați, locul e „Scenă 5”, departamentul are codul 30, echipa se numește „Comenzi spectacol”, escaladarea are situația „comandă neconfirmată” și destinația conține „Event Control”.
39. Dacă se citește `F30`, atunci are peste 5 subordonați, toți cu `boss_id` `F30`, lanțul [`D5`, `DG`]; `DG` are lanț gol și îl are subordonat pe `D2`; un id necunoscut dă `POST_NOT_FOUND` fără excepție.
40. Dacă se citește `dep-63` la 12:30, atunci codul e 63, numele „Curățenie”, direcția „Baruri, alimentație și mediu”, șeful `F63` „Manager curățenie”, echipele „Zone publice” și „Spații interioare”, prima echipă are șeful „Șef echipă curățenie public”, departamentul are 24 de posturi (23 în echipe), `63a.1.1.1` este la „Sector 1” cu angajatorul „Curat Demo Cinci SRL” și sintetic, iar cei de tură sunt de tura A sau birou.
41. Dacă `dep-63` e oprit, atunci pagina lui răspunde `DEPARTMENT_DISABLED`; un id necunoscut dă `DEPARTMENT_NOT_FOUND`; departamentul `dep-23` are cel puțin o sarcină deschisă.
42. Dacă se citește `scena-2` la 12:30, atunci are 39 de posturi grupate pe departamentele 23, 29, 30, 31, 32, 33, 35, 47 (29 are 6), cei de tură sunt toți de tura A, programul există și toate actele lui au scena „Scenă 2” (generică), iar la 02:30 cei de tură sunt toți de tura C.
43. Dacă se citește `scena-1` la 8 iulie 2027, 21:45 UTC, atunci cântă „Trupa Nisipul Cântă” și azi sunt cel puțin 2 acte; la 7 iulie 2027, 10:00 UTC urmează „Formația Ceasul Verde”.
44. Dacă două anunțuri de artist (unul în viitorul clipei) sunt scrise, atunci evenimentele locului sunt ordonate descrescător după moment, nu conțin nimic din viitor și primul e de tip „artist.reported”.
45. Dacă se citește `bar-3` la 12:30, atunci nu are program și are 5 posturi; `central` are 530.
46. Dacă un artist anulează, atunci insigna locului crește cu 1 (semnale), panoul are un semnal cu „nu mai poate ajunge”, total = semnale + sarcini, primul eveniment e „artist.reported”, iar `scena-2` rămâne la 0 semnale.
47. Dacă id-ul locului e necunoscut, atunci rezultatul e nimic; dacă `dep-29` e oprit, atunci `scena-2` are 33 de posturi și nu mai are grupul 29.
48. Dacă se cer oamenii de pe teren la 03:10, 08:10, 12:10, 16:10, 20:10, 23:10 UTC, atunci sunt peste 100 la fiecare oră, niciunul de la `central`, fiecare cu locul egal cu locul postului.
49. Dacă se filtrează după `dep-63`, atunci toți sunt din `dep-63` și sunt mai puțini decât toți; un departament necunoscut nu dă pe nimeni; curățenia are oameni în `sector-1` până la `sector-4` la 03, 08, 12, 16, 20.
50. Dacă se citesc datele hărții la 12:30, atunci sunt 48 de locuri, `central` are `on_duty` 0, `posts` 530 și poziția (90; 90) pe generică, toți oamenii sunt aprinși, nu sunt de la `central`, numărul lor e egal cu numărul oamenilor de pe teren, `central_posts` 530, niciun departament ales, `by_work_point` gol, toate departamentele din selector au oameni, iar JSON-ul are sub 80.000 de caractere.
51. Dacă se alege `dep-63`, atunci cei aprinși sunt doar din `dep-63`, unii sunt stinși, locurile din `by_work_point` sunt „Sector 1” până la „Sector 4”, suma lor e numărul celor aprinși, iar un departament necunoscut dă `department_id` nul.
52. Dacă se caută numele unui titular scris cu litere mari sau fără diacritice, atunci postul se găsește; „cue sheets” dă peste 3 posturi, toate cu titlul care conține „cue sheets”; „curatenie” dă exact `dep-63`; „63” îl conține; „a”, „   ” și „xqzxqzxqz” nu dau nimic; „agent” dă cel mult 40 de rezultate și `truncated` adevărat.

### 7.8 Grupul de teste «mutarea», «redenumirea», «un departament pornit sau oprit» (pe dispunerea generică), «colecțiile structurii», «stocare la distanță»

53. Dacă se mută `scena-1` la (150; -20), atunci poziția e (100; 0); la (33,349; 66,66) e (33,3; 66,7); jurnalul are `workpoint.moved` cu subiect `workpoint:scena-1`.
54. Dacă un loc e mutat și redenumit și stocarea se salvează și se încarcă, atunci `scena-1` are (33,3; 66,7), numele afișat „Scena principală” și numele din document „Scenă 1”, iar locurile sunt tot 48.
55. Dacă poziția nu e număr (NaN, infinit) sau locul e necunoscut, atunci erorile sunt `BAD_POSITION` și `WORK_POINT_NOT_FOUND`, iar locul rămâne la (50; 12) pe generică.
56. Dacă `scena-1` e redenumit „  Scena   Principală ”, atunci numele afișat e „Scena Principală”, numele din document rămâne „Scenă 1”, toate actele de program ale locului au scena „Scena Principală”, un transport pleacă din „Scena Principală”, nicio scenă din program nu mai e „Scenă 1”, iar `DG` rămâne la `central`; nume gol, de 200 de caractere sau loc necunoscut dau eroare.
57. Dacă semănarea rulează după o redenumire a lui `scena-2` („Scena de lângă lac”), atunci actele lui rămân pe numele nou.
58. Dacă se oprește `dep-07`, atunci secțiunile ascunse sunt exact „juridic”; după `dep-52` și „anti-frauda”, „juridic”, „lansare”; după repornirea lui 07, „anti-frauda” și „lansare”; un departament necunoscut dă eroare; jurnalul are 3 evenimente `department.toggled`.
59. Dacă se creează stocarea goală, atunci colecțiile `directions`, `departments`, `subdepartments`, `posts`, `work_points`, `procedures`, `decisions` sunt în lista de nume și au dimensiunea 0; un loc trece prin instantaneu și înapoi; fiecare fel de loc are un nume; cele 959 de posturi trec întregi prin JSON și rămân egale, posturile ocupă sub 260 KB, instantaneul sub 700 KB.
60. Dacă o stocare la distanță a fost salvată de o versiune veche, atunci prima citire îi dă 959 de posturi, 84 de departamente, nu mai are vechiul `dep:tehnic`, versiunea rândului crește de la 7 la 8, rândul salvat are 959 de posturi și nu mai are vechea colecție de locuri; a doua citire nu mai scrie.

### 7.9 Grupul de teste «zonele terenului», «geometria unei zone», «faptele publice» (cu panoul unei zone, descris în modulul 08)

61. Dacă se cer zonele Beach, atunci fiecare are nume, tip, cel puțin 4 puncte; numele includ „Drop-off”, „Perimetrul festivalului”, „Zona VIP vest”, „Hype Play”, „Amusement Park”, „Spital de campanie”, „Camping”, „Parcare mare”, „Parcare mică”, „Stația de autocare”, „Heliport”, „Food Corner centru”, „Food Corner nord”; 4 zone au tipul „Sector”; id-urile sunt unice; nicio zonă nu e drum, cale ferată, gară, plajă sau mare.
62. Dacă se verifică incinta, atunci „Camping” și „Parcare mare” nu sunt înăuntru, „Zona Beach, Please! Stage” e; punctul (2; 1) e în perimetru; perimetrul conține 48 de locuri.
63. Dacă se cer gardurile, atunci sunt peste 80 de segmente; niciun segment „main” nu are mijlocul la mai puțin de 3 unități de cele două intrări (2; 1) și (96; 93); există un segment „main” lângă (50; 0); peste 40 sunt „light”; pe dispunerea generică nu există niciunul.
64. Dacă se citesc faptele publice, atunci „Camping” are „Operator”, „Parcelă pentru cort propriu”, „Loc pentru campervan”, „Tipuri de cazare”, „Operator: LUN.R CAMP”, „Capacitate: nepublicată”; perimetrul are valorile „aprox. 21 hectare” și „aprox. 150.000 (anunțat de organizatori)”; autobuzele au „peste 100 de autobuze”; parcările și drop-off au etichetele „Ce spune ghidul” și „Capacitate”; heliportul doar capacitatea nepublicată cu sursa „organizatorii nu au anunțat-o”; „Drop-off” are tipul „Drop-off” și nu e în incintă; fiecare fapt are sursă; panoul zonei camping are 6 fapte.
65. Dacă se compară locurile unei zone după browser și după server, atunci pentru fiecare zonă (fără perimetru) mulțimile coincid.
66. Dacă se verifică geometria, atunci (5; 5) e în pătratul de 10, (15; 5) nu; chenarul pătratului e [0; 0; 10; 10]; `zona:camping` are parametrul „camping”; „camping” și „zona:camping” găsesc zona; „sector-2” găsește „Zona Nibiru Arena”; „perimetru” și nimic nu găsesc nimic.
67. Dacă se deschide un loc din tot festivalul, atunci `bar-7` merge în `sector-4`, `scena-1` în `sector-1`, `poarta-1` în nicio zonă.
68. Dacă panoul zonei `sector-1` e cerut pentru o suprafață de 22:14 cu o creștere de aglomerare, atunci arată oamenii, problema „sector_aglomerat:sector-1” și cifrele live; pentru `zona:parcare-mare` nu are personal, probleme sau cifre inventate; o sesiune cu domeniu vede doar oamenii și problemele ei, iar altele apar doar ca „Există o problemă aici. Se ocupă: Crowd management”.

### 7.10 Grupul de teste «dispunerea Beach, Please! 2026»

69. Dacă se pornește cu stocarea standard, atunci dispunerea e „beach-please-2026”, sunt 48 de locuri și 959 de posturi.
70. Dacă se citesc numele afișate, atunci sunt cele din tabelul 4.5.5 (de exemplu `scena-5` „Eclipse Music Spot”, `bar-8` „Coffee / Bar”, `stand-1` „Food Corner 1”, `magazin-3` „Nibiru Merch Store”, `central` „Comandă”), iar `bar-2` rămâne „Bar 2” și `stand-6` „Food Corner 6”.
71. Dacă se verifică pozițiile, atunci toate sunt între 0 și 100 și două locuri nu stau la mai puțin de 2 unități; scenele și porțile au coordonatele din tabel (`scena-1` (24; 79), `scena-2` (88; 18), `scena-3` (55; 81), `scena-4` (74; 60), `scena-5` (59; 33), `scena-6` (30; 40), `poarta-1` (2; 1), `poarta-2` (7; 5), `poarta-3` (96; 93), `poarta-4` (91; 90)); fiecare loc din structură are intrare în dispunere, care are 48 de intrări.
72. Dacă se verifică sectoarele, atunci sunt 4, fiecare cu zonă, cu centrul înăuntrul zonei și cu cel puțin o scenă sau un stand în zonă.
73. Dacă se citesc scenele, atunci `scena-1` și `scena-3` sunt „mare”, `scena-2` „medie”, `scena-4` „acoperita”, `scena-5` și `scena-6` „platforma”, iar `scena-1` și `scena-3` privesc spre `n`, `scena-2` spre `sw`.
74. Dacă se citește programul, atunci scenele lui sunt exact cele patru nume noi.
75. Dacă se citește decorul, atunci toate cele 29 de feluri (de la `sea` la `town`) există; marea e la est de 104; gara se numește „Gara Costinești”; campingul e la nord (z negativ); roata e la (26; 32); turnul Lidl la (45; 52); cablul turnului are punctele [[45; 52], [34; 37]]; heliportul la (-38; -4); există 5 puncte „topup” și 4 sensuri giratorii; parcarea mare are 3 rânduri; DN 39 începe sub x -72; niciun id de decor nu e id de loc; dispunerea generică nu are puncte.
76. Dacă o stocare de pe dispunerea generică fără mărcile de dispunere primește semănarea, atunci `scena-1` ajunge la (24; 79) cu numele „Beach, Please! Stage”, nicio scenă din program nu mai e „Scenă 1”; apoi `bar-1` mutat la (10; 10) rămâne acolo la o nouă rulare.
77. Dacă se mută și se redenumește `scena-1`, apoi se aplică „generic”, atunci locul e la (50; 12) cu numele „Scenă 1”, dispunerea e „generic”, o a doua aplicare dă „schimbate 0”, o dispunere necunoscută dă eroare, iar reaplicarea Beach readuce „Beach, Please! Stage”.
78. Dacă se creează o stocare nouă, atunci marca dispunerii e 2 și `central` e la (18; 8) cu numele „Comandă”.

### 7.11 Grupul de teste «cele opt proceduri live ca date» și «procedurile ca scenarii»

79. Dacă se citesc procedurile, atunci sunt cele opt situații în ordinea „Headliner întârziat”, „Poarta pierde conexiunea”, „Întrerupere de spectacol”, „Solicitare medicală”, „Grup sanitar indisponibil”, „Sponsor solicită livrabil suplimentar”, „Factură contestată”, „Incident cu date personale”; prima are observatorul „Artist liaison”, primul responsabil „Manager backstage”, coordonarea care conține „Event Control”, decizia care conține „Director artistic” și „Orar confirmat” în consemnări.
80. Dacă se rezolvă distribuția fiecărei proceduri, atunci toate cele 8 se rezolvă, locul fiecăreia există și fiecare are cel puțin 2 posturi de coordonare.
81. Dacă se rulează automat fiecare dintre cele opt scenarii „Procedura: …” (cinci pași, distribuție „organizator”, „decizii”, „semnale”), atunci rularea se termină cu 5 pași făcuți și există exact o decizie, cu propunătorul = primul responsabil, hotărâtorul = primul decident, locul din distribuție, varianta aleasă din distribuție, luată, informații egale cu postul de coordonare în ordine, ce egal cu situația; evenimentele noi sunt, în ordine, `procedure.noticed`, `decision.proposed`, `decision.informed`, `decision.taken`, `procedure.recorded`, toate despre același loc; locul arată decizia; fluxul live al organizatorului are cel puțin 5 evenimente ale locului.
82. Dacă scenariul „Headliner întârziat” e dus manual 3 pași, atunci decizia e propusă (de `F23`) și informată (include `F21`) dar nehotărâtă; după încă un pas e luată de `F20` cu „Mută concertul și anunță publicul”.
83. Dacă un om hotărăște deja decizia „Factură contestată” (cu `F13` și varianta „Plătește partea necontestată”), atunci pasul automat nu mai hotărăște și nu scrie a doua decizie.
84. Dacă structura lipsește, atunci scenariul nu pornește și răspunsul e `BLOCKED`.

### 7.12 Grupul de teste «constructorul: structura de pornire e validă», «redenumire», «mutare», «adăugare», «ștergere», «scene noi», «anulare și refacere», «drepturile»

85. Dacă se validează structura de pornire, atunci nu există nicio eroare și nu există avertismentul „departament fără șef”.
86. Dacă `30a.1` e redenumit „Regizor de scenă” de organizator, atunci titlul se schimbă, `id` rămâne, `30a.1.1.1` raportează „Regizor de scenă”, ultimul eveniment din jurnal e `structura.edit` cu actorul „organizator”; același nume nu scrie nimic; „”, „   ” și 81 de caractere sunt refuzate.
87. Dacă `scena-1` e redenumit „Scena Mare”, atunci numele afișat și scena actelor se schimbă, id-ul rămâne.
88. Dacă un executant (`30a.1.1.1`) e mutat în echipa lui `31a.1`, atunci păstrează titularul, trece în echipa și departamentul țintă, iar șeful lui e în echipa țintă; structura rămâne fără erori.
89. Dacă `30a.1` e mutat în echipa lui `31a.1`, atunci el și subordonații lui sunt în echipa nouă, iar șeful lui e `F31`.
90. Dacă `30a.1` e mutat sub `30a.1.1.1` (cerc) sau sub `31a.1.1.1` (nivel mai jos), atunci operația e refuzată și structura rămâne fără erori.
91. Dacă `F30` e mutat, atunci operația e refuzată.
92. Dacă echipa `sub-30a` e mutată la `dep-31`, atunci toate posturile ei au `dep-31`, `30a.1` raportează `F31`, fără erori; dacă `dep-07` e mutat la `dir-4`, atunci `dir-4` îl cuprinde, `F7` raportează `D4` și are `dir-4`, fără erori.
93. Dacă se adaugă departamentul „Protocol” sub `dir-1`, atunci există `dep-85` (cod 85, direcția `dir-1`) cu șeful `F85`; apoi subdepartamentul „Invitați” cu un șef de echipă sub `F85`; apoi postul „Însoțitor” cu nivel execuție, șef = șeful echipei, în aceeași echipă, cu titular nevid; structura fără erori.
94. Dacă se adaugă un post sub un post de execuție, atunci operația e refuzată.
95. Dacă se adaugă „Temporar” sub `30a.1` și se șterge, atunci dispare; ștergerea lui `30a.1` dă `HAS_CHILDREN`.
96. Dacă se șterge un post de execuție de tură acum (de exemplu din echipa `47a.1.2`, la 12:00 când tura A e activă), atunci eroarea conține `BLOCKED_on_shift` și postul rămâne.
97. Dacă se șterge un post care apare în decizii sau în mesaje, atunci operația e refuzată chiar în afara turei și postul rămâne.
98. Dacă se șterge un departament cu contracte, atunci operația e refuzată; dacă se șterge `scena-1` (cu program) sau `central`, atunci e refuzată; dacă se șterge `DG`, e refuzată și `DG` rămâne.
99. Dacă se adaugă „Scenă 7” fără nume, atunci apare `scena-7` cu felul „scena”, numele „Scenă 7”, 39 de posturi noi, `30a.7` cu `F30` ca șef și locul `scena-7`, `30a.7.1.1` sub `30a.7`, `sub-30a` cu o unitate în plus, 39 de titulari diferiți, fără erori; cu numele „Scenă 9” apar `scena-9` și `30a.9`; același nume a doua oară e refuzat.
100. Dacă o scenă adăugată e anulată, atunci scena și cele 39 de posturi dispar, `sub-30a` revine la 6 unități; refăcută, revin; ștergerea scenei noi dă blocajul „de tură” dacă titularii sunt de tură.
101. Dacă un șef de departament (`F30`) încearcă să adauge o scenă, atunci eroarea e `REFUSED`.
102. Dacă se fac 2 redenumiri, 2 anulări, 1 refacere și apoi o redenumire nouă, atunci numele trece prin A, B, numele inițial, A, C; refacerea după editarea nouă e refuzată; jurnalul are felurile în ordine: edit, edit, undo, undo, redo, edit.
103. Dacă se fac 25 de redenumiri, atunci se pot anula exact 20 și numele rămas e „Nume 4”.
104. Dacă postul nou „Nou” a fost trimis de Event Control undeva și se cere anularea adăugării, atunci anularea e refuzată și postul rămâne.
105. Dacă `F30` redenumește `30a.1` în „Regie”, atunci reușește; redenumirea lui `31a.1`, a departamentului `dep-30`, a lui `F30` și mutarea unui executant în `sub-31a` sunt refuzate; adăugarea unei echipe sub `dep-30` reușește; adăugarea unui departament nou sub `dir-4` e refuzată.
106. Dacă `F30` încearcă să anuleze o schimbare făcută de organizator, atunci eroarea e `REFUSED`; organizatorul poate.
107. Dacă `scena-7` e adăugată și se aplică dispunerea Beach și apoi cea generică, atunci poziția, fața („n”) și mărimea („medie”) nu se pierd; jurnalul scenei noi are sub 60.000 de caractere.

### 7.13 Grupul de teste «aplicarea unei ciorne», «aplicarea în doi pași», «revenirea», «refuzul cu listă»

108. Dacă o ciornă din „Festival 100k+” fără schimbări se previzualizează, atunci e „goală”, fără blocaje, iar aplicarea cu amprenta ei dă `NOTHING`.
109. Dacă ciorna are „Redenumește dep-30 în Regie de scenă” și „Adaugă echipa Echipa de seară”, atunci previzualizarea arată departamentul redenumit, 1 echipă adăugată, nicio direcție schimbată, mai multe posturi adăugate, 0 scoase, mărimea de după = cea de dinainte + adăugate, fără blocaje, `too_big` fals.
110. Dacă ciorna redenumește o direcție, atunci previzualizarea o arată cu numele vechi și nou.
111. Dacă ciorna redenumește `F30`, atunci 1 post redenumit, 1 persoană afectată și numele ei conține titularul lui `F30`.
112. Dacă se previzualizează de două ori, atunci structura, jurnalul și structura păstrată rămân neatinse.
113. Dacă un șef de departament cere previzualizarea, aplicarea sau revenirea, atunci toate eșuează; proprietarul previzualizează și nu apare nicio structură păstrată.
114. Dacă se aplică cu amprenta greșită sau veche (ciorna s-a schimbat după previzualizare), atunci eroarea e `CHANGED` și nu se păstrează nimic.
115. Dacă se aplică ciorna confirmată, atunci structura activă diferă de cea de dinainte, `dep-30` se numește „Regie de scenă”, mărimile = cele din previzualizare, fără erori, jurnalul primește o singură linie `structura.draft_applied` cu actorul „organizator”, `draft_id`, numele ciornei și `posts_added`, iar structura păstrată are `draft_id` și sub un sfert din limită.
116. Dacă aceeași ciornă se previzualizează după aplicare, atunci e goală.
117. Dacă ciorna redenumește un loc, atunci previzualizarea listează redenumirea, iar după aplicare actele de program au noul nume.
118. Dacă se revine după aplicare, atunci structura e identică cu cea de dinainte, jurnalul primește o linie `structura.draft_reverted`, nu mai există structură păstrată, iar o a doua revenire eșuează; ciorna se poate aplica din nou.
119. Dacă structura s-a schimbat după aplicare (o redenumire), atunci previzualizarea revenirii arată `later_edits` 1, iar revenirea e refuzată cu `LATER_EDITS`; `dep-30` rămâne „Regie de scenă”.
120. Dacă ce a creat aplicarea e legat de un link de telefon deschis, atunci revenirea e refuzată cu `BLOCKED_phone_link`; după revocarea linkului reușește.
121. Dacă se aplică o ciornă după o editare simplă, atunci istoricul de anulat se golește, anularea eșuează, ultimul jurnal e de fel „apply”, iar după revenire ultimul e „revert”.
122. Dacă stocarea cu o structură păstrată se salvează și se încarcă, atunci structura păstrată are numele ciornei, structura aplicată e păstrată și revenirea reușește.
123. Dacă o ciornă „Concert în arenă” se previzualizează pe structura de pornire, atunci are peste 100 de posturi scoase și blocaje; aplicarea e refuzată cu atâtea erori câte blocaje, toate de forma `BLOCKED_…` sau `TOO_BIG`; structura rămâne neschimbată și nu se păstrează nimic.
124. Dacă se verifică blocajele pentru un patch care scoate un post de tură acum, atunci cod `on_shift`; unul către care există o cerere de trimitere deschisă dă `dispatch_request` (și altul nu); unul cu link de telefon deschis dă `phone_link`, iar după revocare nu; un departament sau un loc al unei firme dă `department_firms` și `place_firms`; un loc cu cerere de marfă „ceruta” dă `place_stock`.
125. Dacă o ciornă „Concert în arenă” se previzualizează, atunci rândurile de salarizare care pleacă și suma lor sunt peste 0, iar blocajele nu conțin nimic despre salarizare.
126. Dacă o ciornă „Conferință” se previzualizează, atunci `too_big` e adevărat.

### 7.14 Grupul de teste «cine editează», «ce primește serverul», «ce se întâmplă cu o ștergere»

127. Dacă se cere editorul: proprietarul are autor „owner” și domeniu tot; organizatorul „organizator” și tot; `F30` „post:F30” cu domeniul `dep-30`; `30a.1`, `30a.1.1.1`, `D4`, `DG`, un post inexistent, clientul, artistul, echipa, un post fără sub, fără sesiune nu sunt editori.
128. Dacă se verifică drumurile unui post de șef, atunci `/consola/structura/constructor` (cu sau fără bară finală) e permis, iar `/consola`, `/consola/structura`, `/consola/structura/constructor/ciorna/ciorna-1`, `/consola/structura/constructorx` și `/consola/structura/constructor/../..` nu; `/control` e permis; un post fără sub sau un client nu au constructorul.
129. Dacă un șef de departament primește ecranul, atunci vede doar `dep-30`, o singură direcție, nicio scenă, doar posturile lui; organizatorul vede peste 800 de posturi.
130. Dacă serverul primește operații, atunci forma validă trece cu câmpurile necunoscute aruncate, iar `null`, textul, numărul, `{}`, tipul necunoscut, un nod de fel „planet”, id gol, nume număr, „adaugă direcție”, nod text și un nume de 401 caractere sunt respinse.
131. Dacă se trage, atunci post pe echipă sau pe post, echipă pe departament și departament pe direcție produc o mutare; post pe același post, direcție pe departament și departament pe echipă nu produc nimic.
132. Dacă se cere „Adaugă”, atunci sub direcție se face departament, sub departament echipă, sub echipă post, sub post de nivel 3 post, sub post de nivel 4 nimic, sub loc nimic.
133. Dacă se cere impactul ștergerii echipei `sub-30a`, atunci numără exact 1 echipă și posturile ei și listează blocaje; pentru `30a.1` (cu subordonați) răspunde `HAS_CHILDREN`; pentru `31a.1.1.1` cu un șef de departament dintr-alt departament răspunde `REFUSED`.
134. Dacă o echipă nouă („Temporară”) nu are nicio trimitere, atunci impactul ei e 1 post și 1 echipă.

### 7.15 Grupul de teste «șabloanele», «ciorna de structură»

135. Dacă se construiește fiecare dintre cele cinci șabloane, atunci rezultatul nu are nicio eroare de validare.
136. Dacă se construiește „Festival 100k+”, atunci are 12 direcții, 84 de departamente, 168 de echipe, 959 de posturi.
137. Dacă se compară mărimile, atunci posturile cresc în ordinea conferință < arenă, clasică < arenă < 20k < 100k; toate reducerile au sub 84 de departamente.
138. Dacă „Festival mediu 20k” se construiește de două ori, atunci rezultatele sunt identice.
139. Dacă se numără locurile la 20k, atunci sunt 3 scene, 2 sectoare, 4 baruri, 5 standuri; `sub-30a` are 3 unități, 3 șefi de echipă cu id care începe cu `30a.`; `scena-3` are 39 de posturi, `scena-4` zero.
140. Dacă se construiește „Conferință”, atunci nu are departamentul 21 și niciun bar; „Concert în arenă” are o singură scenă.
141. Dacă se face o ciornă din 20k, i se adaugă o scenă și se redenumește `dep-30`, atunci are 2 operații, se materializează fără sărite, are `scena-4` și noul nume, structura activă nu s-a schimbat, comparația arată posturile active (numărul de posturi al structurii) și ale ciornei (mai puține), redenumirea `dep-30`, și departamente doar în activă.
142. Dacă o ciornă scoate departamente care au firme sau contracte, atunci „afectate” numără exact contractele și firmele acelor departamente, numele includ primele 3 firme; comparată cu ea însăși nu e afectat nimic; fără conturi, 0 contracte.
143. Dacă se creează o ciornă „Conferința de primăvară” și i se adaugă 5 scene, atunci ciornele ocupă sub 2000 de caractere, iar instantaneul crește cu sub 6000.
144. Dacă o operație nu se aplică, atunci nu se păstrează; „anulează” scoate ultima; o ciornă se șterge; după 6 ciorne a 7-a e refuzată cu `TOO_MANY`.
145. Dacă un șef de departament sau un șablon necunoscut cere o ciornă, atunci eșuează (`REFUSED`).
146. Dacă o ciornă se salvează și se încarcă, atunci are operațiile, redenumirea unui loc se vede în materializare, iar jurnalul păstrează autorul.

### 7.16 Grupul de teste «harta de sus a terenului» (randare, pe dispunerea generică)

147. Dacă se desenează harta generică la 12:30, atunci există exact 48 de grupuri de loc, nicio imagine, numele „Scenă 1”, „Scenă 6”, „Sector 4”, „Poartă 4”, „Comandă” apar ca text, legăturile spre `scena-1`, `sector-3`, `poarta-2`, `bar-8`, `stand-10`, `bloc-sanitar-8`, `magazin-3`, `punct-info-4`, `central` există, iar eticheta de acces e „Harta de sus a terenului festivalului”.
148. Dacă se desenează harta generică, atunci sunt 4 cadrane: `sector-1` la (0; 0) cu 50 × 50 și `sector-4` la (50; 50) cu 50 × 50.
149. Dacă se desenează oamenii, atunci sunt atâtea puncte câți oameni de pe teren, primul are un link spre `/consola/post/<id>`, nimeni de la `central` nu apare.
150. Dacă se alege `dep-63`, atunci numărul celor aprinși e egal cu cei aprinși din date, cei stinși sunt mai mulți decât cei aprinși, iar culoarea punctelor e nuanța (63 × 47) mod 360 cu saturație 75% și luminozitate 62%.
151. Dacă un loc are de rezolvat ceva, atunci apare insigna cu numărul; fără selecție nu există linie punctată; după o anulare de artist insigna crește cu 1 și locul selectat are linie punctată.
152. Dacă un loc e redenumit în „Scena Mare”, atunci textul apare pe hartă.
153. Dacă se citește sursa componentei, atunci nu importă nimic din stocare sau din magazie; importă doar tipul datelor hărții.
154. Dacă se cer etichetele scurte, atunci bar 3 e „B3”, bloc sanitar 8 „WC8”, o scenă redenumită păstrează numele afișat; douăzeci de oameni la un loc dau douăzeci de poziții diferite, repetabile; zero oameni dau nicio poziție.

### 7.17 Grupul de teste «selectorul de departament», «panoul unui punct de lucru» (pe dispunerea generică)

155. Dacă `dep-63` e ales la 12:30, atunci linia e „Curățenie: {n} în Sectorul 1, {n} în Sectorul 2, {n} în Sectorul 3, {n} în Sectorul 4.” ; fără departament ales nu există linie; `dep-01` dă „Direcție generală: nimeni pe teren acum.”
156. Dacă se cere articolul hotărât, atunci „Sector 1” → „Sectorul 1”, „Scenă 2” → „Scena 2”, „Poartă 4” → „Poarta 4”, „Bloc sanitar 3” → „Blocul sanitar 3”, „Punct info 1” → „Punctul info 1”; „Scena de lângă lac” și „Central” rămân.
157. Dacă se desenează selectorul pentru `dep-63` și locul `sector-1`, atunci opțiunea „63 · Curățenie …” e selectată, există câmpul ascuns cu `sector-1`, linia „Curățenie: ”, textul „Date de test”, iar `dep-49` (medical, fără oameni pe teren) nu e în listă.
158. Dacă se desenează panoul `scena-1`, atunci conține toate titlurile „Ce se întâmplă acum”, „De tură acum”, „Posturile punctului (39)”, „Decizii luate aici”, „Sarcini deschise”, „Transport”, „Contracte”, „Ultimele evenimente” (fie ca titlu, fie în linia unică „Nimic deocamdată la: …”), titlurile desenate sunt în ordine, „Nicio sarcină deschisă.” nu apare, apar „Date de test”, linkul `/consola/punct/scena-1` și „Deschide pagina punctului”.
159. Dacă se citește panoul `scena-1` la 7 iulie 2027, 10:00, atunci apare „Formația Ceasul Verde”; la 12:30 un nume de titular duce la `/consola/post/<id>` și apare linkul `/consola/departament/dep-29`.
160. Dacă se desenează panoul `central`, atunci are „Posturile clădirii de comandă (530)”, nu are „De tură acum”, are linkul `/consola/post/DG` și „Director general”.
161. Dacă un artist anulează, atunci panoul `scena-1` conține „nu mai poate ajunge” și „Urgent”.

### 7.18 Grupul de teste «decizie: sursa datelor vine din înregistrare»

162. Dacă sursa e „live”, atunci fișa are `data-source="live"`, „Date live” și nu conține „simulat” (RO) și „Live data” fără „simulated” (EN).
163. Dacă sursa e „simulator”, atunci fișa are „Date simulate” (RO), „Simulated data” (EN) și `data-source="simulator"`.
164. Dacă înregistrarea e veche (fără sursă), atunci nu are `decizie-sursa` și își păstrează textul „Event Control (date simulate)”.

### 7.19 Grupul de teste «the flat map box» (cutia hărții plate)

165. Dacă o casetă primește raportul 2, atunci raportul e 2, centrul rămâne același, lățimea și înălțimea nu scad; un raport NaN lasă caseta neschimbată; forma text se reface identic.
166. Dacă se cere caseta unei zone cu fereastră de raport 2,4, atunci are raportul 2,4; fără fereastră, raportul hărții întregi.
167. Dacă se cere tăierea: o casetă uriașă devine lățimea hărții întregi; una minusculă devine lățimea întregii / 8; formă și centru rămân în limite oriunde ar fi împinsă (9999 / -9999); o casetă deja bună se întoarce neschimbată; valori NaN cad pe harta întreagă.
168. Dacă se deplasează caseta cu (5; -3), atunci x crește cu 5 și y scade cu 3; cu 1e6 rămâne în limite.
169. Dacă se apropie de 2 în jurul unui punct al ferestrei (0,25; 0,75), atunci lățimea se înjumătățește, iar punctul de sub cursor rămâne; după 40 de apropieri de 1,5 lățimea e lățimea întreagă / 8; după 40 de depărtări revine la întreagă; un factor NaN sau negativ nu schimbă nimic.
170. Dacă se cere unitățile pe pixel pentru o casetă 240 × 100: 1200 × 500 dă 0,2; 1200 × 400 dă 240/960; 0 × 0 dă un număr pozitiv.
171. Dacă se ține o săgeată, atunci fără nicio tastă nu se mută nimic; sus mută în sus (dy negativ), stânga în stânga; pe diagonală lungimea e egală cu cea dreaptă; un cadru lung (9 s) se taie la 0,1 s.

### 7.20 Grupul de teste «ecranul complet și tastatura hărții» și «harta pe tot ecranul»

172. Dacă adresa e „?ecran=complet”, „zona=x&ecran=complet&t=2026”, atunci ecranul complet e activ; „?ecran=1”, „?ecran=” și gol nu.
173. Dacă se setează ecranul complet pe „zona=zona%3Acamping&loc=bar-3&t=…&ca=F74”, atunci se adaugă `&ecran=complet` la sfârșit; se șterge fără a pierde alți parametri; „” → „ecran=complet”; „ecran=complet” cu false → „”; setat de două ori se scrie o dată.
174. Dacă harta are focusul, atunci săgețile și W A S D mută, `+`/`=` apropie, `-` depărtează, `f`/`F` comută ecranul complet; fără focus și fără ecran complet, săgețile, `w` și `+` nu sunt ale hărții, dar `f` este; în ecran complet săgeata jos mută.
175. Dacă ținta e un câmp de text, o zonă de text, o listă, un element editabil sau interiorul unui dialog, meniu, glisor, listă sau modal, atunci nicio tastă nu e luată.
176. Dacă Ctrl, Cmd sau Alt sunt apăsate, sau tasta a fost deja luată (turul), atunci harta nu o ia; Enter, Spațiu, Escape nu sunt ale hărții; o țintă nulă sau necunoscută nu e câmp.
177. Dacă se eliberează o tastă, atunci direcția se află indiferent de literă mare/mică (`ArrowUp` sus, `A` stânga, `d` dreapta, `S` jos; `f` și Enter nimic).
178. Dacă se învârte rotița, atunci fără focus și fără ecran complet nu apropie; cu focus sau ecran complet apropie; cu Ctrl sau Cmd apropie mereu.
179. Dacă se apasă Escape, atunci în ecran complet iese din ecran complet (nu urcă și un nivel); în afară urcă un nivel dacă există, altfel nimic.
180. Dacă se cere factorul unei crestături (100, 120, 40, 53), atunci mișcarea e între 10% și 12%, în ambele sensuri; un delta mic mișcă mai puțin; 5000 e tăiat la 40; ciupitura (2) sub 3% și proporțională (4 = de două ori 2).
181. Dacă fereastra e sub 800 px înălțime (720, 799), atunci numerele și panoul pornesc pliate; la 800 și 900 nu.
182. Dacă se citește codul ecranului complet, atunci starea se scrie în adresă și se citește din ea, Escape iese din ecran complet altfel urcă un nivel, niciun fișier nou nu importă acțiuni de server, clienți de scriere, stocarea sau jurnalul, toate cele 18 texte noi ale ecranului hărții (eticheta hărții, „Ecran complet”, „Ieși din ecran complet”, titlul butonului de ecran complet, grupul de deplasare și cele patru direcții, cele șase texte ale antetului și numerelor din ecran complet, ieșirea cu Escape din breadcrumb, plierea și desfacerea vederii) există în română și engleză și nu conțin linii lungi de pauză, iar textul românesc al butonului este „Ecran complet”.

### 7.21 Grupul de teste «harta plată, aceleași trei niveluri» și «panouri pe ambele laturi»

183. Dacă se deschide zona `sector-4`, atunci caseta are înălțimea între 50/0,9 și 50/0,8, centrul la (84; 33) și aceeași formă ca harta întreagă; elementul harta are `data-zone="sector-4"`, `scena-2` are `data-in-zone="1"`, `scena-1` `data-in-zone="0"` și fișierul conține filtrul de estompare.
184. Dacă gazda dă reacții la clic pe zonă și loc, atunci există `data-zone-shape="zona:camping"` și nu există forma pentru perimetru.
185. Dacă gazda dă a doua linie pentru scene, atunci textul „acum: Alex Velea” și „program nepublicat” apare pe hartă; textele de sub nume sunt „acum: Future”, „urmează 01:20 · Future”, „program nepublicat”, „fără program azi”, „program încheiat azi”.
186. Dacă panourile acoperă laturile, atunci zona stă la 0,5, 0,65, 0,525 și 0,375 din lățimea foii (4 cazuri din 6.3 punctul 9); foaia nu scade când un panou acoperă dreapta.

### 7.22 Grupul de teste «accesul la structură și decizii» (securitate)

187. Dacă un client, un artist, echipa sau fără sesiune cere oricare din operațiile `scena_map`, `scena_structure`, `scena_department`, `scena_post`, `scena_workPoint`, `scena_decisions`, `scena_search` sau oricare din mutațiile `scena_renameWorkPoint`, `scena_moveWorkPoint`, `scena_setDepartmentEnabled`, `scena_proposeDecision`, `scena_decide`, `scena_supersede`, atunci poarta răspunde 403 (clientul, artistul, echipa) sau 401 (fără sesiune); organizatorul și proprietarul trec.
188. Dacă același apel e ascuns într-un alias sau într-un fragment, atunci tot e refuzat.
189. Dacă rezolvatorii sunt apelați direct de un rol fără drept, atunci citirile întorc `scena_map` nul, `scena_structure` gol, `scena_department` nul, `scena_post` nul, `scena_workPoint` nul, `scena_decisions` gol, `scena_search` cu `posts` gol; mutațiile întorc `user_errors` cu `NEAUTORIZAT`; locul, departamentul, registrul și jurnalul rămân neschimbate.
190. Dacă se cer paginile, atunci organizatorul și proprietarul pot vedea „harta”; clientul, artistul, echipa și fără sesiune nu; căile `/consola`, `/consola/semnale`, `/consola/punct/scena-1`, `/consola/departament/dep-63`, `/consola/post/30a.1`, `/consola/decizii`, `/consola/structura` sunt permise organizatorului și refuzate clientului, artistului și echipei.
191. Dacă se citește codul paginilor, atunci `/consola/punct/[id]`, `/consola/post/[id]`, `/consola/structura` și `/consola/decizii` cer vederea „harta”, iar operațiile de redenumire, mutare, oprire de departament, propunere, hotărâre și înlocuire cer rolul organizator.
192. Dacă un post de șef de departament (`F46`) cere `/consola/structura`, `/consola/structura?vedere=arbore`, `/consola/structura?vedere=arbore&nod=dep-30`, atunci poarta răspunde 403 și răspunsul nu conține „arbore-echipa”; dacă `DG` cere constructorul, poarta nu îl refuză (pagina decide).

### 7.23 Grupul de teste «paginile consolei: forme și texte»

193. Dacă se citesc paginile `structura`, `departament/[id]`, `oameni`, `acreditari`, `firme` etc., atunci `structura` are cifre și linii „Vezi și”, subtitlul ca o frază cu `org.note` pliat sub „Despre această pagină”, iar `post/[id]` și `structura/constructor` folosesc taburi.
194. Dacă se citește formularul de propunere, atunci câmpurile `what`, `proposed_by` și `options` sunt înaintea „Mai multe opțiuni”, iar `where`, `based_on`, `tasks` sunt în interior; pagina Decizii are „Despre această pagină”.
195. Dacă un card de problemă din Event Control duce la o decizie, atunci linkul apare doar în cardul deschis, nu în cel închis.

### 7.24 Scenariul de browser 36 (Arborele echipei), partea paginii Structura

196. Dacă proprietarul deschide `/consola/structura`, atunci vederea e „Arbore” (radio bifat), cu 12 direcții, iar „Listă” duce la `?vedere=lista`, bifează „Listă” și arată titlul „Organizația, nivel cu nivel” și butonul „Producție tehnică”; „Arbore” înapoi șterge parametrul.
197. Dacă se schimbă vederea, atunci textul căutat se păstrează și `nod` se șterge; revenirea la listă din arbore arată aceeași pagină ca înainte.
198. Dacă o adresă conține `nod=nu-exista`, atunci arborele rămâne cu cele 12 direcții închise.
199. Dacă un șef de departament (`F46`) cere `/consola/structura`, adresele cu arbore sau cu nod, atunci răspunde 403 și corpul nu conține nimic din arbore; pe telefon (390 × 844) arborele nu produce derulare pe orizontală.

### 7.25 Scenariul de browser 14 (Matricea de acces), partea modulului

200. Dacă postul `DG` cere `/consola/structura/constructor`, atunci poarta îl lasă (rolul „post” cu post existent), iar `/consola/structura` este refuzat (403); un post cu `sub` „-” nu primește constructorul.

### 7.26 Scenariul de browser 24 (Mersul pe harta plată), partea hărții

201. Dacă două echipe de câte 2 oameni sunt trimise de la „crowd management” la porțile 1 și 2, atunci în harta plată apar cel puțin 4 persoane pe drum, pentru fiecare traseu există o linie (`data-walk-line`) și o etichetă (`data-walk-label`) cu textul care conține „ s”, fiecare plecat lasă un gol (`data-gap`) la locul lui de acasă, nimeni nu e desenat și în inel și pe drum, markerul se mută, ajung în inelul destinației (la sub 14 unități de capătul liniei de rută și mai aproape de destinație decât de plecare), iar după „rechemă oamenii” golurile se închid și fiecare om revine în inelul lui.
202. Dacă oamenii merg, atunci butonul „Apropie” schimbă caseta hărții fără să mute pagina (suprafața hărții își păstrează dimensiunile), stratul de mers (`flat-walkers`) are `pointer-events: none`, iar „Vedere de ansamblu” revine la caseta întreagă.

## 8. Prompt de construcție

> **Construiește modulul 06 (Structura evenimentului, harta plată, constructorul de organigramă, registrul deciziilor) al aplicației Cue Drop de la zero, într-un depozit nou.** Modulele 01 (poarta și rolurile), 02 (magazia și jurnalul), 03 (cadrul aplicației și RO/EN) și 05 (evenimente și șabloane) există deja; folosește fișierele de bază [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și fișierul modulului, [06-structura-decizii.md](06-structura-decizii.md). Nu există cod de copiat: tot ce construiești se scrie acum.
>
> **Pași, în ordine**
> 1. **Date și semănare** (secțiunea 4): colecțiile din 4.1, mărcile din 4.4, direcțiile (4.5.1), departamentele (4.5.2), echipele (4.5.3), rețeta celor 959 de posturi (4.5.4), cele 48 de locuri pe ambele dispuneri (4.5.5), decorul (4.5.6), zonele și gardurile (4.5.7), procedurile (4.5.8), șabloanele (4.5.9), titularii și angajatorii inventați (4.5.10). Semănarea trebuie să fie versionată și idempotentă (STR-02, STR-10). Testează cu 7.1 până la 7.4.
> 2. **Citiri** (STR-03 până la STR-06, STR-54, STR-55): arborele, un post, un departament (modulul 13 îl arată), un loc, oamenii de pe teren, datele hărții (5.2.9), căutarea. Testează cu 7.7.
> 3. **Operațiile simple** (STR-07 până la STR-09): redenumirea și mutarea unui loc, pornirea și oprirea unui departament, dispunerea. Testează cu 7.8 și 7.10.
> 4. **Zonele** (STR-12 până la STR-14, 4.5.7). Testează cu 7.9.
> 5. **Registrul deciziilor** (STR-31 până la STR-39, 5.2.1 până la 5.2.3, 5.4): propunere, hotărâre, înlocuire, înregistrare din alte ecrane, proceduri live. Testează cu 7.5, 7.6, 7.11.
> 6. **Harta plată** (secțiunea 3.8, STR-15 până la STR-30, 5.2.10): desenul din datele hărții, inelele de oameni, selecția, modul zonă, mișcarea, tastatura, ecranul complet, legenda. Testează cu 7.16, 7.19, 7.20, 7.21.
> 7. **Paginile**: `/consola/structura` (3.1), `/consola/post/[id]` (3.7), `/consola/punct/[id]` (3.6), `/consola/decizii` (3.5), panoul unui loc (3.9), fișa unei decizii (3.10), selectorul (3.12). Testează cu 7.17, 7.18, 7.22 până la 7.25.
> 8. **Constructorul** (3.2, STR-40 până la STR-47, 5.2.6, 5.3): validarea, redenumirea, adăugarea, mutarea prin tragere și din meniu, ștergerea cu blocaje, scena nouă, anularea și refacerea, jurnalul. Testează cu 7.12 și 7.14.
> 9. **Ciornele, șabloanele, aplicarea și revenirea** (3.2, 3.3, STR-48 până la STR-52, 5.2.8). Testează cu 7.13 și 7.15.
> 10. **Structura unui eveniment pregătit** (3.4, STR-53) și dicționarul EN al mesajelor (6.3).
>
> **Reguli care nu se negociază**: (a) modulul are acces doar pentru organizator și proprietar (STR-01); (b) un post e un loc, nu un om, iar datele inventate se marchează „Date de test” (STR-03); (c) o decizie nu se șterge și nu se modifică niciodată, se înlocuiește (STR-34); cine propune nu hotărăște (STR-32); (d) harta plată se desenează doar din datele hărții, ca SVG fără imagini și fără script (STR-15), cu locurile și coordonatele din 4.5.5; (e) orice operație care ar lăsa o eroare structurală nouă se întoarce și se refuză (STR-41); o ștergere se oprește dacă ceva încă se leagă de ce dispare și spune ce (5.3); (f) aplicarea unei ciorne se face în doi pași cu amprentă și se poate desface (STR-51, STR-52); (g) toate textele din secțiunea 3 se folosesc exact, în română și engleză, fără linii lungi de pauză; (h) nu se scrie nicio cifră „live” inventată: faptele zonelor sunt doar cele publice, cu sursă (STR-14); (i) niciun fișier nu conține cod din depozitul vechi sau dintr-un prototip: nimic nu se aduce la eveniment.
>
> **Gata când**: scrii câte un test pentru **fiecare linie din secțiunea 7**, cu datele din 4.5 și cu momentele din 4.5.12, și toate trec; apoi parcurgi cu mâna cele trei fluxuri (propunere-hotărâre-înlocuire în `/consola/decizii`, redenumire și mutare a unui loc din `/consola/punct/scena-1` cu verificarea hărții, aplicarea unei ciorne „Festival mediu 20k” cu previzualizare, refuz cu listă și revenire).

## 9. Prioritate la demo

Prioritate: **obligatoriu**. Motivul: structura este baza pe care stau Event Control (harta, oamenii de tură, problemele cu lanțul lor de comandă), acreditările, departamentele și QM (care trimite oameni, scrie decizii și citește lanțul de comandă); fără cele 959 de posturi, cele 48 de locuri și harta plată, demonstrația nu are pe ce să se așeze. Registrul deciziilor este dovada că „un om hotărăște”, iar constructorul de organigramă este partea cea mai convingătoare pentru cine administrează structura unui festival.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Datele (4.5, cu rețeta posturilor și cele 48 de locuri pe dispunerea Beach), citirile (STR-03 până la STR-06, STR-54, STR-55), datele hărții, harta plată fără decor (locuri, oameni, insigne, selecție, modul zonă) cu panoul unui loc, pagina Structura (cifre, căutare, oprire de departament), pagina postului și a locului (fără redenumire și mutare), registrul deciziilor (propunere, hotărâre, înlocuire cu regulile de drept), accesul doar pentru organizator (testele din 7.1 până la 7.7, 7.17 și 7.22) | 9 până la 11 |
| Bun | Minim plus: decorul și zonele cu garduri și fapte publice, legenda, mișcarea și tastatura hărții și ecranul complet, redenumirea și mutarea unui loc, dispunerea generică, procedurile live ca date, constructorul pe structura activă (validare, redenumire, adăugare, mutare, ștergere cu blocaje, scene, anulare și refacere, jurnal) cu editare pentru șeful de departament (testele 7.8 până la 7.12, 7.14, 7.16 până la 7.21) | +9 până la +11 |
| Complet | Bun plus: ciornele și cele cinci șabloane, comparația, aplicarea în doi pași și revenirea, structura unui eveniment pregătit, dicționarul EN al mesajelor constructorului, toate cele 202 linii de la secțiunea 7 ca teste (7.13, 7.15, 7.23 până la 7.26) | +8 până la +10 |

Total estimat: aproximativ 26 până la 32 de ore-om cu asistent AI, adică aproximativ 4 până la 5 ore pentru o echipă de 6 oameni împărțiți pe cele patru zone (date și citiri, hartă, registru de decizii, constructor). La hackathon se recomandă să se construiască **Minim** în prima oră și jumătate de lucru efectiv a modulului, iar **Bun** abia după ce modulul 08 (Event Control) rulează.
