# Modulul 29: Studio pentru artiști

Prioritate la demo: **important**. Depinde de: [01 Poarta și rolurile](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md). Folosește și: [06 Structura și deciziile](06-structura-decizii.md) (posturile „Head of Social” și echipa „Creatori”, registrul deciziilor), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (atribuirea către șeful Social Media și firul ei), [19 Logistică și program](19-logistica-program.md) (programul, drumul și sarcinile din pagina artistului), [21 Siguranța publicului](21-siguranta-publicului.md) (anunțul artistului: „Întârzii” și „Nu mai pot ajunge”), [26 Frontrow nucleu](26-frontrow-nucleu.md) (misiunile din `/artist/<act>/misiuni`), [32 Campanii de clipuri](32-campanii-clipuri.md) (campaniile la care se leagă un clip și blocul „Fanii tăi”), [33 Bucla](33-bucla.md) (linkul urmărit al unui clip aprobat), [37 Regie și scenarii](37-regie-scenarii.md) (motorul de scenarii care rulează scenariul din secțiunea 5.10). Module vecine, separate: [28 Frontrow, studioul fanilor](28-frontrow-studio-fani.md), [30 Creație](30-creatie.md) (Spark și Synapse), [31 Jackpot UGC](31-jackpot-ugc.md), [35 Mesajul artistului](35-mesaj-artist.md).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde există varianta engleză, ea e dată lângă cea română. `<...>` într-un text este un loc rezervat, descris în cuvinte. „Sesiunea” este identitatea autentificată (proprietar, organizator, post sau artist). Numele cu litere mici și liniuță jos (de exemplu `scan_id`, `studio_clips`) sunt nume de câmpuri sau de colecții, adică denumiri pe care le alegem noi; nu sunt cod. Valorile `data-testid` sunt date ca să poată fi scrise aceleași teste de browser. Codurile de eroare în MAJUSCULE (de exemplu `NOT_ENTITLED`) sunt valori din răspunsurile API și se copiază exact. Orice moment din text e în UTC, afișat ca `AAAA-LL-ZZ HH:mm` (primele 16 caractere ale momentului ISO, cu spațiu în loc de „T”), dacă nu scrie altfel.

## 1. Scop

Studio pentru artiști este fluxul prin care un artist lasă ca festivalul să facă „machete” de clipuri cu numele lui, iar echipa de social media le aprobă înainte de orice. Totul e **simulat și marcat ca atare**: nu se antrenează niciun model, nu se face niciun video, nu se apelează niciun serviciu din afară, nu se publică nimic pe niciun cont. Ce e real este lanțul de responsabilitate: acordul artistului (cu text, versiune și dată), aprobările, retragerea acordului, jurnalul și deciziile din registru.

Modulul face, în ordine:

1. **Acordul artistului** (pasul 1): artistul citește un text de consimțământ, bifează și îl dă; se păstrează scopul, textul exact, versiunea și data. Îl poate retrage oricând.
2. **Scanarea** (pasul 2): artistul trimite exact trei imagini, descrise doar prin nume, mărime și amprentă SHA-256 (imaginile nu pleacă din browser); fie cele trei imagini abstracte de test ale proiectului, fie trei cadre din cameră.
3. **Hotărârea organizatorului** asupra scanării (aprobă sau respinge cu motiv). O aprobare face „modelul” artistului (un identificator și un nume), care „se antrenează” simulat: 6 secunde de pauză, apoi 45 de secunde, apoi e gata. Stările „în antrenare” și „gata” se calculează din ceas, nu se scriu.
4. **Cererea de clip** a echipei de conținut (postul-echipă „Creatori” din departamentul 74): alege un artist cu model gata (vede doar numele), piesa, formatul (TikTok sau Instagram), stilul și textul; motorul simulat desenează o machetă deterministă: mișcare abstractă, numele artistului ca text, eticheta „machetă de demo · conținut generat cu AI”, niciodată o față.
5. **Trimiterea la aprobare**: ciorna devine o atribuire către șeful Social Media (postul „Head of Social”), într-un fir de discuție.
6. **Hotărârea șefului Social Media**: aprobă sau respinge (respingerea cere motiv și se întoarce ca mesaj în fir; clipul se poate retrimite). Ambele sunt decizii în registrul deciziilor. La aprobare clipul primește linkul lui urmărit către magazin ([33 Bucla](33-bucla.md)).
7. **Programarea publicării (simulat)**: scrie o înregistrare și o linie de jurnal, nimic altceva. Un clip programat al cărui moment a trecut se arată „Publicat (simulat)”.
8. **Legarea de o campanie** ca „material oficial”: o legătură pe clip, campania nu se atinge.
9. **Retragerea acordului**: modelul se marchează retras, clipurile neaprobate și cele doar programate se opresc, un clip aprobat nu se mai poate programa, iar linkul lui urmărit încetează să mai conteze. Înregistrările rămân.
10. **Pagina artistului** `/artist/<act>` (și acasă rolului artist): programul lui, drumul, sarcinile, „Fanii tăi”, cardul Studio (pașii 1 și 2, starea, clipurile aprobate despre el, retragerea) și formularul „Anunță organizatorul”.
11. **Scenariul** „De la scanare la clip aprobat” (nouă pași), care parcurge tot fluxul de mai sus prin aceleași operații ca oamenii.

Spark și Synapse (modurile uneltelor de imagine, video și audio) **nu fac parte din acest modul**: ele sunt în studioul fanilor și al echipei (`/frontrow/studio`, `/consola/studio/fani`), adică în [30 Creație](30-creatie.md) și [28 Frontrow, studioul fanilor](28-frontrow-studio-fani.md). Pagina `/consola/studio` nu are nicio legătură cu ele în afară de linkul „Studioul fanilor” din panoul din dreapta.

### Non-scopuri

- Nu se antrenează niciun model, nu se face imagine sau video, nu se folosește GPU. Locul pentru un „motor propriu” (LoRA pe GPU) există ca interfață și **refuză zgomotos** dacă e ales: nu se preface. Doar motorul simulat e în uz.
- Codul Studio nu face nicio cerere în afara aplicației și nu importă nicio bibliotecă de serviciu extern (Anthropic, ElevenLabs, HeyGen, Replicate, OpenAI). Un test de arhitectură citește fișierele și verifică.
- „Programează publicarea” nu atinge niciun cont, nu trimite nimic nicăieri.
- Imaginile unei scanări nu ajung niciodată în magazie, în jurnal sau pe server: nici octeți, nici adrese de imagine, nici miniaturi.
- Modulul nu hotărăște singur nimic despre bani, drepturi sau publicare reală. Textul acordului e „text de demo, neverificat juridic”.
- Încărcările de fișiere (rutele `/api/studio/upload`, `/api/studio/blob/<cheie>`, `/api/studio/download/<id>`) **nu sunt ale acestui modul**: servesc clipurile pe care le trimit fanii spre aprobare și sunt descrise în [28 Frontrow, studioul fanilor](28-frontrow-studio-fani.md); galeria Creație le folosește și ea ([30 Creație](30-creatie.md)). Studio pentru artiști nu încarcă niciun fișier.
- Ideile de clipuri Jackpot UGC, montajul în browser, clipurile de montaj și formularele lor sunt în [31 Jackpot UGC](31-jackpot-ugc.md); acest modul doar le arată în aceleași liste și le aprobă prin aceleași operații.
- Mesajul video al artistului (avatar, voce) este în [35 Mesajul artistului](35-mesaj-artist.md). Pagina `/artist/<act>` are o variantă pentru „artistul demo” al acelui modul (secțiunea 3.2.7), dar conținutul ei nu e aici.
- Regulile anunțului artistului (întârziere, anulare, hotărârea organizatorului, sarcinile echipelor) sunt în [21 Siguranța publicului](21-siguranta-publicului.md); aici e doar afișarea lui pe pagina artistului și formularul.
- Nu există o scriere pentru ștergerea unui acord, a unei scanări sau a unui model: ele doar se marchează (retras, respins).

## 2. Cine îl folosește

Detalii generale de acces: [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01 Poarta și rolurile](01-poarta-roluri-qr.md).

| Rol (sesiune) | Acces | Ce vede și face în Studio | Limite |
|---|---|---|---|
| Proprietar (parola) | tot | Pe `/consola/studio`: toate cele patru carduri; face tot fluxul sub numele „Proprietar”, scriind ca postul-birou al lui Event Control (postul „Manager Event Control”, iar dacă nu există, „Director general”). Cu `?ca=<id post>` vede pagina exact cum o vede acel post. Pe `/artist/<act>`: poate da acordul, trimite scanarea, retrage și raporta pentru orice act. | `?ca=` doar îngustează: niciodată mai mult decât proprietarul |
| Organizator (cod QR) | `/consola/studio` și toate operațiile Studio de citire și hotărâre; nu are acces la `/artist/...` (poarta dă 403) | Vede coada „Scanări de aprobat” și pe cele hotărâte, aprobă sau respinge scanări, citește toate clipurile, poate lega un clip aprobat de o campanie. Nu cere clipuri, nu aprobă clipuri, nu programează. Scrie sub numele „Organizator”, ca postul-birou. | Nu poate apela acordul, scanarea, retragerea (sunt ale artistului) |
| Șeful Social Media (sesiune de post: „Head of Social”, șeful departamentului 74) | `/consola/studio` | Vede „Clipuri de aprobat”, lista clipurilor (toate), le aprobă, respinge, programează, leagă de campanie. Citește lista modelelor gata (doar identificator și nume). | Nu vede scanările, nu cere clipuri |
| Echipa de conținut (sesiune de post din echipa „Creatori” a departamentului 74: „Creator Partnerships Lead”, „Agent creatori”, „Editor conținut live”) | `/consola/studio` | Vede „Artiști cu model gata” (doar numele) și formularul de cerere, ciornele și clipurile echipei; trimite la aprobare și retrimite. | Nu aprobă, nu vede scanările, acordurile, fișierele sau calea modelului |
| Orice alt post | poarta lasă să treacă `/consola/studio`, dar pagina dă 404 | nimic | rolul lui nu deschide Studio (STU-03) |
| Artist (cod QR cu actul în sesiune) | acasă lui `/artist/<act>` și `/artist/<act>/misiuni`, plus imaginile `/studio/scan-demo-N.svg` | Doar actul lui: textul acordului, pașii, starea scanării și a modelului, clipurile lui aprobate (și clipurile Jackpot și de montaj despre el, în stările permise), retragerea, anunțul către organizator. | Nu vede `/consola/studio` (403), nu vede alt act (403), nu vede motivul unei respingeri de clip |
| Marketing (cod QR) | poarta lasă `/consola/studio` și `/api/studio`, acasă lui e `/consola/studio/fani` | Lucrează în studioul fanilor ([28](28-frontrow-studio-fani.md)). Pe `/consola/studio` pagina dă 404, pentru că rolul „marketing” nu are un post Studio. | Nicio operație GraphQL |
| Client, echipă | nimic din Studio | 403 la `/consola/studio` și la `/artist/...` | |

Roluri în cuvinte, cum le calculează modulul pentru fiecare sesiune (STU-03): proprietarul are organizator, creator și șef; organizatorul are organizator și citește clipurile; un post are „creator” dacă postul e în echipa „Creatori” și „șef” dacă e postul de șef al departamentului 74; artistul are doar actul lui.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (4), capturate din aplicația de referință:

- [/artist/[act] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=102-2) · 1440x1971 · pagina 10 Public și altele
- [/artist/[act]/misiuni · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=103-2) · 1440x900 · pagina 10 Public și altele
- [/artist/[act] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=146-2) · 375x2556 · pagina 10 Public și altele
- [/artist/[act]/misiuni · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=147-2) · 375x812 · pagina 10 Public și altele
<!-- figma-end -->

Unde apare: în meniul consolei, grupul „Fani și conținut”, intrarea „Studio” (către `/consola/studio`), lângă „Studio fani”, „Clipuri”, „Bucla”, „Frontrow”, „Mesajul artistului”, „Recomandări”, „Suport” ([03 Cadrul aplicației](03-cadru-limba-tur.md)). Titlul filei: „Studio · Cue Drop” (pe pagina de consolă), „Pagina artistului · Cue Drop” / „The artist's page · Cue Drop”, „Misiuni Frontrow · Cue Drop” / „Frontrow missions · Cue Drop”.

Regulă comună de text: ecranele Studio nu conțin liniuță lungă (nici cea lungă, nici cea medie, ca pauză); un test verifică randarea cardului artistului. Mesajele de eroare venite din domeniu sunt **doar în română** (nu se traduc); mesajele de reușită și etichetele se traduc RO/EN.

### 3.1 `/consola/studio`: „Studio pentru artiști” (consolă)

Scop: locul unde organizatorul hotărăște scanările, echipa de conținut cere clipuri, șeful Social Media le aprobă și le programează. Fiecare rol vede doar cardurile lui.

**Încărcare.** Pagina se încarcă în flux: până vine conținutul se arată scheletul de pagină (aceeași componentă de schelet ca la celelalte pagini de consolă). Datele se citesc proaspăt la fiecare cerere (modelele și clipurile se mișcă în timp).

**Fără drept.** Sesiune fără drept (client, artist, echipă): poarta dă 403 înainte de pagină. Sesiune care trece de poartă dar nu deschide Studio (alt post, marketing): 404.

#### 3.1.1 Antet (de sus în jos)

| Element | RO | EN | Poziție și acțiune |
|---|---|---|---|
| Firimituri (nav, `aria-label` „Pagina”) | „Event Control” / „Studio” | la fel | „Event Control” e legătură către `/control`; „Studio” e pagina curentă (`aria-current`) |
| Titlu h1 | „Studio pentru artiști” | „Studio for artists” | |
| Subtitlu | prima propoziție din textul „Motor simulat”: „Motor simulat: nu se antrenează niciun model, nu se face niciun video și nu se apelează niciun serviciu din afară.” | „Simulated engine: no model is trained, no video is made and no outside service is called.” | Se taie la primul „. ” (punct urmat de spațiu), punctul rămâne în prima parte |
| Buton secundar „Event Control” | „Event Control” | la fel | dreapta antetului, `data-testid="head-control"`, legătură către `/control` |
| Buton principal | „Fă un clip în Montaj” | „Make a clip in the montage” | dreapta antetului, după „Event Control”; legătură către `/consola/studio/jackpot/montaj` (cu `?ca=<id>` dacă proprietarul privește ca un post). Apare pentru orice sesiune care deschide Studio. |

Textul întreg „Motor simulat” (cu `{mark}` înlocuit cu „machetă de demo · conținut generat cu AI” sau „demo mock-up · AI-generated content”): „Motor simulat: nu se antrenează niciun model, nu se face niciun video și nu se apelează niciun serviciu din afară. Clipurile sunt machete de mișcare abstractă cu numele artistului ca text și poartă mereu „{mark}”. „Programează publicarea” scrie o înregistrare și o linie de jurnal, nimic altceva. Date de test.” EN: „Simulated engine: no model is trained, no video is made and no outside service is called. The clips are mock-ups of abstract motion with the artist's name as text, and always carry “{mark}”. “Schedule publishing” writes a record and a journal line, nothing else. Test data.” Partea de după prima propoziție stă în „Cum funcționează” (3.1.4).

#### 3.1.2 Rândul de cifre (`data-testid="figure-row"`)

Sub antet, un rând de plăci (două pe linie pe telefon). Fiecare placă are eticheta mică deasupra și numărul mare dedesupt; e o legătură către cardul numărat (salt în aceeași pagină). Plăcile apar doar dacă sesiunea vede cardul:

| Etichetă RO | EN | Număr | Legătură | Apare pentru |
|---|---|---|---|---|
| „Scanări de aprobat” | „Scans to approve” | scanările în stare „primită” | `#scan-queue` | organizator (și proprietar) |
| „Artiști cu model gata” | „Artists with a model ready” | modelele gata | `#clip-request` | creator (și proprietar) |
| „Clipuri de aprobat” | „Clips to approve” | clipurile „trimis” | `#approval-queue` | șef (și proprietar) |
| „Clipurile” | „The clips” | toate clipurile vizibile sesiunii (inclusiv cele de aprobat) | `#clip-list` | oricine citește clipuri |

Un număr gol (zero nu e gol: zero se arată „0”) nu apare niciodată inventat. Dacă nicio placă nu se aplică (nu se poate întâmpla pentru o sesiune care deschide Studio), rândul nu se randează.

#### 3.1.3 Coloana principală: patru carduri, în ordinea asta

Coloana principală și panoul din dreapta (3.1.4) stau pe două coloane, iar sub 1360 px pe o coloană, panoul din dreapta după conținut. Cardurile au `scroll-margin` ca saltul din cifre să nu le ascundă.

**A. Cardul „Scanări de aprobat”** (doar organizator și proprietar): `id="scan-queue"`, `data-testid="scan-queue"`, `aria-label` „Scanări” / „Scans”. Titlu h2 „Scanări de aprobat” / „Scans to approve”.

- Gol: „Nicio scanare nu așteaptă.” / „No scan is waiting.”
- Altfel, o listă, cea mai veche scanare prima (ordine crescătoare după momentul trimiterii). Fiecare element (`data-scan=<id scanare>`) are:
  1. Rând cu numele artistului (aldin) și, mic, „trimisă la <AAAA-LL-ZZ HH:mm>” / „sent at <...>”.
  2. „Fișiere (doar nume, mărime și amprentă): <fișier>; <fișier>; <fișier>.” / „Files (name, size and fingerprint only): ...”, unde fiecare fișier e „<nume>, <mărime> octeți, <primele 12 caractere ale amprentei>…” / „<name>, <size> bytes, <...>…”, despărțite prin „; ”.
  3. „Acord <id acord>, versiunea <versiune>, dat la <moment>. Scop: <scopul acordului>” / „Consent <id>, version <version>, given at <...>. Purpose: <...>”.
  4. Două formulare unul lângă altul (o coloană sub 640 px): butonul principal „Aprobă scanarea” / „Approve the scan” (trimite imediat) și butonul de pericol „Respinge” / „Reject”, care deschide dialogul 3.1.6 („Respingi scanarea?”, câmpul „Motivul (îl vede artistul)”).
  5. Sub fiecare formular, rezultatul ultimei acțiuni: mesaj de reușită (`role="status"`, verde) sau de eroare (`role="alert"`, roșu).
- Dacă există scanări hotărâte: h3 „Hotărâte” / „Decided” și o listă mică, cea mai nou trimisă prima; fiecare rând: „<artist>: <stare><, motiv dacă e respinsă între paranteze><, de <cine a hotărât>>.” De exemplu „Duo Umbrela Roșie: Aprobată de organizator, de Organizator.” Starea e eticheta de stare a scanării (3.1.8).

**B. Cardul „Artiști cu model gata”** (doar creator și proprietar): `id="clip-request"`, `data-testid="clip-request"`, `aria-label` „Cere un clip” / „Ask for a clip”. Titlu h2 „Artiști cu model gata” / „Artists with a model ready”.

- Gol (niciun model gata): „Niciun artist nu are modelul gata. Apare aici după ce organizatorul aprobă scanarea și trece timpul de antrenare simulat.” / „No artist has a model ready. One appears here after the organiser approves the scan and the simulated training time has passed.”
- Altfel: o linie „Vezi doar numele: imaginile și acordul rămân la organizator.” / „You see only the names: the images and the consent stay with the organiser.” și formularul (două coloane de la 640 px în sus):

| Etichetă RO | EN | Câmp | Reguli |
|---|---|---|---|
| „Artistul” | „The artist” | listă de alegere `model`, o opțiune pentru fiecare model gata (valoarea: id-ul modelului, textul: numele artistului), cel mai nou model primul | obligatoriu |
| „Piesa” | „The song” | text `track`, substituent „Numele piesei” / „The name of the song” | obligatoriu, cel mult 80 de caractere |
| „Formatul” | „The format” | listă `format`: „TikTok (9:16)”, „Instagram (4:5)”; implicit prima | |
| „Stilul” | „The style” | listă `style`: „În stil UGC, de la un fan” / „UGC style, from a fan”, „Energie de concert” / „Concert energy”, „Versuri pe ecran” / „Lyrics on screen”, „Minimal” / „Minimal”; implicit „În stil UGC, de la un fan” | |
| „Textul clipului” | „The text of the clip” | zonă de text `text`, 2 rânduri, pe toată lățimea | obligatoriu, cel mult 200 de caractere |

Buton „Fă ciorna” / „Make the draft”. Rezultat sub buton. La reușită: „Ciorna e făcută. Trimite-o la aprobare când e gata.” / „The draft is made. Send it for approval when it is ready.”

**C. Cardul „Clipuri de aprobat”** (doar șef și proprietar): `id="approval-queue"`, `data-testid="approval-queue"`, `aria-label` „De aprobat” / „To approve”. Atribute pentru turul ghidat ([03 Cadrul aplicației](03-cadru-limba-tur.md)): `data-tour="approval"`; `data-tour-empty="true"` când nu așteaptă niciun clip; `data-tour-done="true"` când nu așteaptă niciun clip dar cel puțin unul a fost deja aprobat (starea cozii: „așteaptă”, „aprobat” sau „nimic”; secțiunea 5.7). Titlu h2 „Clipuri de aprobat” / „Clips to approve”.

- Gol: blocul `data-testid="approval-empty"`: „Niciun clip nu așteaptă aprobarea. Un clip ajunge aici abia după ce cineva îl face în Montaj și îl trimite la aprobare. Nu punem aici unul inventat.” / „No clip is waiting for approval. A clip gets here only after someone makes it in the montage and sends it for approval. We do not put a made-up one here.” și dedesubt legătura „Fă un clip în Montaj” / „Make a clip in the montage” către `/consola/studio/jackpot/montaj` (cu `?ca=` dacă e cazul).
- Altfel: lista clipurilor „trimis”, cel mai nou cerut primul; fiecare e un „card de clip” (3.1.5) cu, în coloana din dreapta, două formulare: „Aprobă clipul” / „Approve the clip” și „Respinge” (dialog „Respingi clipul?”, câmpul „Motivul (ajunge la cel care l-a cerut)” / „The reason (it reaches whoever asked for it)”).

**D. Cardul „Clipurile”** (oricine citește clipuri: organizator, creator, șef, proprietar): `id="clip-list"`, `data-testid="clip-list"`, `aria-label` „Clipurile” / „The clips”, `data-tour="clips"`, `data-tour-empty="true"` când niciun clip nu are link urmărit. Titlu h2 „Clipurile” / „The clips”.

- Când niciun clip nu are link urmărit (inclusiv lista goală): blocul `data-testid="tracked-empty"`: „Niciun clip aprobat încă. Un link urmărit apare abia după ce un om aprobă un clip, așa că deocamdată nu există niciunul. Nu arătăm unul inventat.” / „No clip is approved yet. A tracked link appears only after a person approves a clip, so there is none yet. We do not show a made-up one.”, apoi o listă cu doi pași: legătura „Fă un clip în Montaj” / „Make a clip in the montage” și „Apoi aprobă-l” / „Then approve it”; al doilea e legătură către `#approval-queue` dacă sesiunea e a șefului sau a proprietarului, altfel doar text estompat.
- „Niciun clip încă.” / „No clip yet.” (`st.list.none`) există ca text, dar nu se poate vedea niciodată: lista goală înseamnă „niciun link urmărit”, deci apare doar blocul de mai sus. Un constructor nu trebuie să o arate în acel caz.
- Altfel, lista clipurilor (cel mai nou cerut primul; pentru șef și proprietar, **fără** clipurile „trimis”, care sunt în cardul C), fiecare un card de clip (3.1.5) plus, sub el, formulare după stare și rol:
  - creator (și proprietar) și starea „Ciornă” sau „Respins”: formular fantomă cu butonul „Trimite la aprobare” / „Send for approval” (pentru „Respins”: „Retrimite la aprobare” / „Send for approval again”).
  - șef (și proprietar) și starea „Aprobat”: formular „Programează publicarea (simulat)” / „Schedule publishing (simulated)” cu câmpul „Când” / „When” (`datetime-local`, obligatoriu, `name="at"`, valoare implicită: ora serverului peste o oră, în forma `AAAA-LL-ZZTHH:mm`, scrisă în ora locală a serverului); aranjat „câmp, buton” pe o linie de la 640 px.
  - șef sau organizator (și proprietar), stare „Aprobat”, „Programat” sau „Publicat”, clip fără campanie legată și cel puțin o campanie în aplicație: formular fantomă „Leagă de campanie” / „Link to a campaign” cu lista „Material oficial pentru campania” / „Official material for the campaign” (o opțiune pe campanie: valoarea id-ul, textul titlul campaniei).

#### 3.1.4 Panoul din dreapta (`data-testid="studio-aside"`)

Titlu h2 „Detalii și acțiuni” / „Details and actions”. Plăci-legătură (titlu, o linie, săgeată):

| Titlu RO / EN | Sub RO / EN | Către | `data-testid` | Apare |
|---|---|---|---|---|
| „Studioul fanilor” / „Fans' studio” | „Clipurile fanilor, șabloanele și aprobarea, într-un singur loc.” / „The fans' clips, the templates and the approval, in one place.” | `/consola/studio/fani` | `fanstudio-link` | mereu |
| „Jackpot UGC” / „Jackpot UGC” | „Un lot de clipuri verticale dintr-o piesă.” / „A batch of vertical clips from one song.” | `/consola/studio/jackpot` (cu `?ca=`) | `jackpot-link` | mereu |
| „Bucla” / „The Loop” | „De la bilet la clip și înapoi la bilet: ce a adus fiecare clip aprobat în magazinul de demo.” / „From ticket to clip and back to ticket: what each approved clip brought to the demo shop.” | `/consola/bucla` (cu `?ca=`) | fără | mereu |

Apoi un bloc pliat, `<details>` închis implicit, cu rezumatul „Cum funcționează” / „How it works”, care conține: (1) restul textului „Motor simulat”, de după prima propoziție (3.1.1), și (2) rândul echipei: „Șeful Social Media: <titlul postului> (<titularul>). Echipa de conținut: echipa „Creatori” a departamentului Social și creatori (<titlurile posturilor echipei, despărțite prin „, ”>); structura nu are o echipă „Content Creation”.” / „Head of Social Media: <...>. Content team: the “Creators” team of the Social and creators department (<...>); the structure has no “Content Creation” team.” Dacă postul de șef nu există în structură, în loc de „<titlul postului> (<titularul>)” se scrie „nu există în structură” / „not in the structure”.

#### 3.1.5 Cardul unui clip (în cardurile C și D)

Un element de listă (`li`) cu `data-clip=<id clip>` și `data-status=<starea citită>`; coloană de previzualizare la stânga (9 rem) și text la dreapta de la 640 px în sus, una peste alta sub 640 px.

*Clip obișnuit* (cerut din Studio):

1. Previzualizarea desenată a machetei (3.4), lățime 9 rem, colțuri rotunjite.
2. Rând aldin: „<artist> · <piesa>”. Dacă e clip Jackpot: după el insigna „Jackpot UGC”.
3. Linie estompată: clip obișnuit: „<format>, <stil>. „<text>”” (de exemplu „TikTok (9:16), În stil UGC, de la un fan. „Vine vara””); clip Jackpot (`data-testid="jackpot-line"`): „Jackpot, <format>, <secunde> s. Hook: „<text>”. Descriere: <descrierea conceptului> <etichetele cu # în față, despărțite prin spațiu>” (EN: „Jackpot, ..., Caption: ...”). Detaliile Jackpot sunt în [31](31-jackpot-ugc.md).
4. Doar la Jackpot (`data-testid="jackpot-edit-note"`): „Creat de <Claude | varianta locală>. <nota de montaj> <eticheta AI>.” / „Made by <Claude | the local version>. ...”.
5. Linie cu insigna de stare și, lângă ea, marca: insigna spune starea („Ciornă”, „Trimis la aprobare”, „Aprobat”, „Respins”, „Programat (simulat)”, „Oprit”, „Publicat (simulat)”; EN în 3.1.8), cu tonul: ciornă neutru, trimis avertisment, aprobat succes, respins avertisment, programat accent, oprit neutru, publicat succes; marca: „machetă de demo · conținut generat cu AI” / „demo mock-up · AI-generated content”.
6. Doar la „Respins”: „Respins: <motiv>” / „Rejected: <reason>” (ton de avertisment). Doar dacă are motiv de oprire: „Oprit: <motiv>” / „Stopped: <reason>”.
7. Dacă e legat de o campanie: „Material oficial în campania <id campanie>.” / „Official material in the campaign <id>.”
8. Urma (`data-testid="trail"`), o singură propoziție compusă, în această ordine, despărțite prin spațiu: „Cerut de <cine> (<moment>).” / „Asked by <who> (<at>).”; dacă a fost hotărât: „Hotărât de <cine> (<moment>).” / „Decided by ...”; „Pe acordul <id acord>, versiunea <versiune>.” / „On consent <id>, version <version>.”; dacă are decizie: „Decizia <id decizie>.” / „Decision <id>.”; dacă e programat: „Programat de <cine> pe <moment programat>.” / „Scheduled by <who> for <at>.”
9. Dacă clipul are link urmărit: linia „Link urmărit către magazin: /c/<cod> · <n> deschideri, <n> în coș, <n> comenzi” (`data-testid="clip-tracked"`, legătura `data-testid="clip-tracked-link"`; textul din [33 Bucla](33-bucla.md): „Link urmărit către magazin” / „Tracked link to the shop”, „<n> deschideri, <n> în coș, <n> comenzi” / „<n> opens, <n> in cart, <n> orders”).
10. Formularele din 3.1.3.

*Clip de montaj* (`data-kind="montage"`): previzualizarea e playerul din [31](31-jackpot-ugc.md) (clipul video e pe dispozitivul care l-a făcut, nu pe server), apoi doar urma și formularele. Coloana de previzualizare e de 11 rem.

#### 3.1.6 Dialogul de respingere (scanare sau clip)

Buton „Respinge” / „Reject” (pericol). La apăsare se deschide un dialog modal (`role="alertdialog"`, fundal întunecat `data-testid="scrim"`, gestionare de focus: focusul pe „Renunț”, Tab rămâne în dialog, Escape și apăsarea pe fundal închid, focusul revine pe buton). Titlu: „Respingi scanarea?” / „Reject the scan?” sau „Respingi clipul?” / „Reject the clip?”. În dialog: eticheta „Motivul (îl vede artistul)” / „The reason (the artist sees it)” sau „Motivul (ajunge la cel care l-a cerut)” / „The reason (it reaches whoever asked for it)”, un câmp de text `reason`, obligatoriu, cel mult 300 de caractere, cu autofocus; Enter în câmp trimite (nu trimite formularul de pagină). Butoane: „Renunț” (închide) și „Respinge” (confirmă; **dezactivat cât motivul e gol sau doar spații**). La confirmare dialogul se închide, formularul se trimite cu câmpurile ascunse ale elementului și cu `reason`, iar rezultatul apare sub butonul „Respinge”.

#### 3.1.7 Stări ale paginii

| Stare | Ce se vede |
|---|---|
| Încărcare | scheletul de pagină |
| Eroare la o acțiune | sub formular, `role="alert"`: textul din domeniu (în română), de exemplu „O respingere are nevoie de un motiv, pe care artistul îl vede.” sau „Nu ești autentificat.” / „You are not signed in.” (sesiune pierdută) |
| Reușită la o acțiune | sub formular, `role="status"`: mesajul din 3.1.9 |
| Telefon (<768 px) | cifrele două pe linie; o singură coloană (panoul din dreapta sub conținut); formularele pe o coloană; cardurile de clip una peste alta |
| Fără drept | 403 la poartă sau 404 din pagină (secțiunea 2) |
| Proprietar cu `?ca=<id post>` | pagina arată exact ce vede acel post; câmpul ascuns `as` însoțește fiecare formular ca acțiunea să se facă tot ca acel post; legăturile din antet și din panou păstrează `?ca=` |
| `?ca=` la un post necunoscut | proprietarul vede ca „nimeni”: pagina dă 404 |

#### 3.1.8 Etichetele stărilor

Clip: „Ciornă” / „Draft”; „Trimis la aprobare” / „Sent for approval”; „Aprobat” / „Approved”; „Respins” / „Rejected”; „Programat (simulat)” / „Scheduled (simulated)”; „Oprit” / „Stopped”; „Publicat (simulat)” / „Published (simulated)”.

Scanare: „Primită, așteaptă organizatorul” / „Received, waiting for the organiser”; „Aprobată de organizator” / „Approved by the organiser”; „În antrenare (simulat)” / „Training (simulated)”; „Gata” / „Ready”; „Respinsă” / „Rejected”; „Consimțământ retras” / „Consent withdrawn”.

Formate: „TikTok (9:16)”, „Instagram (4:5)”. Stiluri: vezi 3.1.3 B.

#### 3.1.9 Mesajele de reușită ale acțiunilor consolei

| Acțiune | RO | EN |
|---|---|---|
| Aprobă scanarea | „Scanarea e aprobată. Modelul se pregătește (simulat).” | „The scan is approved. The model is getting ready (simulated).” |
| Respinge scanarea | „Scanarea e respinsă. Artistul vede motivul.” | „The scan is rejected. The artist sees the reason.” |
| Fă ciorna | „Ciorna e făcută. Trimite-o la aprobare când e gata.” | „The draft is made. Send it for approval when it is ready.” |
| Trimite la aprobare | „Clipul a plecat la șeful Social Media.” | „The clip went to the head of Social Media.” |
| Aprobă clipul | „Clipul e aprobat.” | „The clip is approved.” |
| Respinge clipul | „Clipul e respins. Motivul a ajuns în fir.” | „The clip is rejected. The reason reached the thread.” |
| Programează | „Publicarea e programată (simulat). S-a scris doar o înregistrare.” | „Publishing is scheduled (simulated). Only a record was written.” |
| Leagă de campanie | „Clipul e legat de campanie ca material oficial.” | „The clip is linked to the campaign as official material.” |

### 3.2 `/artist/<act>`: pagina artistului (acasă rolului artist)

Scop: tot ce are un artist de văzut și de făcut într-un singur loc: programul lui, drumul, sarcinile, fanii, Studio, anunțul către organizator. `<act>` este slugul actului (de exemplu `duo-umbrela-rosie`), codat în adresă. Pagina e îngustă, pe o coloană, cu bara live sus ([02 Magazia de date](02-magazie-date.md), sondajul live: pagina se reîmprospătează singură când se petrece ceva legat de actul lui, de exemplu răspunsul organizatorului).

**Acces.** Doar artistul acestui act și proprietarul pot deschide pagina; organizatorul nu (poarta dă 403 pentru calea `/artist/...`, deși regula de pagină l-ar lăsa). Artistul altui act: 403 de la poartă. Un act care nu e în program (nu are niciun interval): vezi 3.2.7.

**Încărcare:** scheletul de pagină. Datele se citesc proaspăt la fiecare cerere.

#### 3.2.1 Antet

| Element | RO | EN |
|---|---|---|
| Supratitlu | „Pagina artistului” | „The artist's page” |
| h1 | numele actului (de exemplu „Duo Umbrela Roșie”) | la fel |
| Subtitlu | „Date de test: actul și toți oamenii de aici sunt inventați.” | „Test data: the act and everyone here are made up.” |
| Text `data-testid="artist-edition"` | „Program demo pentru ediția 2027, cea din magazin. Actul e inventat: nu e un artist real și nu are legătură cu programul publicat al ediției 2026.” | „Demo programme for the 2027 edition, the one in the shop. The act is made up: it is not a real artist and has nothing to do with the published programme of the 2026 edition.” |

#### 3.2.2 Cardul „Anunțul tău” (doar dacă artistul are un anunț, oricare stare)

`aria-labelledby="raspuns"`, chenar de avertisment. h2 „Anunțul tău” / „Your message”. Dedesubt insigna stării anunțului: „Trimis, așteaptă răspunsul organizatorului” / „Sent, waiting for the organiser to answer” (ton avertisment, stare „nou”); „Organizatorul a hotărât, echipele lucrează” / „The organiser has decided, the teams are working” (accent, „in_lucru”); „Rezolvat” / „Resolved” (succes). Apoi propoziția: pentru anulare „Ai anunțat că nu mai poți ajunge (<motivul>).” / „You said you can no longer make it (<reason>).”, cu motivul „transport”, „sănătate”, „motive tehnice”, „alt motiv” / „transport”, „health”, „technical reasons”, „another reason” sau „fără motiv” / „no reason given”; pentru întârziere „Ai anunțat că întârzii cu <minute>.” / „You said you will be late by <minutes>.”, cu minutele scrise: 1 → „1 minut”, 2 până la 19 → „<n> minute”, apoi cu „de” pentru n modulo 100 egal 0 sau cel puțin 20 („20 de minute”, „100 de minute”, „120 de minute”, dar „105 minute”); în engleză „1 minute” e „1 minute” și restul „<n> minutes”. Dacă are notă: „ Nota ta: „<nota>”.” / „ Your note: "<note>".”. Dacă organizatorul a hotărât: „Organizatorul a hotărât: <opțiunea aleasă>.” / „The organiser has decided: <option>.” (opțiunea aleasă, cu glosarul programului în engleză). Regulile anunțului: [21](21-siguranta-publicului.md).

#### 3.2.3 Cardurile de date ale actului

Toate sunt `Card` cu titlu h2; datele vin din celelalte module (programul din [19](19-logistica-program.md), campaniile din [32](32-campanii-clipuri.md)), aici sunt doar afișate.

| Card (`aria-labelledby`) | Titlu RO / EN | Conținut |
|---|---|---|
| `program` | „Programul tău” / „Your programme” | pentru fiecare interval al actului: „<scena>, <8 iulie, 20:00> până la <21:00>” / „<stage>, <8 July, 20:00> to <21:00>” (începutul în forma „zi lună, HH:mm”, sfârșitul doar „HH:mm”); intervalul anulat are textul tăiat; sub el, după caz: „Modificat: înainte era <ora veche>.” / „Changed: it used to be <...>.” (mutat), „Concertul a fost anulat.” / „The concert has been cancelled.” (anulat), „Acest interval nu mai e al tău<, a fost al lui <act>>.” / „This slot is no longer yours<, it was <act>'s>.” (înlocuit) |
| `drum` | „Drumul tău” / „Your travel” | gol: „Nu e niciun transport legat de intervalul tău.” / „There is no transport tied to your slot.”; altfel pentru fiecare transport: „<eticheta>: pleacă din <de unde> pe <8 iulie, 20:30><, între paranteze furnizorul>.” / „<label>: leaves <from> on <...>...” |
| `sarcini` | „Ce așteaptă organizatorul de la tine” / „What the organiser expects from you” | gol: „Nicio sarcină legată de actul tău.” / „No task is tied to your act.”; altfel: titlul sarcinii (aldin) cu insigna „gata” / „done” dacă e făcută, „Responsabil: <cine>. Termen: <8 iulie 2027, 17:00>.” / „Responsible: <...>. Due: <...>.”, și dacă vine dintr-un contract: „Din contract: „<propoziția sursă>”” / „From the contract: "<...>"” |
| `fani` | „Fanii tăi” / „Your fans” | fără campanie deschisă: „Nicio campanie de clipuri nu e deschisă acum.” / „No clip campaign is open right now.”; altfel: „Campania: <titlu>. Materialele tale: <titlurile despărțite prin „; ” sau „niciunul încă” / „none yet”>.”, apoi numărul mare (`data-testid="views-artist"`, număr formatat pe limbă) urmat de „vizualizări la <un clip tăiat | n clipuri tăiate> din materialele tale. Vizualizările sunt simulate pentru demo.” / „views on <one clip | n clips> cut from your materials. The views are simulated for the demo.”; o listă numerotată cu cei mai buni cel mult cinci fani („<nume>: <vizualizări>”); „Timp cu artistul preferat: <nume (locul 1 în clasament) | încă nu îl are nimeni.>” / „Time with the favourite artist: <name (rank 1 on the leaderboard) | nobody has it yet.>” |

Cifrele din „Fanii tăi” se calculează ca în `artist_view` ([32](32-campanii-clipuri.md)): doar campania cu starea „live”; doar materialele legate de intervalele actului; doar clipurile eligibile ale campaniei cu materialul în acel set; vizualizările sunt ultima citire a fiecărui clip; fanii sunt ordonați după vizualizări descrescător, apoi după nume (ordine românească), primii cinci; un act fără material are zero, nu cifre inventate.

#### 3.2.4 Cardul Studio (`data-testid="studio-card"`, `aria-labelledby="studio"`)

Apare doar pentru artistul actului sau pentru proprietar (pentru oricine altcineva operația de citire e refuzată și cardul nu se randează). Este singura parte „Studio” a paginii.

Antet: h2 „Studio · modelul tău de demo” / „Studio · your demo model” și, în dreapta, o insignă de avertisment cu marca „machetă de demo · conținut generat cu AI” / „demo mock-up · AI-generated content”. Sub el: „Demo: nu se antrenează niciun model și nu se face niciun video. Un motor simulat desenează machete cu numele tău și mișcare abstractă. Nimic nu se publică nicăieri.” / „Demo: no model is trained and no video is made. A simulated engine draws mock-ups with your name and abstract motion. Nothing is published anywhere.”

**Pasul 1, acordul** (secțiune `data-testid="consent-step"`, `aria-labelledby="acord"`, apare când starea acordului nu e „dat”, adică „niciunul” sau „retras”):

1. h3 „Pasul 1 · Acordul” / „Step 1 · The consent”.
2. Dacă acordul a fost retras: „Ai retras acordul la <moment>. Dacă vrei, poți începe din nou.” / „You withdrew the consent at <...>. If you wish, you can start again.” (ton de avertisment).
3. „Scop:” (aldin) urmat de scopul: „Un model de demo al imaginii mele, folosit numai pentru clipuri-machetă aprobate de organizator și de șeful Social Media, marcate „conținut generat cu AI”.”
4. Textul acordului, într-un citat derulabil (`data-testid="consent-text"`, înălțime maximă 14 rem, derulare verticală, focusabil cu tastatura, rândurile păstrate): vezi 4.7 pentru text.
5. „Versiunea textului: studio-demo-2026-11-26. text de demo, neverificat juridic.” / „Version of the text: studio-demo-2026-11-26. text de demo, neverificat juridic.” (nota rămâne în română în ambele limbi).
6. Căsuță cu eticheta „Am citit textul de mai sus și sunt de acord.” / „I have read the text above and I agree.”
7. Buton „Dau acordul” / „I give my consent”: **dezactivat până se bifează căsuța** și cât o acțiune e în curs. Cât căsuța nu e bifată, lângă el stă „Bifează caseta ca să poți da acordul.” / „Tick the box to give your consent.” (legat de buton prin `aria-describedby`). La apăsare se cheamă acordul cu versiunea textului de pe ecran (STU-06).

**Acord dat** (`data-testid="consent-given"`, când starea e „dat”): „Acord dat la <moment> (versiunea <versiune>). Îl poți retrage oricând, mai jos.” / „Consent given at <...> (version <...>). You can withdraw it at any time, below.”

**Pasul 2, cele trei imagini** (secțiune `data-testid="scan-step"`, `aria-labelledby="scan"`, apare când acordul e „dat” și nu există o scanare vie, adică niciuna sau cea mai nouă e respinsă):

1. h3 „Pasul 2 · Cele trei imagini” / „Step 2 · The three images”.
2. Dacă cea mai nouă scanare e respinsă: `role="alert"`, „Scanarea anterioară a fost respinsă. Motivul: <motiv>” / „The previous scan was rejected. The reason: <reason>”.
3. Trei imagini de test alăturate (96 px, colțuri rotunjite), servite de la `/studio/scan-demo-1.svg`, `scan-demo-2.svg`, `scan-demo-3.svg`, cu textul alternativ „Imagine abstractă de test <n>, desenată în proiect” / „Abstract test image <n>, drawn in the project”. Descrierea imaginilor: 3.5.
4. Buton „Folosește cele 3 imagini de test” / „Use the 3 test images”: dezactivat cât o acțiune e în curs. Citește cele trei fișiere de pe server, calculează mărimea și SHA-256, trimite doar nume, mărime și amprentă.
5. Blocul „Sau din cameră” (`data-testid="camera-scan"`): 3.2.5.

**Unde a ajuns** (secțiune `data-testid="scan-status"`, `aria-labelledby="stare"`, apare când există o scanare vie: nici „respinsă”, nici „retrasă”):

1. h3 „Unde a ajuns” / „Where it stands”.
2. Insigna stării scanării (verde pentru „Gata”, accent pentru celelalte): „Primită, așteaptă organizatorul”, „Aprobată de organizator”, „În antrenare (simulat)” sau „Gata”.
3. „Fișiere: <nume> (<mărime> octeți), <nume> (...), <nume> (...). La server au ajuns numai numele, mărimea și amprenta.” / „Files: <name> (<size> bytes), ... Only the name, the size and the fingerprint reached the server.”
4. Dacă există model: „Modelul: <gata (simulat) | se pregătește (simulat) | retras>. Echipa de conținut îți vede doar numele.” / „The model: <ready (simulated) | getting ready (simulated) | withdrawn>. The content team sees only your name.”

Dacă cea mai nouă scanare e „retrasă” și nu se afișează pasul 2: „Scanarea e retrasă împreună cu acordul.” / „The scan is withdrawn together with the consent.” (ton de avertisment).

**Clipurile tale aprobate** (doar dacă are clipuri obișnuite, nici Jackpot, nici de montaj; `aria-labelledby="clipuri"`): h3 „Clipurile tale aprobate” / „Your approved clips”; listă orizontală cu elemente de 8 rem: previzualizarea clipului (3.4) și dedesubt „<piesa>: <starea>” cu starea „Aprobat”, „Programat (simulat)” sau „Publicat (simulat)”.

**Clipuri Jackpot despre tine** (doar dacă există; `data-testid="artist-jackpot"`, `aria-labelledby="jackpot"`): h3 „Clipuri Jackpot despre tine” / „Jackpot clips about you”; „Doar citire: vezi unde a ajuns fiecare clip la aprobare. Sunt machete în stil UGC, conținut generat cu AI, desenate din text și forme abstracte, fără chipul tău.” / „Read only: you see where each clip stands in the approval. They are UGC-style mock-ups, AI-generated content, drawn from text and abstract shapes, without your face.”; fiecare clip: planșa „telefon” din [31](31-jackpot-ugc.md) și „<piesa>: <starea aldin>”, `data-status=<stare>`. Starea poate fi, pentru Jackpot: „Trimis la aprobare”, „Aprobat”, „Respins”, „Programat (simulat)”, „Oprit”.

**Montaje** (`data-testid="artist-montage"`, doar dacă există clipuri de montaj despre el): secțiune din [31](31-jackpot-ugc.md) („Doar citire”), afișată sub cele de mai sus.

**Retragerea acordului** (doar când starea acordului e „dat”): sub o linie despărțitoare, butonul fantomă „Retrage acordul” / „Withdraw the consent”. Deschide un dialog modal: titlu „Retragerea acordului” / „Withdrawing the consent”, text „Sigur? Modelul se marchează retras, clipurile care nu sunt aprobate se opresc și cele programate nu se mai publică.” / „Are you sure? The model is marked withdrawn, the clips that are not approved are stopped and the scheduled ones are no longer published.”, butoane „Renunț” și „Da, retrag acordul” / „Yes, withdraw the consent” (pericol; ocupat cât acțiunea e în curs). La confirmare se cheamă retragerea și dialogul se închide.

**Rezultatul ultimei acțiuni** (la sfârșitul cardului): `role="alert"` roșu pentru eroare, `role="status"` verde pentru reușită:

| Acțiune | RO | EN |
|---|---|---|
| Acord | „Acordul tău e înregistrat. Poți trimite acum cele trei imagini.” | „Your consent is recorded. You can now send the three images.” |
| Scanare din imaginile de test | „Scanarea a ajuns la organizator. Vezi aici cum merge.” | „The scan reached the organiser. Follow how it goes here.” |
| Scanare din cameră | „Scanarea a ajuns la organizator. Imaginile au rămas pe dispozitivul tău.” | „The scan reached the organiser. The images stayed on your device.” |
| Retragere | „Ai retras acordul. Modelul e marcat retras, iar clipurile care nu erau aprobate s-au oprit.” | „You withdrew the consent. The model is marked withdrawn and the clips that were not approved were stopped.” |

Refuz de identitate (sesiune care nu e a actului): „Rolul tău nu are voie să facă asta.” (doar română).

Stările timpului: „aprobată” (primele 6 secunde după aprobare), „în antrenare” (până la 51 de secunde), „gata”. Ele se schimbă doar când pagina se citește din nou (reîmprospătare, navigare, sondajul live la un eveniment); nu există ceas pe ecran care să le miște (STU-34).

#### 3.2.5 Blocul „Sau din cameră”

Chenar cu titlul „Sau din cameră” / „Or from the camera” și nota „Pozele rămân în acest browser. Se trimite doar numele, mărimea și o amprentă (hash) a fiecăreia, nu imaginea.” / „The photos stay in this browser. Only the name, the size and a fingerprint (hash) of each is sent, not the image.”

- Buton „Deschide camera” / „Open the camera”: cere camera din față (`facingMode` „user”, fără sunet) prin API-ul browserului pentru dispozitive media. Dacă e refuzată sau lipsește: `role="status"` „Camera nu s-a deschis (poate ai refuzat accesul). Poți folosi imaginile de test.” / „The camera did not open (you may have refused access). You can use the test images.”
- Cu camera pornită: un element video mut, înălțime maximă 14 rem, `aria-label` „Imaginea camerei, rămâne în browser” / „The camera image, it stays in the browser”; butoanele „Fă poza <n> din 3” / „Take photo <n> of 3” (n = pozele făcute plus 1; dezactivat la 3 poze) și „Oprește camera” / „Stop the camera” (aruncă pozele, eliberează adresele de obiect, oprește camera).
- La „Fă poza”: dacă videoul nu are încă lățime, nu face nimic; altfel desenează cadrul pe un canvas cu lățimea cel mult 640 px (înălțimea proporțională, rotunjită), îl face JPEG cu calitatea 0,8, ține blobul în memorie și arată o miniatură de 4 rem (listă cu `aria-label` „Pozele făcute” / „The photos taken”, textul alternativ „Poză făcută cu camera, rămâne în browser” / „A photo taken with the camera, it stays in the browser”). Cel mult 3 poze.
- Cu exact 3 poze apare butonul „Trimite cele 3 poze (doar amprenta)” / „Send the 3 photos (fingerprint only)” (dezactivat cât acțiunea e în curs). La apăsare: pentru fiecare poză, numele `camera-<1..3>.jpg`, mărimea blobului și SHA-256 în hexazecimal minuscul (calculat în browser); se trimite doar lista celor trei înregistrări. La reușită se eliberează adresele de obiect, se golește lista și se oprește camera.
- La ieșirea din pagină camera se oprește.

#### 3.2.6 Formularul „Anunță organizatorul” (sau textul „blocat”)

Sub cardul Studio: dacă artistul **nu** are un anunț activ (adică nu are anunț, sau are unul „rezolvat”) sau anunțul e „nou” (încă nu a răspuns organizatorul), apare cardul `aria-labelledby="anunta"`; altfel (anunț „în lucru”) doar textul „Echipele lucrează la anunțul tău, așa că nu mai poți schimba mesajul acum.” / „The teams are working on your message, so you can no longer change it.”

Cardul: h2 „Anunță organizatorul” / „Tell the organiser”; două butoane comutator în grupul `aria-label` „Ce anunți” / „What you are telling them”: „Întârzii” / „I am late” (implicit) și „Nu mai pot ajunge” / „I can no longer make it” (`aria-pressed`); schimbarea modului anulează confirmarea în curs.

- Modul „Întârzii”: câmp numeric „Cu câte minute întârzii?” / „How many minutes late?”, `min` 5, `max` 360, pas 5, implicit 30.
- Modul „Nu mai pot ajunge”: listă „Motivul” / „The reason” cu „Transport”, „Sănătate”, „Motive tehnice”, „Alt motiv” (valorile transport, sanatate, tehnic, altul; prima literă mare), implicit transport.
- Ambele: zonă de text „Notă pentru organizator (opțional)” / „Note for the organiser (optional)”, 2 rânduri, cel mult 300 de caractere.
- Buton: în „Întârzii” „Trimite” / „Send” (dezactivat dacă minutele sunt goale sau acțiunea e în curs; trimite direct); în „Nu mai pot ajunge” „Continuă” / „Continue”, care arată un chenar roșu cu „Sigur? Organizatorul va afla acum că <numele actului> nu mai poate ajunge și va hotărî ce se întâmplă cu concertul și cu fanii care au bilet.” / „Are you sure? The organiser will learn now that <name> can no longer make it and will decide what happens with the concert and with the fans who hold a ticket.” și butoanele „Da, trimite” / „Yes, send” (pericol) și „Renunț” / „Never mind”.
- Rezultat: eroare `role="alert"` (erorile din [21](21-siguranta-publicului.md), traduse prin glosarul magazinului) sau reușită `role="status"`: „Organizatorul a primit mesajul. Vezi răspunsul aici.” / „The organiser has your message. See the answer here.” (întârziere) sau „Organizatorul a primit mesajul că nu mai poți ajunge. Vezi răspunsul aici.” / „The organiser has your message that you can no longer make it. See the answer here.” (anulare). Doar artistul actului sau proprietarul poate trimite; altfel „Rolul tău nu are voie să facă asta.”

#### 3.2.7 Variante ale paginii

| Situație | Ce se întâmplă |
|---|---|
| Actul e în program | pagina de mai sus |
| Actul nu e în program, dar e „artistul demo” al mesajului ([35 Mesajul artistului](35-mesaj-artist.md)) | pagina arată doar antetul acelui modul („Pagina artistului”, numele, „Mesajul artistului” demo) și cardul de mesaj; nimic din Studio, nimic din program. Proprietarul vede în plus legătura „înapoi la telecomandă” (`data-testid="mesaj-back-remote"`, către `/telecomanda`). |
| Actul nu e în program, dar are misiuni Frontrow | redirecționare către `/artist/<act>/misiuni` |
| Actul nu e în program și nu are nimic | 404 |
| Sesiune fără drept asupra acestui act | 404 din pagină (poarta dă 403 înainte pentru roluri) |
| Telefon (<768 px) | pagina e deja pe o coloană îngustă; butoanele de mod se pot rula pe două rânduri; miniaturile clipurilor se așază pe rânduri |

### 3.3 `/artist/<act>/misiuni`: zona artistului în Frontrow

Partea Frontrow a paginii artistului (misiunile pe care le fac fanii pentru actul lui). **Nu are nicio parte de Studio**; e în acest modul pentru că e a doua pagină a rolului artist. Datele și regulile sunt în [26 Frontrow nucleu](26-frontrow-nucleu.md) (misiuni, postări, vizualizări model) și [27 Frontrow feed și magazin](27-frontrow-feed-shop.md) (postările din feed); aici doar structura ecranului.

**Acces:** aceeași regulă ca la 3.2 (artistul actului, proprietarul; altfel 403 la poartă sau 404). Un act care nu e în Frontrow: pagina arată h1 „Misiuni Frontrow” / „Frontrow missions”, subtitlul „Acest act nu are misiuni în Frontrow.” / „This act has no missions in Frontrow.”, textul „O misiune apare aici după ce organizatorul adaugă actul în Frontrow.” / „A mission shows up here once the organiser adds the act to Frontrow.” și butonul „Înapoi la pagina ta” / „Back to your page” către `/artist/<act>`. Un act pe care sesiunea nu are voie să-l vadă în Frontrow: 404.

Conținut (act în Frontrow), de sus în jos:

1. h1 numele artistului; subtitlu „Zona artistului” / „Artist area”.
2. Doar pentru proprietar (nu e artist): nota „Vezi zona așa cum o vede artistul. Misiunile le creezi tu din consolă; propunerea o face artistul.” / „You see the area the way the artist sees it. You create missions from the console; the proposal is the artist's.”
3. h2 „În numere” / „In numbers” și rândul de patru cifre: „Postări” / „Posts”, „Aprobate” / „Approved”, „Vizualizări (model)” / „Views (model)” (cu detaliul „MODEL”), „Răspunsuri în feed” / „Replies in the feed” (cu detaliul „verificare simulată în demo” / „check simulated in the demo”). Sub ele: „Răspunsurile se confirmă prin verificare simulată în demo și depind de conturi legate simulat: niciun cont real nu e legat, nicio cifră reală nu e citită.” / „Replies are confirmed by a check simulated in the demo and depend on simulated linked accounts: no real account is linked, no real figure is read.”
4. h2 „Misiunile pentru actul tău” / „Missions for your act”; gol: „Nicio misiune încă.” / „No missions yet.”; altfel o carte de misiune pentru fiecare (componenta din [26](26-frontrow-nucleu.md)).
5. h2 „Postările tale în feed” / „Your posts in the feed”; gol: „Organizatorul nu a adăugat încă nicio postare a ta în feed.” / „The organiser has not added any post of yours to the feed yet.”; altfel fiecare postare cu rețeaua, descrierea și adresa (`data-testid="artist-feed-posts"` pe listă).
6. h2 „Postări aprobate făcute pentru tine” / „Approved posts made for you”; gol: „Încă nicio postare aprobată.” / „No approved posts yet.”; altfel „<misiunea>”, „de la <nume fan>” / „from <name>”, dovada, „Vizualizări: <n sau ->” cu eticheta „MODEL”.
7. Nota „Vizualizările sunt un model de demo, nu cifre citite de pe o rețea. Se vor lega de cifre reale mai târziu.” / „Views are a demo model, not numbers read from a network. They will be tied to real numbers later.”
8. Doar pentru artist: h2 „Propune o misiune” / „Propose a mission”, „Organizatorul trebuie să o aprobe înainte să se deschidă fanilor.” / „The organiser must approve it before it opens to fans.”, formularul de misiune din [26](26-frontrow-nucleu.md) (Titlu, Descriere, Piesa, Termen, Puncte de bază, Tip, Căi permise; fără câmpul „Artist”: actul vine din sesiune) cu butonul „Trimite propunerea” / „Send the proposal”; la reușită „Propunerea a plecat la organizator.” / „Your proposal went to the organiser.”

Nimic din alt act nu apare (nici misiune, nici nume, nici postare): panoul se taie la actul sesiunii.

### 3.4 Macheta unui clip (previzualizare desenată)

Un desen vectorial (`data-testid="clip-preview"`, `role="img"`, `data-aspect="9:16"` sau `"4:5"`), lățime 90 de unități; înălțime 160 pentru 9:16 și 112 pentru 4:5. Textul alternativ: „Machetă de clip pentru <artist>, piesa <piesa>. <marca>.” / „Clip mock-up for <artist>, the song <track>. <mark>.” Nu conține niciodată o imagine, un `foreignObject`, un video sau un element `img`. Algoritmul de desen e în 5.12; ce trebuie să se vadă, de jos în sus: fundalul în a treia culoare a paletei; forme animate în primele două culori (mișcarea clipului); numele artistului, centrat, aldin, alb cu contur în culoarea de fundal; piesa sub el în prima culoare; textul clipului, alb; jos, o bandă închisă translucidă cu marca în `data-testid="clip-mark"`, pe care o poartă **orice** machetă în orice format, stil și mișcare, în limba cititorului.

### 3.5 Cele trei imagini de test

Trei fișiere SVG de 240 x 240, „avatare abstracte” desenate în proiect (nu fotografii, nu poartă `<image>`, `data:image` sau `href`): fundal cu degrade diagonal, o formă simplă pentru cap (cerc, pătrat rotunjit, triunghi), o formă pentru umeri, și jos textul „imagine de test <n> · abstract”. Fiecare are `aria-label` „Avatar abstract de test <n>”. Servite de la `/studio/scan-demo-<n>.svg`; sesiunea de artist are voie să le citească (calea e permisă la poartă), dar nu e o ușă către alte fișiere (un `..` în cale e refuzat).

| Fișier | Degrade (început, sfârșit) | Forma capului | Culoarea formelor |
|---|---|---|---|
| `scan-demo-1.svg` | #3a0ca3, #f72585 | cerc la (120, 96), rază 38 | #ffd166 |
| `scan-demo-2.svg` | #023e8a, #48cae4 | pătrat rotunjit 72 x 72 la (84, 58), colț 22 | #caf0f8 |
| `scan-demo-3.svg` | #386641, #a7c957 | triunghi cu vârfurile (120, 52), (160, 128), (80, 128) | #f2e8cf |

Umerii: o formă închisă largă la baza imaginii (de la (44, 232) în sus, până la y 150 la mijloc), în aceeași culoare. Mărimile fișierelor depind de desen (în proiectul de referință 609, 628 și 617 octeți); amprenta e SHA-256 al octeților fișierului. Un constructor își poate desena propriile trei fișiere, atâta timp cât respectă constrângerile de mai sus.

## 4. Date

Colecțiile sunt definite în [02 Magazia de date](02-magazie-date.md), secțiunea 4.2: `studio_consents`, `studio_scans`, `studio_models`, `studio_clips`. Entitățile comune (postări, departamente, decizii, predări, fire) sunt în [../04-date.md](../04-date.md). Toate cele patru colecții sunt **goale la pornire și după „Pornește de la zero”**; modelul gata al unui artist nu există până nu se parcurge fluxul sau scenariul.

Contoare noi (colecția `counters`, [02](02-magazie-date.md) 4.6): `studio_consent_seq`, `studio_scan_seq`, `studio_model_seq`, `studio_clip_seq`. Un id = prefix, liniuță, numărul contorului după incrementare, completat cu zerouri la patru cifre: `acord-0001`, `scanare-0001`, `model-0001`, `clip-0001`. Contorul se păstrează în magazie, deci o repornire nu repetă un id. (Clipurile Jackpot și de montaj își iau id-ul din același contor `studio_clip_seq`: `clip-0001` apare în adrese ca `/consola/studio/jackpot/clip/clip-0001`, [31](31-jackpot-ugc.md).)

### 4.1 Colecția `studio_consents` (acordul)

Cheia: id-ul acordului. Înregistrare scrisă o dată; după aceea se schimbă doar `scan_id` (o singură dată) și `withdrawn_at` (o singură dată). Nu se șterge niciodată.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | `acord-<4 cifre>` | `acord-0001` |
| act | text | da | slugul actului artistului | `duo-umbrela-rosie` |
| scan_id | text sau nimic | da (poate fi nul) | scanarea pentru care s-a folosit acordul; nul cât timp artistul a dat acordul și n-a trimis fișierele; se scrie o singură dată | `scanare-0001` |
| purpose | text | da | scopul, exact ca pe ecran | vezi 4.7 |
| text | text pe mai multe rânduri | da | textul acordului așa cum a fost arătat, cuvânt cu cuvânt | vezi 4.7 |
| version | text | da | versiunea textului | `studio-demo-2026-11-26` |
| given_at | moment ISO | da | când s-a dat | `2026-11-26T12:00:02.000Z` |
| withdrawn_at | moment ISO sau nimic | da (poate fi nul) | când s-a retras | `2026-11-26T12:03:20.000Z` |

### 4.2 Colecția `studio_scans` (scanarea)

Cheia: id-ul scanării. Se scrie la trimitere (`primita`); la hotărâre se rescrie înregistrarea cu câmpurile de hotărâre. O înregistrare are sub 1 KB; împreună cu acordul, sub 2000 de caractere în text serializat (test).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | `scanare-<4 cifre>` | `scanare-0001` |
| act | text | da | slugul actului | `duo-umbrela-rosie` |
| artist_name | text | da | numele artistului din program | `Duo Umbrela Roșie` |
| status | text | da | doar `primita`, `aprobata` sau `respinsa` (stările „în antrenare”, „gata”, „retrasă” se calculează) | `primita` |
| files | listă de exact 3 | da | fiecare: `name` (text), `size` (număr întreg), `hash` (64 de caractere hexazecimale minuscule) | `{name: scan-demo-1.svg, size: 609, hash: ...}` |
| consent_id | text | da | acordul pe care se sprijină | `acord-0001` |
| submitted_at | moment ISO | da | când a fost trimisă | `2026-11-26T12:00:03.000Z` |
| decided_at | moment ISO sau nimic | da | când a hotărât organizatorul | `2026-11-26T12:00:12.000Z` |
| decided_by_post_id | text sau nimic | da | postul în numele căruia s-a hotărât (postul-birou) | id-ul postului „Manager Event Control” |
| decided_by_label | text sau nimic | da | cum se scrie cine a hotărât | `Organizator` sau `Proprietar` |
| reject_reason | text sau nimic | da | motivul respingerii, văzut de artist | `Imaginile sunt neclare.` |
| decision_id | text sau nimic | da | decizia din registru | id de decizie ([06](06-structura-decizii.md)) |
| model_id | text sau nimic | da | modelul făcut la aprobare | `model-0001` |

### 4.3 Colecția `studio_models` (modelul)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | `model-<4 cifre>` | `model-0001` |
| act | text | da | slugul actului | `duo-umbrela-rosie` |
| artist_name | text | da | numele artistului | `Duo Umbrela Roșie` |
| scan_id | text | da | scanarea de unde vine | `scanare-0001` |
| consent_id | text | da | acordul | `acord-0001` |
| created_at | moment ISO | da | momentul aprobării | |
| withdrawn_at | moment ISO sau nimic | da | când s-a retras | |
| path | text | da | referința privată a motorului: pentru motorul simulat `engine://simulat/<id scanare>`; **nu iese niciodată din domeniu** (nu apare în nicio vedere, nicio interogare, niciun răspuns) | `engine://simulat/scanare-0001` |

### 4.4 Colecția `studio_clips` (clipul)

Cheia: id-ul clipului. Aceeași colecție ține și clipurile Jackpot și de montaj ([31](31-jackpot-ugc.md)), cu câmpurile `kind`, `jackpot`, `montage` în plus.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | `clip-<4 cifre>` | `clip-0001` |
| model_id | text | da | modelul | `model-0001` |
| act | text | da | slugul actului | |
| artist_name | text | da | numele | |
| track | text | da | piesa, 1 până la 80 de caractere | `Valul` |
| format | text | da | `tiktok` sau `instagram` | `tiktok` |
| style | text | da | `ugc`, `live`, `lyric` sau `minimal` | `ugc` |
| text | text | da | textul clipului, 1 până la 200 de caractere | `Vine vara` |
| spec | descriere de machetă | da | vezi 4.6 (descrierea machetei) | |
| status | text | da | stare memorată: `ciorna`, `trimis`, `aprobat`, `respins`, `programat`, `oprit` (**„publicat” nu se memorează**: e un `programat` al cărui moment a trecut) | `ciorna` |
| requested_by_post_id | text | da | postul care a cerut | |
| requested_by_label | text | da | „<titlul postului>, <titularul>” sau „Proprietar” | |
| requested_at | moment ISO | da | | |
| handoff_id | text sau nimic | da | atribuirea către șeful Social Media (ultima trimitere) | `pre-0001` |
| sent_at | moment ISO sau nimic | da | când a plecat la aprobare | |
| decided_by_post_id | text sau nimic | da | | `F74` |
| decided_by_label | text sau nimic | da | | `Head of Social, <titularul>` |
| decided_at | moment ISO sau nimic | da | | |
| decision_id | text sau nimic | da | decizia din registru | |
| reject_reason | text sau nimic | da | motivul respingerii | |
| scheduled_for | moment ISO sau nimic | da | când e programat să „iasă” | |
| scheduled_by_label | text sau nimic | da | | |
| stopped_reason | text sau nimic | da | de ce s-a oprit | `Consimțământul artistului a fost retras.` |
| consent_id | text | da | acordul pe care se sprijină | `acord-0001` |
| consent_version | text | da | versiunea lui | `studio-demo-2026-11-26` |
| campaign_id | text sau nimic | da | campania la care e „material oficial” | `campaign:beach-please-2027-clipuri` |
| attached_at | moment ISO sau nimic | da | | |
| kind | text, opțional | nu | `jackpot` sau `montage`, doar pentru clipurile din [31](31-jackpot-ugc.md) | |
| jackpot | date Jackpot, opțional | nu | conceptul, id-ul de stil, „creierul”, nota de montaj, eticheta AI ([31](31-jackpot-ugc.md)) | |
| montage | date de montaj, opțional | nu | planul și faptele fișierului ([31](31-jackpot-ugc.md)); fișierul video nu se păstrează aici | |

### 4.5 Alte înregistrări citite sau scrise de acest modul

| Colecție | Ce face Studio cu ea | Detalii |
|---|---|---|
| `journal` (jurnalul de evenimente) | adaugă intrări (4.9) | [02](02-magazie-date.md) 4.5; textele notificărilor live pentru evenimentele `studio.*` sunt în [02](02-magazie-date.md) 5.8.4 |
| `decisions` | adaugă o decizie la hotărârea unei scanări și la hotărârea unui clip | [06](06-structura-decizii.md); forma, în 4.9 |
| `handoffs`, `threads`, `messages` | la „Trimite la aprobare” creează o atribuire și un fir; la hotărâre închide sau refuză atribuirea și scrie o linie în fir | [11](11-mesaje-jurnal.md); în 5.5 |
| `bucla_links` | la aprobarea unui clip se cere linkul lui urmărit | [33](33-bucla.md) |
| `campaigns` | doar citire: lista pentru „Leagă de campanie” și verificarea că id-ul există; campania nu se modifică | [32](32-campanii-clipuri.md) |
| `posts`, `departments`, `subdepartments` | doar citire: postul de șef (șeful departamentului cu codul 74) și echipa „Creatori” | [06](06-structura-decizii.md) |
| `slots`, `reports` și celelalte din pagina artistului | doar citire pentru programul, drumul, sarcinile, fanii și anunțul | [19](19-logistica-program.md), [21](21-siguranta-publicului.md), [32](32-campanii-clipuri.md) |

### 4.6 Vederile (formele citite de ecrane și de API)

**Rând de clip** (ce primește un ecran; nu conține calea modelului, nu conține fișier): id, artist_name, track, format, style, text, spec, status (starea **citită**: include „publicat”), status_label (eticheta din 3.1.8), reject_reason, stopped_reason, scheduled_for, campaign_id, jackpot (sau nul), montage (sau nul), link (nul sau {code, opens, carts, orders}), trail ({requested_by, requested_at, sent_at, decided_by, decided_at, decision_id, consent_id, consent_version, scheduled_by}). Pentru o sesiune de artist, `reject_reason` e **întotdeauna nul** (artistul vede unde stă un clip, nu nota creatorului).

**Descrierea machetei (spec)**: seed (număr natural pe 32 de biți), palette (trei culori hexazecimale), motion (`pulse`, `wave`, `orbit` sau `grid`), seconds (număr întreg), aspect (`9:16` sau `4:5`), headline (numele artistului), track, caption (textul clipului).

**Model pentru creator**: doar id și name.

**Rând de scanare** (coada organizatorului): id, artist_name, status (starea citită), status_label, submitted_at, files (name, size, hash tăiat la **primele 12 caractere**), consent ({id, version, given_at, purpose, withdrawn_at}), reject_reason, decided_by, decided_at.

**Vederea artistului** (`scena_studioArtist`): act, name, consent ({text, purpose, version, note: „text de demo, neverificat juridic”, given_at, withdrawn_at, state: `niciunul`, `dat` sau `retras`}), scan (nul sau {id, status (starea citită), status_label, files ({name, size}), submitted_at, reject_reason}), model (nul sau {id, status: `antrenare`, `gata` sau `retras`}), clips (rânduri de clip pentru artist).

### 4.7 Constantele și textele exacte

| Constantă | Valoare |
|---|---|
| Versiunea textului acordului | `studio-demo-2026-11-26` |
| Nota de pe ecranul acordului | `text de demo, neverificat juridic` |
| Marca machetei RO / EN | „machetă de demo · conținut generat cu AI” / „demo mock-up · AI-generated content” |
| Eticheta scurtă | „conținut generat cu AI” |
| Număr de fișiere într-o scanare | 3 |
| Nume de fișier | 1 până la 80 de caractere după ce se scot caracterele de control și spațiile din margini |
| Mărime de fișier | număr întreg de la 1 la 26 214 400 (25 MiB) |
| Amprentă | 64 de caractere hexazecimale (se acceptă și majuscule, se păstrează minuscule) |
| Pauza după aprobare | 6 secunde |
| Antrenarea | 45 de secunde (modelul e gata la 51 de secunde după aprobare) |
| Piesa unui clip | 1 până la 80 de caractere |
| Textul unui clip | 1 până la 200 de caractere |
| Motiv de respingere | 1 până la 300 de caractere |
| Termen pentru șeful Social Media | 24 de ore de la trimitere |
| Programare | de la „acum minus 60 de secunde” până la „acum plus 30 de zile” |

**Scopul acordului** (copiat în fiecare acord): „Un model de demo al imaginii mele, folosit numai pentru clipuri-machetă aprobate de organizator și de șeful Social Media, marcate „conținut generat cu AI”.”

**Textul acordului** (cinci rânduri, despărțite prin rând nou; același în ambele limbi: acordul se păstrează cuvânt cu cuvânt, nu se traduce):

1. „Sunt de acord să se facă un model de demo al imaginii mele din cele trei imagini trimise.”
2. „Modelul se folosește doar pentru clipuri-machetă care poartă mereu eticheta „conținut generat cu AI”. Echipa de conținut vede doar numele meu, nu imaginile.”
3. „Fiecare clip e aprobat de șeful Social Media înainte să fie programat. Nimic nu se publică pe conturi reale în demo.”
4. „Pot retrage acordul oricând. Atunci modelul se marchează retras, clipurile care nu sunt aprobate se opresc, iar clipurile programate nu se mai publică.”
5. „(text de demo, neverificat juridic)”

**Paletele motorului** (indice 0 până la 4; fiecare: culoarea 1, culoarea 2, culoarea de fundal):

| Indice | Culoare 1 | Culoare 2 | Fundal |
|---|---|---|---|
| 0 | #ff4d6d | #ffb703 | #1b1b3a |
| 1 | #4cc9f0 | #7209b7 | #10002b |
| 2 | #80ed99 | #38a3a5 | #0b132b |
| 3 | #ffd166 | #ef476f | #1d1128 |
| 4 | #c77dff | #48bfe3 | #14213d |

### 4.8 Datele demo exacte

Testele folosesc magazia completă de demo din [04 Start, ghid de testare și resetare](04-start-reset.md) (secțiunea 4), plus ce e mai jos.

| Dată | Valoare |
|---|---|
| Ceasul testelor de domeniu și GraphQL | 2026-11-26T12:00:00Z (`T0`); „la secunda s” înseamnă `T0` plus s secunde |
| Actul testelor Studio | al doilea act al programului, în ordinea primului interval: slug `duo-umbrela-rosie`, nume „Duo Umbrela Roșie”, intervalul `slot:2027-07-07-mica-umbrela`, scena „Essence Stage”, 2027-07-07 de la 20:00 la 21:00 (primul act al programului e „Formația Ceasul Verde”, slug `formatia-ceasul-verde`) |
| Alt act pentru teste de refuz | slugul `alt-act` (nu există în program; folosit ca „alt artist”) |
| Actul testelor de acces Frontrow | `sera-voinic` (în Frontrow, nu în program), `matei-zorila` (la fel); acte din program folosite la pagina artistului: `trupa-nisipul-canta` (3 sarcini, 2 transporturi, materialul „Interviu cu Trupa Nisipul Cântă (exemplu)”), `fanfara-lunii-plate` (fără material) |
| Șeful Social Media | postul `F74`, titlul „Head of Social”, nivel șef de departament, departamentul `dep-74` („Social și creatori”, cod 74) |
| Echipa de conținut | subdepartamentul „Creatori” al lui `dep-74`: posturile „Creator Partnerships Lead”, „Agent creatori”, „Editor conținut live” (3 posturi; ordinea din magazie decide care e „primul” și „al doilea”) |
| Total posturi în structură (nu se adaugă niciunul) | 959 |
| Post dintr-alt departament (pentru refuz) | un post din `dep-46` |
| Campania pentru „Leagă de campanie” | prima din lista campaniilor: `campaign:beach-please-2027-clipuri`, titlul „Beach, Please! 2027 · Clipuri” |
| Cele trei fișiere ale testelor de domeniu | `test-1.svg`, `test-2.svg`, `test-3.svg`, mărimile 900, 901, 902, amprenta fiecăruia: cifra 0 (respectiv 1, 2) repetată de 64 de ori |
| Cele trei fișiere ale scenariului | `scan-demo-1.svg`, `scan-demo-2.svg`, `scan-demo-3.svg`, mărimile 601, 602, 603, amprenta: „51”, „52”, „53” repetat de 32 de ori |
| Fluxul „model gata” al testelor (de la momentul de start s) | acord la s, scanare la s plus 1, aprobare la s plus 2; modelul e gata la aprobare plus 51 s; testele cer momentul de gata la aprobare plus 60 s |
| Primele id-uri după o pornire proaspătă | `acord-0001`, `scanare-0001`, `model-0001`, `clip-0001` |
| Clipul de exemplu al cererilor | piesa „Valul”, format `tiktok`, stil `ugc`, text „Vine vara” (alte variante: format `instagram`, stil `lyric`; piesa „Valul de vară”) |
| Clipul scenariului | piesa „Valul de vară”, format `tiktok`, stil `ugc`, text „Vine vara, vin și eu pe scenă.” |

**Machete calculate** (pentru testele de determinism; model `model-0001`; indicii palete de la 0):

| Piesa | Format | Stil | Text | seed | Paleta | Mișcarea | Secunde |
|---|---|---|---|---|---|---|---|
| Valul | tiktok | ugc | Vine vara | 2151621623 | 3 | orbit | 16 |
| Valul | instagram | lyric | Vine vara | 1394597331 | 1 | orbit | 13 |
| Valul de vară | tiktok | ugc | Vine vara, vin și eu pe scenă. | 201394486 | 1 | orbit | 18 |
| Valul | tiktok | minimal | Vine vara | 2865770717 | 2 | grid | 8 |

**Stările unei scanări în timp** (aprobare la secunda 10): la 10 și 14: „aprobata”; la 20 și 55: „in_antrenare”; la 61 și 500: „gata”. La secunda 2 (înainte de hotărâre): „primita”.

### 4.9 Forma înregistrărilor scrise de acest modul

**Intrările de jurnal** (toate cu `synthetic` adevărat; `subject` e `act:<slug>` pentru acord, scanare, retragere, și `clip:<id>` pentru clipuri):

| Tip | Actor | Date |
|---|---|---|
| `studio.consent_given` | numele sesiunii sau „artist” | act, consent_id, version |
| `studio.scan_submitted` | idem | act, scan_id, consent_id, files (numărul 3) |
| `studio.scan_decided` | cine a hotărât | act, scan_id, approved (adevărat sau fals), decision_id |
| `studio.consent_withdrawn` | numele sesiunii sau „artist” | act, consents (câte acorduri), models (câte modele), clips_stopped |
| `studio.clip_requested` | cine a cerut | clip_id, act, format, style |
| `studio.clip_sent` | cine a trimis | clip_id, act, handoff_id |
| `studio.clip_decided` | cine a hotărât | clip_id, act, approved, decision_id |
| `studio.clip_scheduled` | cine a programat | clip_id, act, scheduled_for |
| `studio.clip_attached` | cine a legat | clip_id, act, campaign_id |
| `studio.clip_stopped` | „studio” | clip_id, act |

Alte intrări scrise indirect: `mesaje.handoff_created` (la trimitere), `mesaje.handoff_status` (la hotărâre sau la oprire), `bucla.link_created` (la aprobare). Notificările live: [02](02-magazie-date.md) 5.8.4.

**Decizia unei scanări** (în registrul deciziilor, [06](06-structura-decizii.md)):

| Câmp | Valoare |
|---|---|
| what | „Studio: scanarea artistului <numele> pentru un model de demo” |
| where_work_point_id | `central` dacă există, altfel primul punct de lucru |
| proposed_by_post_id și decided_by_post_id | postul sesiunii (postul-birou pentru organizator și proprietar) |
| based_on | „Scanarea <id>: 3 imagini (doar nume, mărime și amprentă), acordul <id acord>, versiunea <versiune>, dat la <AAAA-LL-ZZ HH:mm>.” |
| options | „Aprobă scanarea” (consecința: „Se face modelul de demo al artistului (simulat); echipa de conținut vede doar numele lui.”) și „Respinge scanarea” („Nu se face niciun model; artistul primește motivul.”) |
| chosen | „Aprobă scanarea” sau „Respinge scanarea” |
| why | la aprobare „Acord clar, trei imagini primite (demo).”; la respingere motivul curățat |
| changed | la aprobare „modelul de demo se pregătește”; la respingere „nimic” |
| source | `studio` |
| by | numele sesiunii („Organizator” sau „Proprietar”) |

**Decizia unui clip:**

| Câmp | Valoare |
|---|---|
| what | „Studio: clipul „<piesa>” al artistului <numele> (<id clip>)” |
| where_work_point_id | `central` dacă există, altfel primul punct de lucru |
| proposed_by_post_id | postul care a cerut clipul |
| decided_by_post_id | postul șefului (sau al sesiunii proprietarului) |
| based_on | „Cerut de <cine> la <AAAA-LL-ZZ HH:mm>, pe acordul <id acord> (versiunea <versiune>). Machetă de demo, conținut generat cu AI.” |
| options | „Aprobă clipul” („Clipul poate fi programat pentru publicare (simulat).”) și „Respinge clipul” („Clipul se întoarce la cel care l-a cerut, cu motivul.”) |
| chosen | „Aprobă clipul” sau „Respinge clipul” |
| why | la aprobare „Clip conform, cu eticheta de conținut generat cu AI (demo).”; la respingere motivul |
| changed | „clipul e aprobat” sau „clipul s-a întors la creator” |
| informed_post_ids | postul care a cerut clipul |
| source, by | `studio`, numele sesiunii |

**Atribuirea către șeful Social Media** (în `handoffs`, [11](11-mesaje-jurnal.md)): tip „atribuire”; de la postul creatorului; către postul șefului; subiect „Clip de aprobat: <artist> · <piesa>”; termen = momentul trimiterii plus 24 de ore; starea la creare „trimisă”. Detaliul (după tipul clipului):

- clip obișnuit: „<TikTok sau Instagram>, stil „<id stil>”. Text: <text>. Machetă de demo, conținut generat cu AI.” (id-ul stilului: `ugc`, `live`, `lyric`, `minimal`);
- clip Jackpot: „Jackpot UGC, <TikTok sau Instagram Reels>, <secunde> s. Hook: <text>. Creat de <Claude sau varianta locală>. <nota de montaj> Conținut generat cu AI, machetă de demo.”;
- clip de montaj: „Montaj Jackpot, <TikTok sau Instagram Reels>, <secunde> s, șablon <șablon>. Text: <text>. Fișierul video e pe dispozitivul celui care l-a făcut, nu pe server. <„Material de demo. ” dacă e cazul>Conținut generat automat.”

**Linia din fir la hotărâre sau la oprire** (scrisă de postul care a hotărât): „<Închisă | Refuzată>: <subiectul atribuirii>.<„ Motiv: <motiv>” dacă există>”.

## 5. Reguli

### 5.1 Reguli numerotate

**STU-01.** **Motor simulat, nimic nu iese.** Studio rulează cu motorul simulat. Codul Studio (domeniu, componente, rezolvatori GraphQL, pagina de consolă, acțiunile de server, cardul artistului, scenariul) nu trebuie să facă nicio cerere de rețea, să nu deschidă conexiuni și să nu importe SDK-uri sau servicii din afară. Motorul „propriu” (LoRA) nu trebuie construit; dacă cineva îl alege, orice apel al lui trebuie să dea o eroare cu textul „Motorul propriu (LoRA) nu e construit încă: Studio rulează cu motorul simulat.”, nu să se prefacă.

**STU-02.** **Marca e mereu pe machetă.** Orice machetă desenată trebuie să poarte, în limba cititorului, „machetă de demo · conținut generat cu AI” / „demo mock-up · AI-generated content”, pe orice format, stil și mișcare. Macheta nu trebuie să conțină vreodată o față, o fotografie, un element video sau o imagine.

**STU-03.** **Cine poate ce.** Sesiunea se traduce în drepturi Studio așa: *proprietar*: organizator, creator, șef, citește clipuri, scrie ca postul-birou, nume „Proprietar”; *organizator* (rol): organizator, citește clipuri, nu e creator, nu e șef, scrie ca postul-birou, nume „Organizator”; *artist* (cu act diferit de „-”): doar actul lui, nume „Artist”; *post*: nume „<titlul>, <titularul>”, creator dacă e în echipa „Creatori” a departamentului 74, șef dacă e șeful departamentului 74, citește clipuri dacă e unul sau altul; *oricine altcineva* (client, echipă, marketing, sesiune lipsă, artist cu act „-”, post inexistent): nimic. Pagina de consolă se deschide doar pentru organizator, creator sau șef.

**STU-04.** **Posturi reale, niciunul adăugat.** Șeful Social Media este postul de nivel „șef de departament” al departamentului cu codul 74 („Social și creatori”), adică „Head of Social” (`F74`). Echipa de conținut este echipa „Creatori” a aceluiași departament, pentru că structura nu are o echipă „Content Creation”. Modulul nu trebuie să adauge, să modifice sau să șteargă posturi.

**STU-05.** **Proprietarul și „privește ca”.** Parametrul `?ca=<id post>` al paginii de consolă și câmpul ascuns `as` al formularelor au efect **doar pentru proprietar** și îl îngustează la drepturile acelui post (un post necunoscut înseamnă „nimeni”). Un organizator sau un post nu poate folosi `?ca=` ca să primească drepturi în plus.

**STU-06.** **Acordul e un pas cu înregistrarea lui.** Artistul (sau proprietarul) dă acordul cu versiunea textului de pe ecranul lui. Dacă versiunea nu e exact cea curentă: eroare `STALE_TEXT`, „Textul acordului s-a schimbat. Citește-l din nou.” Dacă artistul are deja un acord deschis (dat, neretras, nefolosit pentru o scanare), nu se mai face altul: se întoarce cel existent (operația e idempotentă). Altfel se scrie un acord nou cu scopul, textul exact, versiunea și momentul. Înregistrarea nu se modifică după aceea decât prin `scan_id` (o dată) și `withdrawn_at` (o dată).

**STU-07.** **Doar artistul actului.** Acordul, scanarea și retragerea le face doar artistul acelui act sau proprietarul. Altă sesiune (alt artist, creator, șef, organizator): `NOT_ENTITLED`, „Acordul îl dă artistul actului.” (acord), „Scanarea o trimite artistul actului.” (scanare), „Acordul îl retrage artistul actului.” (retragere). Un act care nu e în program: `ACT_NOT_FOUND`, „Actul nu există.”

**STU-08.** **O scanare are exact trei fișiere descrise.** Verificările, în ordine: dreptul (STU-07), actul există, lista are exact 3 elemente (`FILES`, „Scanarea are exact 3 imagini.”), fiecare element e valid (`BAD_FILE`, „O imagine nu are nume, mărime sau amprentă valide.”), există un acord deschis (`NO_CONSENT`, „Mai întâi acordul: fără el nu se trimite nimic.”), artistul nu are deja o scanare vie (`ALREADY_SCANNED`, „Ai deja o scanare în lucru sau gata. Retrage acordul dacă vrei să o iei de la capăt.”). Un element e valid dacă: e un obiect; numele, după ce se scot caracterele de control (coduri 0 până la 31 și 127) și spațiile din margini, are 1 până la 80 de caractere; mărimea e număr întreg între 1 și 26 214 400; amprenta, scrisă cu litere mici, are exact 64 de caractere hexazecimale. Orice alt câmp al elementului (de exemplu octeți) se **aruncă** și nu se păstrează nicăieri. Se păstrează numele curățat, mărimea, amprenta cu litere mici.

**STU-09.** **Niciun octet de imagine.** Octeții imaginilor nu trebuie să ajungă în magazie, în jurnal, în răspunsuri sau pe server; acțiunea de trimitere din cameră nu trebuie să poată primi octeți (primește doar lista de nume, mărime, amprentă). Înregistrarea unei scanări plus acordul ei ocupă sub 2000 de caractere serializate.

**STU-10.** **O scanare vie pe act.** O scanare e „vie” dacă nu e respinsă și acordul ei nu e retras. Un act cu o scanare vie nu poate trimite alta. După o respingere sau după retragerea acordului, scanarea nu mai e vie.

**STU-11.** **Acordul se folosește o dată.** Când se trimite o scanare, acordul deschis primește `scan_id` (o singură dată). Un acord cu `scan_id` nu mai poate sprijini altă scanare; pentru o scanare nouă trebuie un acord nou (vezi 6.3, precizarea 1).

**STU-12.** **Hotărârea organizatorului asupra scanării.** Doar organizatorul (sau proprietarul, cu postul-birou rezolvat) hotărăște: altfel `NOT_ENTITLED`, „Scanările le hotărăște organizatorul.” Verificările, în ordine: scanarea există (`SCAN_NOT_FOUND`, „Scanarea nu există.”), e în starea memorată „primită” (`ALREADY_DECIDED`, „Scanarea are deja o decizie.”), acordul nu e retras (`CONSENT_WITHDRAWN`, „Artistul a retras acordul.”), la respingere există motiv (`REASON_REQUIRED`, „O respingere are nevoie de un motiv, pe care artistul îl vede.”; motivul se curăță: control scos, trimis, 1 până la 300 de caractere; orice defect dă aceeași eroare). Apoi se scrie decizia în registru (4.9). La aprobare se creează modelul (`model-<n>`, cu calea motorului) și scanarea devine „aprobată” cu `decided_at`, `decided_by_post_id`, `decided_by_label`, `decision_id`, `model_id`; la respingere devine „respinsă” cu `reject_reason`. Se scrie `studio.scan_decided`.

**STU-13.** **Stările în timp se calculează, nu se scriu.** Starea citită a unei scanări: dacă acordul lipsește sau e retras: „retrasă”; altfel, dacă starea memorată nu e „aprobată”: ea însăși („primită” sau „respinsă”); altfel, cu s = secundele dintre `decided_at` și „acum”: s mai mic de 6: „aprobată”; s mai mic de 51: „în antrenare”; altfel „gata”. Limitele sunt exacte: la 6,0 s e „în antrenare”, la 51,0 s e „gata”. Citirea stării nu scrie nimic (numărul de intrări de jurnal rămâne același).

**STU-14.** **Modelul gata.** Un model e gata dacă nu e retras, scanarea lui există și starea citită a scanării e „gata”. Lista modelelor gata e ordonată după `created_at` descrescător, apoi după id descrescător.

**STU-15.** **Echipa de conținut vede doar numele.** Lista de modele pentru creator, șef și organizator conține pentru fiecare **doar** id și nume. Pentru oricine altcineva (artist, post neînrolat) lista e goală. Nicio vedere sau răspuns nu trebuie să conțină calea modelului, numele sau amprentele fișierelor, textul acordului, scopul sau slugul actului (pentru sesiunile de creator și de șef; testul caută „engine://”, „hash”, „files”, numele fișierelor, „consent”, slugul).

**STU-16.** **Coada de scanări.** Doar organizatorul și proprietarul o citesc; altfel `NOT_ENTITLED`, „Scanările le citește organizatorul.” Rândurile se ordonează crescător după momentul trimiterii, apoi după id. „În așteptare” = starea citită „primită”; „hotărâte” = celelalte, în ordinea inversă (cea mai nouă trimisă prima). Amprenta arată primele 12 caractere. O scanare al cărei acord lipsește din magazie nu apare.

**STU-17.** **Cererea de clip.** Doar un creator (sau proprietarul) cu postul rezolvat. Verificările, în ordine: dreptul (`NOT_ENTITLED`, „Clipurile le cere echipa de conținut.”), modelul există și e gata (`MODEL_NOT_READY`, „Modelul acestui artist nu e gata sau a fost retras.”), piesa curată de 1 până la 80 de caractere (`TRACK_REQUIRED`, „Scrie piesa.”; și când e prea lungă), textul curat de 1 până la 200 (`TEXT_REQUIRED`, „Scrie textul clipului (cel mult 200 de caractere).”), formatul e `tiktok` sau `instagram` (`BAD_FORMAT`, „Formatul e TikTok sau Instagram.”), stilul e unul din cele patru (`BAD_STYLE`, „Stilul nu există.”), acordul modelului nu e retras (`CONSENT_WITHDRAWN`, „Artistul a retras acordul.”). Curățarea unui text: sfârșiturile de rând de tip Windows devin rând nou; se scot caracterele de control, cu excepția tabulatorului și a rândului nou; se taie spațiile din margini. Clipul se scrie în starea „ciornă”, cu spec-ul motorului, `consent_id` și `consent_version` luate din acordul modelului; se scrie `studio.clip_requested`. Șeful și organizatorul **nu** cer clipuri.

**STU-18.** **Motorul simulat e determinist.** Același model, aceeași piesă, același format, același stil, același text dau aceeași machetă; un alt text dă alt seed. Algoritmul e în 5.4.

**STU-19.** **Trimiterea la aprobare.** Doar un creator (sau proprietarul): „Clipul îl trimite echipa de conținut.” Verificările: clipul există (`CLIP_NOT_FOUND`, „Clipul nu există.”), e „ciornă” sau „respins” (`BAD_STATE`, „Se trimit la aprobare doar ciornele și clipurile respinse.”), modelul e încă gata (`MODEL_NOT_READY`, „Modelul acestui artist nu mai e disponibil.”), postul de șef există (`NO_APPROVER`, „Postul de șef Social Media nu există în structură.”). Se creează o atribuire (4.9) către șeful Social Media; eventualele erori ale atribuirii se întorc ca atare (de exemplu un post care nu poate atribui sieși). Clipul trece în „trimis”, primește `handoff_id` nou și `sent_at`, iar câmpurile de hotărâre și motivul se golesc. Se scrie `studio.clip_sent`. Retrimiterea unui clip respins face o atribuire **nouă** (alt `handoff_id`).

**STU-20.** **Hotărârea șefului Social Media.** Doar șeful (sau proprietarul). Verificările: dreptul (`NOT_ENTITLED`, „Clipurile le aprobă șeful Social Media.”), clipul există, e „trimis” (`BAD_STATE`, „Clipul nu așteaptă o decizie.”), modelul și acordul nu sunt retrase (`CONSENT_WITHDRAWN`, „Artistul a retras acordul.”), la respingere există motiv (`REASON_REQUIRED`, „O respingere are nevoie de un motiv, care ajunge la cel care a cerut clipul.”). Se scrie decizia (4.9; propunătorul e cel care a cerut, decidentul e șeful). Atribuirea clipului se închide („Închisă”) la aprobare sau se refuză („Refuzată”, cu motivul) la respingere, cu o linie în firul ei, scrisă de postul șefului. Clipul devine „aprobat” sau „respins” cu `decided_by_post_id`, `decided_by_label`, `decided_at`, `decision_id`, `reject_reason`. Se scrie `studio.clip_decided`. **Doar la aprobare**, după toate scrierile, se cere linkul urmărit al clipului ([33 Bucla](33-bucla.md)): linkul există din clipa în care un om a spus da, și niciodată înainte.

**STU-21.** **Programarea publicării (simulat).** Doar șeful (sau proprietarul): „Publicarea o programează șeful Social Media.” Verificările: clipul există, e „aprobat” (`NOT_APPROVED`, „Se programează doar un clip aprobat.”), modelul și acordul nu sunt retrase (`CONSENT_WITHDRAWN`, „Artistul a retras acordul, deci clipul nu se mai poate programa.”), data se poate citi (`BAD_DATE`, „Data nu e validă.”), data nu e în trecut: acceptă până la 60 de secunde înainte de „acum” (`IN_THE_PAST`, „Data trebuie să fie de acum încolo.”), și cel mult 30 de zile înainte (`TOO_FAR`, „Cel mult 30 de zile înainte.”). Clipul devine „programat” cu `scheduled_for` (moment ISO) și `scheduled_by_label`. Se scrie `studio.clip_scheduled`. Nu se scrie nimic în afara acestor două înregistrări și nu se contactează nimic. Starea citită a unui clip „programat” cu `scheduled_for` mai mic sau egal cu „acum” este „publicat” (calculat, nememorat).

**STU-22.** **Legarea de o campanie.** Șeful sau organizatorul (sau proprietarul): „Clipul îl leagă de o campanie șeful Social Media sau organizatorul.” Verificările: clipul există, e „aprobat” sau „programat” memorat (`NOT_APPROVED`, „Se leagă doar un clip aprobat.”), modelul nu e retras (`CONSENT_WITHDRAWN`), campania există (`CAMPAIGN_NOT_FOUND`, „Campania nu există.”). Clipul primește `campaign_id` și `attached_at`; campania **nu se modifică** (un test compară campania înainte și după). Se scrie `studio.clip_attached`. Formularul se arată doar pentru clipuri fără campanie legată și doar dacă există campanii.

**STU-23.** **Retragerea acordului.** Oricând, dar doar de artistul actului (sau proprietar). Dacă nu există niciun acord nereetras al actului: `NO_CONSENT`, „Nu ai niciun acord dat.” Altfel: toate acordurile nereetrase ale actului primesc `withdrawn_at`; toate modelele nereetrase ale actului primesc `withdrawn_at`; pentru fiecare model, clipurile lui „vii” se opresc: „ciornă”, „trimis”, „respins” și „programat” al cărui moment **nu** a trecut încă. Un clip „trimis” își refuză întâi atribuirea (de către postul destinatar, cu motivul). Fiecare clip oprit primește starea „oprit” și `stopped_reason` „Consimțământul artistului a fost retras.” și o intrare `studio.clip_stopped`. Un clip „aprobat” **nu** se oprește; un clip „programat” a cărui oră a trecut (deci „publicat”) nu se oprește. O singură intrare `studio.consent_withdrawn` cu numărătorile. Rezultatul: acorduri, modele și clipuri oprite (numere). Nimic nu se șterge, iar textul acordului din înregistrare rămâne neschimbat.

**STU-24.** **Efectele retragerii.** După retragere: un clip aprobat nu se mai programează (STU-21), nu mai primește hotărâre (un clip „trimis” oprit nu mai e „trimis”), nu mai are link urmărit care să conteze ([33](33-bucla.md): linkul se citește doar cât modelul și acordul nu sunt retrase), modelul dispare din lista celor gata, un clip nou nu se mai cere pentru el (`MODEL_NOT_READY`). Artistul poate începe din nou: un acord nou și o scanare nouă sunt permise (scanarea retrasă nu e „vie”).

**STU-25.** **Ce clipuri citește fiecare.** Șeful, organizatorul și proprietarul: toate. Un creator: pe cele cerute de postul lui sau de orice post al echipei „Creatori”. Un artist: doar ale actului lui, și doar în stările: clipuri obișnuite și de montaj „aprobat”, „programat”; clipuri Jackpot „trimis”, „aprobat”, „respins”, „programat”, „oprit”. Oricine altcineva: nimic. Ordinea: după `requested_at` descrescător, apoi id descrescător. Pentru o sesiune de artist `reject_reason` e nul.

**STU-26.** **Linkul urmărit pe rând.** Un rând de clip are `link` doar dacă clipul „contează” (stare memorată „aprobat” sau „programat”, modelul și acordul nereetrase) **și** are un link; cifrele (deschideri, în coș, comenzi) vin din blocul Bucla ([33](33-bucla.md)) și sunt zero dacă nu există încă numărări. Altfel `link` e nul.

**STU-27.** **Pagina de consolă.** Se deschide doar pentru organizator, creator, șef (STU-03); altfel 404. Fiecare card apare după dreptul sesiunii (3.1.3). Datele se citesc proaspăt, fără memorie. Un `?ca=` la un post fără drept Studio dă 404.

**STU-28.** **Pagina artistului.** Doar artistul actului și proprietarul (STU-07). O sesiune fără drept asupra actului: 404 din pagină. Cardul Studio apare doar dacă citirea vederii artistului reușește (artist sau proprietar). Pentru proprietar, clipurile se citesc ca pentru artistul actului (cu motivul de respingere ascuns).

**STU-29.** **Camera.** Cadrele rămân în browser: se țin ca bloburi, se arată din adrese de obiect, adresele se eliberează la trimitere, la oprire și la ieșire; ce pleacă spre server e doar numele (`camera-1.jpg` până la `camera-3.jpg`), mărimea blobului și SHA-256 în hexazecimal minuscul. Codul cardului nu trebuie să folosească date de formular și nu trebuie să lipească octeți în nicio cerere.

**STU-30.** **Acțiunile de server.** Fiecare acțiune citește identitatea din sesiune, niciodată din formular; singurul câmp de formular care schimbă cine acționează este `as`, și doar pentru proprietar (STU-05). Fără sesiune: „Nu ești autentificat.” / „You are not signed in.” Un refuz de identitate la acțiunile artistului: „Rolul tău nu are voie să facă asta.” Erorile din domeniu se întorc cu primul mesaj, în română. După o reușită se reîmprospătează `/consola/studio` (și, pentru acțiunile consolei, `/consola/departament/<id>` și `/consola/bucla`; pentru cele ale artistului, `/artist/<act>`). Un fișier de acțiuni de server trebuie să exporte doar operații asincrone (și tipuri).

**STU-31.** **GraphQL.** Operațiile Studio trec prin matricea de acces (5.9) și răspund cu formă fixă; niciun răspuns, pentru nicio sesiune, nu conține calea modelului (nici „engine://”, nici un câmp `path`); creatorii și șeful nu primesc nicio amprentă, nume de fișier, listă de fișiere sau scop.

**STU-32.** **Înregistrările nu se șterg.** Acordurile, scanările, modelele și clipurile nu se șterg și nu se rescriu în afara tranzițiilor descrise. Retragerea marchează, respingerea marchează, oprirea marchează.

**STU-33.** **Jurnalul.** Fiecare scriere de mai sus adaugă exact intrarea din 4.9, cu `synthetic` adevărat, în aceeași salvare cu scrierea.

**STU-34.** **Timpul e al citirii.** Nicio stare care depinde de timp nu are cronometru: starea unei scanări (STU-13) și starea „publicat” (STU-21) se calculează la fiecare citire cu ceasul de la acel moment. Un ecran deschis își vede starea nouă doar când se citește din nou.

**STU-35.** **Scenariul.** Scenariul „De la scanare la clip aprobat” (5.10) folosește aceleași operații ca oamenii, nu repetă ce a făcut deja un om și nu face nicio cerere în afară.

**STU-36.** **Turul ghidat.** Cardul „Clipuri de aprobat” și cardul „Clipurile” poartă atributele `data-tour` din 3.1.3, iar starea cozii de aprobare se calculează: dacă există un clip „trimis”: „așteaptă”; altfel, dacă există un clip cu starea „aprobat”, „programat”, „oprit” sau „publicat”: „aprobat”; altfel „nimic”.

**STU-37.** **Texte.** Ecranele Studio, în ambele limbi, nu au liniuță lungă. Marca și nota „text de demo, neverificat juridic” rămân în română în nota acordului.

**STU-38.** **Ordine și tăieri.** Ordinile de afișare sunt cele din 5.1 și 3.1.3 (acorduri: după `given_at` descrescător, apoi id descrescător; scanarea artistului: cea mai nou trimisă; modelul: cel mai nou creat; acordul „curent” al vederii artistului: primul nereetras, altfel cel mai nou).

### 5.2 Fluxul 1: acordul și scanarea (artistul)

1. Artistul deschide `/artist/<act>`, vede cardul Studio la pasul 1 (starea acordului „niciunul”).
2. Bifează căsuța; apasă „Dau acordul”. Acțiunea cheamă acordul cu versiunea de pe ecran (STU-06). Verificările, în ordine: dreptul (STU-07), actul există, versiunea e cea curentă, există deja un acord deschis (atunci se întoarce acela). Se scrie acordul, `studio.consent_given`. Mesajul: „Acordul tău e înregistrat. Poți trimite acum cele trei imagini.”
3. Pagina se reîmprospătează: apare „Acord dat la ...” și pasul 2.
4. „Folosește cele 3 imagini de test”: serverul citește cele trei fișiere SVG din directorul public al aplicației, calculează mărimea (octeți) și SHA-256 al fiecăruia și cheamă trimiterea (STU-08). Sau, din cameră (3.2.5), trimiterea listei de trei înregistrări. Se scrie scanarea („primită”), acordul primește `scan_id`, se scrie `studio.scan_submitted`. Mesajul: „Scanarea a ajuns la organizator. Vezi aici cum merge.” (imagini de test) sau „Scanarea a ajuns la organizator. Imaginile au rămas pe dispozitivul tău.” (cameră).
5. Artistul vede „Unde a ajuns” cu „Primită, așteaptă organizatorul”.

### 5.3 Fluxul 2: hotărârea organizatorului și modelul

1. Organizatorul deschide `/consola/studio`; scanarea apare în „Scanări de aprobat” cu fișierele (nume, mărime, 12 caractere din amprentă) și acordul.
2. „Aprobă scanarea”: se aplică STU-12; mesajul „Scanarea e aprobată. Modelul se pregătește (simulat).” Scanarea trece în lista „Hotărâte” (starea citită „Aprobată de organizator”), apoi, la reîmprospătări, „În antrenare (simulat)” și „Gata” (STU-13).
3. „Respinge”: dialogul cere motivul; fără motiv butonul de confirmare e dezactivat; cu motiv: scanarea devine „respinsă”, nu se face niciun model, artistul vede „Scanarea anterioară a fost respinsă. Motivul: ...”. O a doua hotărâre asupra aceleiași scanări: `ALREADY_DECIDED`.
4. La aprobare artistul vede starea scanării și „Modelul: se pregătește (simulat)”, apoi „gata (simulat)”. Creatorii văd artistul în „Artiști cu model gata” abia când modelul e gata.

### 5.4 Fluxul 3: cererea de clip și motorul simulat

Un creator completează formularul (3.1.3 B) și apasă „Fă ciorna”; se aplică STU-17. Motorul simulat produce descrierea machetei astfel (deterministic, fără aleatoriu):

1. **Seed.** Se compune textul: id-ul modelului, o bară verticală, piesa curățată, bară verticală, formatul, bară verticală, stilul, bară verticală, textul curățat. Seed-ul este amprenta FNV-1a pe 32 de biți a acestui text: se pornește de la valoarea 2166136261; pentru fiecare unitate de cod UTF-16 a textului se face XOR cu valoarea unității, apoi se înmulțește cu 16777619, păstrând doar ultimii 32 de biți (înmulțire modulo 2 la puterea 32); rezultatul e fără semn.
2. **Paleta** = paleta cu indicele (seed modulo 5) din tabelul 4.7.
3. **Mișcarea** = elementul cu indicele ((seed deplasat la dreapta cu 3 biți, fără semn) modulo 4) din lista „pulse”, „wave”, „orbit”, „grid”.
4. **Durata** = 8 secunde dacă stilul e „minimal”; altfel 12 plus (seed modulo 7), adică între 12 și 18.
5. **Aspectul** = „9:16” pentru TikTok, „4:5” pentru Instagram.
6. headline = numele artistului; track = piesa; caption = textul.

Exemple verificabile: 4.8. După aceea clipul se scrie ca „ciornă” (STU-17).

### 5.5 Fluxul 4: de la ciornă la clip programat

1. **Trimite la aprobare** (creatorul; din cardul „Clipurile”, doar pentru „Ciornă” sau „Respins”): STU-19. Se creează atribuirea către `F74` cu termenul peste 24 de ore și firul ei ([11](11-mesaje-jurnal.md): un fir în care participă postul creatorului și șeful, cu primul mesaj de deschidere al atribuirii). Mesajul: „Clipul a plecat la șeful Social Media.” Clipul apare în „Clipuri de aprobat” al șefului și iese din lista lui „Clipurile”.
2. **Respinge** (șeful): dialogul cere motivul; STU-20. Atribuirea trece în „refuzată” cu `refuse_reason`; în firul ei apare linia „Refuzată: Clip de aprobat: <artist> · <piesa>. Motiv: <motiv>”; clipul devine „respins” și apare la creator cu „Respins: <motiv>” și butonul „Retrimite la aprobare”. Mesajul: „Clipul e respins. Motivul a ajuns în fir.”
3. **Retrimite** (creatorul): ca la pasul 1, cu atribuire nouă; după aceea șeful poate aproba.
4. **Aprobă** (șeful): STU-20; atribuirea trece în „închisă”, în fir apare „Închisă: Clip de aprobat: <artist> · <piesa>.”; clipul devine „aprobat”; se cere linkul urmărit ([33](33-bucla.md)), deci în cardul clipului apare linia „Link urmărit către magazin: /c/<cod> · 0 deschideri, 0 în coș, 0 comenzi”. Mesajul: „Clipul e aprobat.”
5. **Programează** (șeful): câmpul „Când” are implicit ora serverului plus o oră; acțiunea citește valoarea câmpului ca oră locală a serverului, o convertește în moment ISO și cheamă STU-21. O valoare care nu se poate citi se trimite ca text fără sens și dă `BAD_DATE`. Mesajul: „Publicarea e programată (simulat). S-a scris doar o înregistrare.” Clipul arată „Programat (simulat)”; după momentul programat arată „Publicat (simulat)”.
6. **Leagă de campanie** (șeful sau organizatorul): STU-22. Mesajul: „Clipul e legat de campanie ca material oficial.” Cardul arată „Material oficial în campania <id>.”

### 5.6 Fluxul 5: retragerea acordului

Artistul apasă „Retrage acordul”, confirmă în dialog; se aplică STU-23. Mesajul: „Ai retras acordul. Modelul e marcat retras, iar clipurile care nu erau aprobate s-au oprit.” Cardul revine la pasul 1 cu „Ai retras acordul la <moment>. Dacă vrei, poți începe din nou.” și „Scanarea e retrasă împreună cu acordul.” Creatorii nu mai văd artistul în „Artiști cu model gata”; clipurile oprite apar cu „Oprit: Consimțământul artistului a fost retras.”; un clip aprobat rămâne „Aprobat” dar nu mai are link urmărit care să conteze și nu se mai programează (`CONSENT_WITHDRAWN`: „Artistul a retras acordul, deci clipul nu se mai poate programa.”).

### 5.7 Ce citește fiecare rol (rezumat pentru vederi)

| Vedere | Cine | Rezultat | Refuz |
|---|---|---|---|
| Vederea artistului | artistul actului, proprietarul | acord, scanare, model, clipuri (STU-25) | `NOT_ENTITLED`, „Studio-ul artistului îl vede artistul.”; `ACT_NOT_FOUND`, „Actul nu există.” |
| Coada de scanări | organizator, proprietar | STU-16 | `NOT_ENTITLED`, „Scanările le citește organizatorul.” |
| Modelele gata | creator, șef, organizator, proprietar | lista id și nume (STU-15) | listă goală pentru ceilalți |
| Clipurile | după STU-25 | rânduri de clip | listă goală pentru ceilalți |

Starea cozii de aprobare: STU-36.

### 5.8 Acțiunile de server

**Consola** (`/consola/studio`), șase acțiuni, toate cu formă „{error}” sau „{done}” întoarsă formularului: hotărârea scanării (câmpurile `id`, `approve` cu valoarea `da` pentru aprobare, `reason`, `as`), cererea de clip (`model`, `track`, `format`, `style`, `text`, `as`), trimiterea (`id`, `as`), hotărârea clipului (`id`, `approve`, `reason`, `as`), programarea (`id`, `at`, `as`), legarea (`id`, `campaign`, `as`). Pașii: se citește sesiunea (fără sesiune: eroare „Nu ești autentificat.”), se rezolvă cine acționează (STU-05), se cheamă operația de domeniu cu ceasul curent, se întoarce primul mesaj de eroare sau mesajul de reușită din 3.1.9, se reîmprospătează paginile (STU-30).

**Pagina artistului**, patru acțiuni: acordul (act, versiune), scanarea din imaginile de test (act), scanarea din cameră (act, lista de trei), retragerea (act). Fiecare începe cu verificarea „e artistul acestui act sau proprietarul?” (altfel „Rolul tău nu are voie să facă asta.”), apoi cheamă operația cu sesiunea curentă și reîmprospătează `/artist/<act>` (scanările reîmprospătează și `/consola/studio`; retragerea la fel). **Anunțul** („Întârzii”, „Nu mai pot ajunge”) are acțiunea lui, descrisă în [21](21-siguranta-publicului.md).

### 5.9 GraphQL (operațiile Studio)

Rută `/api/graphql` ([02](02-magazie-date.md) 5.6, 5.7). Răspuns de formă fixă pentru mutații: la reușită `{ ok: true, ...câmpuri, user_errors: [] }`, la eșec `{ ok: false, user_errors: [{ code, message }] }`. Refuzul matricei de acces (înainte de operație): HTTP 403, mesajul „Rolul „<rol>” nu poate apela „<operația>”.”

| Operație | Argumente | Răspuns la reușită | Cine |
|---|---|---|---|
| `scena_studioArtist` (interogare) | `act` | ok, act, name, consent, scan, model, clips, user_errors | artist (actul din sesiune), organizator (doar prin matrice; domeniul refuză cu `NOT_ENTITLED`), proprietar |
| `scena_studioScans` | nimic | ok, pending, decided; la refuz ok fals, pending și decided goale, user_errors | organizator, proprietar |
| `scena_studioModels` | nimic | ok adevărat, models (id și name), user_errors; lista e goală pentru cei fără drept | organizator, creator, șef, proprietar |
| `scena_studioClips` | nimic | ok adevărat, clips (rânduri), user_errors | organizator, creator, șef, proprietar |
| `scena_studioConsent` | `act`, `version` | ok, consent_id | artist (actul lui), proprietar |
| `scena_studioScan` | `act`, `files` (trei elemente `{name, size, hash}`) | ok, scan_id | artist (actul lui), proprietar |
| `scena_studioWithdraw` | `act` | ok, consents, models, clips (numere) | artist (actul lui), proprietar |
| `scena_studioDecideScan` | `id`, `approve`, `reason` | ok, scan_id | organizator, proprietar |
| `scena_studioRequestClip` | `modelId`, `track`, `format`, `style`, `text` | ok, clip (rând de clip) | post creator, proprietar (organizatorul trece de matrice, dar domeniul răspunde `NOT_ENTITLED`) |
| `scena_studioSendClip` | `id` | ok, clip | post creator, proprietar |
| `scena_studioDecideClip` | `id`, `approve`, `reason` | ok, clip | post șef, proprietar |
| `scena_studioScheduleClip` | `id`, `at` (moment ISO) | ok, clip | post șef, proprietar |
| `scena_studioAttachClip` | `id`, `campaignId` | ok, clip | post șef, organizator, proprietar |

Matricea, pe sesiune (testată pe cele 13 operații): fără sesiune, client, echipă: toate refuzate; marketing: toate refuzate; artist: doar `scena_studioArtist`, `scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw`, și numai cu `act` egal cu actul din sesiune; organizator: trece peste toate **în afară de** acord, scanare, retragere (acestea îi sunt refuzate: 403); post: doar operațiile de modele și clipuri după tipul postului (`scena_studioModels` și `scena_studioClips` pentru creator sau șef; cererea și trimiterea pentru creator; hotărârea, programarea și legarea pentru șef), iar un post din alt departament nu atinge nimic din Studio; proprietar: toate. Operația `scena_studioArtist` pentru un post (creator sau șef) e refuzată.

Forma intrării pentru fișiere: `{ name: text, size: număr întreg, hash: text }` (câmpul se numește `hash`).

### 5.10 Scenariul „De la scanare la clip aprobat”

Id: `de-la-scanare-la-clip-aprobat`. Titlu: „De la scanare la clip aprobat”. Rezumat: „Un artist dă acordul și trimite trei imagini, organizatorul aprobă scanarea, modelul de demo se pregătește (simulat), echipa de conținut, care vede doar numele, face o machetă de clip, șeful Social Media o aprobă și programează publicarea (simulat). Nimic nu pleacă din aplicație.” Motorul de scenarii: [37 Regie și scenarii](37-regie-scenarii.md); aici doar conținutul.

**Actori.** Actul scenariului: al doilea act al programului (nume inventat). Creatorul: postul „Editor conținut live”, altfel primul post al echipei. Șeful: `F74`. Fișierele: cele trei ale scenariului (4.8). Panourile (privitori): „artist” (rol artist, „Pagina artistului”, calea `/artist/<act>`), „organizator” (rol organizator, „Studio, organizatorul”, `/consola/studio`), „creatori” (rol organizator, „Studio, echipa de conținut”, `/consola/studio?ca=<id creator>`), „social” (rol organizator, „Studio, șeful Social Media”, `/consola/studio?ca=<id șef>`).

**Blocat** dacă: programul nu are niciun act: „Programul nu are niciun act. Apasă „Pornește de la zero”.”; structura nu are postul de șef sau echipa „Creatori”: „Structura nu are postul de șef Social Media sau echipa Creatori.”; actul are deja un acord deschis sau o scanare vie: „„<actul>” are deja un acord sau o scanare în Studio. Apasă „Pornește de la zero” ca să joci scenariul din nou.”

**Pașii** (momentul de la pornirea scenariului, în secunde; fiecare pas, când vine rândul lui, face acțiunea doar dacă omul nu a făcut-o deja):

| # | La secunda | Eticheta | Actor | Legenda (text afișat) | Acțiunea | Așteaptă (motiv afișat) până când |
|---|---|---|---|---|---|---|
| 1 | 0 | „Artistul citește textul și dă acordul.” | artist | „Acordul e un pas separat, cu înregistrarea lui: scopul, textul exact de pe ecran, versiunea și data. Textul e de demo, neverificat juridic.” Decizie: „Artistul alege dacă acceptă să existe un model de demo al imaginii lui. Poate retrage acordul oricând.” | dă acordul, dacă nu există unul deschis sau o scanare vie | nu așteaptă |
| 2 | 8 | „Artistul trimite cele trei imagini de test.” | artist | „La server ajung doar numele, mărimea și amprenta fiecărei imagini, nu imaginile. Scanarea apare în coada organizatorului.” | trimite scanarea, dacă există acord deschis și nu există scanare vie | „Pasul așteaptă acordul artistului.” cât timp nu există nici acord deschis, nici scanare vie |
| 3 | 18 | „Organizatorul aprobă scanarea.” | organizator | „Aprobarea e o decizie în registru, cu scanarea și acordul ca temei. Modelul de demo începe să se pregătească.” Decizie: „Organizatorul aprobă sau respinge scanarea (o respingere cere un motiv pe care artistul îl vede). Aici o aprobă.” | aprobă scanarea, dacă e „primită” | „Pasul așteaptă ca artistul să trimită imaginile.” (nu există scanare) sau „Acordul a fost retras, deci scenariul nu mai poate merge mai departe. Oprește-l.” |
| 4 | 40 | „Modelul se antrenează, simulat.” | artist | „Nu se antrenează nimic în realitate: stările trec doar după ceas, fără cronometre. Artistul vede „în antrenare”, echipa de conținut încă nu vede nimic.” | nimic | „Pasul așteaptă ca artistul să trimită imaginile.”, „Acordul a fost retras...”, „Pasul așteaptă aprobarea scanării.” sau „Pasul așteaptă ca antrenarea simulată să înceapă.” (cât timp starea e „aprobată”) |
| 5 | 72 | „Modelul e gata: echipa de conținut vede numele artistului.” | creatori | „Echipa de conținut vede doar numele artistului, nu imaginile, nu acordul și nu calea modelului. Își poate cere o machetă de clip.” | nimic | modelul nu e gata: „Modelul încă se antrenează, simulat. Pasul așteaptă ca antrenarea să se termine.” (sau cele de la pașii 2 și 3, după situație); dacă există deja un clip al scenariului, nu mai așteaptă |
| 6 | 82 | „Echipa de conținut face o machetă de clip.” | creatori | „Piesa, formatul TikTok, stilul UGC și un text. Motorul simulat desenează mișcare abstractă cu numele artistului, marcată „machetă de demo, conținut generat cu AI”.” | face clipul („Valul de vară”, TikTok, UGC, „Vine vara, vin și eu pe scenă.”), dacă nu există și modelul actului e gata; reține id-ul clipului în datele rulării | ca la pasul 5 |
| 7 | 92 | „Clipul pleacă la aprobare.” | creatori | „Clipul trimis la aprobare devine o sarcină atribuită șefului Social Media, cu un fir de discuție în care se întoarce răspunsul.” | face clipul dacă lipsește, apoi îl trimite dacă e „ciornă” sau „respins” | ca la pasul 5, apoi „Pasul așteaptă ca macheta să fie trimisă la aprobare.” |
| 8 | 104 | „Șeful Social Media aprobă clipul.” | social | „Aprobarea e o decizie înregistrată: cine a cerut, cine a aprobat și pe ce acord. O respingere ar cere un motiv, care ajunge în fir la cel care a cerut clipul.” Decizie: „Șeful Social Media aprobă sau respinge clipul. Aici îl aprobă.” | aprobă clipul, dacă e „trimis” | „Pasul așteaptă ca macheta să fie trimisă la aprobare.” cât clipul e ciornă, respins sau lipsește |
| 9 | 116 | „Șeful Social Media programează publicarea, simulat.” | social | „Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins.” | programează clipul la „acum plus 1 oră”, dacă e „aprobat” | „Clipul a fost respins, deci nu se mai poate programa. Oprește scenariul.” / „Clipul a fost oprit, deci nu se mai poate programa. Oprește scenariul.” / „Pasul așteaptă decizia șefului Social Media.” (cât e „trimis”, ciornă sau lipsește) |

Reguli: scenariul nu inventează pași: dacă modelul nu e gata, pașii 6 până la 9 așteaptă și nu se face niciun clip (în ritm prea grăbit, pas cu pas, scenariul rămâne „în curs”, cu mai puțin de 5 pași terminați). Dacă un om a făcut deja ceva (de exemplu organizatorul a aprobat scanarea înainte de pasul 3), pasul nu repetă: rămâne o singură intrare `studio.scan_decided`. La final: o singură intrare `studio.scan_decided`, `studio.clip_decided` și `studio.clip_scheduled`; două decizii în registru care încep cu „Studio:”; clipul e „programat” pe actul scenariului. Un act cu acord deja dat blochează pornirea (cod `BLOCKED`).

### 5.11 Pagina artistului: reguli de afișare

1. Pagina citește vederea artistului din `artist_view` ([21](21-siguranta-publicului.md), [19](19-logistica-program.md), [32](32-campanii-clipuri.md)); dacă actul nu e în program: 3.2.7.
2. Cardul „Anunțul tău” apare cât timp artistul are un anunț oarecare (cel mai nou al actului, indiferent de stare).
3. Formularul „Anunță organizatorul” se arată dacă nu există anunț activ (nu există, sau cel mai nou e „rezolvat”) sau dacă anunțul activ e „nou”; când anunțul e „în lucru”, în loc de formular apare textul „Echipele lucrează la anunțul tău, așa că nu mai poți schimba mesajul acum.” (regula de înlocuire a anunțului: [21](21-siguranta-publicului.md)).
4. Pagina nu arată alt act și nu lasă să se vadă altceva decât al sesiunii.

### 5.12 Desenul machetei (previzualizarea)

Un număr mic stabil, folosit la poziții: `la(seed, i, mod)` = ((înmulțirea pe 32 de biți a lui [seed XOR (i înmulțit cu 2654435761, redus la 32 de biți)] cu 0x45d9f3b, apoi deplasare la dreapta cu 8 biți fără semn) modulo `mod`. Un constructor poate alege alte poziții, atâta timp cât desenul rămâne determinist pentru același seed; elementele obligatorii sunt cele de la sfârșitul listei. Forma descrisă:

1. Pânză 90 pe `h` (160 pentru 9:16, 112 pentru 4:5); fundal dreptunghi în culoarea 3 a paletei.
2. Forme, după mișcare, cu culorile alternând culoarea 1 (indice par) și culoarea 2 (indice impar): `pulse`: 6 cercuri cu centrul la x = 10 plus `la(seed, i, 70)` și y = 10 plus `la(seed, i plus 9, h minus 50)`, raza 6 plus `la(seed, i plus 3, 12)`, opacitate 0,8, întârziere de animație i ori 0,37 s; `wave`: 6 dreptunghiuri pe toată lățimea, înălțime 5, colț 2,5, la y = 12 plus i ori ((h minus 60) împărțit la 6), opacitate 0,75, întârziere i ori 0,5 s; `orbit`: un grup care se rotește, cu 6 cercuri așezate pe un cerc în jurul punctului (45, h împărțit la 2 minus 10), unghi i împărțit la 6 ori 2π, distanță 14 plus (i modulo 3) ori 8, raza 4 plus (i modulo 3) ori 2; `grid`: 12 pătrate de 16 cu colț 3, la x = 8 plus (i modulo 4) ori 20 și y = 14 plus (partea întreagă a lui i împărțit la 4) ori 20, culoare culoarea 1 dacă i modulo 3 e 0, altfel culoarea 2, întârziere i ori 0,21 s.
3. Numele artistului (headline): text centrat la x = 45 și y = jumătatea înălțimii, aldin, mărime 9, alb cu contur subțire în culoarea de fundal, rupt în cel mult 2 rânduri de cel mult 14 caractere (spațiere 10 între rânduri).
4. Piesa: centrat, la y = jumătatea înălțimii plus 24, mărime 6, în culoarea 1, primele 28 de caractere.
5. Textul clipului: centrat, la y = jumătatea înălțimii plus 36, mărime 4,6, alb, opacitate 0,9, rupt în cel mult 3 rânduri de cel mult 20 de caractere (spațiere 6); un text mai lung se taie, iar ultimul rând se termină cu „…” (rândul tăiat la lungimea maximă minus 1, plus „…”).
6. Banda de jos: dreptunghi închis la culoare, opacitate 0,72, înălțime 17, la y = h minus 17; în ea marca (`data-testid="clip-mark"`), centrată la y = h minus 10, mărime 4,4, aldin, albă, ruptă în cel mult 2 rânduri de cel mult 24 de caractere (spațiere 6).
7. **Ruperea în rânduri**: textul se împarte la spații; se adaugă cuvinte pe rând cât lungimea nu depășește maximul; un cuvânt care nu încape începe un rând nou; rândurile peste limită se aruncă.
8. Animațiile (pulsul, deriva, rotația) sunt CSS simplu; un utilizator cu „redu mișcarea” nu trebuie să vadă mișcare (regula generală din [../03-design.md](../03-design.md)).

### 5.13 Regula codului: fără rețea și fără SDK

Un test de arhitectură parcurge toate fișierele modulului (domeniul Studio, componentele Studio, rezolvatorii GraphQL ai Studio, pagina de consolă și acțiunile ei, acțiunile și cardul artistului, scenariul) și verifică, pentru fiecare, că nu conține: un apel de cerere de rețea, utilizarea obiectelor de cereri XMLHttpRequest, WebSocket, trimiterea de semnale în fundal, EventSource; numele bibliotecilor sau serviciilor Anthropic, ElevenLabs, HeyGen, Replicate, OpenAI; accesarea variabilelor de mediu care încep cu ANTHROPIC sau ELEVENLABS. Testul cere cel puțin zece fișiere citite.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser, variabile de mediu

- **Servicii externe: niciunul** (STU-01). Variabile de mediu: niciuna a modulului.
- **Camera**: API-ul browserului pentru dispozitive media (cerere video, `facingMode` „user”, fără sunet). Dacă lipsește, e refuzat sau eșuează: mesajul din 3.2.5; imaginile de test rămân calea de rezervă. Cadrele se desenează pe un canvas (lățime cel mult 640 px, JPEG 0,8) și se amprentează cu SHA-256 din API-ul de criptare al browserului. Adresele de obiect ale cadrelor se eliberează la trimitere, oprire și ieșire.
- **Imaginile de test**: trei fișiere statice în directorul public al aplicației, servite de la `/studio/scan-demo-<n>.svg`; serverul le citește pentru mărime și amprentă la „Folosește cele 3 imagini de test”.
- **Magazia de fișiere** (`/api/studio/blob`, încărcări și descărcări, buckete): nu e folosită de acest modul. E infrastructura clipurilor fanilor ([28](28-frontrow-studio-fani.md)) și a galeriei Creație ([30](30-creatie.md)); variabilele ei de mediu (`SCENA_PERSIST`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_SESSION_SECRET`) sunt descrise acolo.
- **Sondajul live** pe pagina artistului: [02](02-magazie-date.md) 5.8; notificările `studio.*`: [02](02-magazie-date.md) 5.8.4.
- **Ora**: orice „acum” al modulului vine din ceasul aplicației (ceasul demo acolo unde aplicația îl folosește pentru restul; modulul însuși folosește ora curentă a cererii). Câmpul „Când” de programare e `datetime-local`, fără fus: se citește ca ora locală a serverului.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Artistul dă acordul de două ori la rând | A doua oară se întoarce acordul existent; nu se scrie un al doilea |
| Acord dat cu text vechi (pagină deschisă înainte de o schimbare de text) | `STALE_TEXT`, „Textul acordului s-a schimbat. Citește-l din nou.” |
| Trei fișiere dintre care unul cu amprentă de 3 caractere | `BAD_FILE`; nu se scrie nimic |
| Două fișiere | `FILES`, „Scanarea are exact 3 imagini.” |
| Fișier cu un câmp în plus (de exemplu octeți) | Scanarea reușește; câmpul în plus nu se păstrează |
| Scanare fără acord | `NO_CONSENT` |
| A doua scanare cât prima e vie | `ALREADY_SCANNED` |
| Retragere fără niciun acord | `NO_CONSENT`, „Nu ai niciun acord dat.” |
| Acordul retras înainte de hotărârea organizatorului | Scanarea apare în „Hotărâte” cu „Consimțământ retras”; hotărârea dă `CONSENT_WITHDRAWN` |
| Aprobare de scanare de către creator, șef sau artist | `NOT_ENTITLED` |
| Hotărâre pe o scanare deja hotărâtă | `ALREADY_DECIDED` |
| Respingere fără motiv sau cu motiv doar din spații | `REASON_REQUIRED`; în dialog butonul de confirmare e dezactivat |
| Cerere de clip la secunda 10 după aprobare (modelul nu e gata) | `MODEL_NOT_READY` |
| Cerere de clip de către șef sau organizator | `NOT_ENTITLED` |
| Format „youtube”; piesă goală | `BAD_FORMAT`; `TRACK_REQUIRED` |
| Piesă de 81 de caractere | `TRACK_REQUIRED` (aceeași eroare) |
| Text de 201 caractere | `TEXT_REQUIRED` |
| Trimitere la aprobare a unui clip aprobat sau trimis | `BAD_STATE` |
| Trimitere când nu există postul de șef | `NO_APPROVER` |
| Respingere de clip de către creator | `NOT_ENTITLED` |
| Programare a unui clip neaprobat | `NOT_APPROVED` |
| Programare în trecut cu peste 60 s; la peste 30 de zile; dată nevalidă | `IN_THE_PAST`; `TOO_FAR`; `BAD_DATE` |
| Programare la „acum minus 30 s” | Se acceptă (toleranță de 60 s) |
| Clip programat al cărui moment a trecut, apoi se retrage acordul | Nu se oprește (e „publicat”); linkul lui urmărit nu mai contează |
| Clip aprobat, acord retras | Rămâne „aprobat”; nu se mai programează; fără link urmărit care să conteze |
| Legare de campanie inexistentă | `CAMPAIGN_NOT_FOUND`; legare de creator: `NOT_ENTITLED` |
| Legarea unui clip deja legat | formularul nu se arată; prin API se rescrie legătura cu noul id și un nou `attached_at` |
| `?ca=` la un post fără drept | 404 |
| Lista modelelor gata e goală | creatorul vede „Niciun artist nu are modelul gata. ...” și nu formularul |
| Artistul se uită la pagină în timpul „antrenării” | vede „În antrenare (simulat)”; starea nouă apare la următoarea citire |
| Pagina artistului pentru un act inexistent | 404 (sau redirecționare dacă are misiuni Frontrow; sau cardul de mesaj, 3.2.7) |
| Camera refuzată | mesajul „Camera nu s-a deschis (...)”; imaginile de test merg în continuare |
| Camera pornită, fără cadru încă | „Fă poza” nu face nimic |
| Cadrul al patrulea | butonul e dezactivat la 3 poze |
| Dialog de retragere: Escape sau clic pe fundal | se închide fără retragere |
| Starea bifei „Am citit textul” după o retragere | nu se resetează (rămâne cum a lăsat-o artistul); butonul rămâne activ dacă era bifată |
| Două sesiuni aprobă același clip | a doua primește `BAD_STATE` (clipul nu mai e „trimis”) |

### 6.3 Precizări

Precizările de aici au prioritate peste orice altă secțiune.

1. **Scanare respinsă, cum merge mai departe.** Acordul unei scanări respinse rămâne „dat” și are `scan_id` completat, deci nu mai e „deschis”. Cardul artistului arată totuși pasul 2 cu mesajul „Scanarea anterioară a fost respinsă. Motivul: ...”, dar o nouă trimitere din acest ecran dă `NO_CONSENT` („Mai întâi acordul: fără el nu se trimite nimic.”), pentru că nu există un acord deschis, iar ecranul nu mai oferă pasul 1. Calea care funcționează în ecran: „Retrage acordul”, apoi un acord nou, apoi o scanare nouă. Prin API se poate da un acord nou chiar fără retragere. Constructorul trebuie să **păstreze** comportamentul (testele nu acoperă cazul) și poate să îl îmbunătățească doar dacă păstrează toate regulile din 5.1; îmbunătățirea nu trebuie să schimbe niciun rând din secțiunea 7.
2. **Marketing.** Rolul „marketing” trece de poartă pe `/consola/studio`, dar pagina dă 404 pentru el: nu are un post Studio. Lucrul lui e în studioul fanilor ([28](28-frontrow-studio-fani.md)); nu i se dă pagina de consolă a acestui modul.
3. **Organizatorul pe pagina artistului.** Poarta refuză organizatorului calea `/artist/...` (403), chiar dacă regula internă de pagină l-ar lăsa. Organizatorul vede Studio-ul artistului doar prin coada de scanări de pe `/consola/studio`.
4. **`?ca=` pe scenariu.** Panourile scenariului al căror rol e „organizator” primesc `?ca=<id post>`; parametrul are efect doar pentru sesiunea de proprietar (STU-05). Modul în care privitorii sunt arătați este al motorului de scenarii ([37](37-regie-scenarii.md)).
5. **„Publicat” nu se memorează.** Stările memorate sunt cele din 4.4; „publicat” apare doar la citire. Filtrele care cer „aprobat sau programat” se aplică stării memorate, deci un clip publicat (programat memorat) încă se poate lega de o campanie.
6. **Eticheta de stare a unei scanări retrase.** O scanare cu acord retras își arată „Consimțământ retras” oriunde, chiar dacă înregistrarea ei încă scrie „aprobată” sau „primită”.
7. **Ora în ecrane.** Momentele afișate în carduri sunt UTC, `AAAA-LL-ZZ HH:mm`, nu ora locală a browserului.
8. **Hash în coadă.** Se arată doar primele 12 caractere, urmate de „…” în text; amprenta întreagă nu pleacă către organizator.
9. **Mărimea unei scanări în testele de domeniu**: sub 2000 de caractere serializate pentru înregistrarea scanării plus acordul.
10. **Limba mesajelor de domeniu.** Mesajele de eroare ale domeniului sunt doar în română, chiar cu interfața în engleză; mesajele de reușită și etichetele sunt traduse.
11. **Imaginile de test nu sunt fotografii.** Nicio imagine din Studio nu trebuie să fie o fotografie a unei persoane; machetele nu conțin chipuri.
12. **„Niciun clip încă.”** Textul există în dicționar și nu se arată niciodată (3.1.3 D); un constructor poate să-l includă în dicționar, dar nu trebuie să-l randeze.
13. **Studio nu are program de ședere pe acte care nu sunt în program.** Cardul Studio și operațiile lui cer ca actul să existe în program (`ACT_NOT_FOUND`, „Actul nu există.”).
14. **Spark și Synapse** aparțin lui [30 Creație](30-creatie.md) (apar în `/consola/studio/fani` și `/frontrow/studio`); nu există în `/consola/studio` și nu sunt un mod al acestui modul.

## 7. Criterii de acceptare

Datele de test sunt cele din 4.8. „Magazia de demo” este cea completă din [04](04-start-reset.md).

### 7.1 Grupul de teste «roluri și posturi» (domeniu)

- Dacă se citește structura, atunci șeful Social Media este postul „Head of Social” (`F74`, nivel șef de departament, `dep-74`), creatorii sunt exact posturile „Agent creatori”, „Creator Partnerships Lead” și „Editor conținut live”, toate din `dep-74`, iar numărul total de posturi rămâne 959.
- Dacă se cer drepturile fiecărei sesiuni, atunci proprietarul are organizator, creator și șef; organizatorul are doar organizator (și citește clipuri); șeful are doar șef; creatorul are doar creator; artistul e de tip „artist” fără niciunul și nu deschide pagina de consolă.

### 7.2 Grupul de teste «acordul»

- Dacă un artist trimite scanarea fără acord, atunci `NO_CONSENT`; cu versiune veche, atunci `STALE_TEXT`; cu versiunea curentă, atunci acordul păstrează scopul, textul exact, versiunea, momentul, `withdrawn_at` nul și `scan_id` nul, textul conține „text de demo, neverificat juridic”, și nu s-a scris nicio scanare.
- Dacă un alt artist (alt act) dă acordul pentru actul tău, atunci `NOT_ENTITLED`.

### 7.3 Grupul de teste «scanarea»

- Dacă se trimit trei fișiere valide, atunci scanarea păstrează exact lista (cu câmpurile `name`, `size`, `hash` și nimic altceva) și scanarea plus acordul serializate au sub 2000 de caractere.
- Dacă se trimit două fișiere, atunci `FILES`; dacă o amprentă e „abc”, atunci `BAD_FILE`; dacă o mărime e 1,5, atunci `BAD_FILE`; dacă un nume are 200 de caractere, atunci `BAD_FILE`; dacă un fișier are un câmp în plus cu octeți, atunci scanarea reușește și octeții nu apar în nicio înregistrare.
- Dacă artistul are deja o scanare în lucru sau gata și mai dă un acord, atunci o a doua scanare dă `ALREADY_SCANNED`.

### 7.4 Grupul de teste «stările în timp»

- Dacă o scanare e hotărâtă la secunda 10, atunci starea citită e „primita” la 2, „aprobata” la 10 și 14, „in_antrenare” la 20 și 55, „gata” la 61 și 500; citirea stării nu adaugă nicio intrare de jurnal; lista modelelor gata e goală la 20 și are un element la 70.
- Dacă organizatorul respinge fără motiv, atunci `REASON_REQUIRED`; cu motiv „Imaginile sunt neclare.”, atunci artistul vede scanarea „respinsa” cu acel motiv, nu s-a făcut niciun model, iar o a doua hotărâre dă `ALREADY_DECIDED`.
- Dacă organizatorul aprobă, atunci în registrul deciziilor există o decizie care începe cu „Studio: scanarea”, cu alegerea „Aprobă scanarea”, `decided_at` completat, iar temeiul conține `scanare-0001`, `acord-0001` și versiunea acordului.
- Dacă artistul, creatorul sau șeful încearcă să hotărască o scanare, atunci `NOT_ENTITLED`.

### 7.5 Grupul de teste «echipa de conținut vede doar numele»

- Dacă un model e gata, atunci lista pentru creator are un element cu exact cheile `id` și `name`, serializarea nu conține „engine://”, „hash”, „files”, „test-1.svg”, „consent” sau slugul actului; coada de scanări e refuzată creatorului, șefului și artistului; organizatorul vede în coadă fișierele `test-1.svg`, `test-2.svg`, `test-3.svg`; lista de modele pentru artist e goală.

### 7.6 Grupul de teste «de la cerere la clip aprobat și programat»

- Dacă cererea vine înainte ca modelul să fie gata, atunci `MODEL_NOT_READY`; dacă vine de la șef, atunci `NOT_ENTITLED`; dacă vine de la creator cu model gata, atunci clipul e „ciornă” cu formatul, aspectul `4:5` pentru Instagram, numele artistului ca headline, piesa; piesa goală dă `TRACK_REQUIRED`; formatul „youtube” dă `BAD_FORMAT`; clipul nu conține „engine://”.
- Dacă un clip e trimis la aprobare, atunci există o atribuire de tip „atribuire” către `F74`, de la postul creatorului, cu starea „trimisă”, iar firul ei îl cuprinde pe `F74`.
- Dacă șeful respinge fără motiv, atunci `REASON_REQUIRED`; dacă creatorul încearcă să aprobe, atunci `NOT_ENTITLED`; dacă șeful respinge cu motivul „Textul e prea lung pentru ecran.”, atunci clipul e „respins” cu acel motiv, atribuirea e „refuzată” cu `refuse_reason`, ultimul mesaj din fir conține „Motiv: Textul e prea lung pentru ecran.”; după retrimitere clipul e „trimis” cu alt `handoff_id`, iar șeful îl poate aproba.
- Dacă șeful aprobă, atunci decizia din registru are propunător pe creator, decident `F74`, alegerea „Aprobă clipul”; rândul clipului are urma (cerut de, hotărât de, `consent_version`, `consent_id` egal cu `acord-0001`, `decision_id`) și atribuirea e „închisă”.
- Dacă șeful programează un clip neaprobat, atunci `NOT_APPROVED`; după aprobare, programarea la o oră de acum reușește, clipul e „programat” cu `scheduled_for`, în jurnal se adaugă exact o intrare `studio.clip_scheduled`; starea citită e „programat” la secunda 200 și „publicat” la o milisecundă după momentul programat; o dată care nu e dată dă o eroare.
- Dacă șeful leagă un clip aprobat de prima campanie, atunci clipul primește `campaign_id`, iar campania serializată e identică cu cea de dinainte; o campanie inexistentă dă `CAMPAIGN_NOT_FOUND`; un creator care încearcă să lege primește `NOT_ENTITLED`.

### 7.7 Grupul de teste «retragerea acordului»

- Dacă un artist are o ciornă, un clip trimis, un clip aprobat și un clip programat în viitor și își retrage acordul, atunci rezultatul e 1 acord, 1 model și 3 clipuri oprite; ciorna, clipul trimis și clipul programat sunt „oprit”; clipul aprobat rămâne „aprobat”; modelul are `withdrawn_at`; acordul are `withdrawn_at` și textul neschimbat; programarea clipului aprobat dă `CONSENT_WITHDRAWN`; atribuirea clipului trimis e „refuzată”; lista modelelor gata e goală; o cerere nouă dă `MODEL_NOT_READY`; vederea artistului arată acord „retras”, model „retras”, scanare „retrasa”.
- Dacă nu există niciun acord și artistul retrage, atunci `NO_CONSENT`; după un acord, alt artist sau un creator care retrage primește `NOT_ENTITLED`; artistul actului retrage cu succes și apoi poate da din nou acordul.

### 7.8 Grupul de teste «artistul vede doar ale lui»

- Dacă alt artist, un creator sau șeful cer vederea artistului, atunci `NOT_ENTITLED`; artistul actului o primește.
- Dacă un clip nu e aprobat, atunci artistul nu îl vede; după aprobare îl vede (1 clip); alt artist nu vede niciunul.

### 7.9 Grupul de teste «căile și paginile»

- Dacă se verifică poarta, atunci un post (cu id valid) deschide `/consola/studio`, dar nu `/consola/studio/altceva` și nu `/consola/mesaje`; un post fără id nu deschide `/consola/studio`; artistul, clientul și echipa nu deschid `/consola/studio`; organizatorul îl deschide.
- Dacă artistul cere `/studio/scan-demo-1.svg`, atunci se permite; dacă calea conține `..`, atunci nu.
- Dacă artistul actului deschide pagina artistului, atunci se permite; alt artist și clientul nu.
- Dacă se verifică cine deschide Studio, atunci artistul nu, creatorul da, șeful da; un post din `dep-46` nu e în echipa de creatori.

### 7.10 Grupul de teste «motorul simulat»

- Dacă se ia motorul în uz, atunci e cel simulat; motorul propriu refuză la orice apel cu un mesaj care conține „nu e construit”.
- Dacă aceeași cerere se face de două ori, atunci descrierea machetei e identică; un alt text dă alt seed.
- Dacă se parcurg fișierele modulului, atunci nu conțin cereri de rețea, XMLHttpRequest, WebSocket, trimitere de semnale, EventSource, nume de SDK-uri sau servicii și nici variabilele de mediu Anthropic sau ElevenLabs; se citesc cel puțin 10 fișiere.
- Dacă se citește cardul artistului, atunci folosește adrese de obiect și le eliberează, calculează SHA-256 din API-ul de criptare al browserului, trimite exact lista de nume, mărime și amprentă și nu conține date de formular.

### 7.11 Grupul de teste «acțiunile de server»

- Dacă se citesc fișierele de acțiuni (consolă și artist), atunci încep cu directiva de server și exportă doar funcții asincrone sau tipuri; există mai mult de trei exporturi în fiecare.

### 7.12 Grupul de teste «ecranele»

- Dacă se randează cardul artistului fără acord, atunci conține „text de demo, neverificat juridic”, „machetă de demo · conținut generat cu AI” și versiunea acordului, nu conține „Retrage acordul” și nu conține liniuță lungă.
- Dacă se randează după un flux complet (model gata), atunci conține „Retrage acordul” și „Echipa de conținut îți vede doar numele”; cele trei imagini de test sunt SVG fără `<image`, `data:image` sau `href=`.
- Dacă se randează macheta pentru fiecare combinație de format (2) și stil (4), atunci în română conține „machetă de demo” și „conținut generat cu AI”, în engleză „demo mock-up” și „AI-generated content” și nu „machetă”; conține prima parte a numelui artistului; nu conține `<image`, `<foreignObject`, `<video` sau `<img`.

### 7.13 Grupul de teste «starea cozii de aprobare»

- Dacă nu există clipuri, atunci starea e „none”.
- Dacă există un clip „trimis” (chiar dacă altul e aprobat), atunci „waiting”.
- Dacă nu mai așteaptă nimic și există unul „aprobat”, „programat”, „oprit” sau „publicat”, atunci „approved”.
- Dacă sunt doar „ciornă” sau „respins”, atunci „none”; „respins” plus „aprobat” dă „approved”.

### 7.14 Grupul de teste «matricea de acces GraphQL»

- Dacă nu există sesiune, sau sesiunea e de client sau de echipă, atunci niciuna dintre cele 13 operații Studio nu trece.
- Dacă sesiunea e de artist, atunci trec doar vederea artistului, acordul, scanarea și retragerea (cu actul lui); alt act: niciuna din acestea; coada, modelele, clipurile, cererea, trimiterea, hotărârile, programarea, legarea: refuzate.
- Dacă sesiunea e de organizator, atunci trec coada, hotărârea scanării, modelele, clipurile, legarea; acordul, scanarea și retragerea sunt refuzate.
- Dacă sesiunea e de creator, atunci trec modelele, clipurile, cererea, trimiterea; hotărârea clipului, programarea, legarea, coada, hotărârea scanării, vederea artistului, acordul sunt refuzate.
- Dacă sesiunea e a șefului Social Media, atunci trec modelele, clipurile, hotărârea, programarea, legarea; cererea, trimiterea, coada, hotărârea scanării sunt refuzate.
- Dacă sesiunea e a unui post din alt departament, atunci nu trece nicio operație; dacă e a proprietarului, atunci trec toate.

### 7.15 Grupul de teste «Studio prin GraphQL, cap-coadă»

- Dacă artistul dă acordul cu versiunea „vechi”, atunci `STALE_TEXT`; cu cea curentă, reușește; trimite scanarea, iar organizatorul vede în coadă exact o scanare cu cele trei nume de fișier; creatorul primește 403 la coadă; organizatorul respinge fără motiv (`REASON_REQUIRED`) și apoi aprobă.
- Dacă ceasul avansează cu 90 de secunde, atunci creatorul vede un model, cere un clip („ciornă” cu numele artistului), îl trimite; creatorul primește 403 la hotărârea clipului; șeful respinge cu „Mai scurt.” (clipul e „respins” cu acel motiv), creatorul retrimite, șeful aprobă, apoi programează la o oră distanță („programat”); artistul primește 403 la lista de clipuri, dar vederea lui conține 1 clip.
- Dacă se rulează toate cele 13 operații pentru proprietar, organizator, artist, creator, șef și un post din alt departament, atunci niciun răspuns nu conține „engine://” sau un câmp „path”; pentru creator și șef nu conține „"hash"”, numele primului fișier, „"files"” sau „purpose”; și modelul există în magazie cu calea lui (deci absența e tăierea, nu o magazie goală).

### 7.16 Grupul de teste «scenariul „De la scanare la clip aprobat”»

- Dacă scenariul rulează automat 200 de secunde, atunci se termină cu 9 pași făcuți; există 1 acord, 1 scanare „aprobată” pe actul scenariului, 1 clip „programat” cu decizie; exact o intrare `studio.scan_decided`, `studio.clip_decided`, `studio.clip_scheduled`; exact două decizii în registru care încep cu „Studio:”; nicio cerere în afară.
- Dacă organizatorul aprobă el scanarea înainte de pasul 3, atunci scenariul nu o repetă (rămâne o singură intrare `studio.scan_decided`) și există 1 clip.
- Dacă se pornește pe datele de început, atunci pornirea reușește.
- Dacă scenariul e împins pas cu pas prea repede (9 apeluri la câte o secundă), atunci nu toate reușesc, scenariul rămâne „în curs” cu mai puțin de 5 pași terminați, nu există niciun clip, iar scanarea e „aprobată”.
- Dacă actul scenariului are deja acord, atunci pornirea dă `BLOCKED`.

### 7.17 Scenariul de browser 10, «Studio și Jackpot» (primele două teste; al treilea e în [31](31-jackpot-ugc.md))

- Dacă artistul `duo-umbrela-rosie` deschide pagina lui, atunci titlul h1 e „Duo Umbrela Roșie”; în regiunea „Pasul 1 · Acordul” butonul „Dau acordul” e dezactivat, se bifează „Am citit textul...”, apoi butonul se activează; după apăsare apare „Acordul tău e înregistrat”; apăsând „Folosește cele 3 imagini de test” apare „Scanarea a ajuns la organizator”; după reîncărcare regiunea „Unde a ajuns” conține „Primită, așteaptă organizatorul”.
- Dacă proprietarul deschide `/consola/studio`, atunci vede „Duo Umbrela Roșie trimisă la”; după „Aprobă scanarea” vede „Duo Umbrela Roșie: Aprobată de organizator”; după aproximativ 51 de secunde, pe `/consola/studio/jackpot/montaj` lista „Artistul (doar nume)” conține „Duo Umbrela Roșie” (exact o listă).
- Dacă proprietarul aprobă clipul de montaj din Studio (continuarea din [31](31-jackpot-ugc.md)), atunci apare legătura `/c/<cod>`, textul „Link urmărit către magazin:” și legătura către `/consola/studio/jackpot/clip/clip-...`.

### 7.18 Scenariul de browser 14, «acces», rândurile Studio

- Dacă sesiunea e de artist (`duo-umbrela-rosie`), atunci `/artist/duo-umbrela-rosie`, `/artist/duo-umbrela-rosie/orice`, `/api/graphql` și `/studio/scan-demo-1.svg` trec poarta; `/artist/alt-act`, `/artist`, `/magazin`, `/consola/studio`, `/control`, `/echipa`, `/qr`, `/eu` dau 403.
- Dacă sesiunea e de client, echipă sau organizator, atunci `/artist/duo-umbrela-rosie` dă 403; dacă e de post (Director general), atunci `/consola/studio`, `/consola/studio/jackpot`, `/consola/studio/jackpot/montaj`, `/consola/studio/jackpot/clip/clip-0001`, `/consola/bucla` și `/api/jackpot/captions` trec, iar `/artist/duo-umbrela-rosie` dă 403.

### 7.19 Scenariul de browser 19, «pagina artistului spune ce ediție arată»

- Dacă se deschide `/artist/duo-umbrela-rosie`, atunci textul `data-testid="artist-edition"` conține „2027”, „2026” și „inventat”.

### 7.20 Scenariul de browser 17, partea artistului (zona Frontrow)

- Dacă o artistă (`sera-voinic`) deschide `/artist/sera-voinic/misiuni`, atunci h1 conține „Sera Voinic”, vede postarea ei aprobată și misiunea ei; nu vede nimic din celălalt act („Matei Zorilă”, „Adu un prieten”); completează titlul și termenul, apasă „Trimite propunerea” și vede „Propunerea a plecat la organizator.”; propunerea nu apare fanilor până nu o deschide organizatorul.
- Dacă artistul `matei-zorila` deschide `/artist/matei-zorila/misiuni`, atunci primește 200, vede „Matei Zorilă” și nu vede „Sera Voinic”; `/artist/sera-voinic/misiuni`, `/artist/sera-voinic`, `/frontrow`, `/consola/frontrow`, `/frontrow/eu` dau 403; `/artist/matei-zorila` (act care nu e în program) duce la `/artist/matei-zorila/misiuni` cu 200.
- Dacă un fan deschide `/artist/sera-voinic/misiuni`, atunci primește 403.

### 7.21 Grupul de teste «pagina artistului: datele» (cu [21](21-siguranta-publicului.md))

- Dacă se citește vederea artistului pentru `trupa-nisipul-canta`, atunci numele e „Trupa Nisipul Cântă”, are un interval (`slot:2027-07-08-mare-nisip`), două transporturi (`transport:08-retur`, `transport:08-tur`) cu furnizorul „Autocare Fictive SRL”, trei sarcini cu termene în 2027-07-08, materialul „Interviu cu Trupa Nisipul Cântă (exemplu)”, clipuri și vizualizări mai mari ca zero, cel mult cinci fani în top ordonați descrescător după vizualizări, suma lor cel mult totalul, și un nume de deținător al premiului „timp cu artistul preferat”.
- Dacă actul nu există în program, atunci vederea e nulă; un act fără material are materiale goale, zero vizualizări, zero clipuri, top gol.
- Dacă minutele se scriu pentru 1, 5, 19, 20, 30, 100, 120, atunci rezultatul e „1 minut”, „5 minute”, „19 minute”, „20 de minute”, „30 de minute”, „100 de minute”, „120 de minute”.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Studio pentru artiști” al aplicației Cue Drop, exact după fișierul „Modulul 29: Studio pentru artiști”. Aplicația are deja poarta cu roluri și sesiunile semnate (modulul 01), magazia de date cu jurnal de evenimente și interfața GraphQL cu matricea de acces (modulul 02), structura evenimentului cu posturile și registrul deciziilor (modulul 06) și mesajele cu predările (modulul 11). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”. Nu construi niciun serviciu extern: Studio e simulat.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele** (secțiunea 4.1 până la 4.4, 4.7): cele patru colecții `studio_consents`, `studio_scans`, `studio_models`, `studio_clips` (goale la pornire și la resetare), contoarele `studio_consent_seq`, `studio_scan_seq`, `studio_model_seq`, `studio_clip_seq`, id-urile cu patru cifre, textul acordului, scopul, versiunea, paletele.
> 2. **Rolurile Studio** (STU-03, STU-04, STU-05): calculul drepturilor pentru proprietar, organizator, post (creator, șef) și artist; postul-birou al proprietarului și al organizatorului; „privește ca”.
> 3. **Acordul, scanarea și hotărârea** (secțiunile 5.1 STU-06 până la STU-16, fluxurile 5.2 și 5.3): validarea celor trei fișiere, starea scanării calculată din ceas (6 și 45 de secunde), decizia în registru (4.9), modelul, lista modelelor gata, coada organizatorului.
> 4. **Motorul simulat și cererea de clip** (STU-17, STU-18, secțiunea 5.4): seed-ul FNV-1a, paleta, mișcarea, durata, aspectul; verificările în ordine, cu codurile și textele exacte.
> 5. **Trimiterea, hotărârea, programarea, legarea și retragerea** (STU-19 până la STU-26, fluxurile 5.5 și 5.6): atribuirea către `F74` cu firul ei, decizia, linkul urmărit (modulul 33, dacă există; altfel lasă locul gol), starea „publicat” calculată, oprirea clipurilor la retragere.
> 6. **Vederile și accesul** (5.7, 4.6, STU-25, STU-15, STU-16, STU-31) și **operațiile GraphQL** (5.9) cu matricea de acces și cu răspunsul fără calea modelului.
> 7. **Pagina de consolă** `/consola/studio` (secțiunea 3.1, STU-27, 5.8): antetul, rândul de cifre, cele patru carduri după drept, panoul din dreapta, cardul de clip, dialogul de respingere, atributele pentru turul ghidat, acțiunile de server cu mesajele din 3.1.9.
> 8. **Pagina artistului** `/artist/<act>` (secțiunile 3.2, 5.11, STU-28, STU-29, 5.2): antetul, cardul Studio cu pașii, imaginile de test (3.5), camera (3.2.5), starea scanării, clipurile, retragerea cu dialog, formularul „Anunță organizatorul”, variantele din 3.2.7; apoi `/artist/<act>/misiuni` (3.3) din datele modulelor Frontrow.
> 9. **Macheta clipului** (3.4 și 5.12): desenul vectorial cu marca mereu prezentă.
> 10. **Scenariul** (5.10): cei nouă pași, cu motivele de așteptare exact ca în tabel, în motorul de scenarii al modulului 37.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate peste restul.
>
> Reguli care nu se negociază: nu face nicio cerere în afara aplicației și nu importa niciun SDK de serviciu extern din codul Studio (STU-01); fiecare machetă poartă marca „machetă de demo · conținut generat cu AI” și nu conține o față sau o imagine (STU-02); octeții imaginilor nu ajung nicăieri, doar numele, mărimea și amprenta SHA-256 (STU-08, STU-09); nu inventa texte de interfață, folosește pe cele din fișier în română și engleză, fără liniuță lungă; calea modelului nu iese niciodată din domeniu (STU-31); starea „în antrenare” și „gata” și „publicat” se calculează la citire, fără cronometre (STU-34); „Programează publicarea” scrie doar o înregistrare și o linie de jurnal (STU-21); echipa de conținut vede doar id și nume (STU-15); mesajele de eroare ale domeniului sunt doar în română.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din secțiunea 4.8 și formele de înregistrări din 4.9. Modulul e gata când toate trec, iar scenariile de browser din 7.17 până la 7.20 merg în browser.

## 9. Prioritate la demo

**Important.** Studio e partea din demonstrație care arată „responsabilitatea înainte de AI”: un acord cu text și versiune, o aprobare omenească înainte de orice clip și retragerea care oprește tot. Fără el demonstrația stă în picioare (nu e obligatoriu), dar pierde povestea artistului și lanțul scanare, clip, aprobare, link urmărit; cele două module din aval, Jackpot UGC și Bucla, cer un model gata și clipuri aprobate, deci Studio le deschide.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | colecțiile și rolurile (4.1 până la 4.4, STU-03 până la STU-05), acordul, scanarea cu cele trei imagini de test (fără cameră), hotărârea organizatorului cu decizie în registru, starea în timp (6 și 45 de secunde), cererea de clip cu motorul simulat și macheta cu marcă, trimiterea la aprobare, aprobarea și respingerea cu motiv, `/consola/studio` cu cardurile după rol, cardul Studio pe `/artist/<act>` (pașii 1 și 2, starea, retragerea) | 5 ore |
| Bun | programarea (simulat) cu starea „publicat”, legarea de campanie, retragerea cu oprirea clipurilor, linkul urmărit în card, jurnalul complet, operațiile GraphQL cu matricea de acces și testele de acces, cifrele și panoul din dreapta, dialogul de respingere cu motiv, turul ghidat (atributele), variantele de vedere ale proprietarului (`?ca=`) | plus 3 ore |
| Complet | camera cu amprenta în browser, scenariul „De la scanare la clip aprobat” (nouă pași), restul paginii artistului (programul, drumul, sarcinile, „Fanii tăi”, anunțul și formularul), zona Frontrow `/artist/<act>/misiuni`, testul de arhitectură „fără rețea”, toate cele 21 de grupuri de teste | plus 4 ore |
