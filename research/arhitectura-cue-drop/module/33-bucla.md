# Modulul 33: Bucla, de la clip la comandă

Prioritate la demo: **important**. Depinde de: [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md), [32 Campanii de clipuri](32-campanii-clipuri.md). Folosește și: [01 Poarta, roluri, QR](01-poarta-roluri-qr.md) (cine ajunge la ce cale), [02 Magazia de date](02-magazie-date.md) (colecțiile `bucla_links`, `bucla_opens`, `bucla_perks`, jurnalul), [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba, tur, antet, componente comune), [04 Start și resetare](04-start-reset.md) (datele demo, grupul „bucla” al resetării), [13 Departamente și echipă](13-departamente-echipa.md) (casa departamentului 74, unde stă blocul Bucla), [29 Studio pentru artiști](29-studio-artisti.md) (clipurile, aprobarea, acordul artistului), [31 Jackpot UGC și montajul](31-jackpot-ugc.md) (cardul clipului de montaj).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact (varianta în engleză este dată lângă ele). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Bucla” este drumul clip aprobat, link urmărit, deschidere, adăugare în coș, comandă, fan în clasament, avantaj hotărât de un om. „Sesiunea de browser” este un identificator aleatoriu ținut într-un cookie al aplicației, nu identitatea autentificată; „sesiunea autentificată” este identitatea de rol sau de proprietar din [01](01-poarta-roluri-qr.md). Numele cu litere mici și liniuță jos (de exemplu `bucla_links`, `fan_id`) sunt denumiri de colecții, de câmpuri sau de chei pe care le alegem noi; nu sunt cod. Sumele sunt păstrate în bani (o sutime de leu) și afișate în lei. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate.

## 1. Scop

Bucla leagă munca de conținut de vânzare. Ea face șapte lucruri:

1. **Dă fiecărui clip aprobat de un om un link urmărit** de forma `/c/<cod>`, făcut în clipa aprobării, cu un cod aleator care nu spune nimic despre nimeni.
2. **Numără vizitele pe acel link**: cine deschide `/c/<cod>` este trimis în magazinul de demo, iar deschiderea se numără o singură dată pe sesiune de browser, pe clip, pe oră, cu două plafoane.
3. **Atribuie coșul și comanda clipului**: primul lucru pus în coș după o deschidere numărată lipește pe coș atribuirea; ea trece prin plata simulată și ajunge pe comandă, cât timp clipul încă „contează”.
4. **Arată pâlnia** pe `/consola/bucla`: de la posesorii de bilet și clipurile făcute, până la deschideri, adăugări în coș și comenzi, cu conversia fiecărui pas, defalcată pe clip, pe piesă, pe artist și pe campanie; fiecare cifră își spune sursa (urmărit, din înregistrările aplicației, seed demo, calculat).
5. **Ține un clasament al fanilor** după comenzile aduse prin linkul lor personal (un participant la o campanie își poate lua propriul link la un clip legat de campanie), propune primilor trei un avantaj de demo („acces prioritar”) și lasă **un om** să-l acorde sau să-l refuze, cu nume, motiv și o linie de jurnal.
6. **Oferă un istoric de demo (seed)** în spatele unui comutator, ca serie separată, scrisă în aplicație ca valori fixe, care nu se adună niciodată cu cifrele urmărite.
7. **Se arată în patru locuri vecine**: cardul clipului din Studio și din Jackpot (linkul și cifrele lui), pagina participantului la campanie (linkul lui personal, cifrele lui, locul în clasament), pagina comenzii (rândul „Ai ajuns aici prin clipul …”) și blocul Bucla din casa departamentului „Social și creatori” (74). Tot aici intră exportul CSV al fiecărui tabel.

### Non-scopuri

- Nu urmărește nimic în afara aplicației: nu citește adresa IP, nu stochează antete, nu ia amprenta dispozitivului, nu folosește urmăritori de la terți, nu măsoară ce se întâmplă pe TikTok, Instagram sau YouTube. Singurele lucruri scrise sunt un identificator aleatoriu de sesiune și o deschidere numărată.
- Nu inventează cifre: ce nu s-a numărat nu apare. Nu există nicio cifră „modelată” pe pagină.
- Nu încasează nimic: plata este simulată ([24](24-magazin-cos-plata.md)).
- Nu acordă avantajul singură: o propunere este doar o citire a clasamentului; hotărăște un om.
- Nu aprobă clipuri, nu retrage acorduri și nu face campanii: acestea sunt în [29](29-studio-artisti.md) și [32](32-campanii-clipuri.md). Bucla doar le citește.
- Nu leagă mai multe avantaje: există un singur avantaj, „acces prioritar”, simulat; nu dă bilete, reduceri sau bani.
- Nu are API JSON propriu: există o rută de vizită (`/c/<cod>`), două acțiuni de server, o rută de export CSV și pagini. Nu există rute de date pentru terți.
- Nu are ecran de editare a linkurilor: un cod nu se schimbă, nu se șterge și nu se oprește singur; un link încetează să conteze doar când clipul încetează să conteze.
- Nu scrie nimic la simpla citire a paginii `/consola/bucla`.

## 2. Cine îl folosește

Detaliile de acces (matricea completă) sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01](01-poarta-roluri-qr.md). Mai jos, ce face acest modul cu fiecare rol.

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Proprietar (sesiune cu parolă) | pagina, exportul, acțiunile | vede tot; poate acorda sau refuza avantajul; poate crea linkurile lipsă; poate „privi ca” un post prin parametrul `ca` din adresă (îl poate doar restrânge, niciodată lărgi) | etichetă în înregistrări: „Proprietar”, sau eticheta postului ales cu `ca` |
| Organizator | pagina, exportul, acțiunile; `/c/<cod>` | ca proprietarul, fără parametrul `ca` (este ignorat) | etichetă în înregistrări: „Organizator” |
| Post: șeful Social Media (șeful departamentului 74 „Social și creatori”) | pagina, exportul, acțiunile; blocul din casa departamentului 74 | acordă sau refuză avantajul, creează linkurile lipsă, aprobă clipuri din blocul de pe casa departamentului | eticheta în înregistrări: titlul postului, o virgulă, numele titularului |
| Post din echipa „Creatori” a departamentului 74 și orice alt post al departamentului 74 | pagina și exportul, doar citire | vede tot ce arată pagina; în locul butoanelor de decizie vede „Avantajul îl hotărăște șeful Social Media sau organizatorul.” | nu poate decide, nu poate crea linkuri lipsă |
| Post din alt departament | poarta lasă calea deschisă, pagina refuză | pagina răspunde „nu există” (404); exportul răspunde 403 „Neautorizat.” | nimic |
| Client (cumpărător, fan) | doar `/c/<cod>` și magazinul; propria pagină de participant | deschide linkuri, cumpără; își vede linkul personal, cifrele lui și locul în clasament pe pagina de participant (modulul [32](32-campanii-clipuri.md)); vede rândul „via clip” pe pagina comenzii lui | `/consola/bucla` răspunde 403 de la poartă |
| Artist, Echipă | nimic din acest modul | un artist nu poate nici deschide `/c/<cod>` (403 de la poartă) | 403 |
| Marketing (rol de sesiune de rol) | nimic din acest modul în cod | rolul „marketing” deschide doar Studio ([29](29-studio-artisti.md)); nici `/consola/bucla`, nici `/c/<cod>` nu sunt în lista lui de căi | 403 de la poartă |
| Fără sesiune | nimic | redirecționare la `/parola` ([01](01-poarta-roluri-qr.md)) | |

Căile sub poartă, exact:

- `/c/<cod>` (și numai sub `/c`, nu `/cx/...`): clientul și organizatorul trec; artistul și echipa nu.
- `/consola/bucla`: organizatorul și un post trec; clientul nu. Pentru un post, **numai calea exactă** `/consola/bucla` trece; o cale mai adâncă, de exemplu `/consola/bucla/altceva`, nu. Pagina decide apoi cine vede ce.

Cine poate **deschide pagina** (regula paginii, citită în pagină și în ruta de export): proprietarul; organizatorul; un post al cărui departament are codul „74”. Nimeni altcineva (client, artist, echipă, post din alt departament, fără sesiune).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/consola/bucla · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=34-2) · 1440x1377 · pagina 04 Fani și conținut
- [/consola/bucla [detalii deschise] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=186-2) · 1440x2291 · pagina 04 Fani și conținut
<!-- figma-end -->

Modulul are un ecran principal (3.1), o rută fără ecran și o pagină simplă de refuz (3.2), patru fragmente de interfață care stau pe ecranele altor module (3.3 la 3.6) și exportul CSV (3.7). Componentele comune (antet de pagină cu firimituri, rând de cifre, card, tabel, pliant, notă, buton, dialog de confirmare) sunt cele din [../03-design.md](../03-design.md) și [03](03-cadru-limba-tur.md); mai jos sunt descrise doar prin ce fac.

### 3.1 `/consola/bucla` („Bucla” / „The Loop”)

Scop: tabloul de bord al drumului de la clip la comandă, cu clasamentul fanilor și decizia de avantaj.

Titlul filei de browser: „Bucla · Cue Drop” (EN „The Loop · Cue Drop”). În meniul consolei, grupul „Fani și conținut” are elementul „Bucla” (EN „The Loop”) către `/consola/bucla`. Pasul „Tabloul Bucla” al turului ghidat ([03](03-cadru-limba-tur.md)) arată această pagină și își leagă cardul de elementul cu atributul `data-tour` egal cu `bucla` (secțiunea pâlniei, 3.1.3).

Pagina se desenează întâi cu antetul, apoi cu conținutul într-un fir de așteptare; cât timp conținutul se încarcă se vede scheletul paginii. Conținutul nu se păstrează în cache: cifrele se citesc din nou la fiecare vizită.

#### 3.1.1 Antetul

De sus în jos, de la stânga la dreapta:

1. Firimituri: „Event Control” (link către `/control`) › „Studio” (link către `/consola/studio`) › „Bucla” (EN „The Loop”, pagina curentă, fără link).
2. Titlul paginii: „Bucla” (EN „The Loop”).
3. Subtitlul: „De la bilet la clip și înapoi la bilet: ce a adus fiecare clip aprobat în magazinul de demo.” (EN „From ticket to clip and back to ticket: what each approved clip brought to the demo shop.”). Textul este o singură propoziție, deci rămâne întreg în vedere; dacă ar avea mai multe propoziții, prima rămâne în vedere, restul se pliază sub „Despre această pagină” (EN „About this page”).
4. Acțiunea din dreapta antetului: butonul-link secundar „Event Control” către `/control` (`data-testid="head-control"`).

#### 3.1.2 Zona de avertizare și de lucru lipsă (apar numai când e cazul)

În această ordine, deasupra pâlniei:

- **Nota de plafon** (`data-testid="bucla-capped"`, ton de avertizare, rol „status”), numai când magazia ține deja numărul maxim de deschideri (BUC-12): „Plafonul de deschideri ținute în aplicație a fost atins: deschiderile noi nu se mai numără.” (EN „The cap on opens kept in the app was reached: new opens are no longer counted.”).
- **Cardul „linkuri lipsă”** (`data-testid="bucla-missing-links"`), numai când există cel puțin un clip aprobat (care contează) fără link propriu. Un rând: textul „{n} clipuri aprobate înainte de linkurile urmărite nu au încă link propriu. Cât timp nu au, nu pot aduce deschideri.” (EN „{n} clips approved before tracked links existed have no link of their own yet. Until they do, they cannot bring opens.”), cu `{n}` număr întreg. În dreapta textului: dacă sesiunea poate decide (șeful Social Media, organizatorul, proprietarul), butonul „Creează linkurile lipsă” (EN „Create the missing links”); altfel, paragraful „Avantajul îl hotărăște șeful Social Media sau organizatorul.” (EN „The perk is decided by the head of Social Media or the organiser.”) (este chiar textul clasamentului, refolosit). Butonul apelează acțiunea din 5.7. Sub buton apare, după răspuns, un mesaj: succes „Linkuri create: {n}.” (EN „Links created: {n}.”, rol „status”) sau eroare (rol „alert”), textul erorii din 5.7. După succes, pagina se reîncarcă și cardul dispare.

#### 3.1.3 Pâlnia („Treptele, de la bilet la comandă” / „The steps, from ticket to order”)

Secțiune (card) cu `data-testid="bucla-funnel"`, `data-tour="bucla"`, numită prin titlul ei (`aria-labelledby`); titlul h2 este „Treptele, de la bilet la comandă”. Pe ea se bazează testele de browser, care o caută ca regiune cu acest nume și citesc perechile „etichetă, valoare” din paragrafele ei, în ordine.

Conținut, de sus în jos:

1. **Rândul celor patru cifre urmărite** (rând de cifre, mod „kpi”, două pe linie pe telefon). Fiecare cifră are eticheta deasupra, valoarea sub ea și, ca indiciu la trecerea mausului (atributul `title`), eticheta de sursă; nu are rând de detaliu vizibil:
   - „Deschideri” (EN „Opens”): numărul de sesiuni distincte cu o deschidere numărată; indiciu „urmărit” (EN „tracked”).
   - „Adăugări în coș” (EN „Adds to cart”): sesiuni al căror coș a primit atribuirea; indiciu „urmărit”.
   - „Comenzi aduse” (EN „Orders brought”): sesiuni cu o comandă atribuită; indiciu „urmărit”.
   - „Valoarea comenzilor” (EN „Order value”): suma totalurilor comenzilor atribuite, în lei; indiciu „cu taxa de rezervare, plată simulată · urmărit” (EN „booking fee included, simulated payment · tracked”).
2. **Pliantul de sub rând**, sumar „Înainte de link: de la bilet la clipul aprobat” (EN „Before the link: from the ticket to the approved clip”), închis la început. Înăuntru, un rând de cifre compact (trei cărți mici pe linie pe telefon, fără rândul de detaliu pe telefon), cinci cifre, fiecare cu rând de detaliu care spune sursa „din înregistrările aplicației” (EN „from the app records”):
   - „Posesori de bilet” (EN „Ticket holders”);
   - „Înscriși într-o campanie” (EN „Joined a campaign”);
   - „Clipuri puse de participanți în campanii” (EN „Clips participants put in campaigns”);
   - „Clipuri făcute” (EN „Clips made”);
   - „Clipuri aprobate” (EN „Clips approved”), cu detaliul „{live} active acum · din înregistrările aplicației” (EN „{live} live now · from the app records”).
3. **Mesajul de stare goală** (`data-testid="bucla-empty"`), numai când deschiderile, adăugările în coș și comenzile sunt toate zero: „Încă nu s-a deschis niciun link. Aprobă un clip, deschide linkul lui într-o sesiune nouă și cifrele apar aici.” (EN „No link has been opened yet. Approve a clip, open its link in a fresh session and the figures appear here.”).
4. **Pliantul „Despre această pagină”** (EN „About this page”, `data-testid="bucla-how"`), închis la început, cu, în ordine:
   - paragraf `data-testid="bucla-intro"`: „Un clip aprobat de un om are un link al lui către magazinul de demo. Deschiderile, adăugările în coș și comenzile care vin prin el se numără aici, din ce s-a întâmplat în aplicație. Plata e simulată: nu se încasează nimic.” (EN „A clip a human approved has a link of its own to the demo shop. The opens, the adds to cart and the orders that come through it are counted here, from what happened in the app. Payment is simulated: nothing is charged.”);
   - paragraf `data-testid="bucla-funnel-rule"`: „Deschiderile, coșurile și comenzile numără sesiuni distincte de browser: o sesiune care deschide linkul a doua oară sau face două coșuri e tot una, așa că o treaptă nu depășește niciodată treapta dinainte. Valoarea adună toate comenzile.” (EN „Opens, carts and orders count distinct browser sessions: a session that opens the link twice or makes two carts counts once, so a step never exceeds the step before it. The value adds up every order.”);
   - „Linkul unui clip aprobat arată ca /c/cod. Nu are în el nicio dată despre o persoană, iar în aplicație nu există urmăritori de la terți.” (EN „The link of an approved clip looks like /c/code. It carries no data about a person, and the app has no third-party trackers.”);
   - „O deschidere se numără o dată pe sesiune, pe clip, pe oră. O repetare în aceeași oră nu se numără. Un clip primește cel mult {cap} de deschideri noi pe oră, iar aplicația ține cel mult {max} de deschideri în total.” cu `{cap}` = 120 și `{max}` = 1000 (EN „An open counts once per session, per clip, per hour. A repeat inside the hour does not count. A clip takes at most {cap} new opens an hour, and the app keeps at most {max} opens in all.”);
   - „Atribuirea se leagă de coș la primul lucru pus în el după deschiderea linkului, rămâne pe coș, trece prin plata simulată și ajunge pe comandă. Un clip oprit sau cu acordul retras nu mai numără nimic.” (EN „The attribution attaches to the cart at the first thing put in it after the link was opened, stays on the cart, goes through the simulated payment and ends on the order. A clip that was stopped or whose consent was withdrawn counts nothing more.”);
   - titlul h3 „Ce înseamnă etichetele” (EN „What the tags mean”), apoi o listă cu patru rânduri, fiecare cu insigna ei urmată de text:
     - insigna „urmărit” (EN „tracked”, ton de succes): „urmărit: numărat de aplicație din deschideri, coșuri și comenzi reale prin link” (EN „tracked: counted by the app from real opens, carts and orders through a link”);
     - insigna „din înregistrările aplicației” (EN „from the app records”, ton neutru): „din înregistrările aplicației: numărat din datele de test din aplicație, nu din vizite” (EN „from the app records: counted from the test data in the app, not from visits”);
     - insigna „seed demo” (EN „demo seed”, ton de avertizare): „seed demo: istoric de demo, nu sunt clicuri reale” (EN „demo seed: demo history, not real clicks”);
     - insigna „calculat” (EN „computed”, ton neutru): „calculat: raport între două numere de pe pagină” (EN „computed: a ratio of two numbers on the page”);
   - „Nicio cifră de pe această pagină nu e modelată: ce nu s-a numărat nu apare.” (EN „No figure on this page is modelled: what was not counted does not appear.”).

#### 3.1.4 „Conversia la fiecare pas” / „Conversion at each step”

Panou cu titlul „Conversia la fiecare pas”. O listă (`data-testid="bucla-conversions-urmarit"`) cu **șase rânduri, în această ordine**, fiecare `li` cu atributul `data-step` egal cu cheia pasului. În stânga textul pasului, în dreapta „{from} → {to}” (de exemplu „4 → 1”), un punct de mijloc, procentul îngroșat și insigna „calculat”:

| `data-step` | Text RO | Text EN |
|---|---|---|
| `holders_joined` | „Din posesorii de bilet, înscriși într-o campanie” | „Of the ticket holders, joined a campaign” |
| `made_approved` | „Din clipurile făcute, aprobate” | „Of the clips made, approved” |
| `approved_opened` | „Din clipurile active, deschise măcar o dată” | „Of the live clips, opened at least once” |
| `open_cart` | „Din deschideri, adăugări în coș” | „Of the opens, added to cart” |
| `cart_order` | „Din coșuri, comenzi” | „Of the carts, ordered” |
| `open_order` | „Din deschideri, comenzi” | „Of the opens, ordered” |

Procentul se scrie cu cel mult o zecimală, cu virgulă în RO și punct în EN, urmat de „%” (de exemplu „25%”, „33,3%”); când nu există împărțitor (numărul „de la” este 0), se scrie „nu se poate calcula încă” (EN „cannot be computed yet”) în loc de procent. Testul de browser citește elementele `strong` din liste și cere ca fiecare procent numeric să fie cel mult 100.

#### 3.1.5 „Pe clip” / „By clip”

Panou (`id="bucla-pe-clip"`, `aria-label` „Pe clip”) cu h2 „Pe clip” și un tabel (`data-testid="bucla-by-clip"`, `aria-label` „Pe clip”), într-un container care derulează orizontal când ecranul este îngust (tabelul are lățime minimă de 58 rem peste 641 px). Coloane, de la stânga la dreapta:

| # | RO | EN | Conținutul celulei |
|---|---|---|---|
| 1 | „Clip” | „Clip” | titlul piesei clipului |
| 2 | „Artist” | „Artist” | numele artistului |
| 3 | „Campania” | „Campaign” | titlul campaniei la care e legat clipul, sau „fără campanie” (EN „no campaign”) |
| 4 | „Activ” | „Live” | „da” / „nu” (EN „yes” / „no”): clipul încă contează |
| 5 | „Deschideri” | „Opens” | număr |
| 6 | „În coș” | „In cart” | număr |
| 7 | „Comenzi” | „Orders” | număr |
| 8 | „Valoare” | „Value” | sumă în lei |
| 9 | „Deschidere → coș” | „Open → cart” | procent sau „nu se poate calcula încă” |
| 10 | „Coș → comandă” | „Cart → order” | procent sau „nu se poate calcula încă” |
| 11 | „Cifrele” | „Figures” | insigna sursei: „urmărit” (succes) sau „seed demo” (avertizare) |

Fiecare rând are atributul `data-clip` egal cu id-ul clipului. Rândurile sunt în ordinea din 5.6. Numerele se scriu cu separatorul de mii al limbii ([03](03-cadru-limba-tur.md)). Tabelul are rând pentru fiecare clip aprobat vreodată, chiar cu zerouri (BUC-26).

#### 3.1.6 „Pe piesă · Pe artist · Pe campanie”

Un pliant (card pliabil, închis la început) cu sumarul „Pe piesă · Pe artist · Pe campanie” (EN „By song · By artist · By campaign”). Înăuntru, trei secțiuni, fiecare cu h2 și un tabel:

| Secțiune | h2 RO / EN | Tabel `data-testid` | Coloane (în afara celor șapte comune) |
|---|---|---|---|
| piese | „Pe piesă” / „By song” | `bucla-by-song` | „Piesa” (EN „Song”), „Artist” (EN „Artist”), „Clipuri active” (EN „Live clips”) |
| artiști | „Pe artist” / „By artist” | `bucla-by-artist` | „Artist”, „Clipuri active” |
| campanii | „Pe campanie” / „By campaign” | `bucla-by-campaign` | „Campania” (EN „Campaign”), „Înscriși” (EN „Joined”), „Clipuri active” |

Cele șapte coloane comune, la sfârșit, în ordine: „Deschideri”, „În coș”, „Comenzi”, „Valoare”, „Deschidere → coș”, „Coș → comandă”, „Cifrele”. Fiecare tabel are `aria-label` egal cu h2-ul lui. Rândurile au atributul `data-key` egal cu cheia grupei (5.6). Celula etichetei arată eticheta grupei sau „fără campanie” când este goală. În tabelul de campanii, „Înscriși” arată numărul de participanți sau „-” când nu se știe (grupa fără campanie). Rata „Deschidere → coș” și „Coș → comandă” vin din grupă (nu se recalculează din coloanele afișate).

#### 3.1.7 Comutatorul istoricului de demo și blocul „seed”

Secțiune cu `data-testid="bucla-seed-switch"`:

1. Un link (`data-testid="bucla-seed-toggle"`): când istoricul este ascuns, „Arată și istoricul de demo (seed)” (EN „Also show the demo history (seed)”), către `/consola/bucla?seed=1` (cu `&ca=<id post>` adăugat dacă proprietarul privește ca un post); când este arătat, „Ascunde istoricul de demo” (EN „Hide the demo history”), către `/consola/bucla` (cu `?ca=<id post>` dacă e cazul).
2. Dacă adresa are `seed=1`, un card (`data-testid="bucla-seed"`, `data-origin="seed"`) cu: h2 „Istoric de demo (seed demo)” (EN „Demo history (demo seed)”) urmat de insigna „seed demo”; paragraful „Cifre scrise în cod, ca pagina să nu fie goală înainte să apese cineva ceva. Nu au fost deschise, puse în coș sau cumpărate de nimeni și nu se adună cu cifrele urmărite: sunt o serie separată.” (EN „Figures written in the code so the page is not empty before anybody clicks anything. Nobody opened, carted or bought them, and they are not added to the tracked figures: they are a series of their own.”); apoi, în ordine:
   - **rândul de cifre al seed-ului, mod normal** (nu „calm”), cu **nouă** cărți, trei pe linie la lățime mare: cele cinci cifre de sus („Posesori de bilet”, „Înscriși într-o campanie”, „Clipuri puse de participanți în campanii”, „Clipuri făcute”, „Clipuri aprobate”) și cele patru urmărite („Deschideri”, „Adăugări în coș”, „Comenzi aduse”, „Valoarea comenzilor”). Fiecare are detaliu cu sursa: la cele nouă, „seed demo”; „Clipuri aprobate” are „{live} active acum · seed demo”; „Valoarea comenzilor” are „cu taxa de rezervare, plată simulată · seed demo”;
   - lista de conversii (`data-testid="bucla-conversions-seed"`), aceleași șase rânduri;
   - tabelul „pe clip” (`data-testid="bucla-seed-by-clip"`);
   - tabelul „pe campanie” (`data-testid="bucla-seed-by-campaign"`).
   Cifrele exacte sunt în 4.7.

#### 3.1.8 „Fanii care au adus comenzi” / „Fans who brought orders”

Card (`id="clasament"`, `data-testid="bucla-ranking"`):

1. h2 „Fanii care au adus comenzi” (EN „Fans who brought orders”) și subtitlul „Clasament după comenzile venite prin linkul personal al fiecărui fan. Primii {n} sunt propuși pentru avantajul de demo „acces prioritar”. Nimic nu se acordă singur: hotărăște un om, iar hotărârea intră în jurnal.” cu `{n}` = 3 (EN „Ranked by the orders that came through each fan's personal link. The top {n} are proposed for the demo perk “priority access”. Nothing is granted by itself: a human decides, and the decision goes in the journal.”).
2. Dacă nu e niciun fan în clasament: starea goală cu titlul „Niciun fan nu a adus încă o comandă. Un fan își ia linkul pe pagina lui de participant, la un clip aprobat legat de campanie.” (EN „No fan has brought an order yet. A fan takes their link on their participant page, at an approved clip tied to the campaign.”).
3. Altfel, un tabel (`aria-label` „Fanii care au adus comenzi”) cu coloanele „Loc” (EN „Rank”), „Fan” (EN „Fan”), „Comenzi aduse” (EN „Orders brought”), „Valoare” (EN „Value”), „Avantaj” (EN „Perk”). Fiecare rând are `data-fan` (id-ul fanului) și `data-proposed` cu valoarea „da” sau „nu”. Celula „Fan” arată numele și insigna „urmărit”. Celula „Avantaj” are trei stări, exclusive:
   - **decizie luată**: un element `data-testid="perk-state"` cu insigna „acordat de {by}” (EN „granted by {by}”, ton de succes) sau „refuzat de {by}” (EN „refused by {by}”, ton neutru), `{by}` fiind eticheta deciderului;
   - **propus, fără decizie**: insigna „propus, așteaptă un om · acces prioritar (demo)” (EN „proposed, waiting for a human · priority access (demo)”, ton de avertizare); dacă sesiunea poate decide, dedesubt (două coloane de la lățimea mică în sus) formularul cu butonul „Acordă avantajul” (EN „Grant the perk”) și butonul „Refuză” (EN „Refuse”) care deschide un dialog de confirmare; dacă nu poate decide, paragraful „Avantajul îl hotărăște șeful Social Media sau organizatorul.” (EN „The perk is decided by the head of Social Media or the organiser.”);
   - **în afara vârfului, fără decizie**: textul „în afara vârfului” (EN „outside the top”).

   Dialogul butonului „Refuză”: titlul „Refuzi avantajul?” (EN „Refuse the perk?”), un câmp text cu eticheta „Motivul (rămâne în jurnal)” (EN „The reason (it stays in the journal)”), obligatoriu pentru butonul de confirmare (care are textul „Refuză” și este dezactivat cât timp motivul este gol sau doar spații), lungime maximă 300 de caractere, focalizat la deschidere; tasta Enter în câmp confirmă; butonul de renunțare închide dialogul fără nimic. La confirmare, formularul se trimite cu motivul. Butonul „Acordă avantajul” nu cere motiv.
   După trimitere apare lângă butoane mesajul de succes („acordat de {by}” / „refuzat de {by}”, rol „status”) sau de eroare (rol „alert”, textele din 5.7); pagina se reîncarcă și rândul trece în starea „decizie luată”.

#### 3.1.9 „Descarcă CSV” / „Download CSV”

Pliant (`data-testid="bucla-csv"`, închis la început) cu sumarul „Descarcă CSV” (EN „Download CSV”), paragraful „Fiecare rând spune de unde vine cifra. Cu istoricul de demo pornit, rândurile lui sunt marcate separat.” (EN „Every row says where its figure comes from. With the demo history on, its rows are marked apart.”) și o listă de șase linkuri de descărcare (atributul `download`), către `/consola/export/bucla/<tabel>` (cu `?seed=1` când istoricul de demo este arătat), fiecare cu `data-testid="bucla-csv-<tabel>"`:

| `<tabel>` | RO | EN |
|---|---|---|
| `pas-cu-pas` | „treptele” | „the steps” |
| `pe-clip` | „pe clip” | „by clip” |
| `pe-piesa` | „pe piesă” | „by song” |
| `pe-artist` | „pe artist” | „by artist” |
| `pe-campanie` | „pe campanie” | „by campaign” |
| `clasament` | „clasamentul” | „the ranking” |

#### 3.1.10 Stările paginii

| Stare | Ce se vede |
|---|---|
| Încărcare | scheletul paginii sub antet |
| Gol (nicio vizită) | totalurile urmărite sunt 0, apare `bucla-empty`; tabelele „pe clip”, „pe piesă”, „pe artist”, „pe campanie” arată câte un rând cu zerouri pentru fiecare clip aprobat (sau tabele fără rânduri când niciun clip nu a fost aprobat); clasamentul arată starea goală |
| Fără clipuri aprobate | „Posesori de bilet” și celelalte trepte de sus arată numerele lor; conversiile cu împărțitor 0 spun „nu se poate calcula încă” |
| Plafon atins | nota `bucla-capped` |
| Linkuri lipsă | cardul `bucla-missing-links` |
| Eroare de acțiune | mesaj roșu (rol „alert”) lângă butonul apăsat |
| Telefon (sub 768 px) | cărțile de cifre sunt două pe linie (rândul „kpi”) sau trei pe linie fără detaliu (rândul compact); tabelele derulează orizontal în containerul lor; butoanele de decizie se așază unul sub altul; pliantele rămân închise |
| Fără drept | poarta întoarce 403 pentru un rol fără cale (client, artist, echipă, marketing) sau redirecționează la `/parola` fără sesiune; un post din alt departament primește pagina „nu există” (404) |
| Proprietar care privește ca un post (`ca=<id post>`) | pagina arată ce ar putea face acel post (de exemplu doar citire, dacă postul nu e șeful Social Media); butoanele poartă un câmp ascuns cu `ca` |

### 3.2 `/c/<cod>`, linkul urmărit (rută fără ecran) și pagina „Clipul nu mai e disponibil”

`GET /c/<cod>` nu are ecran. Cazul fericit răspunde cu o redirecționare 303; cazul „link care nu contează” răspunde cu o pagină scurtă, 404. Pașii și antetele sunt în 5.3.

Pagina de refuz este un document HTML mic, fără foaie de stil externă: un card centrat cu o marcă pătrată colorată, titlul h1, un paragraf și, dedesubt, banda fixă „Demo” a aplicației ([03](03-cadru-limba-tur.md)); are `noindex`, titlul de filă „Acces · Cue Drop” și limba ei (`lang="ro"` sau `lang="en"`, după cookie-ul de limbă):

| Element | RO | EN |
|---|---|---|
| Titlu (h1) | „Clipul nu mai e disponibil” | „The clip is no longer available” |
| Text | „Linkul nu duce la un clip aprobat, așa că nu s-a numărat nimic. Poți intra direct în magazinul de demo.” | „The link does not lead to an approved clip, so nothing was counted. You can go straight to the demo shop.” |

Pagina nu are butoane și nu pune cookie-uri. Starea „telefon”: cardul are lățime maximă de 26 rem, deci încape pe telefon.

### 3.3 Linkul urmărit pe cardul unui clip (Studio și Jackpot)

Pe fiecare card de clip aprobat al paginii Studio (`/consola/studio`, modulul [29](29-studio-artisti.md)) apare un rând mic (`data-testid="clip-tracked"`), numai când clipul are link propriu și încă contează: „Link urmărit către magazin: <link> · {opens} deschideri, {carts} în coș, {orders} comenzi” (EN „Tracked link to the shop: <link> · {opens} opens, {carts} in cart, {orders} orders”). Linkul (`data-testid="clip-tracked-link"`) arată `/c/<cod>` și duce la el. Cifrele sunt cele ale clipului din tabelul „pe clip” (zero când nu există).

Pe cardul clipului de montaj din Jackpot ([31](31-jackpot-ugc.md)), același cod apare în două paragrafe: „Link urmărit către magazin: <link>” (linkul are `data-testid="montage-clip-tracked-link"`) și „Numără deschiderile, adăugările în coș și comenzile simulate care vin prin el. {opens} deschideri, {carts} în coș, {orders} comenzi” (EN „It counts the opens, the adds to cart and the simulated orders that come through it. {opens} opens, {carts} in cart, {orders} orders”), plus butonul secundar „Copiază linkul urmărit” (EN „Copy the tracked link”). Butonul copiază în clipboard adresa completă (originea paginii urmată de `/c/<cod>`) și arată dedesubt „Linkul e copiat.” (EN „The link is copied.”) sau, dacă browserul refuză, „Linkul nu s-a putut copia.” (EN „The link could not be copied.”).

Cât timp niciun clip nu are link, lista de clipuri din Studio arată în loc un ghid scurt (`data-testid="tracked-empty"`), descris în [29](29-studio-artisti.md) și [31](31-jackpot-ugc.md); Bucla nu-l deține.

### 3.4 Secțiunea „Clipuri oficiale, cu linkul tău” din pagina participantului

Pagina participantului (`/campanii/<id>/participant/<id fan>`, modulul [32](32-campanii-clipuri.md)) conține o secțiune a Buclei (`data-testid="participant-bucla"`, `id="bucla"`):

1. h2 „Clipuri oficiale, cu linkul tău” (EN „Official clips, with your link”) și subtitlul „Clipuri aprobate de un om și legate de campanie. Comenzile care vin prin linkul tău se numără pentru tine. Cei din vârful clasamentului pot primi, dacă un om hotărăște, un avantaj de demo.” (EN „Clips a human approved and tied to the campaign. The orders that come through your link are counted for you. Those at the top of the ranking may get a demo perk, if a human decides.”).
2. Dacă nu e niciun clip legat de această campanie care să conteze: „Nu e încă niciun clip aprobat legat de această campanie.” (EN „There is no approved clip tied to this campaign yet.”).
3. Altfel, o listă; fiecare element (`data-clip` = id-ul clipului) are linia „{artist} · {piesă}” și:
   - **fără link personal încă**: formularul cu butonul secundar „Ia-mi linkul” (EN „Get my link”) și câmpurile ascunse `clip` și `fan`;
   - **cu link personal**: „Linkul tău: <link>” (EN „Your link: <link>”; linkul are `data-testid="my-link"` și arată `/c/<cod>`) și, dedesubt, „Prin linkul tău: {opens} deschideri, {carts} în coș, {orders} comenzi.” (EN „Through your link: {opens} opens, {carts} in cart, {orders} orders.”), cifrele fiind numai ale linkului personal (sesiuni distincte, ca în 5.5).
4. Sub listă: dacă fanul are decizie „acordat”, un paragraf (`data-testid="my-perk"`) cu insigna de succes „Avantaj de demo: acces prioritar, acordat de {by}.” (EN „Demo perk: priority access, granted by {by}.”); dacă este propus și fără decizie, paragraful (`data-testid="my-perk-wait"`) „Ești în vârful clasamentului: un om hotărăște avantajul.” (EN „You are at the top of the ranking: a human decides the perk.”). O decizie „refuzat” nu afișează nimic aici.

Eroarea acțiunii „Ia-mi linkul” este, pentru orice cauză: „Nu s-a putut face linkul.” (EN „The link could not be made.”); succesul întoarce „Linkul tău” (EN „Your link”) și pagina se reîncarcă. Regulile sunt în 5.8.

### 3.5 Rândul „via clip” pe pagina comenzii

Pe pagina comenzii (`/comanda/<număr comandă>`, modulul [24](24-magazin-cos-plata.md)), când comanda poartă atribuire și clipul ei încă există în Studio, apare un paragraf mic (`data-testid="order-via-clip"`): „Ai ajuns aici prin clipul „{song}” ({artist}). Comanda se numără pentru el, în aplicația noastră: în link nu e nicio dată despre tine și nu există urmăritori de la terți.” (EN „You came here through the clip “{song}” ({artist}). The order is counted for it, inside our app: the link holds no data about you and there are no third-party trackers.”). Fără atribuire nu apare nimic.

### 3.6 Blocul Bucla din casa departamentului 74

Pe casa departamentului „74 · Social și creatori” (`/consola/departament/dep-74`, modulul [13](13-departamente-echipa.md)), numai la acest departament, apare un card (`id="bucla"`, `data-testid="social-bucla"`), de sus în jos:

1. h2 „Bucla: clipuri și campanii” (EN „The Loop: clips and campaigns”) și subtitlul „Clipurile de aprobat sunt aceleași ca în Studio, iar aprobarea e aceeași acțiune, nu o a doua.” (EN „The clips waiting for approval are the same as in Studio, and approving is the same action, not a second one.”).
2. Rând de cinci cifre: „Clipuri aprobate” (EN „Clips approved”) cu detaliul „au link urmărit către magazin” (EN „have a tracked link to the shop”); „De aprobat” (EN „To approve”); „Campanii pornite” (EN „Campaigns running”); „Deschideri” (EN „Opens”) cu detaliul „urmărit”; „Comenzi aduse” (EN „Orders brought”) cu detaliul „{carts} adăugări în coș, urmărite” (EN „{carts} adds to cart, tracked”), `{carts}` fiind numărul de adăugări în coș urmărite.
3. Secțiunea „Clipuri care așteaptă aprobarea” (EN „Clips waiting for approval”, `data-testid="social-pending"`): lista clipurilor trimise spre aprobare sau, când lista e goală, „Niciun clip nu așteaptă aprobarea.” (EN „No clip is waiting for approval.”). Fiecare element (`data-clip` = id) are: „{artist} · {piesă}” cu insigna accentuată „montaj Jackpot” (EN „Jackpot montage”) când clipul este de tip montaj; „cerut de {by}” (EN „asked by {by}”) urmat de un punct de mijloc și momentul cererii în forma „AAAA-LL-ZZ HH:MM” (primele 16 caractere ale momentului ISO, „T” înlocuit cu spațiu, ora UTC). Dacă sesiunea este șeful Social Media (sau proprietarul/organizatorul prin regulile din [29](29-studio-artisti.md)): butonul „Aprobă clipul” (EN „Approve the clip”) și butonul „Respinge” (EN „Reject”) cu dialogul „Respingi clipul?” (EN „Reject the clip?”) și câmpul „Motivul (ajunge la cel care l-a cerut)” (EN „The reason (it goes to whoever asked for the clip)”); ambele apelează **aceeași acțiune de aprobare ca în Studio** ([29](29-studio-artisti.md)), cu câmpurile ascunse `id` și `approve` (`da` sau `nu`). Altfel: „Aprobarea o face șeful Social Media.” (EN „Approving is the head of Social Media's job.”).
4. Secțiunea „Campanii pornite” (EN „Campaigns running”, `data-testid="social-campaigns"`): pentru fiecare campanie cu starea `live`, un link (către `/campanii/<id campanie>`) cu titlul campaniei, urmat de „ · {participants} înscriși, {clips} clipuri oficiale active” (EN „{participants} joined, {clips} official clips live”); când nu e niciuna: „Nicio campanie nu e pornită.” (EN „No campaign is running.”).
5. Dacă sunt fani propuși fără decizie: paragraful (`data-testid="social-perks"`) „{n} fani propuși pentru avantaj, așteaptă un om” (EN „{n} fans proposed for the perk, waiting for a human”).
6. Ultimul rând: linkul „Deschide Bucla” (EN „Open the Loop”, `data-testid="social-open-bucla"`, către `/consola/bucla`), un punct de mijloc și linkul „Deschide Studio” (EN „Open Studio”, către `/consola/studio`).

Datele blocului sunt descrise în 4.6 (blocul social) și 5.9.

### 3.7 Exportul CSV `/consola/export/bucla/<tabel>`

Fără ecran: răspunde cu un fișier. Coloanele și rândurile sunt în 5.10.

## 4. Date

Colecțiile sunt cele din [02](02-magazie-date.md), cu numele în snake_case. Entitățile comune (coș, comandă, bilet, fan, participant, campanie, clip de Studio, model, acord, jurnal) sunt în [../04-date.md](../04-date.md); aici sunt doar câmpurile pe care le citește sau le scrie Bucla.

### 4.1 `bucla_links` (cheia: codul linkului)

Scrisă la aprobarea unui clip, la „Creează linkurile lipsă” și la „Ia-mi linkul”. Nu se șterge decât la resetare.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `code` | text de 10 caractere din alfabetul de 31 (5.1, BUC-04) | da | cheia; apare în `/c/<cod>` | `k7mq3xwd9h` |
| `clip_id` | text | da | clipul din `studio_clips` căruia îi aparține | `clip-000001` |
| `fan_id` | text sau nul | da | nul pe linkul propriu al clipului; id-ul fanului pe linkul personal al unui participant | nul |
| `created_at` | moment ISO 8601 | da | când s-a făcut | `2026-11-26T12:02:03.000Z` |

Un clip are cel mult un link cu `fan_id` nul și cel mult un link pentru fiecare fan. Codul nu conține nimic din clip, din fan sau din vreo persoană.

### 4.2 `bucla_opens` (cheia: `o-<număr de 5 cifre>`)

Câte o înregistrare pentru fiecare deschidere **numărată**. O repetare în aceeași oră nu se scrie.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `o-` urmat de numărul de ordine cu zerouri la 5 cifre | da | cheia; numărul vine din contorul `bucla_open_seq` din `counters` (4.4), crește cu 1 la fiecare deschidere numărată | `o-00001` |
| `clip_id` | text | da | clipul deschis | `clip-000001` |
| `code` | text | da | codul prin care s-a intrat | `k7mq3xwd9h` |
| `fan_id` | text sau nul | da | copiat de pe link | nul |
| `session` | text de 16 până la 64 de caractere din litere, cifre și liniuță | da | identificatorul aleatoriu al browserului (cookie `scena_sid`); nu e derivat din dispozitiv și nu se afișează nicăieri | `a1b2c3d4-e5f6-4789-a012-3456789abcde` |
| `at` | moment ISO 8601 | da | când s-a numărat | `2026-11-26T12:16:40.000Z` |

Înregistrarea are **exact** aceste șase câmpuri și nimic altceva (un test o verifică): fără adresă, fără antete, fără limbă, fără dispozitiv.

### 4.3 `bucla_perks` (cheia: id-ul fanului)

O singură înregistrare pe fan, scrisă când un om decide.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `fan_id` | text | da | fanul (și cheia) | `fan-000014` |
| `perk` | text, singura valoare permisă: `acces_prioritar` | da | avantajul | `acces_prioritar` |
| `status` | `acordat` sau `refuzat` | da | decizia | `acordat` |
| `orders` | număr întreg | da | comenzile aduse de fan **în clipa deciziei** | 2 |
| `value` | număr întreg, în bani | da | valoarea acelor comenzi în clipa deciziei | 195110 |
| `decided_by` | text | da | eticheta deciderului: „Proprietar”, „Organizator” sau „<titlul postului>, <titularul>” | `Head of Social, Ana Demo` |
| `decided_at` | moment ISO 8601 | da | când a hotărât | `2026-11-26T12:15:00.000Z` |
| `reason` | text de cel mult 300 de caractere sau nul | da | motivul; nul când nu s-a dat | `cont suspect` |

Cifrele (`orders`, `value`) se copiază în înregistrare ca înregistrarea să se citească la fel și mai târziu, chiar dacă clasamentul se schimbă.

### 4.4 Câmpuri și chei din afara colecțiilor Buclei

| Unde | Ce | Detalii |
|---|---|---|
| `carts` și `orders` | câmpul opțional `attribution` | obiect cu `code` (codul linkului), `clip_id`, `fan_id` (text sau nul), `at` (momentul în care coșul a primit atribuirea), `session` (sesiunea browserului care a deschis linkul; lipsește pe înregistrările mai vechi). Se pune o singură dată pe coș, se copiază pe comandă ([24](24-magazin-cos-plata.md), MAG-52) |
| `counters` | cheia `bucla_open_seq` | numărul ultimei deschideri numărate; crește cu 1 la fiecare deschidere numărată |
| cookie `scena_sid` | sesiunea browserului | valoare: identificator aleatoriu (UUID v4 generat de platformă); `Max-Age` 86400 (o zi); `Path=/`; `HttpOnly`; `SameSite=Lax`; `Secure` doar în producție |
| cookie `scena_attr` | atribuirea | valoare: `<cod>.<semnătură>`; `Max-Age` 604800 (7 zile); aceleași opțiuni; semnătura este HMAC-SHA256 al textului „atribuire|<cod>|<sesiune>” cu secretul sesiunilor (`SCENA_SESSION_SECRET`, [01](01-poarta-roluri-qr.md)), în base64url fără completare (43 de caractere) |
| `journal` | patru tipuri de evenimente | forma în 4.8 |

### 4.5 Ce citește Bucla din alte colecții

| Colecție | Câmpuri citite | Pentru ce |
|---|---|---|
| `studio_clips` | `id`, `status` (valori memorate: `ciorna`, `trimis`, `aprobat`, `respins`, `programat`, `oprit`), `model_id`, `consent_id`, `campaign_id`, `track` (piesa), `artist_name`, `decision_id`, `reject_reason`, `decided_at`, `sent_at`, `requested_by_label`, `requested_at`, `kind` (`montage` sau altul) | linkul, pâlnia, blocul social |
| `studio_models` | `withdrawn_at` | un model retras face clipul să nu mai conteze |
| `studio_consents` | `withdrawn_at` | un acord retras face clipul să nu mai conteze |
| `campaigns` | `id`, `title`, `status` (`live` sau altul) | eticheta campaniei, blocul social |
| `participants` (cheia `<id campanie>\|<id fan>`) | `campaign_id`, `fan_id`, `display_name` | linkul personal, numele din clasament, numărul de înscriși |
| `clips` (clipurile de campanie, [32](32-campanii-clipuri.md)) | numărul înregistrărilor | cifra „Clipuri puse de participanți în campanii” |
| `fans` | `id`, `email`, `display_name` | treapta „înscriși”, numele din clasament |
| `tickets` | `customer_email` | treapta „posesori de bilet” |
| `carts`, `orders` | `attribution`, `totals.grand_total`, `order_number`, `locked` | atribuirea, cifrele, valoarea |

### 4.6 Formele calculate (nu se păstrează, se calculează la fiecare citire)

**Rând de clip** (un rând al tabelului „pe clip”): `origin` (`urmarit` sau `seed`), `clip_id`, `song`, `artist`, `campaign_id` (text sau nul), `campaign` (titlul sau nul), `live` (adevărat/fals), `opens`, `carts`, `orders` (numere), `value` (bani).

**Rând de grupă** (piesă, artist sau campanie): `origin`, `key`, `label` (text sau nul), `sub` (artistul, doar la piesă), `clips` (clipuri active din grupă), `participants` (număr sau nul, doar la campanie), `opens`, `carts`, `orders`, `value`, `open_to_cart` (raport sau nul), `cart_to_order` (raport sau nul).

**Treptele de sus**: `holders`, `joined`, `campaign_clips`, `clips_made`, `clips_approved`, `clips_live`, `clips_opened` (numere întregi).

**Conversie**: `key` (una din `holders_joined`, `made_approved`, `approved_opened`, `open_cart`, `cart_order`, `open_order`), `from`, `to`, `rate` (raport sau nul).

**Bloc** (o serie): `origin`, `top`, `totals` (`opens`, `carts`, `orders`, `value`), `conversions` (șase, în ordinea de mai sus), `by_clip`, `by_song`, `by_artist`, `by_campaign`.

**Vedere**: `tracked` (un bloc), `seeded` (un bloc sau nul, doar când se cere), `opens_capped` (adevărat/fals).

**Rând de clasament**: `fan_id`, `name`, `rank` (de la 1), `orders`, `value`, `clips` (câte clipuri diferite au adus comenzi), `perk` (înregistrarea din `bucla_perks` sau nul), `proposed` (adevărat/fals).

**Bucla participantului**: `clips` (listă cu `clip_id`, `song`, `artist`, `link`: nul sau `code`, `opens`, `carts`, `orders`) și `standing` (rând de clasament sau nul înainte de prima comandă).

**Blocul social**: `approved` (număr), `pending` (listă cu `id`, `artist`, `track`, `requested_by`, `requested_at`, `montage`), `campaigns` (listă cu `id`, `title`, `participants`, `clips`), `loop` (`opens`, `carts`, `orders`), `perks_waiting` (număr).

### 4.7 Datele demo exacte

Cifrele de aici sunt cele de care depind testele; datele de pornire ale aplicației (campania, participanții, biletele, comenzile) sunt în [04](04-start-reset.md), secțiunea 4, și nu se repetă.

**Constantele modulului**

| Constantă | Valoare |
|---|---|
| Alfabetul codului | `abcdefghjkmnpqrstuvwxyz23456789` (31 de caractere: literele fără i, l, o și cifrele de la 2 la 9) |
| Lungimea codului | 10 |
| Fereastra de numărare a unei deschideri | 3 600 000 ms (o oră) |
| Plafon de deschideri noi pe clip pe oră | 120 |
| Plafon de deschideri ținute în magazie | 1000 |
| Forma unei sesiuni | 16 până la 64 de caractere din A-Z, a-z, 0-9 și liniuță |
| Câți fani din vârf sunt propuși | 3 |
| Singurul avantaj | `acces_prioritar` |
| Lungimea maximă a motivului | 300 de caractere |
| `Max-Age` al `scena_sid` / `scena_attr` | 86400 s / 604800 s |
| Destinația linkului | `/magazin` |

**Momentul de bază al testelor** `T0` = 2026-11-26T12:00:00Z; „la `at(n)`” înseamnă `T0` plus `n` secunde. Sesiunile de test au forma `00000000-0000-4000-8000-<12 cifre cu zerouri în față>` (de exemplu a treia: `00000000-0000-4000-8000-000000000003`); sesiunea fixă `a1b2c3d4-e5f6-4789-a012-3456789abcde` și „altă” sesiune `ffffffff-e5f6-4789-a012-3456789abcde` apar în testele de deschidere. Secretul de test al atribuirii este un text oarecare de cel puțin 16 caractere (`cheie-de-test-cu-cel-putin-16-caractere`).

**Produsul cumpărat în teste**: `BEACHPLEASE_2027_GA`, o unitate. Totalul unei comenzi cu o unitate este 97555 bani (87555 plus taxa de rezervare de 10000, fără cupon și fără rate), adică 975,55 lei ([04](04-start-reset.md), comanda SCN-000001).

**Lumea de test a Buclei** (fiecare test pornește de la datele de pornire din [04](04-start-reset.md) și își face singur clipurile):
- Un **artist cu model gata** (acord dat, trei fișiere trimise, scanarea aprobată de organizator): modelul actului cu indexul 0 al programului, uneori al doilea (indexul 1, pornit cu 10 secunde mai târziu). Detalii în [29](29-studio-artisti.md).
- Un **clip**: cerut de un creator (format `tiktok`, stil `ugc`), trimis spre aprobare și aprobat de șeful Social Media; când se cere, legat apoi de prima campanie din magazie (`campaign:beach-please-2027-clipuri`, [04](04-start-reset.md) 4.9, cu 14 participanți). La aprobare clipul primește linkul propriu.
- **Linkul personal** al unui participant se face cu „ia-mi linkul” (BUC-05) pentru primii participanți ai campaniei, în ordinea din magazie.
- **Cumpărătorul de test**: un coș cu o unitate `BEACHPLEASE_2027_GA`, un e-mail de oaspete de forma `<nume>@example.test`, o deschidere numărată în propria sesiune urmată de atribuirea coșului, apoi plasarea comenzii. Un cumpărător fără link trece prin aceiași pași, fără deschidere și fără atribuire.

**Posesorii de bilet din datele de pornire** (pentru treapta „Posesori de bilet”): opt adrese distincte (trei din comenzile SCN-000001 la 000003: Ioana Vasilescu, Matei Drăgan, Sara Popescu; cinci din cumpărătorii „de o zi”, [04](04-start-reset.md) 4.10), deci pe date proaspete treapta arată 8; dintre participanții campaniei doar Ioana Vasilescu are bilet, deci „Înscriși într-o campanie” arată 1. Aceste două numere sunt deduse din [04](04-start-reset.md); testele cer doar că „posesori” este mai mare ca 0 și cel mult numărul adreselor distincte de bilet, și că „înscriși” nu depășește „posesori”. Testele din Bucla adaugă comenzi, deci numărul real de posesori crește odată cu ele (adresele cumpărătorilor de test sunt adăugate).

**Istoricul de demo (seed)**: valori fixe, nu se scriu în magazie. Valoarea medie a unei comenzi seed: 55300 bani (553,00 lei). Valoarea fiecărui clip seed este `comenzi × 55300`.

| `clip_id` | Piesa | Artist | Campania (id / titlu) | Deschideri | În coș | Comenzi | Valoare (bani / lei) | Activ |
|---|---|---|---|---|---|---|---|---|
| `seed-1` | „Valul (seed)” | „Artist de demo A” | `seed-campanie-1` / „Campanie de demo 1” | 640 | 96 | 31 | 1 714 300 / 17 143,00 | da |
| `seed-2` | „Marea (seed)” | „Artist de demo A” | `seed-campanie-1` / „Campanie de demo 1” | 410 | 52 | 14 | 774 200 / 7 742,00 | da |
| `seed-3` | „Nisipul (seed)” | „Artist de demo B” | `seed-campanie-2` / „Campanie de demo 2” | 280 | 29 | 6 | 331 800 / 3 318,00 | da |
| `seed-4` | „Soare (seed)” | „Artist de demo B” | fără campanie | 120 | 9 | 0 | 0 | da |

Totalurile seed: deschideri 1450, în coș 186, comenzi 51, valoare 2 820 300 bani (28 203,00 lei).

Treptele de sus seed: posesori 1800; înscriși 214; clipuri puse în campanii 96; clipuri făcute 4; aprobate 4; active 4; deschise 4. Participanții seed pe campanie: `seed-campanie-1` 150, `seed-campanie-2` 64.

Conversiile seed (afișate rotunjite la o zecimală): `holders_joined` 1800 → 214 = 11,9%; `made_approved` 4 → 4 = 100%; `approved_opened` 4 → 4 = 100%; `open_cart` 1450 → 186 = 12,8%; `cart_order` 186 → 51 = 27,4%; `open_order` 1450 → 51 = 3,5%.

Ratele pe clip seed („Deschidere → coș”, „Coș → comandă”): `seed-1` 15% și 32,3%; `seed-2` 12,7% și 26,9%; `seed-3` 10,4% și 20,7%; `seed-4` 7,5% și 0%.

Grupele seed, în ordinea afișată (comenzi descrescător, apoi deschideri descrescător, apoi cheia crescător):

| Grupare | Cheie | Etichetă | Clipuri active | Înscriși | Deschideri | În coș | Comenzi | Valoare (bani) |
|---|---|---|---|---|---|---|---|---|
| piesă | `Artist de demo A::Valul (seed)` | „Valul (seed)” (artist „Artist de demo A”) | 1 | | 640 | 96 | 31 | 1 714 300 |
| piesă | `Artist de demo A::Marea (seed)` | „Marea (seed)” | 1 | | 410 | 52 | 14 | 774 200 |
| piesă | `Artist de demo B::Nisipul (seed)` | „Nisipul (seed)” | 1 | | 280 | 29 | 6 | 331 800 |
| piesă | `Artist de demo B::Soare (seed)` | „Soare (seed)” | 1 | | 120 | 9 | 0 | 0 |
| artist | `Artist de demo A` | „Artist de demo A” | 2 | | 1050 | 148 | 45 | 2 488 500 |
| artist | `Artist de demo B` | „Artist de demo B” | 2 | | 400 | 38 | 6 | 331 800 |
| campanie | `seed-campanie-1` | „Campanie de demo 1” | 2 | 150 | 1050 | 148 | 45 | 2 488 500 |
| campanie | `seed-campanie-2` | „Campanie de demo 2” | 1 | 64 | 280 | 29 | 6 | 331 800 |
| campanie | (cheie goală) | nul, afișat „fără campanie” | 1 | „-” | 120 | 9 | 0 | 0 |

**Clasamentul de test**: fani din primii cinci participanți ai campaniei; comenzi prin linkurile lor personale. Exemplu din teste: fanul 1 cu 3 comenzi, fanul 3 cu 2, fanul 2 cu 1 dau clasamentul (fan 1, 3), (fan 3, 2), (fan 2, 1), în această ordine; o comandă prin linkul propriu al clipului sau fără link nu aparține niciunui fan.

### 4.8 Forma înregistrărilor scrise în jurnal

Toate cu `synthetic` adevărat. Câmpurile jurnalului sunt cele din [02](02-magazie-date.md) (`type`, `actor`, `subject`, `data`, `synthetic`).

| `type` | `actor` | `subject` | `data` | Când |
|---|---|---|---|---|
| `bucla.link_created` | nul | `clip:<id clip>` | `clip_id`, `personal` (adevărat pentru linkul unui participant, fals pentru linkul propriu al clipului) | o dată, când linkul se face (la aprobare, la „Creează linkurile lipsă”, la „Ia-mi linkul”) |
| `bucla.links_backfilled` | eticheta deciderului | `bucla` | `created` (numărul de linkuri făcute) | după „Creează linkurile lipsă”, numai dacă `created` este mai mare ca 0 |
| `bucla.open` | nul | `clip:<id clip>` | `clip_id` | la fiecare deschidere **numărată**; o vizită nenumărată nu scrie nimic |
| `bucla.perk_decided` | eticheta deciderului | `fan:<id fan>` | `fan_id`, `perk`, `approved` (adevărat/fals), `orders`, `value` | la fiecare decizie despre avantaj |

Motivul unui refuz **nu** intră în jurnal (el este în `bucla_perks`, câmpul `reason`); jurnalul ține doar câmpurile din tabel. Linia „Motivul (rămâne în jurnal)” a interfeței se păstrează însă cum e scrisă (6.3).

Exemplu de înregistrare în `bucla_perks` după ce șeful Social Media acordă avantajul fanului cu 2 comenzi: `fan_id` `fan-000014`, `perk` `acces_prioritar`, `status` `acordat`, `orders` 2, `value` 195110, `decided_by` cu textul „Head of Social” în el, `decided_at` momentul deciziei, `reason` nul.

## 5. Reguli

### 5.1 Reguli numerotate

**BUC-01.** **Un link există numai pentru un clip aprobat.** Un clip primește link numai după ce un om l-a aprobat; niciodată înainte. Un clip neaprobat (ciornă, trimis, respins, oprit) nu are link și nu primește unul: încercarea întoarce eroarea `NOT_APPROVED`, „Doar un clip aprobat are link urmărit.”, și nu scrie nimic.

**BUC-02.** **Ce înseamnă că un clip „contează”.** Un clip contează (este „activ”) când sunt adevărate toate: starea lui memorată este `aprobat` sau `programat` („publicat” este doar o citire a lui `programat`); modelul artistului există și nu are `withdrawn_at`; acordul pe care se sprijină există și nu are `withdrawn_at`. Aceeași mulțime de stări ca la „descărcabil” din Jackpot ([31](31-jackpot-ugc.md)) trebuie păstrată împreună (un test le compară). Retragerea acordului sau a modelului face linkul să nu mai conteze imediat, chiar dacă Studio mai arată clipul „aprobat”.

**BUC-03.** **Linkul propriu se face la aprobare.** În aceeași acțiune în care un om aprobă un clip, după ce decizia s-a scris, clipul primește linkul lui propriu (`fan_id` nul), o singură dată. A doua cerere pentru același clip întoarce linkul existent, fără duplicat și fără linie nouă de jurnal.

**BUC-04.** **Forma codului.** Codul are exact 10 caractere din alfabetul de 31 (literele fără i, l, o; cifrele de la 2 la 9), ca să poată fi citit cu voce tare sau scris fără îndoială. Fiecare caracter se alege cu un octet aleator din generatorul criptografic al platformei, luat modulo 31; dacă codul făcut există deja în `bucla_links`, se face altul. Codul nu conține id-ul clipului (un test verifică) și nu spune nimic despre nimeni. Un text care nu are forma aceasta (de exemplu „x”, „../..”, șirul gol, un text de altă lungime sau cu alte caractere) nu se caută niciodată în magazie și nu se rezolvă.

**BUC-05.** **Linkul personal al unui participant.** Un participant primește propriul link la un clip numai dacă: clipul există (altfel `CLIP_NOT_FOUND`, „Clipul nu există.”); clipul contează (altfel `NOT_APPROVED`); clipul are `campaign_id` și fanul este înscris în acea campanie, adică există o înregistrare `participants` cu cheia `<id campanie>|<id fan>` (altfel `NOT_IN_CAMPAIGN`, „Linkul personal există doar pentru un clip legat de campania în care ești înscris.”). Verificările se fac în această ordine. A doua cerere întoarce același link. Linkul personal este diferit de linkul propriu al clipului.

**BUC-06.** **Un link pe pereche.** Există cel mult un link pentru perechea (clip, `fan_id` nul) și cel mult unul pentru perechea (clip, fan). Căutarea unui link după pereche întoarce primul găsit sau nimic.

**BUC-07.** **„Creează linkurile lipsă”.** Numai șeful Social Media, organizatorul sau proprietarul poate (altfel `NOT_ENTITLED`, „Linkurile lipsă le face șeful Social Media sau organizatorul.”). Acțiunea dă linkul propriu fiecărui clip care contează și nu are încă unul (deci un clip oprit sau neaprobat nu primește), prin aceeași operație ca aprobarea (fiecare link are propria linie `bucla.link_created`), apoi scrie o linie `bucla.links_backfilled` cu numărul făcut, numai dacă acesta este mai mare ca 0. A doua rulare nu găsește nimic și nu scrie nimic (numărul întors este 0). Citirea paginii nu face niciodată acest lucru.

**BUC-08.** **Ruta `/c/<cod>` nu citește nimic despre vizitator.** Ruta nu citește adresa IP, nu stochează antete, nu face amprentă. Singurele lucruri scrise sunt identificatorul aleatoriu de sesiune (în cookie, nu în magazie) și o deschidere numărată.

**BUC-09.** **Sesiunea browserului.** Dacă cererea aduce un cookie `scena_sid` cu forma de sesiune (16 până la 64 de caractere din litere, cifre, liniuță), el se păstrează; altfel se face o sesiune nouă (UUID v4 aleatoriu). Sesiunea nu e derivată din dispozitiv. Același om cu alt browser (sau fără cookie) este o altă sesiune. Un text care nu are forma de sesiune nu se numără niciodată.

**BUC-10.** **O deschidere se numără o dată pe sesiune, pe clip, pe oră.** Se caută deschiderile numărate ale aceluiași clip cu momentul strict mai nou decât „acum minus 3 600 000 ms”. Dacă una dintre ele are aceeași sesiune, vizita este o **repetare** și nu se scrie. Fereastra de o oră pornește de la ultima deschidere numărată a sesiunii: o repetare la 3 599 999 ms după ea se respinge, una la 3 600 001 ms se numără din nou; la exact 3 600 000 ms deschiderea veche nu mai e în fereastră, deci se numără. Același om pe alt clip se numără separat; o altă sesiune pe același clip se numără.

**BUC-11.** **Plafon pe clip pe oră.** Dacă în ultima oră clipul are deja 120 de deschideri numărate (de la orice sesiune), orice sesiune nouă este „limitată”: nu se scrie nimic. De la 140 de sesiuni care vin una după alta se numără exact 120.

**BUC-12.** **Plafon în magazie.** Când `bucla_opens` ține deja 1000 de înregistrări, nicio deschidere nouă nu se mai numără („limitată”) și pagina `/consola/bucla` arată nota „Plafonul de deschideri ținute în aplicație a fost atins: deschiderile noi nu se mai numără.” (nota apare când numărul înregistrărilor este mai mare sau egal cu 1000). Ordinea verificărilor în numărare: sesiune cu formă, link care contează, repetare, plafonul pe clip pe oră, plafonul în magazie.

**BUC-13.** **O vizită care nu se numără nu scrie nimic.** Un cod greșit, un clip neaprobat sau oprit, o sesiune fără formă: rezultat „inactiv”; o repetare sau o vizită limitată: rezultat „repetare” sau „limitat”. Niciunul nu scrie în `bucla_opens`, în `counters` sau în jurnal. Doar o deschidere numărată scrie: înregistrarea din 4.2, contorul `bucla_open_seq` crescut cu 1 și linia de jurnal `bucla.open`.

**BUC-14.** **Răspunsul rutei pentru un link care contează.** Pentru rezultatele „numărat”, „repetare” și „limitat”, ruta răspunde la fel: 303 către `/magazin`, cu antetele `Cache-Control: no-store` și `X-Robots-Tag: noindex, nofollow` și două cookie-uri (BUC-16). Adresa de destinație nu conține nimic despre clip, cod, sesiune sau vizitator.

**BUC-15.** **Răspunsul rutei pentru un link care nu contează.** Cod greșit, clip neaprobat, oprit sau cu acord retras: 404, o pagină HTML scurtă (3.2) în limba cererii, cu `Content-Type: text/html; charset=utf-8`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, **fără niciun cookie** și fără număr.

**BUC-16.** **Cele două cookie-uri.** Pentru un link care contează: `scena_sid` cu sesiunea (BUC-09), valabil o zi; și, **numai dacă există secretul sesiunilor**, `scena_attr` cu valoarea `<cod>.<semnătură>` (semnătura leagă codul de sesiune), valabil 7 zile. Fără secret nu se pune niciun cookie de atribuire (răspunsul rămâne 303). Ambele sunt `HttpOnly`, `SameSite=Lax`, `Path=/`, cu `Secure` în producție.

**BUC-17.** **Citirea atribuirii din cookie-uri.** Magazinul ia atribuirea numai dacă: există secret; există cookie-ul `scena_sid`; cookie-ul `scena_attr` are un punct după cel puțin un caracter; ce e înainte de punct are forma de cod; semnătura se potrivește cu cea recalculată pentru `atribuire|<cod>|<sesiune din cookie>` (comparare care nu se oprește la prima diferență). Un cod gol, nesemnat, semnat cu altă cheie, tăiat, sau semnat pentru alta sesiune nu trece; nici un cod simplu, fără semnătură. Rezultatul este perechea (cod, sesiune), sau nimic.

**BUC-18.** **Atribuirea pe coș, condițiile în ordine.** La primul lucru pus în coș (acțiunea „Adaugă în coș” din magazin, [24](24-magazin-cos-plata.md)), după ce produsul a fost adăugat, coșul primește atribuirea numai dacă: există cod; sesiunea are o deschidere **numărată** a acelui clip în `bucla_opens` (altfel nimic: un cod copiat sau scris de mână nu atribuie, nici un cod cu sesiunea altcuiva, nici fără sesiune); coșul există; coșul nu este blocat (plătit); coșul nu are deja atribuire; linkul se rezolvă la un clip care contează. Atunci coșul primește obiectul de atribuire din 4.4, cu `at` = momentul adăugării. Altfel, nu se schimbă nimic și acțiunea de adăugare își urmează cursul.

**BUC-19.** **Prima atribuire rămâne.** Un coș care are deja atribuire o păstrează (primul clip care a adus cumpărătorul); un al doilea link deschis nu o mută. O atribuire nu se pune pe un coș plătit.

**BUC-20.** **Atribuirea rămâne pe coș.** Schimbările ulterioare ale coșului (alte produse, e-mail) nu o scot.

**BUC-21.** **Comanda preia atribuirea numai dacă clipul încă contează.** La plasare, comanda copiază atribuirea coșului numai dacă, în acel moment, clipul respectiv încă contează. Dacă între coș și comandă clipul a fost oprit sau acordul retras, comanda nu are atribuire și nu se numără pentru clip; un cod pus în coș după oprire nu atribuie.

**BUC-22.** **Plata apăsată a doua oară.** A doua plasare a aceluiași coș întoarce aceeași comandă, cu aceeași atribuire; nu se creează comandă nouă, deci comanda se numără o singură dată.

**BUC-23.** **Pâlnia numără sesiuni, nu evenimente.** Pentru fiecare clip: **deschideri** = numărul sesiunilor distincte cu o deschidere numărată; **coșuri** = numărul sesiunilor distincte ale coșurilor cu atribuire; **comenzi** = numărul sesiunilor distincte ale comenzilor cu atribuire. O sesiune care deschide linkul din nou după o oră sau care face două coșuri este tot una. Pentru o atribuire fără sesiune (înregistrări mai vechi), cheia de sesiune ținută este `cart:<id coș>` la coș și `order:<număr comandă>` la comandă, deci se numără o dată fiecare.

**BUC-24.** **O treaptă nu o depășește pe cea dinainte.** Cifrele afișate sunt: deschideri = mărimea mulțimii de deschideri; coșuri = minimul dintre mărimea mulțimii de coșuri și deschideri; comenzi = minimul dintre mărimea mulțimii de comenzi și coșuri (aplicat în această ordine). Trei coșuri atribuite fără sesiune pe un clip cu o singură deschidere arată deschideri 1, coșuri 1, comenzi 0.

**BUC-25.** **Valoarea adună toate comenzile.** Valoarea unui clip este suma totalurilor (`grand_total`, cu taxa de rezervare, în bani) ale tuturor comenzilor cu atribuire către acel clip, nu doar ale unei comenzi pe sesiune. Două comenzi din aceeași sesiune dau comenzi 1, valoare cu ambele totaluri.

**BUC-26.** **Fiecare clip aprobat vreodată are rând.** Rândul „pe clip” există pentru fiecare clip care a primit aprobarea unui om (are `decision_id` și nu are `reject_reason`), chiar dacă a fost oprit între timp (atunci „Activ” spune „nu”), chiar dacă nu a fost deschis niciodată (zerouri). Un clip neaprobat nu are rând.

**BUC-27.** **Treptele de sus.** „Posesori de bilet” = numărul adreselor de e-mail distincte din `tickets`, după tăierea spațiilor și trecerea la litere mici. „Înscriși într-o campanie” = numărul fanilor distincți care au cel puțin o înscriere în `participants` și al căror e-mail (normalizat la fel) este printre posesori. „Clipuri puse de participanți în campanii” = numărul înregistrărilor din `clips` ([32](32-campanii-clipuri.md)). „Clipuri făcute” = numărul tuturor înregistrărilor din `studio_clips`. „Clipuri aprobate” = câte au `decision_id` și nu au `reject_reason`. „active acum” = câte rânduri „pe clip” au „Activ” da. „Clipuri deschise măcar o dată” = câte rânduri au deschideri mai mari ca 0.

**BUC-28.** **Conversiile.** Fiecare conversie este raportul „la / de la” al două numere vizibile pe pagină; este nul când „de la” este 0. Cele șase, în ordine, cu „de la” → „la”: `holders_joined` (posesori → înscriși); `made_approved` (făcute → aprobate); `approved_opened` (active → deschise măcar o dată); `open_cart` (deschideri → coșuri, din totaluri); `cart_order` (coșuri → comenzi); `open_order` (deschideri → comenzi). Procentul afișat este `rotunjire(raport × 1000) / 10`, cu cel mult o zecimală; nul se scrie „nu se poate calcula încă”.

**BUC-29.** **Grupările.** Din rândurile „pe clip” se fac trei grupări. Piesă: cheia este „<artist>::<piesă>”, eticheta piesa, sub-eticheta artistul. Artist: cheia și eticheta sunt numele artistului. Campanie: cheia este id-ul campaniei (șir gol pentru clipurile fără campanie), eticheta titlul campaniei (nul când nu există). Fiecare grupă adună deschiderile, coșurile, comenzile și valoarea rândurilor ei și numără ca „clipuri active” doar rândurile cu „Activ” da. Pentru campanii, „Înscriși” este numărul de participanți ai campaniei (0 sau mai mult în seria urmărită, nul când cheia e goală; în seed, valorile din 4.7). Ratele grupei sunt `coșuri / deschideri` și `comenzi / coșuri`, nule fără împărțitor. Aceeași piesă a doi artiști dă două grupe separate. Suma deschiderilor, a comenzilor și a valorii în fiecare grupare este egală cu totalul.

**BUC-30.** **Ordinea rândurilor.** Rândurile „pe clip” și grupele se sortează după comenzi descrescător, apoi deschideri descrescător, apoi (rând de clip) id-ul clipului crescător, respectiv (grupă) cheia crescător, comparate ca texte cu regulile limbii. Clasamentul fanilor are ordinea din BUC-34.

**BUC-31.** **Seed-ul este o serie separată.** Istoricul de demo este un bloc de sine stătător, construit din valorile fixe din 4.7 cu aceleași grupări, aceleași trepte și aceleași conversii ca seria urmărită; cifrele lui nu se adună niciodată cu ale seriei urmărite și nu se scriu în magazie. Id-urile lui încep cu `seed-`; niciun clip real nu începe așa. Cu comutatorul pornit, seria urmărită rămâne identică cu cea de fără comutator; un eveniment real nu schimbă nicio cifră seed, iar seed-ul nu schimbă nicio cifră reală. Seed-ul respectă aceeași ordine a treptelor (deschideri mai mari sau egale cu coșurile, mai mari sau egale cu comenzile) și grupările lui se adună la total.

**BUC-32.** **Fiecare cifră își spune sursa.** Insigna de sursă: „urmărit” pentru cifrele numărate prin link; „din înregistrările aplicației” pentru treptele de sus ale seriei urmărite (numărate din date de test, nu din vizite); „seed demo” pentru orice cifră din seria seed (inclusiv treptele ei de sus); „calculat” pentru conversii. În CSV fiecare rând spune sursa lui (5.10).

**BUC-33.** **Nimic modelat.** Pagina nu arată nicio cifră estimată sau modelată; ce nu s-a numărat nu apare. (Textul „modelat” există în dicționar ca etichetă disponibilă, dar nu se folosește pe pagină.)

**BUC-34.** **Clasamentul fanilor.** Se iau toate comenzile cu atribuire care au `fan_id` nenul (cele venite prin linkul personal al unui fan). Pe fan: `orders` = numărul comenzilor, `value` = suma totalurilor lor, `clips` = numărul clipurilor diferite. Sortare: comenzi descrescător, apoi valoare descrescător, apoi id-ul fanului crescător (ordinea e aceeași de fiecare dată). `rank` începe de la 1. Un fan fără nicio comandă adusă nu apare. Comenzile venite prin linkul propriu al clipului (fără fan) sau fără link nu aparțin niciunui fan.

**BUC-35.** **Numele fanului.** Numele afișat este `display_name` din prima înregistrare `participants` a fanului (ordinea magaziei); dacă nu există, `display_name` din profilul de fan; dacă nici acela, id-ul fanului.

**BUC-36.** **Propunerea.** Primii trei fani din clasament **fără decizie** sunt „propuși” (`proposed` adevărat). Un fan din primii trei care are deja decizie nu mai este propus. Propunerea este doar o citire a clasamentului: nu acordă nimic, nu scrie nimic, nu scrie jurnal. Lista propunerilor este lista fanilor propuși, în ordinea clasamentului.

**BUC-37.** **Decizia despre avantaj.** O ia un om: șeful Social Media, organizatorul sau proprietarul (proprietarul poate restrânge la un post cu `ca`, niciodată lărgi). Verificări, în ordine: (1) cine decide are dreptul (`head` sau `organizer`) și rolul nu este „nimeni”: altfel `NOT_ENTITLED`, „Avantajul îl hotărăște șeful Social Media sau organizatorul.”; (2) fanul nu are deja o înregistrare în `bucla_perks`: altfel `ALREADY_DECIDED`, „Pentru acest fan există deja o decizie.”; (3) fanul este printre cei propuși acum: altfel `NOT_PROPOSED`, „Avantajul se hotărăște doar pentru fanii propuși, din vârful clasamentului.” (un fan din afara vârfului sau necunoscut primește aceeași eroare). Apoi se scrie înregistrarea din 4.3 (`orders` și `value` ale fanului în acel moment, `decided_by` = eticheta deciderului, `decided_at` = momentul acțiunii) și linia de jurnal `bucla.perk_decided` în numele deciderului. Motivul se curăță: caracterele de control (coduri de la 0 până la 31 și 127) devin spații, se taie spațiile de la margini, se păstrează cel mult 300 de caractere; gol înseamnă nul.

**BUC-38.** **Nimic nu se acordă singur.** Nicio cale în afară de decizia unui om nu scrie în `bucla_perks`. Lista propunerilor nu schimbă nimic; „propus” nu înseamnă „acordat”. După decizie, propunerea dispare din listă și rândul clasamentului arată decizia.

**BUC-39.** **Ce vede participantul din Buclă.** Pentru campania lui: clipurile cu `campaign_id` egal cu campania **și care contează**, în ordinea `decided_at` crescător (gol la sfârșit, comparat ca text) apoi id crescător; pentru fiecare, linkul lui personal doar după ce și l-a luat, cu cifrele numai ale acelui link (sesiuni distincte, plafonate ca în BUC-24); și locul lui în clasamentul general (nul înainte de prima comandă adusă). Linkul altui participant nu se numără pentru el. Un clip care nu e legat de campania lui nu se oferă.

**BUC-40.** **Cifrele de pe cardul clipului.** Cardurile de clip din Studio și din Jackpot arată linkul propriu și cele trei cifre (deschideri, în coș, comenzi) ale clipului numai pentru un clip care contează și are link; cifrele se citesc din tabelul „pe clip” numai când există cel puțin un link în `bucla_links` (altfel toate sunt 0).

**BUC-41.** **Cine deschide pagina.** Proprietarul, organizatorul și un post al departamentului cu codul „74”. Pentru oricine altcineva (client, artist, echipă, marketing, post din alt departament, fără sesiune) pagina nu se arată (404) sau poarta o oprește mai devreme ([01](01-poarta-roluri-qr.md)). Parametrul `ca` din adresă este luat în seamă numai pentru proprietar; pentru altcineva este ignorat.

**BUC-42.** **Cine descarcă exporturile.** Aceeași regulă ca pagina (BUC-41); altfel 403 cu textul „Neautorizat.”.

**BUC-43.** **Fără date personale în înregistrări.** Linkul, deschiderea și atribuirea nu conțin nicio dată despre o persoană; singurul număr care apropie o înregistrare de un browser este identificatorul aleatoriu al sesiunii, care nu se afișează. Linia „Ai ajuns aici prin clipul …” nu spune nimic despre cumpărător.

**BUC-44.** **Resetarea.** „Pornește de la zero” ([04](04-start-reset.md)) are grupul „Bucla: linkuri urmărite, deschideri și avantaje” (EN „Bucla: tracked links, opens and perks”) care golește cele trei colecții `bucla_links`, `bucla_opens`, `bucla_perks`. După resetare, pagina arată din nou „Încă nu s-a deschis niciun link.”.

**BUC-45.** **Limba.** Toate textele paginii urmează limba din cookie-ul de limbă ([03](03-cadru-limba-tur.md)); pagina de refuz de la `/c/<cod>` la fel (cu `lang` pe documentul HTML).

**BUC-46.** **Pagina nu scrie la citire.** Deschiderea paginii `/consola/bucla` și a exportului nu scrie nimic în magazie sau jurnal, nu face linkuri lipsă și nu numără nimic.

**BUC-47.** **Blocul din casa departamentului 74.** Este o citire: „Clipuri aprobate” = numărul clipurilor care contează; „De aprobat” = clipurile cu starea memorată `trimis`, în ordinea `sent_at` crescător (gol la sfârșit) apoi id crescător; „Campanii pornite” = campaniile cu starea `live`, cu numărul participanților și al clipurilor active legate; „Deschideri”, „Comenzi aduse” și „adăugări în coș” = totalurile seriei urmărite; „propuși” = numărul fanilor propuși fără decizie. Aprobarea din bloc este aceeași acțiune ca în coada din Studio: un clip aprobat iese din „De aprobat” și primește linkul (BUC-03).

### 5.2 De la aprobare la link

1. Un creator cere un clip, îl trimite spre aprobare ([29](29-studio-artisti.md)). Clipul este în starea `trimis`.
2. Șeful Social Media (din Studio sau din blocul 3.6) aprobă. Studio scrie decizia, apoi cere linkul propriu al clipului: BUC-03.
3. Dacă clipul este legat apoi de o campanie (acțiunea „Leagă de campanie” din Studio, [29](29-studio-artisti.md)), participanții campaniei pot cere propriile linkuri (5.8).
4. Un clip aprobat înainte ca Bucla să existe nu are link; „Creează linkurile lipsă” (BUC-07) îl repară.

### 5.3 Vizita pe `/c/<cod>`, pas cu pas

Intrare: cererea (metoda GET), codul din cale, ceasul, magazia, limba, indicatorul de producție, secretul sesiunilor (poate lipsi).

1. Se citește cookie-ul `scena_sid`. Dacă are forma de sesiune, se folosește; altfel se face o sesiune nouă (BUC-09).
2. Se încearcă numărarea (BUC-10 la BUC-13): rezultate „numărat”, „repetare”, „limitat” sau „inactiv”.
3. „Inactiv”: se răspunde 404 cu pagina de 3.2, în limba cererii, fără cookie-uri (BUC-15).
4. Altfel: se răspunde 303 către `/magazin` (BUC-14). Se pune `scena_sid` (valabil o zi). Dacă există secret, se pune și `scena_attr` cu `<cod>.<semnătură>` (BUC-16). Un vizitator care reintră în aceeași oră primește același `scena_sid` și o atribuire reînnoită, fără deschidere nouă numărată.
5. Rezultatele „repetare” și „limitat” se comportă ca „numărat” în răspuns, dar nu scriu nimic. Un vizitator „limitat” care nu are o deschidere numărată mai veche în sesiunea lui nu va putea atribui coșul (BUC-18).

### 5.4 De la link la comandă

1. Cumpărătorul ajunge în `/magazin` prin 303. Browserul păstrează cele două cookie-uri.
2. La „Adaugă în coș” ([24](24-magazin-cos-plata.md)), serverul citește atribuirea din cookie-uri (BUC-17), adaugă produsul în coșul din cookie-ul de coș (sau face unul nou), apoi încearcă atribuirea coșului (BUC-18). Un coș fără cookie-uri valide nu primește atribuire; același cumpărător poate avea alt coș, cumpărat fără link, fără atribuire.
3. La plată, comanda preia atribuirea (BUC-21). Pagina comenzii arată rândul „via clip” când există atribuire (3.5).
4. Pâlnia numără sesiunile (BUC-23, BUC-24).

### 5.5 Calculul pâlniei

1. Se strâng, pentru fiecare clip, trei mulțimi de sesiuni: deschiderile numărate (din `bucla_opens`), coșurile cu atribuire (din `carts`) și comenzile cu atribuire (din `orders`). Cu un `fan_id` cerut, se păstrează doar înregistrările acelui link personal; cu `fan_id` nul cerut, doar ale linkului propriu al clipului; fără, toate.
2. Se face câte un rând pentru fiecare clip aprobat (BUC-26); se completează cifrele cu mărimile mulțimilor, cu plafonarea din BUC-24.
3. Se adaugă la `value` totalul fiecărei comenzi cu atribuire (rândul clipului se face la nevoie dacă lipsește; un clip care nu mai există în Studio nu primește rând).
4. Se calculează treptele de sus (BUC-27), totalurile, conversiile (BUC-28) și grupările (BUC-29), apoi se sortează (BUC-30).
5. `opens_capped` este adevărat când `bucla_opens` ține cel puțin 1000 de înregistrări.
6. Seria seed (BUC-31) se adaugă doar când adresa are `seed=1`.

### 5.6 Sortări și tie-break (rezumat)

| Listă | Ordinea |
|---|---|
| Rânduri „pe clip” | comenzi desc, deschideri desc, `clip_id` asc |
| Grupe (piesă, artist, campanie) | comenzi desc, deschideri desc, cheie asc |
| Clasamentul fanilor | comenzi desc, valoare desc, `fan_id` asc |
| Clipurile din Bucla participantului | `decided_at` asc (gol după cele cu dată), apoi id asc |
| „De aprobat” din bloc | `sent_at` asc (gol la sfârșit), apoi id asc |

### 5.7 Acțiunile de server

**Acordă / refuză avantajul** (acțiunea formularului din clasament). Intrare: `fan` (id-ul fanului), `approve` (`da` pentru acordare, orice altceva înseamnă refuz), `reason` (opțional), `as` (opțional, doar pentru proprietar). Pași, în ordine:
1. Fără sesiune autentificată: eroare „Nu ești autentificat.” (EN „You are not signed in.”).
2. Cine acționează este sesiunea, niciodată un câmp al formularului: proprietarul poate, prin `as` (id de post, nevid), să acționeze ca acel post (un post necunoscut înseamnă „nimeni”); organizatorul și posturile ignoră `as`.
3. Se aplică BUC-37 (erorile `NOT_ENTITLED`, `ALREADY_DECIDED`, `NOT_PROPOSED`, cu textele de acolo).
4. Succes: se reîmprospătează `/consola/bucla` și paginile caselor de departamente; răspunsul este „acordat de {by}” sau „refuzat de {by}” cu `{by}` eticheta deciderului.
Rezultatul este fie o eroare cu text, fie un mesaj de succes cu text.

**Creează linkurile lipsă**. Fără sesiune: „Nu ești autentificat.”. Altfel BUC-07; eroare: „Linkurile lipsă le face șeful Social Media sau organizatorul.”; succes: „Linkuri create: {n}.” și se reîmprospătează `/consola/bucla` și `/consola/studio`. Acțiunea ignoră parametrul `as` (se execută cu drepturile reale ale sesiunii).

### 5.8 Linkul personal („Ia-mi linkul”)

Acțiunea de pe pagina participantului: intrare `fan` și `clip`. Pași, în ordine: (1) sesiunea trebuie să aibă voie să deschidă pagina acestui participant ([32](32-campanii-clipuri.md)), altfel eroarea „Nu s-a putut face linkul.”; (2) se face linkul personal (BUC-05); orice eșec întoarce aceeași eroare „Nu s-a putut face linkul.” (nu se spune cauza); (3) succes: se reîmprospătează pagina participantului, răspunsul este „Linkul tău”. Linia de jurnal `bucla.link_created` cu `personal` adevărat se scrie o singură dată.

### 5.9 Datele blocului din casa departamentului

`approved`, `pending`, `campaigns`, `loop` (deschideri, coșuri și comenzi din seria urmărită), `perks_waiting`: forma din 4.6, regulile din BUC-47. Departamentul 74 este recunoscut prin codul „74”.

### 5.10 Exportul CSV

Rută: `GET /consola/export/bucla/<tabel>`, cu parametrul opțional `seed=1`. Pași, în ordine:
1. Dacă sesiunea nu poate deschide pagina Bucla (BUC-41): 403, text simplu „Neautorizat.” (antetele `cache-control: no-store`, `x-content-type-options: nosniff`).
2. Numele tabelului din cale se decodifică din adresă; dacă nu este unul din cele șase (`pas-cu-pas`, `pe-clip`, `pe-piesa`, `pe-artist`, `pe-campanie`, `clasament`): 404, text simplu „Tabelul nu există.”. (Verificarea de drept vine înaintea verificării numelui.)
3. Altfel 200 cu `content-type: text/csv; charset=utf-8`, `content-disposition: attachment; filename="scena-bucla-<tabel>.csv"` și aceleași antete de la pasul 1.

Formatul fișierului: separator `;`; codificare UTF-8 cu semnul de ordine a octeților la început; fiecare linie, inclusiv ultima, se termină cu retur de car și linie nouă; prima linie este antetul. Un câmp se pune între ghilimele când conține `;`, ghilimele sau spații la margini (ghilimelele din interior se dublează); un text care ar putea fi luat de o foaie de calcul drept formulă (începe cu `=`, `+`, `@`, tabulator, sau cu `-` neurmat de cifră) primește un apostrof în față; sfârșiturile de linie din text devin spații; un număr se scrie cu virgulă ca separator zecimal; nul se scrie gol. Sumele sunt în lei (bani împărțiți la 100, rotunjiți la bani întregi, scrise fără zerouri de completare, de exemplu „975,55”, „975,5”). Procentele sunt `rotunjire(raport × 1000) / 10` ca număr, gol când raportul e nul. Rândurile sunt cele ale paginii, seria urmărită întâi, apoi seed-ul (când se cere), toate cu sursa pe rând.

Textele de sursă: „urmărit în aplicație” (seria urmărită, cifrele numărate prin link), „seed demo (nu sunt clicuri reale)” (seed), „număr din înregistrările aplicației (date de test)” (treptele de sus ale seriei urmărite), „calculat din cifrele de mai sus” (coloana „Cum e calculat”). Șirul „fără campanie” înlocuiește o etichetă de campanie goală.

| Tabel | Antetul (în ordine) | Un rând |
|---|---|---|
| `pas-cu-pas` | „De la”, „Număr”, „La”, „Număr”, „Conversie (%)”, „Sursa cifrelor”, „Cum e calculat” | câte unul pe conversie: etichetele pașilor (mai jos), `from`, `to`, procentul, sursa (`seed` pentru toate rândurile seed; la seria urmărită, primele trei conversii „număr din înregistrările aplicației (date de test)”, ultimele trei „urmărit în aplicație”), „calculat din cifrele de mai sus” |
| `pe-clip` | „Clip”, „Piesa”, „Artist”, „Campania”, „Activ”, „Deschideri”, „Adăugări în coș”, „Comenzi”, „Valoarea comenzilor (lei)”, „Deschidere → coș (%)”, „Coș → comandă (%)”, „Sursa cifrelor” | id-ul clipului, piesa, artistul, campania sau „fără campanie”, „da”/„nu”, deschideri, coșuri, comenzi, valoarea în lei, cele două procente (calculate din numerele rândului), sursa |
| `pe-piesa` | „Piesa”, „Artist”, „Clipuri active”, apoi cele șapte coloane comune (mai jos) | eticheta, artistul, clipuri active, deschideri, coșuri, comenzi, valoarea în lei, cele două procente ale grupei, sursa |
| `pe-artist` | „Artist”, „Clipuri active”, cele șapte | ca mai sus, fără coloana artistului |
| `pe-campanie` | „Campania”, „Înscriși”, „Clipuri active”, cele șapte | eticheta sau „fără campanie”, înscriși (gol când nu se știe), clipuri active, cifrele |
| `clasament` | „Loc”, „Fan”, „Comenzi aduse”, „Valoarea comenzilor (lei)”, „Clipuri”, „Avantaj propus”, „Decizie”, „Decis de”, „Sursa cifrelor” | locul, numele, comenzile, valoarea în lei, clipurile, „da”/„nu” (propus), „acordat” / „refuzat” / „în așteptare” (fără decizie, chiar dacă fanul nu e propus), cine a decis (gol dacă nu e decizie), „urmărit în aplicație”; fără rânduri seed |

Cele șapte coloane comune: „Deschideri”, „Adăugări în coș”, „Comenzi”, „Valoarea comenzilor (lei)”, „Deschidere → coș (%)”, „Coș → comandă (%)”, „Sursa cifrelor”.

Perechile de etichete ale tabelului `pas-cu-pas`, pe conversie (`from` și `to`): `holders_joined` „Posesori de bilet” și „Înscriși într-o campanie”; `made_approved` „Clipuri făcute” și „Clipuri aprobate”; `approved_opened` „Clipuri aprobate și active” și „Clipuri deschise măcar o dată”; `open_cart` „Deschideri” și „Adăugări în coș”; `cart_order` „Adăugări în coș” și „Comenzi”; `open_order` „Deschideri” și „Comenzi”.

Cu `seed=1`, în `pe-clip` rândurile seed au sursa „seed demo (nu sunt clicuri reale)” și nu se adună cu rândurile urmărite; cu clipuri reale puțin, rândurile urmărite pot fi mai puține decât cele patru rânduri seed.

## 6. Integrări și cazuri limită

### 6.1 Integrări externe și API-uri de browser

- **Nicio integrare cu un serviciu extern.** Bucla nu apelează servicii în afara aplicației și nu are chei proprii.
- **Variabile de mediu** (nume): `SCENA_SESSION_SECRET` (cheia cu care se semnează cookie-ul `scena_attr`; fără ea cookie-ul de atribuire nu se pune și deci nu se atribuie nimic, [01](01-poarta-roluri-qr.md)); indicatorul de producție al platformei (`NODE_ENV`) hotărăște dacă cookie-urile poartă `Secure`.
- **API-uri de browser**: cookie-urile `scena_sid` și `scena_attr`; clipboard-ul (`navigator.clipboard`) pentru butonul „Copiază linkul urmărit” de la clipul de montaj; atributul `download` pentru exporturile CSV.
- **Platforma**: generator criptografic pentru coduri și pentru sesiuni noi; HMAC-SHA256 pentru semnătura atribuirii (Web Crypto, ca același cod să meargă în poartă, în rute și în teste).
- **Timpi**: nicio cerere externă, deci nu există timeout. Fereastra de numărare este de o oră, cookie-urile de o zi și de 7 zile.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Cod greșit, scris de mână, tăiat sau cu alte caractere (de exemplu „../..”) | 404 cu „Clipul nu mai e disponibil”, fără cookie-uri, fără număr |
| Cod cu forma bună dar necunoscut (de exemplu `abcdefghjk`) | la fel |
| Clipul a fost oprit sau acordul/modelul a fost retras | linkul nu mai duce nicăieri: 404, nicio deschidere numărată, nicio atribuire nouă |
| Cookie-ul `scena_sid` are o valoare fără forma de sesiune | se face o sesiune nouă (UUID) și se pune în răspuns |
| A doua vizită a aceluiași browser în aceeași oră | tot 303 către magazin, cu aceeași sesiune și atribuirea reînnoită; deschiderea nu se numără |
| Aceeași sesiune după mai mult de o oră | se numără din nou, dar în pâlnie sesiunea rămâne una (deschideri 1) |
| Vizită „limitată” (plafon pe clip pe oră sau în magazie) | tot 303 cu cookie-uri, nimic scris; coșul nu se poate atribui dacă sesiunea nu are o deschidere numărată |
| Lipsește `SCENA_SESSION_SECRET` | 303 normal, doar `scena_sid`, fără `scena_attr`; nicio atribuire |
| Cookie `scena_attr` semnat pentru alta sesiune, cu altă cheie sau fără semnătură | nu trece; coșul nu are atribuire |
| Cookie `scena_attr` bine semnat, dar sesiunea nu a deschis niciodată linkul | coșul nu primește atribuire (magazia refuză) |
| Coș deja plătit | nu mai primește atribuire |
| Al doilea link deschis pe un coș cu atribuire | prima atribuire rămâne |
| Clip oprit între coș și comandă | comanda nu preia atribuirea; pâlnia nu o numără pentru clip |
| Plata apăsată a doua oară | aceeași comandă; numărată o dată |
| Două coșuri din aceeași sesiune | pâlnia: coșuri 1; valoarea adună comenzile |
| Atribuire veche fără `session` | se numără câte una pe coș și pe comandă, dar plafonarea (BUC-24) o ține sub treapta dinainte |
| Clip aprobat înainte de Buclă | nu are link; cardul „linkuri lipsă” propune repararea |
| Un participant cere link la un clip nelegat de campania lui sau la care nu e înscris | „Nu s-a putut face linkul.” |
| Fan din afara vârfului sau necunoscut încercat la decizie | `NOT_PROPOSED` |
| A doua decizie pentru același fan | `ALREADY_DECIDED`; rămâne doar prima |
| Creator sau artist încearcă să decidă | `NOT_ENTITLED` |
| Motiv de refuz cu caractere de control sau mai lung de 300 | caracterele de control devin spații, se taie la 300 |
| Proprietar cu `ca=<post necunoscut>` | cade pe „nimeni”: pagina e doar citire |
| Organizator cu `ca` în adresă | ignorat |
| Tabel de export necunoscut (de exemplu „../etc/passwd”) | 404 „Tabelul nu există.” pentru cine are dreptul; 403 pentru cine nu |
| Nume de piesă cu `;`, ghilimele sau care începe cu `=` | câmpul se pune între ghilimele sau primește apostrof (5.10) |
| Valoare 0 | afișată „0” ca număr în lei (nu ca gol); procentele fără împărțitor sunt „nu se poate calcula încă” |
| Mai mult de 1000 de deschideri totale | deschiderile noi se opresc, pagina o spune |
| Reîncărcarea paginii în timp ce un cumpărător tocmai cumpără | cifrele se citesc din nou la fiecare vizită; nu există actualizare în direct |
| Un clip fără campanie | rând propriu în „pe campanie” cu eticheta „fără campanie” și „Înscriși” „-” |
| Două piese cu același titlu la artiști diferiți | două grupe în „pe piesă” |
| Campanie ștearsă după legare | eticheta de campanie este nulă, grupa folosește tot id-ul ca cheie |

### 6.3 Precizări

Precizările de mai jos câștigă în fața oricărui text anterior din acest document.

1. **Motivul unui refuz nu ajunge în jurnal.** Interfața spune „Motivul (rămâne în jurnal)” și așa trebuie scrisă, dar în cod motivul se păstrează în înregistrarea din `bucla_perks` (câmpul `reason`), nu în datele liniei de jurnal `bucla.perk_decided`. Jurnalul ține `fan_id`, `perk`, `approved`, `orders`, `value`. Un constructor nu trebuie să adauge motivul în jurnal ca să „împlinească” textul; dacă o echipă dorește asta, e o decizie de produs în afara acestei specificații.
2. **Rolul „marketing”** din rândul acestui modul în harta modulelor nu are acces în cod: nici pagina, nici `/c/<cod>` nu sunt în lista lui de căi. Dacă un arbitru vrea să dea acces marketingului, trebuie o schimbare în [01](01-poarta-roluri-qr.md); nu este în acest modul.
3. **Pagina `/consola/bucla` nu are suport pentru un post din alt departament**: poarta lasă calea deschisă pentru orice post, dar pagina răspunde „nu există”; exportul răspunde 403. Cele două răspunsuri diferite sunt intenționate.
4. **„Creează linkurile lipsă” ignoră `ca`.** Butonul din pagină poartă câmpul ascuns cu `ca` când proprietarul privește ca un post, dar acțiunea nu-l citește: se execută cu drepturile reale ale sesiunii (proprietarul sau organizatorul pot, un post neautorizat nu). Acordarea avantajului, în schimb, ține seama de `ca`.
5. **Mesajul de „doar citire” de lângă cardul „linkuri lipsă”** este textul clasamentului „Avantajul îl hotărăște șeful Social Media sau organizatorul.” (refolosit); nu există un text separat.
6. **Cifra „Comenzi aduse” de la seed** folosește aceeași etichetă și în rândul seed, deci în ecranul 3.1.7 apar etichete identice cu cele ale pâlniei urmărite; ele se deosebesc prin insigna „seed demo” de pe rând și prin eticheta cardului.
7. **Seria urmărită nu ține cont de „test” sau „real”** la posesorii de bilet și la înscriși: în demo sunt date de test; de aceea insigna acelor cifre este „din înregistrările aplicației”, nu „urmărit”.
8. **Ora afișată în blocul de aprobare** este în UTC (primele 16 caractere ale momentului ISO, „T” înlocuit cu spațiu), nu ora Bucureștiului.
9. **Valoarea și „cu taxa de rezervare”**: valoarea unei comenzi este `grand_total` al comenzii, adică include taxa de rezervare; o sumă „cu taxa de rezervare” înseamnă totalul comenzii, nu doar subtotalul.
10. **Seed-ul nu are fan și nu are clasament**: nu există nicio cifră seed în clasament sau în exportul „clasament”.
11. **Ordinea de scriere la aprobare**: decizia clipului se scrie înainte de link; dacă linkul nu s-ar putea face (de exemplu acord retras între timp), aprobarea rămâne, iar linkul lipsește până la „Creează linkurile lipsă”.
12. **Tabelele nu se paginează și nu se filtrează**: se arată toate rândurile.

## 7. Criterii de acceptare

Fiecare linie este un test (unitar sau de browser). Testele unitare lucrează pe datele de pornire din [04](04-start-reset.md), cu clipurile și linkurile făcute de test conform 4.7. Detaliile numerice sunt în 4.7.

### 7.1 Grupul de teste «acces»

- Dacă pagina `bucla` este cerută de proprietar, de organizator, de postul șefului Social Media sau de un post al echipei Creatori, atunci se arată; dacă este cerută de un post dintr-un alt departament, de un client, de un artist, de echipă sau fără sesiune, atunci nu se arată.
- Dacă un client sau un organizator cere `/c/abcdefghjk`, atunci poarta îl lasă să treacă; dacă o cere un artist sau echipa, atunci nu; dacă un client cere `/cx/abcdefghjk`, atunci nu trece.
- Dacă un post cere calea exactă `/consola/bucla`, atunci poarta o lasă (pagina hotărăște), dar `/consola/bucla/altceva` nu trece; dacă un client cere `/consola/bucla`, atunci nu trece; un organizator trece.

### 7.2 Grupul de teste «linkul urmărit»

- Dacă un clip este aprobat, atunci are un link propriu, o singură dată, cu cod de 10 caractere din alfabet, fără id-ul clipului; o a doua cerere întoarce același cod, iar în magazie rămâne un singur link.
- Dacă un clip nu este aprobat, atunci nu are link, cererea unui link întoarce `NOT_APPROVED` și magazia rămâne goală.
- Dacă artistul își retrage acordul, atunci linkul nu mai se rezolvă, o deschidere dă „inactiv” și nu se numără nimic, chiar dacă Studio mai arată clipul „aprobat”.
- Dacă statusurile `ciorna`, `trimis`, `aprobat`, `respins`, `programat`, `oprit` sunt testate, atunci „aprobat” pentru link înseamnă exact „descărcabil” pentru clip.
- Dacă codul este necunoscut, de forma „../../etc” sau gol, atunci nu se rezolvă.
- Dacă un participant cere link personal pentru un clip nelegat de campanie, atunci primește `NOT_IN_CAMPAIGN`; pentru un clip legat de campania lui primește un link cu `fan_id` al lui; pentru un fan necunoscut primește `NOT_IN_CAMPAIGN`; a doua cerere întoarce același cod; linkul propriu al clipului rămâne altul.

### 7.3 Grupul de teste «deschiderea»

- Dacă aceeași sesiune deschide linkul de două ori în ora respectivă, atunci prima se numără, a doua este „repetare” (inclusiv la 3 599 999 ms), în magazie e o singură înregistrare; la 3 600 001 ms se numără din nou și sunt două.
- Dacă o altă sesiune deschide același link, atunci se numără; dacă aceeași sesiune deschide alt clip, atunci se numără; în total trei.
- Dacă linkul este al unui clip neaprobat sau necunoscut, ori sesiunea nu are forma de sesiune („”, „a”, „<script>”, 200 de „x”), atunci rezultatul este „inactiv” și nu se scrie nimic, nici în jurnal.
- Dacă vin 140 de sesiuni diferite pe același clip în aceeași oră, atunci se numără exact 120.
- Dacă o vizită nu se numără (repetare), atunci jurnalul nu primește `bucla.open`; pentru una numărată primește exact o linie.

### 7.4 Grupul de teste «atribuirea»

- Dacă după o deschidere numărată se pune ceva în coș, atunci coșul primește atribuirea (cod, clip, fan nul, moment, sesiune), o păstrează după alte modificări, o dă comenzii la plasare, iar a doua plată întoarce aceeași comandă cu aceeași atribuire și nu adaugă o comandă nouă.
- Dacă un coș nu are link, atunci nici comanda lui nu are atribuire.
- Dacă un al doilea link se deschide pe un coș care are atribuire, atunci prima rămâne (a doua încercare întoarce fals).
- Dacă codul este necunoscut, nul, nedefinit sau coșul nu există, atunci nu se lipește nimic și coșul rămâne fără atribuire.
- Dacă un coș este deja plătit, atunci nu mai primește atribuire.
- Dacă clipul este oprit între coș și comandă, atunci comanda nu are atribuire și nu se numără pentru clip.
- Dacă un cod se pune în coș după oprirea clipului, atunci nu atribuie și o deschidere nouă este „inactiv”.
- Dacă sesiunea nu are o deschidere numărată a acelui clip (nici fără sesiune, nici cu sesiunea altcuiva, nici cu un text care nu e sesiune), atunci nu atribuie; după o deschidere numărată (chiar urmată de o repetare nescrisă) atribuie.

### 7.5 Grupul de teste «cifrele urmărite» (pâlnia)

- Dacă trei sesiuni deschid linkul unui clip, a patra vizită este repetare, o sesiune deschide și alt clip, iar una cumpără și alta pune în coș fără să plătească, atunci clipul arată deschideri 3, coșuri 2, comenzi 1, valoarea egală cu totalul comenzii, celălalt clip 1, 0, 0, valoare 0, iar totalurile sunt 4, 2, 1.
- Dacă o comandă sau un coș nu au link, atunci nu intră în nicio cifră de clip și totalurile rămân 0.
- Dacă plata se apasă de două ori, atunci comanda se numără o singură dată și coșul este blocat.
- Dacă două artiști au aceeași piesă, atunci „pe piesă” arată două grupe cu acel titlu; artiștii sunt doi; un clip fără campanie are grupa lui cu cheia goală; grupa campaniei arată titlul, deschiderile, clipurile active și numărul participanților; fiecare grupare se adună la aceleași totaluri ca rândurile pe clip.
- Dacă lumea are patru clipuri făcute dintre care trei aprobate, atunci „făcute” este 4, „aprobate” 3, „active” 3, „deschise” 0; „posesori” este mai mare ca 0 și cel mult numărul adreselor distincte; „înscriși” nu depășește „posesori”.
- Dacă nu există deschideri, atunci conversia „deschideri → coș” are 0, 0 și raport nul; dacă patru sesiuni deschid linkul și una cumpără, atunci `open_cart` este 4 → 1 (0,25), `cart_order` 1 → 1 (1), `open_order` 4 → 1 (0,25), `made_approved` 4 → 3, `approved_opened` 3 → 1.

### 7.6 Grupul de teste «treptele nu depășesc treapta dinainte»

- Dacă o sesiune deschide linkul din nou după o oră (a doua deschidere se numără, în magazie sunt două înregistrări) și face două coșuri și două comenzi, atunci pâlnia arată deschideri 1, coșuri 1, comenzi 1, iar valoarea adună ambele comenzi; toate ratele sunt cel mult 1.
- Dacă trei coșuri cu atribuire fără sesiune stau pe un clip cu o singură deschidere, atunci clipul arată deschideri 1, coșuri 1, comenzi 0.
- Dacă se citește seed-ul, atunci pentru fiecare rând coșurile sunt cel mult deschiderile și comenzile cel mult coșurile.

### 7.7 Grupul de teste «istoricul de demo (seed)»

- Dacă comutatorul este oprit, atunci vederea nu are partea seed.
- Dacă comutatorul este pornit, atunci seed-ul este o serie separată (origine `seed`), fiecare rând al tuturor grupărilor are origine `seed`, seria urmărită este identică cu cea fără comutator și toate rândurile ei au origine `urmarit`.
- Dacă un eveniment real are loc (o deschidere și o comandă), atunci cifrele seed rămân identice (comparație pe întreg), iar totalurile urmărite sunt aceleași cu și fără comutator (deschideri 1, comenzi 1).
- Dacă se construiește seed-ul, atunci nu se scrie nimic în `bucla_links`, `bucla_opens`, `orders`; toate id-urile de clip încep cu `seed-`; niciun clip din Studio nu începe cu `seed-`.
- Dacă se adună seed-ul, atunci deschiderile sunt cel puțin coșurile, coșurile cel puțin comenzile, iar grupările pe piesă, artist și campanie se adună la total (deschideri și valoare).

### 7.8 Grupul de teste «ruta /c/<cod>»

- Dacă se deschide un link aprobat, atunci răspunsul este 303 către `/magazin`, fără nimic în adresă; două cookie-uri (`scena_sid` de forma UUID și `scena_attr` verificabil pentru sesiunea lui), ambele `HttpOnly` și `SameSite=Lax`; în magazie e o deschidere, cu exact câmpurile `at`, `clip_id`, `code`, `fan_id`, `id`, `session`.
- Dacă același browser revine în aceeași oră, atunci tot 303 cu aceeași sesiune și atribuire reînnoită, fără deschidere nouă (rămâne una); după o oră deschiderea se numără (două).
- Dacă un browser nou vine (fără cookie) de două ori, atunci sunt două sesiuni și două deschideri.
- Dacă linkul este al unui clip neaprobat sau necunoscut (`abcdefghjk`, „x”, „../..”), atunci 404, `Content-Type` HTML, fără cookie-uri, titlul „Clipul nu mai e disponibil”; în engleză „The clip is no longer available” cu `lang="en"`; nicio deschidere scrisă.
- Dacă un clip aprobat este oprit după ce are link, atunci linkul dă 404 și nu mai numără.

### 7.9 Grupul de teste «de la link la comandă prin funcțiile magazinului»

- Dacă un vizitator trece prin ruta de deschidere, apoi pune un produs în coș cu atribuirea citită din cookie-uri, își completează e-mailul, alege plata fără rate și plătește simulat, atunci coșul are atribuirea clipului, comanda are `attribution` cu clipul și codul, iar vederea comenzii dă „via clip” cu piesa și artistul; un alt coș al aceluiași cumpărător, făcut fără cookie-uri, nu are atribuire.
- Dacă un cod semnat ajunge la magazin după ce clipul a fost oprit, atunci coșul nu primește atribuire.
- Dacă codul este făcut de mână, semnat cu altă cheie, tăiat, luat din altă sesiune, fără sesiune sau fără cheie, atunci nu trece; un cookie bine semnat pentru o sesiune care nu a deschis niciodată linkul este refuzat de magazie; fără cheie nu se pune niciun `scena_attr`.

### 7.10 Grupul de teste «linkurile clipurilor aprobate înainte de Buclă»

- Dacă două clipuri aprobate și unul în așteptare nu au linkuri, atunci „lipsă” găsește exact cele două aprobate.
- Dacă șeful Social Media (sau organizatorul) rulează acțiunea, atunci primește `created` 2, fiecare clip are link, în magazie sunt două linkuri, jurnalul are două linii `bucla.link_created` și una `bucla.links_backfilled`; a doua rulare întoarce 0, nu schimbă codurile și nu scrie în jurnal; „lipsă” este gol.
- Dacă un creator simplu încearcă, atunci eșuează și magazia rămâne goală; dacă un clip a fost oprit, atunci nu primește link (se creează doar pentru celălalt).

### 7.11 Grupul de teste «clasamentul fanilor»

- Dacă un fan aduce 3 comenzi, altul 2, altul 1, o comandă vine prin linkul propriu al clipului și una fără link, atunci clasamentul este (fan 1, 3), (fan 3, 2), (fan 2, 1), locul 1 are valoarea egală cu suma totalurilor comenzilor lui și numele din participare; comenzile fără fan nu apar.
- Dacă niciun fan nu a adus o comandă, atunci clasamentul și lista de propuneri sunt goale.
- Dacă patru fani au adus comenzi, atunci propuși sunt trei (primul fiind cel cu mai multe comenzi), clasamentul are patru rânduri, al patrulea nu e propus, magazia de avantaje este goală și nu există nicio linie `bucla.perk_decided`.

### 7.12 Grupul de teste «avantajul îl aprobă un om»

- Dacă șeful Social Media acordă avantajul unui fan propus, atunci se scrie o înregistrare cu `fan_id`, `perk` `acces_prioritar`, `status` `acordat`, `orders` (de exemplu 2), `decided_at` egal cu momentul acțiunii și `decided_by` care conține „Head of Social”; există exact o linie `bucla.perk_decided` cu `approved` adevărat și `orders` 2; propunerea dispare, iar clasamentul arată `proposed` fals și perk `acordat`.
- Dacă organizatorul acordă și proprietarul refuză cu motivul „cont suspect”, atunci ambele reușesc; refuzul are `status` `refuzat` și `reason` „cont suspect”.
- Dacă un creator, un artist sau cineva fără rol încearcă, atunci `NOT_ENTITLED`; dacă un fan din afara primilor trei sau necunoscut („oricine”), atunci `NOT_PROPOSED`; dacă se hotărăște a doua oară pentru același fan, atunci `ALREADY_DECIDED`; în magazie rămâne o singură decizie.

### 7.13 Grupul de teste «ce vede participantul din Buclă»

- Dacă un clip este legat de campanie și participantul nu și-a luat linkul, atunci vede clipul cu `link` nul și `standing` nul.
- Dacă își ia linkul, o sesiune deschide linkul și o comandă vine prin el, atunci linkul arată deschideri 1, coșuri 1, comenzi 1 și locul lui este 1, cu 1 comandă și `proposed` adevărat; alt participant nu are link și nu are loc în clasament.
- Dacă se cere o campanie la care clipul nu este legat („alta-campanie”), atunci lista de clipuri este goală.

### 7.14 Grupul de teste «blocul din casa departamentului 74»

- Dacă există un clip aprobat legat de campania pornită, unul în așteptare, o deschidere și o comandă prin link, atunci blocul arată `approved` 1, în `pending` doar clipul în așteptare, campania cu `clips` 1, `loop` cu deschideri 1, coșuri 1, comenzi 1, egal cu blocul social citit direct; la departamentul „Social și creatori” blocul există, la altul (46) este nul.
- Dacă șeful Social Media aprobă un clip din coada blocului, atunci „de aprobat” devine gol, `approved` 1 și clipul are link propriu (`fan_id` nul).

### 7.15 Grupul de teste «exportul CSV»

- Dacă se cer toate cele șase tabele, atunci fiecare are numele de fișier `scena-bucla-<tabel>.csv`, începe cu semnul de ordine a octeților, are cel puțin antet și un rând (separate prin retur de car și linie nouă); `pe-clip` e recunoscut ca tabel, „../etc/passwd” și nedefinit nu.
- Dacă seed-ul e pornit, atunci în `pe-clip` rândurile urmărite se termină cu „urmărit în aplicație”, cele seed (patru) conțin „seed demo”, nicio linie nu e în afara celor două serii, numele „Piesa; cu ghilimele "x"” apare ca „"Piesa; cu ghilimele ""x"""”; fără seed nu apare „seed demo”; `pas-cu-pas` conține „calculat din cifrele de mai sus”.
- Dacă o comandă are totalul 97555 bani, atunci în `pe-clip` apare „;975,55;”, adică valoarea în lei cu virgulă, nu în bani.

### 7.16 Scenariul de browser 11, „Bucla: de la clip la comandă”

- Dacă un vizitator cu sesiune nouă deschide linkul unui clip aprobat (luat de pe cardul clipului din Studio), atunci primește 200 după redirecționare, ajunge pe `/magazin`; dacă mai deschide o dată linkul, pune un produs în coș, scrie e-mailul, răspunde la întrebările de verificare, continuă spre plată și plătește simulat (ajunge pe `/comanda/SCN-<număr>`), atunci pe `/consola/bucla`, treptele „Deschideri”, „Adăugări în coș” și „Comenzi aduse” cresc fiecare cu exact 1 față de înainte, „Comenzi aduse” este cel mult „Adăugări în coș”, aceasta cel mult „Deschideri”, iar niciun procent din lista conversiilor nu depășește 100.
- Dacă un clip aprobat este legat de campanie, un fan se înscrie și își ia linkul („Ia-mi linkul” apare, apoi linkul `/c/<cod>` în regiunea „Clipuri oficiale, cu linkul tău”), un cumpărător intră prin acel link și plătește, atunci în clasamentul „Fanii care au adus comenzi” rândul fanului conține „propus, așteaptă un om”, șeful (sesiunea de proprietar) apasă „Acordă avantajul”, iar rândul conține apoi „acordat”, fără butonul „Acordă avantajul”.

### 7.17 Scenariul de browser 13, resetarea

- Dacă s-a făcut „Pornește de la zero”, atunci pagina `/consola/bucla` arată „Încă nu s-a deschis niciun link.” (și Studio arată „Niciun clip aprobat încă”).

## 8. Prompt de construcție

> Construiește modulul 33, „Bucla: de la clip la comandă”, al aplicației Cue Drop, de la zero, fără cod preexistent. Module deja existente pe care le folosești: 01 (poarta și rolurile), 02 (magazia de date, jurnalul, contoarele), 03 (cadrul, limba RO/EN, componentele comune), 04 (datele demo și resetarea), 24 (magazinul, coșul, plata simulată, comenzile), 29 (Studio: clipuri, aprobare, acordul artistului, rolurile Studio), 32 (campanii și participanți), iar, dacă există, 13 (casa departamentului 74) și 31 (cardul clipului de montaj). Respectă fișierele de bază ../02-stack-si-conventii.md, ../03-design.md, ../04-date.md, ../05-roluri-si-acces.md și ../06-integrari.md. Nu scrie nimic care citește adresa vizitatorului, nu folosi urmăritori de la terți.
>
> Pași, în ordine:
> 1. **Date (secțiunea 4)**: colecțiile `bucla_links` (4.1), `bucla_opens` (4.2), `bucla_perks` (4.3), contorul `bucla_open_seq`, câmpul `attribution` pe `carts` și `orders` (4.4), cele patru tipuri de jurnal (4.8). Adaugă grupul „bucla” la resetare (BUC-44).
> 2. **Linkul urmărit (5.1 BUC-01 la BUC-07, 5.2)**: „contează” (BUC-02), cod aleator de 10 caractere din alfabetul de 31 (BUC-04), link propriu făcut la aprobare, link personal cu verificările din BUC-05, „Creează linkurile lipsă” (BUC-07).
> 3. **Numărarea și ruta `/c/<cod>` (BUC-08 la BUC-16, 5.3)**: sesiunea din cookie `scena_sid`, o deschidere pe sesiune, clip și oră, plafoanele 120 și 1000, 303 către `/magazin`, cookie `scena_attr` semnat, pagina 404 din 3.2.
> 4. **Atribuirea (BUC-17 la BUC-22, 5.4)**: citirea cookie-urilor, atribuirea coșului la primul produs, preluarea pe comandă numai cât clipul contează; leagă-o de acțiunea „Adaugă în coș” și de plasarea comenzii din modulul 24.
> 5. **Pâlnia (BUC-23 la BUC-33, 5.5, 5.6)**: mulțimi de sesiuni, plafonarea treptelor, rânduri pe clip, grupări, conversii, seed separat (4.7).
> 6. **Clasamentul și decizia (BUC-34 la BUC-38, 5.7)**: ordinea, propunerea celor trei, decizia unui om cu verificările în ordinea BUC-37.
> 7. **Ecranul `/consola/bucla` (secțiunea 3.1)**: antet, notă de plafon, card „linkuri lipsă”, pâlnie cu cele patru cifre și pliantul de sus, conversii, tabelele, comutatorul seed, clasamentul cu dialogul de refuz, descărcările CSV; toate textele RO și EN din secțiunea 3, toate `data-testid` din 3.1.
> 8. **Fragmentele pe alte ecrane (3.3 la 3.6)**: rândul cu linkul pe cardul clipului, secțiunea participantului cu „Ia-mi linkul” (5.8), rândul „via clip” pe pagina comenzii, blocul din casa departamentului 74 (BUC-47).
> 9. **Exportul CSV (3.7, 5.10)**: ruta, cele șase tabele, formatul, sursa pe fiecare rând.
> 10. **Acces (secțiunea 2, BUC-41, BUC-42)**: căile prin poartă, regula paginii, 403 pentru export.
>
> Reguli nenegociabile: nicio cifră modelată; seed-ul este o serie separată care nu se scrie în magazie și nu se adună cu cea urmărită; fiecare cifră își spune sursa; o vizită nenumărată nu scrie nimic; un link nu există decât pentru un clip aprobat de un om și moare când clipul nu mai contează; nimic nu se acordă singur; fără em dash în texte; diacritice cu virgulă (ș, ț). Dacă ceva pare nespecificat, caută în 6.3 (precizările câștigă în fața secțiunilor anterioare).
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.7; ești gata când toate trec.

## 9. Prioritate la demo

**Important.** Bucla este ceea ce arată, într-o singură privire, că munca de conținut vinde: un clip aprobat primește un link, un cumpărător intră prin el, comanda se numără pentru clip, iar un fan din vârf primește (prin mâna unui om) un avantaj. Nu este obligatorie pentru ca magazinul sau Studio să meargă (nici unul nu depinde de ea ca să funcționeze), dar fără ea povestea „de la clip la comandă” rămâne fără dovadă. Depinde de magazin ([24](24-magazin-cos-plata.md)) și de Studio ([29](29-studio-artisti.md)), iar partea cu clasamentul de campania din [32](32-campanii-clipuri.md).

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Linkul făcut la aprobare (BUC-01 la BUC-04), ruta `/c/<cod>` cu numărarea pe sesiune și oră, cookie-urile, atribuirea coșului și a comenzii (BUC-18 la BUC-22), pagina `/consola/bucla` doar cu pâlnia de patru cifre, conversiile și tabelul „pe clip”; fără seed, fără clasament, fără export, fără blocuri pe alte ecrane | 3 până la 4 |
| Bun | Tot ce e la Minim, plus: plafoanele (120 și 1000), pagina de refuz RO/EN, grupările pe piesă, artist, campanie, treptele de sus cu pliantul, seed-ul în spatele comutatorului, linkul personal al participantului cu secțiunea lui, clasamentul cu propunerea primilor trei și decizia unui om, rândul „via clip”, rândul cu linkul pe cardul clipului din Studio, „Creează linkurile lipsă” | 6 până la 8 |
| Complet | Tot ce e la Bun, plus: cele șase exporturi CSV cu sursa pe rând, blocul din casa departamentului 74, butonul „Copiază linkul urmărit” din Jackpot, grupul de resetare, nota de plafon, `ca` pentru proprietar, cele două scenarii de browser și toate testele din secțiunea 7 | 10 până la 12 |
