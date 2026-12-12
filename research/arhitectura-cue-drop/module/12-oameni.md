# Modulul 12: Oameni și acces (posturi, invitații, dosarul persoanei)

Prioritate la demo: **obligatoriu**. Depinde de: [02 Magazia de date](02-magazie-date.md), [05 Evenimente](05-evenimente.md). Folosește și: [01 Poarta, roluri, coduri QR](01-poarta-roluri-qr.md) (linkurile `/intra/<jeton>`, sesiunea de rol), [03 Cadrul aplicației](03-cadru-limba-tur.md) (tabelele, foaia, dialogul de confirmare, limba RO/EN, saltul rapid), [06 Structura și deciziile](06-structura-decizii.md) (posturile, departamentele, locurile de muncă, turele), [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (insigna care se naște cu invitația, pagina `/eu` cu „Sunt la post”), [15 Firme și contracte](15-firme-contracte.md) (contractul comercial al firmei din dosar), [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (tariful pe oră din ciorna de salarizare), [10 QM](10-qm.md) (întreabă același dosar), [13 Departamente și arborele echipei](13-departamente-echipa.md) (linkurile către dosar din arbore).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta engleză, ea este dată după „EN:”. Numele cu litere mici și liniuță jos (`post_id`, `added_by`) sunt nume de câmpuri de date, adică denumiri pe care le alegem noi; nu sunt cod. Codurile de refuz scrise cu majuscule (`NAME_MISSING`) sunt valori de date returnate de acțiuni și citite de ecran, nu nume de variabile: se păstrează exact. „Raza” unei sesiuni este mulțimea posturilor și departamentelor pe care sesiunea le poate vedea. „Titular demo” este omul inventat al unui post din structură; „persoană” este un om adus de organizator (de mână sau din CSV). Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste. Textele de interfață din domeniu (mesajele de refuz) sunt în română în domeniu, iar ecranul le spune în limba paginii.

## 1. Scop

Modulul ține evidența oamenilor care lucrează la eveniment și a accesului lor. Face șapte lucruri:

1. **Registrul oamenilor** la `/consola/oameni`: organizatorul (sau un șef de departament, în raza lui) adaugă oameni de mână sau dintr-un fișier CSV, îi vede într-o listă cu căutare, filtre și pagini, și are cifre de ansamblu (oameni, invitați, activi, posturi libere).
2. **Importul CSV în doi pași**: previzualizare care arată fiecare rând și de ce ar fi refuzat, apoi confirmare care verifică din nou și scrie doar rândurile bune.
3. **Posturile**: un om se pune pe un post liber sau se mută pe altul; un singur om pe post; titularul inventat al structurii nu ocupă postul și este înlocuit pe ecrane de omul real.
4. **Invitațiile**: pentru un om aflat pe un post se face un link semnat către postul lui (aceeași mecanică de linkuri de telefon ca la `/qr`), cu valabilitate de la 1 la 48 de ore, plus o acreditare (insignă). Nu se trimite nimic nicăieri: linkul se copiază sau se arată ca cod QR. Prima intrare prin link face omul „Activ”.
5. **Retragerea accesului**: oprește invitațiile, eliberează postul, retrage acreditarea; omul rămâne în listă ca „Revocat”.
6. **Exportul CSV** al listei, cu aceeași rază ca pagina.
7. **Dosarul persoanei** la `/consola/oameni/<codul postului>`: pentru fiecare titular de post (959 în datele demo), un dosar de angajat cu date inventate și deterministe (post, angajare și contract, data nașterii, plata), împărțit pe clase de câmp (publice, de lucru, de contract, personale, de plată), cu vizibilitate decisă pe server, înregistrare cu înregistrare. Aceleași câmpuri, cu aceleași reguli de acces, le spune și QM.

Pe lângă acestea, modulul definește **tura** și **postul** așa cum apar în dosar (etichetele turilor, nivelurile) și face trimiterea către „Sunt la post” (care trăiește în modulul 14).

### Non-scopuri

- Nu se trimite niciun e-mail, SMS sau notificare. „Invitația” este doar un link și un cod QR.
- Nu se schimbă structura: importul și adăugarea nu modifică posturile, nici titularii lor demo. Oamenii adăugați sunt înregistrări separate.
- Nu se modifică și nu se șterg persoane existente printr-un import: oamenii se adaugă, nimic existent nu se schimbă. Nu există editarea câmpurilor unei persoane (nume, e-mail, telefon, firmă) după adăugare.
- Nu există ștergere definitivă a unei persoane: accesul se retrage și persoana rămâne în evidență ca „Revocat” (iar aceeași adresă de e-mail nu se mai poate adăuga a doua oară).
- Dosarul nu ține CNP sau alt număr de identitate, adresă de acasă, date despre sănătate sau despre familie. Nu există text de contract: contractul de muncă este doar un număr, niște date și o bază de plată.
- Dosarul este al titularului demo al postului. Un om adus de organizator pe pagina Oameni nu are dosar cu naștere și contract.
- Nu se pot muta sau invita titularii demo (nu sunt oameni aduși).
- Pagina de dosar nu are formular de editare.
- „Sunt la post”, pagina `/eu`, scanarea la poartă și listele de acreditări nu fac parte din acest modul (sunt în [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md)); `/echipa` și arborele echipei sunt în [13 Departamente și arborele echipei](13-departamente-echipa.md).

## 2. Cine îl folosește

Detalii complete în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Aici, ce contează pentru acest modul.

| Rol | Acces la `/consola/oameni` | Ce vede și ce poate face | Limite |
|---|---|---|---|
| Proprietar (sesiune cu parolă) | da, raza „tot” | toată lista, toate acțiunile, exportul, dosarul oricărei persoane cu toate câmpurile; poate lucra și în evenimentele pregătite | acțiunile se scriu cu autorul `proprietar` |
| Organizator (sesiune de rol) | da, raza „tot” | la fel ca proprietarul | autorul `organizator` |
| Director general (post `DG`) | da, raza „tot” (scopul postului general este „toată organizația”) | la fel ca organizatorul pentru pagina Oameni; autorul este `post:DG` | |
| Director de direcție (post de nivel „Director de direcție”) | da, în raza direcției lui (toate departamentele direcției) | oamenii și posturile din departamentele direcției; adaugă, pune pe post, invită, retrage doar în raza lui; exportul tăiat la raza lui; dosarul oamenilor din raza lui, cu câmpurile publice, de lucru și de contract, fără data nașterii și fără plată | un rând fără post într-un import nu are departament „de casă” dacă are mai multe departamente: este refuzat (`POST_REQUIRED`) |
| Șef de departament (post de nivel „Șef de departament”) | da, în raza departamentului lui | la fel, pentru un singur departament; persoana adăugată fără post primește departamentul șefului | |
| Șef de echipă, post de execuție, alt post | nu: pagina dă 404 (nu 403), acțiunile răspund `NOT_ALLOWED`, exportul dă 403 | nimic din pagina Oameni; dosarul altei persoane: 404 | poarta lasă calea `/consola/oameni` și o cale dedesubt (`/consola/oameni/<ceva>`), nimic mai adânc; pagina hotărăște |
| Client, artist, echipă, vizitator fără sesiune | nu: poarta refuză calea | nimic | |
| Persoană intrată printr-o invitație | primește sesiune de rol „post” legată de linkul ei | ajunge pe casa departamentului postului ei; nu are acces la pagina Oameni decât dacă postul ei este de nivel șef de departament sau director de direcție | linkul oprit sau expirat nu mai deschide nimic |

Regula pe scurt: pagina Oameni se vede de organizator, proprietar, directorul general, directori de direcție și șefi de departament. Fiecare vede doar raza lui. Pentru regula exactă a razei vezi OAM-04.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (3), capturate din aplicația de referință:

- [/consola/oameni · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=3-2) · 1440x4022 · pagina 02 Oameni și acces
- [/consola/oameni [Detalii om] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=171-2) · 1440x4065 · pagina 02 Oameni și acces
- [/consola/oameni [panou Adaugă oameni] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=170-2) · 1440x4022 · pagina 02 Oameni și acces
<!-- figma-end -->

Titlul filei de browser: „Oameni · Cue Drop” (EN: „People · Cue Drop”); dosarul: „Dosar persoană · Cue Drop” (EN: „Person record · Cue Drop”).

### 3.1 `/consola/oameni` (registrul oamenilor)

**Scop.** Lista oamenilor aduși de organizator, cu starea fiecăruia, acțiunile pe fiecare rând și istoricul invitațiilor. Pagina este lista; adăugarea stă într-o foaie care se deschide dintr-un buton.

**Unde se ajunge.** Din meniul consolei („Oameni”, EN „People”), din saltul rapid (modulul 03), din pagina unui departament (linkul „oameni” cu `?dep=<id>`), din pagina unui eveniment pregătit (butoanele `open-people`, `home-people` din modulul 05) și din cardurile „Vezi și” ale altor pagini. Cardul de context se numește „Oameni”, cu detaliul „Oamenii, posturile și invitațiile lor.” (EN „The people, their posts and their invitations.”).

**Date.** Se citesc: starea oamenilor, posturile, departamentele, locurile de muncă, linkurile de telefon, evenimentul activ. Pagina este dinamică (nu se ține în cache): se redesenează după fiecare acțiune.

**Ordinea elementelor de sus în jos.**

1. **Antetul paginii.**
   - Titlul h1: „Oameni” (EN „People”).
   - Subtitlu: primul enunț este vizibil: „Oamenii organizatorului, postul fiecăruia și invitațiile lor.” (EN „The organiser's people, the post each one holds and their invitations.”). Restul, „Date de test: nu se trimite niciun e-mail sau SMS.” (EN „Test data: no e-mail or SMS is sent.”), este sub pliantul „Despre această pagină” (EN „About this page”). Regula de tăiere: textul se taie la primul „. ” (punct și spațiu).
   - Acțiune în dreapta antetului: butonul plin „Adaugă oameni” (EN „Add people”), `data-testid="add-people"`, are `aria-haspopup="dialog"`. Apare doar dacă sesiunea are rază (altfel pagina oricum este 404). Un clic deschide foaia din 3.2.
2. **Notă de eveniment** (doar când sesiunea lucrează într-un eveniment pregătit): bandă de ton „brand”, `data-testid="oam-event-note"`: „Lucrezi în evenimentul „{name}”. Oamenii, invitațiile și acreditările de aici sunt ale lui; evenimentul de demo nu se schimbă.” (EN „You are working in the event "{name}". The people, invitations and accreditations here are its own; the demo event does not change.”). `{name}` este numele evenimentului.
3. **Cele patru cifre** (rând de patru carduri, fără legătură; fiecare are etichetă, valoare mare și un rând de detaliu; cardul cu detaliu primește focus de la tastatură):

   | Etichetă RO | EN | Valoare | Detaliu RO | Detaliu EN |
   |---|---|---|---|---|
   | „Oameni” | „People” | suma celor cinci stări, înainte de orice filtru (vezi 5.8) | „{free} fără post, {onpost} pe post, {revoked} revocați” cu free = „Fără post”, onpost = „Pe post”, revoked = „Revocat” | „{free} without a post, {onpost} on a post, {revoked} revoked” |
   | „Invitați” | „Invited” | numărul de persoane în starea „Invitat” | „cu un link în curs” | „with a link out” |
   | „Activi” | „Active” | numărul în starea „Activ” | „au intrat prin invitație” | „came in through the invitation” |
   | „Posturi libere” | „Free posts” | posturile din raza sesiunii fără o persoană pusă pe ele | „din {n}, fără un om pus pe ele” cu n = numărul total de posturi din rază | „of {n}, with nobody put on them” |

   Cifrele nu se schimbă când se aplică filtre. Nu există cifre separate pentru „Revocați” (apar doar în detaliul primului card).
4. **Panoul „Lista de oameni”** (titlu h2 cu id `lista`; EN „People list”). În subtitlul panoului: textul de rază și linkul de export.
   - Text de rază: „Vezi toată organizația.” (EN „You see the whole organisation.”) pentru raza „tot”, altfel „Vezi doar oamenii și posturile din raza ta.” (EN „You see only the people and posts within your reach.”).
   - Linkul „Descarcă lista de oameni (CSV)” (EN „Download the people list (CSV)”), `data-testid="people-csv"`, atribut `download`, `title` „Fișierul conține doar oamenii din raza ta, ca pe pagină.” (EN „The file holds only the people within your reach, like the page.”). Adresa: `/consola/export/oameni/oameni`, plus `?eveniment=<id>` când lucrezi într-un eveniment pregătit. Detalii la 5.9.
   - **Formularul de căutare** (metoda GET, rol „search”, trimite către aceeași pagină):
     - Câmp text cu eticheta „Caută” (EN „Search”), numele `q`, valoarea implicită din adresă, substituent „nume, e-mail, firmă, post sau cod” (EN „name, e-mail, company, post or code”).
     - Buton discret „Filtrează” (EN „Filter”), tip submit.
     - Buton discret-link „Resetează” (EN „Reset”) către `/consola/oameni`, doar când există vreun filtru activ (vezi 5.6).
     - Pliant „Filtre” (EN „Filters”), `data-testid="people-filters"`, ocupă tot rândul; este deschis de la început dacă departamentul, starea sau opțiunea demo sunt active. În el:
       - Listă „Departament” (EN „Department”), numele `dep`; prima opțiune „Toate” (EN „All”) cu valoarea goală; apoi un rând pe departament din rază, în ordinea codului, text „{cod} · {nume}” (cod din două cifre, de exemplu „64 · Toalete și dușuri”).
       - Listă „Stare” (EN „Status”), numele `st`; prima opțiune „Toate”; apoi cele cinci stări în ordinea: „Fără post”, „Pe post”, „Invitat”, „Activ”, „Revocat” (EN „No post”, „On a post”, „Invited”, „Active”, „Revoked”); la sfârșit „Titular demo” (EN „Demo holder”) doar în evenimentul de demo.
       - Căsuța „Arată și titularii de demo” (EN „Also show the demo holders”), numele `demo`, valoarea 1, doar în evenimentul de demo.
   - **Starea goală specială a primei vizite** (vezi OAM-32): când nu există niciun parametru în adresă, evenimentul este cel de demo și nimeni nu a fost adus, apare un bloc `data-testid="people-empty-demo"` cu titlul „Încă nu ai adus pe nimeni.” (EN „Nobody added yet.”) și sub el „Adaugă un om de mână sau importă o listă CSV.” (EN „Add a person by hand or import a CSV list.”); lista de dedesubt arată titularii demo.
   - Dacă pe pagină apare cel puțin un rând de titular demo: bandă neutră „Titularii de demo sunt inventați de structură și nu sunt oameni aduși de tine: nu pot fi invitați sau mutați.” (EN „Demo holders are invented by the structure and are not people you added: they cannot be invited or moved.”).
   - **Starea goală** (când filtrul nu lasă niciun rând), `data-testid="people-empty"`, text centrat: dacă nimeni nu a fost adus și nu e filtru activ, „Încă nu ai adus pe nimeni.” plus „Adaugă un om de mână sau importă o listă CSV.”; altfel „Nimeni nu se potrivește filtrului.” (EN „Nobody matches the filter.”).
   - **Tabelul** `data-testid="people-table"`, `aria-label="Oameni"` (EN „People”), cu coloanele (de la stânga la dreapta): „Nume” (EN „Name”), „Post” (EN „Post”), „Departament” (EN „Department”), „Firmă” (EN „Company”), „Stare” (EN „Status”), „Acțiuni” (EN „Actions”). Fiecare rând are atributele `data-kind` (`real` sau `demo`) și `data-status` (cheia stării sau `demo`).
     - Celula „Nume”: numele (text mare), dedesubt e-mailul și telefonul, dacă există, fiecare pe rând propriu, text discret.
     - Celula „Post”: titlul postului, dedesubt „{cod post}” urmat de „, {locul de muncă}” când există; fără post: „fără” (EN „none”) text atenuat.
     - Celula „Departament”: numele departamentului sau „fără”.
     - Celula „Firmă”: firma sau „fără”.
     - Celula „Stare”: insignă cu tonul: Fără post neutru, Pe post accent, Invitat avertisment, Activ succes, Revocat eroare, Titular demo neutru.
     - Celula „Acțiuni”: componenta din 3.4 pentru persoane (nu pentru titularii demo, care au celula goală).
     - Pe telefon (< 768 px) fiecare rând devine două linii: nume, valoarea (insigna de stare), postul pe o linie, acțiunea; celula „Firmă” se ascunde.
   - **Paginarea** (doar când sunt mai multe pagini): `nav` cu eticheta „Pagina {at} din {of}, {n} rezultate” (EN „Page {at} of {of}, {n} results”); legătura „Înapoi” (EN „Back”) când pagina > 1; textul „Pagina {at} din {of}, {n} rezultate”; legătura „Înainte” (EN „Next”) când urmează o pagină. Legăturile păstrează `q`, `dep`, `st`, `demo` și pun `p`. 50 de rânduri pe pagină.
   - Lista de posturi libere pentru completare: un element `datalist` cu id `oam-free-posts`, o opțiune pe post liber din rază (la un departament ales, doar al lui), valoarea este codul postului, textul „{titlu}, {loc}”, cel mult 300 de opțiuni. Câmpurile de post din pagină (formularul „Un om” și „Pune pe post”) sunt legate la ea.
5. **Panoul „Invitații”** (id `invitatii`; EN „Invitations”), subtitlu: primul enunț „O invitație e un link semnat către postul omului.” vizibil, restul „Nu se trimite nimic: copiezi linkul sau arăți codul QR. Cine îl deschide intră pe pagina postului lui, iar starea lui devine Activ la prima intrare.” sub „Detalii” (EN „Details”). EN: „An invitation is a signed link to the person's post.” / „Nothing is sent: you copy the link or show its QR code. Whoever opens it lands on the page of their post, and their status turns Active on the first entry.”
   - Fără invitații în rază: `data-testid="invitations-empty"`, „Nicio invitație încă.” (EN „No invitations yet.”).
   - Tabel `data-testid="invitations-table"`, `aria-label="Invitații"`, coloane: „Persoană”, „Post”, „Invitat de”, „Făcută”, „Expiră”, „Stare”, „Link” (EN „Person”, „Post”, „Invited by”, „Made”, „Expires”, „Status”, „Link”). Rândul are `data-state` (`trimisa`, `acceptata`, `expirata`, `revocata`).
     - „Persoană”: numele. „Post”: titlul, dedesubt codul. „Invitat de”: „Proprietar” / „Organizator” (EN „Owner” / „Organiser”) sau „{titlu post} ({titular}, titular demo)” (EN „{title} ({holder}, demo holder)” pentru un post, sau „necunoscut” (EN „unknown”).
     - „Făcută” și „Expiră”: data și ora în fusul Europe/Bucharest, în forma „27 noiembrie 2026, 12:00” (RO) sau „27 November 2026, 12:00” (EN, 24 de ore); „Expiră” este etichetată și pe telefon.
     - „Stare”: insignă: „Trimisă” (avertisment), „Acceptată” (succes), „Expirată” (neutru), „Oprită” (eroare) (EN „Sent”, „Accepted”, „Expired”, „Stopped”); pentru acceptată, dedesubt „a intrat {data și ora}” (EN „came in {time}”).
     - „Link”: doar pentru invitațiile deschise (neoprite și neexpirate): butonul discret „Copiază linkul” (EN „Copy the link”), după clic „Copiat” (EN „Copied”), `data-testid="copy-invite-link"` cu atributul `data-path` = calea `/intra/<jeton>`; dacă clipboard-ul este refuzat, apare un câmp doar-citire cu adresa întreagă (origine plus cale), cu etichetă „Copiază linkul”, selectat la focus. Apoi, pentru primele 12 invitații deschise din pagină, un pliant „Cod QR” (EN „QR code”) care arată codul QR (SVG, fundal alb, culoare închisă, nivel de corecție M, margine 1; pătrat de cel mult 12 rem lățime) cu `role="img"` și `aria-label` „Cod QR pentru invitația lui {name}” (EN „QR code for the invitation of {name}”).
   - Dacă invitațiile deschise sunt mai multe de 12: sub tabel „Pentru celelalte invitații în curs, copiază linkul sau oprește câteva.” (EN „For the other open invitations, copy the link or stop a few.”).
   - Dacă sesiunea nu are cheia de sesiune configurată (vezi 6.1), tabelul se desenează fără coloana de linkuri (celula „Link” goală).
6. **„Vezi și”** (card de context cu paginile pe care sesiunea le poate deschide, în ordinea): Structura, Acreditări, Poartă, Evenimente (denumirile din meniu; pagina care nu poate fi deschisă de sesiune se omite).

**Stări.**

| Stare | Ce se vede |
|---|---|
| Încărcare | antetul apare întâi; corpul arată scheletul paginii (blocuri cenușii în locul cardurilor și al tabelului) până când datele sunt gata |
| Gol | vezi mai sus (`people-empty`, `people-empty-demo`, `invitations-empty`) |
| Eroare la o acțiune | mesaj lângă acțiune, rol „status”, culoare de eroare; textul vine din 3.6 |
| Telefon | tabelele devin liste de rânduri pe două linii; foaia ocupă ecranul; câmpul de căutare ocupă toată lățimea |
| Fără drept | pagina răspunde 404 („Pagina nu există”, `data-testid="not-found"`), nu 403 |
| Eveniment pregătit activ | nota `oam-event-note`; opțiunea „Titular demo” și căsuța „Arată și titularii de demo” dispar; parametrul `st=demo` este ignorat; nu se arată titulari demo |
| Titulari demo afișați | rânduri `data-kind="demo"` fără acțiuni, cu bandă explicativă |

### 3.2 Foaia „Adaugă oameni”

Se deschide la clic pe „Adaugă oameni”. Titlul foii: „Adaugă oameni” (EN „Add people”); butonul de închidere: „Închide” (EN „Close”); se închide și cu Escape. Conținut, de sus în jos:

1. **Comutator** (grup de radio cu eticheta „Cum îi adaugi”, EN „How to add them”): „Un om” (EN „One person”, `data-testid="add-one"`) este ales de la început; „Din fișier CSV” (EN „From a CSV file”, `data-testid="add-many"`).
2. Dacă este ales „Un om”: formularul 3.3. Dacă este ales „Din fișier CSV”: panoul de import 3.5. Schimbarea comutatorului nu păstrează starea celuilalt panou.
3. Foaia nu se închide singură după adăugare: mesajul de reușită apare în ea, iar lista din spate se reîmprospătează.

### 3.3 Formularul „Un om”

Formular cu `aria-label` „Adaugă un om” (EN „Add a person”), rol „form”. Câmpurile, în grilă pe două coloane (una pe telefon), toate cu `autocomplete` oprit:

| Etichetă RO | EN | Nume câmp | Tip | Obligatoriu | Limită | Note |
|---|---|---|---|---|---|---|
| „Nume” | „Name” | `name` | text | da (atributul `required`) | 80 | |
| „E-mail” | „E-mail” | `email` | e-mail | nu | 120 | validare de browser plus regula OAM-09 |
| „Telefon” | „Phone” | `phone` | telefon | nu | 30 | |
| „Firmă” | „Company” | `firm` | text | nu | 80 | |
| „Post (cod sau nume, poate rămâne gol)” | „Post (code or name, may stay empty)” | `post` | text cu listă | nu | 120 | legat la lista de posturi libere; substituent „cod sau nume post” (EN „post code or name”); ocupă ambele coloane |

Sub câmpuri: butonul „Adaugă” (EN „Add”), tip submit; în timpul acțiunii textul butonului este „Se face…” (EN „Working…”) și butonul este dezactivat. Lângă buton, mesajul de stare (rol „status”): la reușită „{name} a fost adăugat.” (EN „{name} was added.”), culoare de reușită, formularul se golește; la refuz, textele codurilor din 3.6 unite cu un spațiu, culoare de eroare.

### 3.4 Acțiunile unui rând de persoană

Celula „Acțiuni” a unui rând de persoană (`data-testid="person-actions"`), de sus în jos:

1. **Persoană „Revocat”**: doar textul „Revocat”; nicio acțiune.
2. **Formular de postare**: câmp text (`aria-label` „{Pune pe post sau Mută}: {nume}”, de exemplu „Pune pe post: Ion Mână”; substituent „cod sau nume post”; lățime maximă 14 rem; listă legată la posturile libere; cel mult 120 de caractere) și butonul discret „Pune pe post” (EN „Put on post”) când persoana nu are post, „Mută” (EN „Move”) când are. Butonul este dezactivat cât timp câmpul e gol sau acțiunea rulează. Reușită: „{name} e pe postul nou.” (EN „{name} is on the new post.”) și câmpul se golește.
3. **Bloc de invitare**, doar când persoana are post și starea este „Pe post”:
   - listă „Valabilă” (EN „Valid for”) cu trei opțiuni: „4 ore” (valoarea 4), „24 de ore” (24, ales de la început), „48 de ore” (48) (EN „4 hours”, „24 hours”, „48 hours”);
   - listă „Acreditare” (EN „Accreditation”), `data-testid="invite-type"`, cu opțiunile „Staff”, „Artist”, „Partener”, „Presă” (EN „Staff”, „Artist”, „Partner”, „Press”); „Staff” este ales de la început;
   - butonul „Invită” (EN „Invite”), `data-testid="invite"`. Reușită: „Invitația pentru {name} e făcută. Linkul e mai jos, la Invitații.” (EN „The invitation for {name} is made. The link is below, under Invitations.”).
4. **Oprirea invitației**: butonul discret „Oprește invitația” (EN „Stop invitation”), doar când persoana are o invitație neoprită și starea este „Invitat” sau „Activ”. Reușită: „Invitația e oprită.” (EN „The invitation is stopped.”).
5. **„Retrage accesul”** (EN „Withdraw access”): buton discret, `data-testid="revoke-person"`. Deschide un dialog de confirmare (rol „alertdialog”, ton distructiv, focus pe „Renunț”, se închide la Escape și la clic pe fundal): titlul „Retrage accesul”; corpul „Retragi accesul lui {name}? Postul se eliberează și invitațiile lui se opresc.” (EN „Withdraw {name}'s access? The post is freed and their invitations stop.”); butonul de confirmare „Retrage accesul”; butonul de anulare „Renunț” (EN „Cancel”). Reușită: „Accesul lui {name} e retras.” (EN „{name}'s access is withdrawn.”).
6. Mesajul de stare comun al celulei (rol „status”): reușită în culoare de reușită, refuz în culoare de eroare cu textele din 3.6, unite cu un spațiu. Cât durează o acțiune, butoanele sunt dezactivate.

### 3.5 Panoul de import CSV (în foaia „Adaugă oameni”)

De sus în jos:

1. Text de ajutor: „Lipește tabelul sau alege un fișier. Prima linie e antetul: nume (obligatoriu), e-mail, telefon, firmă, cod post, post. Nu se scrie nimic până nu confirmi previzualizarea. Oamenii se adaugă, nimic existent nu se schimbă.” (EN „Paste the table or choose a file. The first line is the header: name (required), e-mail, phone, company, post code, post. Nothing is written until you confirm the preview. People are added, nothing existing is changed.”).
2. Când evenimentul pregătit are un exemplu propriu: rând discret „Exemplul de aici are șefii departamentelor evenimentului, după codul postului, și un rând greșit pe care previzualizarea îl arată refuzat.” (EN „The example here has the head of every department of the event, by post code, and one wrong row that the preview shows as refused.”).
3. Câmpul „Tabelul CSV” (EN „The CSV table”): zonă de text cu 7 rânduri, font monospațiat, fără corectură ortografică, `data-testid="import-text"`. Orice modificare a textului șterge planul, raportul și erorile.
4. Rândul de butoane: „Sau alege un fișier” (EN „Or choose a file”), `data-testid="import-file"`, acceptă `.csv`, `text/csv` și `text/plain`; „Pune un exemplu” (EN „Insert an example”) care pune în câmp exemplul evenimentului, sau, dacă nu există, textul „nume,e-mail,firmă\nAna Exemplu,ana@exemplu.test,Firma Demo SRL\nBogdan Exemplu,bogdan@exemplu.test,Firma Demo SRL” (EN „name,e-mail,company\nAna Exemplu,...” cu aceleași două rânduri, antet „name,e-mail,company”); „Previzualizează” (EN „Preview”), `data-testid="import-preview"`, dezactivat cât textul este gol (după tăiere) sau o acțiune rulează, cu textul „Se face…” cât rulează și nu există încă plan.
   - Fișierul se citește în browser în câmp (ce se verifică este exact ce se vede). Un fișier mai mare de 240 000 de octeți nu se citește: câmpul se golește și apare eroarea `CSV_TOO_BIG`.
5. **Erori de fișier** (dacă previzualizarea sau confirmarea refuză tot fișierul): bandă de ton „scarlet”, rol „alert”, cu textele codurilor unite cu un spațiu (3.6).
6. **Planul** (`data-testid="import-plan"`), după o previzualizare reușită:
   - bandă cu rol „status”: ton „brand” dacă există ceva de adăugat, „warn” dacă nu: „{add} de adăugat, {skip} de sărit. Nimic nu e scris încă.” (EN „{add} to add, {skip} to skip. Nothing is written yet.”);
   - dacă antetul are coloane necunoscute: „Coloane ignorate: {cols}.” (EN „Columns ignored: {cols}.”), cu numele coloanelor separate prin „, ”;
   - tabel cu `aria-label` „Rânduri” (EN „Rows”), coloane „Linia”, „Nume”, „Post”, „Stare” (EN „Line”, „Name”, „Post”, „Status”), un rând pe rând de date, `data-testid="import-row"` și `data-ok="true"` sau `"false"`:
     - „Linia”: numărul liniei din fișier (antetul este linia 1);
     - „Nume”: numele, sau „fără” (EN „none”) dacă lipsește; dedesubt e-mailul, dacă există;
     - „Post”: titlul și codul postului găsit; altfel textul scris în fișier (codul sau numele de post, așa cum a fost scris), altfel „fără”; când numele se potrivește la mai multe posturi: sub el „Se potrivește la: {cod1, cod2, ...}” (EN „Fits: {list}”), cel mult cinci coduri;
     - „Stare”: insignă „Se adaugă” (succes; EN „Will be added”) sau „Se sare” (avertisment; EN „Will be skipped”) cu lista motivelor sub ea, un motiv pe rând, cu textele din 3.6;
   - butonul „Confirmă importul ({n})” (EN „Confirm the import ({n})”), `data-testid="import-confirm"`, cu n = numărul de rânduri de adăugat; când n este 0 textul devine „Niciun rând nu poate fi adăugat.” (EN „No row can be added.”) și butonul este dezactivat; dezactivat și cât rulează o acțiune;
   - butonul discret „Renunț” (EN „Discard”): golește câmpul și planul.
7. **Raportul** (`data-testid="import-report"`), după o confirmare reușită: bandă de ton „ok”, rol „status”: „{added} adăugați, {skipped} săriți.” (EN „{added} added, {skipped} skipped.”); dacă au fost sărite rânduri: titlul „De ce au fost săriți” (EN „Why they were skipped”) și o listă „{n} × {text motiv}” cu un rând pe cod de motiv. După confirmare câmpul de text se golește.

### 3.6 Mesajele de refuz (verbatim, în limba paginii)

Codul din coloana întâi este valoarea returnată de domeniu și de acțiuni; ecranul ia textul din dicționar. Un cod necunoscut se spune „Nu s-a putut. Încearcă din nou.” (EN „That did not work. Try again.”).

| Cod | RO | EN |
|---|---|---|
| `NAME_MISSING` | Lipsește numele. | The name is missing. |
| `NAME_LONG` | Numele e prea lung. | The name is too long. |
| `EMAIL_BAD` | Adresa de e-mail nu arată bine. | The e-mail address doesn't look right. |
| `PHONE_BAD` | Numărul de telefon nu arată bine. | The phone number doesn't look right. |
| `FIRM_LONG` | Numele firmei e prea lung. | The company name is too long. |
| `POST_UNKNOWN` | Postul nu există. | The post does not exist. |
| `POST_AMBIGUOUS` | Numele se potrivește la mai multe posturi. Scrie codul. | The name fits several posts. Write the code. |
| `POST_MISMATCH` | Codul și numele arată spre posturi diferite. | The code and the name point at different posts. |
| `POST_TAKEN` | Postul e ocupat. | The post is taken. |
| `POST_OUT_OF_SCOPE` | Postul e în afara razei tale. | The post is outside your reach. |
| `POST_REQUIRED` | Rândul are nevoie de un post. | The row needs a post. |
| `DUPLICATE` | Persoana e deja în listă. | The person is already on the list. |
| `DUPLICATE_IN_FILE` | Persoana apare de două ori în fișier. | The person appears twice in the file. |
| `LIMIT_PEOPLE` | Lista de oameni e plină. | The list of people is full. |
| `PERSON_NOT_FOUND` | Persoana nu există sau nu e în raza ta. | The person does not exist or is out of your reach. |
| `PERSON_REVOKED` | Persoana are accesul retras. | The person has no access any more. |
| `ALREADY_REVOKED` | Accesul a fost deja retras. | The access was already withdrawn. |
| `SAME_POST` | Persoana e deja pe acest post. | The person is already on this post. |
| `NO_POST` | Persoana nu are post. | The person has no post. |
| `ALREADY_INVITED` | Persoana are deja o invitație în curs. Oprește-o înainte de una nouă. | The person already has an invitation out. Stop it before making a new one. |
| `ALREADY_ACTIVE` | Persoana a intrat deja prin invitație. | The person already came in through an invitation. |
| `BAD_EXPIRY` | Expirarea nu e bună. | The expiry is not valid. |
| `TOO_MANY_LINKS` | Sunt prea multe linkuri active. Oprește câteva și încearcă din nou. | Too many links are active. Stop a few and try again. |
| `LIMIT_INVITATIONS` | Istoricul de invitații e plin. | The invitation history is full. |
| `INVITATION_NOT_FOUND` | Invitația nu există sau nu e în raza ta. | The invitation does not exist or is out of your reach. |
| `INVITATION_REVOKED` | Invitația a fost deja oprită. | The invitation was already stopped. |
| `CSV_TOO_BIG` | Textul e prea mare. Împarte fișierul în mai multe. | The text is too big. Split the file into several. |
| `CSV_EMPTY` | Nu e nimic de citit. | There is nothing to read. |
| `CSV_QUOTE` | Un câmp a rămas cu ghilimele deschise. | A field was left with an open quote. |
| `NO_NAME_COLUMN` | Antetul nu are coloana nume. | The header has no name column. |
| `DUPLICATE_COLUMN` | Aceeași coloană apare de două ori în antet. | The same column appears twice in the header. |
| `TOO_MANY_ROWS` | Sunt prea multe rânduri într-un import. | Too many rows in one import. |
| `NOT_ALLOWED` | Nu ai voie să faci asta. | You are not allowed to do this. |
| (orice alt cod) | Nu s-a putut. Încearcă din nou. | That did not work. Try again. |

Domeniul are și propoziții proprii în română pentru aceleași coduri (de exemplu `PERSON_NOT_FOUND`: „Persoana nu există.”; `TOO_MANY_ROWS`: „Cel mult 500 de rânduri într-un import.”); ecranul le înlocuiește mereu cu textele din tabel. Un test cere ca fiecare cod al domeniului să aibă text în ambele limbi.

### 3.7 `/consola/oameni/<codul postului>` (dosarul persoanei)

**Scop.** Dosarul de angajat al titularului unui post: toate câmpurile pe care aplicația le ține despre el, cu vizibilitate pe clase. Adresa folosește **codul postului** (de exemplu `/consola/oameni/64a.3`), nu un id de persoană. Se ajunge din linkul „Dosarul persoanei” (EN „The file of the person”, `data-testid="dosar-link"`) de pe pagina unui post, din arborele echipei (`data-testid="arbore-om"`, modulul 13), din saltul rapid (modulul 03) și din răspunsurile QM.

**Ordinea elementelor.**

1. Legătura de întoarcere, deasupra paginii, în afara încărcării: „Oameni” (EN „People”) către `/consola/oameni`.
2. Containerul paginii: `data-testid="dosar-persoana"`.
3. **Antetul**: h1 = numele titularului; subtitlu: insignă de accent cu titlul postului; insignă neutră „Date de demo, inventate” (EN „Demo data, invented”); textul „Post {codul}” (EN „Post {code}”).
4. **Patru secțiuni** (carduri, `data-testid="dosar-sectiune-<id>"`), fiecare cu h2 și o listă de definiții. O secțiune se desenează doar dacă sesiunea poate cunoaște cel puțin o clasă de câmp din ea:

   | id | Titlu RO | Titlu EN | Clase de câmp |
   |---|---|---|---|
   | `post` | „Post și loc de muncă” | „Post and workplace” | publice |
   | `angajare` | „Angajare și contract” | „Employment and contract” | de lucru, de contract |
   | `personal` | „Date personale” | „Personal data” | personale |
   | `plata` | „Plată” | „Pay” | de plată |

   Fiecare rând al listei: etichetă (cu prima literă mare) și valoare; atributul `data-field` = numele câmpului; valoarea are `data-testid="dosar-<câmp>"`. Pe ecran lat eticheta ocupă 15 rem și valoarea restul; pe telefon sunt una sub alta. Câmpurile și textele sunt în 4.5.
   Valoarea unei date se desenează în element `time` cu atributul `datetime` = ziua în formă `AAAA-LL-ZZ`, dar numai dacă valoarea brută este o zi, textul nu are virgulă și are sub 24 de caractere (altfel este text simplu).
5. **Pliant** „Ce nu se ține în aplicație” (EN „What the app does not hold”) cu textul: „Aplicația nu ține, în mod intenționat, CNP-ul sau alt număr de identitate, adresa de acasă, date despre sănătate sau despre familie. Toate datele de aici sunt de demo, inventate.” (EN „The app deliberately holds no national ID number, home address, health data or family data. Everything here is invented demo data.”).
6. Legătura „Postul acestei persoane” (EN „The post of this person”) către `/consola/post/<cod>`, doar pentru sesiunile care pot deschide pagina postului (organizator și proprietar).

**Limba.** Pagina urmează limba sesiunii (RO sau EN) la titluri, etichete, valori și text.

**Stări.**

| Stare | Ce se vede |
|---|---|
| Încărcare | legătura de întoarcere, apoi scheletul paginii |
| Fără drept la pagina Oameni (post simplu, șef de echipă, client, artist, echipă) | 404 „Pagina nu există” (`data-testid="not-found"`) |
| Cod de post inexistent sau persoană din afara părții sesiunii | același 404 (o persoană din afara părții nu există pentru sesiune) |
| Șef de departament sau director | secțiunile `post` și `angajare`; fără `personal` și fără `plata`; eticheta „data nașterii” și valoarea ei nu apar nicăieri în pagină |
| Proprietar, organizator | toate cele patru secțiuni |
| Telefon | secțiuni una sub alta, etichete deasupra valorilor |

### 3.8 Trimitere: „Sunt la post” și turele (în modulul 14)

Pe `/eu` (modulul 14) un post vede „Sunt la post” (EN „I'm at my post”). Tura și postul vin din structura din modulul 06 și din dosar (secțiunea 4.5). Mesajele proprii acelui buton („Nu știm încă locul tău de lucru, deci nu poți da „Sunt la post”.”; „Ai dat deja „Sunt la post” acum un minut.”; intervalul de un minut) sunt definite acolo. Modulul 12 le datorează doar un lucru: titularul afișat pe `/eu` este cel din OAM-29.

## 4. Date

Entitățile partajate (posturi, departamente, locuri de muncă, linkuri de telefon, jurnal, firme, contracte) sunt descrise în [../04-date.md](../04-date.md) și în modulele lor; aici sunt câmpurile pe care le citește sau le scrie acest modul. Toate înregistrările scrise de acest modul sunt marcate demo (jurnalul le ține cu `synthetic` adevărat).

### 4.1 Persoana (scrisă; o înregistrare pe om adus)

Stă în colecția „oameni”, sub cheia unică „state”, în lista `people`, în ordinea în care au fost adăugate. Ordinea este ordinea exportului.

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `om-` plus patru cifre; contor comun cu invitațiile și acreditările (4.3) | `om-0001` |
| `name` | text, cel mult 80 | da | numele, curățat (OAM-08) | `Ion Mână` |
| `email` | text sau nul, cel mult 120 | nu | cu litere mici | `ion-mana@example.test` |
| `phone` | text sau nul, cel mult 30 | nu | așa cum a fost scris | `+40 700 111 222` |
| `firm` | text sau nul, cel mult 80 | nu | angajatorul așa cum l-a scris organizatorul | `Firma Demo SRL` |
| `post_id` | text sau nul | nu | postul ocupat; nul când nu are post sau accesul a fost retras | `F4` |
| `department_id` | text sau nul | nu | departamentul postului; pentru o persoană fără post, departamentul „de casă” al șefului care a adăugat-o; nul pentru oamenii organizatorului fără post | `dep-04` |
| `added_at` | moment ISO | da | când a fost adăugată | `2026-11-27T10:00:00.000Z` |
| `added_by` | text | da | `organizator`, `proprietar` sau `post:<cod post>` | `post:F64` |
| `source` | text | da | `manual` sau `csv` | `csv` |
| `revoked_at` | moment sau nul | da | momentul retragerii accesului | nul |
| `revoked_by` | text sau nul | da | cine a retras | nul |

### 4.2 Invitația (scrisă)

În lista `invitations`, în ordinea creării.

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `inv-` plus patru cifre, din același contor | `inv-0002` |
| `person_id` | text | da | persoana | `om-0001` |
| `post_id` | text | da | postul din momentul invitației | `F7` |
| `link_id` | text | da | linkul de telefon din [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md): `link-` plus patru cifre (într-un eveniment pregătit: `<id eveniment>-link-` plus patru cifre) | `link-0003` |
| `issued_by` | text | da | `organizator`, `proprietar` sau `post:<cod>` | `proprietar` |
| `issued_at` | moment | da | | `2026-11-27T10:00:00.000Z` |
| `expires_at` | moment | da | momentul de expirare al linkului (`issued_at` plus orele alese) | `2026-11-28T10:00:00.000Z` |
| `accepted_at` | moment sau nul | da | prima intrare prin link | nul |
| `revoked_at` | moment sau nul | da | | nul |
| `revoked_by` | text sau nul | da | | nul |
| `revoke_reason` | `manual`, `moved`, `person` sau nul | da | de ce a fost oprită | nul |

Starea unei invitații nu se stochează; se calculează (OAM-03).

### 4.3 Starea paginii Oameni, contorul și limitele

- O singură stare per eveniment (demo sau pregătit): lista `people`, lista `invitations`, lista `accreditations` (modulul 14) și regulile de acreditare `accreditation_rules` (modulul 14). Un depozit gol se citește ca stare goală; o citire nu scrie nimic.
- **Contorul de id-uri**: un singur contor pentru `om-`, `inv-` și `acr-`, ca id-urile să nu se ciocnească; primul id emis este cu numărul 1, cu patru cifre completate cu zerouri. „Pornește de la zero” (modulul 04) șterge starea și contorul.
- **Limite** (păstrează depozitul mic):

| Limită | Valoare |
|---|---|
| oameni în listă (și cei cu acces retras) | 1500 |
| invitații în istoric | 2500 |
| acreditări (modulul 14) | 2500 |
| rânduri de date într-un import | 500 |
| caractere într-un text CSV | 120 000 |
| nume / e-mail / telefon / firmă | 80 / 120 / 30 / 80 caractere |
| lungimea maximă a unei celule din CSV | 200 de caractere (tăiată) |
| valabilitatea unei invitații | de la 1 la 48 de ore |
| linkuri de telefon active în același timp | 200 în evenimentul de demo, 1000 într-un eveniment pregătit |
| rânduri pe pagină în listă | 50 |
| posturi libere în lista de completare | 300 |
| coduri de potrivire arătate la un nume ambiguu | 5 |
| coduri QR desenate pe pagină | 12 |

### 4.4 Ce se citește din alte module

| Entitate | Câmpuri folosite | De unde |
|---|---|---|
| Post | `id`, `title`, `holder`, `employer`, `level`, `shift`, `boss_id`, `department_id`, `direction_id`, `subdepartment_id`, `work_point_id` | [06 Structura și deciziile](06-structura-decizii.md) |
| Departament | `id`, `code`, `name`, `direction_id`, `enabled` | 06 |
| Loc de muncă | `id`, `display_name` | 06 |
| Link de telefon | `id`, `post_id`, `issued_at`, `expires_at`, `issued_by`, `last_seen_at`; lista celor oprite | 14 |
| Firmă | `name`, `contact.name`, `contact.role`, `contact.email` | [15 Firme și contracte](15-firme-contracte.md) |
| Contract comercial | `id`, `firm_id`, `department_id`, `status`, `start`, `end`, `value` | 15 |
| Ciorna de salarizare | tariful pe oră, orele pe zi, sporul de noapte | [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) |
| Evenimentul activ | `id`, `name` | [05 Evenimente](05-evenimente.md) |

### 4.5 Înregistrarea de dosar a unei persoane (calculată, niciodată stocată)

O înregistrare pentru fiecare post din structură, cheia este `post_id`. Se calculează din post, mereu la fel (5.7). Coloana „Clasa” hotărăște cine o vede (OAM-38). „Câmp cu text” înseamnă că ecranul și QM spun valoarea cu regula din coloana „Cum se spune”. Câmpul `name` (titularul) este intern: dă titlul paginii, nu este un rând.

| Câmp | Clasa | Etichetă RO | Etichetă EN | Tip | Cum se spune (RO / EN) |
|---|---|---|---|---|---|
| `post_id` | publică | codul postului | post code | text | codul |
| `post_title` | publică | postul | post | text | titlul |
| `department_id` | publică | departamentul | department | text sau nul | numele departamentului; nul: „fără departament” / „no department” |
| `direction_id` | publică | direcția | direction | text | numele direcției |
| `work_point_id` | publică | locul de muncă | workplace | text | numele de afișare al locului |
| `shift` | publică | tura | shift | `A`, `B`, `C`, `birou` | RO: „Tura A, 07:00 până la 15:00”, „Tura B, 15:00 până la 23:00”, „Tura C, 23:00 până la 07:00”, „Birou, 09:00 până la 18:00”; EN: „shift A, 07:00 to 15:00”, „shift B, 15:00 to 23:00”, „shift C, 23:00 to 07:00”, „office hours, 09:00 to 18:00” |
| `employer` | publică | angajatorul | employer | text | „Organizator” sau numele firmei furnizoare |
| `manager` | de lucru | șeful direct | direct manager | obiect sau nul | „{nume}, {titlu}”; nul: „nu are, e postul de la vârf” / „none, this is the top post” |
| `date_of_birth` | personală | data nașterii | date of birth | zi | „1 iulie 1998” / „1 July 1998” |
| `employment_type` | de lucru | tipul de angajare | employment type | patru valori | „normă întreagă”, „jumătate de normă”, „sezonier”, „prin firmă (contractor)” / „full time”, „part time”, „seasonal”, „contractor via a firm” |
| `hire_date` | de lucru | data angajării | hire date | zi sau nul | ziua; nul: „nu e angajat al organizatorului, lucrează prin {firma}” / „not hired by the organiser, works through {firm}” |
| `contract_number` | de contract | numărul contractului de muncă | employment contract number | text sau nul | numărul; nul: „fără contract de muncă cu organizatorul, lucrează prin {firma}, contract comercial {numărul contractului firmei sau -}” / „no employment contract with the organiser, works through {firm} under firm contract {number or -}” |
| `contract_signed_at` | de contract | data semnării contractului de muncă | employment contract signing date | zi sau nul | ziua; nul: „contractul comercial al firmei a fost semnat pe {ziua sau -}” / „the firm contract was signed on {day or -}” |
| `contract_start` | de contract | începutul contractului | contract start | zi sau nul | ziua; nul: „nu este ținut” / „not held” |
| `contract_end` | de contract | sfârșitul contractului | contract end | zi sau nul | ziua; nul cu început: „fără dată de sfârșit, pe durată nedeterminată” / „no end date, open-ended”; nul fără început: „nu este ținut” / „not held” |
| `pay_basis` | de plată | baza de plată | pay basis | obiect | RO: „{tarif} pe oră, tariful de demo al nivelului {nivel}{, cu sporul de noapte de 25%}, {ore} ore pe zi”; EN: „{tarif} an hour, the demo rate of the level {level}{, with the night supplement of 25%}, {hours} hours a day”. Tariful este în lei cu două zecimale, virgulă zecimală și punct la mii, de exemplu „45,00 lei”. Nivelul în română: „Direcție generală”, „Director de direcție”, „Șef de departament”, „Șef de echipă”, „Execuție”; în engleză „General management”, „Director of a direction”, „Head of department”, „Team lead”, „Execution” |
| `work_phone` | de lucru | telefonul de serviciu | work phone | text | „tel. demo 0818” |
| `work_email` | de lucru | e-mailul de serviciu | work e-mail | text | adresa |
| `firm_contract_number` | de contract | numărul contractului firmei | firm contract number | text sau nul | numărul; nul: „nu lucrează prin firmă” / „does not work through a firm” |
| `firm_contract_signed_at` | de contract | data semnării contractului firmei | firm contract signing date | zi sau nul | ziua (RO sau EN); nul: „nu lucrează prin firmă” / „does not work through a firm” |

**Cine vede ce, pe clase** (OAM-38):

| Clasă | Câmpuri | Proprietar, organizator, director general | Șef de departament sau director de direcție (pentru oamenii părții lui) | Alt post |
|---|---|---|---|---|
| publică | `post_id`, `post_title`, `department_id`, `direction_id`, `work_point_id`, `shift`, `employer` | da | da | nu are acces la pagină (404) |
| de lucru | `manager`, `employment_type`, `hire_date`, `work_phone`, `work_email` | da | da | nu |
| de contract | `contract_number`, `contract_signed_at`, `contract_start`, `contract_end`, `firm_contract_number`, `firm_contract_signed_at` | da | da | nu |
| personală | `date_of_birth` | da | nu | nu |
| de plată | `pay_basis` | da | nu | nu |

Datele din cuvinte: ziua fără zero în față, numele lunii în litere (ianuarie, februarie, martie, aprilie, mai, iunie, iulie, august, septembrie, octombrie, noiembrie, decembrie; January ... December), apoi anul din patru cifre.

Câmp intern (nu este rând): `name`. `pay_basis` este un obiect cu `rate` (în bani pe oră), `night_supplement` (da sau nu), `level` (nivelul postului) și `hours_per_day`; `manager` este un obiect cu `post_id`, `name` și `title`.

### 4.6 Rândul listei și vederea paginii (calculate)

**Rândul listei** (un rând pe persoană sau pe titular demo):

| Câmp | Sens |
|---|---|
| `key` | id-ul persoanei sau `demo:<cod post>` |
| `kind` | `real` sau `demo` |
| `id` | id-ul persoanei; nul pentru demo |
| `name`, `email`, `phone`, `firm` | pentru demo: titularul, nul, nul, angajatorul postului |
| `post_id`, `post_title`, `work_point` | postul și locul lui (nul când nu are) |
| `department_id`, `department` | departamentul și numele lui |
| `status` | una din `fara_post`, `pe_post`, `invitat`, `activ`, `revocat`, `demo` |
| `invitation_id` | cea mai nouă invitație neoprită a persoanei sau nul |

**Vederea paginii**: `rows`, `total` (rânduri după filtre), `page`, `pages`, `counts` (pe cele cinci stări, înainte de filtre), `free_posts`, `demo_posts` (posturile din rază), `departments` (id, cod, nume, în ordinea codului).

### 4.7 Planul unui import (calculat, nescris)

| Câmp | Sens |
|---|---|
| `line` | linia din fișier unde începe înregistrarea (antetul e linia 1) |
| `name`, `email` (cu litere mici, sau nul), `phone`, `firm` | curățate; goale devin nul |
| `post_ref` | ce spune rândul despre post: codul dacă există, altfel numele |
| `post_id`, `post_title`, `department_id` | postul găsit și departamentul noii persoane |
| `errors` | lista codurilor de motiv, în ordinea din OAM-14; goală: rândul se adaugă |
| `candidates` | cel mult cinci id-uri de posturi, când numele este ambiguu |

Planul întreg: `rows`, `ignored` (numele coloanelor necunoscute), `add`, `skip`, `reasons` (cod și numărul de rânduri cu acel cod). Raportul confirmării: `added`, `skipped`, `reasons`, `person_ids` (id-urile noilor persoane), `skipped_rows` (linia, numele, motivele).

### 4.8 Cele șase coloane ale importului și coloanele exportului

**Antetul importului** (aliasurile se compară fără diacritice, cu litere mici, orice grup de caractere care nu e literă sau cifră devine un spațiu, spațiile de la capete se taie):

| Coloană | Aliasuri acceptate |
|---|---|
| nume (obligatorie) | nume, name, nume si prenume, nume prenume, full name, fullname, persoana, person |
| e-mail | email, e mail (adică „e-mail”), mail, adresa email |
| telefon | telefon, phone, tel, mobil, mobile, numar telefon |
| firmă | firma, company, companie, angajator, employer, organizatie, organization |
| cod post | cod, cod post, post id, id post, post code, code, cod_post |
| post (nume) | post, functie, rol, role, titlu, title, position, nume post |

**Exportul** (`/consola/export/oameni/oameni`), coloanele în ordine: „Nume”, „E-mail”, „Telefon”, „Firmă”, „Cod post”, „Post”, „Departament”, „Stare”, „Adăugat la”, „Adăugat de”, „Sursa”. Cuvintele pentru stare: „fără post”, „pe post”, „invitat”, „activ”, „revocat”. Sursa: „CSV” sau „de mână”. Numele fișierului: `scena-oameni.csv`.

### 4.9 Datele demo exacte (valorile de care depind testele)

**Ceasuri.** Magazia demo se seamănă la 2026-11-26 12:00 UTC. Ziua de referință a datelor de dosar este 2026-11-26. Testele despre oameni folosesc momentul 2026-11-27 10:00 UTC. Testele de browser folosesc ceasul real.

**Structura demo** (modulul 06): 12 direcții, 84 de departamente (coduri de la 01 la 84, codul din două cifre), 168 de subdepartamente, 48 de locuri de muncă, 959 de posturi.

| Nivel | Posturi |
|---|---|
| Direcție generală | 1 |
| Director de direcție | 11 |
| Șef de departament | 83 |
| Șef de echipă | 276 |
| Execuție | 588 |

| Tură | Posturi |
|---|---|
| `birou` | 530 |
| `A` | 147 |
| `B` | 147 |
| `C` | 135 |

Postul `DG` („Director general”, titular Ilinca Pufulescu) are raza „tot”. Direcțiile `D2` până la `D12` au un director fiecare (nivel „Director de direcție”, fără departament).

**Tipurile de angajare în dosare** (959 de înregistrări): normă întreagă 353, sezonier 193, jumătate de normă 83, prin firmă 330; pe niveluri: directorul general și cei 11 directori 12 normă întreagă; cei 83 de șefi de departament toți normă întreagă; șefii de echipă 148 normă întreagă, 30 jumătate de normă, 98 prin firmă; execuție 110 normă întreagă, 193 sezonier, 53 jumătate de normă, 232 prin firmă. 135 de înregistrări au spor de noapte (cele cu tura C).

**Tarifele demo pe oră** (în bani): Direcție generală 12 000; Director de direcție 9 500; Șef de departament 7 000; Șef de echipă 4 500; Execuție 3 000. Tura C se plătește cu 25% mai mult (rotunjit): 5 625 pentru șef de echipă, 3 750 pentru execuție. Orele pe zi: tura A, B, C 8; `birou` 9.

**Dosarele folosite de teste** (valori exacte):

| Cod post | Nume | Titlu post | Departament | Direcție | Loc | Tură | Angajator | Șef direct |
|---|---|---|---|---|---|---|---|---|
| `64a.3` | Paula Tărâmescu | Șef bloc sanitar | dep-64 „Toalete și dușuri” | dir-9 | bloc-sanitar-3 | A | Sanitar Demo Șase SRL | F64, Cosmin Fâlfâitoru, Manager facilități sanitare |
| `64a.3.1.1` | Nelu Scânteieru | Agent igienizare | dep-64 | dir-9 | bloc-sanitar-3 | B | Sanitar Demo Șase SRL | 64a.3, Paula Tărâmescu, Șef bloc sanitar |
| `F64` | Cosmin Fâlfâitoru | Manager facilități sanitare | dep-64 | dir-9 | central | birou | Organizator | D9, Maria Gâlgâitoru, Director servicii de amplasament |
| `F46` | Emanuel Hățișanu | Manager securitate | dep-46 „Securitate și pază” | dir-7 | central | birou | Organizator | D7, Corina Gogoșaru, Director siguranță operațională |
| `F4` | Paula Perișor | Director operațiuni teren | dep-04 „Operațiuni de zonă” | dir-1 | central | birou | Organizator | DG, Ilinca Pufulescu, Director general |
| `F5` | Maria Hățișanu | Manager Event Control | dep-05 „Event Control” | dir-1 | central | birou | Organizator | DG, Ilinca Pufulescu, Director general |
| `F7` | Irina Ghiocelu | Director juridic | dep-07 „Juridic și contracte” | dir-2 | central | birou | Organizator | D2, Matei Nostimescu, Director afaceri juridice și instituționale |

| Cod post | Data nașterii | Tip angajare | Data angajării | Număr contract muncă | Semnat | Început | Sfârșit | Plată (bani pe oră, nivel, spor, ore) | Telefon | E-mail | Contract firmă | Semnat firmă |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `64a.3` | 1998-07-01 | prin firmă | nul | nul | nul | nul | nul | 4500, Șef de echipă, nu, 8 | tel. demo 0818 | paula.taramescu@sanitar-demo-sase.example.test | CTR-2026-033 | 2026-04-04 |
| `64a.3.1.1` | 2005-03-03 | prin firmă | nul | nul | nul | nul | nul | 3000, Execuție, nu, 8 | tel. demo 0819 | nelu.scanteieru@sanitar-demo-sase.example.test | CTR-2026-033 | 2026-04-04 |
| `F64` | 1983-07-06 | normă întreagă | 2018-06-22 | CIM-2018-00609 | 2018-06-20 | 2018-06-22 | nul | 7000, Șef de departament, nu, 9 | tel. demo 1039 | cosmin.falfaitoru@scena-demo.example.test | nul | nul |
| `F46` | 1981-07-28 | normă întreagă | 2018-12-02 | CIM-2018-00591 | 2018-11-29 | 2018-12-02 | nul | 7000, Șef de departament, nu, 9 | tel. demo 1021 | emanuel.hatisanu@scena-demo.example.test | nul | nul |
| `F4` | 1981-12-23 | normă întreagă | 2018-06-20 | CIM-2018-00549 | 2018-06-19 | 2018-06-20 | nul | 7000, Șef de departament, nu, 9 | tel. demo 0979 | paula.perisor@scena-demo.example.test | nul | nul |
| `F5` | 1976-11-11 | normă întreagă | 2021-01-09 | CIM-2021-00550 | 2021-01-07 | 2021-01-09 | nul | 7000, Șef de departament, nu, 9 | tel. demo 0980 | maria.hatisanu@scena-demo.example.test | nul | nul |
| `F7` | 1990-12-23 | normă întreagă | 2018-06-13 | CIM-2018-00552 | 2018-06-10 | 2018-06-13 | nul | 7000, Șef de departament, nu, 9 | tel. demo 0982 | irina.ghiocelu@scena-demo.example.test | nul | nul |

Un exemplu sezonier: `1a.1.1.1`, Bogdan Mămăligescu, „Consilier executiv”, dep-01, tura `birou`: născut 2000-04-17, angajat 2026-10-29, contract CIM-2026-00002 semnat 2026-10-23, de la 2026-10-29 până la 2026-12-08, 3000 bani pe oră, telefon „tel. demo 0102”, e-mail `bogdan.mamaligescu@scena-demo.example.test`. Un exemplu cu jumătate de normă: `3b.1`, Dorian Tărâmescu, „Responsabil documente”, dep-03, tura `birou`: născut 1988-05-09, angajat 2025-03-06, contract CIM-2025-00016 semnat 2025-03-04, fără dată de sfârșit, 4500 bani pe oră, 9 ore pe zi, telefon „tel. demo 0116”.

**Puncte de verificare pentru ordinea numerotării** (ordinea naturală a codurilor de post, vezi 5.7): primele douăsprezece coduri sunt, în ordine: `1a.1`, `1a.1.1.1`, `1a.1.2.1`, `1b.1`, `1b.1.1.1`, `1b.1.2.1`, `2a.1`, `2a.1.1.1`, `2a.1.2.1`, `2b.1`, `2b.1.1.1`, `2b.1.2.1`; ultimele șase: `F79` până la `F84`. Poziția de la zero a unor coduri: `64a.3` 717, `64a.3.1.1` 718, `D2` 864, `D9` 871, `DG` 875, `F4` 878, `F5` 879, `F7` 881, `F46` 920, `F64` 938. Telefonul este „tel. demo ” plus 101 plus poziția, pe patru cifre. Numerele de contract de muncă ale directorilor: `DG` CIM-2019-00546, `D2` CIM-2019-00535, `D9` CIM-2018-00542.

**Firme și contracte comerciale (din modulul 15) folosite în dosar:** `firma-06` „Sanitar Demo Șase SRL”, contact Cosmin Cătrănescu, „Coordonator sanitar”, `contact@sanitar-demo-sase.example.test`; `firma-05` „Curat Demo Cinci SRL”, contact Larisa Ciripescu, „Șef echipă curățenie”, `contact@curat-demo-cinci.example.test`; `firma-01` „Paza Demo Unu SRL”, contact Sânziana Hățișanu, „Coordonator contract”; `firma-07` „Paza Demo Nord SRL”, contact Nicoleta Jucăușescu, „Șef de tură porți”. Contractele: `ctr-033` (`firma-06`, dep-64, în derulare, 2026-05-01 până la 2026-12-31, 71 000 000 bani), numărul `CTR-2026-033`, semnat 2026-04-04; `ctr-034` (`firma-06`, dep-64, încheiat, 2026-06-01 până la 2026-10-31, 23 000 000 bani), numărul `CTR-2026-034`; `ctr-029` (`firma-05`, dep-63, în derulare, 2026-05-01 până la 2026-12-31, 47 000 000 bani), numărul `CTR-2026-029`.

**Razele folosite de teste.**

| Sesiune | Autor (`by`) | Departamente în rază | Posturi în rază |
|---|---|---|---|
| Proprietar | `proprietar` | toate | toate (959) |
| Organizator | `organizator` | toate | toate |
| Director general (`DG`) | `post:DG` | toate (raza „tot”) | toate |
| Șef `F64` (dep-64) | `post:F64` | 1 (dep-64) | 28 |
| Șef `F4` (dep-04) | `post:F4` | 1 | 16 |
| Director `D9` (dir-9) | `post:D9` | 6 | 145 |
| Șef `F23` (dep-23 „Artist liaison și backstage”, dir-4) | `post:F23` | 1 | 22 |

**Lumea de test a domeniului oameni**: șeful ales este `F23`, „Manager backstage”, Raluca Nălucescu (dep-23, direcția dir-4, directorul `D4` „Director artistic și relații cu artiștii”, Rareș Moțăitoru); șeful de echipă `23a.1` „Artist Liaison Lead”; 14 posturi de execuție în departamentul lui, primele patru în ordine: `23a.1.1.1` „Artist liaison” (Daria Harnicescu, tura `birou`, loc `central`), `23a.1.2.1` „Runner artist” (Lucian Tărâmescu, `birou`, `central`), `23b.1.1.1` „Coordonator acces backstage” (Florin Hățișanu, tura B, `scena-1`), `23b.1.2.1` „Asistent backstage” (Sânziana Perișor, tura C, `scena-1`); 574 de posturi de execuție în alte departamente, primul fiind `1a.1.1.1`. Regula de alegere: șeful este primul post de nivel „Șef de departament” al cărui director de direcție există și al cărui departament are cel puțin 6 posturi de execuție; „proprii” sunt posturile de execuție ale departamentului lui; „altele” sunt posturile de execuție din alte departamente.

**Exemplul de import din e2e** (antet `nume,e-mail,firmă,cod post`): „Maria Csv, maria-csv@example.test, Firma Demo SRL, F4”; „Ion Mână, ion-mana@example.test, Firma Demo SRL, F5”; „Rând greșit, nu-e-o-adresa, Firma Demo SRL, cod-care-nu-exista”.

**Primele rânduri ale listei de titulari demo** (ordinea structurii): `demo:DG` Ilinca Pufulescu, „Director general”, loc „Comandă”, departament „Direcție generală”, angajator „Organizator”; `demo:D2` Matei Nostimescu, „Director afaceri juridice și instituționale”, loc „Comandă”, fără departament; `demo:D3` Ecaterina Dăngănel, „Director economic”; `demo:D4` Rareș Moțăitoru, „Director artistic și relații cu artiștii”; `demo:D5` Anamaria Umbrelaru, „Director producție tehnică”. Lista completă are 959 de rânduri pe 20 de pagini; sunt 84 de departamente în filtru pentru proprietar.

### 4.10 Forma înregistrărilor scrise în jurnal

Fiecare scriere a modulului adaugă o înregistrare în jurnalul de evenimente (modulul 02) cu `actor` nul și `synthetic` adevărat. Jurnalul ține numere și id-uri, **niciodată un nume, o adresă de e-mail sau un număr de telefon**, și nici codul de acreditare.

| Tip | Subiect | Câmpurile din `data` | Când |
|---|---|---|---|
| `oameni.import` | `oameni:csv` | `added`, `skipped`, `person_ids` (listă de id-uri), `by`, `reasons` (cod și număr) | la fiecare confirmare de import, chiar dacă nu s-a adăugat nimeni |
| `oameni.person_added` | `oameni:manual` | la fel | la adăugarea de mână reușită |
| `oameni.person_assigned` | `person:<id>` | `person_id`, `from` (nul), `to`, `by` | o persoană fără post primește unul |
| `oameni.person_moved` | `person:<id>` | `person_id`, `from` (postul vechi), `to`, `by` | o persoană cu post este mutată |
| `oameni.person_revoked` | `person:<id>` | `person_id`, `post_id` (postul pe care îl avea sau nul), `by` | accesul retras |
| `oameni.invitation_issued` | `person:<id>` | `person_id`, `invitation_id`, `post_id`, `link_id`, `by` | invitație nouă |
| `oameni.invitation_revoked` | `person:<id>` | `person_id`, `invitation_id`, `link_id`, `by` | oprire manuală a invitației |
| `oameni.invitation_accepted` | `person:<id>` | `person_id`, `invitation_id`, `link_id` | prima intrare prin link |
| `teren.link_issued` | `link:<id>` | `link_id`, `post_id`, `by` | la fiecare invitație (modulul 14) |
| `teren.link_revoked` | `link:<id>` | `link_id`, `post_id`, `by` | când o invitație este oprită, mutată sau persoana retrasă |
| `acreditari.issued` | `person:<id>` | `accreditation_id`, `person_id`, `post_id`, `invitation_id`, `type`, `by` | la fiecare invitație (modulul 14) |
| `acreditari.revoked` | `person:<id>` | `accreditation_id`, `person_id`, `post_id`, `reason` (`invitation`, `person`, `moved`), `by` | când insigna se retrage |

Mutarea și retragerea unei persoane nu scriu câte un `oameni.invitation_revoked` pentru fiecare invitație oprită; scriu `teren.link_revoked` (și `acreditari.revoked`) pentru fiecare.

## 5. Reguli

### 5.1 Reguli numerotate

**OAM-01.** **Doar persoanele aduse sunt oameni.** Titularii inventați ai posturilor din structură nu sunt persoane, nu se pot invita, muta sau retrage și nu ocupă un post. Persoanele sunt înregistrări separate de structură: adăugarea, importul, mutarea și retragerea nu schimbă niciodată un post sau titularul lui demo.

**OAM-02.** **Starea unei persoane** se calculează, nu se stochează, în ordinea aceasta, prima condiție adevărată câștigă: (1) are `revoked_at`: „revocat”; (2) nu are post: „fara_post”; (3) nu are nicio invitație neoprită: „pe_post”; (4) cea mai nouă invitație neoprită are `accepted_at`: „activ” (rămâne „activ” și după expirarea linkului); (5) cea mai nouă invitație neoprită nu a expirat încă (expirarea strict după momentul de acum): „invitat”; (6) altfel „pe_post”. „Cea mai nouă” înseamnă ultima din listă.

**OAM-03.** **Starea unei invitații** se calculează: oprită (`revoked_at` setat) este „revocata” (câștigă peste toate); altfel cu `accepted_at` este „acceptata” (câștigă peste „expirata”); altfel expirarea strict în viitor este „trimisa”; altfel „expirata”. Un link este „deschis” (se poate copia sau arăta ca QR) dacă nu e oprit și nu a expirat.

**OAM-04.** **Raza unei sesiuni.** Proprietarul, organizatorul și orice sesiune a cărei rază de control este „toată organizația” (directorul general): raza „tot”. Un post de nivel „Șef de departament” sau „Director de direcție”: raza lui din control (departamentul, respectiv toate departamentele direcției; posturile lor). Orice alt post (șef de echipă, execuție, post inexistent), clientul, artistul, echipa, vizitatorul fără sesiune și un link oprit sau expirat: fără rază, adică pagina dă 404, acțiunile `NOT_ALLOWED`, exportul 403. Autorul unei acțiuni (`by`) este `proprietar`, `organizator` sau `post:<cod>` (codul postului sesiunii, inclusiv `post:DG`).

**OAM-05.** **Un post este permis** unei raze dacă postul există și raza este „tot” sau îl conține. **O persoană este permisă** dacă raza este „tot”, sau dacă persoana are post și postul este permis, sau dacă nu are post și departamentul ei (`department_id`) este în raza sesiunii. O persoană din afara razei se tratează ca și cum nu ar exista: `PERSON_NOT_FOUND` (sau `INVITATION_NOT_FOUND` pentru o invitație a ei). O persoană fără post și fără departament se vede doar în raza „tot”.

**OAM-06.** **Raza se calculează pe server** la fiecare citire și acțiune, din sesiune; nimic trimis de browser nu hotărăște cât vede sau poate un apelant. Identificatorul de eveniment trimis de browser este verificat (OAM-34).

**OAM-07.** **Limitele** din 4.3 se aplică exact așa: 1500 de oameni (cei cu acces retras numără), 2500 de invitații, 500 de rânduri într-un import, 120 000 de caractere, 80/120/30/80 la nume/e-mail/telefon/firmă, 48 de ore la o invitație.

**OAM-08.** **Curățarea textului.** Orice text luat de la utilizator (nume, e-mail, telefon, firmă, post, celulele CSV) trece prin aceeași curățare: caracterele de control (de la 0 la 31 și 127) devin spații, orice șir de spații (inclusiv sfârșituri de rând) se face un singur spațiu, se taie spațiile de la capete. Un text care nu este șir devine gol. La adăugarea de mână fiecare câmp se taie întâi la 200 de caractere, apoi se curăță.

**OAM-09.** **Validarea câmpurilor unui rând.** Numele: gol este `NAME_MISSING`, mai lung de 80 de caractere este `NAME_LONG`. E-mailul (după trecerea la litere mici; gol este nul și e permis): mai lung de 120 de caractere sau fără forma „ceva@ceva.ceva” este `EMAIL_BAD`; forma cere exact un „@”, nicio spațiere, virgulă sau punct și virgulă în părți, un punct în partea de după @, iar ultimul segment după punct cu cel puțin două caractere. Telefonul (gol este permis): trebuie să înceapă cu un „+” opțional și apoi o cifră, să conțină doar cifre, spații, paranteze, puncte și cratime, să aibă cel puțin 6 cifre și cel mult 30 de caractere în total, altfel `PHONE_BAD` (de exemplu „=cmd|x” și „07” sunt refuzate). Firma (gol este permis): mai lungă de 80 este `FIRM_LONG`. Fiecare problemă adaugă propriul cod; un rând poate avea mai multe.

**OAM-10.** **Potrivirea postului după cod.** Textul din coloana „cod post” se taie la capete. Gol: nicio indicație. Se caută postul cu exact acest id; dacă nu se găsește, se încearcă varianta cu litere mici a textului (ca „64A.3” să găsească „64a.3”; „f64” nu găsește „F64”). Negăsit: `POST_UNKNOWN`. Găsit dar în afara razei: `POST_OUT_OF_SCOPE`.

**OAM-11.** **Potrivirea postului după nume.** Textul din coloana „post” (și, la adăugarea de mână, tot ce s-a scris în câmpul „Post”) se taie. Gol: nicio indicație. Întâi se încearcă să fie un id de post (ca la cod). Apoi se compară cu titlurile posturilor, fără diacritice, fără deosebire de litere mari și mici, cu spațiile multiple făcute unul. Niciun titlu: `POST_UNKNOWN`. Titluri găsite dar niciunul în rază: `POST_OUT_OF_SCOPE`. Exact un titlu în rază: acel post, chiar dacă același titlu există și în alte departamente. Mai multe în rază: `POST_AMBIGUOUS`, cu cel mult cinci id-uri de candidați, în ordinea structurii.

**OAM-12.** **Cod și nume împreună.** Un cod bun hotărăște; numele de lângă el poate doar să fie de acord (lipsește, indică același post sau este ambiguu și cuprinde acel post); dacă indică alt post, rândul primește `POST_MISMATCH` (și niciun post). Un cod necunoscut este `POST_UNKNOWN`, un cod din afara razei `POST_OUT_OF_SCOPE`, indiferent ce spune numele. Fără cod, numai numele hotărăște.

**OAM-13.** **Postul ocupat.** Un post este ocupat dacă o persoană fără acces retras îl ține. Titularul demo nu îl ocupă. Un rând care ar pune o persoană pe un post ocupat primește `POST_TAKEN`; în același fișier, un rând care trece ocupă postul pentru rândurile următoare (un rând care pică nu ocupă nimic). Persoanele cu acces retras nu ocupă niciun post (postul lor a fost eliberat).

**OAM-14.** **Ordinea verificărilor unui rând de import** (fiecare rând primește toate codurile aplicabile, în această ordine): 1) nume lipsă sau prea lung; 2) e-mail; 3) telefon; 4) firmă; 5) postul (OAM-10, 11, 12); 6) `POST_REQUIRED`: rândul n-a indicat niciun post (nici cod, nici nume), sesiunea nu este „tot” și nu are un departament „de casă” (un director de mai multe departamente); 7) `POST_TAKEN` dacă are un post găsit și acesta e ocupat; 8) dubluri (OAM-15), doar dacă numele nu e gol; 9) numai dacă rândul nu are nicio altă eroare și lista de oameni nu mai are loc: `LIMIT_PEOPLE`. Un rând fără erori ocupă un loc, își trece cheia de duplicat în lista fișierului și ocupă postul.

**OAM-15.** **Dublurile.** Cheia unei persoane este adresa de e-mail cu litere mici, dacă există; altfel numele fără diacritice, cu litere mici și spații făcute unul, împreună cu firma tratată la fel. Dubluri cu oamenii deja în listă (inclusiv cei cu acces retras): `DUPLICATE`. Dubluri cu un rând anterior al aceluiași fișier care a trecut: `DUPLICATE_IN_FILE`. Un rând care pică nu intră în lista dublurilor. Fără e-mail, „Ion Vasile, Alfa” și „ion  vasile, ALFA” sunt dublură; „Ion Vasile, Beta” și „Ion Vasile” (fără firmă) nu sunt.

**OAM-16.** **Departamentul unei persoane noi.** Dacă are post, departamentul postului (poate fi nul pentru un director). Altfel departamentul „de casă” al sesiunii: pentru un șef cu exact un departament, acela; nul pentru organizator, proprietar și pentru un director de mai multe departamente.

**OAM-17.** **Previzualizarea nu scrie nimic.** Nici persoane, nici invitații, nici contor, nici jurnal, nici o copie salvată a magaziei. Un test verifică că starea și jurnalul sunt identice înainte și după.

**OAM-18.** **Confirmarea verifică din nou.** Textul primit se citește și se verifică iar cu starea de acum; se scriu doar rândurile care încă trec. Un post ocupat între timp, o persoană apărută între timp sau locul care s-a umplut fac rândul „sărit” cu motivul lui. A doua confirmare a aceluiași fișier nu dublează pe nimeni (toate rândurile devin `DUPLICATE`). O limită de oameni oprește doar rândurile care nu mai încap, nu tot importul.

**OAM-19.** **Ce se scrie la o confirmare.** Fiecare rând reușit devine o persoană cu id nou (`om-` plus patru cifre, în ordinea rândurilor), `added_at` momentul acțiunii, `added_by` autorul, `source` `csv` (sau `manual`), `revoked_at` și `revoked_by` nuli, `department_id` din OAM-16. Se scrie un singur eveniment de jurnal (4.10) cu numere și id-uri. Raportul conține `added`, `skipped`, `reasons`, `person_ids`, `skipped_rows`. Chiar și cu zero rânduri adăugate se scrie evenimentul.

**OAM-20.** **Adăugarea de mână** trece prin exact aceleași verificări ca un rând de fișier (un singur rând, linia 1): câmpul „Post” se tratează ca „nume de post” (care acceptă și cod). La erori nu se scrie nimic și se întorc toate codurile. La reușită se scrie un eveniment `oameni.person_added`.

**OAM-21.** **Punerea pe post și mutarea.** Postul dat de utilizator (cod sau nume) se rezolvă în raza apelantului (OAM-11): gol sau necunoscut `POST_UNKNOWN`, în afara razei `POST_OUT_OF_SCOPE`, ambiguu `POST_AMBIGUOUS`. Apoi, în ordinea: persoana negăsită sau din afara razei `PERSON_NOT_FOUND`; persoana cu acces retras `PERSON_REVOKED`; postul inexistent `POST_UNKNOWN`; postul în afara razei `POST_OUT_OF_SCOPE`; același post `SAME_POST`; postul ocupat de altcineva `POST_TAKEN`. La reușită: `post_id` devine noul post; `department_id` devine departamentul postului (dacă postul nu are departament, rămâne cel vechi); invitațiile neoprite ale persoanei se opresc cu motivul `moved` și linkurile lor de telefon se opresc; acreditările ei neretrase se retrag cu motivul `moved`; se scrie `oameni.person_assigned` (când nu avea post) sau `oameni.person_moved`. Postul vechi se eliberează pe loc și poate fi luat imediat de altcineva. Starea persoanei după mutare este „pe_post”.

**OAM-22.** **Retragerea accesului.** Persoana negăsită sau din afara razei `PERSON_NOT_FOUND`; deja retrasă `ALREADY_REVOKED`. La reușită: `post_id` devine nul (postul se eliberează), `revoked_at` și `revoked_by` se setează; invitațiile neoprite se opresc cu motivul `person` (și linkurile de telefon); acreditările se retrag cu motivul `person`; se scrie `oameni.person_revoked` cu postul pe care îl avea. Persoana rămâne în listă ca „Revocat”, cu `department_id` neschimbat, și nu mai poate fi pusă pe post, invitată sau retrasă iar. Un nou om poate lua pe loc postul eliberat.

**OAM-23.** **Invitația: verificările în ordine.** 1) persoana negăsită sau din afara razei `PERSON_NOT_FOUND`; 2) acces retras `PERSON_REVOKED`; 3) fără post `NO_POST`; 4) postul persoanei în afara razei apelantului `POST_OUT_OF_SCOPE`; 5) orele nu sunt un număr finit între 1 și 48 inclusiv `BAD_EXPIRY` (0, 0,5, 49 și NaN sunt refuzate; 1, 12, 24 și 48 sunt acceptate); 6) există o invitație deschisă a persoanei (neoprită și neexpirată): `ALREADY_ACTIVE` dacă a fost acceptată, altfel `ALREADY_INVITED`; 7) istoricul de invitații are 2500 de elemente `LIMIT_INVITATIONS`; 8) lista de acreditări are 2500 `LIMIT_INVITATIONS`; 9) numărul de linkuri de telefon cu expirarea în viitor (indiferent de cine le-a făcut și chiar dacă au fost oprite) este cel puțin cât camera listei (200 sau 1000) `TOO_MANY_LINKS`; 10) se emite linkul de telefon pentru postul persoanei, cu expirarea acum plus orele alese (dacă emiterea refuză, refuzul ei se întoarce). Linkul nu se pierde niciodată în tăcere pentru a face loc.

**OAM-24.** **Ce se scrie la o invitație.** Se creează invitația (4.2) cu `link_id` al linkului emis, `issued_by` autorul, `expires_at` al linkului; se creează acreditarea corespunzătoare (modulul 14) de tipul ales (`staff`, `artist`, `partener`, `presa`; implicit `staff`; un tip necunoscut devine `staff`), legată de persoană, post și invitație; se scriu `teren.link_issued`, `acreditari.issued` și `oameni.invitation_issued`. Starea persoanei devine „invitat”. Nu se trimite nimic.

**OAM-25.** **O singură invitație deschisă pe persoană.** Cât timp există una neoprită și neexpirată, o a doua este refuzată (OAM-23 punctul 6); trebuie oprită întâi. După expirare sau oprire se poate face alta. După expirarea unei invitații deja acceptate persoana rămâne „activ” cât timp cea mai nouă invitație neoprită este acceptată; dacă se face una nouă, starea ei hotărăște (vezi OAM-02).

**OAM-26.** **Oprirea unei invitații.** Invitația negăsită sau a unei persoane din afara razei `INVITATION_NOT_FOUND`; deja oprită `INVITATION_REVOKED`. La reușită: `revoked_at` setat, `revoked_by` autorul, `revoke_reason` `manual`; linkul de telefon se oprește (o sesiune intrată prin el este refuzată de acum); acreditarea legată se retrage cu motivul `invitation`; se scrie `oameni.invitation_revoked`. Persoana rămâne pe post; starea ei devine „pe_post” (și pentru o persoană „activă”).

**OAM-27.** **Prima intrare printr-un link de invitație** (`/intra/<jeton>`, modulul 01) face invitația „acceptata” și persoana „activ”. Se întâmplă doar dacă: linkul aparține unei invitații, invitația nu are `accepted_at`, nu e oprită, nu a expirat, persoana există și nu e retrasă și are încă postul invitației. Se setează `accepted_at` la momentul intrării și se scrie `oameni.invitation_accepted`. Intrările următoare nu schimbă nimic și nu rescriu `accepted_at`. Un link oprit sau expirat nu activează pe nimeni: pagina de intrare răspunde 403 fără să seteze cookie. O eroare la scrierea acceptării nu oprește intrarea: persoana intră, iar acceptarea se face la intrarea următoare. După intrare, persoana este trimisă (redirect 303) la casa departamentului postului ei (`/consola/departament/<id>`), iar într-un eveniment pregătit la casa departamentului din structura evenimentului.

**OAM-28.** **Un link care nu e al unei invitații** (făcut pe `/qr`) intră ca înainte și nu scrie nimic în starea Oameni.

**OAM-29.** **Titularul real înlocuiește titularul demo pe ecrane.** Pentru orice post, numele titularului afișat este al celei mai noi persoane fără acces retras puse pe el; dacă nu există, este titularul demo al structurii. Rezultatul spune și dacă este „real”, ca ecranul să păstreze nota „(inventat)” (EN „(invented)”) numai pentru titularii demo. Se aplică pe pagina postului, pe `/eu` și pe lista de linkuri. După retragerea accesului, postul revine la titularul demo. Dosarul (OAM-37) rămâne al titularului demo.

**OAM-30.** **Lista.** Rândurile sunt persoanele din rază (OAM-05), în ordinea adăugării, urmate, dacă sunt cerute, de titularii demo ai posturilor din rază în ordinea structurii. Titularii demo apar când starea cerută este `demo`, sau când opțiunea „demo” este cerută și nu e cerută o stare reală. Filtre: starea (una din cele cinci sau `demo`; valorile necunoscute se ignoră); departamentul (doar un id existent; un id necunoscut se ignoră, deci arată toate); textul `q` (compară, fără diacritice, litere mari și mici, cu: numele, e-mailul, firma, titlul postului, codul postului, locul de muncă, numele departamentului; potrivire „conține”). Pagini de 50; pagina cerută se limitează la intervalul 1 până la numărul de pagini; o valoare nenumerică înseamnă 1. Cifrele `counts` și `free_posts` nu depind de filtre.

**OAM-31.** **Posturile libere** ale unei raze sunt posturile permise fără o persoană (fără acces retras) pe ele; titularul demo nu contează. Lista de completare ia în ordinea structurii cel mult 300, opțional restrânse la un departament.

**OAM-32.** **Prima vizită.** Dacă adresa nu are niciun parametru, evenimentul este cel de demo și raza nu are nicio persoană adusă (în nicio stare), pagina arată titularii demo și blocul `people-empty-demo`; din momentul în care există persoane (sau adresa are un parametru), titularii demo se arată doar la cerere.

**OAM-33.** **Evenimentul de demo și evenimentele pregătite.** Pagina Oameni și acreditările citesc evenimentul în care lucrează sesiunea: evenimentul de demo, sau un eveniment pregătit dacă sesiunea este proprietar sau organizator și cookie-ul `scena_eveniment` îl indică. Într-un eveniment pregătit nu există titulari demo în listă. Oamenii, invitațiile, acreditările, contorul și camera de linkuri sunt ale evenimentului; evenimentul de demo nu se schimbă. Dosarul persoanei citește mereu evenimentul de demo (OAM-37).

**OAM-34.** **Acțiunile primesc evenimentul din pagină.** Fiecare acțiune primește id-ul evenimentului pe care l-a desenat pagina (nul înseamnă evenimentul de demo): nu se ghicește din cookie, ca un al doilea tab care a schimbat evenimentul să nu facă un import să aterizeze în locul greșit. Un id care nu are forma „ev” plus una până la patru cifre, un eveniment inexistent sau o sesiune fără dreptul de a pregăti evenimente: același refuz ca lipsa oricărui drept (`NOT_ALLOWED`).

**OAM-35.** **Invitațiile în pagină.** Istoricul arată invitațiile persoanelor din rază, cele mai noi primele (după `issued_at`, apoi după id, descrescător). „Invitat de”: `proprietar`, `organizator`, un post (titlul postului și titularul lui demo) sau „necunoscut” dacă postul nu mai există. Linkul fiecărei invitații deschise este cel semnat de pe `/qr` (același jeton ca la codurile QR, desenat pentru momentul paginii); fără cheie de sesiune nu se desenează linkuri.

**OAM-36.** **Exportul** are aceeași rază ca pagina și niciodată mai mult: persoanele din rază, în ordinea adăugării, fără titulari demo (4.8, 5.9).

**OAM-37.** **Dosarul vine din post.** Fiecare dosar este calculat din post (și din structură, firme, contracte, ciorna de salarizare), identic la fiecare pornire și după „Pornește de la zero” (5.7); nu se scrie în magazie. Dosarul citește evenimentul de demo, nu evenimentul pregătit activ.

**OAM-38.** **Cine vede dosarul.** Pagina dosarului cere dreptul de a vedea pagina Oameni (OAM-04: organizator, proprietar, director general, director de direcție, șef de departament; orice alt rol primește 404) și apoi că înregistrarea este în partea sesiunii: raza „tot” vede orice; altfel înregistrarea trebuie să aibă postul în `post_ids` ale razei de control a sesiunii. Altfel 404. Fiecare câmp are o clasă și fiecare clasă o regulă: **publică**: cine vede înregistrarea o vede; **de lucru** și **de contract**: raza „tot” și un șef de departament sau director de direcție pentru oamenii părții lui; **personală** (data nașterii) și **de plată** (baza de plată): doar raza „tot” (proprietar, organizator, director general); un șef sau director nu le vede și ele nu apar nicăieri în pagină. O clasă pe care sesiunea nu o poate vedea nu lasă nici măcar o etichetă goală; o secțiune fără niciun câmp vizibil nu se desenează.

**OAM-39.** **Un singur catalog de câmpuri.** Pagina dosarului, QM (modulul 10) și Creierul (modulul 09) citesc aceleași câmpuri, cu aceleași etichete și aceleași cuvinte din catalogul din 4.5, cu aceeași regulă de acces; QM nu poate spune niciodată mai mult decât arată pagina aceleiași sesiuni. Un câmp adăugat unei înregistrări trebuie să aibă un rând în catalog.

**OAM-40.** **Ce nu se ține.** Nicio înregistrare de dosar nu are CNP sau alt număr de identitate, adresă de acasă, date de sănătate sau de familie. Un test verifică că numele câmpurilor nu conțin cuvintele corespunzătoare. Toate adresele de e-mail sunt pe domeniul rezervat pentru teste `example.test`, toate telefoanele sunt scrise „tel. demo” plus patru cifre.

**OAM-41.** **Contract de muncă sau contract de firmă.** O persoană angajată de organizator (normă întreagă, jumătate de normă, sezonier) are număr de contract de muncă, data semnării, începutul și (doar sezonierii) sfârșitul; nu are contract de firmă. O persoană „prin firmă” are firma ca angajator, nu are data angajării și nu are contract de muncă; are în schimb numărul și ziua semnării contractului comercial al firmei care o acoperă. Numerele de contract de muncă sunt unice. Ziua semnării este mereu cel târziu ziua de început. Pentru un contract sezonier, începutul este înainte de ziua de referință 2026-11-26.

**OAM-42.** **Baza de plată nu este a doua sursă de adevăr.** Este tariful pe oră din ciorna de salarizare (aceeași cifră, cu sporul de noapte de 25% unde tura este C), nu o cifră separată.

**OAM-43.** **Limba.** Paginile urmează limba sesiunii (RO sau EN) la titluri, etichete și valori. Mesajele domeniului sunt în română; ecranul le spune în limba paginii prin codul de refuz (3.6). Fișierul exportat este mereu în română (nu are comutator de limbă).

**OAM-44.** **Jurnalul fără date personale.** Evenimentele din 4.10 nu conțin niciodată nume, adrese de e-mail, numere de telefon sau coduri de acreditare. Un test caută numele „Ana Secretă” și adresa în tot jurnalul după mai multe acțiuni și nu le găsește.

**OAM-45.** **Turile și posturile în dosar.** Tura unui post este una din `A`, `B`, `C`, `birou` (A 07:00 până la 15:00, B 15:00 până la 23:00, C 23:00 până la 07:00, birou 09:00 până la 18:00); nivelul este unul din cele cinci. Tura și postul într-o înregistrare de dosar vin din postul din structură, nu se schimbă prin pagina Oameni. „Sunt la post” este în modulul 14 și nu scrie nimic în starea Oameni.

### 5.2 Fluxuri pas cu pas

**5.2.1 Adăugarea unui om de mână** (foaia, „Un om”):
1. Browserul validează: numele cerut, e-mailul de formă corectă, lungimile.
2. Acțiunea „adaugă persoană” primește câmpurile (fiecare tăiat la 300 de caractere) și id-ul evenimentului (nul pentru demo).
3. Serverul rezolvă magazia evenimentului (OAM-34) și raza sesiunii (OAM-04); fără ele: `NOT_ALLOWED`.
4. Aplică OAM-20 (verificările rândului). La erori răspunde `{ ok: false, codes }` fără să scrie.
5. La reușită scrie persoana (OAM-19, `source` `manual`), evenimentul de jurnal, reîmprospătează pagina `/consola/oameni` și răspunde `{ ok: true, name }`.
6. Ecranul golește formularul și arată „{name} a fost adăugat.”

**5.2.2 Importul CSV.**
1. Utilizatorul lipește sau încarcă textul, apoi „Previzualizează”.
2. Acțiunea de previzualizare citește textul (tăiat la 120 001 caractere, ca un text mai lung de 120 000 să fie refuzat), citește magazia evenimentului fără să o scrie și raza; `NOT_ALLOWED` dacă lipsesc. Aplică 5.4 și 5.5; la refuz de fișier răspunde `{ ok: false, codes }`; altfel `{ ok: true, plan }` cu `rows`, `ignored`, `add`, `skip`.
3. Ecranul arată planul (3.5). Orice modificare a textului îl șterge.
4. „Confirmă importul” trimite același text. Acțiunea de confirmare repetă verificările (OAM-18), scrie persoanele reușite (OAM-19), reîmprospătează pagina și răspunde `{ ok: true, report }`.
5. Ecranul arată raportul și golește câmpul.

**5.2.3 Punerea pe post sau mutarea.**
1. Utilizatorul scrie un cod sau un nume în câmpul rândului și apasă „Pune pe post” sau „Mută” (butonul este dezactivat cu câmp gol).
2. Acțiunea de punere pe post primește id-ul persoanei (tăiat la 60 de caractere), referința postului (curățată, tăiată la 300) și id-ul evenimentului.
3. Rezolvă postul (OAM-11 pe raza apelantului), apoi aplică OAM-21. Răspunde `{ ok: true, name }` sau `{ ok: false, codes }`; pagina se reîmprospătează.

**5.2.4 Invitarea.**
1. Pe un rând „Pe post”, utilizatorul alege orele (4, 24 sau 48) și tipul de acreditare, apoi „Invită”.
2. Acțiunea de invitare primește id-ul persoanei, orele (număr), tipul și id-ul evenimentului; un tip necunoscut devine `staff`.
3. Aplică OAM-23 și OAM-24; reîmprospătează `/consola/oameni` și `/consola/acreditari`; răspunde `{ ok: true, name }` sau `{ ok: false, codes }`.
4. Linkul apare în tabelul „Invitații”; omul îl primește pe orice cale în afara aplicației (copiat sau scanat).

**5.2.5 Oprirea invitației și retragerea accesului.** „Oprește invitația” apelează acțiunea de oprire a invitației cu id-ul invitației (OAM-26). „Retrage accesul” deschide dialogul, iar confirmarea apelează acțiunea de retragere (OAM-22). Ambele reîmprospătează pagina și răspund la fel ca mai sus.

**5.2.6 Prima intrare.** Persoana deschide linkul (sau scanează codul QR). Poarta (modulul 01) verifică jetonul, epoca codurilor QR și starea linkului. Dacă linkul este al unei invitații încă neacceptate, se scrie acceptarea (OAM-27). Persoana primește sesiunea de rol „post” (cookie semnat) și este dusă la casa departamentului ei.

### 5.3 Acțiunile serverului (și rutele echivalente)

Pagina folosește acțiuni de server. Un constructor care preferă rute HTTP poate pune șase rute POST cu aceleași intrări și ieșiri; numele rutelor nu contează pentru teste. Toate răspund cu un obiect: `{ ok: true, ... }` sau `{ ok: false, codes: [<coduri>] }`. Autorul și raza vin din sesiune, niciodată din intrare.

| Acțiune | Intrare | Ieșire la reușită | Refuzuri |
|---|---|---|---|
| `previzualizeaza_import` | `csv` (text, tăiat la 120 001), `eveniment` (id sau nul) | `plan`: `rows`, `ignored`, `add`, `skip` | `NOT_ALLOWED`; coduri de fișier: `CSV_TOO_BIG`, `CSV_EMPTY`, `CSV_QUOTE`, `DUPLICATE_COLUMN`, `NO_NAME_COLUMN`, `TOO_MANY_ROWS` |
| `confirma_import` | la fel | `report`: `added`, `skipped`, `reasons`, `person_ids`, `skipped_rows` | la fel |
| `adauga_persoana` | `name`, `email`, `phone`, `firm`, `post` (fiecare șir tăiat la 300), `eveniment` | `name` | `NOT_ALLOWED`; codurile rândului din OAM-09 până la OAM-16 |
| `pune_pe_post` | `person_id` (60), `post` (cod sau nume, curățat, 300), `eveniment` | `name` | `NOT_ALLOWED`; `POST_UNKNOWN`, `POST_OUT_OF_SCOPE`, `POST_AMBIGUOUS`; apoi codurile din OAM-21 |
| `retrage_persoana` | `person_id`, `eveniment` | `name` | `NOT_ALLOWED`, `PERSON_NOT_FOUND`, `ALREADY_REVOKED` |
| `invita` | `person_id`, `hours` (număr), `type`, `eveniment` | `name` (numele persoanei) | `NOT_ALLOWED` și codurile din OAM-23 |
| `opreste_invitatia` | `invitation_id`, `eveniment` | nimic în plus | `NOT_ALLOWED`, `INVITATION_NOT_FOUND`, `INVITATION_REVOKED` |

Un text care nu este șir este tratat ca gol. Un obiect de intrare lipsă sau altfel decât obiect este tratat ca gol.

**Ruta de export:** `GET /consola/export/oameni/oameni` și `GET /consola/export/oameni/acreditari` (aceasta din urmă ține de modulul 14). Parametru opțional `eveniment`. Verificările în ordine: evenimentul cerut are formă bună și sesiunea poate lucra în el, altfel 403 „Neautorizat.”; sesiunea poate vedea pagina Oameni și are rază, altfel 403 „Neautorizat.”; tabelul cerut există, altfel 404 „Tabelul nu există.”. Răspunsul este un fișier cu tipul `text/csv; charset=utf-8`, antetul `content-disposition: attachment; filename="scena-oameni.csv"`, `cache-control: no-store`, `x-content-type-options: nosniff`. `GET /consola/export/evenimente/gata` este al modulului 05.

**Intrarea prin link:** `GET /intra/<jeton>` (modulul 01): 403 pagină „Linkul nu mai e valabil” cu textul „Linkul a fost oprit sau a expirat. Cere șefului tău un cod nou.” pentru un link oprit sau expirat; 303 către casa departamentului la reușită; cookie de rol cu `HttpOnly`, `SameSite=Lax`.

### 5.4 Citirea unui text CSV (algoritmul exact)

1. Un text mai lung de 120 000 de caractere: `CSV_TOO_BIG`. Se scoate un caracter de ordine a octeților (U+FEFF) de la început. Un text cu doar spații sau gol: `CSV_EMPTY`.
2. **Separatorul** se alege din prima linie (până la primul sfârșit de rând din afara ghilimelelor): se numără virgulele, punctele și virgulă și tab-urile aflate în afara ghilimelelor; câștigă cel mai frecvent; la egalitate câștigă primul din ordinea virgulă, punct și virgulă, tab (deci o primă linie fără niciunul înseamnă virgulă).
3. **Caracter cu caracter.** În interiorul ghilimelelor: o pereche de ghilimele consecutive este un caracter ghilimele în câmp; o ghilimea singură închide; sfârșiturile de rând rămân în câmp și numără ca linii. În afara lor: o ghilimea la începutul unui câmp (câmp încă gol) deschide ghilimele; o ghilimea în mijlocul unui câmp este literală; separatorul încheie câmpul; sfârșitul de rând (`\n`, `\r` sau `\r\n` socotit unul) încheie înregistrarea. Textul de după o ghilimea de închidere, în același câmp, se lipește de câmp.
4. La final, ghilimele rămase deschise: `CSV_QUOTE` pentru tot fișierul. Dacă a rămas un câmp sau o înregistrare fără sfârșit de rând, se încheie și ea.
5. Înregistrările cu toate celulele goale sau doar spații se sar, dar numărul liniei rămâne adevărat: fiecare înregistrare reținută spune linia unde începe (prima linie este 1; un câmp cu sfârșit de rând în ghilimele face ca linia următoare să fie mai departe).
6. Nimic nu se interpretează ca formulă sau comandă.

### 5.5 Antetul și rândurile

1. Prima înregistrare este antetul. Fiecare celulă a antetului se potrivește, după regula de normalizare din 4.8, cu un alias al uneia dintre cele șase coloane; ce nu se potrivește este ignorat.
2. Aceeași coloană de două ori în antet: `DUPLICATE_COLUMN` (se verifică înaintea celeilalte). Fără coloana „nume”: `NO_NAME_COLUMN`. Cele două refuză tot fișierul.
3. Numele coloanelor ignorate (curățate, fără cele goale) se păstrează pentru mesajul „Coloane ignorate”.
4. Fiecare înregistrare următoare devine un rând: celulele se curăță (OAM-08) și se taie la 200 de caractere; o celulă lipsă este goală; un rând cu toate cele șase câmpuri goale nu este rând.
5. Niciun rând de date: `CSV_EMPTY`. Mai mult de 500: `TOO_MANY_ROWS` (tot fișierul).
6. Ordinea refuzurilor de fișier: dimensiune, gol, ghilimele, dublură de coloană, lipsa coloanei nume, niciun rând, prea multe rânduri.

### 5.6 Starea și filtrele listei

- **Numărătoarea** `counts`: pentru fiecare persoană din rază, starea ei (OAM-02); suma este valoarea cardului „Oameni”.
- **Căutarea**: textul `q` se normalizează (fără diacritice, litere mici, spații făcute unul); un rând se potrivește dacă oricare dintre cele șapte câmpuri normalizate îl conține.
- **Starea**: `st` egal cu o stare reală arată doar acele persoane; `st=demo` arată doar titularii demo (în evenimentul de demo).
- **Departament**: `dep` egal cu un id de departament existent filtrează după `department_id` al rândului.
- **Pagina**: `p`.
- **Lista de departamente a filtrului**: cele din rază (toate pentru raza „tot”), în ordinea codului.
- **Demo vizibil în evenimentul pregătit**: nu (OAM-33).
- **Semnul „filtrat”** (arată „Resetează” și deschide pliantul de filtre): `q`, `dep`, `st` sau demo-ul sunt nenule.

### 5.7 Cum se calculează dosarul (algoritmul exact)

**Generatorul de numere.** O funcție de text: dintr-un text se scoate un număr de la 0 (inclusiv) până la 1 (exclusiv), același pentru același text. Pași: starea pornește de la 2166136261; pentru fiecare caracter al textului (unitate de cod UTF-16), starea se combină cu codul caracterului prin SAU EXCLUSIV, apoi se înmulțește cu 16777619, păstrând doar ultimii 32 de biți; după ultimul caracter: starea se combină prin SAU EXCLUSIV cu ea însăși deplasată la dreapta cu 15 biți; se înmulțește cu 739982445 (modulo 2 la puterea 32); se combină cu ea însăși deplasată cu 12 biți; se înmulțește cu 695872825 (modulo 2 la puterea 32); se combină cu ea însăși deplasată cu 15 biți; rezultatul se împarte la 2 la puterea 32. Un număr întreg între `lo` și `hi` inclusiv: `lo` plus partea întreagă a lui (număr înmulțit cu (`hi` minus `lo` plus 1)). O zi (format `AAAA-LL-ZZ`) se mută cu un număr de zile (în UTC). O zi „între” două zile, ambele incluse: ziua de început plus un întreg între 0 și numărul de zile dintre ele, cu cheia dată. O zi din an, lună și zi folosește ziua limitată la 28.

**Ordinea posturilor**: toate posturile sortate după cod, în ordinea naturală: șirurile de cifre se compară ca numere, literele fără deosebire de majuscule, codurile care încep cu cifră înaintea celor care încep cu literă, un cod mai scurt înaintea prelungirii lui (`1a.1` înaintea `1a.1.1.1`; `D2` înaintea `D9`, înaintea `DG`). Verifică cu punctele de la 4.9. Poziția de la zero în această ordine dă telefonul; numărătoarea contractelor de muncă merge în aceeași ordine.

**Pentru fiecare post:**
1. **Tipul de angajare**: dacă angajatorul postului nu este „Organizator”: „prin firmă”. Altfel, dacă nivelul nu este execuție: „jumătate de normă” numai pentru șef de echipă cu numărul pentru cheia `type:<cod>` sub 0,2, altfel „normă întreagă”. La execuție, cu numărul pentru `type:<cod>`: sub 0,55 sezonier, sub 0,7 jumătate de normă, altfel normă întreagă.
2. **Data nașterii**: intervalul de vârstă la ziua de referință 2026-11-26: direcție generală 50 până la 58; director de direcție 44 până la 56; șef de departament 36 până la 52; șef de echipă 28 până la 48; execuție 19 până la 52. Numărul pentru `age:<cod>`; la execuție se ridică la puterea 1,4. Vârsta = minim plus partea întreagă a lui (numărul înmulțit cu (maxim minus minim plus 1)). Anul = 2026 minus vârsta; luna = întreg între 1 și 12 cu cheia `bm:<cod>`; ziua = întreg între 1 și 28 cu cheia `bd:<cod>`.
3. **Angajarea (doar pentru cei angajați de organizator)**: sezonier: ziua de angajare între 2026-10-01 și 2026-11-09 (cheia `hire:<cod>`), sfârșitul = ziua de referință plus un întreg între 10 și 17 (cheia `end:<cod>`). Jumătate de normă: angajare între 2024-02-01 și 2026-05-30 (cheia `hire:<cod>`). Normă întreagă: angajare între ziua minimă a nivelului (direcție generală 2016-02-01; director de direcție 2017-03-01; șef de departament 2018-03-01; șef de echipă 2020-01-15; execuție 2021-01-15) și 2026-03-31 pentru execuție, respectiv 2025-09-30 pentru celelalte niveluri (cheia `hire:<cod>`). Ziua semnării = angajarea minus un întreg între 0 și 20 pentru sezonier, între 0 și 6 pentru ceilalți (cheia `sign:<cod>`). Începutul contractului = ziua angajării.
4. **Numărul de contract de muncă**: `CIM-` plus anul zilei semnării, liniuță, plus un număr de ordine pe cinci cifre; numărul de ordine crește cu 1 pentru fiecare post angajat de organizator, în ordinea posturilor de mai sus, începând de la 1.
5. **Șeful direct**: postul `boss_id`; numele și titlul titularului lui; nul pentru postul de la vârf.
6. **Baza de plată**: tariful și orele din ciorna de salarizare: tariful nivelului din 4.9, înmulțit cu 125/100 și rotunjit pentru tura C; sporul este „da” numai pentru tura C; orele pe zi sunt 8 pentru A, B, C și 9 pentru `birou`.
7. **Telefon**: „tel. demo ” plus numărul (101 plus poziția postului), pe patru cifre cu zerouri în față.
8. **E-mail**: partea locală este prenumele (primul cuvânt al numelui) fără diacritice, cu litere mici, fiecare șir de caractere care nu e literă sau cifră devenit cratimă, fără cratime la capete; un punct; restul numelui la fel. Domeniul: pentru organizator `scena-demo.example.test`; pentru o firmă, domeniul adresei de contact a firmei (de după „@”), iar dacă firma nu există, numele angajatorului fără sufixul „ SRL”, în aceeași formă cu cratime, plus `.example.test`.
9. **Contractul firmei (doar pentru „prin firmă”)**: firma cu numele egal cu angajatorul postului; contractele ei sortate după id; cele care nu sunt ciornă; primul contract care nu e ciornă și este al departamentului postului, altfel primul care nu e ciornă, altfel primul în orice stare. Numărul contractului este `CTR-` plus anul de început al contractului, liniuță, plus partea numerică a id-ului pe trei cifre (de exemplu `ctr-033` dă `CTR-2026-033`). Ziua semnării: nulă pentru ciornă; altfel începutul contractului minus un întreg între 14 și 40 (cheia `signed:<id contract>`); dacă ziua rezultată este după ziua de referință, se folosește ziua de referință minus un întreg între 1 și 6 (cheia `signed-late:<id contract>`).

**Folosire în pagină.** Formatarea valorilor este cea din 4.5. Un test verifică că două magazii construite separat dau dosare identice, simbol cu simbol.

### 5.8 Cele patru cifre ale paginii, exact

- „Oameni” = `fara_post` plus `pe_post` plus `invitat` plus `activ` plus `revocat`, din `counts`.
- „Invitați” = `invitat`.
- „Activi” = `activ`.
- „Posturi libere” = `free_posts`, cu `demo_posts` ca „din {n}”.
Nu există o a cincea cifră „Revocați” pe pagină (textul „Revocați” apare doar în detaliul primei cifre).

### 5.9 Exportul CSV, exact

- Fișier UTF-8 cu un caracter de ordine a octeților la început; separator punct și virgulă; sfârșit de rând CRLF după fiecare linie, inclusiv ultima.
- Prima linie: cele 11 antete din 4.8. Apoi o linie pe persoană din rază, în ordinea adăugării.
- Valorile: numele, e-mailul, telefonul, firma, codul postului sau gol, titlul postului sau gol, numele departamentului sau gol, cuvântul stării, momentul `added_at` (ISO), `added_by`, „CSV” sau „de mână”.
- Un câmp se pune între ghilimele dacă conține punct și virgulă sau ghilimele, sau începe ori se termină cu spațiu; ghilimelele din el se dublează. Sfârșiturile de rând din câmp devin spații. Un text care începe cu `=`, `+`, `@` sau tab, sau cu `-` neurmat de cifră, primește un apostrof în față (de exemplu „=CMD()” devine „'=CMD()”).
- Cele cu acces retras apar cu starea „revocat”, cele fără post cu „fără post”.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

| Integrare | Cum se folosește | Cădere / rezervă |
|---|---|---|
| Nicio trimitere externă | Nu există e-mail, SMS sau notificare. Linkul invitației este singurul „mesaj” și îl duce omul. | nu se aplică |
| Variabilele de mediu `SCENA_PASSWORD` și `SCENA_SESSION_SECRET` (cel puțin 16 caractere) | Cheia de sesiune semnează jetoanele `/intra/<jeton>` ale invitațiilor (modulul 01). Valorile nu se scriu niciodată în pagini, jurnale sau acest dosar. | Fără cheie configurată, pagina Oameni se desenează, dar tabelul de invitații nu are linkuri și coduri QR (celula „Link” goală). În modul fără parolă (dezvoltare) se folosește o cheie fixă de dezvoltare. |
| API-ul de clipboard al browserului (`navigator.clipboard.writeText`) | Butonul „Copiază linkul” scrie adresa întreagă (origine plus cale) | dacă browserul refuză, se arată câmpul doar-citire cu adresa, selectat la focus; butonul rămâne „Copiază linkul” |
| Generatorul de coduri QR (o bibliotecă SVG, de declarat la [../02-stack-si-conventii.md](../02-stack-si-conventii.md)) | Desenează SVG-ul pe server pentru adresa întreagă; margine 1, corecție M, culori `#04121a` pe `#ffffff` | dacă desenul eșuează, rămâne butonul „Copiază linkul” |
| API-ul de fișiere al browserului (citirea unui fișier ca text) | Încărcarea CSV | un fișier peste 240 000 de octeți nu se citește, apare `CSV_TOO_BIG` |
| `Intl.DateTimeFormat`, fusul Europe/Bucharest | Datele și orele din tabelul de invitații | nu se aplică |
| Reîmprospătarea paginilor după o acțiune | după fiecare scriere se reîmprospătează `/consola/oameni`; după invitație și `/consola/acreditari` | nu se aplică |
| Cookie-ul `scena_eveniment` | indică evenimentul pregătit în care lucrează un organizator sau proprietar (modulul 05) | un id care nu există sau o sesiune fără drept citește evenimentul de demo |

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Magazie fără nicio persoană | citirea întoarce starea goală, nu scrie nimic; lista este goală; în demo, la prima vizită, titularii demo apar |
| Fișier CSV cu BOM, `\r\n`, linii goale | BOM se scoate, liniile goale se sar, numerotarea liniilor rămâne adevărată |
| Separator `;` sau tab | se recunoaște singur după prima linie |
| Câmp cu ghilimele duble și virgulă, linii în câmp | se citește corect; linia de început a înregistrării este cea raportată |
| Ghilimele rămase deschise | `CSV_QUOTE` pentru tot fișierul |
| Text de 120 001 de caractere sau mai mult | `CSV_TOO_BIG` |
| Doar spații | `CSV_EMPTY` |
| Antet fără „nume” | `NO_NAME_COLUMN`, tot fișierul |
| Coloană repetată (de exemplu „nume” de două ori) | `DUPLICATE_COLUMN`, tot fișierul |
| Coloane necunoscute | ignorate, arătate în „Coloane ignorate” |
| Un rând complet gol (`,`) | nu este rând |
| 501 de rânduri de date | `TOO_MANY_ROWS`, tot fișierul |
| Celule peste 200 de caractere | tăiate la 200; un nume tăiat la 200 depășește 80 și este `NAME_LONG` |
| Caractere de control într-un nume (de exemplu semnalul de sonerie) | devin spații și se curăță |
| E-mail cu litere mari | se salvează cu litere mici; duplicatele se detectează fără deosebire de litere |
| Persoană revocată, aceeași adresă de e-mail | rămâne în evidență: un rând nou cu aceeași adresă este `DUPLICATE` |
| Același nume și aceeași firmă, fără e-mail, scrise cu alte majuscule sau spații | dublură |
| Același nume, firme diferite sau o firmă lipsă | nu sunt dubluri |
| Un nume de post care există și în alt departament | pentru un șef, postul lui (dacă e unul singur în raza lui); pentru raza „tot”, `POST_AMBIGUOUS` cu candidați |
| Un nume de post care există doar în afara razei | `POST_OUT_OF_SCOPE` |
| Un post ocupat între previzualizare și confirmare | rândul este `POST_TAKEN` la confirmare; raportul spune câți au fost săriți |
| Două rânduri pe același post în același fișier | primul trece, al doilea este `POST_TAKEN` |
| Un rând care pică înaintea altuia cu același post | nu ocupă postul |
| Lista de oameni la 1499 și două rânduri bune | se scrie unul, al doilea este `LIMIT_PEOPLE` |
| Un șef fără departament de casă (director de mai multe departamente), rând fără post | `POST_REQUIRED` |
| Un șef (un singur departament), rând fără post | trece; persoana primește departamentul șefului |
| Un șef mută o persoană a altui departament | `PERSON_NOT_FOUND` |
| Un șef mută o persoană propriului departament pe un post din afara razei | `POST_OUT_OF_SCOPE` |
| Invitație cu 0, 0,5, 49 de ore sau o valoare ne-numerică | `BAD_EXPIRY` |
| A doua invitație cât prima este deschisă | `ALREADY_INVITED`; dacă prima este acceptată: `ALREADY_ACTIVE` |
| Invitație nouă după expirarea celei vechi | se poate; persoana revine la „pe_post” între timp |
| 200 de linkuri active (demo) | `TOO_MANY_LINKS`; niciun link activ nu se pierde pentru a face loc |
| Mutarea unei persoane invitate | invitația veche se oprește (motiv `moved`) și linkul ei de telefon la fel; starea devine „pe_post”; poate primi o invitație nouă pentru postul nou |
| Retragerea accesului unei persoane active | linkul oprit: o sesiune deschisă prin el este refuzată de acum; postul se eliberează |
| Oprirea invitației unei persoane active | persoana rămâne pe post, devine „pe_post”, sesiunea prin link se oprește |
| O invitație expirată nefolosită | starea invitației „expirata”, a persoanei „pe_post” |
| Un link de `/qr` fără invitație | intră ca înainte, nu scrie nimic în Oameni |
| Un link de invitație oprit, cu 403 | niciun cookie nu se setează; persoana rămâne „pe_post” |
| Două intrări prin același link | `accepted_at` rămâne la prima; un singur eveniment de jurnal |
| Intrare prin link după retragerea persoanei sau după mutare | nu activează pe nimeni (postul invitației nu mai e al persoanei) |
| Un id de eveniment cu formă greșită sau un eveniment la care sesiunea nu are drept | `NOT_ALLOWED`, ca și când nu ar avea niciun drept |
| `st=demo` într-un eveniment pregătit | ignorat; nu se arată titulari demo |
| Pagină cerută dincolo de ultima | se limitează la ultima; o valoare nenumerică înseamnă pagina 1 |
| Departament necunoscut în filtru | filtrul se ignoră |
| Dosar pentru un cod de post necunoscut | 404 |
| Dosar pentru o persoană din afara părții sesiunii | 404 „Pagina nu există”, fără nicio valoare din dosar în pagină |
| Un șef cere dosarul propriului om | vede câmpuri publice, de lucru și de contract; fără data nașterii și fără plată |
| Cod de post în adresă cu caractere speciale | se decodifică din adresă (de exemplu `64a.3`); orice alt segment dedesubt (`/consola/oameni/64a.3/altceva`) este refuzat de poartă pentru un post |
| Persoană angajată de organizator, contract sezonier | are sfârșit de contract; ceilalți „fără dată de sfârșit, pe durată nedeterminată” |
| Persoană „prin firmă” | fără data angajării, fără contract de muncă; contractul comercial al firmei apare cu număr și zi |
| Dosarul unui om adus de organizator | nu există (dosarul este al titularului demo al postului) |
| Un nume cu „=” la început în export | primește apostrof în față |

### 6.3 Precizări (câștigă față de secțiunile anterioare)

1. **Numele rutelor de acțiune** (secțiunea 5.3) nu contează; contează intrările, ieșirile și codurile. Numele acțiunilor din tabel sunt etichete de lucru.
2. **Documentația veche și codul.** Documentul funcțional spune că pagina are „șapte cifre”; **codul are patru cifre** (secțiunea 5.8), iar „Revocații” apare doar în detaliul primei cifre. Același document spune că invitația ține „cel mult 48 de ore” și că ofertele de ore sunt 4, 24, 48: ecranul oferă exact 4, 24 și 48; domeniul acceptă orice număr între 1 și 48.
3. **Rândul „Titular demo”** nu are acțiuni; celula „Acțiuni” este goală.
4. **Starea „invitat” cu linkul expirat** este „pe_post” (nu „invitat”); invitația rămâne în istoric ca „Expirată”.
5. **O persoană „activă” a cărei invitație a expirat** rămâne „activă”.
6. **Redirectul de după intrare** merge la casa departamentului postului (`/consola/departament/<id>`) dacă departamentul există și este activ; altfel la pagina de start a rolului (modulul 01).
7. **Orele din tabelul de invitații** se desenează în fusul Europe/Bucharest, 24 de ore, cu luna în litere (română sau engleză după limba sesiunii).
8. **Numerele din dosar** nu sunt verificate în teste individual pe valori fixe (cu excepția celor din 4.9, care sunt folosite de testele de browser și de QM); testele cer forma, unicitatea, relațiile între date, determinismul și egalitatea dintre pagină și QM. Orice generator deterministic care respectă 5.7 trece; cel din 5.7 reproduce valorile din 4.9 exact.
9. **Ordinea de sortare a codurilor de post** (5.7) hotărăște telefonul și numărul de contract de muncă; dacă un constructor nu poate reproduce exact sortarea naturală, punctele de verificare din 4.9 arată rezultatul cerut; testele cer doar forma „tel. demo” plus patru cifre și unicitatea numerelor de contract.
10. **Titularul real pe `/eu`, pe pagina postului și în lista de linkuri** este cel din OAM-29; **dosarul** nu se schimbă.
11. **Exportul** nu are antet cu limba paginii: coloanele sunt mereu în română.
12. **Sesiunea unui post cu dreptul** (șef sau director) are o pagină Oameni redusă la raza ei: nu vede niciodată nicio persoană din afara ei, nici în listă, nici în cifre, nici în filtru, nici în export, nici în dosar.
13. **Codul de acces al unei invitații** este jetonul din calea `/intra/<jeton>`: un jeton semnat cu cheia de sesiune, care poartă rolul „post”, postul, id-ul linkului, epoca codurilor QR și expirarea (a linkului); calea începe cu `/intra/post.`. Același jeton se desenează ca cod QR. Codul de acreditare (`ACR-` plus trei grupe de patru caractere) este altceva, al modulului 14, și nu se scrie niciodată în jurnal sau în export. Un jeton este valabil doar cât timp linkul lui nu e oprit, nu a expirat și epoca codurilor QR (modulul 01) nu s-a schimbat.
14. **Eveniment pregătit.** Un eveniment pregătit are propria structură și propriile persoane; „Pune pe post” și „Invită” funcționează pe structura lui; linkurile lui de telefon au prefixul evenimentului și o cameră de 1000 de linkuri; dosarul persoanei NU este disponibil pentru evenimentul pregătit (citește evenimentul de demo).

## 7. Criterii de acceptare

Datele folosite sunt cele din 4.9. „Lumea de test” este cea din 4.9: șeful `F23` și posturile lui, directorul `D4`, „proprii” (14 posturi de execuție ale departamentului lui) și „altele” (574 de posturi de execuție din alte departamente). Momentul de test: 2026-11-27 10:00 UTC, dacă nu se spune altfel.

### 7.1 Grupul de teste „punerea unui om pe un post”

- Dacă o persoană fără post este pusă pe un post liber de proprietar, atunci starea ei trece din „fără post” în „pe post”, postul are ca titular acea persoană, departamentul persoanei devine cel al postului și jurnalul are exact un `oameni.person_assigned`.
- Dacă titularul demo al unui post există, atunci el nu ocupă postul și o persoană poate fi pusă pe acel post.
- Dacă postul este ocupat, atunci pune pe post dă `POST_TAKEN`; dacă postul nu există `POST_UNKNOWN`; dacă persoana este deja pe acel post `SAME_POST`; dacă persoana nu există `PERSON_NOT_FOUND`.
- Dacă o persoană este mutată pe alt post, atunci postul vechi se eliberează, altcineva îl poate lua pe loc și jurnalul are exact un `oameni.person_moved`.
- Dacă o persoană cu invitație este mutată, atunci linkul de telefon de pe postul vechi nu mai este viu, lista linkurilor oprite conține linkul, invitația are motivul `moved` și opritorul `proprietar`, iar starea persoanei este „pe_post”.
- Dacă un șef de departament mută pe un post din afara departamentului, atunci primește `POST_OUT_OF_SCOPE`; dacă mută o persoană a altui departament, `PERSON_NOT_FOUND`; dacă mută o persoană a lui în departamentul lui, reușește; persoana altui departament rămâne neschimbată.
- Dacă accesul unei persoane este retras, atunci postul ei devine nul, `revoked_by` este autorul, starea este „revocat”, o nouă punere pe post dă `PERSON_REVOKED`, o a doua retragere `ALREADY_REVOKED`, iar un alt om poate lua postul.
- Dacă accesul unei persoane cu invitație este retras, atunci invitația se oprește cu motivul `person`; un șef nu poate retrage accesul unei persoane din alt departament (`PERSON_NOT_FOUND`).
- Dacă o persoană este mutată, atunci jurnalul nu conține numele ei și nici adresa ei de e-mail (nici „Ana Secretă”, nici adresa).

### 7.2 Grupul de teste „citirea CSV”

- Dacă textul are virgule, ghilimele, ghilimele duble și un câmp pe două linii, atunci înregistrările sunt cele corecte și numerele de linie sunt 1, 2, 3.
- Dacă prima linie are `;` sau tab ca separator, atunci rândurile se citesc corect.
- Dacă textul are BOM, linii goale și sfârșit de rând `\r\n`, atunci înregistrările sunt antetul (linia 1) și rândul „Ana” (linia 3).
- Dacă ghilimelele rămân deschise, atunci `CSV_QUOTE`; dacă textul este doar spații, `CSV_EMPTY`; dacă textul are 200 000 de caractere, `CSV_TOO_BIG`.
- Dacă antetul este „Nume,E-mail,Telefon,Firmă,Cod post,Post” sau „name,email,phone,company,post”, atunci coloanele se recunosc (cu și fără diacritice) și rândul are nume, e-mail, telefon, firmă, cod post și nume de post, cu `line` 2.
- Dacă antetul nu are „nume”, atunci `NO_NAME_COLUMN`; dacă are o coloană necunoscută („culoare”), atunci aceasta apare în lista celor ignorate și fișierul trece.
- Dacă antetul are „nume” de două ori, atunci `DUPLICATE_COLUMN`; dacă o înregistrare are celule goale („,” sub antet), atunci nu devine rând.
- Dacă o celulă are 300 de caractere și un caracter de control, atunci este tăiată la cel mult 200 și caracterul de control dispare.

### 7.3 Grupul de teste „importul CSV”

- Dacă fișierul are un rând bun, o dublură în fișier, un post necunoscut și un rând fără nume, atunci previzualizarea dă erorile `[]`, `DUPLICATE_IN_FILE`, `POST_UNKNOWN`, `NAME_MISSING` pe liniile 2, 3, 4, 5, `add` 1, `skip` 3, iar starea și jurnalul sunt neschimbate.
- Dacă un nume de post se potrivește la mai multe posturi, atunci rândul este `POST_AMBIGUOUS` cu cel puțin două candidați; dacă postul este dat prin cod sau prin titlu unic (chiar cu litere mari), atunci se găsește.
- Dacă un cod indică un post și numele indică alt post, atunci `POST_MISMATCH`.
- Dacă postul este ocupat deja sau de un rând anterior din același fișier, atunci rândurile sunt `[POST_TAKEN]`, `[]`, `[POST_TAKEN]` pentru trei rânduri (un post ocupat, un post liber, același post liber a doua oară).
- Dacă o persoană cu e-mail este în listă (chiar revocată), atunci un rând cu aceeași adresă scrisă cu alte majuscule este `DUPLICATE`.
- Dacă o persoană fără e-mail („Ion Vasile”, „Alfa”) este în listă, atunci rândurile „ion  vasile, ALFA”, „Ion Vasile, Beta” și „Ion Vasile, (fără firmă)” dau `[DUPLICATE]`, `[]`, `[]`.
- Dacă rândurile au e-mail greșit, telefon scurt, nume de 81 de caractere, firmă de 81 de caractere și telefon „=cmd|x”, atunci erorile sunt `[EMAIL_BAD, PHONE_BAD]`, `[NAME_LONG, FIRM_LONG]`, `[PHONE_BAD]`.
- Dacă un șef de departament importă un rând cu un post din afara departamentului, un rând cu un post al lui și un rând fără post, atunci erorile sunt `[POST_OUT_OF_SCOPE]`, `[]`, `[]` și rândul fără post are departamentul șefului.
- Dacă un nume de post este unic în departamentul unui șef, dar există și în altul, atunci pentru șef rândul trece pe postul lui, iar pentru raza „tot” este `POST_AMBIGUOUS` cu candidații sortați; dacă titlul există doar în afara departamentului șefului, atunci `POST_OUT_OF_SCOPE`.
- Dacă fișierul nu are „nume”, este gol sau are 501 de rânduri, atunci previzualizarea refuză tot fișierul cu `NO_NAME_COLUMN`, `CSV_EMPTY`, `TOO_MANY_ROWS`.
- Dacă se confirmă un fișier cu un rând bun cu post, un rând bun fără post, o dublură în fișier și un rând cu post inexistent, atunci se adaugă 2 persoane, se sar 2, motivele sunt `DUPLICATE_IN_FILE: 1, POST_UNKNOWN: 1`, persoanele sunt „Ana Pop” (post, firmă „Alfa”, sursă `csv`, autor `proprietar`, departamentul postului) și „Bob” (fără post, fără departament), și există un singur `oameni.import` în jurnal cu `added` 2 și `skipped` 2, în care nu apare niciun nume sau adresă.
- Dacă un post se ocupă între previzualizare și confirmare, atunci confirmarea adaugă 0, sare 1, motiv `POST_TAKEN: 1`, și lista are o singură persoană.
- Dacă același fișier se confirmă a doua oară, atunci se adaugă 0, se sar 2, motiv `DUPLICATE: 2`, și lista are tot 2 persoane.
- Dacă se confirmă un import, atunci posturile din structură și titularii lor demo rămân identici.
- Dacă un șef importă un rând cu post al lui și unul fără post, atunci se adaugă 2 și toate persoanele au departamentul șefului și autorul `post:<codul șefului>`.
- Dacă lista are deja 1499 de persoane și se confirmă două rânduri bune, atunci se adaugă unul, se sare unul cu `LIMIT_PEOPLE`.
- Dacă o persoană este adăugată de mână cu nume gol, atunci `NAME_MISSING`; cu post inexistent, `POST_UNKNOWN`; cu nume, e-mail și post liber, reușește cu sursa `manual`; a doua persoană pe același post: `POST_TAKEN`.

### 7.4 Grupul de teste „invitațiile”

- Dacă o persoană cu post este invitată pentru 24 de ore, atunci linkul are postul persoanei, expirarea la momentul de acum plus 24 de ore și emitentul `proprietar`; invitația are persoana, postul, linkul, emitentul, `accepted_at` nul și starea „trimisa”; starea persoanei este „invitat”; linkul este găsit după id și este viu pentru sesiunea postului.
- Dacă persoana nu are post, atunci `NO_POST`; dacă orele sunt 0, 0,5, 49 sau NaN, `BAD_EXPIRY`; dacă invitația cu 48 de ore trece, a doua este `ALREADY_INVITED`; dacă persoana nu există, `PERSON_NOT_FOUND`.
- Dacă cineva intră prin link la 2 ore după invitație, atunci persoana devine „activ”, `accepted_at` este momentul intrării, iar o a doua intrare la 3 ore întoarce nul, nu schimbă `accepted_at`, iar jurnalul are un singur `oameni.invitation_accepted`; după 30 de ore invitația este „acceptata” și persoana rămâne „activ”; o nouă invitație este refuzată cu `ALREADY_ACTIVE`.
- Dacă invitația a expirat (1 oră, intrare la 2 ore), atunci nu activează pe nimeni, starea persoanei este „pe_post” și a invitației „expirata”; dacă invitația a fost oprită, intrarea nu activează; un link care nu e al unei invitații nu face nimic; un link inexistent nu face nimic.
- Dacă invitația expiră, atunci se poate face una nouă, iar istoricul are două invitații.
- Dacă o invitație se oprește, atunci linkul nu mai este viu, persoana rămâne pe post („pe_post”), invitația este „revocata” cu motivul `manual`, o a doua oprire dă `INVITATION_REVOKED`, o oprire a unei invitații inexistente `INVITATION_NOT_FOUND`.
- Dacă invitația unei persoane active se oprește, atunci sesiunea ei prin link devine moartă și starea persoanei este „pe_post”.
- Dacă proprietarul și un șef fac invitații, atunci istoricul îl arată pe proprietar cu „Ana, Bob, Ana” în ordinea celor mai noi primele (emitentul primei este postul șefului, cu titlul și titularul lui), iar șeful vede doar invitațiile Anei, cu stările „trimisa” și „expirata”; emitentul `organizator` este „organizator”, un post inexistent este „necunoscut”.
- Dacă un șef invită o persoană a altui departament, atunci `PERSON_NOT_FOUND`; dacă invită o persoană a lui, reușește cu emitentul `post:<cod>`; poate opri propria invitație, dar nu pe a unei persoane din alt departament (`INVITATION_NOT_FOUND`).
- Dacă există 200 de linkuri active și se face o invitație în evenimentul de demo, atunci `TOO_MANY_LINKS`.
- Dacă o persoană invitată este mutată, atunci starea este „pe_post” și o invitație nouă reușește pentru postul nou.

### 7.5 Grupul de teste „raza paginii”

- Dacă sesiunea este proprietar sau organizator, atunci raza este „tot”, orice post este permis, autorul este `proprietar` sau `organizator`.
- Dacă sesiunea este un șef de departament, atunci raza nu este „tot”, autorul este `post:<cod șef>`, toate posturile departamentului (inclusiv postul șefului) sunt permise, posturile altor departamente și un post inexistent nu.
- Dacă o persoană nu are post, atunci este permisă unui șef doar dacă departamentul ei este al șefului; fără departament nu este permisă șefului, dar este permisă raza „tot”; cu post, contează postul.
- Dacă sesiunea este un post de execuție, un șef de echipă, un post inexistent, clientul, artistul, echipa, un post fără legătură sau fără sesiune, atunci nu are rază.
- Dacă sesiunea este directorul unei direcții, atunci raza nu este „tot”, include departamentele direcției și exclude un post din altă direcție.
- Dacă o sesiune este legată de un link oprit, atunci nu mai are rază (înainte de oprire are una care nu e „tot”).
- Dacă se întreabă dreptul de a vedea pagina Oameni, atunci proprietarul, organizatorul și șeful pot; un post de execuție, clientul și lipsa sesiunii nu pot.
- Dacă o sesiune de post cere `/consola/oameni`, atunci poarta o lasă; `/consola/oameni/<ceva>` o lasă; `/consola/oameni/<ceva>/<altceva>` nu; `/consola/juridic` nu; organizatorul are `/consola/oameni`; clientul, artistul și echipa nu.

### 7.6 Grupul de teste „textele în două limbi”

- Dacă se ia fiecare cod de refuz al domeniului, atunci cheia lui în dicționar este `oam.e.<cod>` și are text în română și engleză; un cod necunoscut dă mesajul general „Nu s-a putut. Încearcă din nou.”.
- Dacă se iau cele cinci stări de persoană plus „demo” și cele patru stări de invitație, atunci fiecare are etichetă (în engleză pentru persoane, în română pentru invitații).
- Dacă se citește meniul, atunci „nav.oameni” este „Oameni” în română și „People” în engleză.
- Dacă se citesc câteva cuvinte-cheie, atunci conțin diacriticele corecte: exemplul de CSV conține „firmă”, „Fără post” este scris așa, „Invitat” este scris așa, textul pentru prea multe rânduri conține „într-un”.

### 7.7 Grupul de teste „intrarea prin linkul invitației”

(cu parolă și cheie de sesiune de test în mediu, stocare doar în memorie)

- Dacă o persoană pe primul post de execuție este invitată și cineva deschide linkul, atunci răspunsul este 303 către `/consola/departament/<departamentul postului>`, persoana este „activ”, iar a doua intrare dă tot 303 și nu schimbă `accepted_at`.
- Dacă invitația este oprită, atunci linkul dă 403, nu pune niciun cookie, iar persoana rămâne „pe_post”.
- Dacă linkul a fost făcut pe `/qr` fără invitație, atunci intră cu 303 și starea Oameni rămâne neschimbată.

### 7.8 Grupul de teste „exportul listei”

- Dacă există o persoană pe post, invitată, și una fără post, atunci fișierul se numește `scena-oameni.csv`, începe cu BOM, are 3 linii separate de CRLF, antetul începe cu „Nume;”, rândul persoanei invitate conține „Ana;” și „invitat”, cel al celeilalte „fără post”.
- Dacă un șef cere exportul, atunci persoana din departamentul lui apare, cea din alt departament nu.
- Dacă un nume este „=CMD()”, atunci în fișier apare „'=CMD()”; persoana cu accesul retras are „revocat”.

### 7.9 Grupul de teste „titularul real pe ecrane”

- Dacă nimeni nu e pus pe un post, atunci titularul afișat este cel demo, marcat „nereal”.
- Dacă o persoană „Ana Real” este pusă pe post, atunci pagina `/eu` a postului și lista de linkuri arată „Ana Real”; după retragerea accesului revine titularul demo.

### 7.10 Grupul de teste „lista de oameni”

- Dacă magazia nu are nicio persoană, atunci lista are total 0, `free_posts` este numărul tuturor posturilor (959), `demo_posts` la fel; cu `demo` cerut, lista are 959 de rânduri `demo`, prima pagină are 50, iar `status=demo` cu pagina 999 se limitează la ultima pagină.
- Dacă sunt cinci persoane în cele cinci stări (Ana fără post, Bob pe post, Cami invitată, Dan activ, Eli revocat), atunci stările sunt `fara_post`, `pe_post`, `invitat`, `activ`, `revocat`, `counts` este 1 pe fiecare, `free_posts` este 959 minus 3 (cei trei cu post activ sau fără acces retras: Bob, Cami, Dan), iar Cami are `invitation_id`-ul invitației ei.
- Dacă se caută „STEFAN”, atunci se găsește „Ștefan”; după e-mail („bogdan@x”) se găsește; după firmă („alfa”) se găsesc ambii; după codul postului se găsește; filtrul de departament dă doar persoana din acel departament; starea „activ” dă 0; un departament inexistent se ignoră (ambii).
- Dacă un șef cere lista, atunci vede doar oamenii din departamentul lui (nu pe cei din alt departament și nici pe cei fără departament), `counts` nu îi cuprinde pe ceilalți, lista de departamente are doar al lui, `demo_posts` este sub 959, căutarea unui nume din alt departament dă 0, iar rândurile demo sunt doar ale departamentului lui.
- Dacă se cer posturile libere ale unui șef, atunci lipsesc cele ocupate și cele din alt departament; pentru raza „tot” cu plafon 5 sunt exact 5; la un departament dat sunt doar ale lui; cererea nu schimbă starea.

### 7.11 Grupul de teste „înregistrările de dosar”

- Dacă se construiește dosarul, atunci există 959 de înregistrări; fiecare are data nașterii în forma `AAAA-LL-ZZ` și vârsta de peste 18 ani la 2026-11-26, e-mail pe `example.test`, telefon „tel. demo” plus patru cifre, tip de angajare dintre cele patru; cele „prin firmă” au contract de muncă, data angajării și data semnării nule și un contract de firmă de forma `CTR-2026-ddd`; ceilalți au contract `CIM-aaaa-ddddd`, data semnării cel târziu la început, iar contractul sezonier începe înainte de 2026-11-26.
- Dacă dosarul se construiește în două magazii, atunci cele două dosare și contractele sunt identice simbol cu simbol; există toate cele patru tipuri; numerele de contract de muncă sunt unice.
- Dacă se ia postul `64a.3.1.1`, atunci baza de plată (tariful) este cea din ciorna de salarizare pentru același post; numele câmpurilor nu conțin „cnp”, „national”, „address”, „adres”, „health”, „family”, „sanat”; primele trei contracte comerciale sunt `ctr-001`, `ctr-002`, `ctr-003`, primul are valoarea 88 000 000 de bani, ciornele nu au zi de semnare, celelalte au o zi anterioară începutului.
- Dacă o pagină de dosar este desenată pentru proprietar sau organizator, atunci are câmpurile `date_of_birth`, `hire_date`, `contract_number`, `pay_basis`, `work_phone`, `work_email`, `manager`, iar data nașterii este într-un element `time` cu ziua exactă.
- Dacă o pagină de dosar este desenată pentru un șef de departament, atunci are `work_phone`, dar nu `date_of_birth` și nu `pay_basis`; pentru un post de teren din altă echipă are doar `post_title` (publice), nu `date_of_birth`, `work_phone`, `contract_number`, `pay_basis`, `manager`.
- Dacă limba este engleză, atunci aceleași câmpuri apar cu etichetele englezești (de exemplu „Date of birth”).

### 7.12 Grupul de teste „căile dosarului”

- Dacă o sesiune de post cere `/consola/oameni/64a.3.1.1` sau `/consola/contracte/ctr-033`, atunci poarta o lasă; `/consola/oameni/64a.3/altceva`, `/consola/contracte` (lista), `/consola/salarizare` și `/consola/creierul` nu.
- Dacă clientul, artistul sau echipa cer `/consola/oameni/64a.3` sau `/consola/contracte/ctr-033`, atunci poarta le refuză; organizatorul le deschide.

### 7.13 Grupul de teste „saltul rapid către oameni” (modulul 03)

- Dacă un utilizator caută numele unui titular de post, atunci rezultatul „persoană” are adresa `/consola/oameni/<codul postului>`, titlul numele titularului, doar dacă sesiunea are dreptul de a vedea pagina Oameni și persoana este în partea sesiunii; nimic personal (e-mail, telefon, data nașterii, plată) nu apare în rezultat.

### 7.14 Scenariul de browser 04 „Oameni”

- Dacă proprietarul deschide „Adaugă oameni”, completează „Nume” cu „Ion Mână” și „E-mail” cu `ion-mana@example.test` în formularul „Adaugă un om” și apasă „Adaugă”, atunci rândul „Ion Mână” apare cu starea „Fără post”.
- Dacă lipește în „Tabelul CSV” (după ce alege „Din fișier CSV”) cele trei rânduri din 4.9 și apasă „Previzualizează”, atunci apare „Nimic nu e scris încă”; rândul „Maria Csv” arată „Se adaugă”; „Rând greșit” nu; „Ion Mână” arată „Persoana e deja în listă.”; „Rând greșit” arată „Postul nu există.”; butonul „Confirmă importul (1)” este vizibil; după reîncărcarea paginii nu există niciun rând „Maria Csv”.
- Dacă după previzualizare apasă „Confirmă importul (1)”, atunci „Maria Csv” apare în listă și „Rând greșit” nu.
- Dacă invită o persoană („Persoana Link”) pe postul `F7` (adaugă omul, scrie `F7` în câmpul rândului, apasă „Pune pe post”, apoi „Invită”), atunci tabelul „Invitații” arată rândul cu „Trimisă”; butonul „Copiază linkul” pune în clipboard o adresă care conține `/intra/post.`; dacă un browser fără parolă deschide linkul, ajunge la `/consola/departament/dep-…` și vede un titlu h1; apoi lista de oameni arată „Persoana Link” cu starea „Activ”.
- Dacă o persoană „Poartă Staff”, invitată pe un post de poartă, este retrasă din lista Oameni (scenariul de acreditare), atunci dialogul spune „Retragi accesul lui Poartă Staff?”, după confirmare rândul arată „Revocat”, iar o scanare cu codul lui la poartă dă „Refuzat Acreditarea a fost retrasă.” (modulul 14).
- Dacă proprietarul resetează la zero (modulul 04), atunci `/consola/oameni` arată din nou „Încă nu ai adus pe nimeni.”.

### 7.15 Scenariul de browser 26 „Dosarul persoanei: aceleași valori ca paginile”

- Dacă proprietarul deschide `/consola/oameni/64a.3`, atunci vede containerul `dosar-persoana`, insigna „Date de demo, inventate”, un nume nenul în h1, ziua nașterii într-un element `time` (1998-07-01), numărul contractului firmei `CTR-2026-033` în `dosar-contract_number` și ziua semnării (2026-04-04) în `dosar-firm_contract_signed_at`.
- Dacă un șef de departament (`F64`) deschide `/consola/oameni/F46` (omul unui alt departament), atunci vede „Pagina nu există”; deschide `/consola/oameni/64a.3.1.1` (omul lui) și vede `dosar-work_phone` cu telefonul pe care îl vede proprietarul („tel. demo 0819”), dar nu are `dosar-date_of_birth` și nu are `dosar-pay_basis`; deschide `/consola/contracte/ctr-001` și vede „Pagina nu există”.
- Dacă acești șefi și proprietarul întreabă QM despre aceeași persoană, atunci răspunsurile conțin aceleași valori ca pagina (verificat în modulul 10).

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Oameni și acces” al aplicației Cue Drop, exact după fișierul „Modulul 12: Oameni și acces”. Aplicația are deja magazia de date cu jurnal de evenimente (modulul 02), poarta cu roluri și coduri QR și linkurile `/intra/<jeton>` (modulul 01), cadrul cu tabelele, foaia și dialogul de confirmare și limba RO/EN (modulul 03), evenimentele cu magaziile lor (modulul 05) și structura cu posturi, departamente, locuri de muncă și ture (modulul 06). Linkurile de telefon, insignele de acreditare și pagina `/eu` sunt ale modulului 14: dacă încă nu există, fă-le minime, cu aceleași câmpuri ca în 4.2, 4.4 și 4.10. Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele și limitele** (4.1, 4.2, 4.3): persoana, invitația, contorul comun de id-uri, starea goală citită fără scriere.
> 2. **Raza** (OAM-04, OAM-05, secțiunea 5.1): calculul razei dintr-o sesiune și „permis pentru post” / „permis pentru persoană”.
> 3. **Citirea CSV și antetul** (5.4, 5.5, 4.8): parserul exact, separatorul, ghilimelele, numerotarea liniilor, aliasurile de coloane.
> 4. **Planul de import și scrierea** (OAM-08 până la OAM-20, 4.7): verificările rândurilor în ordinea din OAM-14, dublurile, postul ocupat, raportul, jurnalul fără date personale (4.10).
> 5. **Posturile, mutarea, retragerea** (OAM-21, OAM-22) și **starea unei persoane** (OAM-02).
> 6. **Invitațiile** (OAM-23 până la OAM-28, 4.2): verificările în ordine, linkul de telefon, acreditarea însoțitoare, oprirea, prima intrare prin link.
> 7. **Lista, filtrele, cifrele, titularii demo** (OAM-29 până la OAM-32, 5.6, 5.8) și **titularul real pe ecrane** (OAM-29).
> 8. **Acțiunile serverului** (5.3) cu evenimentul din pagină (OAM-33, OAM-34) și **exportul** (OAM-36, 5.9).
> 9. **Interfața** (secțiunea 3): pagina `/consola/oameni`, foaia „Adaugă oameni”, formularul „Un om”, importul în doi pași, acțiunile rândului, dialogul „Retrage accesul”, tabelul „Invitații” cu copiere de link și cod QR, toate textele RO și EN verbatim din 3 și 3.6, stările, telefonul.
> 10. **Dosarul persoanei** (secțiunile 4.5, 5.7, 3.7, OAM-37 până la OAM-42): generatorul deterministic, calculul fiecărui câmp, regulile pe clase de câmp, pagina `/consola/oameni/<cod post>`, 404-ul pentru cei fără drept.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nu trimite nimic în afara aplicației (fără e-mail, SMS, notificare); previzualizarea importului nu scrie nimic; jurnalul nu conține niciodată nume, adrese de e-mail, telefoane sau coduri de acreditare; raza se calculează pe server din sesiune, nu din ce trimite browserul; o persoană din afara razei „nu există” (404 sau `PERSON_NOT_FOUND`); un singur om pe post și o singură invitație deschisă pe persoană; dosarul nu ține CNP, adresă de acasă, sănătate sau familie și arată „Date de demo, inventate”; data nașterii și plata se văd doar în raza „tot”; textele de interfață exact cum sunt date, fără cratime lungi și cu diacritice cu virgulă (ș, ț).
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din secțiunea 4.9; modulul e gata când toate trec, iar scenariile de browser din 7.14 și 7.15 merg în browser.

## 9. Prioritate la demo

**Obligatoriu.** Oamenii, posturile și invitațiile sunt baza pentru acreditări, poartă, contracte și salarizare, iar „aduc un om, îl pun pe post, îl invit, intră pe telefon și apare Activ” este un fir ușor de arătat unui juriu. Dosarul persoanei dă și materia întrebărilor lui QM despre oameni și contracte.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu) | persoana și invitația în magazie; raza (proprietar, organizator, șef de departament); adăugare de mână; lista cu cele patru cifre, căutare și filtru de stare; „Pune pe post”; „Invită” cu 24 de ore și „Copiază linkul”; prima intrare care face omul „Activ”; „Retrage accesul” cu confirmare; texte RO | 4 ore |
| Bun (important) | importul CSV în doi pași cu toate motivele de refuz și raportul; tabelul „Invitații” cu cod QR; exportul CSV; filtru pe departament, pagini, titulari demo; engleza completă; dosarul persoanei cu cele patru secțiuni și 404 pentru cei fără drept | plus 4 ore |
| Complet (bonus) | raza de director de direcție, evenimentele pregătite (acțiuni cu id de eveniment, cameră de 1000 de linkuri), generatorul exact de dosare cu puncte de verificare 4.9, QM și Creierul pe același catalog, toate testele din 7, scenariile de browser 04 și 26 | plus 4 ore |
