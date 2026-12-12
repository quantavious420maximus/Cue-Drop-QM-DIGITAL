# Modulul 28: Frontrow: studioul fanului

Prioritate la demo: **bonus**. Depinde de: [26 Frontrow: contul fanului, misiuni, panoul organizatorului](26-frontrow-nucleu.md) (fanul, sesiunea lui, meniul Frontrow), [32 Campanii de clipuri (Top 10)](32-campanii-clipuri.md) (campania, înscrierea, conturile conectate, clipul de campanie). Folosește și: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md) (rolurile și căile lor, codul de intrare al marketingului), [02 Magazia de date](02-magazie-date.md) (colecția `fan_studio`, jurnalul), [03 Cadrul aplicației](03-cadru-limba-tur.md) (RO/EN, componentele de pagină), [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (datele demo, ștergerea la resetare), [13 Departamente și echipă](13-departamente-echipa.md) (posturile și departamentele pentru modul „post”), [29 Studio pentru artiști](29-studio-artisti.md) (pagina `/consola/studio`, care trimite aici), [30 Creație (imagine, video, audio pe GPU)](30-creatie.md) (aplicațiile din cadrul „Creație”, galeria și placa video), [31 Jackpot UGC și montajul în browser](31-jackpot-ugc.md) (motorul de montaj folosit de două șabloane), [35 Mesajul artistului](35-mesaj-artist.md) (șablonul „Mesajul artistului”), [36 Prezentare pe ecrane](36-prezentare-ecrane.md) (pasul „clipul”, butonul „Fă un clip în Studio”).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact (cu varianta în engleză când există). Numele cu litere mici și liniuță jos (de exemplu `fan_id`) sunt denumiri de câmpuri sau de chei de date pe care le alegem noi; nu sunt cod. Codurile de eroare cu litere mari (de exemplu `TOO_BIG`) sunt valori pe care serverul le întoarce și pe care pagina le citește. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Fanul” este un profil Frontrow cu id de forma `f-<număr>`. „Echipa studioului” este proprietarul, organizatorul și marketingul. „Clipul” este un fișier video de cel mult 60 de secunde, făcut în browserul fanului. Starea reală a codului la scrierea acestui fișier: ramura curentă este `main`, iar ramura `creatie-galerie` (galeriile pe fan și pe departament, postul de departament în modul de echipă) este deja unită cu ea, adică la același commit; tot ce descrie acest fișier există pe ramura curentă.

## 1. Scop

Studioul fanului este locul în care un fan Frontrow face singur, pe telefon sau în browser, un clip vertical pentru campania de clipuri, îl trimite spre aprobare, îl descarcă după aprobare, îl postează pe contul lui și lipește linkul postării. Echipa (organizatorul, marketingul, proprietarul) aprobă sau respinge clipurile și hotărăște ce șabloane vede fanul și câte clipuri poate face pe zi. Aceeași pagină a echipei găzduiește și cadrul „Creație” (aplicațiile de imagine, video și sunet pe placă video, [30 Creație](30-creatie.md)), în care un post de departament intră într-un mod redus, cu galeria departamentului lui.

Modulul trebuie să facă, în ordine:

1. **Șabloanele.** Patru șabloane fixe: „Montaj pe ritm”, „Clip pentru campanie”, „Vertical din orizontal” (pentru fani) și „Mesajul artistului” (doar pentru echipă). Fiecare are un clip exemplu făcut de noi (fără față reală) și o imagine de afiș.
2. **Pagina fanului** `/frontrow/studio`: trei file („Creație”, „Explorează”, „Galeria mea”), grila de șabloane, bara „Ce vrei să faci?” care deschide șablonul potrivit după cuvinte, galeria clipurilor lui cu starea fiecăruia.
3. **Spațiul de lucru al unui șablon** `/frontrow/studio/<șablon>`: panoul cu motorul (montaj sau vertical), monitorul cu exemplul și apoi cu clipul făcut, limita zilnică, înscrierea în campanie, trimiterea în campanie.
4. **Motoarele din browser.** „Vertical din orizontal” taie o fereastră 9:16 dintr-un video lat și o înregistrează cu sunetul lui; „Montaj pe ritm” și „Clip pentru campanie” folosesc motorul de montaj din [31 Jackpot UGC](31-jackpot-ugc.md), fără model de artist.
5. **Trimiterea și aprobarea.** Fișierul urcă direct în stocare prin adresă semnată; serverul verifică fișierul real; clipul așteaptă aprobarea echipei; echipa aprobă sau respinge (respingerea cere motiv); doar un clip aprobat se poate descărca de fan; după aprobare fanul lipește linkul postării și clipul devine clip de campanie.
6. **Pagina echipei** `/consola/studio/fani` (file: „Creație”, „Explorează”, „Toate clipurile”, „De aprobat”, „Setări”) și `/consola/studio/fani/<șablon>` (șabloanele fără limită și fără campanie, cu descărcare).
7. **Limita zilnică** (implicit 20 de clipuri pe fan pe zi, ziua după ora Bucureștiului) și **setările** (ce șabloane văd fanii), schimbate doar de organizator și proprietar.
8. **Ștergerea fișierelor** la 30 de zile după încheierea campaniei, făcută de citirea programată a campaniilor.
9. **Modul „post de departament”**: un post de departament sau de direcție, intrat pe linkul postului, deschide `/consola/studio/fani` și vede o singură filă a paginii, „Creație”, fără uneltele care pun fața sau corpul unei persoane pe alta, cu galeria departamentului lui.
10. **Accesul** pe server la fiecare pas: fanul real este găsit de server din sesiune, niciodată din ce trimite browserul.

### Non-scopuri

- Nu se face randare pe server pentru cele trei șabloane de fani: clipul se face numai în browserul fanului; serverul primește fișierul gata.
- Nu se păstrează schițe pe server: un clip făcut și netrimis rămâne doar în browser și dispare la părăsirea paginii. Starea „Schiță pe telefon” există ca text în dicționar, dar nu apare nicăieri pe ecran (nu trebuie construită o listă de schițe).
- Șablonul „Mesajul artistului” nu se face în acest studio: pentru organizator și proprietar duce la pagina lui, `/consola/mesaj-artist` ([35 Mesajul artistului](35-mesaj-artist.md)); fanii nu îl văd și nu îl pot trimite.
- Nu se publică nimic singur pe TikTok, Instagram sau YouTube: fanul postează el și lipește linkul.
- Nu se verifică conținutul vizual al clipului automat; verificarea e a omului din echipă.
- Nu se țin conturi sau parole noi: fanul este cel din Frontrow ([26 Frontrow](26-frontrow-nucleu.md)).
- Generarea cu modele pe placă video (imagine, video, sunet) nu este descrisă aici: este [30 Creație](30-creatie.md). Aici se descrie doar cadrul în care apare și accesul la el.
- Nu există un panou de statistici al studioului, notificări către fan la aprobare sau respingere, sau comentarii pe clip.
- Nu se face alegere automată între mai multe campanii live: fanul alege dintr-o listă.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Poarta și căile fiecărui rol sunt în [01 Poarta](01-poarta-roluri-qr.md): un rol care cere o cale care nu e a lui primește 403 pe pagini și 401 pe rutele de date; fără sesiune, paginile duc la `/parola`.

| Sesiune | Acces | Ce vede și face | Limite |
|---|---|---|---|
| Fan Frontrow (sesiune „client” al cărei subiect numește un fan, sau „client” al cărui e-mail de cumpărător este legat de un fan) | `/frontrow/studio`, `/frontrow/studio/<șablon>`, `/api/studio/upload`, `/api/studio/download/<id>` (doar clipurile lui aprobate), cadrul „Creație” | Cele trei file; face clipuri; trimite în campanie; se înscrie în campanie din studio; vede doar galeria lui; postează după aprobare | Limita zilnică (implicit 20). Nu vede „Mesajul artistului”. Nu deschide `/consola` (403). Un șablon oprit de organizator dă 404 |
| „Client” fără fan legat (cumpărător cu bilet, fără cont Frontrow) | `/frontrow/studio` se deschide, dar în loc de file apare invitația „Intră în Frontrow ca să folosești studioul.”; `/api/studio/upload` răspunde 403 | Vede grila de șabloane, fără file și fără bara de jos | Nu poate trimite clipuri, nu are galerie; în cadrul „Creație” nu poate genera (vezi [30](30-creatie.md)) |
| Proprietar (sesiunea parolei) | toate căile | Pe `/frontrow/studio` vede grila fanilor și nota „Asta văd fanii în Frontrow...”; pe `/consola/studio/fani` toate filele, inclusiv „Setări” | Nu este fan: nu poate trimite clipuri (403 „Doar un fan din Frontrow poate trimite clipuri.”). Pe `/frontrow/studio/<șablon>` vede invitația de intrare |
| Organizator | `/consola/studio/fani`, `/consola/studio/fani/<șablon>`, `/api/studio/*` | Toate filele, inclusiv „Setări” cu linkul de invitație al marketingului; aprobă și respinge; descarcă orice clip; deschide „Mesajul artistului” | Poarta îi refuză `/frontrow/...` (403): nota de previzualizare de pe `/frontrow/studio` se vede deci doar proprietarului |
| Marketing | `/consola/studio/*`, `/api/studio/*` | Filele „Creație”, „Explorează”, „Toate clipurile”, „De aprobat”; aprobă și respinge; descarcă; face clipuri în șabloanele de echipă | Nu are „Setări”; nu are legătura „Montaj și clipurile artiștilor”; la „Mesajul artistului” primește „Îl deschide organizatorul: acordul artistului și aprobarea rămân la el.” |
| Post (departament sau direcție, pe linkul postului) | numai `/consola/studio` și `/consola/studio/fani` (exact), `/api/studio/creatie/...`, `/api/studio/blob/...` | Pe `/consola/studio/fani`, o singură filă a paginii, „Creație”, în modul de echipă fără uneltele de schimbat fața sau corpul (plus legătura „Montaj și clipurile artiștilor”); rezultatele merg în galeria departamentului | Nu vede „Explorează”, „Toate clipurile”, „De aprobat”, „Setări”; nu poate aproba, descărca clipuri de fani sau urca clipuri; `/consola/studio/fani/<șablon>` și `/api/studio/upload` dau 403 |
| Echipă de teren, artist | niciuna din căile de mai sus | nimic | 403 de la poartă |
| Fără sesiune | niciuna | nimic | pagini: 307 la `/parola`; rute `/api`: 401 |

Cine poate ce, pe operație: aprobarea și respingerea (proprietar, organizator, marketing); setările (proprietar, organizator); descărcarea oricărui clip (aceiași trei); descărcarea propriului clip aprobat sau postat (fanul); trimiterea (doar fan Frontrow real); numărarea unei randări, înscrierea și postarea (doar fan real).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (10), capturate din aplicația de referință:

- [/consola/studio · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=74-2) · 1440x900 · pagina 08 Studio și Creație
- [/consola/studio/fani · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=75-2) · 1440x908 · pagina 08 Studio și Creație
- [/consola/studio/fani/clip-campanie · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=77-2) · 1440x994 · pagina 08 Studio și Creație
- [/consola/studio/fani/montaj-ritm · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=76-2) · 1440x994 · pagina 08 Studio și Creație
- [/consola/studio/fani/vertical · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=78-2) · 1440x994 · pagina 08 Studio și Creație
- [/frontrow/studio · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=81-2) · 1440x1558 · pagina 08 Studio și Creație
- [/frontrow/studio/[template] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=121-2) · 1440x1030 · pagina 08 Studio și Creație
- [/frontrow/studio/clip-campanie · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=122-2) · 1440x1030 · pagina 08 Studio și Creație
- [/frontrow/studio · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=151-2) · 391x881 · pagina 08 Studio și Creație
- [/frontrow/studio/[template] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=131-2) · 375x1245 · pagina 08 Studio și Creație
<!-- figma-end -->

Pe tot ce urmează: limba este cea a aplicației (RO implicit, EN la cerere, [03 Cadrul aplicației](03-cadru-limba-tur.md)); titlul paginii din filă este „Studio · Cue Drop”. Punctul de rupere pentru telefon în acest modul este **900 px** (un telefon de sub 768 px intră în el); sub el grilele trec pe coloane, monitorul apare deasupra panoului, iar bara de jos se mută deasupra barei de file a telefonului.

### 3.0 Unde apare studioul

| Loc | Text RO | Text EN | Duce la | data-testid |
|---|---|---|---|---|
| Meniul Frontrow, element cu iconiță (un dreptunghi cu un triunghi de cameră), activ pe orice cale care începe cu `/frontrow/studio` | „Studio” | „Studio” | `/frontrow/studio` | n/a |
| Meniul consolei, grupul „Fani și conținut” | „Studio fani” | „Fan studio” | `/consola/studio/fani` | n/a |
| Dala din panoul lateral al paginii `/consola/studio` ([29](29-studio-artisti.md)), prima dală | titlu „Studioul fanilor”, subtitlu „Clipurile fanilor, șabloanele și aprobarea, într-un singur loc.” | „Fans' studio”, „The fans' clips, the templates and the approval, in one place.” | `/consola/studio/fani` | `fanstudio-link` |
| Butonul din pasul „clipul” al prezentării ([36](36-prezentare-ecrane.md)) | „Fă un clip în Studio” | „Make a clip in the Studio” | `/consola/studio/fani/vertical?demo=1` | n/a |

Codul de intrare al marketingului (`/intra/<jeton>`, rolul „marketing”) duce direct la `/consola/studio/fani` ([01 Poarta](01-poarta-roluri-qr.md)).

### 3.1 Cadrul comun al studioului

Aceeași carcasă, fără diferență vizuală, este folosită de fan (în Frontrow) și de echipă (în consolă). Elemente de sus în jos:

| # | Element | Text RO | Text EN | Poziție și aspect | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Rădăcina carcasei | n/a | n/a | un element cu atributul `data-tab` = fila curentă (`creatie`, `explorare`, `galerie`, `aprobare`, `setari`) | n/a | `fs-fan-studio` (fan), `fs-team-studio` (echipă) |
| 2 | Antetul de afiș (nu apare în fila „Creație”) | titlul: „Fă clipul. Trimite-l. Urcă în clasament.” și sub el cuvântul de deschidere: „Alege un șablon, pune materialele tale și primești clipul gata de trimis în campanie.” | „Make the clip. Send it. Climb the board.” / „Pick a template, add your footage and get a clip ready to send to the campaign.” | titlul în fontul de afiș (vezi mai jos), 2,5 rem până la 4,25 rem (6 % din lățimea ferestrei), înălțimea rândului 0,95; subtitlul 1 rem, culoare secundară, lățime maximă 60 de caractere; antetul are lățimea maximă 46 rem | n/a | n/a |
| 3 | În fila „Creație”, același titlu e ascuns vizual (rămâne pentru cititoare de ecran) | același titlu | același titlu | element de titlu de nivel 1, în afara ecranului | n/a | n/a |
| 4 | Nota (doar pe `/frontrow/studio` pentru cine nu e fan) | vezi 3.2.2 | vezi 3.2.2 | între antet și file | n/a | n/a |
| 5 | Filele (apar doar când sunt cel puțin două) | vezi fiecare pagină | vezi fiecare pagină | o navigare de file, etichetă pentru cititoare de ecran = titlul de afiș; pe telefon, un singur rând care derulează lateral, cu fila curentă adusă în ecran; fila curentă are `aria-current="page"` | clic: navigare la adresa filei | n/a |
| 6 | Conținutul filei | n/a | n/a | n/a | n/a | n/a |
| 7 | Bara de jos („dock”) (doar în fila „Explorează”) | vezi 3.4 | vezi 3.4 | lipită jos, cu 1 rem deasupra marginii (sau deasupra barei de file și a bannerului pe telefon) | n/a | n/a |

Starea „aplicație” a carcasei (fila „Creație”): antetul de afiș dispare, filele devin o bandă subțire de sus (cu 0,5 rem sus și jos și o linie sub ea), iar cadrul „Creație” ocupă tot restul înălțimii ferestrei (înălțimea ferestrei minus bara de sus a consolei minus 1,75 rem), fără colțuri rotunjite și fără umbră; containerul paginii își pierde lățimea maximă și marginile. În afara acestei stări, cadrul are înălțimea ferestrei minus 13 rem, cel puțin 36 rem, colțuri rotunjite și o umbră de nivel 2, cu fundalul „noapte” al aplicației.

**Fontul de afiș.** Numele șabloanelor și titlul de afiș se scriu cu un font condensat de afiș, ca pe un program de festival: Anton (licență liberă OFL), greutate 400, seturi „latin” și „latin-ext”, afișare „swap”, servit de aplicație (nu de la un server extern la fiecare cerere), expus printr-o variabilă de stil pe rădăcina carcasei. Dimensiunile: titlul de afiș 2,5 rem până la 4,25 rem; titlul cardului 1,9 rem până la 2,6 rem (2,6 % din lățime), iar la cardul mare 2,6 rem până la 4,5 rem (5 % din lățime) cu lățime maximă 12 caractere; titlul de pe pagina unui șablon 2,2 rem până la 3,4 rem; titlul unei secțiuni 1,75 rem. Greutatea este 400 peste tot (fontul are o singură greutate). Pe telefon titlul unui card este 1,6 rem.

### 3.2 `/frontrow/studio` (fan)

Scop: punctul de intrare al fanului. Pagina se citește la fiecare cerere (clipurile lui se schimbă la fiecare aprobare). Nu are stare „încărcare” vizibilă (nimic nu apare până nu e gata).

#### 3.2.1 Fan intrat (cont de fan găsit de server)

Fila se alege din parametrul `?tab=`: `galerie` și `explorare` sunt cunoscute; orice altă valoare sau lipsa lui deschide „Creație”.

| # | Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Fila 1, „Creație” | „Creație” | „Create” | prima | clic: `/frontrow/studio` | n/a |
| 2 | Fila 2 | „Explorează” | „Explore” | a doua | clic: `/frontrow/studio?tab=explorare` | n/a |
| 3 | Fila 3 | „Galeria mea” (cu `· <n>` după ea când fanul are n ≥ 1 clipuri: „Galeria mea · 3”) | „My gallery” („My gallery · 3”) | a treia | clic: `/frontrow/studio?tab=galerie` | n/a |
| 4 | Fila „Creație”: cadrul | titlul cadrului: „Creație: aplicațiile de imagine, video și sunet” | „Create: the image, video and sound apps” | un cadru încorporat (iframe) cu clasa `fs-creatie-frame`, adresa descrisă în 5.14 | n/a | `fs-creatie` |
| 5 | Fila „Explorează”: grila | vezi 3.3 | vezi 3.3 | sub file | n/a | `fs-explore` |
| 6 | Fila „Explorează”: bara de jos | vezi 3.4 | vezi 3.4 | jos | n/a | n/a |
| 7 | Fila „Galeria mea”: galeria | vezi 3.5 | vezi 3.5 | sub file | n/a | `fs-gallery` sau `fs-gallery-empty` |

Parametrul `?unealta=<id>` din adresă deschide cadrul „Creație” direct pe unealta cu acel id (dacă id-ul e al unei unelte reale; vezi 5.14). Parametrul se citește numai în fila „Creație”.

Stări: **gol** (fără șabloane active: grila nu desenează nimic, iar bara de jos nu are bile; vezi 6.2), **eroare** (nu există pagină de eroare proprie: o cerere nereușită către magazie dă răspunsul general al aplicației, [02 Magazia de date](02-magazie-date.md)), **telefon** (grila pe două coloane, bara de jos fără bile), **fără drept** (vezi 3.2.2).

#### 3.2.2 Fără cont de fan

Pagina nu are file (lista de file e goală) și nici bară de jos. Titlul și subtitlul de afiș rămân. Sub ele, în locul filelor, apare „nota”:

- Dacă sesiunea e din echipa studioului (în practică proprietarul, pentru că poarta nu lasă organizatorul și marketingul aici): un paragraf (`data-testid="fs-team-note"`): „Asta văd fanii în Frontrow. Clipurile trimise de ei ajung la tine, la aprobare.” („This is what fans see in Frontrow. The clips they send come to you for approval.”) urmat de legătura „Deschide Studio fani” („Open the fan studio”) către `/consola/studio/fani`. Grila de șabloane de dedesubt trimite fiecare card la `/consola/studio/fani/<șablon>` (nu la pagina fanilor).
- Altfel (vizitator, client fără fan): o stare goală cu titlul „Intră în Frontrow ca să folosești studioul.” („Enter Frontrow to use the studio.”), subtitlul „Studioul e al fanilor: clipurile tale rămân legate de contul tău.” („The studio is for fans: your clips stay tied to your account.”) și butonul „Intră în Frontrow” („Enter Frontrow”) către `/frontrow`. Grila de dedesubt trimite cardurile la `/frontrow/studio/<șablon>`.

Grila (`data-testid="fs-explore"`) arată în ambele cazuri șabloanele active pentru fani.

### 3.3 Grila de șabloane (cardurile)

Prima fișă a listei este „cardul mare” (`data-hero`), celelalte sunt carduri înalte într-o grilă (cu cel puțin 17 rem pe card, câte pot încăpea). Atributul `data-count` al grilei = numărul de șabloane afișate. Dacă lista e goală, grila nu se desenează deloc.

| # | Element | Text RO | Text EN | Poziție și aspect | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Card (toată fișa este o legătură) | n/a | n/a | cardul mare: coloană dublă (text la stânga, clip 9:16 la dreapta, înălțimea clipului min(27 rem, 58 % din înălțimea ferestrei)), minim 30 rem înălțime, cu fundal estompat din afișul șablonului; celelalte: raport 4:3, înălțime maximă 26 rem; colțuri rotunjite mari | clic sau Enter: deschide `<bază>/<id șablon>` | `fs-template` cu `data-template` = id și `data-hero` pe cel mare |
| 2 | Clipul exemplu | n/a | n/a | video fără sunet, în buclă, `playsinline`, `preload` doar metadate, `poster` = afișul; pornit **numai în browser** și numai dacă utilizatorul nu a cerut mișcare redusă; fără clip (doar „Mesajul artistului”): se arată doar imaginea de afiș | n/a | n/a |
| 3 | Eticheta „Exemplu” | „Exemplu” | „Example” | colț stânga-sus, pilulă întunecată | n/a | n/a |
| 4 | Umbra de lectură | n/a | n/a | degrade de jos în sus peste clip (ascuns pe cardul mare pe ecran lat) | n/a | n/a |
| 5 | Titlul șablonului | vezi tabelul de mai jos | vezi tabelul de mai jos | în fontul de afiș, jos pe card | n/a | n/a |
| 6 | Subtitlul șablonului | vezi tabelul | vezi tabelul | sub titlu; ascuns pe telefon la cardurile mici | n/a | n/a |
| 7 | Îndemnul (doar pe cardul mare) | „Fă clipul” | „Make the clip” | pilulă în culoarea de brand | n/a | n/a |

Textele șabloanelor:

| Id | Titlu RO | Titlu EN | Subtitlu RO | Subtitlu EN |
|---|---|---|---|---|
| `montaj-ritm` | „Montaj pe ritm” | „Beat edit” | „Taie clipurile pe bătăile piesei.” | „Cuts the clips on the beats of the track.” |
| `clip-campanie` | „Clip pentru campanie” | „Campaign clip” | „Pornește de la materialele oficiale ale campaniei.” | „Starts from the campaign's official footage.” |
| `vertical` | „Vertical din orizontal” | „Horizontal to vertical” | „Un video lat devine vertical, pentru TikTok și Reels.” | „A wide video becomes vertical, for TikTok and Reels.” |
| `mesaj-artist` | „Mesajul artistului” | „The artist's message” | „Fața și vocea artistului, doar cu acordul lui. Doar pentru echipă.” | „The artist's face and voice, only with their consent. Team only.” |

Aspect: pe cardul focalizat de la tastatură apare un contur de 2 px; la trecerea cu mouse-ul sau la focalizare clipul se mărește ușor (1,035); la apăsare cardul se micșorează la 0,99; cu mișcare redusă nu există nicio animație. Pe telefon (sub 900 px): grila mică are două coloane, cardurile au raport 9:16, cardul mare are raport 4:5, clipul lui umple tot cardul (fără umbră), fundalul estompat dispare, textul stă jos cu 1 rem margine.

### 3.4 Bara de jos „Ce vrei să faci?” (doar în fila „Explorează”, la fan și la echipă)

| # | Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Formular de căutare (`role="search"`) | n/a | n/a | lipit jos, lățime maximă 50 rem, colțuri foarte rotunjite, 1 rem peste marginea de jos | Enter sau butonul: caută șablonul | n/a |
| 2 | Etichetă (doar pentru cititoare de ecran) | „Ce vrei să faci?” | „What do you want to make?” | legată de câmp | n/a | n/a |
| 3 | Câmp de text | substituent: „De exemplu: un montaj pe ritm” | „For example: a beat edit” | stânga | scrie liber; la trimitere se caută (5.10) | `fs-composer` (id `fs-composer-input`) |
| 4 | Bile (câte una pe șablon permis) | numele șablonului (tabelul 3.3) | numele șablonului | rândul al doilea, pot derula lateral; **ascunse pe telefon** | clic: deschide `<bază>/<id>` | n/a |
| 5 | Buton | „Deschide” | „Open” | dreapta | trimite formularul | n/a |
| 6 | Mesajul de ratare (`role="status"`, apare numai după o căutare fără potrivire; dispare la o potrivire) | „Nu am găsit un șablon pentru asta. Alege unul de mai jos.” | „No template for that yet. Pick one below.” | sub bară | n/a | n/a |

`<bază>` este `/frontrow/studio` pentru fan și `/consola/studio/fani` pentru echipă. Bara primește lista șabloanelor permise: la fan cele active; la echipă toate patru. La echipă, o potrivire cu „Mesajul artistului” duce la `/consola/studio/fani/mesaj-artist`, care apoi redirecționează (3.10).

### 3.5 Galeria fanului (fila „Galeria mea”)

Lista (`data-testid="fs-gallery"`, listă de elemente, grilă cu cel puțin 13,5 rem pe tilă) arată clipurile fanului, cele mai noi primele (FRS-26). Fiecare element (`fs-item`, cu `data-status` = starea):

| # | Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Media | clipul (video cu comenzi, fără sunet la pornire, `playsinline`, doar metadate încărcate) când fanul îl poate descărca (aprobat sau postat); altfel imaginea de afiș a șablonului | n/a | tilă 9:16 | redare cu comenzile browserului | n/a |
| 2 | Chip de stare | „Așteaptă aprobarea” / „Aprobat” / „Respins” / „Postat” | „Waiting for approval” / „Approved” / „Rejected” / „Posted” | colț stânga-sus pe media; tonuri: așteaptă = avertisment, aprobat = bine, respins = stacojiu, postat = culoarea brandului | n/a | `fs-status` (`data-status`) |
| 3 | Titlul șablonului | numele șablonului | numele șablonului | sub media, ingroșat | n/a | n/a |
| 4 | Eticheta de conținut automat (dacă `ai_label`) | „Conținut generat automat” | „Auto-generated content” | sub titlu, în litere mici de eticheta | n/a | n/a |
| 5 | Motivul (doar la „Respins” și doar dacă există) | „Motiv: <motivul>” | „Reason: <reason>” | sub etichetă | n/a | n/a |
| 6 | Butonul de descărcare (doar aprobat sau postat) | „Descarcă pentru postare” | „Download to post” | sub | clic: `GET /api/studio/download/<id>`, care redirecționează la fișier | `fs-download` |
| 7 | Formularul de postare (doar la „Aprobat”, nu la „Postat”) | vezi mai jos | vezi mai jos | sub | n/a | `fs-post-form` |

Formularul de postare (`fs-post-form`), de sus în jos:

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Codul fanului din campanie (dacă există): „Codul tău din campanie: <cod>” (codul ingroșat) | „Codul tău din campanie” | „Your campaign code” | n/a | `fs-code` |
| 2 | Câmp „Linkul postării” (obligatoriu) | substituent și etichetă „Linkul postării” | „Link of the post” | text liber | `fs-post-url` |
| 3 | Câmp „Contul pe care ai postat” (obligatoriu) | substituent și etichetă „Contul pe care ai postat” | „Account you posted on” | text liber | `fs-post-handle` |
| 4 | Buton „Am postat” (dezactivat cât durează cererea) | „Am postat” | „I posted it” | trimite; la reușită se reîncarcă pagina și clipul devine „Postat” | n/a |
| 5 | Eroarea (`role="alert"`) | mesajul serverului, verbatim (5.6) | același (serverul răspunde în română) | n/a | n/a |

Starea **gol**: `fs-gallery-empty` cu titlul „Nu ai încă niciun clip.” și subtitlul „Alege un șablon din Explorează și fă primul clip.” („You don't have a clip yet.” / „Pick a template in Explore and make your first clip.”). Clipul „Postat” își păstrează butonul de descărcare, nu mai are formular.

### 3.6 `/frontrow/studio/<șablon>` (spațiul de lucru al fanului)

Cereri care duc la **404** (pagina „nu există”): un id care nu e unul dintre cele patru; un șablon care nu e pentru fani (`mesaj-artist`); un șablon pe care organizatorul l-a oprit în setări. Verificarea are loc înaintea verificării fanului, deci și un vizitator primește 404 pe un șablon oprit.

**Fără fan** (vizitator, proprietar, client fără fan): pagină îngustă cu titlul șablonului și starea goală „Intră în Frontrow ca să folosești studioul.” / „Studioul e al fanilor: clipurile tale rămân legate de contul tău.” și butonul „Intră în Frontrow”.

**Cu fan**: pagina lată, fundal de scenă (clasă proprie), cu:

| # | Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Legătura de întoarcere | „Înapoi la studio” | „Back to the studio” | deasupra titlului | clic: `/frontrow/studio` | n/a |
| 2 | Titlul șablonului (în fontul de afiș, 2,2 până la 3,4 rem) | numele șablonului | numele șablonului | antet | n/a | n/a |
| 3 | Subtitlul | subtitlul din 3.3 | idem | sub titlu | n/a | n/a |
| 4 | Spațiul de lucru | n/a | n/a | grilă pe două coloane: panou 24 rem la stânga, monitor la dreapta (gol de 2 rem); pe telefon o coloană cu **monitorul primul** | n/a | `fs-workspace` cu `data-template` |

Parametrul `?demo=1` este citit numai pentru șablonul `vertical`: videoul lat de demo (`/studio/demo/orizontal.mp4`) este deja încărcat în motor (la fan nu pornește singur).

**Panoul** (stânga) de sus în jos:

| # | Element | Text RO | Text EN | Condiție | data-testid |
|---|---|---|---|---|---|
| 1 | Câte clipuri au rămas | „Îți mai rămân {n} clipuri azi.” (n = clipuri rămase, mereu la plural, inclusiv 1 și 0) | „You have {n} clips left today.” | doar la fan | `fs-left` |
| 2 | Motorul șablonului | vezi 3.7 sau 3.8 | vezi 3.7 sau 3.8 | după motorul șablonului | `fs-engine` (`data-engine` = `montage` sau `reframe`) |

**Monitorul** (dreapta), centrat, cu fundal radial întunecat:

| # | Element | Text RO | Text EN | Condiție și comportament | data-testid |
|---|---|---|---|---|---|
| 1 | Eticheta monitorului | „Clipul tău” dacă există un clip făcut; altfel „Exemplu” | „Your clip” / „Example” | colț stânga-sus, pilulă; monitorul însuși are testid-ul | `fs-monitor` (pe monitor) |
| 2 | Indicatorul „REC” | „REC” | „REC” | doar cât timp se face un clip; colț dreapta-sus, pilulă stacojie cu un punct care clipește (fără animație la mișcare redusă) | `fs-rec` |
| 3 | Videoul | clipul făcut (cu comenzi, `playsinline`) sau, dacă nu există, clipul exemplu al șablonului (fără sunet, în buclă, pornire automată, `aria-label` „Exemplu”); la șablon fără exemplu nu se desenează nimic | n/a | înălțime min(70 % din fereastră, 40 rem), raport 9:16, fundal întunecat; pe telefon min(58 %, 32 rem) | `fs-result` (doar clipul făcut) |
| 4 | Caseta de trimitere | vezi 3.6.1 | vezi 3.6.1 | apare după ce există un clip și până la trimitere | `fs-send-box` |
| 5 | Confirmarea | „Trimis. Clipul așteaptă aprobarea echipei.” și legătura „Înapoi la studio” către `/frontrow/studio` (`role="status"`) | „Sent. The clip is waiting for the team to approve it.” | după trimitere reușită; caseta de trimitere dispare | `fs-sent` |
| 6 | Eroarea (`role="alert"`) | mesajul, verbatim | n/a | orice eroare a panoului sau a trimiterii | n/a |

##### 3.6.1 Caseta de trimitere

| Situație | Ce se arată |
|---|---|
| Nicio campanie live | un rând: „Nicio campanie nu primește clipuri acum.” („No campaign takes clips right now.”) |
| O singură campanie | doar butonul |
| Mai multe campanii | o listă de alegere cu eticheta „Campania” („Campaign”), cu titlurile campaniilor; prima este aleasă |
| Fanul nu e înscris în campania aleasă și a apăsat „Trimite în campanie” | formularul de înscriere (`fs-join`), mai jos |
| Altfel | butonul mare „Trimite în campanie” (`fs-send`), care pe durata trimiterii arată „Se trimite…” și e dezactivat |

Formularul de înscriere (`fs-join`): titlul „Înscrie-te în campanie” („Join the campaign”); câmp numeric „Anul nașterii” (4 cifre cel mult, doar cifre acceptate; `fs-join-year`; EN „Year of birth”); bifa „Marchez postările drept conținut comercial, pentru că există premii.” (`fs-join-rule`; EN „I mark my posts as commercial content, because there are prizes.”); butonul „Înscrie-mă” (`fs-join-go`, dezactivat cât durează cererea; EN „Join”). Numele din clasament este numele Frontrow al fanului, nu se cere.

### 3.7 Motorul „Montaj” (șabloanele `montaj-ritm` și `clip-campanie`)

Rădăcina: `fs-engine` cu `data-engine="montage"`. De sus în jos:

| # | Element | Text RO | Text EN | Condiție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Materialele oficiale | „Materiale oficiale: <titlu 1> · <titlu 2> · ...” | „Official footage: <title 1> · <title 2> · ...” | doar la `clip-campanie` și doar când campania aleasă are materiale | n/a | `fs-materials` |
| 2 | Alegerea fișierelor proprii | buton „Adaugă pozele sau clipurile tale”, alături numele fișierelor alese sau „Niciun fișier ales” | „Add your photos or clips”, „No file chosen” | mereu; acceptă imagini și videoclipuri, mai multe odată | alege fișiere; primele 24 reușite înlocuiesc imaginile de demo | n/a |
| 3 | Alegerea muzicii | comutator „Muzica” cu „Sunet de demo” / „Piesa mea” (implicit demo) | „Music”: „Demo sound” / „My track” | doar la `montaj-ritm` | schimbă sursa | n/a |
| 4 | Fișierul piesei | buton „Alege piesa” (audio) și numele fișierului sau „Niciun fișier ales” | „Pick the track” | doar la `montaj-ritm` cu „Piesa mea” | alege și decodează piesa | n/a |
| 5 | Dreptul asupra piesei | bifă „Am dreptul să folosesc această piesă.” | „I have the right to use this track.” | doar la „Piesa mea” | trebuie bifată ca să poată porni randarea | n/a |
| 6 | Durata | comutator „Durata” cu „15 s” / „22 s” / „30 s” (implicit „22 s”) | „Length”: „15 s” / „22 s” / „30 s” | doar la `clip-campanie` | alege durata țintă | n/a |
| 7 | Textul de pe ecran | etichetă „Text pe ecran”, substituent „Opțional, un rând scurt”, maxim 60 de caractere | „On-screen text”, „Optional, one short line” | mereu | text liber | n/a |
| 8 | Butonul de randare, lipit jos în panou (pe telefon) | „Fă clipul”; în timpul randării „Se face clipul… {pct}%” (pct = progresul întreg 0 până la 100) | „Make the clip”, „Making the clip… {pct}%” | dezactivat până când: browserul poate codifica, au rămas clipuri azi, piesa e analizată, există cel puțin o imagine, piesa e demo sau dreptul e bifat, și nu se randează | randează | `fs-render` |
| 9 | Nota motorului (`role="status"`) | vezi 5.12 | vezi 5.12 | când starea nu e „gata” | n/a | `fs-engine-notice` (`data-state`) |
| 10 | Eroarea (`role="alert"`) | mesajul | mesajul | la eșec | n/a | n/a |

Mesaje de eroare ale motorului: piesa proprie care nu se citește: „Piesa nu poate fi citită. Încearcă alt fișier.” („The track can't be read. Try another file.”); un fișier propriu care nu se citește: „Fișierul {name} nu poate fi citit.” („The file {name} can't be read.”), cu numele fișierului, iar restul fișierelor se încearcă mai departe; randare eșuată fără mesaj: „Clipul nu a ieșit. Încearcă din nou.” („The clip didn't come out. Try again.”); un plan de montaj refuzat de motorul din [31](31-jackpot-ugc.md): mesajul lui.

Marcajul de pe clip (desenat de motor în colțul clipului): „conținut generat automat” (EN „automatically generated content”) când fanul și-a pus propriile poze sau propria piesă; „conținut generat automat · material de demo” (EN „automatically generated content · demo material”) altfel. Imaginile de demo poartă inscripția „material de demo” („demo material”); la `clip-campanie` inscripția este titlul primului material oficial al campaniei, dacă există. Piesa de demo se numește „Sunet de demo” („Demo sound”).

### 3.8 Motorul „Vertical” (șablonul `vertical`)

Rădăcina: `fs-engine` cu `data-engine="reframe"`.

| # | Element | Text RO | Text EN | Condiție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Alegerea videoului lat | buton „Alege un video lat”, alături numele fișierului sau „Niciun fișier ales”; acceptă orice video | „Pick a wide video”, „No file chosen” | mereu | alege fișierul sursă (se eliberează cel precedent) | `fs-video-input` (pe câmpul de fișier) |
| 2 | Videoul sursă | n/a | n/a | după ce există o sursă; mic (8 rem lățime, 16:9), ascuns pentru cititoare de ecran, fără sunet | rămâne pe ecran, pentru că un browser poate opri un video fără sunet pe care nu-l vede | n/a |
| 3 | Previzualizarea 9:16 | n/a | n/a | un canvas de 720 pe 1280 de pixeli, afișat cu lățimea cel mult 15 rem, centrat; se redesenează la fiecare cadru și la mutarea cursorului | n/a | `fs-reframe-preview` |
| 4 | Cursorul „Ce rămâne în cadru” | „Ce rămâne în cadru” | „What stays in the frame” | un glisor 0 până la 1, pas 0,01, valoare implicită 0,5 | mută centrul ferestrei peste cadrul lat | `fs-focus` |
| 5 | Butonul | „Fă clipul” / „Se face clipul… {pct}%” | „Make the clip” / „Making the clip… {pct}%” | dezactivat până când există o sursă, browserul poate înregistra, au rămas clipuri azi și nu se înregistrează | începe înregistrarea | `fs-render` |
| 6 | Nota motorului | vezi 5.12 | vezi 5.12 | când starea nu e „gata” | n/a | `fs-engine-notice` |
| 7 | Eroarea | mesajul sau „Clipul nu a ieșit. Încearcă din nou.” | „The clip didn't come out. Try again.” | la eșec | n/a | n/a |

### 3.9 `/consola/studio/fani` (echipa)

Scop: coada de aprobare, galeria tuturor clipurilor, setările și cadrul „Creație” pentru echipă. Pagina nu are stare „încărcare” vizibilă. **404** pentru cine nu e din echipa studioului și nu e un post de departament cu galerie (de exemplu un post dispărut din structură).

Filele (`?tab=`): `creatie` (implicită), `explorare`, `galerie`, `aprobare`, `setari`. Orice altă valoare, sau `setari` fără drept, deschide „Creație”.

| # | Fila | Text RO | Text EN | Adresă | Cine o vede |
|---|---|---|---|---|---|
| 1 | Creație | „Creație” | „Create” | `/consola/studio/fani` | echipa studioului, post de departament |
| 2 | Explorează | „Explorează” | „Explore” | `?tab=explorare` | echipa studioului |
| 3 | Toate clipurile | „Toate clipurile” | „All clips” | `?tab=galerie` | echipa studioului |
| 4 | De aprobat | „De aprobat · <n>” (n = clipuri în așteptare, mereu afișat, chiar „De aprobat · 0”) | „To approve · <n>” | `?tab=aprobare` | echipa studioului |
| 5 | Setări | „Setări” | „Settings” | `?tab=setari` | proprietar, organizator |
| 6 | Montaj și clipurile artiștilor | „Montaj și clipurile artiștilor” | „Montage and the artists' clips” | `/consola/studio` | proprietar, organizator și post de departament, **nu și marketing**; nu e o filă a paginii, ci o legătură la [29](29-studio-artisti.md) |

Ordinea este cea din tabel. Fila curentă are `aria-current="page"`.

**Fila „Creație”**: cadrul `fs-creatie` (3.1, starea „aplicație”), cu adresa din 5.14, în modul de echipă și cu uneltele de schimbat fața sau corpul doar dacă privitorul le are (proprietar, organizator, marketing da; post de departament nu).

**Fila „Explorează”**: grila cu toate cele patru șabloane (cardurile trimit la `/consola/studio/fani/<șablon>`; cardul „Mesajul artistului” trimite organizatorul și proprietarul direct la `/consola/mesaj-artist`, iar marketingul tot la `/consola/studio/fani/mesaj-artist`), bara de jos din 3.4.

**Fila „Toate clipurile”**: aceeași listă ca la fan, dar în varianta de echipă: titlul de gol este „Niciun fan nu a trimis încă un clip.” cu subtitlul „Clipurile trimise apar aici și în De aprobat.” („No fan has sent a clip yet.” / „Sent clips show here and in To approve.”). Fiecare element arată și numele („cine”): numele din clasament al fanului în campanie, altfel id-ul fanului. Butonul de descărcare apare mereu și se numește „Descarcă” („Download”). Mediile arată doar afișul șablonului (fără video). Elementele „Așteaptă aprobarea” au și controalele de decizie.

**Fila „De aprobat”**: doar clipurile „așteaptă”, cu video redat (sursa videoului este adresa de descărcare) și controalele de decizie. Gol: „Nimic de aprobat acum.” / „Clipurile trimise de fani apar aici.” („Nothing to approve right now.” / „Clips sent by fans show here.”).

Controalele de decizie (`fs-decide`) sub fiecare clip în așteptare:

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Buton principal | „Aprobă” | „Approve” | aprobă; la reușită se reîncarcă lista | `fs-approve` |
| 2 | Câmp de text | substituent și etichetă „Motivul, dacă respingi” | „The reason, if you reject” | motiv liber (se taie la 300 de caractere) | `fs-reason` |
| 3 | Buton secundar | „Respinge” | „Reject” | respinge cu motivul din câmp | `fs-reject` |
| 4 | Eroarea (`role="alert"`) | mesajul serverului, de exemplu „Scrie de ce respingi clipul, ca fanul să știe ce să schimbe.” | n/a | n/a | n/a |

Cât durează cererea, butoanele sunt dezactivate.

**Fila „Setări”** (doar proprietar și organizator): formularul `fs-settings` și panoul de invitație:

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Câmp numeric „Clipuri pe zi pentru fiecare fan” | „Clipuri pe zi pentru fiecare fan” | „Clips per day for each fan” | doar cifre, cel mult 3; valoarea inițială: setarea curentă | `fs-set-quota` |
| 2 | Grup „Șabloanele pe care le văd fanii” cu trei bife: „Montaj pe ritm”, „Clip pentru campanie”, „Vertical din orizontal” | „Șabloanele pe care le văd fanii” | „Templates fans see” | bifat = activ | n/a |
| 3 | Buton „Salvează” (dezactivat cât durează cererea) | „Salvează” | „Save” | salvează (5.8) | n/a |
| 4 | Nota de rezultat (`role="status"`) | „Salvat.” sau mesajul de eroare al serverului | „Saved.” | n/a | n/a |
| 5 | Panoul „Invită echipa de marketing” (`fs-invite`) | titlu „Invită echipa de marketing”; text „Trimite linkul doar oamenilor din echipă. Expiră și se schimbă cu „Coduri noi” din pagina QR.” și sub el calea de intrare `/intra/<jeton>` (cod marketing, valabil 6 ore) | „Invite the marketing team”; „Send the link only to people on the team. It expires and changes with "New codes" on the QR page.” | doar dacă serverul are secret de sesiune; altfel panoul nu apare | `fs-invite` |

După salvare reușită, pagina se reîncarcă.

**Modul „post de departament”**: un post (rolul „post”) care nu e din echipa studioului, are un post real în structură, are mod de echipă și galerie (5.14), vede **numai** fila „Creație” a paginii, oricare ar fi parametrul `?tab=` (de exemplu la `?tab=aprobare` tot „Creație” se deschide). Lista de file a unui astfel de post are două elemente: „Creație” (fila curentă) și legătura „Montaj și clipurile artiștilor” către `/consola/studio` ([29](29-studio-artisti.md); acolo pagina hotărăște ce vede fiecare post). Cadrul „Creație” poartă modul de echipă, dar fără dreptul la uneltele care pun fața sau corpul unei persoane pe alta. Galeria lui, accesul la placa video și cererile de pornire sunt în [30 Creație](30-creatie.md).

### 3.10 `/consola/studio/fani/<șablon>` (echipa)

**404** pentru cine nu e din echipa studioului și pentru un id necunoscut. Pentru `mesaj-artist`: proprietarul și organizatorul sunt redirecționați la `/consola/mesaj-artist`; marketingul vede titlul „Mesajul artistului” și starea goală „Îl deschide organizatorul: acordul artistului și aprobarea rămân la el.” („The organiser opens it: the artist's consent and the approval stay with them.”) cu legătura „Înapoi la studio” către `/consola/studio/fani?tab=explorare`.

Pentru celelalte trei șabloane (chiar și cele oprite pentru fani): antetul cu legătura „Înapoi la studio” (către `/consola/studio/fani?tab=explorare`), titlul și subtitlul șablonului, apoi spațiul de lucru în modul „echipă”: **fără** linia „Îți mai rămân...”, fără limită (motorul primește mereu „a rămas un clip”), fără campanie, fără caseta de trimitere; după ce clipul e gata apare, sub video, butonul mare „Descarcă” (`fs-team-download`) care salvează fișierul local cu numele `<id șablon>.mp4` sau `<id șablon>.webm`. `?demo=1` (doar la `vertical`): motorul încarcă videoul de demo și **pornește singur** randarea la 400 ms după ce videoul e încărcat și browserul poate înregistra (o singură dată); fără sunet, ca să nu fie nevoie de un gest în Chrome.

### 3.11 Ce nu are acest modul pe ecran

Nu există: o pagină de listare a schițelor, un contor de vizionări al clipului din studio (vizionările se văd în [32 Campanii](32-campanii-clipuri.md)), o filă de statistici, notificări către fan, un buton „Fă altul” după trimitere (textul „Fă altul” există în dicționar, dar nu e folosit), comentarii.

## 4. Date

Datele studioului stau într-o singură colecție, `fan_studio`, cu trei feluri de rânduri, în documentul unic al magaziei ([02 Magazia de date](02-magazie-date.md), colecția 77; [../04-date.md](../04-date.md) pentru convențiile generale). Fișierele video nu sunt în magazie: ele stau într-o stocare de fișiere (4.5), iar magazia ține doar cheia lor. Colecția nu are semănare: pe date proaspete este goală, iar setările se citesc cu valorile implicite (4.1.3).

### 4.1 Colecția `fan_studio`

Fiecare rând are un `kind` (`sub`, `quota` sau `settings`) și o valoare. Cheile: `sub:<id trimitere>`, `quota:<id fan>:<zi>`, `settings`.

#### 4.1.1 Trimiterea (`sub`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `st-<n>-<primele 12 caractere din request_id>`, unde n = numărul tuturor trimiterilor existente + 1 în clipa creării | `st-1-r1` |
| `fan_id` | text | da | fanul Frontrow (nu participantul din campanie, care are prefixul `fr:`) | `f-1` |
| `campaign_id` | text | da | campania în care e trimis | `campaign:beach-please-2027-clipuri` |
| `template_id` | text | da | unul dintre `montaj-ritm`, `clip-campanie`, `vertical` (niciodată `mesaj-artist`) | `vertical` |
| `blob_key` | text | da | cheia fișierului în stocare, făcută doar de server (FRS-12) | `campaign_beach-please-2027-clipuri/f-1/r1.mp4` |
| `bytes` | număr întreg | da | mărimea fișierului, între 1 și 41 943 040 | 5000000 |
| `seconds` | număr | da | durata, mai mare ca 0 și cel mult 60 | 20 |
| `mime` | text | da | `video/mp4` sau `video/webm` | `video/mp4` |
| `ai_label` | adevărat/fals | da | adevărat dacă șablonul trece prin motorul de montaj automat (`montaj-ritm`, `clip-campanie`), fals la `vertical` | adevărat |
| `status` | text | da | `asteapta`, `aprobat`, `respins`, `postat` | `asteapta` |
| `reason` | text | nu | motivul respingerii, cel mult 300 de caractere, doar la `respins` | „Sunetul e prea încet” |
| `reviewed_by` | text | nu | cine a decis: `proprietar`, `organizator` sau `marketing` | `marketing` |
| `reviewed_at` | moment ISO | nu | când s-a decis | `2026-12-05T12:00:00.000Z` |
| `post_url` | text | nu | linkul postării, tăiat de spații, doar la `postat` | `https://www.tiktok.com/@ioana.fan/video/7300000000000000001` |
| `clip_id` | text | nu | clipul de campanie creat din link ([32](32-campanii-clipuri.md)), doar la `postat` | un id de clip |
| `created_at` | moment ISO | da | când a fost înregistrată trimiterea | `2026-12-05T12:00:00.000Z` |
| `request_id` | text | da | cheia de idempotență a clientului, 1 până la 64 de caractere dintre litere, cifre, liniuță jos și liniuță | `r1` |
| `file_removed` | adevărat | nu | pus (doar adevărat) după ce fișierul a fost șters (FRS-31); înregistrarea rămâne | adevărat |

#### 4.1.2 Numărătoarea zilnică (`quota`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `fan_id` | text | da | fanul | `f-1` |
| `day` | text `aaaa-ll-zz` | da | ziua calendaristică în București | `2026-12-05` |
| `count` | număr întreg | da | câte randări au fost numărate azi (crește cu 1 la fiecare) | 3 |

#### 4.1.3 Setările (`settings`, un singur rând)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `daily_quota` | număr întreg 0 până la 500 | da | clipuri pe zi pentru fiecare fan | 20 |
| `fan_templates` | listă de id-uri de șablon, fără repetiții, doar șabloane pentru fani | da | șabloanele pe care le văd fanii | `montaj-ritm`, `clip-campanie`, `vertical` |

Valorile implicite, când rândul lipsește: `daily_quota` 20 și toate cele trei șabloane de fani, în ordinea `montaj-ritm`, `clip-campanie`, `vertical`.

### 4.2 Șabloanele (constante ale aplicației, nu date din magazie)

| Id | Public | Motor | Exemplu (clip) | Afiș | Eticheta „generat automat” | Cere model de artist | Câmpuri în spațiul de lucru |
|---|---|---|---|---|---|---|---|
| `montaj-ritm` | fan | montaj | `/studio/exemple/montaj-ritm.mp4` | `/studio/exemple/montaj-ritm.jpg` | da | nu | materiale (pozele fanului), piesa, text |
| `clip-campanie` | fan | montaj | `/studio/exemple/clip-campanie.mp4` | `/studio/exemple/clip-campanie.jpg` | da | nu | materiale, text, durata |
| `vertical` | fan | vertical (decupare) | `/studio/exemple/vertical.mp4` | `/studio/exemple/vertical.jpg` | nu | nu | materialul (un video lat) |
| `mesaj-artist` | echipă | mesaj-artist | niciunul (doar afișul, fără față reală) | `/studio/exemple/mesaj-artist.jpg` | da | da | text |

Ordinea fixă a listei: `montaj-ritm`, `clip-campanie`, `vertical`, `mesaj-artist`. Ea hotărăște ce card e „mare” (primul din listă) și ordinea bilelor.

### 4.3 Entități citite sau scrise din alte module

| Entitate | Colecție | Modul | Ce folosește studioul |
|---|---|---|---|
| Fanul Frontrow și legătura cu e-mailul de cumpărător | `frontrow` (rânduri `fan:<id>`, `binding:...`), `fans` | [26](26-frontrow-nucleu.md) | numele fanului (pentru înscriere), găsirea fanului din sesiune |
| Campania de clipuri | `campaigns` | [32](32-campanii-clipuri.md) | `id`, `title`, `status` (`live`), regulile cu `ends_at` și `min_age`, materialele oficiale (id, titlu, link) |
| Participantul | `participants`, cheie `<id campanie>\|fr:<id fan>` | [32](32-campanii-clipuri.md) | dacă fanul e înscris; numele din clasament și codul personal; se scrie la înscrierea din studio |
| Contul conectat | `accounts` | [32](32-campanii-clipuri.md) | se scrie la postare (contul fanului, fără verificare externă în simulare) |
| Clipul de campanie | `clips` | [32](32-campanii-clipuri.md) | se scrie la postare |
| Postul și departamentul | `posts`, `departments` | [06](06-structura-decizii.md), [13](13-departamente-echipa.md) | numai pentru modul „post” (cine are galerie, cine e șef) |
| Jurnalul de evenimente | jurnalul | [02](02-magazie-date.md), [11](11-mesaje-jurnal.md) | trei tipuri scrise (4.7) |

### 4.4 Forma cererilor și a răspunsurilor API

Toate răspunsurile poartă antetul `Cache-Control: no-store`. Numele câmpurilor sunt ale noastre și trebuie să fie aceleași în client și în server.

| Rută | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/api/studio/upload` | POST | corp JSON: `campaign_id`, `template_id`, `bytes`, `seconds`, `mime`, `request_id` | prima fază: `key` și `upload` (`url`, `method` = `PUT`, `headers` cu `content-type`) sau `upload` nul; a doua fază (`?done=1`): `submission` (înregistrarea 4.1.1) | 200, 400, 401, 403, 409, 422 |
| `/api/studio/download/<id>` | GET | id-ul trimiterii în cale | redirecționare 302 spre o adresă semnată a fișierului | 302, 401, 403 |
| `/api/studio/blob/<cheie>` | PUT, GET | adresa semnată (`e` și `t` în adresă) și corpul fișierului la PUT | `{ ok: adevărat }` la PUT; fișierul ca descărcare la GET | 200, 403, 404, 413, 415 |
| `/api/cron/clipuri` | GET | `Authorization: Bearer <CRON_SECRET>` | contoare, între care `studio_files_removed` | 200, 401, 503 |

Erorile cu cod au forma `{ code, message }` (cu 400, 409 sau 422); erorile de acces au forma `{ error }` (401, 403, 404, 413, 415). Operațiile fanului din pagină (înscrierea, numărarea randării, postarea) și ale echipei (decizia, setările) sunt operații de server apelate din pagini, descrise în 5.6, 5.7 și 5.8; ele răspund `{ ok: adevărat }` (și, la numărare, `left` = clipuri rămase) sau `{ ok: fals, code, message }`.

### 4.5 Fișierele

| Mediu | Bucket / loc | Acces | Limite |
|---|---|---|---|
| Online (Supabase Storage) | bucket `studio`, privat, creat la prima urcare | adrese semnate de scurtă durată; cheia de serviciu nu pleacă niciodată din server | 40 MB (41 943 040 de octeți) pe fișier, doar `video/mp4` și `video/webm`, impuse și de bucket |
| Local, în teste, cu `SCENA_PERSIST=0` sau fără chei | memoria procesului, servită de `/api/studio/blob/<cheie>` cu adresă semnată HMAC | adrese semnate de aplicație | aceleași limite, verificate în rută |

Cheia unui fișier: `<campanie curățată>/<fan curățat>/<request_id curățat>.<mp4 sau webm>`, unde „curățat” înseamnă că orice caracter care nu e literă, cifră, liniuță jos sau liniuță devine liniuță jos (de exemplu `campaign:beach-please-2027-clipuri` devine `campaign_beach-please-2027-clipuri`).

### 4.6 Datele demo exacte

Studioul nu are date semănate. Ce îi trebuie sunt datele din [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) și valorile de mai jos pe care testele se sprijină.

#### 4.6.1 Campania demo ([32](32-campanii-clipuri.md))

| Câmp | Valoare |
|---|---|
| `id` | `campaign:beach-please-2027-clipuri` |
| `title` | „Beach, Please! 2027 · Clipuri” |
| `status` | `live` |
| Începe / se încheie | `2026-11-15` / `2027-07-06` (sfârșitul zilei, 23:59:59 UTC, la calculul ștergerii) |
| Vârsta minimă | 18 ani |
| Platforme | YouTube, TikTok, Instagram |
| Hashtaguri | `BeachPlease2027`, `ScenaDemo` |
| Materiale oficiale (3) | „Interviu cu artistul de închidere (exemplu)” (`https://example.test/materiale/interviu-1`), „Momentul de pe scena principală (exemplu)” (`https://example.test/materiale/scena-principala`), „Culise din ziua de montaj (exemplu)” (`https://example.test/materiale/montaj`) |

#### 4.6.2 Fanii Frontrow din datele demo ([04](04-start-reset.md), secțiunea 4.15)

| Id | Nume | Observație |
|---|---|---|
| `f-1` | „Corina D.” | legat de e-mailul demo `ioana.vasilescu@example.test` |
| `f-2` | „Mihnea T.” | nelegat |
| `f-3` | „Sasha P.” | legat de e-mailul demo `matei.dragan@example.test`; fanul din scenariul de browser; nu e participant la începutul scenariului |
| `f-4` | „Ilinca R.” | folosit la realizarea clipurilor exemplu |
| `f-5` | „Radu M.” | nelegat |

#### 4.6.3 Valorile pe care le folosesc testele

| Ce | Valoare |
|---|---|
| Ceasul testelor de domeniu | `2026-12-05T12:00:00Z` (ora Bucureștiului: 14:00, ora de iarnă UTC+2) |
| Participanți puși de teste în campanie | `fr:f-1` cu numele „Ioana” și codul `IOANA42` (unele teste folosesc codul `IO1`); `fr:f-2` cu numele „Matei” și codul `MATEI7`; în fiecare caz `accepts_label_rule` adevărat |
| Cereri de trimitere | `request_id` `r1`, `r2`, `a`, `b`, `c`, `x`, `again`, `big`; fișier de 5 000 000 de octeți și 20 s la testele de domeniu, de 1000 de octeți și 10 s la testele de rută, de 10 octeți și 5 s la testele de vizualizare |
| Link de postare de test | `https://www.tiktok.com/@ioana.fan/video/7300000000000000001`, cont `@ioana.fan` (platforma TikTok) |
| Link de postare din scenariul de browser | `https://www.tiktok.com/@sasha.fan/video/7300000000000000042`, cont `@sasha.fan`; anul nașterii 1999 |
| Ștergere | campania se încheie la `2027-07-06`; la `2027-08-04T12:00:00Z` nimic nu e expirat; la `2027-08-06T12:00:00Z` fișierul e expirat; la `2027-07-10` nimic nu se șterge, la `2027-08-10` se șterge un fișier |
| Ziua limitei | la `2026-12-05T21:59:00Z` e încă 5 decembrie în București, la `2026-12-05T22:01:00Z` e 6 decembrie |
| Afișe și exemple | fiecare afiș există ca imagine; fiecare clip exemplu are sub 2 MB |
| Fereastra de decupare | surse de 1920 pe 1080, 1080 pe 1920 și 900 pe 2000 (5.11.3) |
| Posturi ale scenariului de browser | postul `F2` („Producător executiv”, șeful departamentului „02 · Producție executivă”, [04](04-start-reset.md)); rolul marketing cu subiectul `-`; sesiunea fanului `f-3` |

#### 4.6.4 Fișierele din `public` pe care le cer testele

| Fișier | Conținut | Specificație |
|---|---|---|
| `/studio/exemple/montaj-ritm.mp4` | clip exemplu făcut de motorul nostru din clipuri de lumini de scenă desenate de noi | 720 pe 1280, 22 s, sub 2 MB |
| `/studio/exemple/clip-campanie.mp4` | idem | 720 pe 1280, 22 s, sub 2 MB |
| `/studio/exemple/vertical.mp4` | idem, din videoul lat de demo | 720 pe 1280, 6,1 s, sub 2 MB |
| `/studio/exemple/montaj-ritm.jpg`, `clip-campanie.jpg`, `vertical.jpg` | un cadru din fiecare exemplu | 720 pe 1280 |
| `/studio/exemple/mesaj-artist.jpg` | imagine abstractă, fără față reală | 540 pe 960 |
| `/studio/demo/orizontal.mp4` | videoul lat de demo, cu sunet, făcut de noi | 1280 pe 720, 6 s, cu pistă audio |

Aceste fișiere se fac din nou la construire (nu se copiază din depozitul vechi): clipurile exemplu se obțin rulând motoarele studioului pe clipuri desenate de noi, fără persoane reale.

### 4.7 Forma înregistrărilor scrise

#### 4.7.1 Jurnalul de evenimente ([02](02-magazie-date.md), secțiunea 4.5)

| Tip | Când | `actor` | `subject` | `data` | `synthetic` |
|---|---|---|---|---|---|
| `studio.submitted` | o trimitere nouă a fost înregistrată (nu și la repetarea aceleiași cereri) | id-ul fanului (`f-1`) | id-ul trimiterii | `campaign` (id campanie), `template` (id șablon) | adevărat |
| `studio.approved` | aprobare | `proprietar`, `organizator` sau `marketing` | id-ul trimiterii | obiect gol | adevărat |
| `studio.rejected` | respingere | la fel | id-ul trimiterii | obiect gol (motivul stă în trimitere, nu în jurnal) | adevărat |

#### 4.7.2 Participantul scris la înscrierea din studio

Câmpurile din [32](32-campanii-clipuri.md): `campaign_id`, `fan_id` = `fr:<id fan Frontrow>`, `display_name` (numele Frontrow al fanului, tăiat de spații și la 40 de caractere), `code` (codul personal; același cu cuponul fanului, dacă are unul), `joined_at`, `accepts_label_rule` adevărat. Jurnalul primește `campaign.joined`.

#### 4.7.3 Contul și clipul scrise la postare

Contul: `id` = `<platformă>:<id extern>`, `fan_id` = `fr:<id fan>`, `handle`, platforma luată din link. Clipul: `campaign_id`, `account_id`, `url` = linkul tăiat de spații. Jurnalul primește `account.connected` (dacă contul e nou) și `clip.registered`. Detaliile sunt în [32](32-campanii-clipuri.md).

## 5. Reguli

### 5.1 Reguli numerotate

**FRS-01.** **Patru șabloane fixe.** Există exact patru șabloane, cu id-urile `montaj-ritm`, `clip-campanie`, `vertical`, `mesaj-artist`, în această ordine (4.2). Lista nu se schimbă din interfață. Un id necunoscut nu este un șablon.

**FRS-02.** **Cine vede ce șabloane.** Fanul vede, în ordinea din FRS-01, doar șabloanele care sunt pentru fani **și** sunt bifate în setări. Echipa studioului vede toate patru, indiferent de setări. „Mesajul artistului” nu ajunge niciodată la fan, chiar dacă cineva îl pune în lista de șabloane activate (lista cerută pentru fani îl taie).

**FRS-03.** **Eticheta de conținut automat.** `ai_label` al unei trimiteri este valoarea șablonului: adevărat la `montaj-ritm` și `clip-campanie`, fals la `vertical`. Doar `mesaj-artist` cere un model de artist gata; celelalte nu cer.

**FRS-04.** **Fanul real, găsit de server.** Orice operație a fanului (numărarea randării, înscrierea, postarea, trimiterea) rulează ca fanul sesiunii, găsit de server din cookie-ul de rol: subiectul sesiunii care numește un fan, sau e-mailul de cumpărător legat de un fan. Nimic din ce trimite browserul nu numește fanul. Fără fan: „Intră mai întâi în Frontrow.” (cod `NOT_FAN`) la operațiile din pagină, 403 „Doar un fan din Frontrow poate trimite clipuri.” la trimitere. Sesiunea proprietarului (parola) nu e un fan.

**FRS-05.** **Echipa studioului.** Sunt proprietarul (se înregistrează ca „proprietar”), organizatorul (rolul „organizator”) și marketingul (rolul „marketing”). Orice alt rol sau lipsa sesiunii nu e echipă. Operația de aprobare întoarce „Rolul tău nu poate face asta.” (cod `NOT_ALLOWED`) oricui nu e echipă.

**FRS-06.** **Setările.** Pot fi schimbate doar de proprietar și organizator; marketingul primește `NOT_ALLOWED`. Limita zilnică trebuie să fie un număr întreg între 0 și 500, altfel „Limita zilnică e un număr între 0 și 500.” (cod `BAD_QUOTA`). Lista de șabloane se curăță de repetiții și trebuie să conțină doar șabloane pentru fani, altfel „Fanii pot primi doar șabloanele pentru fani.” (cod `TEMPLATE_NOT_ALLOWED`). O listă goală este permisă (fanii nu mai văd niciun șablon). Valorile implicite: 20 și cele trei șabloane de fani.

**FRS-07.** **Ziua limitei.** Ziua este ziua calendaristică în fusul orar `Europe/Bucharest`, în forma `aaaa-ll-zz`; limita se reface la miezul nopții de acolo (ora de iarnă UTC+2, ora de vară UTC+3). Fiecare fan are numărătoarea lui pe zi.

**FRS-08.** **Numărarea unei randări.** Înaintea fiecărei randări a fanului (în orice șablon pentru fani) pagina cere serverului să numere un clip. Serverul răspunde „Șablonul acesta nu e pentru fani.” (`TEMPLATE_NOT_ALLOWED`) pentru un șablon care nu e pentru fani și „Ai folosit toate clipurile de azi. Revino mâine.” (`QUOTA_EXHAUSTED`) când nu mai rămâne niciun clip; altfel crește numărătoarea cu 1 și întoarce clipurile rămase (limita minus numărătoarea, cel puțin 0). Dacă numărarea e refuzată, randarea nu pornește și mesajul apare în panou. Clipul se numără **la începutul randării**, nu la trimitere: o randare care eșuează sau un clip netrimis nu înapoiază clipul. Un șablon oprit de organizator nu oprește numărarea (el se verifică la urcare, FRS-13).

**FRS-09.** **Echipa nu are limită.** În spațiul de lucru al echipei nu se numără nimic și motorul primește mereu „a rămas un clip”.

**FRS-10.** **Limitele fișierului.** Tipul trebuie să fie exact `video/mp4` sau `video/webm`; mărimea un număr finit mai mare ca 0 și cel mult 41 943 040 de octeți (40 MiB); durata un număr finit mai mare ca 0 și cel mult 60 de secunde (60 se primește, 60,5 nu).

**FRS-11.** **Ordinea verificărilor fișierului și mesajele.** Se verifică în această ordine și se oprește la prima: tipul → „Clipul trebuie să fie MP4 sau WebM.” (`BAD_TYPE`); mărimea nulă sau nenumerică → „Clipul a ieșit gol. Fă-l din nou.” (`EMPTY`); mărimea peste limită → „Clipul trece de 40 MB. Fă-l mai scurt.” (`TOO_BIG`); durata nulă, nenumerică sau peste limită → „Clipul trece de 60 de secunde.” (`TOO_LONG`). Aceleași verificări rulează la cererea adresei de urcare și la înregistrarea trimiterii.

**FRS-12.** **Cheia fișierului o face serverul.** Cheia este `<campanie>/<fan>/<request_id>.<mp4|webm>` cu părțile curățate (4.5), calculată de server din fanul sesiunii, campania, `request_id` și tip; clientul nu o alege. O trimitere a cărei cheie nu coincide cu cea calculată este refuzată „Trimiterea nu e validă.” (`BAD_INPUT`), la fel ca un `request_id` care nu are 1 până la 64 de caractere dintre litere, cifre, liniuță jos și liniuță.

**FRS-13.** **Trimiterea în doi pași.** Pasul 1 (`POST /api/studio/upload`): serverul verifică accesul, fișierul (FRS-10, FRS-11), șablonul (pentru fani), că șablonul e încă activ în setări („Organizatorul a oprit acest șablon.”, `TEMPLATE_NOT_ALLOWED`), că campania e `live` și că fanul e înscris (5.3), apoi întoarce cheia și o adresă semnată de urcare; dacă fișierul cu acea cheie există deja, întoarce adresa nulă (nu cere o a doua urcare spre aceeași cheie). Browserul urcă fișierul direct în stocare cu `PUT`. Pasul 2 (același corp, cu `?done=1`): serverul citește fișierul real din stocare și abia apoi înregistrează trimiterea.

**FRS-14.** **Fișierul real contează, nu ce spune browserul.** La pasul 2, mărimea și tipul fișierului venit trebuie să fie exact cele declarate (tipul se compară fără parametrii de după punct și virgulă) și mărimea cel mult 40 MiB; altfel fișierul se șterge și răspunsul este 422 „Fișierul primit nu e cel trimis. Fă clipul din nou.” (`FILE_MISMATCH`). Dacă fișierul nu a ajuns încă în stocare, răspunsul este 409 „Clipul nu a ajuns încă. Încearcă din nou.” (`NOT_UPLOADED`).

**FRS-15.** **Repetarea aceleiași trimiteri.** Dacă există deja o trimitere a aceluiași fan cu același `request_id`, înregistrarea veche se întoarce neschimbată (fără a doua înregistrare, fără jurnal); această verificare se face **înaintea** oricărei alte verificări a înregistrării. Pagina folosește același `request_id` la reîncercarea aceluiași clip și generează unul nou după fiecare clip făcut.

**FRS-16.** **Id-ul trimiterii.** `st-<n>-<primele 12 caractere din request_id>` cu n = numărul tuturor trimiterilor din colecție + 1. Trimiterea începe cu starea `asteapta`, `created_at` = momentul cererii, fără `reason`, `reviewed_by`, `reviewed_at`, `post_url`, `clip_id`.

**FRS-17.** **Cine poate trimite și unde.** Doar în campanii `live` („Campania nu primește clipuri acum.”, `CAMPAIGN_NOT_LIVE`) și doar fanul înscris în ea („Înscrie-te mai întâi în campanie.”, `NOT_PARTICIPANT`). Un șablon care nu e pentru fani dă „Șablonul acesta nu e pentru fani.” (`TEMPLATE_NOT_ALLOWED`).

**FRS-18.** **Stările și tranzițiile.** `asteapta` → `aprobat` sau `respins` (decizia echipei); `aprobat` → `postat` (fanul lipește linkul). `respins` și `postat` sunt finale. Nicio altă tranziție nu există.

**FRS-19.** **Decizia.** Doar un clip `asteapta` poate fi decis; altfel „Clipul a fost deja verificat.” (`NOT_WAITING`); un id necunoscut dă „Clipul nu există.” (`NOT_FOUND`). Aprobarea ignoră orice motiv trimis. Echipa decide, nu fanul.

**FRS-20.** **Motivul respingerii.** Respingerea cere un motiv nevid după tăierea spațiilor; altfel „Scrie de ce respingi clipul, ca fanul să știe ce să schimbe.” (`REASON_REQUIRED`). Motivul se păstrează tăiat de spații și la cel mult 300 de caractere (și interfața taie la 300 înainte de trimitere). Fanul vede motivul în galerie.

**FRS-21.** **Cine a decis rămâne scris.** `reviewed_by` primește `proprietar`, `organizator` sau `marketing`, după sesiunea care a decis, iar `reviewed_at` momentul deciziei. Jurnalul primește `studio.approved` sau `studio.rejected` (4.7.1).

**FRS-22.** **Postarea.** Doar fanul proprietar al clipului („Clipul acesta nu e al tău.”, `NOT_YOURS`), doar după aprobare („Poți posta clipul doar după ce echipa l-a aprobat.”, `NOT_APPROVED`), cu un link care pare să fie al unui clip de pe YouTube, TikTok sau Instagram („Linkul nu pare să fie al unui clip de pe YouTube, TikTok sau Instagram.”, `BAD_URL`). Un clip deja `postat` întoarce succes fără nicio schimbare (repetarea e inofensivă). Un id necunoscut dă „Clipul nu există.” (`NOT_FOUND`). Linkul se taie la 500 de caractere și numele contului la 100 înainte de a ajunge la server.

**FRS-23.** **Postarea creează un clip de campanie.** După validare, serverul conectează contul fanului la campanie (platforma vine din link; numele contului e cel scris de fan) și înregistrează clipul în campanie, apoi pune trimiterea pe `postat` cu `post_url` (linkul tăiat de spații) și `clip_id`. Erorile conectării contului și ale înregistrării clipului (de exemplu „Numele contului nu e valid.”, „Contul acesta e deja conectat de altcineva.”, „Clipul acesta e deja înregistrat.”) ajung la fan cu textul lor, iar trimiterea rămâne `aprobat`. Regulile acelor pași sunt în [32 Campanii de clipuri](32-campanii-clipuri.md).

**FRS-24.** **Cine poate descărca.** Echipa studioului oricând, orice clip; fanul doar propriul clip, doar în starea `aprobat` sau `postat`; nimeni altcineva. Un clip care nu există sau pe care solicitantul nu îl poate descărca dă același răspuns: 403 „Nu poți descărca acest clip.”.

**FRS-25.** **Adresa de descărcare.** Descărcarea nu întoarce fișierul din server, ci o redirecționare 302 spre o adresă semnată de citire valabilă 5 minute (300 de secunde).

**FRS-26.** **Ordinea listelor.** Clipurile (la fan și la echipă) se ordonează de la cel mai nou la cel mai vechi după `created_at`; la momente egale, după `id` în ordine descrescătoare (comparare de text).

**FRS-27.** **Rândul din galeria fanului.** Doar clipurile lui. Adresa de descărcare și codul din campanie apar numai când fanul poate descărca (aprobat sau postat); codul este cel al participantului fanului în campania clipului. „Poate posta” este adevărat doar la `aprobat`. Rândul păstrează motivul, eticheta de conținut automat, campania și linkul postării dacă există.

**FRS-28.** **Rândul din galeria echipei.** Toate clipurile, opțional filtrate după stare; fiecare cu adresa de descărcare, „cine” = numele din clasament al fanului în campania clipului, iar dacă nu există participant, id-ul fanului; „poate posta” este fals.

**FRS-29.** **Campaniile fanului.** Se oferă fanului campaniile cu starea `live`, fiecare cu: `id`, titlul, dacă fanul e înscris, codul lui dacă e înscris, și materialele oficiale (id, titlu, link).

**FRS-30.** **Înscrierea din studio.** Cere anul nașterii și bifa că postările sunt marcate drept conținut comercial; numele din clasament e numele Frontrow al fanului. Verificările: campania există, nu e încheiată („Campania s-a încheiat.”), fanul are un id valid („Intră mai întâi în Frontrow.”), numele nu e gol („Spune-ne cum să te numim în clasament.”), anul e un număr întreg între 1900 și anul curent („Anul nașterii nu e valid.”), vârsta de cel puțin 18 ani („Poți participa de la 18 ani.”), bifa acceptată („Trebuie să accepți că marchezi postările drept conținut comercial, pentru că există premii.”). Reușita pune participantul `fr:<id fan>` (4.7.2) și pagina se reîncarcă. Regulile sunt cele din [32](32-campanii-clipuri.md).

**FRS-31.** **Ștergerea fișierelor.** Un fișier de trimitere se șterge când momentul curent este strict după sfârșitul campaniei plus 30 de zile. Sfârșitul se ia din `ends_at`: o dată simplă `aaaa-ll-zz` înseamnă ziua aceea la 23:59:59 UTC; un moment întreg se ia ca atare; o valoare care nu se poate citi sau o campanie fără sfârșit sau dispărută înseamnă că fișierul nu se șterge. Un fișier deja marcat șters nu se mai ia în calcul. După ștergere trimiterea rămâne, cu `file_removed` adevărat. O ștergere care a eșuat se reia la următoarea rulare. Starea trimiterii nu contează: un clip rămas `asteapta` se șterge la fel.

**FRS-32.** **Resetarea.** „Pornește de la zero” ([04](04-start-reset.md)) șterge colecția `fan_studio` odată cu grupa „studio” (împreună cu `studio_consents`, `studio_scans`, `studio_models`, `studio_clips`, `mesaj_artist`, `creatie`). Fișierele din stocare nu se șterg la resetare (rămân până la ștergerea după 30 de zile sau până la ștergerea manuală), iar setările revin la valorile implicite.

**FRS-33.** **Două feluri de stocare.** Stocarea online (Supabase) se alege când `SCENA_PERSIST` nu e `0` și atât `SUPABASE_URL`, cât și `SUPABASE_SERVICE_ROLE_KEY` sunt completate (după tăierea spațiilor); altfel se folosește memoria procesului. Memoria trebuie să fie **aceeași** pentru toate rutele aceluiași proces (un singur obiect pe proces).

**FRS-34.** **Adresele semnate ale memoriei.** O adresă are forma `/api/studio/blob/<cheia codificată>?e=<expirarea, secunde de la 1 ianuarie 1970>&t=<semnătură>`. Semnătura este HMAC-SHA-256, în hexazecimal minuscul (64 de caractere), peste textul „<METODĂ>”, un rând nou, cheia, un rând nou, expirarea, cu secretul `SCENA_SESSION_SECRET` dacă are cel puțin 16 caractere (după tăiere), altfel cu un secret aleatoriu al procesului. O adresă e bună numai pentru exact acea cheie, acea metodă (PUT sau GET) și până la expirare inclusiv; comparația semnăturii nu se oprește la prima diferență. Adresa de urcare e valabilă 15 minute; cea de citire atât cât cere cel care o face (la descărcare, 5 minute).

**FRS-35.** **Potrivirea cuvintelor.** Algoritmul din 5.10 hotărăște ce șablon deschide bara „Ce vrei să faci?”. Șabloanele ținute în calcul sunt doar cele permise privitorului.

**FRS-36.** **Fereastra de decupare 9:16.** Calculul din 5.11.3 este exact; fereastra rămâne mereu în cadru.

**FRS-37.** **Înregistrarea verticală.** Ieșirea este 720 pe 1280 de pixeli la 30 de cadre pe secundă, cu sunetul videoului sursă, cel mult 60 de secunde (5.13.1). Durata trecută în trimitere este timpul cât s-a înregistrat, rotunjit la o zecime, între 0,1 și 60, nu durata sursei.

**FRS-38.** **Montajul.** „Montaj pe ritm” și „Clip pentru campanie” folosesc motorul din [31](31-jackpot-ugc.md) fără model de artist: planul cere o singură variantă, cu un sâmbure dat de momentul curent, iar „Clip pentru campanie” trimite și durata țintă aleasă (15, 22 sau 30 s). Se păstrează cel mult 24 de imagini sau clipuri ale fanului. Textul de pe ecran are cel mult 60 de caractere.

**FRS-39.** **Starea motorului.** Se calculează în ordinea: fără clipuri rămase → „quota”; browserul încă se verifică → „checking”; browserul nu poate codifica → „unsupported”; altfel „ready” (5.12).

**FRS-40.** **Exemplul și mișcarea.** Clipurile exemplu sunt fără sunet, în buclă și pornesc numai pe client și numai dacă utilizatorul nu a cerut mișcare redusă; pe server nu are niciun atribut de pornire automată. Clipul exemplu al monitorului din spațiul de lucru pornește automat (fără sunet, în buclă).

**FRS-41.** **Fontul de afiș.** Titlurile folosesc Anton, servit de aplicație (3.1). Dacă fontul nu se încarcă, se folosește fontul de titluri al aplicației.

**FRS-42.** **Modul „echipă” al spațiului de lucru.** În `/consola/studio/fani/<șablon>` nu există limită, campanie, trimitere sau înscriere; rezultatul se descarcă local din browser. Un șablon oprit pentru fani se poate deschide totuși.

**FRS-43.** **Demo-ul de pe scenă.** Adresa `/consola/studio/fani/vertical?demo=1` încarcă videoul lat de demo și, în modul echipă, pornește singură randarea (o singură dată, la 400 ms după încărcare, doar dacă browserul poate înregistra). Parametrul se ignoră la alte șabloane. Pe pagina fanului încarcă doar videoul, fără pornire automată.

**FRS-44.** **„Mesajul artistului”.** În studioul echipei trimite proprietarul și organizatorul la `/consola/mesaj-artist`; marketingul vede mesajul „Îl deschide organizatorul: acordul artistului și aprobarea rămân la el.”. Fanul primește 404 pe `/frontrow/studio/mesaj-artist` și nu îl vede în grilă.

**FRS-45.** **Filele și parametrii.** `?tab=` la fan: `galerie`, `explorare`, altfel „Creație”. La echipă: `creatie`, `explorare`, `galerie`, `aprobare`, `setari` (aceasta doar cu drept), altfel „Creație”. `?unealta=<id>` se citește doar în fila „Creație”.

**FRS-46.** **Cadrul „Creație”.** Adresa cadrului se face după 5.14: un parametru care spune dacă privitorul e fan sau echipă, și, pentru o unealtă cunoscută, un fragment de adresă care o deschide. O unealtă necunoscută sau o unealtă de schimbat fața sau corpul pentru cine nu o are se ignoră (adresa rămâne cea de bază).

**FRS-47.** **Post de departament.** Un post real (rolul „post”) deschide `/consola/studio/fani` ca pe o pagină cu o singură filă a paginii, „Creație”, în modul de echipă, fără dreptul la uneltele de schimbat fața sau corpul; orice parametru `?tab=` se ignoră pentru el, iar lista de file mai are doar legătura „Montaj și clipurile artiștilor”. Un post care nu există în structură, sau un alt rol fără drept, primește 404. Poarta lasă postul doar pe căile exacte `/consola/studio` și `/consola/studio/fani` și pe `/api/studio/creatie/...` și `/api/studio/blob/...`; restul (`/consola/studio/fani/<șablon>`, `/api/studio/upload`, `/api/studio/download/...`) rămân 403. Galeria și placa video ale postului sunt în [30](30-creatie.md).

**FRS-48.** **Poarta pe căile studioului.** Clientul (fanul) deschide `/frontrow/...` și `/api/studio/...`, dar nu `/consola/...`; organizatorul deschide `/consola/...` și `/api/studio/...`, dar nu `/frontrow/...`; marketingul deschide numai `/consola/studio/...` și `/api/studio/...`; postul cum e în FRS-47. Marketingul nu primește nicio operație GraphQL ([02](02-magazie-date.md)).

**FRS-49.** **Jurnalul.** La fiecare trimitere nouă, aprobare și respingere se scrie câte o intrare (4.7.1), cu `synthetic` adevărat. Postarea nu scrie o intrare `studio.*` proprie; scriu doar pașii din [32](32-campanii-clipuri.md).

**FRS-50.** **Texte.** Dicționarul are exact aceleași chei în română și engleză. Niciun text din dicționar și niciun fișier al componentelor nu trebuie să conțină liniuță lungă sau semilungă. Toate textele noi se scriu în ambele limbi.

**FRS-51.** **Nu se inventează date.** Nu se desenează numere, nume sau clipuri de fani care nu sunt în magazie (de exemplu un clasament sau un contor al studioului); galeria arată doar ce există.

**FRS-52.** **Fără memorie în cache.** Paginile studioului se citesc la fiecare cerere, iar răspunsurile de API poartă `Cache-Control: no-store`.

### 5.2 Fluxul fanului, cap-coadă

1. Fanul intră în Frontrow ([26](26-frontrow-nucleu.md)) și deschide „Studio” din meniu (`/frontrow/studio`). Pagina se deschide pe „Creație”.
2. Alege fila „Explorează” (3.2.1). Vede cardurile șabloanelor active. Fie dă clic pe un card, fie scrie în bara de jos o frază (5.10) și apasă „Deschide”.
3. Pe `/frontrow/studio/<șablon>` vede „Îți mai rămân {n} clipuri azi.” (n = limita minus numărătoarea de azi) și motorul.
4. Alege materialele (la „Vertical”: un video lat; la „Montaj”: poze sau clipuri, și piesa sau sunetul de demo; la „Clip pentru campanie”: și durata).
5. Apasă „Fă clipul”. Pagina cere serverului să numere o randare (FRS-08). La refuz, mesajul apare în panou și nu se întâmplă nimic. La acceptare, „Îți mai rămân” se actualizează cu valoarea întoarsă, indicatorul „REC” apare, butonul arată „Se face clipul… {pct}%”.
6. La sfârșit apare clipul în monitor (eticheta „Clipul tău”), iar sub el caseta de trimitere. Se generează un `request_id` nou pentru clipul următor.
7. Fanul apasă „Trimite în campanie”. Dacă nu e înscris în campania aleasă, apare formularul de înscriere (FRS-30); după „Înscrie-mă” fanul apasă din nou „Trimite în campanie”.
8. Trimiterea: pasul 1 și pasul 2 din FRS-13 (5.3). La reușită: „Trimis. Clipul așteaptă aprobarea echipei.”. Orice eroare apare în panou cu textul serverului.
9. Echipa vede clipul în „De aprobat · n” și îl aprobă sau respinge (5.7).
10. Fanul deschide „Galeria mea”: clipul e „Aprobat” (cu „Descarcă pentru postare”, codul lui și formularul de postare) sau „Respins” (cu „Motiv: …”).
11. După aprobare fanul descarcă fișierul, îl postează singur pe contul lui, lipește linkul și numele contului și apasă „Am postat” (5.6). Clipul devine „Postat”.

### 5.3 `POST /api/studio/upload`: verificările, în ordine

Faza 1 (fără `?done=1`) și faza 2 (cu `?done=1`) trec prin aceleași trei prime pași.

1. Fără sesiune: 401 `{ error: "Neautorizat." }`.
2. Sesiune care nu e a unui fan (inclusiv proprietarul): 403 `{ error: "Doar un fan din Frontrow poate trimite clipuri." }`.
3. Corp care nu e JSON, nu are cele șase câmpuri cu tipurile cerute (patru texte și două numere) sau cu `request_id` în afara regulii din FRS-12: 400 `{ code: "BAD_INPUT", message: "Trimiterea nu e validă." }`.
4. Fișierul (FRS-10, FRS-11): 422 cu codul și mesajul din FRS-11.
5. Șablonul necunoscut sau nu pentru fani: 422 `TEMPLATE_NOT_ALLOWED` „Șablonul acesta nu e pentru fani.”.
6. Cheia se calculează (FRS-12).

Faza 1 continuă:

7. Șablonul oprit de organizator: 422 `TEMPLATE_NOT_ALLOWED` „Organizatorul a oprit acest șablon.”.
8. Campania care nu e live: 422 `CAMPAIGN_NOT_LIVE`; fanul neînscris: 422 `NOT_PARTICIPANT` (pagina îl arată ca formularul de înscriere, nu ca eroare).
9. Dacă fișierul cu cheia aceea există: 200 `{ key, upload: null }`; altfel 200 `{ key, upload: { url, method: PUT, headers: { content-type: <mime> } } }`.

Faza 2 continuă:

7. Fișier negăsit în stocare: 409 `NOT_UPLOADED`.
8. Mărime sau tip diferite de cele declarate, sau peste 40 MiB: fișierul se șterge (o eroare la ștergere se ignoră) și 422 `FILE_MISMATCH`.
9. Înregistrarea (în magazie): FRS-15 (repetare), apoi șablonul, fișierul, campania (live și fanul înscris), cheia; la eșec 422 cu codul erorii. La succes: 200 `{ submission }`.

Faza 2 nu mai verifică dacă șablonul e încă activ în setări (verificarea e la faza 1).

### 5.4 `GET /api/studio/download/<id>`

1. Fără sesiune: 401 `{ error: "Neautorizat." }`.
2. Se citește magazia. Echipa studioului: orice clip. Un fan: doar dacă e proprietarul și starea e `aprobat` sau `postat`.
3. Altfel (inclusiv id necunoscut): 403 `{ error: "Nu poți descărca acest clip." }`.
4. Reușită: 302 cu `Location` = o adresă semnată de citire de 300 de secunde.

### 5.5 `/api/studio/blob/<cheie>` (doar stocarea din memorie)

1. Dacă stocarea nu e cea din memorie: 404 `{ error: "Nu aici." }`.
2. `PUT`: adresa trebuie să fie semnată pentru PUT și această cheie, nu expirată, altfel 403 „Adresă nevalidă.”. Tipul din antetul `content-type` (fără parametri) trebuie să fie `video/mp4` sau `video/webm`, altfel 415 „Tip nevalid.”. `content-length` declarat peste 40 MiB: 413 „Prea mare.”. Corpul citit gol sau peste 40 MiB: 413 „Prea mare.”. Reușita păstrează octeții și tipul și răspunde 200 `{ ok: adevărat }`.
3. `GET` (orice altă metodă): adresa trebuie să fie semnată pentru GET, altfel 403 „Adresă nevalidă.”; fișier lipsă: 404 „Nu există.”. Reușita întoarce fișierul cu tipul lui și `content-disposition: attachment; filename="<ultimul segment al cheii>"`.

### 5.6 Operațiile fanului din pagină

| Operație | Intrare | Verificări în ordine | Ieșire |
|---|---|---|---|
| Înscrierea din studio | `campaign_id`, anul nașterii (număr), bifa | fan real (FRS-04); apoi FRS-30 | `{ ok: adevărat }` sau eroarea; la reușită se reîmprospătează paginile studioului |
| Numărarea randării | `template_id` | șablon cunoscut (altfel „Șablon necunoscut.”, `TEMPLATE_NOT_ALLOWED`); fan real; FRS-08 | `{ ok: adevărat, left }` sau eroarea |
| Atașarea postării | id-ul trimiterii, linkul, numele contului | fan real; FRS-22 și FRS-23; linkul tăiat la 500 de caractere, numele contului la 100 | `{ ok: adevărat }` sau eroarea; la reușită se reîmprospătează paginile |

### 5.7 Decizia echipei

Operația „decide” primește id-ul clipului, `aproba` sau `respinge` (orice altă valoare se citește ca `aproba`) și motivul (tăiat la 300 de caractere de operație). Pași: sesiunea trebuie să fie din echipa studioului (FRS-05); apoi FRS-19, FRS-20, FRS-21. Reușita înlocuiește trimiterea cu starea nouă și scrie jurnalul. După decizie, pagina `/consola/studio/fani` se reîmprospătează. Eroarea apare lângă clip.

### 5.8 Salvarea setărilor

Operația primește limita (număr) și lista de șabloane; ce nu e un id de șablon valid se aruncă din listă înainte de verificări; o listă care nu e o listă se citește ca goală. Pași: FRS-06 (drept, limita, șabloanele). Reușita scrie rândul `settings`. Pagina arată „Salvat.” sau mesajul de eroare și se reîmprospătează. Câmpul numeric al formularului acceptă doar cifre și cel mult trei; un câmp gol se trimite ca 0.

### 5.9 Citirea programată și ștergerea fișierelor

Ruta `GET /api/cron/clipuri` este chemată de un planificator extern cu `Authorization: Bearer <CRON_SECRET>` (nu de aplicație). Fără `CRON_SECRET` configurat: 503 „Citirea programată nu este configurată.”; antet lipsă sau greșit: 401 „Neautorizat.”. Pe lângă citirea campaniilor ([32](32-campanii-clipuri.md)), ruta face ștergerea studioului în trei mișcări: (1) într-o treabă scurtă pe magazie se listează cheile expirate (FRS-31); (2) în afara magaziei se șterg fișierele din stocare, câte unul, ținând minte doar cele șterse (o eroare nu oprește celelalte); (3) într-o a doua treabă scurtă se marchează `file_removed` pe trimiterile ale căror chei s-au șters. Răspunsul poartă numărul de fișiere șterse în câmpul `studio_files_removed`.

### 5.10 Algoritmul de potrivire al barei „Ce vrei să faci?”

1. Fraza se aduce la forma simplă: descompusă în litere de bază și semne combinate, semnele combinate (U+0300 până la U+036F) se scot, totul în litere mici.
2. Se desparte în cuvinte la orice caracter care nu e literă mică a-z, cifră sau două puncte; cuvintele goale se aruncă. Dacă nu rămâne niciun cuvânt, rezultatul este „nimic”.
3. Șabloanele se încearcă în ordinea: `mesaj-artist`, `vertical`, `clip-campanie`, `montaj-ritm`. Primul șablon care e permis privitorului **și** are cel puțin un cuvânt din lista lui printre cuvintele frazei (egalitate de cuvânt întreg, nu parte de cuvânt) câștigă.
4. Cuvintele fiecărui șablon: `mesaj-artist`: mesaj, artist, message, avatar; `vertical`: vertical, orizontal, horizontal, tiktok, reels, portret, portrait, 9:16; `clip-campanie`: campanie, campaign, oficial, official, material; `montaj-ritm`: montaj, ritm, beat, edit, muzica, music, piesa, track.
5. Fără potrivire: se arată „Nu am găsit un șablon pentru asta. Alege unul de mai jos.”; cu potrivire: se navighează la `<bază>/<id>` și mesajul dispare.

Exemple: „vertical” → `vertical`; „vreau un montaj pe ritm” → `montaj-ritm`; „beat edit” → `montaj-ritm`; „clip pentru campanie” → `clip-campanie`; „tiktok din orizontal” → `vertical`; „din orizontal în vertical” → `vertical`; „mesaj de la artist” → `mesaj-artist`, dar cu lista permisă doar `vertical` → nimic; „   ” → nimic.

### 5.11 Algoritmi

#### 5.11.1 Ziua în București

Se formatează momentul în fusul `Europe/Bucharest` cu formatul calendaristic canadian (`aaaa-ll-zz`). La `2026-12-05T21:59:00Z` rezultă `2026-12-05`; la `2026-12-05T22:01:00Z` rezultă `2026-12-06`.

#### 5.11.2 Cheia fișierului

Pentru fiecare dintre cele trei părți (campanie, fan, `request_id`), orice caracter care nu e literă, cifră, liniuță jos sau liniuță devine liniuță jos; părțile se unesc cu „/”; extensia este „webm” pentru `video/webm` și „mp4” pentru orice altceva permis.

#### 5.11.3 Fereastra de decupare 9:16

Intrare: lățimea și înălțimea sursei, `focus` între 0 și 1 (o valoare nenumerică se ia ca 0,5; mai mic ca 0 → 0; mai mare ca 1 → 1). „Par” = rotunjire la cel mai apropiat număr par, cel puțin 2 (rotunjirea merge în sus la jumătate).

- Dacă lățime / înălțime > 9/16: lățimea ferestrei = minimul dintre lățimea sursei și par(înălțime × 9/16); centrul = focus × lățimea sursei; x = rotunjit(minimul dintre (lățime sursă − lățime fereastră) și maximul dintre 0 și (centru − lățime fereastră / 2)); y = 0; înălțimea ferestrei = înălțimea sursei.
- Altfel: înălțimea ferestrei = minimul dintre înălțimea sursei și par(lățime / (9/16)); x = 0; y = rotunjit((înălțime sursă − înălțime fereastră) / 2); lățimea ferestrei = lățimea sursei.

Rezultate de verificat: 1920 pe 1080, focus 0,5 → x 656, y 0, lățime 608, înălțime 1080; focus 0 → x 0; focus 1 → x 1312; focus −3 → x 0; 1080 pe 1920, focus 0,3 → x 0, y 0, 1080 pe 1920 (rămâne întreg); 900 pe 2000, focus 0,5 → x 0, y 200, 900 pe 1600.

#### 5.11.4 Mărimea limitei

Limita zilnică rămasă = maximul dintre 0 și (limita setată − numărătoarea zilei). Limita setată la 0 oprește toate randările fanilor.

#### 5.11.5 Expirarea

Vezi FRS-31; formula: șterge dacă `acum` > (`sfârșit` + 30 × 86 400 000 ms), cu sfârșitul ca în FRS-31. Pentru campania demo (sfârșit `2027-07-06`, deci 2027-07-06T23:59:59Z), pragul este 2027-08-05T23:59:59Z: la 2027-08-04T12:00Z nu se șterge, la 2027-08-06T12:00Z se șterge.

### 5.12 Starea motorului și nota de sub buton

| Stare | Condiție (în ordinea aceasta) | Nota (`role="status"`, `data-state`) |
|---|---|---|
| `quota` | clipuri rămase ≤ 0 | „Ai folosit toate clipurile de azi. Revino mâine.” / „You've used all of today's clips. Come back tomorrow.” |
| `checking` | verificarea browserului încă nu s-a terminat | „Verific ce poate face browserul tău…” / „Checking what your browser can do…” |
| `unsupported` | browserul nu poate nici codifica, nici înregistra | „Browserul tău nu poate face clipul aici. Deschide studioul în Chrome sau într-un Safari nou.” / „Your browser can't make the clip here. Open the studio in Chrome or a recent Safari.” |
| `ready` | altfel | nicio notă |

Verificarea browserului: la montaj, motorul de codificare din [31](31-jackpot-ugc.md) (calea cu codificatoare video și audio, apoi calea cu înregistrator, altfel „none”); la „Vertical”, un înregistrator de canvas (`MediaRecorder` și `captureStream` pe canvas) și un tip de fișier acceptat (întâi `video/mp4`, apoi `video/webm`). Verificarea pornește după încărcare (într-o clipă, ca să nu blocheze desenarea), deci prima stare este „checking”. Pentru probe, adresa poate cere `?encoder=none` sau `?encoder=recorder` (forțează calea la montaj; vezi [31](31-jackpot-ugc.md)).

### 5.13 Motoarele în browser

#### 5.13.1 „Vertical din orizontal”

1. Alegerea sursei: un video ales de fan (sau videoul de demo la `?demo=1`) devine adresă de obiect; cea veche se eliberează.
2. Desenarea: la fiecare cadru și la fiecare mutare a cursorului, fereastra 9:16 (5.11.3) din cadrul curent al sursei se desenează pe canvasul de 720 pe 1280.
3. La apăsarea butonului, în cadrul aceluiași clic, înainte de numărarea randării (ca Safari să nu refuze sunetul): sunetul se ia din fluxul propriu al videoului unde browserul îl are (Chrome, Firefox; videoul se pune pe mut ca să nu se audă de două ori), iar în caz contrar dintr-un graf audio făcut o singură dată pentru acel videoclip (un element media se poate lega de un graf o singură dată); videoul se duce la 0 și pornește. Se ascultă de la început sfârșitul lui, ca un videoclip scurt care se termină în timpul numărării să nu se piardă.
4. Dacă numărarea e refuzată: videoul se oprește și nu se întâmplă nimic altceva.
5. Se înregistrează: fluxul canvasului la 30 de cadre pe secundă plus pistele audio, cu tipul ales (mp4 înainte de webm), cu bucăți la fiecare 250 ms. Durata țintă = durata sursei, cel mult 60 s. Înregistrarea se oprește când videoul se termină sau când timpul curent atinge durata țintă. Progresul = timpul curent / durata țintă, cel mult 100 %.
6. O înregistrare oprită imediat poate da un fișier gol: înregistrarea ține cel puțin 0,5 secunde.
7. Rezultatul: fișierul cu tipul ales; durata raportată = timpul real cât s-a înregistrat, rotunjit la o zecime, între 0,1 și 60 s.
8. Orice eroare: mesajul ei sau „Clipul nu a ieșit. Încearcă din nou.”; progresul se resetează.
9. Demo: dacă pornirea automată e cerută (modul echipă cu `?demo=1`), după ce videoul sursă e încărcat și starea e „ready”, randarea pornește o singură dată după 400 ms.

#### 5.13.2 „Montaj pe ritm” și „Clip pentru campanie”

1. Piesa: la „Sunet de demo”, o piesă făcută de motor ([31](31-jackpot-ugc.md)) cu numele „Sunet de demo”; la „Piesa mea”, fișierul ales se decodează (eroarea: „Piesa nu poate fi citită. Încearcă alt fișier.”). După alegere se analizează ritmul (bătăile, energia) la 30 ms după, ca interfața să rămână vie.
2. Imaginile: până la alegerea celor proprii, imagini de demo desenate de motor (la „Clip pentru campanie” cu titlul primului material oficial pe ele, la „Montaj pe ritm” cu „material de demo”). Fișierele proprii: fiecare se transformă într-o imagine de lucru; cele care eșuează dau mesajul „Fișierul {name} nu poate fi citit.”; se păstrează primele 24 reușite și înlocuiesc imaginile de demo (dacă niciuna n-a reușit, rămân cele vechi).
3. Randarea (butonul „Fă clipul”): se întocmește un plan de o singură variantă din analiza piesei, imagini, rândul de text (dacă e scris) și etichetele „Înainte”/„După” (EN „Before”/„After”), cu un sâmbure = momentul curent modulo 2 147 483 647 (deci nedeterminist) și, la „Clip pentru campanie”, durata țintă. Dacă planul e refuzat, se arată mesajul lui. Apoi se numără randarea (FRS-08); la refuz nu se face nimic. Apoi se randează cu paleta aplicației, cu antetul „piesă = numele piesei”, „artist = gol” și marcajul din 3.7; progresul 0 până la 1 se arată în procente.
4. Rezultatul: fișierul, durata raportată de motor și tipul (`video/mp4` dacă motorul a ieșit în mp4, altfel `video/webm`).
5. Eroare: mesajul ei sau „Clipul nu a ieșit. Încearcă din nou.”.

### 5.14 Cadrul „Creație” și modul „post de departament”

Adresa cadrului: `/studio/creatie/index.html?cine=fan` pentru fan și `/studio/creatie/index.html?cine=echipa` pentru echipă. Când se cere o unealtă (parametrul `?unealta=<id>` al paginii), adresa primește în plus fragmentul `#/app/<id>`, dar numai dacă id-ul este al unei unelte reale din catalogul lui Creație ([30 Creație](30-creatie.md)) și, dacă unealta este una dintre cele care pun fața sau corpul unei persoane pe alta, numai dacă privitorul are dreptul la ele. Altfel fragmentul se omite și rămâne adresa de bază. Proprietarul, organizatorul și marketingul au dreptul la acele unelte; fanul și postul de departament nu. Pe `/frontrow/studio` cadrul se cere ca „fan” (fără dreptul la acele unelte); pe `/consola/studio/fani` se cere ca „echipă”, cu dreptul la unelte al privitorului.

Rezultate de verificat: pentru fan, fără unealtă: baza cu `cine=fan`; pentru echipă cu unealta `speak`: baza cu `cine=echipa` urmată de `#/app/speak`; pentru echipă cu o unealtă care nu există: doar baza; pentru fan cu un text rău ca `"><script>`: doar baza; pentru fan cu `face-swap`: doar baza.

Cum este găsit privitorul lui Creație (detaliile sunt în [30](30-creatie.md); aici contează ce hotărăște pentru pagina echipei):

| Sesiune | Galerie | Pornește placa | Mod de echipă | Unelte de schimbat fața |
|---|---|---|---|---|
| Proprietar, organizator | „organizare” (le vede pe toate) | da | da | da |
| Marketing | „marketing” | nu (cere organizatorului) | da | da |
| Post cu departament | `dept:<id departament>` | da, dacă e șeful departamentului sau postul ales de șef; altfel cere | da | nu |
| Post fără departament (director de direcție) | „organizare” | nu, cere | da | nu |
| Fan cu identitate reală | `personal:<identitate>` | nu | nu (doar aplicația „Spark”) | nu |
| Vizitator sau client fără cumpărător | niciuna: poate privi, nu poate genera | nu | nu | nu |

Un post de departament vede pagina echipei numai dacă are mod de echipă și galerie (altfel 404, FRS-47).

## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser și variabile de mediu

| Ce | Pentru ce | Variabile de mediu (doar numele) | Cum se poartă când lipsește sau cade |
|---|---|---|---|
| Supabase Storage, bucket `studio` | fișierele trimiterilor, cu adrese semnate de urcare și de citire | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_PERSIST` (valoarea `0` forțează memoria) | fără ele (sau cu `SCENA_PERSIST` egal cu `0`): stocarea din memoria procesului, servită de `/api/studio/blob/<cheie>` (FRS-33). Cheia de serviciu nu apare niciodată într-un răspuns sau în browser |
| Semnarea adreselor din memorie | HMAC-SHA-256 | `SCENA_SESSION_SECRET` (cel puțin 16 caractere) | fără el: secret aleatoriu al procesului (adresele nu supraviețuiesc unei reporniri) |
| Planificatorul extern | citirea campaniilor și ștergerea fișierelor expirate prin `GET /api/cron/clipuri` | `CRON_SECRET` | fără secret: 503 „Citirea programată nu este configurată.” și nu se face nimic; cu secret greșit: 401. Atenție: configurația de planificare a gazdei (fișierul de planificare al proiectului) cere doar ruta de Creație, la fiecare minut; ștergerea studioului depinde deci de un planificator care cheamă `/api/cron/clipuri` |
| Cadrul „Creație” | aplicațiile de imagine, video și sunet | vezi [30](30-creatie.md) | cadrul se încarcă din aplicația statică `/studio/creatie/...` și din ruta `/api/studio/creatie/...`; fără placă video generarea spune că nu e pornită |
| Montajul | motorul din [31](31-jackpot-ugc.md) | n/a | n/a |

Cereri exacte către Supabase Storage (toate cu antetele `Authorization: Bearer <cheia de serviciu>` și `apikey`, adresa de bază + `/storage/v1`):

| Operație | Cerere | Reușită |
|---|---|---|
| Crearea bucketului, la prima nevoie | `POST /bucket` cu `id` și `name` = `studio`, `public` = fals, `file_size_limit` = 41 943 040, `allowed_mime_types` = `video/mp4`, `video/webm` | 200; și 400 sau 409 (există deja) se socotesc reușită; altă stare: se reîncearcă la următoarea operație |
| Adresă de urcare | `POST /object/upload/sign/studio/<cheia, fiecare segment codificat>` cu corp `{}` | JSON cu `url` (relativ); adresa de urcare = baza + `url`, metoda `PUT`, antetul `content-type` = tipul |
| Adresă de citire | `POST /object/sign/studio/<cheia>` cu `expiresIn` în secunde | JSON cu `signedURL`; adresa = baza + `signedURL` |
| Informații despre fișier | `GET /object/info/studio/<cheia>` | JSON cu `size` și `content_type` (sau în `metadata`: `size`, `mimetype`); orice altă stare = nu există |
| Ștergere | `DELETE /object/studio` cu `{ prefixes: [cheia] }` | 2xx; altfel eroare (ștergerea se reia la următoarea rulare) |

Pentru adresele de urcare și citire, orice altă stare decât 2xx este o eroare (la urcare, mesajul pentru fan este cel al serverului).

API-urile browserului: `fetch` (cu `PUT` direct în stocare), adrese de obiect pentru fișiere (`createObjectURL`, `revokeObjectURL`), `matchMedia` cu „prefers-reduced-motion”, `MediaRecorder`, `captureStream` pe canvas și pe element video, Web Audio (`AudioContext`, o sursă dintr-un element media și o destinație de flux), codificatoarele din WebCodecs (pentru montaj, în [31](31-jackpot-ugc.md)). Fără ele, studioul spune că browserul nu poate face clipul (5.12), nu se strică.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Un fan deschide un șablon oprit în setări sau un id care nu există | pagina „nu există” (404), chiar și pentru un vizitator |
| Organizatorul oprește un șablon când fanul îl are deja deschis | fanul poate randa (numărarea nu verifică șablonul activ), dar la „Trimite în campanie” primește „Organizatorul a oprit acest șablon.” |
| Lista de șabloane activate este goală | fanii nu mai văd niciun card; grila nu se desenează, bara de jos nu are bile, iar orice căutare dă „Nu am găsit un șablon pentru asta. Alege unul de mai jos.” |
| Limita setată sub numărătoarea de azi | clipurile rămase sunt 0 (niciodată negative); motorul arată „Ai folosit toate clipurile de azi. Revino mâine.” |
| Limita setată la 0 | niciun fan nu mai poate randa |
| Zi nouă în București în timp ce pagina e deschisă | numărul din „Îți mai rămân” se corectează la prima numărare următoare (răspunsul serverului) |
| Randare eșuată după numărare | clipul rămâne numărat; fanul poate relua cât mai are clipuri |
| Fanul nu e înscris în campanie la trimitere | serverul răspunde `NOT_PARTICIPANT`; pagina trece la formularul de înscriere; după înscriere fanul apasă din nou „Trimite în campanie” |
| Campania s-a încheiat între pasul 1 și pasul 2 | pasul 2 răspunde `CAMPAIGN_NOT_LIVE`; fișierul urcat rămâne în stocare fără trimitere |
| Fanul închide pagina după urcare, înainte de pasul 2 | fișierul rămâne în stocare fără trimitere; la o nouă încercare cu același `request_id` (aceeași pagină) urcarea se sare; cu un `request_id` nou (pagină reîncărcată) se urcă din nou și vechiul fișier rămâne orfan |
| Același `request_id` trimis de două ori | a doua oară se întoarce aceeași trimitere, fără alta nouă și fără intrare în jurnal |
| Fișier mai mare sau cu alt tip decât cel declarat | șters din stocare; 422 `FILE_MISMATCH` |
| Fișier peste 40 MiB, peste 60 s, gol sau de alt tip | refuzat de la pasul 1 cu mesajul din FRS-11, înainte de urcare |
| Clipul înregistrat în Vertical depășește 60 de secunde la sursă | înregistrarea se oprește la 60 s |
| Videoul sursă se termină în timpul numărării randării | se ține minte (ascultarea sfârșitului începe înainte de numărare) și înregistrarea se încheie imediat |
| Înregistrare foarte scurtă | ține cel puțin 0,5 s; durata raportată cel puțin 0,1 s |
| Browser fără înregistrare și fără codificatoare | nota „Browserul tău nu poate face clipul aici...”; butonul rămâne dezactivat |
| Safari | sunetul se ia dintr-un graf audio făcut o singură dată pentru acel videoclip; o a doua legare la același element ar da eroare, de aceea se refolosește |
| Preferință „mișcare redusă” | exemplele nu pornesc singure; cardurile nu se animă; punctul „REC” nu clipește |
| Telefon (sub 900 px) | grila pe două coloane, bara de jos fără bile, spațiul de lucru pe o coloană cu monitorul primul, butonul „Fă clipul” lipit jos deasupra barei de file |
| Echipa respinge fără motiv | „Scrie de ce respingi clipul, ca fanul să știe ce să schimbe.”; clipul rămâne în așteptare |
| Două persoane din echipă decid același clip | a doua primește „Clipul a fost deja verificat.” |
| Fanul postează de două ori | a doua oară succes fără nicio schimbare |
| Linkul lipit e al aceluiași clip ca al altuia | „Clipul acesta e deja înregistrat.”; trimiterea rămâne „Aprobat”; contul fanului rămâne conectat în campanie |
| Link de pe altă platformă decât contul dat | platforma contului vine din link, deci nu apare nepotrivire; un nume de cont nevalid dă „Numele contului nu e valid.” |
| Descărcarea unui fișier deja șters după 30 de zile | codul nu verifică `file_removed`: ruta întoarce redirecționarea, iar adresa nu mai duce la un fișier (stocarea răspunde cu eroare sau, în memorie, 404 „Nu există.”); vezi precizarea P-12 |
| Repornirea procesului cu stocarea din memorie | fișierele se pierd, trimiterile din magazie rămân; descărcarea duce la „Nu există.” |
| Un post de departament deschide `?tab=aprobare` | vede „Creație” |
| Un post cu postul dispărut din structură | 404 |
| Marketingul deschide „Mesajul artistului” | nota „Îl deschide organizatorul: ...”, fără redirecționare |
| „Pornește de la zero” | colecția `fan_studio` se golește; fișierele din stocare rămân |
| Proprietarul (parola) deschide `/frontrow/studio` | vede grila și nota cu legătura „Deschide Studio fani”; nu poate trimite clipuri |
| Parametrul `?tab=` dat de două ori | se ia prima valoare |
| Mulți fani, multe clipuri | nu există paginare: toate se listează, cele mai noi primele |
| Limba engleză | etichetele paginii se traduc; mesajele de eroare ale serverului rămân în română (6.3, P-2) |

### 6.3 Precizări (câștigă față de secțiunile de mai sus, dacă ele se contrazic)

**P-1.** Punctul de rupere pentru telefon al studioului este 900 px; asta include orice telefon de sub 768 px.

**P-2.** Mesajele de eroare venite de la server (secțiunile 5.3 până la 5.8, FRS-08 până la FRS-30) sunt numai în română, și când interfața e în engleză; ele se afișează așa cum sunt. Textele paginii (etichete, butoane, note) au ambele limbi din dicționar.

**P-3.** Operațiile de server apelate din pagini (înscriere, numărare, postare, decizie, setări) pot fi construite ca rute API sau ca acțiuni de server; contează răspunsul din 5.6 până la 5.8, nu forma tehnică. Ele trebuie să găsească fanul și rolul numai din sesiune.

**P-4.** „40 MB” din mesaje înseamnă 40 × 1024 × 1024 = 41 943 040 de octeți; „60 de secunde” înseamnă cel mult 60 (inclusiv).

**P-5.** Câmpul `ai_label` al trimiterii se copiază din șablon în clipa trimiterii și nu se mai recalculează.

**P-6.** Textul „Schiță pe telefon” (starea „schiță”) și „Fă altul” sunt în dicționar, dar nu apar pe ecran; nu se construiește nimic pentru ele.

**P-7.** Id-ul trimiterii depinde de numărul trimiterilor existente: `n` se ia în clipa creării din numărul tuturor rândurilor `sub` plus 1.

**P-8.** Filele echipei apar în ordinea din 3.9, iar eticheta „De aprobat · n” are mereu numărul, chiar și 0. La fan eticheta „Galeria mea” are numărul doar dacă fanul are cel puțin un clip.

**P-9.** Cardul „mare” este primul din lista permisă. Dacă organizatorul dezactivează `montaj-ritm`, cardul mare devine `clip-campanie`.

**P-10.** Tipurile de intrare `studio.submitted`, `studio.approved` și `studio.rejected` se adaugă la lista deschisă a tipurilor cunoscute din [02 Magazia de date](02-magazie-date.md).

**P-11.** În spațiul de lucru al fanului, legăturile și bara folosesc `/frontrow/studio`; în cel al echipei, `/consola/studio/fani`. Nicio legătură a unuia nu duce în celălalt, cu excepția notei proprietarului de pe `/frontrow/studio` și a legăturii din `/consola/studio` (3.0).

**P-12.** Codul nu tratează descărcarea unui fișier deja șters după 30 de zile. O construcție poate (nu trebuie) să răspundă 404 cu „Fișierul a fost șters.” și să ascundă butonul „Descarcă pentru postare” la `file_removed`. Dacă o face, testele din 7 nu se schimbă.

**P-13.** Fișierele care nu ajung la o trimitere (urcare fără pasul 2, pasul 2 refuzat pentru campanie) nu sunt șterse de nicio rutină; nu se construiește una (non-scop).

**P-14.** La nivelul „Minim” (secțiunea 9), stocarea din memorie este suficientă; semnarea cu Supabase se face numai la nivelul „Complet”.

**P-15.** Pentru modul „post de departament” contează numai: ce vede pagina (3.9), calea permisă de poartă (FRS-47) și cadrul fără uneltele de schimbat fața. Galeria, cererile de pornire și oprirea automată a plăcii sunt [30 Creație](30-creatie.md).

## 7. Criterii de acceptare

Datele de test sunt cele din 4.6. „Magazia de test” este magazia completă a datelor demo ([04](04-start-reset.md)). Testele de rută folosesc un ceas fix, `2026-12-05T12:00:00Z`.

### 7.1 Grupul de teste «accesul: marketing și studioul»

1. Dacă se verifică rolul „marketing”, atunci este un rol cunoscut și eticheta lui este „Marketing”.
2. Dacă marketingul cere pagina „studio-echipa”, atunci primește voie; dacă cere „studio-setari”, atunci nu; organizatorul și proprietarul primesc voie la ambele.
3. Dacă un client, echipa de teren, un post sau un artist cer pagina „studio-echipa”, atunci nu primesc voie.
4. Dacă marketingul cere regia, QR, controlul, banii, echipa sau harta, atunci nu primește voie la niciuna.
5. Dacă sesiunea e a proprietarului, atunci actorul echipei este „proprietar”; organizator → „organizator”; marketing → „marketing”; echipă de teren sau fără sesiune → niciun actor; setările sunt permise proprietarului și organizatorului, nu marketingului.
6. Dacă marketingul intră, atunci casa lui este `/consola/studio/fani`; poate deschide `/consola/studio` și `/api/studio/upload`, dar nu `/control` și nu `/consola/bani`.
7. Dacă se fac codurile generale de intrare, atunci rămân patru (client, artist, organizator, echipă); codul marketingului se face aparte, are rolul „marketing” și se verifică cu succes.
8. Dacă un client deschide `/api/studio/upload`, atunci are voie; dacă deschide `/consola/studio`, atunci nu.
9. Dacă marketingul cere orice operație GraphQL a echipei de teren (listarea sarcinilor, luarea unei sarcini, terminarea unei sarcini), atunci primește 403.
10. Dacă un organizator intrat prin QR cere `/api/studio/download/<id>`, atunci are voie.

### 7.2 Grupul de teste «ecranele: grila, bara, galeria, textele»

1. Dacă se desenează grila pe cele trei șabloane ale fanilor, atunci apar trei carduri, clipul exemplu `vertical.mp4` este fără sunet, apare numele „Vertical din orizontal”, legătura `/frontrow/studio/vertical`, și nu apare „Mesajul artistului”.
2. Dacă grila e desenată pe server, atunci clipurile nu au pornire automată, iar afișul `vertical.jpg` este pus ca imagine de pornire.
3. Dacă limba e engleza, atunci cardul arată „Horizontal to vertical”.
4. Dacă se caută „vertical”, „vreau un montaj pe ritm”, „beat edit”, „clip pentru campanie”, „tiktok din orizontal”, „mesaj de la artist”, atunci rezultatele sunt `vertical`, `montaj-ritm`, `montaj-ritm`, `clip-campanie`, `vertical`, `mesaj-artist`; cu lista permisă doar `vertical`, „mesaj de la artist” nu dă nimic; o frază de spații nu dă nimic.
5. Dacă galeria are un clip „asteapta”, unul „respins” cu motivul „Sunet prea încet” și unul „aprobat” cu adresă de descărcare și etichetă de conținut automat, atunci se văd „Așteaptă aprobarea”, „Sunet prea încet” și „Conținut generat automat”, iar adresa de descărcare apare o singură dată.
6. Dacă galeria e goală, atunci apare elementul `fs-gallery-empty`.
7. Dacă se compară cheile dicționarului studioului, atunci română și engleză au exact aceleași chei și nicio valoare nu conține liniuță lungă sau semilungă.
8. Dacă se citesc fișierele componentelor studioului, atunci niciunul nu conține liniuță lungă sau semilungă.

### 7.3 Grupul de teste «trimiterea unui clip»

1. Dacă se citesc limitele, atunci sunt 40 × 1024 × 1024 octeți și 60 de secunde.
2. Dacă fișierul are 40 MiB plus un octet, atunci primește `TOO_BIG`; la 60,5 secunde `TOO_LONG`; la tipul `video/quicktime` `BAD_TYPE`.
3. Dacă fișierul are 0 octeți, atunci primește `EMPTY` (nu „prea mare”).
4. Dacă se trimite un clip valid la `montaj-ritm`, atunci apare cu starea `asteapta`, `ai_label` adevărat și fanul `f-1`; un clip `vertical` are `ai_label` fals.
5. Dacă se trimite de două ori același `request_id`, atunci a doua întoarce prima trimitere și fanul are o singură trimitere.
6. Dacă fanul nu e înscris în campanie, atunci primește `NOT_PARTICIPANT`.
7. Dacă se trimite `mesaj-artist`, atunci primește `TEMPLATE_NOT_ALLOWED`.
8. Dacă campania are starea „încheiată”, atunci primește `CAMPAIGN_NOT_LIVE`.
9. Dacă se calculează cheia pentru o campanie, fanul `f-1`, cererea `r1` și `video/webm`, atunci este numele campaniei curățat, `/f-1/r1.webm`.
10. Dacă cheia trimisă este „k2”, o cheie a altui fan, o cheie cu „../../etc/passwd” sau cheia altui fan pentru aceeași cerere, atunci primește `BAD_INPUT`.
11. Dacă un clip în așteptare se respinge cu un motiv din spații, atunci primește `REASON_REQUIRED`.
12. Dacă un clip în așteptare se aprobă, atunci devine `aprobat` cu `reviewed_by` = `marketing`; dacă apoi se respinge, atunci primește `NOT_WAITING`.
13. Dacă se respinge cu „Sunetul e prea încet”, atunci devine `respins` cu acel motiv.
14. Dacă fanul lipește linkul înainte de aprobare, atunci primește `NOT_APPROVED`; dacă îl lipește alt fan, atunci `NOT_YOURS`.
15. Dacă după aprobare fanul lipește linkul TikTok de test, atunci clipul devine `postat` cu `post_url` = linkul, apare un clip de campanie pe platforma `tiktok` în campania demo, iar `clip_id` al trimiterii este acel clip.
16. Dacă se verifică dreptul de descărcare, atunci fanul nu poate la `asteapta` și `respins`, poate la `aprobat` și `postat`, alt fan nu poate niciodată, fără fan nu se poate la `asteapta`, iar echipa poate la orice stare, chiar fără fan.

### 7.4 Grupul de teste «rutele de urcare și descărcare»

1. Dacă cererea de urcare nu are sesiune, atunci primește 401; dacă are sesiune de marketing, atunci 403.
2. Dacă cere un fișier de 40 MiB plus un octet sau `video/quicktime`, atunci primește 422, cu codul `TOO_BIG` pentru primul.
3. Dacă fanul `f-2` (neînscris) cere urcarea, atunci primește 422 cu `NOT_PARTICIPANT`.
4. Dacă fanul `f-1` cere urcarea, atunci primește 200 cu cheia calculată și o adresă `PUT`; dacă cere apoi „gata” fără fișier, atunci 409; după ce fișierul de 1000 de octeți e pus în stocare, „gata” dă 200 și fanul are o trimitere.
5. Dacă un clip așteaptă aprobarea, atunci descărcarea dă 403 pentru fanul lui și pentru alt fan, și 302 pentru marketing și pentru proprietar.
6. Dacă clipul e aprobat, atunci descărcarea dă 302 pentru fanul lui și 403 pentru alt fan.
7. Dacă o adresă de stocare nu are semnătura bună, atunci `PUT` primește 403; cu tip `image/png` 415; cu semnătură bună 200 și fișierul există în stocare.
8. Dacă fișierul pus în stocare are 5000 de octeți, deși cererea declară 1000, atunci „gata” primește 422 `FILE_MISMATCH`, fișierul dispare din stocare și fanul nu are nicio trimitere.
9. Dacă fanul repetă pasul 1 după ce fișierul a ajuns, atunci `upload` este nul și cheia e aceeași.

### 7.5 Grupul de teste «locul fișierelor»

1. Dacă `SCENA_PERSIST` este `0`, sau lipsesc cheile, atunci stocarea este cea din memorie; cu ambele chei Supabase, stocarea este Supabase.
2. Dacă memoria dă o adresă de urcare pentru o cheie, atunci metoda e `PUT`, calea este `/api/studio/blob/` + cheia codificată, semnătura e bună pentru `PUT` și acea cheie, nu e bună pentru `GET`, nici pentru altă cheie, nici după o oră.
3. Dacă se pun, se află și se șterg octeți în memorie, atunci `exists`, `info` (mărime 3 și tip `video/mp4`) și ștergerea merg.
4. Dacă stocarea e Supabase, atunci adresele de urcare și citire se cer de la Storage cu cheia doar în antetele serverului (adresa de urcare = baza + `/storage/v1/object/upload/sign/studio/...`, antetul `content-type` = `video/mp4`, cheia de serviciu nu apare în adresă), informațiile se citesc din `metadata`, bucketul se creează privat cu limita de 40 MiB și tipurile `video/mp4`, `video/webm`, iar o ștergere refuzată dă eroare.

### 7.6 Grupul de teste «ștergerea fișierelor expirate»

1. Dacă o trimitere există și campania se încheie la `2027-07-06`, atunci la `2027-07-10` nu se șterge nimic și fișierul rămâne; la `2027-08-10` se șterge un fișier, trimiterea are `file_removed` adevărat, iar lista fișierelor expirate devine goală.
2. Dacă se listează fișierele expirate la `2027-08-04T12:00:00Z`, atunci lista e goală; la `2027-08-06T12:00:00Z` conține cheia trimiterii.

### 7.7 Grupul de teste «șabloanele»

1. Dacă se citesc id-urile, atunci sunt în ordinea `montaj-ritm`, `clip-campanie`, `vertical`, `mesaj-artist`; cele trei șabloane de fani au exemplul `/studio/exemple/<id>.mp4`, `mesaj-artist` nu are exemplu; fiecare are afișul `/studio/exemple/<id>.jpg` și afișul există ca fișier; fiecare exemplu are sub 2 MB.
2. Dacă se cer șabloanele pentru fani cu `mesaj-artist` și `vertical` activate, atunci rămâne doar `vertical`; pentru echipă cu o listă goală se întorc toate patru.
3. Dacă se caută cine cere model gata, atunci este doar `mesaj-artist`.

### 7.8 Grupul de teste «limita zilnică»

1. Dacă setările sunt cele implicite, atunci limita e 20 și un fan nou are 20 de clipuri; după 20 de numărări a 21-a primește `QUOTA_EXHAUSTED`; alt fan are tot 20.
2. Dacă e 5 decembrie la 21:59 UTC, atunci fanul care a folosit 20 are 0 rămase; la 22:01 UTC are 20.
3. Dacă organizatorul setează limita la 5 și șabloanele la `vertical`, atunci setările se citesc la fel și fanul are 5.
4. Dacă limita e −1, atunci setarea e refuzată; dacă lista conține `mesaj-artist`, atunci primește `TEMPLATE_NOT_ALLOWED`.

### 7.9 Grupul de teste «galeriile și campaniile fanului»

1. Dacă fanii `f-1` și `f-2` au clipuri și `f-1` are două, dintre care unul aprobat, atunci galeria lui `f-1` are doar clipurile lui; clipul în așteptare are eticheta de conținut automat, nu poate fi postat și nu are adresă de descărcare; clipul aprobat poate fi postat, adresa `/api/studio/download/<id>` și codul `IOANA42`.
2. Dacă echipa deschide galeria, atunci vede toate clipurile, cu numele din clasament („Ioana”, „Matei”), fiecare cu adresă de descărcare; filtrul „asteapta” întoarce doar clipul în așteptare.
3. Dacă se cer campaniile fanului `f-1`, atunci prima e campania demo, cu `joined` adevărat, codul `IOANA42` și cel puțin un material; pentru `f-9` `joined` e fals.

### 7.10 Grupul de teste «decizia și setările echipei»

1. Dacă marketingul aprobă un clip, atunci reușește și `reviewed_by` = `marketing`.
2. Dacă proprietarul respinge fără motiv, atunci primește `REASON_REQUIRED`.
3. Dacă echipa de teren, un client, un artist, un post sau nimeni cer aprobarea, atunci primesc `NOT_ALLOWED` (sau eroare, la lipsa sesiunii).
4. Dacă marketingul cere schimbarea setărilor (3 clipuri, `vertical`), atunci primește `NOT_ALLOWED` și limita rămâne 20; dacă o cere organizatorul, atunci reușește și setările devin 3 și `vertical`.

### 7.11 Grupul de teste «starea motorului și montajul ca șablon»

1. Dacă browserul nu are nicio cale, atunci starea e „unsupported”; fără verificare încă, „checking”; cu 0 clipuri, „quota” (și cu cale bună); cu înregistrator și 3 clipuri, „ready”.
2. Dacă se desenează motorul pentru `montaj-ritm`, atunci nu apare niciun câmp de model de artist și apare butonul `fs-render`.
3. Dacă nu mai rămân clipuri azi, atunci butonul `fs-render` e dezactivat și apare „Ai folosit toate clipurile de azi”.
4. Dacă se desenează `clip-campanie` cu materialul „Momentul de pe scena principală”, atunci titlul lui apare în pagină.

### 7.12 Grupul de teste «fereastra verticală»

1. Dacă sursa e 1920 pe 1080 și `focus` 0,5, atunci fereastra e `x` 656, `y` 0, lățime 608, înălțime 1080.
2. Dacă `focus` este 0, 1 sau −3, atunci `x` este 0, 1312 și 0.
3. Dacă sursa e 1080 pe 1920 și `focus` 0,3, atunci rămâne întreagă (`x` 0, `y` 0, 1080 pe 1920).
4. Dacă sursa e 900 pe 2000, atunci se taie sus și jos: `x` 0, `y` 200, 900 pe 1600.

### 7.13 Grupul de teste «sunetul pe Safari»

1. Dacă se cere de două ori graful audio al aceluiași videoclip, atunci se întoarce același obiect, contextul audio se creează o singură dată, sursa media se leagă o singură dată (a doua legare ar da eroare) și pistele sunt cele ale destinației.

### 7.14 Grupul de teste «Studio pe scenă»

1. Dacă se citesc pașii prezentării, atunci sunt 20; pasul „clipul” are acțiunile `explodeaza`, `organizator`, `studio`; acțiunea `studio` deschide `/consola/studio/fani/vertical?demo=1`, iar adresa e în lista adreselor permise.

### 7.15 Grupul de teste «cadrul Creație și accesul la rutele lui» (părțile care țin de acest modul)

1. Dacă se face adresa cadrului pentru fan fără unealtă, atunci este baza cu `cine=fan`; pentru echipă cu `speak` baza cu `cine=echipa` și `#/app/speak`; pentru unealtă inexistentă, doar baza; pentru un text rău, doar baza; pentru `face-swap` la fan, doar baza.
2. Dacă se cere interfața lui Creație sau ruta ei `apps`, atunci clientul, organizatorul și marketingul au voie, iar echipa de teren nu.
3. Dacă un fan, un post de departament și marketingul cer galeria, uneltele sau pornirea plăcii, atunci rezultatele sunt cele din [30 Creație](30-creatie.md) (testele de acolo hotărăsc; aici se verifică doar scenariile din 7.17).

### 7.16 Grupul de teste «meniul consolei»

1. Dacă se citește meniul consolei, atunci grupul „Fani și conținut” are, în ordine, „Studio”, „Studio fani”, „Clipuri”, „Bucla”, „Frontrow”, „Mesajul artistului”, „Recomandări”, „Suport”, iar „Studio fani” duce la `/consola/studio/fani`.
2. Dacă se numără legăturile celor cinci grupuri ale consolei, atunci include `/consola/studio/fani` (29 de legături în total, cu pagina mesajului artistului și studioul alături de unelte).

### 7.17 Scenariul de browser 41 «Studio» (serial, în ordine)

1. Dacă fanul `f-3` (telefon 390 pe 844, cu atingere) deschide `/frontrow/studio?tab=explorare`, atunci vede 3 carduri `fs-template` și nu vede „Mesajul artistului”.
2. Dacă scrie „din orizontal în vertical” în `fs-composer` și apasă „Deschide”, atunci adresa devine `/frontrow/studio/vertical`.
3. Dacă pune videoul lat de demo în motor, atunci se vede `fs-reframe-preview`; dacă apasă `fs-render`, atunci în cel mult 60 de secunde apare `fs-result`.
4. Dacă apasă `fs-send`, atunci apare `fs-join`; după anul 1999, bifa `fs-join-rule` și `fs-join-go`, un nou clic pe `fs-send` duce la `fs-sent` în cel mult 30 de secunde.
5. Dacă deschide `/frontrow/studio?tab=galerie`, atunci vede un `fs-item` cu `data-status="asteapta"` și niciun `fs-download`; consola browserului nu are erori (în afară de cererile de reîmprospătare ale paginii).
6. Dacă marketingul deschide `/consola/studio/fani?tab=aprobare`, atunci `fs-team-studio` are `data-tab="aprobare"` și fila „Setări” lipsește.
7. Dacă marketingul apasă `fs-reject` fără motiv, atunci apare o alertă cu „de ce respingi”; dacă apasă `fs-approve`, atunci apare „Nimic de aprobat acum.”.
8. Dacă marketingul deschide `/consola/regie`, atunci nu vede `fs-team-studio` (poarta îl refuză).
9. Dacă fanul `f-3` deschide din nou galeria, atunci vede un `fs-item` cu `data-status="aprobat"`, un `fs-download` și `fs-code`; cererea la adresa de descărcare reușește.
10. Dacă lipește linkul `https://www.tiktok.com/@sasha.fan/video/7300000000000000042` în `fs-post-url`, `@sasha.fan` în `fs-post-handle` și apasă „Am postat”, atunci apare un `fs-item` cu `data-status="postat"`.
11. Dacă organizatorul (sau proprietarul) deschide `/consola/studio/fani?tab=setari`, atunci vede `fs-settings` și `fs-invite`, iar invitația conține `/intra/`.
12. Dacă se deschide `/consola/studio/fani/vertical?demo=1`, atunci apare `fs-reframe-preview`, în cel mult 45 de secunde apare `fs-team-download` (clipul s-a făcut singur), iar `fs-left` nu există.
13. Dacă proprietarul deschide `/frontrow` și apasă „Studio” din meniu, atunci ajunge la `/frontrow/studio` și vede 3 carduri și `fs-team-note`; după legătura din notă ajunge la `/consola/studio/fani`, iar elementul curent din meniul consolei este „Studio fani”.
14. Dacă fanul și marketingul deschid `/frontrow/studio` și `/consola/studio/fani`, atunci vor vedea `fs-creatie`; fanul are în cadru patru cartonașe de categorie, bara de căutare și nu are comutator de mod sau legătură „Synapse”; marketingul are două cartonașe de mod și comutatorul. Cererea `POST /api/studio/creatie/qm` cu „scoate fundalul din poză” întoarce 200, `source` = „cuvinte”, prima alegere `remove-bg`; cadrul spune „Placa video e oprită” fără să arate numele furnizorului; `?unealta=effects` deschide pagina cu titlul „24 de efecte”; `POST /api/studio/creatie/apps/effects/run` întoarce 503 cu mesaj despre lipsa plăcii; fără erori ale cadrului în consolă și în cereri.
15. Dacă fanul deschide `/studio/creatie/index.html?cine=fan#/library`, atunci apare textul „rămâne și după ce placa video se oprește”, iar `GET /api/studio/creatie/galerie` întoarce 200 cu `sees_all` fals și o listă goală.
16. Dacă un post de departament (postul `F2`) deschide `/consola/studio/fani?tab=aprobare`, atunci vede `fs-creatie` cu cele două cartonașe de mod; galeria lui începe cu `dept:` și eticheta ei nu e „Galeria mea”; lista uneltelor nu are `face-swap`; `POST /api/studio/creatie/apps/face-swap/run` întoarce 403; cererea de stare a plăcii (`?unealta=effects`) arată `pod` nul și `can_generate` adevărat.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Frontrow: studioul fanului” al aplicației Cue Drop, exact după fișierul „Modulul 28: Frontrow: studioul fanului”. Aplicația are deja poarta cu roluri și codurile QR (modulul 01), magazia de date cu jurnal (modulul 02), cadrul cu limba RO/EN și componentele de pagină (modulul 03), datele demo și resetarea (modulul 04), Frontrow cu fanii, sesiunea și meniul lor (modulul 26), campaniile de clipuri cu înscrierea, conturile și clipurile (modulul 32), motorul de montaj din browser (modulul 31) și Creație (modulul 30). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele din secțiunea 7:
> 1. Colecția `fan_studio` și tipurile din 4.1 (trimitere, numărătoare, setări), cu valorile implicite din 4.1.3, și cele patru șabloane din 4.2 (FRS-01, FRS-02, FRS-03).
> 2. Regulile de domeniu: fișierul (FRS-10, FRS-11), cheia (FRS-12, 5.11.2), trimiterea cu repetarea (FRS-15, FRS-16, FRS-17), decizia (FRS-18 până la FRS-21), postarea (FRS-22, FRS-23), dreptul de descărcare (FRS-24), limita zilnică și ziua în București (FRS-06 până la FRS-09, 5.11.1), ștergerea (FRS-31, 5.11.5), listele (FRS-26 până la FRS-29). Scrie testele grupurilor 7.3, 7.6, 7.7, 7.8 și 7.9 din datele din 4.6 și fă-le să treacă.
> 3. Stocarea fișierelor din memorie cu adrese semnate (FRS-33, FRS-34, 4.5) și rutele `POST /api/studio/upload` (două faze, 5.3), `GET /api/studio/download/<id>` (5.4) și `/api/studio/blob/<cheie>` (5.5), cu accesul din FRS-04, FRS-05, FRS-48 și 2. Grupurile 7.1, 7.4 și 7.5 trebuie să treacă.
> 4. Operațiile de server din 5.6 (înscriere, numărare, postare) și 5.7, 5.8 (decizie, setări), fiecare găsind fanul și rolul numai din sesiune (FRS-04).
> 5. Carcasa studioului, fontul de afiș Anton, filele, grila de șabloane, bara „Ce vrei să faci?” cu potrivirea din 5.10 și galeria (3.1 până la 3.5, FRS-35, FRS-40, FRS-41, FRS-45, FRS-50, FRS-51, FRS-52). Textele sunt cele din 3, în ambele limbi, fără liniuță lungă. Grupul 7.2 trebuie să treacă. Fă clipurile exemplu, afișele și videoul lat de demo conform 4.6.4 (din clipuri desenate de tine, fără persoane reale).
> 6. Spațiul de lucru al fanului (3.6) cu motorul „Vertical din orizontal” (5.11.3, 5.13.1, 3.8, FRS-36, FRS-37), motorul de montaj (3.7, 5.13.2, FRS-38, FRS-39, 5.12), caseta de trimitere și înscrierea (3.6.1, FRS-30). Grupurile 7.11, 7.12 și 7.13 trebuie să treacă.
> 7. Pagina echipei `/consola/studio/fani` cu filele, aprobarea, galeria, setările, invitația marketingului (3.9) și spațiul de lucru al echipei `/consola/studio/fani/<șablon>` (3.10, FRS-42, FRS-43, FRS-44), plus legăturile din meniuri (3.0, grupul 7.16) și pasul „clipul” al prezentării (grupul 7.14).
> 8. Cadrul „Creație” (5.14, FRS-46) și modul „post de departament” (FRS-47), legate de modulul 30. Grupul 7.15 trebuie să treacă.
> 9. Stocarea online cu Supabase (6.1, bucketul `studio` creat la prima urcare) și ștergerea prin ruta planificatorului (5.9), fără să tipărești vreo valoare secretă.
> 10. Scenariul de browser 41 (grupul 7.17), cu cele șapte scenarii în ordine.
>
> Reguli care nu se negociază: serverul găsește fanul și rolul numai din sesiune, niciodată din ce trimite browserul; cheia fișierului o face serverul; la pasul „gata” se verifică fișierul real din stocare (FRS-14); fanul descarcă doar clipul lui aprobat sau postat (FRS-24); limita zilnică se numără la începutul randării (FRS-08); „Mesajul artistului” nu ajunge la fani (FRS-02); postul de departament vede doar „Creație”, fără uneltele de schimbat fața (FRS-47); niciun text cu liniuță lungă; fiecare text nou în română și engleză; nu inventa clipuri, numere sau nume (FRS-51). Nu copia cod dintr-o aplicație veche: tot ce scrii se scrie în timpul evenimentului.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.6, și termină abia când toate trec.

## 9. Prioritate la demo

**Bonus.** Studioul fanului arată partea „publicului implicat” a demonstrației: un fan face singur, în browser, un clip vertical, îl trimite, echipa îl aprobă, fanul îl postează și clipul intră în campania de clipuri. Nu e nevoie pentru ca restul aplicației să meargă, dar este una dintre puținele părți în care juriul vede un rezultat video făcut pe loc. Pentru scenă există butonul „Fă un clip în Studio” al pasului „clipul” din prezentare (modulul 36), care deschide studioul echipei și face singur un clip vertical în câteva secunde.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | colecția `fan_studio`, cele patru șabloane, pagina `/frontrow/studio` cu grila și galeria, spațiul de lucru cu motorul „Vertical din orizontal”, trimiterea cu stocare din memorie (două faze), pagina echipei cu „De aprobat” și „Toate clipurile”, aprobarea și respingerea cu motiv, descărcarea, postarea cu link, accesul pe roluri, pasul de scenă `?demo=1` cu clip făcut singur | 4 ore |
| Bun | limita zilnică și setările, șabloanele „Montaj pe ritm” și „Clip pentru campanie” (motorul din modulul 31), înscrierea în campanie din studio, bara „Ce vrei să faci?”, fontul de afiș, clipurile exemplu și afișele, textele în ambele limbi, grupurile de teste 7.1 până la 7.14 | plus 3 ore |
| Complet | stocarea online cu Supabase și adrese semnate, ștergerea la 30 de zile prin planificator, cadrul „Creație” cu modul „post de departament”, invitația marketingului, scenariul de browser 41 complet, grupurile 7.15 și 7.16 | plus 3 ore |
