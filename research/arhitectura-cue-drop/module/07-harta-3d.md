# Modulul 07: Harta 3D

Prioritate la demo: **bonus**. Depinde de: [06 Structura și deciziile](06-structura-decizii.md) (punctele de lucru, zonele, aleile, dispunerea terenului și harta plată de rezervă), [08 Event Control](08-event-control.md) (vederea de control, cursorul de timp, ceasul simulat, bara de comenzi a hărții). Folosește și: [10 QM](10-qm.md) (markerii și conul camerelor simulate, comanda „trimite oameni”), [12 Oameni](12-oameni.md) (posturile și oamenii de tură), [21 Siguranța publicului](21-siguranta-publicului.md) (evacuarea, traseele ei, progresul ei), [25 Biletul meu și locația](25-bilet-locatie.md) (celulele heatmap-ului de locație), [34 Telecomanda](34-telecomanda.md) (zborul la un loc de pe telefon), [37 Regie și scenarii](37-regie-scenarii.md) (ceasul simulat pe care se bazează lumina).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact (cu varianta în engleză alături, unde dicționarul are una). Numerele (mărimi, culori, durate) sunt cele din aplicația demo și se copiază exact: sunt singura sursă, fiindcă harta se judecă și cu ochiul. Unitatea „unitate de lume” este unitatea scenei 3D; „unitate de dispunere” este unitatea pătratului 0 la 100 al terenului (vezi regula H3D-01). Culorile sunt scrise ca valori hexazecimale, în ghilimele sau după un `#`. Numele cu litere mici, cu liniuță jos sau cu liniuță (de exemplu `control-map`, `scena_map`) sunt denumiri pe care le alegem noi: valori `data-testid`, nume de date sau chei de stocare, nu cod. Acest modul descrie o scenă desenată: aspectul se verifică cu ochiul, iar regulile și numerele se verifică prin teste, vezi secțiunea 7.

## 1. Scop

Harta 3D este scena tridimensională a terenului festivalului, încorporată în Event Control (ruta `/control`). Ea nu are o rută proprie. Primește exact aceleași date ca harta plată (punctele de lucru, oamenii de tură, zonele, gardurile, aleile) plus, în Event Control, vederea de control a momentului arătat de cursorul de timp, și le desenează ca o scenă de lut luminată de ora ceasului simulat. Ce face:

1. **Desenează terenul**: iarbă, alei de nisip, patru cadrane tentate, garduri, copaci, palmieri, ghirlande de lumini, iar în jurul terenului marea, plaja, calea ferată cu tren, drumul cu mașini, parcările, stația, camping, parcuri de distracții, spital de campanie, zone VIP. Totul e construit din forme proprii, fără imagini sau modele pe disc (secțiunile 5.3 și 5.12).
2. **Desenează fiecare loc după tipul lui**: scenă (punte, perete LED, ferme, difuzoare, fascicule de lumină), poartă (arc cu culoare de scanare), bar (pavilion cu acoperiș piramidal), stand (cabină cu copertină dungată), bloc sanitar, magazin, punct info, clădirea de comandă, sector (inel luminos), orice alt tip necunoscut (marcaj simplu). Secțiunea 5.3.
3. **Desenează oamenii de tură** ca mici capsule colorate pe departamente, care se aprind sau se estompează după departamentul ales, și care **merg pe aleile terenului** când Event Control îi trimite în alt loc (secțiunea 5.8).
4. **Desenează mulțimea ca simulare**: până la 25 000 de siluete instanțiate (publicul din fața scenelor, cozile de la porți, fluxurile de pe alei, oamenii care se plimbă), calculate din numerele din Event Control și din program, nu decor (secțiunea 5.9).
5. **Arată starea operațională a momentului**: culoarea sectoarelor după cât de pline sunt, inele și semnul „!” la problemele deschise, inele de anunț, scene mai liniștite când un volum e redus, trasee de evacuare cu săgeți, markeri și con de cameră simulată, heatmap de locație, inele care pulsează la evenimentele live (secțiunea 5.10).
6. **Are o cameră proprie** care zboară la locul ales, încadrează o zonă, face un tur cinematic, urmărește oamenii trimiși, se mută cu săgețile și se apropie cu rotița, cu limite stricte (secțiunea 5.5).
7. **Are un înlocuitor**: harta plată. Harta 3D nu pornește fără WebGL, la eroare de canvas, la context grafic pierdut, la preferința „mai puțină mișcare” (decât la cerere) sau când omul a ales harta plată (secțiunea 5.2). Harta plată arată aceleași date, aceleași mersuri și aceeași mulțime, ca puncte moi.
8. **Rămâne sincronă** cu cursorul de timp și cu harta plată: același moment dă aceeași poziție, aceeași mulțime și aceeași lumină (secțiunea 5.11).
9. **Se adaptează** la calculatorul pe care rulează: trepte de calitate (Auto, Înaltă, Economică), un guvernator care coboară treptele când cadrul e lent, pornire directă pe treapta cea mai joasă la randare software, desenarea numai la cerere când nu se animă (secțiunea 5.6).

### Non-scopuri

- Harta 3D **nu scrie nimic**: nu apelează acțiuni de server, nu atinge magazia de date și nu emite evenimente de jurnal. Citește, desenează și cheamă înapoi pagina (deschide un loc, o persoană, vederea de ansamblu). Un test pe sursă cere acest lucru (secțiunea 7, „Grupul de teste «harta pe tot ecranul și tastele»”).
- Nu are modele 3D, texturi sau fișiere de imagine încărcate de pe disc. Tot ce se vede se construiește în cod la pornire (texturile se pictează pe un canvas, geometriile sunt forme simple).
- Nu arată poziții reale ale oamenilor din public. Siluetele sunt o estimare desenată din numere agregate; legenda o spune cu litere (secțiunea 3.1.9). Singurele poziții reale sunt ale oamenilor de tură (posturile) și, la cerere, celulele heatmap-ului de locație.
- Nu arată imaginea de la camere (nu există imagine; camerele sunt simulate) și nu urmărește persoane. Markerii și conul arată doar unde stă și încotro privește o cameră simulată.
- Nu decide ce se deschide: un clic pe un loc, pe o zonă sau pe un om doar anunță pagina, iar pagina (modulul 08) deschide panoul. Excepție: în varianta simplă fără pagină-gazdă, harta cheamă direct adresele de la secțiunea 5.7.
- Nu se redă în timp ce fila e ascunsă (bucla de desenare se oprește) și nu cere nicio permisiune a browserului.
- Nu cere fișiere de sunet și nu produce sunet.
- Nu definește zonele, dispunerea sau aleile: le primește de la modulul 06 (secțiunea 4.4 le reia ca date demo, fiindcă scena depinde de ele).
- Aspectul exact al ecranului în Figma nu este definit aici dincolo de cadrele legate la secțiunea 3; numerele din secțiunea 5 sunt cele din aplicație și au întâietate pentru culori și mărimi.

## 2. Cine îl folosește

Harta 3D este o componentă, nu o pagină: o văd cei care pot deschide Event Control. Acces și limite: [../05-roluri-si-acces.md](../05-roluri-si-acces.md).

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Proprietar | `/control` | Harta 3D completă, toate comenzile (săgeți, zoom, ecran complet, tur, calitate, legendă), heatmap-ul de locație | Niciuna din partea hărții |
| Organizator | `/control` | Ca proprietarul; vederea e tăiată la domeniul lui (modulul 08) | Heatmap-ul de locație doar pentru organizator și proprietar |
| Post (om de tură cu sesiune legată de un post) | `/control` cu vederea tăiată la domeniul postului | Harta cu numerele și mulțimea din domeniul lui; aceleași comenzi de cameră | Fără heatmap de locație, fără comutatorul „Heatmap locație” în setări |
| Artist, client, echipă fără post, vizitator | Fără acces la `/control` | Nu văd harta 3D | Orice cerere către `/control` urmează regulile modulului 01; harta nu are nicio cale proprie |
| Ecranul de scenă (laptopul pe care îl conduce telefonul) | `/control` deschis pe laptop | Harta 3D mare; telefonul îi cere să zboare la un loc sau să revină la vedere de ansamblu | Comenzile de la telefon sunt aceleași mutări ca butoanele hărții (secțiunea 5.5.9) |

Harta nu verifică ea însăși drepturile: primește vederea deja tăiată de modulul 08 și o desenează. Un om dintr-un domeniu mai mic vede mai puține numere, deci mai puține siluete, fără niciun mesaj special.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (1), capturate din aplicația de referință:

- [/control [hartă plată] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=152-2) · 1440x900 · pagina 01 Event Control (Acum)
<!-- figma-end -->

Harta 3D nu are o rută proprie. Apare în trei locuri: (1) în Event Control, pe `/control` (varianta completă, cu toate comenzile; cadrul de la 3.1), (2) ca înlocuitor plat în același cadru când 3D nu poate rula (3.2), (3) ca învelitoare simplă pentru o pagină care vrea harta terenului fără Event Control (3.3). Adresele pe care le citește sau le cheamă: `/control?zona=<zonă>&loc=<loc>&ecran=complet` (nivelul hărții și ecranul complet, ținute în adresă; vezi modulul 08), `/consola?punct=<id>` și `/consola/post/<id>` pentru varianta simplă.

### 3.1 Harta în Event Control (`/control`)

Scop: harta mare a festivalului, pe toată lățimea cadrului ei, cu comenzile ei. Cadrul și antetul cardului hărții (titlul „Harta festivalului” / „Festival map”, subtitlul „Sectoare: {n}” / „Sectors: {n}”, migaja zonei) aparțin modulului 08; aici sunt descrise cadrul hărții și tot ce stă în el.

#### 3.1.1 Cadrul hărții (`control-map`)

Un element care umple complet cadrul cardului (poziție absolută, margine la margine). Atribute: `data-testid="control-map"`, `data-mode` cu valoarea `3d` sau `flat` (modul efectiv), `data-full` cu `true` sau `false` (ecran complet), rol „group”, `tabindex` 0 (poate primi focus), `aria-label` „Harta festivalului. Săgețile sau W A S D o mută, plus și minus apropie sau depărtează, F o pune pe tot ecranul.” (EN „The festival map. The arrows or W A S D move it, plus and minus zoom, F makes it full screen.”) și `aria-keyshortcuts` cu „ArrowUp ArrowDown ArrowLeft ArrowRight W A S D + - F”. Cât timp harta are focusul (sau este pe tot ecranul), rotița simplă și tastele ei sunt ale hărții; altfel rotița derulează pagina (regula H3D-19). Un clic cu mouse-ul pe fundul cadrului (nu pe un buton, link, câmp sau element focusabil) îi dă focusul.

Stări ale cadrului: la prima desenare (server și primul cadru în browser) modul este `flat` până când browserul a fost întrebat de WebGL; apoi trece la `3d` dacă se poate (regula H3D-23). Un test de browser așteaptă până la 45 s ca `data-mode` să devină `3d` și, dacă rămâne `flat`, sare peste verificările 3D.

#### 3.1.2 Comutatorul hărții (în antetul cardului)

Un comutator cu două opțiuni, afișat în antetul cardului hărții prin portal (doar când pagina dă un loc pentru el, adică nu în ecran complet), grup cu eticheta „Felul hărții” / „Map type”:

| Opțiune | Text RO | Text EN | `data-testid` | Titlu | Acțiune |
|---|---|---|---|---|---|
| 1 | „Festival” | „Festival” | `map-mode-3d` | „Hartă 3D” / „3D map” | Pornește 3D, dacă browserul poate (altfel are `aria-disabled` și nu face nimic) |
| 2 | „Hartă plată” | „Flat map” | `map-mode-flat` | (fără) | Trece pe harta plată și ține alegerea |

Valoarea selectată este `3d` când modul efectiv e 3D, altfel `plat`. Un clic pe „Hartă plată” cât timp modul e 3D salvează alegerea `plat`. Un clic pe „Festival” cât timp modul e plat salvează alegerea `3d`, **numai** dacă butonul de pornire este oferit (regula H3D-23: nu e oferit fără WebGL și nici după o eroare de canvas).

#### 3.1.3 Pânza 3D

Pânza (canvas) umple cadrul. Atribute: `role="img"`, `aria-label` „Harta 3D a terenului festivalului” (doar RO; eticheta nu are variantă EN în aplicație). Cursorul: „grab” în repaus, „pointer” cât timp un loc sau o persoană este sub cursor (regula H3D-11). În scenă, de sus în jos și de la stânga la dreapta, ca ierarhie de adâncime: cerul (cupolă cu gradient, stele noaptea), terenul, decorul din jur, locurile, oamenii, mulțimea, straturile operaționale, etichetele (ultimele, mereu deasupra). Compoziția exactă la secțiunile 5.3 și 5.12.

Etichete în scenă (sprite-uri care se întorc spre cameră și au aceeași mărime pe ecran la orice distanță, regula H3D-10):

- Textul etichetei unui loc este numele lui afișat (de exemplu „Beach, Please! Stage”, „Intrarea de nord-vest”, „Bar 2”).
- O **insignă rotundă** la capătul din dreapta arată numărul de semnale și sarcini deschise ale locului (`total`); este roșie-roz „#ff747d” când locul are cel puțin un semnal, altfel albastru „#00b8eb”; cifra e „#04202b”; peste 99 cifra se micșorează.
- Un punct colorat înaintea textului: culoarea scenei pentru scene, „#00b8eb” pentru restul.
- La o scenă, o a doua linie sub nume: „acum: <artist>” sau „urmează HH:MM · <artist>” sau „program nepublicat” sau „fără program azi” sau „program încheiat azi” (EN: „now: <artist>”, „next HH:MM · <artist>”, „line-up over for today”, „no line-up today”; „program nepublicat” are în EN varianta din glosarul modulului 08). Linia vine din programul vederii de control; fără vedere de control (varianta simplă) scenele nu au a doua linie.

Pe un loc: la hover apare eticheta lui mărită cu o zecime; la clic zboară camera la el (5.5.3).

#### 3.1.4 Eticheta de hover (jos-stânga, deasupra pânzei)

Un element cu rol „status”, jos la stânga cu margine de 12 px, lățime maximă 85% din cadru, fără interacțiune cu mouse-ul. Conținut:

- Peste un **loc**: „<nume afișat>” urmat, dacă locul nu e clădirea de comandă, de „ · {n} de tură acum” (EN „ · {n} on shift now”) și, dacă `total` este mai mare ca 0, de „ · {n} de rezolvat” (EN „ · {n} to resolve”). Exemplu: „Intrarea de nord-vest · 3 de tură acum · 2 de rezolvat”.
- Peste o **zonă** fără loc propriu: „<nume zonă> · <tip zonă>” (de exemplu „Camping · Camping”).
- Peste o **persoană**: „<nume titular>, <titlu post> (<nume departament>)”.
- Peste nimic: elementul nu există.

#### 3.1.5 Busola și scara (sus-dreapta)

Element `map-compass`, `aria-hidden`, sus la dreapta cu margine de 12 px, fără interacțiune. Conține un cerc de 28 px cu un ac care se rotește cu camera (spre nordul dispunerii) și litera „N”, și o bară de scară cu eticheta „≈ {m} m”. Bara se actualizează de cel mult 8 ori pe secundă, direct pe elemente (nu prin stare). Scara: o unitate de lume = 3,8 m (orientativ: pătratul de 120 de unități are cam 458 m, adică cam 21 ha). Lungimile frumoase: 10, 20, 50, 100, 200, 500 m; se alege cea mai mare care încape în 110 px; lățimea barei este lungimea împărțită la metri pe pixel, cel puțin 14 px. Ac: unghiul de rotație este minus direcția camerei, în grade.

#### 3.1.6 Rândul de comenzi (jos, `map-controls`)

Un rând de butoane jos în cadru, la 0,75 rem de marginea de jos și de cea din dreapta (aliniat la dreapta, cu spațiu de 8 px între butoane; se rupe pe mai multe rânduri pe ecrane înguste), care se întinde spre stânga până la 12 px de marginea cadrului, sau până la „lățimea panoului din stânga + 12 px” cât timp un panou de loc sau de zonă acoperă partea stângă. Nu captează clicurile pe spațiul dintre butoane. De la stânga la dreapta:

1. **Padul cu săgeți** (`map-pad`, grup cu eticheta „Deplasare pe hartă” / „Move the map”), doar când rândul are cel puțin 620 px lățime; patru butoane în ordinea stânga, sus, jos, dreapta, cu glifele ← ↑ ↓ →; etichete: „Mută harta spre stânga” / „Move the map left”, „Mută harta în sus” / „Move the map up”, „Mută harta în jos” / „Move the map down”, „Mută harta spre dreapta” / „Move the map right”; fiecare are `data-dir` cu `left`, `up`, `down`, `right`. Cât timp butonul e apăsat (cu pointerul capturat), direcția e ținută; o activare de la tastatură (Enter sau Spațiu) ține direcția 220 ms.
2. **Perechea de zoom** (grup cu eticheta „Zoom”): „+” cu eticheta „Apropie” / „Zoom in” și titlul „Apropie (tasta +; rotița, când harta e activă)” / „Zoom in (key +; the wheel, while the map is active)”; „−” (semnul minus) cu eticheta „Depărtează” / „Zoom out” și titlul „Depărtează (tasta -; rotița, când harta e activă)” / „Zoom out (key -; the wheel, while the map is active)”.
3. **Ecran complet** (`map-full`, doar când pagina dă butonul): „Ecran complet” / „Full screen”, iar în ecran complet „Ieși din ecran complet” / „Exit full screen”; `aria-pressed` urmărește starea; titlul „Harta pe tot ecranul (tasta F; Esc iese)” / „The map on the whole screen (key F; Esc leaves it)”.
4. **Vedere de ansamblu**: „Vedere de ansamblu” / „Overview”. Cheamă camera la vederea de ansamblu și anunță pagina (urcă la nivelul festivalului).
5. **„…”** (`more-controls`, `aria-haspopup="dialog"`, `aria-expanded`): deschide „Setări hartă”. Eticheta/titlul „Setări hartă” / „Map settings”.

Toate butoanele sunt de mărime mică, cu fundal de sticlă. Atunci când nu există 3D, aceleași butoane merg pe harta plată (secțiunea 3.2).

#### 3.1.7 Panoul „Setări hartă” (`map-settings`)

Dialog (rol „dialog”, eticheta „Setări hartă” / „Map settings”) deasupra rândului de comenzi, aliniat la dreapta lui, lățime cel mult 19 rem și 80% din viewport. Titlu „Setări hartă”. Se închide cu Escape (care nu face nimic altceva: nici nu închide legenda, nici nu urcă nivelul) și cu clic în afara lui. Grupuri, de sus în jos:

- **„Vedere”** / „View” (apare doar dacă 3D e activ sau dacă butonul de pornire 3D e oferit): 
  - în 3D: „Tur cinematic” / „Cinematic tour” (`tour-button`, `aria-pressed`); când turul merge, textul devine „Oprește turul” / „Stop the tour”; un clic închide panoul și pornește sau oprește turul;
  - în 3D, doar când nu există loc pentru comutator în antet (ecran complet): „Hartă plată” / „Flat map”;
  - în plat, când e oferit 3D: „Pornește harta 3D” / „Start the 3D map” dacă motivul e preferința de mișcare redusă, altfel „Hartă 3D” / „3D map”.
- **„Calitate”** / „Quality” (doar în 3D): trei butoane segmentate „Auto”, „Înaltă” / „High”, „Economică” / „Eco”, cu `aria-pressed`; sub ele nota „Auto alege după cât de repede desenează calculatorul.” / „Auto picks by how fast this computer draws.”
- **„Straturi”** / „Layers”: comutatorul „Heatmap locație” / „Location heatmap” (`heat-toggle`, doar pentru sesiuni care pot vedea locația; implicit oprit) și, când e pornit, sub el un rând `heat-coverage` cu „Acoperire: {pct}% din cei din incintă au locația pornită, adică {n} oameni ({sursă}). Celulele arată doar acești oameni.” (EN „Coverage: {pct}% of the people inside have location on, that is {n} people ({source}). The cells show only those people.”), sau „Acoperire: nu au sosit date de locație, stratul rămâne gol.” / „Coverage: no location data has arrived, the layer stays empty.” când nu sunt date, sau „Acoperirea se încarcă.” / „Coverage is loading.” cât se încarcă; `{sursă}` este „simulat” / „simulated” sau „live”. Apoi comutatorul „Legendă” / „Legend” (`legend-toggle`).

#### 3.1.8 Eticheta „Urmăresc” (`follow-chip`)

Peste hartă, cât timp camera merge cu oamenii trimiși (doar în 3D): un element cu rol „status” în formă de pastilă (lățime cel mult 16 rem), `data-to` cu id-ul locului țintă, la 3,5 rem de marginea de sus, la stânga la 12 px (sau lățimea panoului + 12 px), conținând un punct, textul și butonul „Oprește” / „Stop” (`follow-stop`). Text: pentru un om „Urmăresc un om spre {loc}” / „Following one person to {place}”; pentru mai mulți „Urmăresc {n} oameni spre {loc}” / „Following {n} people to {place}”; apoi „ · ajung în {s} s” / „ · arriving in {s} s” cât timp au de mers, sau „ · au ajuns” / „ · arrived” când au ajuns; apoi, dacă datele sunt simulate (în demo mereu), „ · simulat” / „ · simulated”. Numărătoarea se reîmprospătează o dată pe secundă. „Oprește” oprește urmărirea acelui grup (un grup nou e urmărit din nou).

#### 3.1.9 Legenda (`map-legend`)

Cartuș (rol „region”, eticheta „Legenda hărții” / „Map legend”), lățime cel mult 20 rem, la stânga în cadru (la 12 px sau lățimea panoului + 12) și la 4 rem de marginea de sus, cu butonul de închidere (iconiță „x” de 12 px, eticheta „Închide legenda” / „Close the legend”). Se deschide din comutatorul „Legendă” din setări. Conținut (de sus în jos):

1. Titlu „Legendă” / „Legend”.
2. Lista pe două coloane cu câte o formă mică (26×22 px, contur albastru) și numele fiecărui tip de loc prezent pe hartă, în ordinea: „Scenă”, „Sector”, „Poartă”, „Bar”, „Stand”, „Bloc sanitar”, „Magazin”, „Punct info”, „Clădirea de comandă” (EN: „Stage”, „Sector”, „Gate”, „Bar”, „Stand”, „Sanitary block”, „Shop”, „Info point”, „Command building”). Formele: scenă = dreptunghi cu două picioare și o linie de podea; sector = cerc punctat cu un punct în mijloc; poartă = arc; bar = casă mică; stand = copertină cu trei dungi; bloc sanitar = dreptunghi cu o linie; magazin = cutie cu acoperiș lat; punct info = stâlp cu elipsă; comandă = dreptunghi cu antenă. În varianta cu straturi, doar tipurile prezente pe hartă. O linie pe două coloane: „Un om de tură acum: vestă albastră pentru departamentul ales, gri în rest” / „A person on shift now: blue vest for the chosen department, grey for the rest” (formă: capsulă mică; în varianta cu straturi apare numai dacă există oameni aprinși).
3. Sub listă, dacă există tipuri afișate: „Cifra de pe etichetă: semnale și sarcini deschise.” / „The number on a label: open signals and tasks.”
4. Rândul mulțimii (`legend-crowd`): cu mulțime desenată, „Mulțimea: 1 siluetă ≈ {per} ({n} siluete acum). Cu vestă: oameni de tură.” / „The crowd: 1 figure ≈ {per} ({n} figures now). With a vest: people on shift.”, unde `{per}` este „1 persoană” / „1 person” când un om e o siluetă, altfel „{n} persoane” / „{n} people”, iar `{n}` este numărul de siluete cu separator de mii după limbă (ro-RO sau en-GB); fără mulțime, „Mulțimea apare cu numerele din Event Control.” / „The crowd appears with the numbers from Event Control.” (în varianta cu straturi rândul apare doar dacă există mulțime).
5. Secțiunea `legend-layers` (doar în varianta cu straturi, deasupra o linie): titlul „Pe hartă acum” / „On the map now” și lista: „Culoarea unui sector: cât de plin e ({sursă}).” / „The colour of a sector: how full it is ({source}).” cu `{sursă}` „date simulate” / „date live” / „date live, în parte estimate” (EN „simulated data”, „live data”, „live data, partly estimated”); când e mulțime: „Siluetele sunt o estimare desenată din cifrele sectoarelor, nu poziții reale.” / „The figures are an estimate drawn from the sector numbers, not real positions.”; când heatmap-ul e pornit (`legend-heat`): „Heatmap locație: observat doar la {pct}% din cei din incintă ({sursă}). Ceilalți oameni nu apar în celule.” / „Location heatmap: observed for only {pct}% of the people inside ({source}). The other people do not appear in the cells.” sau, fără date, „Heatmap locație: fără date de locație acum.” / „Location heatmap: no location data right now.”; când sunt probleme deschise: „Inel colorat pe un loc: o problemă deschisă acolo.” / „A coloured ring on a place: an open issue there.”; când oameni merg: „Linie cu oameni pe alei: cei trimiși, pe drum.” / „A line with people on the alleys: the ones sent, on their way.”; când camerele sunt pornite: „Con pe hartă: câmpul unei camere simulate.” / „A cone on the map: the field of a simulated camera.”; când e o evacuare: „Trasee marcate: căile de evacuare spre ieșiri.” / „Marked routes: the evacuation paths to the exits.” Fiecare rând apare **numai** dacă stratul respectiv este pe hartă acum.

Legenda fără straturi (varianta simplă, 3.3) listează toate cele nouă tipuri, linia cu omul și linia mulțimii. Textele nu au linii lungi de pauză. În harta plată, legenda se desenează fără lista de tipuri (nu are forme 3D de explicat), dar cu straturile.

Când legenda e deschisă, listele aflate peste hartă în pagina-gazdă își fac loc (pagina ține minte starea legendei, modulul 08).

#### 3.1.10 Anunțuri pe hartă plată

Doar în modul plat și doar când nu e deschis un panou pe dreapta și nu e legendă: un element `map-notice` (rol „status”, lățime cel mult 20 rem și 38% din cadru, în interiorul cadrului, sus-dreapta la 3,5 rem de marginea de sus, deci sub busolă și sub migaja paginii și terminându-se deasupra rândului de comenzi; pe telefon ia toată lățimea, cu 0,75 rem de margine), cu textul „Acest browser nu poate desena harta 3D, așa că arăt harta plată.” / „This browser cannot draw the 3D map, so the flat map is shown.” (motiv: fără WebGL) sau „Ai cerut mai puțină mișcare, așa că arăt harta plată.” / „You asked for less motion, so the flat map is shown.” (motiv: mișcare redusă). Pentru eroare de canvas harta plată apare cu mesajul „Harta 3D nu a putut porni, așa că arăt harta plată.” doar în varianta simplă (3.3); în Event Control nu există mesaj pentru eroare de canvas, doar comutatorul rămâne în „Hartă plată” fără oferta 3D.

#### 3.1.11 Etichetele cameră simulată și context pierdut

- **Eticheta camerei** (`camera-tag-map`): când QM vorbește despre o cameră (cameră activă), un element „status” sus-stânga, la 3,5 rem de marginea de sus (și la 12 px de stânga sau lățimea panoului + 12), cu textul „cameră simulată · C-NN” / „simulated camera · C-NN”. Dispare când răspunsul următor nu mai e despre o cameră.
- **Context pierdut**: pe canvas, sus la mijloc, cu rol „status”: „Imaginea s-a întrerupt, o refac. Dacă nu revine, trec pe harta plată.” / „The picture was interrupted, I am rebuilding it. If it does not come back, I switch to the flat map.” (secțiunea 5.2.2).

#### 3.1.12 Stările hărții (rezumat)

| Stare | Ce se vede |
|---|---|
| Gol (fără locuri) | Terenul și decorul se desenează; nicio etichetă, niciun om, nicio mulțime; nicio problemă |
| Încărcare (lanțul 3D se descarcă) | Harta plată, desenată de server, ține locul scenei; apoi scena apare în locul ei |
| Eroare de canvas | Se trece pe harta plată (modul `flat`, motiv eroare de canvas); comutatorul nu mai oferă 3D până la reîncărcarea paginii |
| Context grafic pierdut | Mesajul de la 3.1.11; după 4 s fără revenire, ca la eroare de canvas |
| Telefon (<768 px) | Cadrul păstrează aceleași comenzi; padul cu săgeți dispare sub 620 px lățime a rândului (regula de la 3.1.6); gesturile: un deget mută, două degete apropie/rotesc, vezi 5.5.8 |
| Fără drept | Harta nu are o rută proprie: lipsa dreptului se tratează la `/control` (modulul 01); harta nu apare |
| Fără date de control (varianta simplă) | Nu există mulțime, tente, inele, mers; apar doar locurile, oamenii de tură și decorul |
| Mișcare redusă cerută | Harta plată cu oferta „Pornește harta 3D”; dacă omul acceptă, 3D fără animații (secțiunea 5.2.3) |
| Filă ascunsă | Bucla de desenare se oprește; la revenire reia fără salt (5.6.5) |

### 3.2 Harta plată de rezervă (ce partajează cu 3D)

Harta plată (descrisă în [06 Structura și deciziile](06-structura-decizii.md)) ține locul scenei 3D. În cadrul `control-map` apare în `flat-surface` (un element care ia gesturile: tragere, ciupire, rotiță, taste) și are modul `flat`. Aici sunt doar regulile pe care le partajează cu 3D:

- **Aceleași date**: aceleași puncte de lucru, aceiași oameni, aceleași zone, aceleași garduri, aceleași numere de control; aceleași adrese și panouri.
- **Aceeași mulțime, ca puncte moi**: până la 1 200 de puncte, calculate din același plan de mulțime (5.9) cu plafonul de 3 000 de siluete (nu 25 000), fiecare punct ținând greutatea siluetelor omise; desenate doar după prima desenare în browser (nu pe server). Punctele sunt puse în pătratul 0 la 100 și nu ies mai mult de 60 de unități în afara lui.
- **Același mers pe alei**: oamenii trimiși se desenează în stratul `flat-walkers` (grup SVG, `pointer-events: none`, eticheta „Oameni pe drum” / „People on the way”) cu o linie de traseu pe fiecare etapă (`data-walk-line` = „<de la>><la>”), un cerc pe om (`data-walker`, `data-walking` 1 sau 0, `data-t` cu progresul 0 la 1, `data-from`, `data-to`) și o etichetă pe etapă (`data-walk-label`): „{nume} → {loc}, {s} s” / „{name} → {to}, {s} s” pentru un om, „{n} oameni → {loc}, {s} s” / „{n} people → {to}, {s} s” pentru mai mulți; locul plecării rămâne gol (cerc cu `data-gap` = id-ul omului), iar omul nu apare și în inelul lui (regula H3D-43). Cu mișcare redusă omul sare în 5 pași de timp egali, nu glisează.
- **Aceleași comenzi**: săgeți, zoom, vedere de ansamblu, ecran complet, același meniu „Setări hartă”. Cadrul plat se mută prin `caseta de vedere a SVG-ului`: lățimea cel puțin întregul pătrat împărțit la 8 (zoom maxim 8), centrul rămâne în interiorul foii, o tranziție de 480 ms cu easing cubic între vederi (instantanee cu mișcare redusă), viteza de deplasare 0,5 din lățimea vederii pe secundă, un cadru mai lung de 0,1 s contează 0,1 s.

### 3.3 Varianta simplă pentru pagina Structurii (`harta-scena`)

O învelitoare mai mică (`harta-scena`, `data-mode`) pentru o pagină care are harta terenului fără Event Control. În aplicația demo nu este montată pe nicio pagină, dar este testată și poate fi montată pe pagina Structurii (modulul 06) pentru ca harta de acolo să fie 3D cu fallback plat. Primește datele hărții, locul deschis și harta plată desenată de pagină. Rând de butoane deasupra hărții (variante mici, fără fundal):

- în 3D: „Vedere de ansamblu” (crește un contor care mută camera), „Legendă” (`aria-pressed`, deschide legenda fără straturi în colțul sus-stânga al cadrului), „Hartă plată” (salvează alegerea `plat`);
- în plat, dacă se oferă 3D: o notă „Ai cerut mai puțină mișcare, așa că arăt harta plată.” (doar pentru motiv mișcare redusă) și butonul „Pornește harta 3D” (motiv mișcare redusă) sau „Hartă 3D” (alt motiv);
- în plat fără WebGL: nota „Acest browser nu poate desena harta 3D, așa că arăt harta plată.”; după eroare de canvas: „Harta 3D nu a putut porni, așa că arăt harta plată.”

Cadrul 3D (`harta-3d`): raport 4:3, înălțime cel mult 78% din viewport, minimum 22 rem, colțuri rotunjite, chenar. Sub el, o listă ascunsă vizual (doar pentru cititoare de ecran, în `nav` cu eticheta „Locurile de pe teren”) cu un link pentru fiecare loc către `/consola?punct=<id>` (cu `&dep=<id>` dacă un departament e ales). Textele acestei variante sunt scrise doar în română în aplicație; o echipă care o montează trebuie să le adauge și în engleză din dicționar (precizare, 6.3).

## 4. Date

Harta 3D citește, nu scrie. Entitățile partajate (puncte de lucru, posturi, departamente, zone) sunt în [../04-date.md](../04-date.md) și în modulele [06](06-structura-decizii.md) și [12](12-oameni.md); aici sunt câmpurile pe care scena le citește și datele demo de care depinde.

### 4.1 Intrarea principală: datele hărții (răspunsul `scena_map`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `at` | text, moment ISO | da | Momentul pozei | `2026-11-26T12:30:00Z` |
| `layout` | „beach-please-2026” sau „generic” | da | Dispunerea terenului; spune ce decor înconjoară terenul (generic: niciun decor) | `beach-please-2026` |
| `zones` | listă de zone | da | Zonele cu contur care se pot trece cu mouse-ul și alege (statice pentru o dispunere) | vezi mai jos |
| `fences` | listă de garduri | da | Segmente scurte de gard (statice pentru o dispunere) | `{x0,z0,x1,z1,tone}` |
| `work_points` | listă de puncte de lucru | da | Locurile terenului | vezi mai jos |
| `people` | listă de oameni | da | Toți cei de tură în afara clădirii de comandă | vezi mai jos |
| `departments` | listă | da | Departamentele cu oameni pe teren acum (pentru selector) | `{id,code,name,on_ground}` |
| `department_id` | text sau nul | da | Departamentul ales sau nul | `dep-3` |
| `department_name` | text sau nul | da | Numele lui | `Crowd management` |
| `by_work_point` | listă | da | Pentru departamentul ales: câți oameni are la fiecare loc, cei mai mulți primii; goală când nu e ales unul | `{work_point_id,display_name,count}` |
| `central_posts` | număr | da | Posturile de la Central (nu apar pe teren) | 12 |

Zona: `id` (pentru un sector, id-ul punctului lui de lucru; altfel „zona:<nume>”), `name`, `type` (cuvinte: „Sector”, „Parcare”, „Camping”, „Perimetru”...), `polygon` (listă de perechi `[x, z]` în pătratul de dispunere, poate depăși pătratul pentru zone din afara perimetrului), `inside` (adevărat în perimetru), `public_facts`. Gardul: `x0, z0, x1, z1` (unități de dispunere) și `tone` cu valoarea `main` sau `light`.

Punctul de lucru (`work_points`): `id`, `kind` (unul din `central`, `scena`, `sector`, `poarta`, `bar`, `stand`, `bloc_sanitar`, `magazin`, `punct_info`; orice altă valoare se desenează ca marcaj generic), `name` (numele din document, nu se schimbă, ex. „Scenă 1”), `display_name` (numele afișat, îl poate schimba organizatorul), `x`, `z` (0 la 100), `rect` (doar la sector: `x0,z0,x1,z1`, zona pe care o acoperă), `facing` (doar la scenă: `n`, `s`, `e`, `w` sau `sw`), `size` (doar la scenă: `mare`, `medie`, `acoperita`, `platforma`), `signals`, `tasks`, `total` (semnale și sarcini deschise despre loc), `on_duty` (oamenii de tură acolo acum; 0 la clădirea de comandă), `posts` (câte posturi are locul în structură).

Omul (`people`): `post_id`, `holder`, `title`, `department_id`, `department_code`, `department_name`, `work_point_id` (unde stă acum), `home_work_point_id` (doar dacă e în alt loc decât al lui: locul postului lui, unde harta arată golul), `lit` (fals pentru oamenii altor departamente cât timp unul e ales), `moving_from`, `left_at`, `arrives_at` (doar cât merge: de unde a plecat și când a plecat și ajunge, ISO).

### 4.2 Vederea de control (câmpurile pe care scena le citește din vederea de control, modulul 08)

Scena primește vederea de control a momentului arătat de cursorul de timp (se reîmprospătează o dată la 3 000 ms și la schimbarea cursorului) și o citește în cadrele de desenare, fără re-randare. Câmpuri folosite:

| Câmp | Folosit pentru |
|---|---|
| `clock` (text `HH:MM`) | Lumina orei (5.12.1); lipsă sau ilizibil: 20:30 |
| `at` | Momentul vederii (ISO), pentru inelele de anunț |
| `open`, `totals.inside`, `flow.entered_per_minute`, `flow.left_per_minute` | Planul de mulțime |
| `gates[]` (`id`, `queue`, `per_minute`, `entered_total`) | Cozi și culoare la porți |
| `sectors[]` (`id`, `fill`, `people`, `capacity`) | Tenta sectoarelor și numărul de oameni din fiecare |
| `stages[]` (`id`, `audience`, `act`) | Publicul din fața scenelor, spălarea cu lumină a scenei cu act |
| `stock[]` (`id`, `queue`) | Cozile de la baruri și standuri |
| `sanitary[]` (`id`, `status`: `ok`, `aglomerat`, `indisponibil`) | Cozile de la blocurile sanitare |
| `programme` (`minute`, `day`, `stages[]` cu `now` și `next`, `acts{}` cu intervale `start_min`, `end_min`) | A doua linie a etichetei de scenă, peretele LED, seturile care se termină, ieșirea de la sfârșit |
| `issues[]` (`key`, `work_point_id`, `severity` 1 la 3, `progress.stage`) | Inelele și semnul „!” |
| `levers[]` (`id`, `kind`: `anunt` sau `volum_redus`, `work_point_id`, `started_at`, `until`) | Inele de anunț, scene mai liniștite |
| `placements[]` (`post_id`, `work_point_id`, `moving_from`, `left_at`, `arrives_at`, `urgent`) | Mersul oamenilor trimiși |
| `safety.evacuation` (`id`, `plan.routes[]` cu `exit_id`, `path`, `people`; `plan.sector_ids`, `plan.whole_site`, `plan.people`; `progress.in_zone`, `moving`, `gone`) | Traseele de evacuare, inelele ieșirilor, golirea mulțimii |
| `evening` (incident cu `work_point_id`) | Semnul de raport de pe teren (flat) |
| `data.source` (`simulator`, `live`, `mixed`) | Textul „date simulate” / „date live” din legendă și „simulat” din eticheta „Urmăresc” |

Dacă vederea lipsește (varianta simplă), nu se desenează nimic din tabelul de mai sus: nici mulțime, nici tentă, nici inele, nici mers.

### 4.3 Stare în browser și în adresă (singurele lucruri „scrise”)

| Cheie / parametru | Unde | Valori | Sens |
|---|---|---|---|
| `scena.harta.mod` | stocare locală a browserului | `plat` sau `3d`; altceva sau lipsă: nicio alegere | Harta aleasă de om; se ține pe acest browser; când stocarea e blocată, alegerea ține până la închiderea paginii; se propagă între file prin evenimentul de stocare |
| `scena.harta.calitate` | stocare locală | `auto`, `high`, `eco`; altceva: `auto` | Treapta de calitate |
| `ecran` | adresa, parametru | `complet` | Harta pe tot ecranul; doar stare de vedere, nu se scrie nimic în magazie; alte valori (`1`, gol) nu contează |
| `zona`, `loc` | adresa | id de zonă, id de loc | Nivelul hărții (zonă, loc); modulul 08 le citește și le scrie; harta doar anunță ce s-a ales |
| `punct`, `dep` | adresa varianta simplă (`/consola`) | id loc, id departament | Locul deschis și departamentul ales |

Alegerea hărții și calitatea nu sunt date de aplicație (nu intră în magazie, nu se exportă, nu se resetează cu „Pornește de la zero”).

### 4.4 Datele demo exacte

#### 4.4.1 Dispunerea „Beach, Please! · NIBIRU, Costinești” (implicită, `beach-please-2026`)

Etichetă „Beach, Please! · NIBIRU, Costinești” (subtitlul ei este un text al modulului 06). Pătratul 0 la 100: x spre dreapta, z spre josul vederii de sus. Cele 48 de puncte de lucru; „nume document” este cheia care nu se schimbă, „nume afișat” este ce arată harta (acolo unde dispunerea nu dă alt nume, numele afișat este numele din document):

| Nume document | Nume afișat | x | z | Observații |
|---|---|---|---|---|
| Scenă 1 | Beach, Please! Stage | 24 | 79 | față spre nord (`n`), mare |
| Scenă 2 | Essence Stage | 88 | 18 | față spre sud-vest (`sw`), medie |
| Scenă 3 | Nibiru Arena | 55 | 81 | `n`, mare |
| Scenă 4 | The Fool Stand-up Comedy | 74 | 60 | `w`, acoperită |
| Scenă 5 | Eclipse Music Spot | 59 | 33 | `s`, platformă |
| Scenă 6 | The Bus | 30 | 40 | `s`, platformă |
| Poartă 1 | Intrarea de nord-vest | 2 | 1 | |
| Poartă 2 | Fast Lane nord-vest | 7 | 5 | culoar rapid |
| Poartă 3 | Intrarea de sud-est | 96 | 93 | |
| Poartă 4 | Fast Lane sud-est | 91 | 90 | culoar rapid |
| Bar 1 | Bar VIP | 14 | 55 | |
| Bar 2 | Bar 2 | 36 | 40 | |
| Bar 3 | Bar 3 | 48 | 72 | |
| Bar 4 | Bar 4 | 64 | 77 | |
| Bar 5 | Bar 5 | 39 | 13 | |
| Bar 6 | Bar 6 | 72 | 15 | |
| Bar 7 | Bar 7 | 89 | 39 | |
| Bar 8 | Coffee / Bar | 47 | 44 | |
| Magazin 1 | Fashion Street 1 | 27 | 29 | |
| Magazin 2 | Fashion Street 2 | 32 | 29 | |
| Magazin 3 | Nibiru Merch Store | 58 | 75 | |
| Punct info 1 | Info | 93 | 53 | |
| Punct info 2 | Check-in și bilete | 92 | 97 | |
| Punct info 3 | Info sud | 50 | 62 | |
| Punct info 4 | Info est | 70 | 52 | |
| Bloc sanitar 1 la 8 | Bloc sanitar 1 la 8 | (5,20) (73,12) (4,56) (66,72) (30,50) (86,40) (48,90) (90,70) | | în această ordine, 1 la 8 |
| Sector 1 | Zona Beach, Please! Stage | 24 | 68 | zona x 4 la 40, z 55 la 92 |
| Sector 2 | Zona Nibiru Arena | 54 | 72 | zona x 40 la 68, z 58 la 92 |
| Sector 3 | Centru și Food Corner | 54 | 36 | zona x 34 la 72, z 10 la 56 |
| Sector 4 | Zona Essence și est | 82 | 32 | zona x 72 la 96, z 8 la 58 |
| Central | Comandă | 18 | 8 | clădirea de comandă |
| Stand 1 la 5 | Food Corner 1 la 5 | x = 52, 56, 60, 64, 68 | 24 | rândul de nord |
| Stand 6 la 10 | Food Corner 6 la 10 | x = 52, 56, 60, 64, 68 | 29 | rândul din mijloc |

Numărătoare pe tipuri: 6 scene, 4 sectoare, 4 porți, 8 baruri, 10 standuri, 8 blocuri sanitare, 3 magazine, 4 puncte info, 1 clădire de comandă = 48. Ordinea scenelor (pentru culoare și pentru „scena mare”) este după numărul din numele documentului.

#### 4.4.2 Dispunerea „Teren generic” (`generic`: pătrat de test, fără decor; folosită de testele adaptorului)

| Tip | Nume | Poziții (x, z) în ordine |
|---|---|---|
| Scenă 1 la 6 | Scenă 1 la 6 | (50,12) (20,24) (80,24) (16,56) (84,56) (50,46) |
| Sector 1 la 4 | Sector 1 la 4 | (28,30) (72,30) (28,68) (72,68) |
| Poartă 1 la 4 | Poartă 1 la 4 | (50,97) (22,95) (78,95) (97,40) |
| Bar 1 la 8 | Bar 1 la 8 | (37,27) (63,27) (30,43) (70,43) (36,60) (64,60) (12,40) (88,40) |
| Stand 1 la 10 | Stand 1 la 10 | rândul de sus x = 42, 46, 50, 54, 58 la z 76; rândul de jos aceleași x la z 80 |
| Bloc sanitar 1 la 8 | Bloc sanitar 1 la 8 | (6,32) (94,30) (6,70) (94,70) (34,8) (66,8) (36,90) (64,90) |
| Magazin 1 la 3 | Magazin 1 la 3 | (44,66) (50,66) (56,66) |
| Punct info 1 la 4 | Punct info 1 la 4 | (50,90) (26,86) (74,86) (50,56) |
| Central | Central | (90,90) |

În dispunerea generică scenele nu au `facing` și `size`: fața fiecărei scene privește spre mijlocul terenului, iar scena mare este „Scenă 1”. Id-urile punctelor sunt numele documentului în litere mici, fără diacritice, cu liniuță: „Scenă 1” este `scena-1`, „Bloc sanitar 3” este `bloc-sanitar-3`, „Poartă 2” este `poarta-2`, „Punct info 2” este `punct-info-2`, „Stand 6” este `stand-6`, „Central” este `central`.

#### 4.4.3 Decorul dispunerii „Beach, Please! 2026” (nu sunt puncte de lucru; fără clic, fără oameni de tură)

Coordonate în unități de dispunere (pot ieși din 0 la 100: marea, calea ferată, parcările). Zonele cu `x0,z0 → x1,z1` sunt dreptunghiuri; liniile au lățimea `r`.

| Id | Tip | Etichetă | Geometrie |
|---|---|---|---|
| sea | sea | Marea Neagră | zonă 104,−30 → 150,110 |
| beach | beach | Plaja | zonă 100,−30 → 104,110 |
| boat-1, boat-2 | boat | | puncte (107,85) și (111,88) |
| dn39 | road | DN 39 | linie lățime 5: (−74,5; −30) → (−74,5; 110) |
| acces | road | | linie lățime 2,2: (−72,8) (−5,8) (2,3) |
| cale-ferata | railway | Calea ferată Costinești-Constanța | linie lățime 3,5: (−3,7; −30) → (−3,7; 110) |
| trecere | crossing | | punct (−4,7) |
| gara | station | Gara Costinești | zonă −12,96 → −6,104 |
| parcare-mare | parking | Parcare | zonă −70,−26 → −12,−13, 3 rânduri |
| parcare-mica | parking | Parcare mică | zonă −70,−8 → −52,4, 2 rânduri |
| heliport | heliport | Heliport | punct (−38,−4), r 4 |
| autobuze | bus_stop | Stația de autocare | zonă −24,−9 → −14,−1 |
| drop-off | dropoff | Drop-off | zonă −28,2 → −22,6 |
| camping | camping | Camping | zonă 7,−26 → 50,−5, 6 rânduri |
| emil-costinescu | road | Str. Emil Costinescu | linie 1,6: (99,47) → (99,70) |
| henri-coanda | road | Str. Henri Coandă | linie 2,4: (60,103) → (90,103) |
| costinesti | town | Costinești | punct (75,109) |
| corturi-nv | tent | Control | zonă 10,5 3 → 13,5 10 |
| corturi-se | tent | Control | zonă 84,83 → 88,87 |
| bilete | booth | Bilete | zonă 90,95 → 95,99 |
| promenada-nord | alley | | linie 2,4: (25,14) → (72,14) |
| pe-jos-gara | alley | | linie 1,6: (−8,100) (−1,2; 97) (−1,2; 12) (2,1) |
| pe-jos-henri | alley | | linie 1,6: (88,103) (93,99) (96,93) |
| aleea-vest | alley | | linie 2,4: (2,1) (14,20) (21,34) (24,57) |
| aleea-mediana | alley | | linie 2,2: (10,39) → (45,39) |
| aleea-sud | alley | | linie 2,4: (45,62) → (86,62) |
| promenada-est | alley | | linie 2,4: (86,30) (86,70) (96,93) |
| diagonala-1 | alley | | linie 2: (24,57) → (45,62) |
| diagonala-2 | alley | | linie 2: (24,57) → (36,45) |
| sens-1 la sens-4 | roundabout | | puncte cu raza 3: (21,34) (24,57) (47,38) (64,52) |
| amusement | amusement | Amusement Park | zonă 22,3 → 35,13 |
| hype | hype | Hype Play | zonă 69,67 → 82,91 |
| dinner | dome | Dinner in the Sky | punct (16,30), r 2 |
| ferris | ferris | Roata | punct (26,32) |
| lidl-tower | tower | Lidl Tower | punct (45,52) |
| cablu-turn | cable | | linie 0,3: (45,52) → (34,37) |
| cablu-ne | cable | | linie 0,3: (79,15) → (94,53) |
| nibiru-teatru | dome | Nibiru Space Theatre | punct (70,44), r 6 |
| dom-1, dom-2, dom-se | dome | | (54,48) r 3; (62,47) r 3; (87,90) r 4 |
| baschet, padel, roller | court | Baschet, Padel, Roller Rink | zone 39,25 → 43,29; 45,26 → 49,30; 9,37 → 15,43 |
| mitroi | dome | Domeniile Mitroi | punct (38,13), r 2 |
| spital | hospital | Spital de campanie | zonă 2,5 31 → 9,42 |
| vip-vest | vip | Zona VIP | zonă 3,5 45 → 13,70 |
| vip-nibiru-1, vip-nibiru-2 | vip | VIP | puncte (46,78) r 2 și (64,76) r 2 |
| lidl | shop | Magazin Lidl | zonă 94,25 → 101,33 |
| medical-1 la medical-4 | medical | Medical | (82,12) (93,72) (93,86) (47,58) |
| topup-1 la topup-5 | topup | Top-up | (16,4) (73,17) (48,59) (88,67) (92,36) |
| atm-1, atm-2 | atm | ATM | (25,12) și (89,75) |

Aleile (cele 9 linii de tip `alley`) formează graful pe care merg oamenii trimiși și mulțimea (5.8, 5.9). Pe dispunerea generică nu există decor și nici alei: oamenii merg în linie dreaptă.

#### 4.4.4 Ceasuri și momente demo folosite de teste

| Moment | Folosit la |
|---|---|
| 26 noiembrie 2026, 12:30 UTC | Testele adaptorului (stare „zi”) |
| Joi 9 iulie 2026 (ziua programului de test; ora poate trece de 24 pentru orele mici) la 17:00, 20:30, 23:30, 25:20 (01:20), 29:40 (05:40) | Conservarea oamenilor în plan |
| Sâmbătă 11 iulie 2026, 17:20 | Cozi la porți, sosiri (coada intrării de nord-vest peste prag; ora 17:30 în scenariul de browser) |
| Miercuri 8 iulie 2026, 08:00 | Terenul închis, nimeni înăuntru |
| 9 iulie 2026, 22:14 | Pornirea unei evacuări a sectorului `sector-1` cu motivul „aglomerație” |
| 9 iulie 2026, 20:00:00 UTC, ferestre de 40 s | Mersul pe alei (un om pleacă la acel moment și ajunge la +40 s) |
| Seturi: scena-1 minutele 1 320 la 1 380; scena-3 minutele 1 395 la 1 455 (22:00 la 23:00 și 23:15 la 00:15) | Seturile care se termină |

### 4.5 Forma elementelor modelului de scenă (calculate din datele hărții, nu stocate)

Punct de scenă: `id`, `kind` (cele 9 tipuri sau `generic`), `name`, `label` (numele afișat), `world` (`x`, `z` în unități de lume), `yaw` (întoarcerea în jurul axei verticale, radiani), `main` (adevărat pentru scena mare), `size` (sau nul), `color` (culoarea scenei, text gol pentru ne-scene), `signals`, `tasks`, `total`, `on_duty`, `dim` (adevărat cât timp un departament e ales și niciun om al lui nu stă aici, sau cât timp o zonă e deschisă și locul e în afara ei), `ring_radius` (raza inelului de oameni).

Om de scenă: `id` (id-ul postului), `point_id`, `title`, `holder`, `department_name`, `hue` (nuanța departamentului, 0 la 360, aceeași ca pe harta plată), `lit`, `world`.

Cadran: `id`, `x0,z0,x1,z1` (unități de lume), `hue` din secvența 210, 150, 40, 290 după indice.

Model: `points`, `people`, `quadrants`, `paths` (liste de puncte), `crowds` și `queues` (puncte pentru mulțimea veche, vezi 5.9.1), `trees`, `poles`, `garlands`, `decor`, `zones`, `fences`, `department_id`, `zone_active`, `lit_people`.

### 4.6 Planul de mulțime (calculat, nestocat)

Plan: `per_figure` (câți oameni stă fiecare siluetă), `figures` (câte siluete), `tasks` (listă), `accounting`, `minute`. Sarcină de tip „grup” (oameni care stau): `id`, `flavour` (`stage`, `gate-queue`, `service-queue`, `camp`, `loiter`), `people`, `figures`, `x`, `z`, `fx`, `fz` (direcția în care se întinde), `depth`, `width`, `sway` (0 la 1), `outside` (adevărat când oamenii nu sunt încă înăuntru sau au plecat). Sarcină de tip „mers”: `id`, `flavour` (`arrival`, `gate`, `departure`, `transit`, `stroll`, `exit`), `people`, `figures`, `route` (listă de puncte), `speed`, `pingpong`, `edge`, `outside`. Contabilitate: `stage`, `gate_queue`, `service_queue`, `camp`, `loiter`, `arrival`, `gate`, `departure`, `transit`, `stroll`, `exit`, `inside_counted`, `inside`. Id-urile sarcinilor sunt: `stage:<scenă>`, `queue:<poartă>`, `gate:<poartă>`, `service:<loc>`, `camp:<id camping>`, `loiter:<sector>:<k>`, `stroll:<sector>:<k>`, `stroll:all`, `transit:<scenă>><scenă>`, `exit:<poartă>`, `home:<poartă>><acces>`, `arrive:<acces>><poartă>`, `evac:<id ieșire>:<i>`.

### 4.7 Atribute de test pe pânză și pe cadru

Pentru cine privește din afară (testele de browser), harta scrie pe elementele ei: pe cadru `data-mode`, `data-full`; pe pânză `data-people-walking` (câți oameni sunt acum între două locuri, scris doar când se schimbă), `data-following` (cheia grupului urmărit cât durează urmărirea) și `data-followed` (ultimul grup urmărit, rămâne scris după sosire), `data-camera-markers` (câți markeri de cameră sunt în scenă; 0 când sunt oprite), `data-camera-cone` (text „C-NN:<număr de vârfuri>” cât timp o cameră activă are con, șters altfel). Aceste atribute nu sunt UI pentru om.

### 4.8 Forma înregistrărilor scrise

Harta nu scrie nicio înregistrare în magazie și nu adaugă evenimente în jurnal (non-scop). Singurele scrieri sunt cele două chei din 4.3 în stocarea locală a browserului.

## 5. Reguli

### 5.1 Reguli numerotate

**H3D-01.** **Coordonate.** Terenul este pătratul de dispunere 0 la 100 (x spre dreapta, z spre josul vederii de sus). Scena îl pune într-un pătrat de **120 de unități de lume** cu centrul în origine: lumea = (valoare / 100 − 0,5) × 120, pe fiecare axă; +z privește spre privitor. O valoare în afara pătratului se prinde la margine (0 sau 100), iar o valoare care nu e număr (NaN, infinit) contează ca mijlocul (50). Decorul din jurul terenului (marea, calea ferată, parcările) folosește aceeași formulă **fără** prindere. Colțurile (0,0), (100,0), (0,100), (100,100) devin (−60,−60), (60,−60), (−60,60), (60,60); (50,50) devine (0,0). Mai mult x înseamnă mai la dreapta; mai mult z înseamnă mai aproape de privitor.

**H3D-02.** **Pozițiile vin doar din `x` și `z`.** Un loc mutat sau redenumit (alt `x`, `z`, alt nume afișat) se vede în scenă fără nicio altă schimbare. Nicio poziție nu este scrisă în scenă.

**H3D-03.** **Tip necunoscut.** Un punct al cărui `kind` nu e unul din cele nouă tipuri se desenează ca marcaj generic (un stâlp întunecat 0,5×1,8×0,5 cu o sferă luminoasă „#c9c2ff” de rază 0,4 sus) și se deschide ca orice alt loc; scena nu pică.

**H3D-04.** **Scena mare și culorile scenelor.** Scenele se ordonează după numărul de la sfârșitul numelui din document („Scenă 3” înaintea „Scenă 10”), apoi alfabetic. Dacă cel puțin o scenă are `size`, **scena mare** este orice scenă cu `size` = `mare` (pot fi două, ca la Beach, Please!); altfel este prima scenă în ordine. Culorile scenelor, în ordinea scenelor: „#ff3d9a”, „#3de0ff”, „#ffb020”, „#7dff6a”, „#a177ff”, „#ff6b4a” (după al șaselea se reia). Cele șase scene au șase culori diferite; un loc care nu e scenă nu are culoare de scenă. Dacă există oameni dar niciun loc cu id-ul lor, acei oameni nu se desenează.

**H3D-05.** **Orientarea unui loc.** Un stand are întoarcerea 0. O scenă cu `facing` se întoarce astfel (radiani în jurul axei verticale): `s` 0, `n` π, `e` π/2, `w` −π/2, `sw` −0,61. Orice alt loc (și scena fără `facing`) se întoarce cu fața locală +z spre mijlocul terenului: întoarcerea este atan2(−x, −z) pentru poziția lui în lume, sau 0 când locul e la mai puțin de o unitate de origine.

**H3D-06.** **Inelul de oameni al unui loc.** Oamenii de tură ai unui loc stau pe inele concentrice în jurul lui. Raza primului inel, în unități de lume: scenă 9 (scena mare 12,5; platformă 6; acoperită 7,5), sector 6, poartă 6, bar 4,6, stand 3,4, bloc sanitar 4,2, magazin 4,2, punct info 3,8, clădire de comandă 9,5, generic 4. Algoritmul: inelul 0 are raza dată; fiecare inel următor este cu 1,7 mai departe; un inel de rază r are max(6, parte întreagă din 2π·r / 1,5) locuri; al i-lea loc al inelului are unghiul −π/2 + 2π·i / locuri + 0,37 · numărul inelului; locurile se umplu în ordinea inelelor până la numărul de oameni. Același număr și aceeași rază dau mereu aceleași locuri; niciun loc nu se repetă; la 60 de oameni distanța minimă dintre doi este peste 0,9; primul om stă exact la rază; nimeni nu stă mai aproape de rază. Pentru 0 oameni lista e goală. Oamenii unui loc se iau în ordinea din date.

**H3D-07.** **Doi oameni nu stau pe același punct.** În toată scena, perechile (x, z) rotunjite la două zecimale sunt distincte.

**H3D-08.** **Omul de tură.** Un om este o capsulă (rază 0,28, lungime 0,62, 4 segmente la capete, 10 radiale) și un cap (sferă de rază 0,23 × scara, așezată la 0,7 × scara deasupra centrului capsulei), ambele instanțiate, câte un mesh pentru toți oamenii; un al treilea mesh invizibil (sfere) ia loviturile pointerului. Vesta (capsula): „#2c99d6” (albastru) pentru oamenii departamentului ales, „#aab2bd” (gri) pentru ceilalți și pentru toți când niciun departament nu e ales; capul „#e0b999”; cât timp un departament e ales, oamenii nealeși se întunecă la 55%. Poziția pe înălțime: 0,62 · scara · amplificarea, plus un legănat de 0,05 · sin(1,6 · t + faza), cu faza din id-ul postului (hash modulo 628, împărțit la 100); cu mișcare redusă timpul e zero și omul nu se mișcă. Scara urmărește o țintă (1; 1,35 pentru un om aprins cât timp un departament e ales sau o zonă e deschisă; 0,8 pentru un om stins în acel caz; ×1,5 la hover) cu o apropiere de 18% pe cadru (instant, fără animație). **Amplificarea:** un om se vede de departe, deci se desenează mai mare decât în viață cât timp camera e departe: amplificarea = min(3,6; max(1; (metri pe pixel · 15) / 1,18)), unde metri pe pixel este unitățile de lume pe un pixel de pe ecran la distanța de la cameră la punctul privit (2 · distanța · tan(fov/2) / înălțimea pânzei). De aproape (la 20 de unități pe o pânză de 800 px) amplificarea e exact 1; la 190 de unități pe 800 px e peste 2 și cel mult 3,6; la distanță foarte mare e 3,6. O vedere mai largă dă amplificare mai mare; un ecran mai înalt îi face mai mici la aceeași distanță.

**H3D-09.** **Departamentul ales.** Cât timp `department_id` nu e nul: doar oamenii lui sunt aprinși; locurile fără niciunul dintre oamenii lui sunt „stinse” (`dim`) și se întunecă la 0,2 din culoare și strălucire, cu tranziție (rata 6 pe secundă; instantaneu fără animație); din fiecare om aprins se ridică o **linie de lumină** (cutie subțire 0,07, înălțime 11, aditivă, culoarea departamentului: nuanța lui, saturație 0,78, luminozitate 0,62, ×1,8) care crește în 0,9 s cu easing cubic de ieșire (instantaneu fără animație). Numărul de oameni aprinși este egal cu `on_ground` al departamentului. Fără departament ales, niciun loc nu e stins.

**H3D-10.** **Zona deschisă.** Când pagina dă o zonă (nivelul doi), tot ce e în afara conturului ei se estompează într-un singur pas pe ecran: culoarea pixelului se amestecă 70% spre gri (luminanța lui), apoi se înmulțește cu 0,45, proporțional cu cât de mult e „în afara zonei” (tranziție lină, cerul se estompează cu 40% din efect). Zona se rasterizează într-o mască de 2 pixeli pe unitate de dispunere, pe regiunea x −90 la 170, z −45 la 125; locurile din zonă rămân aprinse și cu nume, restul sunt stinse și oamenii lor stinși. Fără zonă deschisă nu se estompează nimic. Sectorul zonei deschise nu are etichetă proprie (numele e în migaja paginii), decât la hover.

**H3D-11.** **Etichete.** Fiecare loc are o etichetă. Nivelurile: „major” = scenele care nu sunt platforme și porțile care nu sunt „fast lane” (se văd mereu); „zonă” = sectoarele (apar la apropiere, cu opacitate cel mult 0,8); „minor” = tot restul și platformele și „fast lane” (apar doar de aproape și lângă ce privește camera). Mărimea textului pe ecran: major 15 px, zonă 12,5 px, minor 13 px, la hover cu o zecime mai mult, **niciodată peste 18 px**, la orice distanță. Distanța de apariție: fie Z = 0,78 × distanța vederii de ansamblu pentru pânza curentă. Etichetele de zonă ating opacitatea 0,8 la distanța Z și sunt invizibile de la 1,2 × Z în sus (estompare liniară). Locurile mici sunt invizibile de la Z în sus și pline sub 0,88 × Z, și numai dacă punctul privit de cameră este la mai puțin de 52 de unități de ele (plin sub 38, estompare liniară între 38 și 52); se ia cea mai mică dintre cele două valori. Un loc deschis sau cu cursorul peste el are mereu eticheta lui; un loc din zona deschisă apare mereu. Un loc stins are eticheta la 35%. **Rezolvarea suprapunerilor:** la fiecare cadru, etichetele care vor să se vadă se ordonează după rang descrescător (loc activ sau sub cursor 100; major 10, +1 pentru scena mare; loc minor din zona deschisă 6; zonă 5; minor 1), la rang egal după id; o etichetă a cărei casetă (cu 6 px de aer) atinge una deja păstrată se ascunde. Rezultatul e același în fiecare cadru, indiferent de ordinea de intrare. Înălțimea la care plutește eticheta: scenă 11, poartă 9,6, comandă 11,6, sector 5,4, bar 5,8, stand 4,8, bloc sanitar 5, magazin 5, punct info 5,2, generic 4,6 (+4 la scena mare). Apariția/dispariția se face cu o apropiere de 8 pe secundă. Opacitatea 0,92 (cu 0,22 mai puțin noaptea), cu 14% mai întunecată noaptea; la hover 1. Dimensiunea imaginii etichetei: 76 px înălțime (110 cu a doua linie), text 30 px (a doua linie 24 px), cel mult 580 px lățime.

**H3D-12.** **Hover, clic, Escape.** Cursorul peste un loc sau o persoană le marchează (hover); aceeași țintă nu schimbă starea. Hover ridică locul cu o valoare dată de tip (scenă 0,25; poartă 0,3; comandă 0,3; sector 0,2; implicit 0,5), iar locul deschis cu 40% din ea, cu o apropiere de 10 pe secundă. Un clic pe un loc îl deschide (anunță pagina cu id-ul locului); un clic pe o persoană anunță pagina cu id-ul postului; un clic **care a mișcat pointerul cu mai mult de 4 px** nu contează (a fost tragere). Un clic pe sol cât timp un loc e deschis cheamă „vedere de ansamblu”. Escape: dacă pagina nu deține nivelurile, șterge locul deschis și hover-ul și, dacă un loc era deschis, cheamă vederea de ansamblu; în Event Control pagina deține nivelurile (zona e dată) și Escape e al paginii (un nivel mai sus). Un loc deschis se potrivește cu adresa: schimbarea adresei (înapoi, înainte, link din panou) mută camera. Locul deschis are pe sol un **inel de selecție** albastru „#2c99d6” (strălucire ×1,6, opacitate 0,95, la 0,1 deasupra solului) cu raza după tip (scenă 9, comandă 9, poartă 6,5, sector 6, bar 4,2, stand 3,4, bloc sanitar 4, magazin 4, punct info 3,4, generic 4; ×1,45 la scena mare), care respiră cu ±4% (sin(3 · secunde)) cu animații. Raza zonei de lovire (cilindru invizibil cu 12 laturi): scenă (lățime/2 + 3) cu înălțime înălțimea fermelor + 3; poartă 5 × 9; bar 3,6 × 4,2; bloc sanitar 3 × 4; magazin 3,2 × 4; punct info 2,6 × 4,4; comandă 8 × 9; sector 6 × 6; generic 3 × 4.

**H3D-13.** **Puls live.** Un eveniment de browser `scena:live` care poartă evenimente despre unul sau mai multe puncte de lucru face să pulseze trei inele în jurul fiecărui punct, **3 200 ms**: inelele pleacă la 0,75 s unul după altul, cresc de la raza locului (scenă 9, comandă 9, poartă 6,5, sector 6, bar 4,2, stand 3,4, bloc sanitar 4, magazin 4, punct info 3,4, generic 4; ×1,45 pentru scena mare) la de 3,6 ori raza, cu opacitatea (1 − faza)^1,4 · 0,95; cu mișcare redusă se vede un singur inel fix la faza 0,35. Un punct care pulsează deja o ia de la capăt (nu apar două inele), iar pulsul expiră după 3 200 ms. Eticheta locului se umflă cu până la 10% în timpul pulsului (sin(7 · secunde), doar pozitiv).

**H3D-14.** **Limitele camerei.** Distanța dintre cameră și punctul privit: minim 40, maxim 330 (în Event Control maximul curent este cu 12% peste distanța vederii de ansamblu pentru pânza curentă). Unghiul polar (de la verticală): minim 0,3, maxim 1,3 radiani: camera rămâne deasupra solului și nu se răstoarnă. Punctul privit rămâne în caseta pânzei de mutare: terenul plus 14 unități de jur-împrejur (x și z de la −74 la 74), înălțime 0 la 10. O vedere zburată (un loc, o zonă) se limitează la caseta mai largă x −160 la 84, z −76 la 74. Un punct privit care nu e număr contează ca mijlocul. A limita o vedere deja în limite nu o schimbă.

**H3D-15.** **Vederea de ansamblu.** Unghi fix: azimut 0,2 radiani (privind dinspre sud, puțin dinspre est: marea, aflată la est, ajunge în dreapta), unghi polar 0,92, câmp vizual vertical 38 de grade. Distanța se calculează (căutare binară) astfel încât perimetrul terenului să ocupe **82%** din lățimea pânzei (acceptat între 80% și 84% la orice formă de pânză), apoi punctul privit se mută pe orizontala ecranului ca perimetrul să fie centrat cu o abatere de −0,07 în unități de ecran (marea are loc în dreapta); trei treceri. Se recalculează la fiecare schimbare de formă a pânzei. O pânză mai îngustă dă distanță mai mare. Vederea de ansamblu este în limite.

**H3D-16.** **Intrarea camerei.** La prima încărcare a paginii și numai cu animații și fără loc deschis, camera pornește dintr-un plan larg (distanța vederii de ansamblu × 1,7, azimut 0,2 − 0,45, polar 0,5) și ajunge în vederea de ansamblu în 2 secunde, cu easing cubic; în acest timp comenzile camerei sunt oprite. Mișcarea nu se repetă când omul revine pe hartă în aceeași sesiune (indicatorul „intro redat” trăiește cât pagina). Fără animații (sau cu loc deschis) camera apare direct în vederea cerută.

**H3D-17.** **Zborul la un loc.** La alegerea unui loc camera zboară la el (tranziție de 0,75 s; fără animații, salt). Vederea: camera în față și deasupra, din trei sferturi: polar 0,95, azimut 0,32 (pentru o scenă: întoarcerea scenei + 0,32). Distanța se alege ca locul și vecinătatea lui să umple **40%** din partea liberă a pânzei (lățimea pânzei minus panourile de pe stânga și dreapta, fiecare cel mult 60%): distanța = rază / (0,4 · jumătatea benzii libere · tan(câmp orizontal)), cel puțin 40 și cel mult 90% din distanța vederii de ansamblu. Razele vecinătății: comandă 12, scenă 13 (scena mare 17), sector 18, poartă 9, bar 7, stand 7, bloc sanitar 7, magazin 7, punct info 7, zonă 16; un tip necunoscut folosește raza barului. Punctul privit stă la înălțimea 2,5 (scenă) sau 1,5 (rest) și este mutat lateral astfel încât locul să fie în mijlocul părții libere, nu în spatele panoului. O scenă mare se vede de mai departe decât una mică. Orice loc al oricărei dispuneri, mare sau mic, dă o vedere în limite; un loc la marginea extremă (de exemplu x 500, z −500) rămâne accesibil. Încadrarea ocupă 20% la 50% din banda liberă pentru orice tip, locul stă în banda liberă.

**H3D-18.** **Încadrarea unei zone.** Camera privește conturul de sus din ușor sud-est (azimut 0,2, polar 0,85), la distanța la care cea mai mare dintre extinderea pe lățime și cea pe înălțime a conturului ocupă **85%** din partea liberă a pânzei; zona e centrată în partea liberă (între panoul din stânga și cel din dreapta, dacă există ambele), nu în spatele unui panou; nu mai aproape decât 40 (o zonă mică umple mai puțin) și nu mai departe de 90% din vederea de ansamblu; înălțimea punctului privit 1,5; cinci treceri de rafinare. O zonă din afara terenului (parcare, camping) se încadrează tot în limite.

**H3D-19.** **Taste, rotiță, butoane.** Săgețile și W A S D mută punctul privit **cât timp sunt ținute**: viteza = 0,5 × distanța curentă a camerei pe secundă (aproape e încet și precis, departe traversează terenul în două secunde); „sus” este spre îndepărtarea de cameră și „dreapta” este spre dreapta ecranului oricum e rotită harta; tastele opuse se anulează; o diagonală nu e mai rapidă; un cadru mai lung de 0,1 s contează 0,1 s (o filă ascunsă nu aruncă harta), unul negativ contează 0. O apăsare mai scurtă de 140 ms ține direcția 140 ms (un ghiont pe care ochiul îl vede). Plus și minus (și „=” ca plus, „_” ca minus) apropie sau depărtează cu un pas de 0,74 (spre mai aproape) sau 1,35 (spre mai departe) din distanță, prins între minim și maxim. F comută ecranul complet de oriunde, cu excepția câmpurilor de text, selecturilor, zonelor editabile și a oricărui element din interiorul unui dialog, meniu, glisor, listă, grilă, arbore, grup de radio, tablist, textbox, searchbox, combobox, spinbutton, menubar, alertdialog sau `aria-modal`. Săgețile, W A S D, plus și minus sunt ale hărții numai când harta (sau ceva din ea) are focusul sau este pe tot ecranul; altfel săgețile derulează pagina. O tastă cu ctrl, cmd sau alt aparține browserului (cmd+plus e zoom-ul browserului); o tastă deja luată (evenimentul a fost deja tratat de altcineva) sau în timpul compunerii (IME) nu e luată a doua oară. Alte taste (Enter, Spațiu, Escape) nu sunt ale hărții. La pierderea focusului ferestrei, toate direcțiile ținute se eliberează. **Rotița:** ctrl sau cmd + rotița (și ciupitul de pe trackpad, pe care browserul îl raportează ca ctrl + rotiță) zoomează întotdeauna; rotița simplă zoomează doar cât harta are focusul sau e pe tot ecranul; altfel derulează pagina, care nu rămâne niciodată blocată. Pasul: exponentul distanței = rotiță (prinsă la ±40) × 0,0027 pentru o rotiță simplă (un cran de 100 sau 120 mută camera cu 10 la 12 procente, spre apropiere sau depărtare; un delta mai mic mută mai puțin; un singur eveniment nu valorează mai mult decât un cran) și × 0,012 pentru ctrl/cmd (un eveniment de 2 mută sub 3%; proporțional cu gestul). Distanța se prinde între 40 și maximul curent.

**H3D-20.** **Mouse și atingere.** Tragerea cu butonul stâng sau cu un deget mută peste teren (în sus pe ecran înseamnă spre îndepărtarea de cameră); butonul drept sau două degete rotesc harta (azimut și polar, viteză 0,55); butonul din mijloc și trei degete nu fac nimic; două degete apropie/depărtează. Netezirea mișcării: 0,2 s la tragere, 0,45 s în repaus, 0,75 s în zbor. Camera nu zoomează spre cursor. Luarea camerei cu mâna oprește urmărirea oamenilor trimiși.

**H3D-21.** **Turul cinematic.** Doar cu animații. Camera zboară, în ordine: prima poartă care nu e „fast lane” (sau prima poartă), scena mare (sau prima scenă), mijlocul standurilor (media pozițiilor, dacă există), a doua scenă mare (cea mai mare scenă care nu e cea principală), apoi se întoarce în vederea de ansamblu. Fiecare etapă: 3,3 s de zbor cu easing cubic și 1,7 s de oprire (5 s pe etapă). Cu toate cele patru locuri, turul are cinci etape (de la vederea curentă la poartă, la scena mare, la standuri, la a doua scenă, la vederea de ansamblu) și durează 23,3 secunde: se încheie la sosirea în vederea de ansamblu, fără ultima oprire de 1,7 s. Dacă lipsesc standurile sau a doua scenă, etapele se scurtează corespunzător. Vederile sunt cele de la H3D-17 pentru fiecare tip. Se oprește la orice apăsare pe hartă, la orice săgeată ținută, la „Oprește turul” și la sfârșit; la oprire camera revine la vederea nivelului (ansamblu, zonă sau loc). La sfârșit pagina e anunțată. Fără animații turul nu pornește (butonul există, nu face nimic).

**H3D-22.** **Urmărirea oamenilor trimiși.** Cât timp există oameni care merg (H3D-41), harta alege **grupul trimis cel mai recent**: oamenii care merg spre același loc și au plecat cu cel mult 15 secunde înaintea celui mai nou plecat; grupul are cheia „<loc>|<prima plecare>”, numărul, mijlocul pe teren (media pozițiilor) și momentul sosirii ultimului. Camera merge cu grupul, fără salturi (apropiere de 2,2 pe secundă spre o vedere de tipul „urmărire” cu aceleași reguli ca la un loc mic), până ajunge ultimul; apoi stă 1,6 s și revine la vederea de dinainte. Fără oameni pe drum nu se urmărește nimic. Orice apăsare pe hartă, o săgeată ținută sau „Oprește” (în eticheta „Urmăresc”) oprește urmărirea acelui grup, iar camera revine imediat; un grup nou se urmărește din nou, iar comanda de pe telefon „urmărește din nou” șterge opririle. Secundele rămase nu sunt niciodată negative (rotunjite în sus). Cu mișcare redusă nu se urmărește.

**H3D-23.** **Ce hartă se arată.** Harta plată câștigă: (1) cât browserul nu a fost întrebat de WebGL (primul cadru și serverul): mod plat, motiv „în așteptare”, 3D neoferit; (2) fără WebGL: plat, motiv „fără WebGL”, 3D neoferit chiar dacă a fost ales; (3) după o eroare de canvas: plat, motiv „eroare de canvas”, 3D neoferit, oricare ar fi alegerea; (4) dacă omul a ales `plat`: plat, motiv „alegerea omului”, 3D oferit; (5) dacă sistemul cere mișcare redusă și omul nu a ales `3d`: plat, motiv „mișcare redusă”, 3D oferit cu textul „Pornește harta 3D”. În toate celelalte cazuri harta e 3D, cu animații dacă nu s-a cerut mișcare redusă, **fără animații** dacă s-a cerut mișcare redusă și omul a ales `3d`. Un test pe tabelul de decizie cere exact aceste rezultate (secțiunea 7).

**H3D-24.** **Alegerea ține.** Alegerea hărții și a calității se păstrează pe acest browser (cheile din 4.3), se propagă între file prin evenimentul de stocare și are efect imediat pe toate hărțile din pagină. Cu stocarea blocată (fereastră privată) alegerea ține până la închiderea paginii. Alegerea nu depinde de cont.

**H3D-25.** **Erori și context pierdut.** O eroare aruncată în desenarea scenei este prinsă de un înveliș care anunță pagina, iar pagina trece pe harta plată (H3D-23, caz 3). La pierderea contextului grafic harta oprește evenimentul implicit, arată mesajul „Imaginea s-a întrerupt, o refac. Dacă nu revine, trec pe harta plată.” și așteaptă **4 secunde**; dacă contextul revine, șterge mesajul și desenează din nou, altfel declară eroare de canvas.

**H3D-26.** **Randare software.** Dacă browserul spune că desenează WebGL în software (numele randării conține „swiftshader”, „llvmpipe”, „softpipe”, „software” sau „basic render”, fără deosebire de majuscule; o placă grafică sau lipsa numelui nu sunt software), calitatea Auto pornește direct de la **treapta cea mai joasă**. Unele nume din test: „ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device …), SwiftShader driver)”, „llvmpipe (LLVM 15.0.7, 256 bits)”, „Microsoft Basic Render Driver”, „Apple Software Renderer” sunt software; „ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)”, „ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)”, „ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)”, „Mali-G7…” nu sunt.

**H3D-27.** **Calitatea.** Cinci trepte de la cea mai bună la cea mai ieftină: (1) 25 000 de siluete, umbră 2 048 px, ocluzie ambientală înaltă, rezoluția pixelilor între 1 și 1,75, tilt-shift pornit; (2) 20 000, 2 048, înaltă, 1 la 1,5, tilt-shift pornit; (3) 12 000, 1 024, joasă, 1 la 1,25, oprit; (4) 8 000, 1 024, joasă, 1 la 1, oprit; (5) 5 000, 1 024, oprită, 1 la 1, oprit. „Înaltă” = treapta 1, „Economică” = treapta 5, „Auto” pornește la treapta 2 (20 000) și coboară. Guvernatorul din Auto: după **4 secunde** de la pornire (încărcarea și mișcarea de intrare nu contează), dacă media mobilă a duratei cadrului (prima valoare, apoi 0,9 · veche + 0,1 · nouă) rămâne peste **20 ms** fără întrerupere timp de **2 000 ms** (măsurat de la prima depășire; o revenire sub prag șterge numărătoarea), coboară o treaptă, iar media și numărătoarea o iau de la capăt; un cadru de peste o secundă (fila a fost ascunsă) sau de cel mult 0 ms nu contează deloc și nu schimbă media; 100 de cadre bune de 12 ms nu declanșează nimic. Paznicul de blocaj: patru cadre la rând de peste **300 ms** (cele de peste o secundă numără aici, deși guvernatorul nu le numără) trimit direct la treapta cea mai joasă, o singură dată pe serie; un cadru bun ≤ 300 ms încheie seria; un cadru lung izolat nu e o serie. Coborârea reface planul de mulțime cu noul plafon și umbra cu noua rezoluție.

**H3D-28.** **Instanțiere și apeluri de desenare.** Obiectele repetate se desenează cu un singur mesh instanțiat: toate siluetele publicului (două mesh-uri: aproape și departe, plus umbra rotundă, adică 3 apeluri), toți oamenii de tură (corp, cap, zonă de lovire: 3), toate standurile (3 mesh-uri pentru 10 standuri, corp, copertină, tejghea), garduri (două mesh-uri pe ton: șine și stâlpi), toate marcajele de cameră (două: stâlpi și capete, aproximativ o sută de camere în două apeluri), săgețile de evacuare (unul) și panglica (unul), mașinile (unul), copacii (un mesh de coroane pe formă și unul de trunchiuri), cortițele, cortul clopot, containerele, rulotele și parcelele din camping (câte un mesh pe fel), ghirlandele cu becuri instanțiate, ploile de lumină de pe sol (unul). Nu se creează obiecte noi în bucla de desenare: tot ce se mută se scrie pe obiecte existente, în apeluri de cadru, fără stare de interfață pe cadru (un test pe sursă interzice crearea de vectori, casete, unghiuri sau cuaternioni în bucla camerei). Starea de interfață se schimbă doar la evenimente de pointer, la departamentul ales, la un eveniment live și la date noi.

**H3D-29.** **Mișcare redusă.** Dacă sistemul cere mișcare redusă: harta pornește plată (H3D-23), iar dacă omul o pornește, 3D rulează „în repaus”: desenarea se face numai la cerere (la schimbarea stării sau a datelor, nu continuu); camera sare la vederea cerută (fără zbor, fără intro, fără tur, fără urmărire, fără derivă și fără paralaxă); siluetele nu se leagănă și nu se mișcă între planuri (cele care stau rămân la locul lor; cele de pe rute rămân înghețate în puncte repartizate de-a lungul rutei, după faza lor, fără bobbing); oamenii de tură nu se leagănă; fasciculele, spălarea scenei și peretele LED nu se mișcă (timp zero); marea, steagurile, trenul, mașinile, roata mare și copacii în vânt stau; săgețile de evacuare stau pe traseu; inelele de puls, de problemă și de anunț sunt statice sau lipsesc (anunțul lipsește); tranziția de lumină și tinta de scară sunt instantanee. Pe harta plată, un om care merge sare în 5 pași (H3D-41). Aspectul exact și ritmul animațiilor nu se verifică în teste.

**H3D-30.** **Bucla de desenare.** Cu animații, scena desenează continuu și se oprește cât timp fila e ascunsă (la revenire reia fără salt: un cadru lung se taie la 0,1 s). Fără animații, desenează un cadru doar când se schimbă starea sau modelul. Canvasul se creează fără antialiasing (îl face un pas de ecran), fără alfa, cu preferința pentru placa grafică puternică, cu umbre moi, câmp vizual 38, plan apropiat 1, plan îndepărtat 1 100, poziția de pornire = vederea de ansamblu implicită. Toate resursele (geometrii, texturi, materiale, mascarea) se eliberează la demontare.

**H3D-31.** **Lumina orei.** Lumina scenei urmărește ceasul simulat `HH:MM` al vederii (ilizibil sau lipsă: 20:30 = apus). Faze: ziua până la 19:00; apusul se instalează între 19:00 și 19:45 și ține până la 21:00; trece în noapte între 21:00 și 22:30; noaptea ține până la 05:00; între 05:00 și 06:30 trece în zi (netezire cubică). Valorile exacte la 5.12.1. Trecerile sunt line: de la un minut la altul diferența de intensitate a luminii emisferice și a gradului de întuneric este sub 0,08. La schimbarea orei lumina se mută spre noua stare în 1,1 secunde cu easing cubic (instantaneu fără animații). Fazele: „zi” (întuneric 0), „apus” (0,3), „noapte” (1; stele). Scena nu are altă sursă de lumină: fasciculele, spălările de lumină ale scenelor și lămpile urmăresc întunericul.

**H3D-32.** **Planul de mulțime e pur și determinist.** Același input (numerele din vederea de control, programul, locurile, aleile) dă același plan, octet cu octet; nimic nu citește un ceas sau o sursă aleatoare; „sămânța” e hash-ul zilei programului modulo 100 000. Același moment dă aceeași distribuție în două browsere; doar faza animației vine dintr-o sămânță. Algoritmul: 5.9.

**H3D-33.** **Cât înseamnă o siluetă.** O siluetă desenează `per_figure` oameni, ales ca **cel mai mic pas „frumos”** dintre 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100 care ține oamenii în plafon (nevoie = oameni / plafon; primul pas cel puțin egal cu nevoia; dacă nevoia depășește 100, 100). Exemple: 900 de oameni la plafon 20 000 → 1; 68 000 → 4; 82 000 → 5; 82 000 la 5 000 → 20. Numărul de siluete al fiecărei sarcini se împarte cu **metoda celui mai mare rest** (părțile întregi, apoi restul rămas merge la cele cu cea mai mare parte fracționară, la egalitate la cel cu indicele mai mic) astfel încât suma siluetelor este exact oamenii totali împărțiți la `per_figure`, rotunjiți. Valorile care adună 0 sau un total 0 dau zerouri.

**H3D-34.** **Conservarea oamenilor.** Oamenii numărați înăuntru în plan sunt oamenii din telemetrie: diferența este cel mult jumătate de siluetă pe sarcină plus 1% din cei dinăuntru; numărul de siluete nu depășește plafonul; suma siluetelor sarcinilor este numărul de siluete al planului. Cu terenul închis nimeni nu e înăuntru (sub 400 de siluete în total pentru cozi și ceilalți din afară). Cu o sursă live fără evenimente (toate numerele zero), planul are zero siluete, inclusiv fără campeni.

**H3D-35.** **Stabilitatea siluetelor.** Siluetele nu sar la fiecare pas de telemetrie (3 secunde): la un pas, mai puțin de 2% din siluete își schimbă sarcina. Un număr nou care schimbă toate sarcinile în același raport nu mută pe nimeni; o schimbare într-o sarcină mută doar siluetele de la marginile intervalului ei. O siluetă care își schimbă locul în aceeași sarcină merge de la locul vechi la cel nou (viteza 1,1 unități pe secundă, între 1,5 și 30 s); una nouă crește în 0,9 s.

**H3D-36.** **Evacuarea pe hartă.** Când vederea are o evacuare în vigoare (modulul 21): pe fiecare traseu al planului apare o panglică roșie „#eb2f33” (lățime 0,5, înălțime 0,06, la 0,22 deasupra solului, opacitate 0,55, deasupra altor straturi) și săgeți (con turtit 0,9 × 2,4 × 0,35, culcat, la 0,55 deasupra solului, același roșu) care aleargă spre ieșire cu 5 unități pe secundă, la distanța de 7 unități una de alta (cel puțin 2 pe traseu); pe fiecare ieșire care duce oameni apare un inel roșu de rază 7 · (0,9 + 0,6 · faza), unde faza = (0,7 · secunde) modulo 1, cu opacitatea (1 − faza) · 0,9. Cu mișcare redusă săgețile stau pe traseu și inelul e fix la opacitate 0,8. Mulțimea sectoarelor evacuate se rărește conform progresului (H3D-34 aplicat evacuării, 5.9.7).

**H3D-37.** **Probleme deschise.** La fiecare problemă din vedere apare pe locul ei (cele rezolvate se sting în câteva zecimi, vezi culoarea): un inel pe sol care pulsează (raza = baza × (0,8 + 0,7 · faza), baza după tip: scenă 10, sector 9, poartă 7, bar 5, stand 4, bloc sanitar 4,6, magazin 4,6, punct info 4, comandă 8, generic 5; ×1,4 la scena mare; faza = (secunde × (0,6 + 0,25 · gravitatea)) modulo 1; opacitatea = (1 − faza) · 0,95) și un semn „!” într-un cerc alb cu contur colorat, care plutește la înălțimea 13 (16 la scena mare) cu un balans de 0,5 · sin(2,4 · secunde). Culoarea: gravitate 1 albastru „#2c99d6”, 2 chihlimbar „#e8a010”, 3 stacojiu „#eb2f33”; o echipă pe drum albastru „#2c99d6”; rezolvată verde „#1f9d55” (și dispare cu o stingere lină, rata 3 pe secundă). Stacojiul este doar pentru ce e urgent.

**H3D-38.** **Anunțul.** Un anunț comandat din Event Control (pârghia de tip `anunt`, vie cel mult 4 800 ms de la start în raport cu momentul vederii) face ca de la scena cea mai apropiată de loc (sau de la scena însăși) să se întindă de trei ori câte un inel albastru „#5cb6e6” (decalaj de 650 ms, durata fiecăruia 3 200 ms, raza de la 4 la 50, opacitatea (1 − faza)^1,3 · 0,8). Cu mișcare redusă nu se desenează.

**H3D-39.** **Volum redus.** O pârghie `volum_redus` activă (până la un moment viitor, în timpul serverului) pe o scenă coboară fasciculele ei cu 75% și luminile de pe fermă cu 70%, iar spălarea ei cu 80%, cu o apropiere de 2 pe secundă (instantaneu fără animații).

**H3D-40.** **Peretele LED.** Peretele fiecărei scene arată un flux liniștit al culorii scenei (zgomot lent: viteze 0,05 și 0,03 pe axe; între 32% din culoare și culoarea amestecată cu alb 50%) și numele actului: „ACUM” cu numele artistului dacă un act cântă, altfel „URMEAZĂ” cu numele următorului, altfel gol; numele se scrie mare și alb (82 px, micșorat din 4 în 4 px până încape în 88% din lățime, minim 24 px), o dată la fiecare nume nou. Strălucirea = 0,8 + 0,9 × întunericul orei; o scenă stinsă se întunecă la 0,2.

**H3D-41.** **Oamenii trimiși merg pe alei.** Un om cu plasament (modulul 08) stă la locul lui de destinație (cu locul postului lui gol) și, cât timp are `moving_from`, `left_at`, `arrives_at`, merge de la locul de plecare la cel de sosire: drumul este ruta comună a celor două locuri pe graful aleilor (5.8.1) cu începutul și sfârșitul lui proprii; ora este ora serverului; progresul t = (acum − plecare) / (sosire − plecare), prins la 0 și 1, apoi netezit cu t²(3 − 2t) (lent la capete); o comandă **urgentă** (pentru o problemă de gravitate maximă) ajunge în **55%** din timp; mici abateri laterale ca grupul să nu meargă într-o linie: abaterea (perpendiculară pe traseu) = sin(π · t) × lanul omului, lanul = ((sămânța modulo 5) − 2) × 0,7, sămânța fiind hash-ul id-ului postului. Înainte de plecare stă la început, după sosire la sfârșit; nu se întoarce din drum. Mersul nu folosește un ceas propriu: poziția este o funcție a momentului cerut, deci nu poate devia de la date. La capete omul stă la un loc de stat stabil lângă locul respectiv: decalaj de cel mult 2,6 unități (unghi = (sămânța modulo 628) / 100 în radiani, raza = 2,6 × (0,55 + ((sămânța deplasată cu 3 biți) modulo 100) / 220)), același la plecare și la sosire. **Același mers îl folosesc harta plată și cea 3D.** Cu mișcare redusă, pe harta plată momentul se rotunjește în jos la începutul uneia din **5 părți egale** ale ferestrei de mers (omul stă și sare de 5 ori, începutul și sfârșitul rămân neschimbate).

**H3D-42.** **Cursorul de timp.** Momentul hărții este ora serverului a cursorului (ora browserului + diferența de ceas „skew” = momentul vederii − momentul primirii ei; cursorul comite „cursor − acum” drept skew). Cursorul oprit înseamnă același moment, deci aceeași poziție. La 1×, 10× sau 60×, ora serverului a cursorului merge de 1, 10 sau 60 de ori mai repede și poziția îl urmează: același moment al serverului dă aceeași poziție indiferent de viteza prin care s-a ajuns acolo (ex.: fereastră de 40 s, la 10× după 2 s progresul e 0,5; la 60× după 1 s omul a ajuns). Vederea de control se reîmprospătează o dată la **3 000 ms**.

**H3D-43.** **Harta plată rămâne aceeași poveste.** Pe harta plată, un om cu plasament apare la destinație (cu golul la locul lui), iar cei fără plasament nu se mută; la rechemare ajung acasă; un om care merge **nu e desenat și în inelul lui**; cei care rămân în inelul locului nu își schimbă locul când sosesc oaspeți (inelele plate: un loc ține întâi oamenii postului lui, inclusiv pe cei plecați, apoi oaspeții). Mersul plat folosește aceleași două funcții ca 3D (fereastra de mers și poziția pe rută), aceeași rută pe alei (punctele dintre capete sunt cele ale rutei comune) și aceleași capete proprii. Poza paginii e veche: adevărul vine din plasamentele aduse de sondaj. Raza inelului plat în unități de dispunere: scenă 6,4, sector 5, poartă 3,6, bar 3,1, stand 2,7, bloc sanitar 3, magazin 3, punct info 3, comandă 6.

**H3D-44.** **Camerele simulate.** Când comutatorul „camere” din panoul QM e pornit, fiecare cameră din registru (cel puțin 50, în demo cam o sută) are pe hartă un **stâlp** (cilindru de rază 0,1, înălțime 2,4, 6 laturi, albastru „#2c99d6”, opacitate 0,55) și un **cap** (con de rază 0,7, lungime 1,9, 8 laturi, albastru plin) la înălțimea 2,6, întors în direcția camerei: întoarcerea = atan2(sin d, −cos d) pentru direcția d în grade în sens orar de sus (sus pe hartă este −z). Cu comutatorul oprit nu se desenează nimic (`data-camera-markers` = 0), cu el pornit numărul markerilor este exact numărul camerelor din registru. Camera despre care vorbește QM are în plus un **con** pe sol: un evantai de 24 de felii din locul camerei, cu raza = domeniul × 1,2 (domeniul în unități de dispunere × 120 / 100) și unghiul de câmp al camerei, centrat pe direcția ei, la înălțimea 0,4 (26 de vârfuri: centrul și 25 de puncte de contur); umplere albastră cu opacitate 0,3 și contur; plus un inel de rază 2,2 la locul camerei. Conul se șterge când răspunsul următor nu mai e despre o cameră. Nimic din ele nu se poate selecta cu mouse-ul. Eticheta „cameră simulată” însoțește mereu un con.

**H3D-45.** **Heatmap-ul locației.** Doar cât stratul e pornit și are celule (de cel puțin 20 de oameni fiecare, modulul 25): un câmp de densitate neted pe sol (foaie de 140 × 140 unități, câmp de 192 × 192, textură 512 × 512, la înălțimea 0,14, mereu sub etichete): fiecare celulă adaugă o ridicătură gaussiană cu abaterea max(0,62 × latura celulei, 2 unități de câmp) și greutatea n / max(n); culoarea urmează o rampă luminos-întunecat pe verde: 0 „#fbe9a6” (paie), 0,35 „#f4a05c” (caisă), 0,7 „#c94670” (roz închis), 1 „#4e1c68” (prună); opacitatea = min(0,86, k^0,7 · 1,05). Se face la schimbarea celulelor, nu pe cadru. Fără celule nu se desenează nimic. Textul „Heatmap locație: {pct}% acoperire ({sursă})” / „Location heatmap: {pct}% coverage ({source})” sau „Heatmap locație: fără date” / „Location heatmap: no data” apare în antet (modulul 08, `heat-label`).

**H3D-46.** **Legenda nu minte.** Legenda numește doar ce e pe hartă (3.1.9); siluetele sunt declarate o estimare; heatmap-ul declară procentul observat; datele simulate sunt etichetate „simulate” în legendă. Nicio cifră a hărții nu poartă un număr inventat: orice număr vine din date.

**H3D-47.** **Harta nu scrie.** Niciun fișier al hărții nu importă acțiuni de server, clientul de scriere al controlului, magazia sau jurnalul (un test pe sursă o cere). Starea ecranului complet trăiește în adresă.

**H3D-48.** **Decorul.** Decorul (marea, plaja, barcile, drumurile, calea ferată cu tren, trecerea, gara, parcările, heliportul, stația de autocare, drop-off, campingul, corturile de control, ghișeul de bilete, aleile, sensurile giratorii, parcul de distracții, Hype Play, domurile, roata, turnul cu cablu, terenurile, spitalul, zonele VIP, magazinul, punctele medicale, top-up, bancomatele) se desenează numai pentru dispunerea „beach-please-2026”; dispunerea „generic” nu are decor. Decorul nu se poate selecta și nu primește clic; nu este în structură. Numele decorului apare doar de aproape, cu excepția „sea”, „camping”, „parking” și „station”, numite și de departe. Detalii la 5.12.

**H3D-49.** **Accesibilitate.** Pânza are rol „img” și o etichetă; cadrul hărții are rol „group”, etichetă și scurtături; în varianta simplă, fiecare loc are un link ascuns vizual (3.3); orice se poate face cu mouse-ul se poate face cu butoane și taste (mutare, zoom, ansamblu, ecran complet, tur, calitate, legendă). Eticheta de hover are rol „status”. Textele nu au linii lungi de pauză.

**H3D-50.** **Sectoarele ca tentă.** Un sector arată cât de plin e: culoarea (nuanța între 150, verde, și 0, roșu) = HSL((150 − 150 · k) / 360, 0,85, 0,5) cu k = clamp((umplere − 0,45) / 0,5, 0, 1), cu opacitatea 0,07 + 0,3 · k (zero fără vedere de control); umplerea citită se apropie de valoarea nouă cu rata 1,6 pe secundă (instantaneu fără animații).

**H3D-51.** **Fără numere, fără desen operațional.** Fără vedere de control nu se desenează mulțime, tentă de sector, inele de problemă, anunț, mers, scene liniștite, peretele LED fără nume (rămâne fluxul), evacuare; fără ele harta e complet utilizabilă pentru a alege locuri.

### 5.2 Ce hartă se arată și cum pornește

#### 5.2.1 Decizia, în ordine (regula H3D-23)

| Intrare | Rezultat |
|---|---|
| WebGL încă neîntrebat (nul) | plat, motiv „în așteptare”, animat nu, 3D oferit nu |
| WebGL indisponibil | plat, motiv „fără WebGL”, 3D oferit nu |
| Eroare de canvas | plat, motiv „eroare de canvas”, 3D oferit nu |
| Alegerea omului este `plat` | plat, motiv „alegerea omului”, 3D oferit da |
| Mișcare redusă cerută și alegerea nu e `3d` | plat, motiv „mișcare redusă”, 3D oferit da |
| Altfel | 3D; animat = mișcarea redusă nu e cerută; 3D oferit nu (nu e nevoie) |

WebGL este disponibil când browserul poate crea un context `webgl2` sau, dacă nu, `webgl`; contextul de probă se eliberează imediat; rezultatul se ține în memorie pentru toată pagina. Preferința de mișcare redusă este media query-ul „prefers-reduced-motion: reduce” și se urmărește: dacă omul o schimbă din sistem, harta se reevaluează fără reîncărcare. Pe server (și la hidratare) harta plată e desenată; 3D apare după primul cadru în browser.

#### 5.2.2 Eroare și context pierdut (H3D-25)

1. Orice eroare aruncată în scenă este prinsă de învelișul de erori, care o raportează paginii o singură dată; pagina setează „eroare de canvas” și harta plată o înlocuiește.
2. La evenimentul de pierdere a contextului grafic se oprește comportamentul implicit al browserului (ca să poată reveni), se arată „Imaginea s-a întrerupt, o refac. Dacă nu revine, trec pe harta plată.” și pornește un temporizator de 4 000 ms. La evenimentul de restaurare temporizatorul se oprește, mesajul dispare și scena cere un cadru nou. Dacă temporizatorul expiră, se raportează eroare de canvas. Temporizatorul se curăță la demontare.

#### 5.2.3 Mișcare redusă (H3D-29)

Cu mișcare redusă hărții i se oferă „Pornește harta 3D” (3.1.7) și, în Event Control, nota „Ai cerut mai puțină mișcare, așa că arăt harta plată.” (3.1.10). Dacă omul acceptă (alegerea `3d`), harta e 3D cu animații oprite (în repaus). O alegere `plat` rămâne `plat`.

#### 5.2.4 Încărcarea

Scena 3D și bibliotecile ei (three, react-three-fiber, drei, postprocessing; vezi [../02-stack-si-conventii.md](../02-stack-si-conventii.md), „Biblioteci de declarat”) se încarcă **numai** când harta 3D pornește (încărcare la cerere, fără randare pe server). Cât timp se încarcă, în locul scenei se vede harta plată desenată de pagină. Nu se încarcă niciun model, nicio imagine și niciun font de pe disc pentru scenă: texturile se pictează pe un canvas (sol, etichete, perete LED, rampa heatmap-ului, copertina dungată, bazinele de lumină).

### 5.3 Compoziția scenei și fiecare obiect

#### 5.3.1 Ordinea straturilor și materialele

De jos în sus: cerul (cupolă), iarba din jur, terenul (textură), decorul, zonele și gardurile, bazinele de lumină, heatmap-ul, locurile, copacii, palmierii, ghirlandele, mulțimea, oamenii de tură, liniile de lumină, inelul de selecție, problemele, anunțurile, traseele de evacuare, camerele, inelele de puls, etichetele (mereu deasupra, fără test de adâncime), apoi efectele de ecran (5.12.2). Materialele sunt mate, „de lut” (rugozitate 0,55 la 0,95, metal 0 la 0,5 doar la fermă); lămpile sunt materiale fără iluminare cu culoare caldă mată ziua și strălucitoare noaptea (culoarea de bază × k × (zi + (1 − zi) × întuneric), zi între 0,3 și 0,6 după obiect), astfel că doar luminile serii depășesc pragul bloom (1,02); ziua scena e mată.

Lămpi: caldă „#ffc27a”, chihlimbar „#ffb84a”, rece „#8fd3ff”, mentă „#7be0c0”. Culori de bază: punte „#e3e7ee”, metal „#b6bfcb”, închis „#414a58”, lemn „#c9ad94”. Nisip „#eee3c9” și „#cfc19f”, iarbă „#cbd6b6”, iarbă din jur „#cfd9bb”.

#### 5.3.2 Solul

Doi pereți: un plan imens 1 800 × 1 800 la −0,05 în „#cfd9bb” și deasupra, planul terenului de 140 × 140 unități cu o textură pictată de 1 536 × 1 536 pixeli (sămânța aleatoare 2026): culoare de bază „#cbd6b6”; 70 de pete largi (rază (6 + 16 · aleator) unități, luminoase rgba(240,248,222,0,10) sau întunecate rgba(150,176,128,0,09), jumătate-jumătate); benzi de cosit lat de 8 unități, alternând rgba(240,250,220,0,035) și rgba(60,100,60,0,03); 14 000 de granule fine; peste ele tentele cadranelor, hsla(nuanța, 38%, 66%, 0,05), pe dreptunghiul fiecărui cadran; **plaze** de nisip cu gradient radial (rgba(238,226,196,0,95) la centru, 0,82 la 55% din rază, 0 la margine) sub fiecare scenă (rază 19 la scena mare, 13 la celelalte), clădirea de comandă (11) și poartă (8); **aleile** (cele din 5.8 și din 4.4.3) ca benzi cu margini moi, desenate de două ori (lat 2,9 unități cu rgb(214,196,150), solid 0,5, apoi 2,1 unități cu rgb(238,226,196), solid 1), fiecare în patru treceri cu lățimi 1,9 / 1,55 / 1,25 / 1,0 ale lățimii date; la margini textura se topește în iarba din jur (gradient radial de la 40% la 50% din lățime). Un clic pe sol cât timp un loc e deschis cheamă vederea de ansamblu (H3D-12).

Căile dintre locuri (liniile de nisip din model): de la fiecare poartă la un nod central (media standurilor, 5 unități mai sus, sau (0, 10) fără standuri) printr-un punct mijlociu îndoit lateral cu 3 unități (alternând semnul de la o poartă la alta), și de la fiecare scenă aflată la mai mult de 6 unități de nod, cu o îndoire de 4 unități (semn alternat). Cu zero standuri și zero porți: nicio cale.

#### 5.3.3 Cadrane, zone și garduri

- **Cadranele**: câte un dreptunghi pe sector. Dacă toate sectoarele au `rect`, cadranul este acel dreptunghi (convertit în lume); altfel patru cadrane în sferturi după poziția sectorului (x ≥ 50 dreapta, z ≥ 50 jos). Nuanțele: 210, 150, 40, 290 după indice. Cu terenul generic: 4 cadrane.
- **Zonele** (contururi): fiecare zonă are un contur ridicat la 0,03 peste sol; opacitatea conturului 0,22 în repaus și până la 0,92 la hover/selectat, culoare albastră „#2c99d6” (mai strălucitoare la hover); o zonă selectată (sau deschisă) se ridică la 0,7 și are o lumină pictată: umplere rgba(44,153,214,0,20) și contur strălucitor (două treceri 3 px și 2 px, strălucire 22 și 8 px) pe o textură de cel mult 1 024 px (6 px pe unitate, cu 5 unități de margine); perimetrul are doar o umplere de 4% la hover. Hover pe o zonă (care nu e punct de lucru) o scoate în evidență (0,5), selecția (1). Un sector se tentează (H3D-50).
- **Gardurile**: șine subțiri pe două tonuri: „main” (înălțime 0,62, grosime 0,06, culoare „#c3c9d1”, stâlp „#aab1bb”) și „light” (0,5, 0,045, „#c9cdd3”, stâlp „#b3b8c0”); stâlpii cu 10% mai înalți decât șinele și cu lățimea de 1,2 ori grosimea. La fiecare scenă, segmentele gardului „main” al căror mijloc cade la 4 până la 40 de unități în fața scenei și la mai puțin de 2,6 unități lateral sunt scoase (culoar liber spre turnul FOH). Un mesh instanțiat pentru șine și unul pentru stâlpi pe ton.

#### 5.3.4 Scena (fiecare scenă, în culoarea ei)

Dimensiuni după `size` (lățime w, adâncime d, înălțimea peretelui LED h): `mare` 19 × 9,5 × 7; `medie` 13 × 7 × 5; `acoperita` 9 × 6 × 3,4; `platforma` 6 × 4 × 2,2. O scenă fără `size` este tratată ca `mare` dacă e scena mare, altfel ca `medie` (cum sunt toate scenele dispunerii generice). Înălțimea fermei: h + 0,8 (platformă) sau h + 2,2. Puntea are înălțimea 0,8. Totul se desenează în sistemul local al scenei (fața spre +z), apoi se întoarce după H3D-05. Elemente:

1. **Puntea**: cutie rotunjită w × 0,8 × d (rază 0,12), „#e3e7ee”, cu o margine luminoasă în culoarea scenei (1,5×) pe fața din față.
2. **Zidul din spate**: cutie rotunjită 0,94·w × (h + 0,7) × 0,5, „#414a58”, la z = −d/2 + 0,45, și **peretele LED**: plan de 0,86·w × h, în fața lui, la z = −d/2 + 0,74 (H3D-40).
3. **Aripi**: două panouri înclinate cu 0,5 radiani (≥ 1,2 lățime, 0,82·h înălțime, 0,3 grosime) la x = ±(w/2 − 0,1), cu o față luminoasă în culoarea scenei.
4. **Acoperișul** pe fermă: placă rotunjită (w + 1,4) × 0,55 × (d + 0,8), puțin înclinată (0,03 rad), la înălțimea 0,8 + înălțimea fermei + 0,5; „#f4f6f9” (scena acoperită: metal „#b6bfcb”); 4 stâlpi de ferm (0,34 × (înălțimea fermei + 0,5) × 0,34, metal) în colțuri și 2 grinzi transversale (grosime 0,22, lungime w − 0,4) la înălțimea fermei și cu 1,3 mai jos.
5. **Lumini de ferm**: sfere de scară 0,28 pe grinda de sus (7 la scena mare, 2 la platformă, 4 la restul), în culoarea scenei cu nuanța deplasată cu 0,07 pe sferă, saturație 0,9, luminozitate 0,6, ×1,7 (mai slabe ziua: factor 0,3 + 0,7 × întunericul; scad cu volumul redus).
6. **Difuzoare**: două turnuri de câte 3 cutii rotunjite (1,7 − 0,1·nivel × 1,3 × 1,5, „#414a58”) la x = ±(w/2 + 1,6), z = d/2 − 1.
7. **Turnul FOH** în public, la z = d/2 + 19 (scena mare), + 7 (platformă) sau + 12 (rest): patru stâlpi 0,14 × 2,8 × 0,14 la ±1,5, un acoperiș 3,8 × 0,3 × 3,8 la 2,85 și o consolă 2,6 × 0,9 × 2,6 „#414a58” la 1,2.
8. **Bariera**: panouri 1,6 × 0,64 × 0,05 „#c3c9d1” la z = d/2 + 2,6, pas 1,7, câte max(4, parte întreagă din (w + 5) / 1,7), lăsând liber un culoar de 2,4 de o parte și de alta a axei (|x| > 2,4).
9. **Spălarea scenei**: un disc luminos (aditiv, textură radială) de 0,62·w × (9 pe scena mare, 6 altfel) la z = d/2 + 9, care se plimbă încet peste public (x = sin(0,32·t + faza) · w · 0,32; z = d/2 + 9 + 3 · sin(0,21·t + 2·faza)); culoare în două nuanțe vecine (HSL cu nuanța scenei ± 0,06·sin(0,17·t + faza), saturație 0,42, luminozitate 0,62 × 0,95), opacitate = 0,5 × întunericul orei (invizibilă ziua); scade cu 80% la volum redus.
10. **Fascicule**: 4 (scena mare), 1 (platformă), 3 (rest): conuri translucide aditive (rază 0,1 sus, 2,3 jos, lungime 20, opacitate 0,55, culoarea scenei amestecată 55% cu alb) prinse de grinda de sus la x = (i − (n−1)/2) · w / (n + 0,5), z = d/2 − 0,8; rotația x = −0,62 + 0,3 · sin(0,37·t + faza + 1,7·i), rotația z = 0,55 · sin(0,27·t + 1,3·faza + 2,1·i) + (i − (n−1)/2) · 0,22; scara = (1 − 0,75 · liniștea) · (0,06 + 0,94 · întunericul): ziua abia se văd. Faza scenei = hash(id) modulo 628 / 100.
11. **Stinsă** (locul `dim`): tot materialul scade la 0,2 (H3D-09), cu excepția lămpilor și a peretelui LED, care se atenuează separat.

Zona de lovire: H3D-12. Hover ridică scena cu 0,25.

#### 5.3.5 Celelalte locuri

| Tip | Forma (în sistemul local, fața spre +z) | Lumini |
|---|---|---|
| Poartă (`poarta`) | doi stâlpi 0,8 × 5,2 × 0,8 „#e6eaf0” la x = ±3,2; arc (torus pe jumătate, rază 3,2, tub 0,32) la înălțimea 5,2; fața arcului luminoasă caldă (k 1,6) la z = 0,62; culoare de scanare: 4 benzi (2 la „fast lane”, detectat după „fast” în nume sau etichetă) de 0,5 × 1,2 × 1,5 „#cfd6df”, repartizate pe 5,2 unități, fiecare cu un indicator verde mentă 0,32 × 0,06 × 0,4 la 1,22; placă de nisip 8,6 × 0,12 × 3 „#dcd2bb” | caldă și mentă |
| Bar (`bar`) | cutie lemn 3,2 × 1,8 × 2,6; 4 stâlpi metal 0,14 × 2,6; placă 3,7 × 0,16 × 3,3 „#f2f4f7” la 2,75; acoperiș piramidal 2,8 × 1,5 × 2,4 „#e0959a” (strălucire proprie 0,18) la 3,3; tejghea luminoasă caldă 3,3 × 0,14 × 0,7 la 1,15 | caldă, chihlimbar |
| Bloc sanitar (`bloc_sanitar`) | cabină 3 × 2,8 × 2,3 „#9fb4cc” (metal ușor); trei uși 0,72 × 1,9 (cea din mijloc mai întunecată); placă luminoasă rece 3,1 × 0,14 × 2,4 sus; semn 0,55 × 0,55 la 0,95 | rece |
| Magazin (`magazin`) | cutie „#e3e7ee” 3,4 × 2,4 × 2,2; vitrină caldă translucidă (0,8) 3,0 × 1,6 la 1,2; copertină violet „#b7a2e3” 3,7 × 0,16 × 1,1 (strălucire 0,35) la 2,5 | caldă |
| Punct info (`punct_info`) | stâlp 0,34 × 2,6 × 0,34 „#7e98a6”; inel mentă (torus rază 1,05) la 2,7, care se rotește cu 0,8 rad/s și urcă și coboară cu 0,12 (frecvență 1,4); talpă luminoasă mentă | mentă |
| Clădirea de comandă (`central`) | corp 11 × 3,2 × 7 „#c9d1dc”; etaj 7,6 × 1,6 × 4,8 „#dfe5ec” la x −0,8; benzi luminoase chihlimbar (10 × 0,55) și caldă (6,8 × 0,4); antenă (stâlp 0,14 × 5,2 la x 3,4) cu bară 1,5 și un far (sferă) care pulsează roșu „#ff5a4a”: scară 0,3 + 0,16 · k, k = 0,55 + 0,45 · max(0, sin(2,6 · t)), culoare ×(0,8 + 1,4 · k) | chihlimbar, caldă, roșu |
| Sector (`sector`) | fără clădire: două inele pe sol (scară 3,2 și 1,4), o coloană luminoasă 0,1 × 1,8 și o sferă de 0,34 la 2, toate în culoarea cadranului: hsl(nuanța, 85%, 62%) | culoarea cadranului |
| Generic | H3D-03 | liliachiu |

Stand (`stand`): nu se desenează individual, ci toate odată (5.3.6).

Toate locurile se ridică la hover și se atenuează când sunt stinse (H3D-12, H3D-09); un material marcat „nu se atenuează” (lămpile) se ajustează singură.

#### 5.3.6 Standurile (instanțiate)

Trei mesh-uri instanțiate pentru toate standurile: **corp** (cutie 2,6 × 1,7 × 2,0 lemn la 0,85), **copertină** (cutie 2,9 × 0,08 × 1,5, înclinată 0,42 rad, la 2,0, z 1,15, cu o textură dungată alb „#ffffff” și „#5a4a58” în 8 dungi, culoarea copertinei = nuanța din secvența 8, 38, 335, 188, 52 (după indice), saturație 0,75, luminozitate 0,58), **tejghea** (2,5 × 0,1 × 0,5 „#f4ead3” la 1,12, z 1,25). Un stand stins are culoarea la 0,2; hover îl ridică cu 0,5, selectat cu 0,2. Hover și clic folosesc numărul instanței, mapat pe punctul de lucru. Standurile nu au întoarcere (nu se rotesc).

#### 5.3.7 Copaci, palmieri, ghirlande, bazine de lumină

- **Copaci** la marginile terenului: generator cu sămânța 32 485 (7ee5 în hexazecimal), maximum 54 de copaci din cel mult 170 de încercări; la fiecare încercare se trag, în ordine: latura (una din patru: nord, sud, vest, est), poziția de-a lungul laturii (între −78 și 78) și adâncimea (între 64 și 78 de unități de la centru, adică jumătatea terenului + 4 plus până la 14); la acceptare se trag scara și rotația; se resping punctele la mai puțin de 11 unități de o poartă și la mai puțin de 5 unități de alt copac; cu decor (dispunerea Beach) se resping și punctele din apă (x mai mare ca 52), pe linia ferată (x mai mic ca −58) sau în drum (z mai mic ca −56). Scara 0,8 la 1,7, rotația aleatoare. Trei forme repartizate după indicele copacului modulo 3: rotundă (icosaedru cu 2 subdiviziuni, 1,9 × 1,7 × 1,9, centrul la 2,6, trunchi 2,0 înălțime), înaltă (aceeași formă, 1,35 × 2,6 × 1,35, centrul la 3,3, trunchi 2,0) și pin (con cu 10 laturi, 1,8 × 4,6 × 1,8, centrul la 3,5, trunchi 1,2), toate înmulțite cu scara copacului; trunchi lat de 0,22 × scara; coroane în „#7fae79”, „#8fb884”, „#6fa56f” (după indice modulo 3, × 0,85 la 1,075), trunchi „#9c8068”. Copacii se leagănă în vânt: la fiecare vârf, deplasarea pe x = (sin(1,3·t + 0,21·x + 0,17·z) + 0,5·sin(2,7·t + 0,4·x)) × tăria × înălțimea vârfului și pe z = cos(1,1·t + 0,23·z) × 0,6 × tăria × înălțimea, cu tăria 0,03 la coroane și 0,012 la trunchi (0,02 la palmieri); fără animații t = 0.
- **Palmieri**: patru lângă fiecare scenă, câte doi pe fiecare parte, în față: pe parte (−1 sau +1) și pe rând k (0 sau 1) la x local = parte · (jumătatea lățimii scenei + 3,5 + 2,6·k) (jumătate = 12 scena mare, 6 platforma, 9 rest), z local = 2,5 + 3,5·k. Trunchi 0,1 la 0,2 × 4,4 „#b39a80” și 8 frunze (elipsoide 1,5 × 0,07 × 0,34 înclinate −0,45) „#79ae78”; scara 0,85 + ((i·13) modulo 7) / 20; leagăn 0,02.
- **Ghirlande**: dreptunghiul standurilor (minimul și maximul lui x și z) lărgit cu 5 unități pe fiecare latură are 6 stâlpi: cele patru colțuri și mijlocul laturilor de sus și de jos (x mijloc = media lui x minim și maxim); 7 șiruri: nord stânga-mijloc și mijloc-dreapta, sud la fel, cele două laturi verticale (colț nord-vest la colț sud-vest, colț nord-est la colț sud-est) și un șir transversal prin mijloc. Un șir atârnă în arc (parabolă cu lăsarea de 1,2 pe mijloc, la înălțimea stâlpilor), ca un tub subțire (rază 0,035, „#6a5a7a”) cu becuri sferă de rază 0,17 la fiecare 1,7 unități (cel puțin 6), în „#ffd27a”, „#ffb25b”, „#ff9ad0” alternând, ×1,8. Stâlpii: cilindri de 0,13 lățime și 5,4 înălțime, metal. Fără standuri nu există ghirlande.
- **Bazine de lumină** pe sol (disc luminos aditiv, mereu cald, nu colorat): scenă 24 (principală) / 16, comandă 13, poartă 10, bar 7, stand 4,6, bloc sanitar 5, magazin 5, punct info 5, sector nimic, alt tip 5; culoare „#ffe1b8” (scenă), „#f3e7cf” (bloc sanitar, punct info), „#ffc88a” (comandă), „#ffcf99” (rest); plus câte unul în fiecare stâlp de ghirlandă (rază 8,5), unul la fiecare 13 unități pe aleile (rază 5, „#ffd7a0”) și bazine la camping (5, rază 11), parcări (rază 8), roată (12), parc de distracții, spital, VIP, corturi, ghișeu, stația de autocare, top-up, magazin (rază 7). Opacitatea totală = 0,03 + 0,97 · întunericul (ziua abia se văd); un loc stins le are la 12%.

#### 5.3.8 Umbre

Soarele aruncă umbre moi (raza 4, părtinire −0,0003, părtinire normală 0,35) pe o hartă de umbră de dimensiunea treptei (2 048 sau 1 024 px), cu camera de umbră ±92 unități, plan apropiat 10, plan îndepărtat 420. Aruncă umbre obiectele solide și luminate (scene, clădiri, copaci, corturi, mașini, oamenii de tură); primesc umbre toate cele luminate; nu aruncă și nu primesc: ce luminează, ce e transparent, ce e plat sau cerul; un obiect marcat să nu arunce umbră (mulțimea, care o gestionează singură) e lăsat în pace. Se recalculează la schimbarea numărului de locuri, copaci sau elemente de decor.

### 5.4 Oamenii de tură: pe cadru

La fiecare cadru, pentru fiecare om: (1) scara țintă (H3D-08), apropiată cu 18%; (2) locul: pozitia pe inel sau, dacă are plasament, mersul sau poziția de stat (5.8.3); (3) matricea corpului și a capului. Se păstrează matricea de lovire (sferă de rază 1 la înălțimea 0,7 deasupra locului de pe inel, invizibilă) pentru hover și clic: **zona de lovire stă pe locul de pe inel, nu urmărește omul care merge**. Culorile (vestă și cap) se scriu la schimbarea oamenilor sau a departamentului. Numărul oamenilor aflați acum între două locuri se scrie în `data-people-walking` când se schimbă. Grupul de oameni care merg alimentează urmărirea camerei (H3D-22).

### 5.5 Camera și controalele

#### 5.5.1 Limite
Vezi H3D-14. Câmp vizual 38°, plan apropiat 1, plan îndepărtat 1 100. Boundary de zbor: x −160 la 84, z −76 la 74, înălțime 0 la 10; caseta de mutare PAN: ±74.

#### 5.5.2 Vederea de ansamblu și intrarea
Vezi H3D-15 și H3D-16. Butonul „Vedere de ansamblu” crește un contor la fiecare apăsare; schimbarea contorului readuce camera în vederea de ansamblu, renunță la vederea mutată a omului și, în Event Control, readuce nivelul paginii la festival.

#### 5.5.3 Zborul la un loc
Vezi H3D-17. Când adresa deschide un loc (`loc`), camera zboară la el; când se schimbă locul sau lățimea panourilor care acoperă harta, camera se reîncadrează (cu animații, 0,75 s; fără, salt). Panoul din stânga (locul) și cel din dreapta (QM) sunt date în pixeli de pagină; harta le transformă în procente din lățimea pânzei, cel mult 60% fiecare, și încadrează în banda liberă dintre ele.

#### 5.5.4 Încadrarea unei zone
Vezi H3D-18. Când adresa deschide o zonă, camera încadrează conturul ei; zona deschisă dă identificatorul „zona:<id>”.

#### 5.5.5 Taste și butoane
Vezi H3D-19 și 3.1.6. Pe harta plată aceleași taste mută foaia (H3D-19 se aplică identic: viteza este 0,5 din lățimea vederii pe secundă).

#### 5.5.6 Rotița și ciupitul
Vezi H3D-19, ultima parte; butoanele „+” și „−” folosesc factorii 0,74 și 1,35 și animă distanța (salt fără animații). Cu rotița pe hartă, evenimentul rotiței este oprit (nu derulează pagina) doar când zoom-ul se aplică.

#### 5.5.7 Turul
Vezi H3D-21.

#### 5.5.8 Gesturi, derivă și paralaxă
Vezi H3D-20. În plus: la o atingere, un deget mută, două degete apropie și rotesc. Un clic nu se socotește dacă pointerul s-a mișcat mai mult de 4 px. Cu animații, harta are o **paralaxă** discretă: la 0,9 s după ultima atingere, vederea se înclină ușor spre pointer (azimut −0,05 × x și polar 0,02 × y, cu o apropiere de 2,5 pe secundă) și, dacă nu e deschis niciun loc și nimeni nu atinge harta, după 7 secunde de repaus **derivă** foarte încet (rotire de 0,012 · cos(0,06 · secunde) · dt radiani, cam o cincime de radian în fiecare direcție, niciodată un tur întreg). Derivă și paralaxă nu există fără animații.

#### 5.5.9 Comenzile de pe telefon (telecomanda)
Doar pe ecranul de scenă (modulul 34), laptopul care a „activat” ecranul oferă hărții comenzi de la telefon: `overview` (vedere de ansamblu), `zoom-in` și `zoom-out` (aceleași mutări ca butoanele), `tour` și `tour-stop` (pornește sau oprește turul, numai dacă nu merge deja, respectiv numai dacă merge), `follow` (șterge opririle urmăririi) și `fly:<id>` (deschide locul `<id>`, ca un clic: pagina schimbă adresa în `/control?...&loc=<id>`). Un test de browser verifică: „Zboară la barul 6” de pe telefon duce adresa laptopului la `loc=bar-6`, iar „Vedere de ansamblu” o scoate.

### 5.6 Performanță și calitate

#### 5.6.1 Treptele (H3D-27)
Tabel: vezi H3D-27. Treapta 2 (Auto la start) are plafon 20 000; „Înaltă” 25 000; „Economică” 5 000; cel mai ieftin pas al scării e tot 5 000. Plafonul schimbă `per_figure` (H3D-33), deci numărul de siluete afișate, nu numărul de oameni.

#### 5.6.2 Guvernatorul
Vezi H3D-27. Coborârea de treaptă schimbă: plafonul de siluete, rezoluția umbrei, ocluzia ambientală (înaltă: calitate medie, intensitate 2,4; joasă: calitate joasă, rezoluție pe jumătate, intensitate 1,8; oprită: dezactivată), raportul de pixeli și tilt-shift-ul.

#### 5.6.3 Randarea software (H3D-26)
Pornire directă pe treapta cea mai joasă și o așteptare mai lungă înainte ca pagina să mai răspundă la altceva este exact motivul: un cadru de o secundă blochează pagina.

#### 5.6.4 Bugetul de apeluri de desenare și instanțierea
Vezi H3D-28. Regula de lucru: **numărul de obiecte repetate nu crește numărul de apeluri**. Zece standuri costă 3 apeluri, nu 30; o sută de camere costă 2; zeci de mii de siluete costă 3 apeluri (aproape, departe, umbra rotundă). Pentru siluete, poziția fiecăreia se calculează în vertex shader din timp și din câteva numere (loc sau rută plus fază), nu pe firul principal (5.9.6). Numărul de apeluri și de triunghiuri se poate citi în dezvoltare pe obiectul de randare expus în fereastră (doar în afara producției).

#### 5.6.5 Bucla și fila ascunsă
Vezi H3D-30. În repaus (fără animații) desenarea se cere la schimbarea stării, modelului sau datelor; orice schimbare de stare (hover, selecție, plan nou, schimbarea departamentului) cere un cadru.

#### 5.6.6 Resurse
Geometriile partajate (cutie, cilindru, piramidă, con cu 7 laturi, sferă 14 × 10, capsulă, disc cu 40 de laturi, inel 64 de laturi cu razele 0,92 la 1, semicerc de arc, halou, fascicul, coloană) se construiesc o singură dată pentru scenă și se eliberează la demontare, la fel texturile (bazin de lumină, copertină, perete LED, siluete, etichete, heatmap) și mascarea zonei.

### 5.7 Adrese și anunțuri către pagină

Harta nu schimbă adresa ea însăși în Event Control: anunță pagina prin trei apeluri (loc ales, persoană aleasă, un nivel mai sus/vedere de ansamblu), iar pagina scrie `?zona=` și `?loc=`. În varianta simplă, harta apelează direct: loc → `/consola?punct=<id>` plus `&dep=<id>` dacă un departament e ales (id-ul codificat pentru adresă); persoană → `/consola/post/<id>` (id codificat; „p 1” devine „p%201”); înapoi la tot terenul → `/consola` sau `/consola?dep=<id>`; toate fără derulare. Harta plată deschide aceleași panouri.

### 5.8 Mersul pe alei

#### 5.8.1 Graful aleilor
Din liniile de tip „alee” ale decorului (în coordonate de lume, 9 linii la Beach) se construiește un graf: (1) două alei se unesc acolo unde se încrucișează (intersecție de segmente: se taie ambele segmente în punctul de intersecție); (2) capătul unei alei aflat la cel mult 3 unități de altă alee se alipește de cea mai apropiată (dacă distanța e peste 0,05): segmentul vizat se taie acolo și capătul se leagă; (3) nodurile la mai puțin de 0,25 unități se contopesc; (4) muchiile sunt bucățile de alee dintre noduri, cu greutatea lungimii; aleile care nu ating nimic rămân insule și rutele nu le folosesc. Pe Beach, cel puțin 60% dintre noduri sunt o singură rețea conectată. Fără alei (dispunerea generică) graful e gol.

#### 5.8.2 Ruta între două puncte
Se alege cea mai apropiată muchie de fiecare capăt; dacă oricare e la mai mult de 22 de unități, ruta este linia dreaptă (două puncte). Altfel se adaugă două noduri (pe muchia cea mai apropiată de plecare și pe cea de sosire) și se caută cel mai scurt drum (Dijkstra pe greutăți). Fără drum sau dacă drumul e mai lung de **2,4 × distanța în linie dreaptă + 30**, ruta este linia dreaptă. Ruta rezultată este [capătul 1, punctele de pe alei, capătul 2]; punctele dintre capete stau pe alei (la cel mult 0,5 unități) și lungimea ei este sub 2,4 × linia dreaptă + 30. De la un colț la altul, pe Beach (de exemplu de la (10,39) la (86,62) sau de la (2,1) la (24,57)), ruta are mai mult de două puncte. Un capăt departe de orice alee (de exemplu (500, 500)) dă linia dreaptă.

#### 5.8.3 Poziția într-un moment
Funcția „punct la o proporție k din lungimea unei rute” întoarce poziția și direcția bucății (la k = 0 începutul, la 1 sfârșitul, la 0,5 de pe o rută 0,0 → 10,0 → 10,10 punctul (10, 0)). Mersul unui om: H3D-41; poziția = punct la netezit(t) pe **ruta proprie** a omului (capătul de plecare propriu, ruta comună fără capete, capătul de sosire propriu), plus abaterea laterală. Timpul se ia în milisecundele serverului: fereastra de mers = [plecare, sosire] sau, la comandă urgentă, [plecare, plecare + 0,55 × (sosire − plecare)].

### 5.9 Planul de mulțime

#### 5.9.1 Rolul și modelul vechi
Mulțimea se calculează într-o funcție pură (planul) din numerele vederii de control; scena doar o desenează. Modelul din 4.5 mai conține câmpurile `crowds` și `queues` (puncte pentru o mulțime desenată în trecut, 360 în fața scenei mari sau 150, 130, 110, 90, 70 (× o variație 0,9 la 1,1 din hash-ul id-ului, × 0,35 la platformă și 0,6 la scena acoperită) pentru celelalte; lățime 24 (mare), 15 (rest) sau 9 (platformă); adâncime 16, 9 sau 6; la poartă, o coadă de 9 puncte la 1,05 unități distanță începând de la 3,2); aceste câmpuri se construiesc și se testează (cel puțin 4 × 9 puncte de coadă la 4 porți), dar **scena nu le desenează**: mulțimea desenată este numai planul de mai jos. Fără vedere de control nu se desenează nicio siluetă.

#### 5.9.2 Funcții ajutătoare (descrise complet)

- **hash text**: hash pe 32 de biți FNV-1a: pornește de la 2166136261, pentru fiecare cod de caracter: xor cu codul, înmulțire cu 16777619 (pe 32 de biți); rezultatul fără semn. Folosit pentru seminte și variații (numit „hash simplu”).
- **hash cu sămânță** (pentru „unit”): pornește de la 2166136261 xor sămânța; pentru fiecare caracter: xor cu codul și înmulțire cu 16777619; apoi h ^= h >> 15; h = h × 2246822519 (pe 32 de biți); h ^= h >> 13; fără semn. `unit(text, sămânță)` = acest hash / 4 294 967 296, adică un număr în [0, 1).
- **generator cu sămânță** (pentru copaci, textura solului, camping): algoritmul mulberry32: starea pornește de la sămânță (fără semn); la fiecare apel: stare += 0x6d2b79f5; t = (stare xor stare >> 15) · (stare | 1); t ^= t + (t xor t >> 7) · (t | 61); rezultat = (t xor t >> 14) / 4 294 967 296. Aceeași sămânță dă aceeași secvență pe orice mașină; altă sămânță dă alta.
- **secvența R2** (poziții în pătratul unitate): constantă G = 1,32471795724474602596; a1 = 1/G; a2 = 1/G²; al n-lea punct = (partea fracționară a lui 0,5 + a1 · (n + 1), partea fracționară a lui 0,5 + a2 · (n + 1)). Biletul 1 al unei siluete i: partea fracționară a lui 0,5 + 0,7548776662466927 · (i + 1); biletul 2: partea fracționară a lui 0,5 + 0,41421356237309503 · (i + 1) + 0,123 · (i modulo 7) / 7.
- **smoothstep(a, b, x)**: 0 sub a, 1 peste b, t²(3 − 2t) între ele cu t = (x − a)/(b − a); dacă b ≤ a: 1 când x ≥ b, altfel 0.
- **apportion** (H3D-33), **per_figure** (H3D-33).
- **lungimea cozii**: max(1,6; oameni / 10). **Adâncimea unui evantai** pentru `oameni` și lățimea `lățime`: aria = oameni / 11 (11 oameni pe unitate pătrată, strânsi); D = (−lățime + rădăcina pătrată din (lățime² + 4 · 0,55 · arie)) / (2 · 0,55); max(2, D).

#### 5.9.3 Sarcinile de oameni care stau („grupuri”), în ordinea construirii

1. **Publicul unei scene**: pentru fiecare scenă cu public rotunjit > 0 (din `stages[].audience`): barieră la distanța „raza inelului + 2,2” în fața scenei (față = (sin întoarcerea, cos întoarcerea)); lățimea bariere 24 (mare), 9 (platformă), 11 (acoperită), 17 (rest); adâncimea = adâncimea evantaiului; balans 1 dacă un act cântă (de la 5 minute înainte de start până la sfârșitul actului) altfel 0,25; id `stage:<scenă>`. Oamenii planului sunt cei din telemetrie (cel mult doi oameni de diferență pe fiecare grup, față de un pas `per_figure`).
2. **Coada de la poartă** (oameni care nu sunt încă înăuntru): `queue` rotunjit; la poartă − față × 3,2, direcția spre exterior (−față); adâncimea = lungimea cozii; lățimea 2,2 pentru un id care conține „fast”, altfel 3,6; balans 0,1; în afară; id `queue:<poartă>`; nu intră în „înăuntru”.
3. **Cozi la servicii**: pentru bar și stand: `queue` din stoc; bloc sanitar: 0 dacă „indisponibil”, altfel rotunjit(înăuntru × (0,0011 dacă „aglomerat”, altfel 0,00025) × (0,7 + unit(id, sămânță))); magazin și punct info: rotunjit(înăuntru × 0,0004 × (0,5 + unit(id, sămânță + 5))); coada rotunjită; se ignoră cele de 0 sau cât terenul e inactiv (închis sau fără nimeni); oameni = coada + rotunjit(2 + 3 × unit(id, sămânță + 9)); la loc + față × (2,6 bloc sanitar, 2,2 rest); adâncimea min(14; max(1,6; lungimea cozii × 0,7)); lățimea 1,8; balans 0,15; id `service:<loc>`.
4. **Tabăra** (campingul): campeni = rotunjit(min(260; înăuntru × 0,004 + ieșiri/min × 0,6 + 40 × smoothstep(720, 1080, minut))); doar dacă există decor de camping, campeni > 0, terenul nu e inactiv și minutul ≥ 600; grup la centrul campingului, adâncimea max(4; raza × 0,55), lățimea 0, balans 0,1, în afară; id `camp:<id>`. Raza unui acces din decor = max(2; max(lățime, înălțime; 4 dacă lipsesc) / 100 × 120 × 0,5).
5. **Cei care stau în grupuri libere** (`loiter`) din restul de oameni (5.9.5 pasul 3).

#### 5.9.4 Sarcinile de oameni care merg („fluxuri”)

Viteza liberă: 1,7 unități pe secundă. Un flux unidirecțional (arrival, gate, departure, transit, exit) merge de la început la sfârșit și o ia de la capăt; un flux „pingpong” (stroll) merge dus-întors.

1. **Culoarul prin poartă** (`gate:<poartă>`): dacă ritmul porții > 0: ruta de la (poartă − față × 1,5) la nodul-hub, minutele = max(0,5; lungime / 1,7 / 60); oameni = ritmul pe minut × minute; înăuntru.
2. **Seturi care se termină** (`transit:<scenă>><scenă>`): pentru fiecare pereche (act pe scena A, act pe scena B ≠ A) cu minutul între (sfârșitul lui A − 1) și (sfârșitul lui A + 26) și începutul lui B între (sfârșitul lui A − 10) și (sfârșitul lui A + 30): pe = smoothstep(sfârșit, sfârșit + 6, minut) × (1 − smoothstep(sfârșit + 10, sfârșit + 22, minut)); dacă pe > 0, greutatea = pe × (0,45 dacă acel set e ultimul de pe scena A în ziua programului, altfel 0,25). Oameni = rotunjit(greutate × max(0,5 × (audiența A + audiența B); 0,08 × oamenii de la toate scenele)), în limita unui buget cumulat = max(0; (înăuntru − oameni la scene − oameni la servicii) × 0,5); ruta de la bariera lui A (+ față × min(lățime; 8)) la bariera lui B (+ față × 6) pe alei. La minutul 1 370 nu există nicio tranzitie; la 1 386 una de la scena-1 la scena-3 cu mai mult de 300 de oameni (în exemplul de test); la 1 420 niciuna.
3. **Ieșirea de la sfârșitul serii** (`exit:<poartă>`): cel mai târziu sfârșit de act din ziua programului = L; plecare = smoothstep(L − 20, L + 45, minut) între 0 și 1; dacă terenul nu e inactiv și plecarea > 0,02: buget = max(0; înăuntru − oameni la scene − servicii − tranzit); oameni de ieșit = rotunjit(buget × 0,22 × plecare); repartizați pe porți după ponderi = partea porții din `entered_total` (sau parte egală dacă toate sunt 0) + 0,02; ruta de la nodul-hub la poartă + față × 1,2. Sosirile de mai jos nu se scad din asta.
4. **Drumul spre casă** (`home:<poartă>><acces>`): dacă terenul nu e inactiv și ieșirile pe minut > 0: pentru fiecare poartă și fiecare acces: oameni = ieșiri/min × 3,5 × partea porții × împărțirea accesului × (1 / numărul de accese de același fel, dacă sunt mai multe) (împărțirile: parcare 0,34; stația de autocare 0,16; drop-off 0,12; gară 0,14; camping 0,24); sub 0,4 oameni se omite; ruta: poartă − față × 1,2, apoi pe alei de la poartă − față × 3 la acces; în afară.
5. **Sosirile** (`arrive:<acces>><poartă>`): dacă terenul nu e inactiv sau intrările pe minut > 0: pentru fiecare poartă cu ritm > 0: coada = coada porții; coada finală a cozii = poartă − față × (3,2 + lungimea cozii); pentru fiecare acces: poarta cea mai apropiată de acces (prima la egalitate) este „a lui”; sosește la poarta aceasta (cu factor 1) sau la o poartă „fast lane” aflată la sub 14 unități de ea (cu factor 0,35); oameni = ritmul porții × 2,6 × împărțirea accesului × (1 / numărul de accese de același fel) × factor; sub 0,4 se omite; ruta pornește la un punct din jurul accesului (± raza × (unit(id acces, 3) − 0,5) și (unit(id acces, 4) − 0,5)) și merge pe alei până la coada porții; în afară.
6. **Plimbăreții** (`stroll:<sector>:<k>`): vezi 5.9.5.
7. **Evacuarea** (5.9.7).

Fiindcă id-urile porților din demo nu conțin „fast” („poarta-2”, „poarta-4”), condițiile care se uită la acest cuvânt în id (lățimea cozii și sosirile spre „fast lane”) nu se declanșează în demo (precizare, 6.3); clădirea porții și eticheta ei folosesc numele și eticheta, nu id-ul.

#### 5.9.5 Restul oamenilor din incintă

1. Oamenii fixați = oameni la scene + la servicii + în tranzit + culoare prin porți + ieșire.
2. Restul = 0 dacă terenul e inactiv, altfel max(0; rotunjit(înăuntru − oamenii fixați)).
3. 55% (rotunjit) stau în grupuri libere (`loiter`), restul se plimbă (`stroll`).
4. **Locurile unui sector**: locurile aflate în dreptunghiul sectorului mărit cu 6 unități pe fiecare parte, de orice fel în afară de sector, poartă și clădire de comandă; poziția = bariera (la scene) sau locul + față × 0,8 × raza inelului; greutatea: bar sau stand 1,6; scenă 1,3; bloc sanitar 0,7; rest 1.
5. **Grupurile libere**: pentru fiecare sector cu locuri: partea sectorului = oameni sector / total oameni sectoare (sau 1 / numărul de sectoare când totalul e 0); pentru fiecare loc k: oameni = rotunjit(oameni liberi × partea × greutate / suma greutăților); grup la loc + direcția spre exterior (de la centrul sectorului) × raza × 0,4, unde raza = limitat(rădăcina din (oameni / (π × 3,2)), 1,8; 15); adâncimea = raza; lățimea 0; balans 0,35; id `loiter:<sector>:<k>`.
6. **Rutele unui sector**: pentru fiecare loc: către cele două locuri cele mai apropiate și către centrul sectorului (greutatea mediei greutăților, respectiv 0,8 × greutatea), omițând distanțele sub 5, perechile deja luate (cheia = coordonatele rotunjite) și peste 22 de rute; greutatea = greutate × (0,6 + min(2; lungime / 40)); dacă nu iese nicio rută, una implicită între (centru − 8, centru) și (centru + 8, centru + 4).
7. **Plimbăreții**: pe fiecare rută: oameni = rotunjit(oameni de plimbat × partea sectorului × greutate / suma greutăților sectorului); viteza = 1,7 × (0,8 + 0,3 × unit(id sector + indice, sămânță)); dus-întors. Dacă nu există nicio plimbare (fără sectoare sau alei) și rămân oameni, o plimbare `stroll:all` de la hub la hub + (14, 6).
8. **Nodul-hub**: media poziției standurilor (sau a barurilor dacă nu sunt standuri), cu z − 3; originea fără niciunul.

#### 5.9.6 Cum se desenează siluetele

**Pachetul pentru GPU.** Maximum 30 000 de siluete. Sarcinile se ordonează după id; fiecare siluetă i primește o sarcină în două trepte, ca o schimbare într-o sarcină să nu mute pe celelalte: biletul 1 alege **felul** (în ordinea fixă: stroll, loiter, stage, camp, service-queue, gate-queue, gate, arrival, departure, exit, transit; fiecare fel ocupă din intervalul 0 la 1 o porțiune cât partea lui de siluete) și biletul 2 alege **sarcina** din fel. Locul unei siluete într-un grup depinde doar de silueta și de grup; una care își schimbă sarcina sau locul primește drumul de la locul vechi (viteza 1,1 unități pe secundă, între 1,5 și 30 s) sau o creștere de 0,9 s (cu o întârziere aleatoare până la 1,2 s). Un grup are poziții pe: **evantai** (public): adâncime d = adâncimea grupului × u^1,45, lățime w = lățimea bariere + d × 1,1, x lateral = (v − 0,5) × w, cu o fâșie liberă de 1,7 de o parte și de alta a axei (turnul FOH), (u, v) din R2 cu indicele i + (hash simplu al id-ului modulo 9 973); **coadă**: lungimea desenată = adâncimea × 2,6, împăturită pe benzi de 15 unități (distanță între benzi 5,6, sensul alternează), cu două rânduri (deplasare laterală ±min(0,42; lățime × 0,16) plus o variație mică); **ciorchine** (campeni, grupuri libere): un disc, unghi = u × 2π × 7,13, rază = adâncime × v^0,8. O siluetă de fluxuri: timpul unui ciclu = max(2; (secunde pe rută / factorul vitezei proprii) × (2 la dus-întors, altfel 1)) plus 6 secunde la dus-întors, factorul vitezei proprii fiind între 0,88 și 1,14; fază aleatoare; abatere laterală (u − 0,5) × (1,4 la culoar, 2 în rest); la dus-întors, pauză la capete 0,08 la 0,18 din ciclu. Ruta se reeșantionează în **48** de puncte egal depărtate în timp, mai lente prin mulțimea strânsă: viteza pe un tronson = viteza × max(0,3; 1 / (1 + densitate / 5)), unde densitatea într-un punct = maximul, peste evantaiurile de public, al lui 11 × exp(−distanță în față / max(4; adâncime × 0,55)), doar în regiunea evantaiului (de la −2 la adâncime + 2 în față, la cel mult jumătate din lățime + 2 lateral).

**Aspectul unei siluete.** Culoare: 15% au un accent din „#e0604f”, „#2fa6a0”, „#e2a72e”, „#3a62c9”, „#c2478f”, „#5fae4e”, restul o haină din „#d8cfc2”, „#b9c6d4”, „#c9b8b0”, „#a9b8a2”, „#e2d3a8”, „#9fb0c9”, „#cdbfd0”, „#8f9aa6”, „#e0c2b4”, „#b4a99a”, „#c4d3d0”, „#d9d2dc”, „#c7a98f”, „#9bb7a7”, „#d8b9c3”, „#a3a8c9”, „#cdd1a5”, „#b8b0a0”; fiecare × o variație între 0,82 și 1,18; pielea din „#f1d3bd”, „#e0b999”, „#c99772”, „#a8754f”, „#7c523a”; pantalonii „#5d6674”. Înălțimea 0,84 la 1,14 (× 1,07). Alegerile vin din hash-uri ale numărului siluetei (litera a, c, s urmată de număr; variația u(i, sare) = (hash simplu al „i:sare” modulo 100 000) / 100 000). **Forma de aproape**: capsulă cu rază 0,16 și lungime 0,38 plus cap sferă de rază 0,118 (8 și 6 segmente), × 1,07; **de departe**: capsulă 0,2 × 0,34 plus cap 0,135 (6 și 4 segmente), mai puține triunghiuri. Trecerea între ele este lină între distanțele 105 și 150 (distanța de la cameră la sol în punctul privit): sub 105 doar de aproape, peste 150 doar de departe, între ele amestec; umbrele siluetelor se aruncă doar sub 112. Sub fiecare siluetă, o umbră rotundă (disc de rază 0,38, „#10161f”, opacitate 0,2 + 0,16 × partea de departe) o ține pe sol. Mișcarea (în vertex shader, din timp): leagăn (cel mult 0,05 · |sin(6,5 · t + faza · 40)| cât merge; 0,11 · |sin(4 · t + faza · 20)| la public care „dansează”, adică balans ≥ 0,8; înclinare laterală 0,2 · sin(4 · t + faza · 2π) · balans), creștere de la 0 în 0,9 s, în fluxuri: dispariție și apariție la capete (5% din ciclu), o undă de lumină care aleargă pe flux (0,8 + 0,34 × (0,5 + 0,5 × sin(…)) ) ca fluxul să pară că curge chiar când siluetele sunt de câțiva pixeli. Noaptea, în jurul unei scene cu act, siluetele primesc o lumină de culoarea scenei (pală: culoarea scenei amestecată 50% cu alb), cu centrul la (poziția scenei + direcția feței × (raza inelului + 12)), de rază 32 (scena mare) sau 20, cu intensitate 1 dacă scena are un act acum (câmpul `act` al scenei din vedere nu e nul) și 0,25 altfel, pentru primele 6 scene, scăzând spre margine (smoothstep) și înmulțită cu întunericul; plus o lumină proprie slabă a siluetelor noaptea. Un test cere ca siluetele să rămână stabile și deterministe (5.9.9), dar ritmul animației și aspectul se judecă cu ochiul.

#### 5.9.7 Evacuarea în plan

Cu o evacuare în vigoare: pentru sectoarele ei, oamenii și publicul scenelor din ele rămân cât `progress.in_zone` din ei; cei plecați (`progress.gone`) nu mai contează înăuntru; cei „pe drum” (`progress.moving`) devin fluxuri `evac:<id ieșire>:<i>` de-a lungul traseelor planului (oameni = rotunjit(oamenii zonei × `moving` × oamenii traseului / total), viteza 1,5, înăuntru, cu un traseu de cel puțin două puncte). Înainte de pornire nu există fluxuri de evacuare; la 0,6 × timpul de golire există; după (timp + 1 minut) nu mai există; mulțimea sectorului scade la zero; oamenii înăuntru scad față de plan fără evacuare. Traseele se desenează ca la H3D-36.

#### 5.9.8 Harta plată și mulțimea

Harta plată desenează aceeași mulțime: din plan cu plafonul 3 000, cel mult 1 200 de puncte (în afară de câte cel puțin unul pe sarcină); fiecare sarcină primește puncte proporțional cu partea ei de siluete; un punct ține greutatea siluetelor omise; pozițiile sunt aceleași ca la 3D (locuri din grupuri, puncte de-a lungul rutelor). Test: peste 300 și cel mult 1 300 de puncte la 23:30; suma greutăților diferă cu mai puțin de 15% de numărul de siluete ale planului; toate punctele sunt între −60 și 160 în ambele axe.

#### 5.9.9 Determinism și stabilitate (verificate)

- Același moment, același plan (JSON identic) și aceleași buffere (octet cu octet).
- La o diferență de un pas de telemetrie (3 secunde), mai puțin de 2% din siluete își schimbă sarcina.
- Siluetele desenate în fiecare sarcină cu cel puțin 40 de siluete diferă de plan cu cel mult max(10; 15%); oamenii „înăuntru” desenați diferă de telemetrie cu mai puțin de 4%.
- Un grup de public se pune în semiplanul din fața barierei și mai strâns spre barieră (mai multe siluete în prima jumătate a adâncimii decât în a doua).
- Un pieton care traversează un grup strâns merge mai încet: densitatea din fața unui public este peste 4 la 2 unități de barieră și 0 la 30 de unități în spate.

### 5.10 Straturile operaționale

Descrise la H3D-36 la H3D-39, H3D-44, H3D-45, H3D-50 și H3D-13. În plus: **tentele sectoarelor** se aplică numai sectoarelor (zone de tip „Sector”); **semnul raportului de pe teren** (seara pregătită): pe harta plată apare un „!” la locul incidentului, cu eticheta „Deschide raportul de pe teren” / „Open the report from the ground”, care deschide raportul (modulul 21 și 08); în 3D același loc are inelul și „!” al problemei.

### 5.11 Sincronizarea cu cursorul de timp și cu harta plată

- **Sursa timpului**: scena nu are ceas propriu. Mulțimea, lumina, programul, problemele și mersul vin din vederea de control a momentului arătat de cursor (modulul 08), reîmprospătată o dată la 3 000 ms; timpul serverului = ora browserului + diferența de ceas a cursorului (H3D-42).
- **Aceeași poveste pe ambele hărți**: plasamentele (aceleași date), funcția de mers (aceleași două funcții), ruta pe alei (același graf), mulțimea (același plan, ambele hărți), tentele sectoarelor (aceleași numere), alerte și evacuare (aceleași date). Un om care merge pe 3D merge și pe harta plată, pe aceeași rută, în aceeași fereastră de timp, cu aceeași urgență; la sosire, 3D îl lasă la locul lui de stat lângă loc, iar harta plată în inelul locului (precizare, 6.3).
- **Comutarea între hărți păstrează nivelul** (zonă, loc), departamentul ales, ecranul complet și cursorul; pierde doar poziția camerei omului (se întoarce la vederea nivelului). Camera nu se salvează.
- **Schimbarea cursorului**: lumina trece în 1,1 s la ora nouă; planul de mulțime se reface; siluetele care își schimbă locul merg de la cel vechi la cel nou sau cresc; mersul oamenilor sare la poziția momentului nou.

### 5.12 Decor, lumină și efecte

#### 5.12.1 Lumina orei: valorile

| Câmp | Zi | Apus | Noapte |
|---|---|---|---|
| Fază / întuneric | „zi” / 0 | „apus” / 0,3 | „noapte” / 1 |
| Cer sus, mijloc, orizont | „#5d9fe0”, „#a6d0f0”, „#e3f0f8” | „#5d6fb8”, „#e19a9a”, „#ffc58f” | „#0b1431”, „#16264f”, „#2b4478” |
| Fundal / ceață | „#cfe4f3” / „#dcebf5” | „#e7b49b” / „#efc3a4” | „#142249” / „#1a2b58” |
| Ceață aproape / departe | 270 / 640 | 230 / 600 | 200 / 520 |
| Lumina emisferică cer / sol / intensitate | „#e4f1ff” / „#cfd4c0” / 1,3 | „#ffd9bc” / „#b59d7c” / 1,1 | „#6f86c9” / „#2d3d5e” / 0,3 |
| Soare culoare / intensitate / poziție | „#fff1dc” / 2,5 / (−70, 120, 80) | „#ffa862” / 3,4 / (−150, 38, 52) | „#a9bbf5” / 0,42 / (70, 100, −60) |
| Lumină de umplere culoare / intensitate | „#dbe8ff” / 0,35 | „#a39be0” / 0,4 | „#566bb8” / 0,14 |
| Stele | 0 | 0,05 | 1 |

Amestecul dintre două stări este liniar pe culori (în spațiul RGB) și pe numere; poziția soarelui se amestecă pe componente. Soarele privește mereu spre origine; lumina de umplere stă la (70, 50, −60). Cerul: o cupolă de rază 520 (32 × 20 segmente) cu culori pe vârf: de la orizont la mijloc pe primele 18% din înălțime, apoi spre vârf până la 73%; steaua: 500 de puncte fixe pe emisfera de sus (raza 440, mărime 2,2 px constantă, „#dfe8ff”, opacitate 0,8, vizibile când stelele > 0,3). Mediul (lumina ambientală a materialelor) este un cer pictat în cod (culori „#cfe4ff” sus, „#f4f8fc” la mijloc, „#b8c6a4” jos, strălucire de soare „#fff0d8”), copt o dată într-un cub prefiltrat; intensitatea lui = 0,04 + 0,41 × (1 − întunericul).

#### 5.12.2 Efecte de ecran, în ordine
1. **Ocluzie ambientală** (N8AO): rază 2,6, cădere 1,4, intensitate 2,4 (treapta înaltă) sau 1,8, calitate medie (înaltă) sau joasă, jumătate de rezoluție în afara treptei înalte, oprită la treapta 5; codificarea gamma a pasului e oprită (o face maparea tonurilor).
2. **Estomparea în afara zonei** (H3D-10).
3. **Tilt-shift** (doar la treptele 1 și 2): estompare 0,55, înclinare 0,55, de la (0,5; 0,18) la (0,5; 0,95), 8 mostre; intră doar când camera e aproape: opacitatea = netezit(clamp((118 − distanța până la sol) / 40, 0, 1)); la vederea de ansamblu e zero.
4. **Strălucire** (bloom): intensitate 0,35, prag 1,02, netezire 0,25, rază 0,55, mip blur.
5. **Mapare de tonuri** neutră, apoi **FXAA**. Fără multisampling, fără pas de normale.

#### 5.12.3 Decorul din jur (doar „beach-please-2026”)
Tonuri: mare „#3a78ae”, spumă „#9fd6ff”, nisip „#e3cf9f”, asfalt „#5a606e”, drum „#4b4f5c”, linie „#ece6d2”, șină „#9a9eab”, iarbă „#cfd9bb”, camping „#c3d2ab”, parc „#8b78c8”, Hype „#9cc3d6”, teren „#a9cdb6”, spital „#e9eef2”, VIP „#b8892e”, magazin „#3a6fb0”, cruce „#e44646”, dom „#7be0ff”. Elementele: **marea** (un singur plan până la orizont la est de țărm, turcoaz la mal și albastru adânc spre larg, două seturi de valuri care prind lumina apusului, o fâșie umedă de nisip și o linie de spumă care urcă și coboară pe plajă; totul funcție de un timp, deci o imagine fixă când nu se animă; plaja între iarbă și apă, cu șezlonguri și umbrele în rânduri); **două bărci**; **drumul DN 39** cu **opt mașini** în mișcare (instanțiate, cu viteze 5 + (i modulo 4) × 1,6 unități pe secundă, jumătate în fiecare sens, culori din „#e8edf3”, „#9fb8d0”, „#c98a8a”, „#d9cfa2”, „#8fa592”, „#bfc3cc”, „#7f93b5”, „#e3b79a”); **calea ferată** cu două șine și traverse, **un tren de patru vagoane** (1,6 × 1,5 × 4,6, „#e7ebf1”, ferestre „#5f7a9c”) care trece la fiecare **90 s** în **22 s** (apare la capătul de nord și iese la sud; ascuns între treceri); **gara**; **parcările** (asfalt cu rânduri de mașini parcate, câte un mesh); **heliportul**; **stația de autocare**; **camping** (în ordinea ofertei, de la vest la est, pe 30%, 28%, 24% și 18% din lățime: corturi mici, corturi clopot, containere și căsuțe, parcele de rulote cu rulote), cu sămânță din id; **cortul de control** și **ghișeul de bilete**; **sensurile giratorii**; **parcul de distracții** cu un carusel care se rotește și pavilioane colorate; **roata** (rază 6,5, 14 cabine care rămân verticale, se rotește cu 0,12 rad/s); **turnul** cu far și **cablul**; **domurile**; **terenurile** (baschet, padel, roller); **spitalul de campanie**; **zonele VIP**; **magazinul**; markerii **medical**, **top-up** și **bancomat** (chioșcuri mici cu semn luminos; medical cu cruce roșie „#e44646”); orașul se numește doar. Orice element de decor are un nume care apare doar de aproape, cu excepția celor patru de la H3D-48. Nimic din decor nu se poate alege. Cu mișcare redusă marea, trenul, mașinile, roata și carusela stau.


## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

Harta nu cheamă niciun serviciu extern și nu citește nicio variabilă de mediu. Tot ce folosește:

| Ce | Pentru ce | Dacă lipsește sau eșuează |
|---|---|---|
| WebGL 2, apoi WebGL 1 (context creat pe un canvas de probă și eliberat imediat; extensiile de depanare a randării și de pierdere a contextului, când există) | A ști dacă se poate desena 3D și dacă randarea e software | Fără WebGL: harta plată, 3D neoferit. Fără extensia de depanare: nu se știe numele randării, deci nu e socotită software |
| „prefers-reduced-motion: reduce” (media query, cu ascultare de schimbări) | Mișcare redusă | Neacceptat: nu e cerută mișcare redusă |
| Stocare locală a browserului + evenimentul de stocare | Alegerea hărții și a calității | Blocată: alegerea ține până la închiderea paginii |
| Vizibilitatea documentului | Oprirea buclei cât fila e ascunsă | Fără efect |
| Evenimente de pointer, de rotiță, de tastatură, de focus, de pierdere a ferestrei | Camera și comenzile | Comenzile de la mouse și atingere nu merg; rămân butoanele |
| Observator de redimensionare | Recalcularea vederii de ansamblu, lățimea rândului de comenzi (620 px pentru pad), forma foii plate | Fără el, vederea nu se reîncadrează la redimensionare |
| Evenimentul de browser `scena:live` (de la clientul live, modulul 22) | Pulsul inelelor la un punct | Fără el, nu apar pulsuri |
| Biblioteci: three, @react-three/fiber, @react-three/drei (comenzile camerei), @react-three/postprocessing și postprocessing (ocluzie ambientală N8AO, bloom, tilt-shift, mapare de tonuri, FXAA) | Scena | De declarat la evenimentul HACKSTAGE (Art. 5.3); lista e în [../02-stack-si-conventii.md](../02-stack-si-conventii.md) |
| Obiecte de depanare în fereastră (doar în afara producției): randarea și starea scenei | Citirea numărului de apeluri și a triunghiurilor din consolă | Nu există în producție; nu sunt UI |

Cursorul de timp, ceasul simulat, vederea de control, evacuarea și camerele vin de la module 08, 21, 10; harta nu le cheamă singură.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Browserul nu are WebGL | Harta plată, 3D neoferit; în Event Control, anunțul „Acest browser nu poate desena harta 3D, așa că arăt harta plată.” |
| WebGL există, dar randarea e software (SwiftShader, llvmpipe, „Basic Render”, „Software”) | 3D pornește pe Auto la treapta de 5 000 de siluete; un blocaj (4 cadre la rând peste 300 ms) duce acolo oricum |
| Canvasul aruncă o eroare | Plat, fără ofertă de 3D până la reîncărcare; fără mesaj propriu în Event Control, cu mesaj în varianta simplă |
| Contextul grafic se pierde | Mesajul de revenire și 4 s de așteptare; apoi eroare de canvas |
| Fila e ascunsă | Desenarea se oprește; fără salt la revenire |
| Mișcare redusă cerută | Plat + „Pornește harta 3D”; la pornire, 3D în repaus; săritura camerei, fără tur, fără urmărire |
| Alegerea `3d` salvată dar WebGL lipsește | Plat, fără ofertă (WebGL decide) |
| Stocare blocată | Alegerea ține până la închiderea paginii; calitatea la fel |
| Zero locuri | Teren gol, fără etichete, fără nicio problemă; nimic nu pică |
| Un loc cu tip necunoscut | Marcaj generic, se deschide normal |
| Un loc mutat în afara 0..100 | Poziția se prinde la margine (H3D-01) |
| Un loc fără oameni și departament ales | Se stinge (0,2) |
| Mai multe scene mari (Beach) | Toate cu `size` `mare` sunt „scena mare” (etichetă mai mare, ferm mai mare, bazin de lumină mai larg) |
| Zonă din afara terenului (parcare, camping) | Se încadrează în limitele camerei; tot ce e în afara ei se estompează |
| Evacuare în vigoare | Panglici, săgeți și inele pe ieșiri; mulțimea sectorului evacuat se rărește; legenda adaugă linia „Trasee marcate…” |
| Fără vedere de control (varianta simplă) | Fără mulțime, tente, inele, mers, a doua linie a scenelor |
| Sursă live fără niciun eveniment | Zero siluete; zero campeni; legenda nu mai spune „1 siluetă ≈ …”, ci „Mulțimea apare cu numerele din Event Control.” (în varianta cu straturi rândul lipsește) |
| Teren închis | Nimeni înăuntru; sub 400 de siluete în total (cozi și restul din afară) |
| Un om trimis și apoi rechemat | Merge înapoi pe aceeași rută; golul de la locul lui se închide; până atunci nu e desenat și în inelul locului |
| Două echipe trimise odată | Fiecare etapă are linia ei (pe harta plată) și eticheta ei; camera urmărește grupul trimis cel mai recent |
| Comandă urgentă | Ajung în 55% din timp |
| Cursor în trecut sau în viitor | Momentul serverului al cursorului dă poziția, lumina și planul; acțiunile sunt blocate de pagină (modulul 08), nu de hartă |
| Ilizibil sau lipsă `clock` | Lumina de apus (20:30) |
| Rotița pe hartă fără focus | Pagina derulează; ctrl/cmd + rotița zoomează oricum |
| Săgeți în câmpul QM, în dialoguri, liste, glisoare | Harta nu ia tasta |
| Escape în „Setări hartă” | Închide numai panoul; legenda rămâne |
| Escape în ecran complet | Iese din ecran complet, nu urcă un nivel; în afara lui urcă un nivel (loc → zonă → festival), dacă există nivel |
| Ecran complet pe fereastră sub 800 px înălțime | Numerele și panoul din dreapta pornesc strânse (modulul 08) |
| Panou deschis pe stânga sau pe dreapta | Camera încadrează în banda liberă; rândul de comenzi, eticheta „Urmăresc”, legenda și eticheta camerei se deplasează cu lățimea panoului |
| Rând de comenzi îngust (< 620 px) | Padul cu săgeți nu apare; săgețile de la tastatură merg |
| Cameră simulată pornită cu 0 markeri | `data-camera-markers` = 0, niciun mesh nu e desenat |
| Un răspuns QM despre o cameră, apoi unul despre stoc | Conul și eticheta dispar |
| Heatmap fără celule | Nimic desenat; legenda spune „fără date de locație acum” |

### 6.3 Precizări

Precizările de aici au întâietate față de secțiunile de mai sus.

1. **Locul final al unui om trimis diferă între cele două hărți.** Pe 3D, după sosire omul stă la locul lui de stat (decalaj stabil de cel mult 2,6 unități în jurul locului țintă, același pentru plecare și sosire). Pe harta plată, omul stă în inelul locului țintă (un loc de inel, după regulile inelului plat), iar golul rămâne la locul lui de plecare. Cele două hărți nu trebuie făcute identice la acest capăt.
2. **Zona de lovire a unui om** (hover, clic) stă pe locul lui de pe inel și nu urmărește omul care merge.
3. **Condițiile „fast lane”.** Clădirea porții și eticheta ei decid „fast lane” după nume sau etichetă (conține „fast”, fără deosebire de majuscule); în schimb lățimea cozii (2,2) și destinația sosirilor spre o poartă rapidă din planul de mulțime decid după **id**. În demo id-urile sunt `poarta-1` la `poarta-4` și nu conțin „fast”, deci acolo coada are mereu lățimea 3,6, iar sosirile merg doar la cea mai apropiată poartă. A face ambele după nume nu e permis (ar schimba planul de mulțime și testele lui).
4. **Mulțimea veche din model** (`crowds`, `queues`) există în model și în teste, dar nu se desenează; mulțimea desenată e doar planul (5.9).
5. **Durata turului** este 23,3 s când toate cele patru locuri există (nu „aproximativ 20”): README o rotunjește. Valoarea cerută este 3,3 s de zbor plus 1,7 s de oprire pe etapă, cu ultima oprire tăiată.
6. **Eticheta pânzei** „Harta 3D a terenului festivalului” nu are variantă în engleză în aplicație. O echipă o poate traduce („The 3D map of the festival ground”); nu e cerută de teste.
7. **Varianta simplă** (3.3) nu e montată pe nicio pagină în demo și are texte doar în română; dacă se montează, textele trebuie adăugate și în engleză, cu aceleași chei ca ale comenzilor Event Control („Vedere de ansamblu”, „Legendă”, „Hartă plată”, „Pornește harta 3D”, „Hartă 3D” și cele două note).
8. **Calitatea** se citește „Auto” / „Înaltă” / „Economică” în română și „Auto” / „High” / „Eco” în engleză.
9. **Textul din a doua linie a unei scene** (acum / urmează) vine din programul vederii; când programul nu e publicat spune „program nepublicat”; limba engleză o dă glosarul modulului 08.
10. **Nimic din ce desenează harta nu se salvează.** Harta nu are istoric, nu își amintește camera, nu trimite nimic în rețea.
11. **Aspectul** (formele, culorile, ritmul, lumina) se verifică cu ochiul, la fel ca în aplicația demo; testele de la secțiunea 7 acoperă regulile și numerele, nu pixelii. Un test de browser îl poate sări peste cu mesajul „no WebGL in this browser” dacă browserul de test nu are WebGL.
12. **Testele care citesc sursa** (grupul „harta pe tot ecranul și tastele”) se rescriu în noua bază de cod ca verificări echivalente: niciun fișier al hărții nu importă scrieri; ecranul complet se scrie în adresă; Escape alege între ieșirea din ecran complet și un nivel mai sus; textele noi există în română și în engleză, fără linii lungi de pauză; bucla camerei nu creează obiecte noi.
13. **Ordinea ridicării unei cereri de zbor**: o schimbare de loc deschis, de zonă, de lățime a panourilor sau de formă a pânzei reîncadrează camera; o schimbare de date care nu atinge acestea (un număr nou, un om nou) nu mută camera.
14. **Etichetele „Festival” și „Hartă plată”** din comutator sunt aceleași în română și engleză pentru prima („Festival”), iar a doua se numește „Flat map” în engleză.

## 7. Criterii de acceptare

Fiecare linie este un test. Datele sunt cele de la 4.4. Pentru testele de plan, „telemetria” este cea din modulul 08 la momentul indicat.

### Grupul de teste «coordonate»
- Dacă pun punctele (0,0), (100,0), (0,100) și (100,100), atunci ele devin colțurile terenului (±60, ±60), iar (50,50) devine (0,0), iar lățimea totală este dublul jumătății.
- Dacă x crește, atunci poziția din lume merge spre dreapta; dacă z crește, atunci se apropie de privitor.
- Dacă dau valori în afara pătratului, infinit sau „nu e număr”, atunci ele se prind la margine sau devin mijlocul.
- Dacă schimb x al unui loc (de la 20 la 22), atunci poziția lui în lume se schimbă, fără cod.
- Dacă întreb întoarcerea spre mijloc pentru (0, −40), atunci este 0; pentru (0, 40), în valoare absolută π; pentru (−30, −20), atan2(30, 20); pentru (0, 0), 0.
- Dacă cer două secvențe cu aceeași sămânță, atunci sunt identice; cu semințe diferite, diferă.

### Grupul de teste «adaptorul scenei» (dispunerea generică)
- Dacă transform datele hărții în scenă, atunci există un punct pentru fiecare loc și un om pentru fiecare om, iar fiecare om are locul lui în scenă.
- Dacă număr tipurile, atunci sunt 6 scene, 4 sectoare, 4 porți, 8 baruri, 10 standuri, 8 blocuri sanitare, 3 magazine, 4 puncte info, 1 clădire de comandă, iar numerele (`signals`, `tasks`, `total`, `on_duty`) și numele afișat se copiază din date.
- Dacă citesc pozițiile, atunci fiecare loc este exact la conversia lui (x, z).
- Dacă mut „bar-1” la (10, 90) și îi schimb numele în „Bar Nou”, atunci scena îl pune la conversia noii poziții și îi dă numele nou.
- Dacă citesc scenele, atunci „Scenă 1” e singura scenă mare, fiecare scenă are o culoare din cele șase și toate sunt diferite.
- Dacă citesc toți oamenii, atunci nu există doi la aceeași poziție (două zecimale).
- Dacă transform de două ori aceleași date, atunci rezultatul este același.
- Dacă citesc modelul, atunci are 4 cadrane, cel puțin 4 căi, exact 36 de puncte de coadă (4 porți × 9), peste 20 de copaci și cel puțin o ghirlandă, iar scena mare are mai mult de jumătate din mulțimea veche a „scena-4” în jur de 30 de unități.
- Dacă citesc copacii, atunci niciunul nu e la mai puțin de 11 unități de o poartă.
- Dacă aleg un departament, atunci numărul oamenilor aprinși e egal cu cei de pe teren ai lui, iar un loc e stins exact când niciun om al departamentului nu stă acolo; fără departament, niciun loc nu e stins.
- Dacă adaug un loc de tip „planetarium”, atunci apare ca „generic”, iar un tip necunoscut devine „generic”, în timp ce „bar” rămâne „bar”.
- Dacă datele n-au locuri, atunci scena n-are puncte, căi sau ghirlande.
- Dacă deschid zona „sector-1” a terenului de control (9 iulie 2026, 22:00), atunci modelul are `zone_active`, locurile în afara zonei sunt stinse și cele dinăuntru nu (`scena-1` aprins, `scena-2` stins), oamenii aprinși sunt numai cei din zonă, iar fără zonă `zone_active` e fals.

### Grupul de teste «legăturile hărții»
- Dacă cer adresa unui loc fără departament, atunci este `/consola?punct=scena-1`; cu departamentul `dep-3`, `/consola?punct=scena-1&dep=dep-3`.
- Dacă cer întoarcerea la tot terenul, atunci este `/consola`, respectiv `/consola?dep=dep-3`.
- Dacă cer adresa unui post cu id „p 1”, atunci este `/consola/post/p%201`.

### Grupul de teste «camera: vederi»
- Dacă cer vederea de ansamblu, atunci este în limite, iar vederea de intrare este mai departe și mai sus.
- Dacă cer orice vedere (ansamblu, intrare), atunci camera e deasupra punctului privit, iar unghiul polar e între 0,3 și 1,3.
- Dacă cer vederea unui loc de oricare tip pe oricare loc al dispunerii (și ca scenă mare), atunci este în limite.
- Dacă cer vederea unui loc în (12, −7), atunci camera privește exact acel loc (x = 12, z = −7).
- Dacă cer un tip necunoscut sau un loc la (500, −500), atunci vederea rămâne în limite.
- Dacă cer o scenă mare și una mică în același loc, atunci scena mare e privită de mai departe.
- Dacă schimb forma pânzei (raport 0,9; 1,3; 1,6; 2,2; 2,7), atunci perimetrul ocupă cam 82% din lățime (între 80% și 84%), este centrat la abaterea −0,07 și vederea e în limite; o pânză mai îngustă dă distanță mai mare; intrarea e mereu mai departe decât ansamblul.
- Dacă aleg un loc cu un panou deschis pe stânga, atunci locul și vecinătatea lui ocupă între 20% și 50% din banda liberă, vederea e în limite, iar locul se vede în banda liberă (nu sub panou).
- Dacă aleg un loc, atunci camera nu e mai aproape de 40 și nu e mai departe de vederea de ansamblu.
- Dacă încadrez o zonă cu un panou pe stânga, atunci ea umple între 80% și 90% din banda liberă și e centrată în ea, cu vederea în limite.
- Dacă încadrez o zonă cu panouri și pe stânga și pe dreapta, atunci încape în banda dintre ele și e centrată în ea, iar un loc din zonă cade în bandă.
- Dacă încadrez o zonă fără panou, atunci e centrată pe pânză; o zonă mică nu coboară sub distanța minimă.
- Dacă încadrez o zonă din afara terenului (parcare, camping), atunci vederea e în limite.

### Grupul de teste «limitele camerei și mișcarea» (navigate)
- Dacă prind un punct privit, atunci rămâne în caseta terenului plus 14 unități (±74), cu înălțimea între 0 și 10; un punct infinit sau „nu e număr” devine mijlocul.
- Dacă iau orice vedere de ansamblu, zonă sau loc, atunci este deja în casetă și limitarea o lasă neschimbată.
- Dacă limitez orice vedere (inclusiv una cu 900 de unități, una cu camera la 5 000 înălțime, una cu camera chiar în punct), atunci distanța e între 40 și 330, unghiul polar între 0,3 și 1,3, punctul privit în casetă și camera deasupra lui.
- Dacă limitez de două ori, atunci rezultatul e același, iar o vedere deja în limite nu se schimbă.
- Dacă limitez o vedere de departe, atunci direcția în care privește camera rămâne aceeași.
- Dacă limitez cu un maxim mai mic, atunci distanța nu îl depășește.
- Dacă țin „sus”, atunci punctul se mută spre îndepărtarea de cameră oricum e rotită harta (la azimut 0: −z; la azimut π/2: −x).
- Dacă țin „dreapta”, atunci se mută spre dreapta ecranului (la azimut 0: +x; la π/2: −z).
- Dacă țin tastele opuse sau niciuna, atunci nu e mișcare; dacă țin două perpendiculare, atunci viteza nu e mai mare decât pe una.
- Dacă distanța e de 5 ori mai mare, atunci pasul e de 5 ori mai mare; dacă un cadru durează 0,1 s, atunci pasul e distanța × 0,5 × 0,1; un cadru de 5 s contează 0,1 s; unul negativ dă pas 0.
- Dacă țin „dreapta” și „sus” un minut la orice azimut, atunci punctul, limitat la fiecare cadru, nu iese din casetă.

### Grupul de teste «starea scenei»
- Dacă setez hover pe aceeași țintă, atunci starea nu se schimbă; dacă o șterg, atunci hover e nul; un om cu același id ca un loc e o țintă diferită.
- Dacă aleg un loc, atunci e ales; același loc nu schimbă starea; „nul” revine.
- Dacă apăs Escape, atunci locul ales și hover-ul se șterg, departamentul rămâne; fără nimic de șters starea nu se schimbă.
- Dacă aleg un departament, atunci locul ales rămâne; dacă îl șterg, departamentul e nul.
- Dacă primesc pulsuri pentru două locuri, atunci ambele sunt în listă; la 3 199 ms ambele trăiesc; la 3 200 ms niciunul; un al doilea puls pentru același loc îl reia (un singur inel, cu momentul nou); o listă goală nu schimbă starea.

### Grupul de teste «ce hartă se arată»
- Dacă totul e în regulă, atunci harta e 3D, animată, fără ofertă.
- Dacă WebGL nu a fost întrebat, atunci e plată, motiv „în așteptare”.
- Dacă WebGL lipsește (chiar cu alegerea `3d`), atunci plat, „fără WebGL”, fără ofertă.
- Dacă canvasul a dat eroare (chiar cu alegerea `3d`), atunci plat, „eroare de canvas”.
- Dacă omul a ales `plat`, atunci plat, „alegerea omului”, cu ofertă.
- Dacă se cere mișcare redusă, atunci plat, „mișcare redusă”, cu ofertă; cu alegerea `3d`, atunci 3D fără animații; cu alegerea `plat`, atunci plat, „alegerea omului”.
- Dacă citesc o alegere salvată, atunci doar `3d` și `plat` sunt valide; altceva sau nimic este „fără alegere”.
- Dacă dau numele unei randări software („SwiftShader”, „llvmpipe”, „Microsoft Basic Render Driver”, „Apple Software Renderer”), atunci e software; dacă dau Apple M5, Intel Iris Xe, NVIDIA RTX 4070, Mali sau niciun nume, atunci nu e.

### Grupul de teste «etichete»
- Dacă cer nivelul unei scene mari sau acoperite, atunci „major”; o platformă „minor”; o poartă obișnuită „major”, una „Fast Lane” „minor”; bar, stand, magazin, bloc sanitar, punct info, comandă, generic „minor”; sectorul „zonă”.
- Dacă înmulțesc mărimile textului cu 1,1, atunci niciuna nu depășește 18 px.
- Dacă două etichete se calcă, atunci rămâne cea cu rangul mai mare; dacă una e deschisă sau sub cursor (rang 100), atunci bate scena (rang 11); o etichetă care nu vrea să se vadă nu ia loc.
- Dacă rangurile sunt egale, atunci decide id-ul, la fel indiferent de ordinea de intrare.
- Dacă două etichete sunt departe una de alta, atunci rămân amândouă; rangul urmează nivelul: scena „major” bate zona, un loc minor activ bate zona, iar un loc minor sub cursor are rangul 100.

### Grupul de teste «legenda»
- Dacă desenez legenda fără straturi, atunci numește fiecare tip de loc prin eticheta lui, are 9 forme plus una pentru om (10 în total), conține „om de tură” și nu are linii lungi de pauză.

### Grupul de teste «oamenii pe inel și mărimea lor»
- Dacă cer 0, 1, 3, 8, 25 și 60 de locuri, atunci primesc exact atâtea, toate diferite.
- Dacă cer 60 de locuri la raza 4, atunci distanța minimă dintre două e peste 0,9.
- Dacă cer aceleași date de două ori, atunci primesc același rezultat, iar primul om stă exact la rază; nimeni nu e mai aproape de rază.
- Dacă o cameră e aproape (20 unități, 800 px), atunci amplificarea e 1; de departe (190 unități) peste 2 și cel mult 3,6; foarte departe exact 3,6.
- Dacă vederea e mai largă, atunci oamenii sunt mai mari; dacă ecranul e mai înalt (1 600 față de 600 px), atunci sunt mai mici la aceeași distanță.

### Grupul de teste «mersul oamenilor»
- Dacă momentul e înainte de plecare, atunci omul e la start; după sosire, la țintă.
- Dacă urmăresc pași de 250 ms, atunci x nu scade și nu depășește ținta; la jumătate de timp e la jumătate de drum; primul pas e sub 0,7 (lent la capăt); cu un lan de 2, în jumătate de timp abaterea e 2 și omul merge.
- Dacă cer diferența de ceas pentru „2026-11-26T12:00:05.000Z” față de 12:00:00, atunci e 5 000 ms; un text care nu e dată dă 0.
- Dacă cer locul de stat pentru aceeași sămânță, atunci e același, la mai puțin de 3 unități de loc.

### Grupul de teste «aleile și rutele»
- Dacă construiesc graful din aleile Beach, atunci sunt peste 5 alei și cea mai mare componentă are peste 60% din noduri.
- Dacă cer ruta de la (10,39) la (86,62), atunci începe și se termină în capete, are mai mult de 3 puncte, punctele dintre capete sunt la sub 0,5 de o alee și lungimea e sub 2,4 × distanța + 30.
- Dacă cer ruta de la (2,1) la (24,57), atunci are mai mult de două puncte.
- Dacă nu există alei sau un capăt e departe (500, 500), atunci ruta e linia dreaptă.
- Dacă iau punctul la proporția 0, 1 și 0,5 pe ruta (0,0)→(10,0)→(10,10), atunci sunt (0,0), (10,10) și (10,0); mersul pe o fereastră de 1 000 ms stă la început înainte, la sfârșit după, și nu se întoarce.

### Grupul de teste «harta plată: mersul»
- Dacă un om pleacă (fereastră de 40 s), atunci înainte de plecare e la start, la sosire la țintă, între ele merge doar pe rută (pe o rută cu colț) și progresul crește strict în fiecare secundă.
- Dacă compar pașii, atunci primii și ultimii 4 secunde ale mersului sunt mai mici decât cei 4 de la mijloc.
- Dacă comanda e urgentă, atunci fereastra durează 22 000 ms (55% din 40 s) și la 22 s omul a ajuns.
- Dacă cursorul merge la 1×, 10×, 60×, atunci progresul la 10 s la 1×, 1 s la 10× e 0,25; 2 s la 10× e 0,5; 0,5 s la 60× e 0,75; 1 s la 60× a ajuns; același moment dă aceeași poziție (60× la 0,25 s = 10× la 1,5 s).
- Dacă cursorul e pe pauză, atunci același moment dă aceeași poziție.
- Dacă mișcarea e redusă, atunci între −2 s și 42 s omul are exact 6 poziții distincte, prima la start și ultima la țintă; în interiorul unei părți (8 100 ms → 8 000; 15 900 → 8 000; 16 000 → 16 000) nu se mișcă; înainte și după mers momentul nu se schimbă.
- Dacă poza paginii e veche, atunci cine are plasament e la destinație (cu locul lui ca gol), ceilalți nu se mută și la rechemare ajung acasă; fără plasamente, oamenii sunt la locurile lor.
- Dacă trimit doi oameni de la „crowd management” la „poarta 1”, atunci după 8 s ambii merg (au `moving_from`, golul stă la locul lor, pornesc din locul lor de pe inel și ajung la locul lor din inelul țintei, ruta e cea comună pe alei cu capetele lor), sunt 2 și sunt excluși din inele; la prima secundă dinainte de plecare stau la start; la sosire `walking` e fals cu 0 secunde rămase; la jumătate merg cu mai mult de 0 secunde rămase.
- Dacă sosesc, atunci rămân la locul din inelul țintei, iar ceilalți din inel nu se mută.

### Grupul de teste «lumina orei»
- Dacă citesc orele 7:00, 12:00, 16:30, 18:59, atunci faza e „zi”; 19:45, 20:00, 20:30, 21:00 „apus”; 22:30, 23:30, 1:00, 3:00, 4:30 „noapte”.
- Dacă compar zi, apus și noapte, atunci stelele sunt 0 ziua și 1 noaptea, luminozitatea emisferică scade zi → apus → noapte, întunericul crește, soarele coboară la apus și aproape dispare noaptea, iar orizontul apusului diferă de al zilei.
- Dacă trec minut cu minut de la 0 la 1 439, atunci între două minute alăturate lumina emisferică și întunericul diferă cu mai puțin de 0,08.
- Dacă citesc „20:21” → 1 221 minute; „7:05” → 425; „25:00” și lipsa → nul; fără ceas lumina e „apus”.

### Grupul de teste «planul de mulțime»
- Dacă cer `per_figure` pentru 900, 68 000, 82 000 de oameni la plafon 20 000 și 82 000 la 5 000, atunci 1, 4, 5, 20.
- Dacă împart [10,2; 33,3; 5,5; 51] în 100, atunci suma e 100 și a patra parte e cel puțin 50; [0, 0] în 5 dă [0, 0].
- Dacă cer planul de două ori pentru joi 9 iulie, 23:30, atunci e identic.
- Dacă cer planul la 17:00, 20:30, 23:30, 01:20, 05:40 (9 iulie), atunci oamenii numărați înăuntru diferă de telemetrie cu cel mult jumătate de siluetă pe sarcină plus 1%, siluetele nu depășesc 20 000 și suma siluetelor sarcinilor e suma planului.
- Dacă scena are public peste 200, atunci există un grup `stage:<scenă>` cu publicul la cel mult doi pași de telemetrie și balansul 1; suma publicului planului e suma rotunjită a audiențelor.
- Dacă sâmbătă 11 iulie la 17:20 o poartă are coadă, atunci există grup de coadă cu oamenii la cel mult 1,5 pași de coadă, în afară; culoarul porții are cel puțin jumătate din ritmul pe minut minus 1e-9; contabilitatea cozii e suma cozilor.
- Dacă terenul se umple, atunci sosirile sunt pozitive și de peste 5 ori plecările, iar ieșirile 0; la 02:30 sosirile și plecările sunt 0; la 05:40 plecările și ieșirile sunt pozitive, sosirile 0.
- Dacă terenul e închis (8 iulie, 08:00), atunci nimeni nu e numărat înăuntru și sunt sub 400 de siluete.
- Dacă o sursă live n-are numere, atunci planul are zero siluete și toate sarcinile zero.
- Dacă citesc planul, atunci un singur `per_figure` pentru tot terenul (cel puțin 3 la 23:30), iar siluetele × `per_figure` diferă de oamenii cu cel mult un pas.
- Dacă seturile sunt scena-1 (1 320 la 1 380) și scena-3 (1 395 la 1 455), atunci la 1 370 nu există tranzitie, la 1 386 una de la scena-1 la scena-3 cu pondere pozitivă, la 1 420 niciuna.
- Dacă audiența lui scena-1 e 9 000 și a lui scena-3 4 000 la 1 386, atunci există un flux de tranzitie între cele două, de peste 300 de oameni, cu ruta de cel puțin două puncte; la 1 370 nu există.
- Dacă un act cântă la minutul 1 350, atunci energia e „pornit”; la 1 390 tocmai s-a încheiat la 1 380; la 1 500 nu s-a încheiat recent.
- Dacă împachetez planul, atunci fiecare siluetă are un mod, un loc sau o rută și o culoare; mod și rute au dimensiunile cerute; există atât siluete care stau cât și care merg; există cel puțin un flux dus-întors, iar modul dus-întors apare.
- Dacă împachetez același plan de două ori, atunci locul și modul sunt identice octet cu octet.
- Dacă telemetria se mișcă cu o iterație (3 secunde), atunci mai puțin de 2% dintre siluete își schimbă sarcina.
- Dacă număr siluetele desenate în sarcinile de înăuntru, atunci diferă de telemetrie cu mai puțin de 4%, iar fiecare sarcină cu cel puțin 40 de siluete diferă de plan cu cel mult max(10; 15%).
- Dacă pun un pieton în fața unui public strâns, atunci densitatea e peste 4; la 30 de unități în spate e 0.
- Dacă iau 2 000 de poziții într-un grup de public, atunci toate sunt în semiplanul din fața barierei, iar mai multe sunt în prima jumătate a adâncimii decât în a doua.
- Dacă cer punctele plate pentru planul la 23:30 cu plafon 3 000 și 1 200 de puncte, atunci sunt între 300 și 1 300, suma greutăților diferă cu sub 15% de siluete, iar toate sunt între −60 și 160.

### Grupul de teste «calitatea»
- Dacă cer profilul „auto” la treapta de start, atunci plafonul e 20 000; „high” 25 000; „eco” 5 000; ultima treaptă are 5 000.
- Dacă dau 100 de cadre de 12 ms, apoi unul de 300 ms, apoi unul de 5 000 ms, atunci niciunul nu spune „lent”; apoi cadre de 28 ms spun „lent” într-un timp.
- Dacă dau cadre de 16, 16, 5 000, 16, 900, 16, 16, 400, 400, 400, 16 ms, atunci paznicul nu spune nimic; dacă dau opt cadre de 1 400 ms, atunci spune „nu face față” exact la al patrulea (și guvernatorul nu spune nimic pentru ele); după un cadru bun, patru cadre de 350 ms spun din nou la al patrulea.

### Grupul de teste «mulțimea la evacuare»
- Dacă pornesc o evacuare a lui `sector-1` (motiv „aglomerație”, 9 iulie, 22:14), atunci imediat după pornire nu există fluxuri `evac:`; la 0,6 × timpul de golire există; la timpul de golire plus 1 minut nu mai există; oamenii sectorului ajung la zero și cei înăuntru scad față de planul fără evacuare; primul punct al unui flux de evacuare e la sub 40 de unități de începutul unui traseu al planului.
- Dacă cer planul la 0,2, 0,5, 0,8 din timpul de golire cu plafon 3 000, atunci oamenii numărați înăuntru nu depășesc telemetria peste toleranță, iar siluetele nu depășesc plafonul plus numărul sarcinilor.

### Grupul de teste «urmărirea oamenilor trimiși»
- Dacă nimeni nu merge, atunci nu se urmărește nimic.
- Dacă trei oameni merg spre „poarta-1” (plecați la 18:00:00, 18:00:01, 18:00:02) și unul spre „bar-6” (mai devreme), atunci grupul ales e cel spre „poarta-1”, cu 3 oameni, mijlocul (10, 10), sosirea ultimului la 18:01:05 și cheia „poarta-1|2026-12-05T18:00:00Z”.
- Dacă sosirea e peste 38 s, atunci secundele rămase sunt 38; dacă a trecut, 0.

### Grupul de teste «harta pe tot ecranul și tastele»
- Dacă citesc adresa, atunci doar „?ecran=complet” (și „zona=x&ecran=complet&t=…”) înseamnă ecran complet; „?ecran=1”, „?ecran=” și adresa goală nu.
- Dacă scriu ecranul complet, atunci păstrez celelalte parametri (nivelul, cursorul, postul) și adaug „ecran=complet” la sfârșit; dacă îl scot, șterg doar acel parametru; de două ori înseamnă o dată.
- Dacă hărții îi dau focusul, atunci săgețile și W A S D mută, plus (și „=”) apropie, minus apropie invers, F comută ecranul complet (cu majusculă la fel).
- Dacă harta nu are focus și nu e pe tot ecranul, atunci săgețile, W și plus nu sunt ale hărții; în ecran complet sunt; F funcționează oriunde în afara câmpurilor și dialogurilor.
- Dacă ținta e un câmp de text, o zonă de text, un select, o zonă editabilă sau ceva într-un dialog, meniu, glisor, listă sau element `aria-modal`, atunci nicio tastă (nici F) nu e luată.
- Dacă tasta are ctrl, cmd sau alt, atunci aparține browserului; dacă a fost deja luată, nu se ia din nou; Enter, Spațiu și Escape nu sunt ale hărții; o țintă nulă nu e un câmp.
- Dacă eliberez o tastă, atunci direcția ei se eliberează în orice caz și în orice context.
- Dacă rotița e simplă, atunci zoomează doar cu focus sau în ecran complet; cu ctrl sau cmd întotdeauna.
- Dacă apăs Escape în ecran complet, atunci iese din el (și nu urcă un nivel); în afara lui urcă un nivel dacă există, altfel nu face nimic.
- Dacă un cran de rotiță (40, 53, 100, 120) merge în ambele sensuri, atunci mută camera cu 10% la 12%; un delta mai mic mută mai puțin; unul de 5 000 contează ca unul de 40; un ciupit (ctrl, delta 2) mută sub 3% și e proporțional și simetric.
- Dacă fereastra are sub 800 px înălțime (720, 799), atunci numerele și panoul din dreapta pornesc strânse în ecran complet; de la 800 (800, 900), nu.
- Dacă citesc sursele, atunci ecranul complet se scrie în adresă și se citește din ea; niciun fișier al hărții nu importă acțiuni de server, clientul de scriere al controlului, magazia sau jurnalul; Escape alege între ieșirea din ecran complet și un nivel mai sus; toate textele hărții au română și engleză (fără linii lungi de pauză); „Ecran complet” este textul românesc al butonului; bucla camerei folosește un spațiu de lucru făcut o dată, fără obiecte noi.

### Grupul de teste «cadrul hărții plate»
- Dacă dau o casetă de vedere unui raport de 2, atunci devine de acel raport cu același centru și nu mai mică; o valoare care nu e număr o lasă neschimbată; se citește și se scrie ca text fără pierdere.
- Dacă încadrez o zonă cu raportul ferestrei, atunci cadrul ei are acel raport; fără raport are forma veche.
- Dacă limitez o casetă, atunci nu e mai lată decât întreaga foaie și nici mai aproape de 1/8 din lățime, păstrează forma foii, centrul rămâne în foaie și numerele care nu sunt numere cad pe întreaga foaie; o casetă deja în limite nu se schimbă.
- Dacă mut caseta, atunci se mută cu unitățile cerute și se oprește la limite.
- Dacă apropii cu un factor în jurul unui punct, atunci punctul rămâne sub pointer; nu trec de cele două capete (1× și 8×); un factor inutilizabil nu schimbă nimic.
- Dacă ecranul e 1 200 × 500 pentru o foaie de 240 × 100, atunci o unitate are 0,2 pixeli; la 1 200 × 400 are 240/960; la 0 × 0 e pozitiv.
- Dacă țin o săgeată pe foaia plată, atunci sus înseamnă în sus pe foaie, o diagonală nu e mai rapidă, un cadru lung se taie la 0,1 s.

### Scenariul de browser 24 «Mersul oamenilor pe harta plată și camerele pe harta 3D»
- Dacă pornesc Event Control cu mișcare redusă și trimit „trimite 2 oameni de la crowd management la poarta 1” și apoi la „poarta 2”, atunci apar cel puțin 4 oameni care merg pe cel puțin 2 etape; fiecare etapă are o linie de rută și o etichetă cu „ s”; fiecare om are un gol la locul lui; nimeni nu e desenat și în inel.
- Dacă oamenii merg, atunci marcajul se mută în pași, ajung toți, ultimul pas văzut e la cel puțin 0,6 din drum și fiecare stă în inelul destinației, la sub 14 unități plate de capătul liniei și mai aproape de el decât de plecare; golurile rămân (cel puțin 4).
- Dacă rechem oamenii, atunci cineva merge înapoi, golurile se închid (0) și fiecare e iar la postul lui; consola nu are erori în afară de cele de WebGL.
- Dacă trimit 2 oameni la „poarta 3” și apăs „Apropie”, atunci `caseta de vedere a SVG-ului` se schimbă; stratul de mers are `pointer-events: none`, cadrul nu se mută, iar „Vedere de ansamblu” rămâne apăsabil.
- Dacă ceasul e 9 iulie, 17:30, atunci la „cât de aglomerat e la intrarea de nord-vest” QM răspunde că accesează o cameră, că e peste prag, „Vrei să trimit” și nu spune „aproximativ 0”; marcajul „cameră simulată” se vede; „Da” trimite oameni, vizibili pe harta plată și, dacă browserul poate 3D, pe cea 3D (`data-people-walking` ≥ 1).
- Dacă pornesc 3D, atunci cu comutatorul camerelor oprit `data-camera-markers` e 0; registrul are peste 50 de camere; la pornire markerii sunt exact atâția; după „QM, spune-mi unde se adună oamenii în zona blocului sanitar 6” apar marcajul și eticheta de pe hartă „cameră simulată” și `data-camera-cone` ia forma „C-NN:număr”; după „cât stoc are barul 6” conul și eticheta dispar; la oprirea comutatorului markerii sunt 0; fără erori în consolă.

### Scenariul de browser 08 «Event Control, harta»
- Dacă deschid `/control`, atunci harta se desenează (3D cu un canvas, sau plat cu SVG în `flat-surface`) și pagina derulează la 1280 × 720.
- Dacă harta e 3D, atunci apăs fiecare buton („Mută harta spre dreapta”, „… în sus”, „… în jos”, „… spre stânga”, „Apropie”, „Depărtează”), apoi cu focus pe hartă ArrowLeft, +, −, apoi „Vedere de ansamblu”, fără erori de pagină.
- Dacă cer mișcare redusă, atunci harta e plată, săgețile și zoom-ul schimbă `caseta de vedere a SVG-ului`; nimic nu acoperă comenzile (apăsare de probă pe fiecare); anunțul „Ai cerut mai puțină mișcare, așa că arăt harta plată.” e în interiorul hărții și se termină deasupra rândului de comenzi; „…” scoate „Pornește harta 3D”.
- Dacă deschid „Setări hartă”, atunci sunt vizibile „Apropie”, „Depărtează”, „Vedere de ansamblu”, „Ecran complet” și comutatorul „Hartă plată”; panoul nu există înainte; heatmap-ul pornit spune „Acoperire: N% din cei din incintă au locația pornită, adică M oameni (simulat). Celulele arată doar acești oameni.” și antetul „Heatmap locație: N% acoperire (simulat)”; legenda (din comutator) conține „Culoarea unui sector: cât de plin e (date simulate).” și rândul de heatmap, dar nu „camere simulate” și nu „căile de evacuare”; Escape închide numai setările; „Închide legenda” o închide; oprirea heatmap-ului scoate eticheta din antet.
- Dacă deschid `/control?ecran=complet`, atunci `data-full` e `true` și butonul „Ecran complet” are `aria-pressed` adevărat; un clic îl închide (`data-full` fals, adresa fără „ecran=complet”); alt clic îl redeschide (adresa îl are).
- Dacă ceasul e 14:00 și deschid un moment de 17:30 cu mișcare redusă, atunci harta e plată, bannerul spune „Vizualizezi 17:…”, acțiunile sunt blocate, iar „Lucrează de aici” face momentul prezent (adresa nu mai are `t=`).

### Scenariul de browser 43 «Telecomanda: harta 3D»
- Dacă pe ecranul de scenă (laptop) activez ecranul și de pe telefon apăs „Zboară la barul 6”, atunci adresa laptopului conține `loc=bar-6`; „Vedere de ansamblu” de pe telefon scoate `loc=bar-6`.

### Scenariul de browser 23 «QM: camerele»
- Dacă întreb QM despre zona blocului sanitar 6, atunci apare marcajul „cameră simulată”, iar la „găsește-mi bărbatul cu tricou roșu de la poarta 2” QM spune „nu recunosc persoane”.

## 8. Prompt de construcție

> **Context.** Construiești modulul „Harta 3D” al aplicației Cue Drop de la zero, într-un depozit nou și gol, la HACKSTAGE (codul scris înainte de eveniment este interzis, Art. 5.2; bibliotecile se declară, Art. 5.3). Citește mai întâi [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [../06-integrari.md](../06-integrari.md). Presupui că există deja: [06 Structura și deciziile](06-structura-decizii.md) (punctele de lucru, zonele, aleile, dispunerea terenului, harta plată de rezervă) și [08 Event Control](08-event-control.md) (pagina `/control`, vederea de control la 3 secunde, cursorul de timp, ceasul simulat, panourile). Dacă sunt gata, mai folosești [10 QM](10-qm.md) (camerele simulate), [21 Siguranța publicului](21-siguranta-publicului.md) (evacuarea), [25 Biletul meu și locația](25-bilet-locatie.md) (celulele de locație) și [34 Telecomanda](34-telecomanda.md).
>
> **Ce construiești.** O componentă de hartă 3D (three.js prin react-three-fiber, drei pentru comenzile camerei, postprocessing) încorporată în cadrul hărții din Event Control, cu înlocuitor automat pe harta plată. Fără rută proprie, fără date scrise, fără modele sau imagini pe disc. Tot ce se vede se construiește în cod.
>
> **Pașii, în ordine:**
> 1. **Conversia de coordonate și decizia de mod** (secțiunile 5.1 H3D-01 la H3D-05, 5.2, 4.3): pătratul 0 la 100 → 120 de unități, întoarcerile, „ce hartă se arată”, alegerea ținută în stocarea locală, detectarea WebGL și a randării software. Scrie întâi testele grupurilor «coordonate» și «ce hartă se arată» din secțiunea 7.
> 2. **Modelul de scenă** din datele hărții (4.1, 4.5, 5.1 H3D-04 la H3D-07, 5.4): puncte, oameni pe inele, cadrane, căi, copaci, ghirlande; testele grupurilor «adaptorul scenei», «legăturile hărții» și «oamenii pe inel». Folosește datele demo de la 4.4 (dispunerea generică pentru teste, dispunerea Beach, Please! pentru aspect).
> 3. **Scena de bază** (5.3, 5.12): canvas, lumină după ceasul simulat (tabelul 5.12.1), sol, locurile pe tipuri (scenă cu perete LED, poartă, bar, bloc sanitar, magazin, punct info, comandă, sector, stand, generic), etichete cu rezolvarea suprapunerilor, hover, clic, Escape, inel de selecție, tentarea sectoarelor, zone și garduri, decorul din jurul terenului. Testele «lumina orei», «etichete», «starea scenei».
> 4. **Camera** (5.5): limite, vedere de ansamblu (82%), zbor la loc (40%), încadrarea zonei (85%), taste, rotiță, butoane, ecran complet în adresă, turul, derivă, urmărirea oamenilor trimiși, comenzile de la telefon. Testele «camera: vederi», «limitele camerei și mișcarea», «urmărirea», «harta pe tot ecranul și tastele». Rândul de comenzi, „Setări hartă”, legenda, busola și scara: secțiunea 3.1.
> 5. **Oamenii de tură și mersul pe alei** (5.4, 5.8, H3D-41, H3D-42): graful aleilor, rute, mers cu capete lente, urgent 55%, pași la mișcare redusă. Testele «mersul oamenilor», «aleile și rutele», «harta plată: mersul». Implementează aceeași funcție de mers pentru 3D și pentru harta plată.
> 6. **Straturile operaționale** (5.10, H3D-36 la H3D-39, H3D-44, H3D-45): probleme, anunțuri, volum redus, evacuare, camere simulate (markeri instanțiați + con), heatmap de locație, pulsuri live.
> 7. **Mulțimea** (5.9, H3D-32 la H3D-35): planul pur (o funcție care primește numerele din vederea de control, programul, locurile și aleile), apoi desenarea cu mesh instanțiat și poziții calculate în shader; aceeași mulțime ca puncte pe harta plată. Testele «planul de mulțime», «mulțimea la evacuare».
> 8. **Performanță** (5.6, H3D-26 la H3D-30): trepte de calitate, guvernator, paznic de blocaj, pornire pe treapta cea mai joasă la randare software, desenare la cerere fără animații, oprire la fila ascunsă, instanțiere (bugetul de apeluri), fără obiecte noi în bucla de desenare. Testul «calitatea».
> 9. **Fallback și mișcare redusă** (5.2, H3D-23 la H3D-25, H3D-29, 3.2): harta plată ține locul scenei cât se încarcă și în toate cazurile de la H3D-23; mesajele de la 3.1.10 și 3.1.11.
>
> **Reguli nenegociabile.** Textele din interfață se copiază literă cu literă, în română și engleză (secțiunea 3); numerele (mărimi, culori, durate, praguri) sunt cele din secțiunea 5; fără em dash; diacritice cu virgulă (ș, ț). Harta nu scrie nimic (H3D-47). Aceleași date pentru 3D și plat (H3D-43). Nimic inventat: orice număr desenat vine din date, mulțimea e etichetată ca estimare în legendă (H3D-46). Determinism: același moment, același plan (H3D-32). Aspectul se judecă cu ochiul; regulile se testează.
>
> **Gata când:** scrii câte un test pentru fiecare linie din secțiunea 7, cu datele de la 4.4, iar toate trec; iar în browser harta 3D pornește în `/control`, comută pe harta plată cu comutatorul și cu mișcarea redusă, zboară la un loc la clic și revine cu „Vedere de ansamblu”.

## 9. Prioritate la demo

**Bonus.** Harta 3D este cel mai puternic efect vizual, dar demonstrația stă în picioare doar cu harta plată (modulul 06, care e obligatoriu). Se construiește doar după ce modulele obligatorii și importante merg. Dacă timpul e scurt, se livrează harta plată cu mulțimea ca puncte și mersul pe alei și se sare peste 3D.

| Nivel | Ce conține | Ore estimate cu AI |
|---|---|---|
| Minim | Conversia de coordonate, modelul de scenă, decizia de mod și înlocuitorul plat; scena simplă cu sol, cele nouă tipuri de loc ca forme simple, oamenii de tură ca capsule, etichete, hover, clic, Escape; camera cu vedere de ansamblu, zbor la loc și limite; „Hartă plată” / „Festival”; legenda simplă | 6 la 9 |
| Bun | Minimul plus: zone și garduri, departamentul ales cu linii de lumină, lumina după ceasul simulat, scena completă cu perete LED și fascicule, mersul oamenilor pe alei (3D și plat), tentarea sectoarelor, problemele și anunțurile, tastele, rotița, ecranul complet în adresă, „Setări hartă”, calitatea Auto/Înaltă/Economică, busola și scara, mișcarea redusă | 14 la 20 |
| Complet | Bunul plus: planul de mulțime cu siluete instanțiate și aceeași mulțime pe harta plată, evacuarea cu săgeți, camerele simulate (markeri și con), heatmap-ul de locație, turul cinematic, urmărirea oamenilor trimiși, comenzile de la telefon, decorul din jur (mare, tren, mașini, camping, roată), efectele de ecran (ocluzie, bloom, tilt-shift), guvernatorul și paznicul de blocaj | 32 la 45 |
