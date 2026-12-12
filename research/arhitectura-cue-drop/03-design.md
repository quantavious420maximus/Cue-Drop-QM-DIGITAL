# Design: aspectul „Titanium Dark” al lui Cue Drop

Fișier de bază. Îl citesc toți cei care construiesc ecrane. Spune cum arată aplicația, așa încât o echipă să refacă aspectul de la zero, fără a vedea codul vechi. Nu conține cod: valorile sunt date ca tabele și propoziții. Rolul fiecărei culori, mărimi și durate este fixat aici; un modul care are nevoie de altceva trebuie să ceară mai întâi o schimbare în acest fișier.

Fișiere înrudite: [01-produs.md](01-produs.md), [02-stack-si-conventii.md](02-stack-si-conventii.md), [04-date.md](04-date.md), [05-roluri-si-acces.md](05-roluri-si-acces.md). Cadrul aplicației (bara laterală, bara de sus, bara de file, turul, comutatorul RO/EN) este descris pe larg în [03 Cadrul aplicației](module/03-cadru-limba-tur.md); aici sunt doar valorile lui de aspect.

Cum se citește: secțiunile 2 până la 4 sunt valorile (culori, litere, măsuri). Secțiunea 5 este despre pictograme. Secțiunea 6 este lista componentelor, cu variante și stări. Secțiunea 7 arată cum se așază componentele pe cele patru tipuri de ecran. Secțiunea 8 este mișcarea. Secțiunea 9 leagă totul de fișierul Figma. Secțiunea 10 spune ce nu facem. Unde un fișier mai vechi (de exemplu propunerea de interfață din 4 decembrie 2026) spune altceva decât codul aplicației de referință, are dreptate codul.

Unități: „rem” înseamnă 16 px (1 rem = 16 px); mărimile sunt date și în px unde ajută. Culorile sunt hexazecimale sau rgb cu opacitate.

## 1. Principii

### 1.1 Cum trebuie să se simtă aspectul

1. **Un singur mod, întunecat.** Aplicația are doar tema întunecată „Titanium Dark”. Nu există temă deschisă și nu trebuie construită una. Singura excepție este magazinul de bilete (secțiunea 2.9), care are o variantă a aceleiași teme cu alt accent, tot pe fond închis.
2. **Titan negru, grafit, cyan.** Solul paginii este negru-albăstrui (#141b24), cardul este grafit (#202a35) cu margine de 1 px, acțiunea principală și starea aleasă sunt cyan electric (#00b8eb). Restul culorilor apar numai ca stare.
3. **Culoarea spune ce stare are un lucru, nu decorează.** Roșu înseamnă urgent și cere un om acum. Chihlimbar înseamnă important sau avertisment, și nu trebuie citit niciodată ca roșu. Verde înseamnă operațional, rezolvat. Cyan înseamnă acțiune principală, element ales, sau cel mai jos nivel de semnal („de urmărit”). Gri înseamnă text estompat și neutru.
4. **Calm.** Un rând pe element, detaliile la cerere (rânduri pliate, „Mai multe opțiuni”, „Cum se citește”). O pagină trebuie să arate cel mult patru cifre mari într-un rând. O cifră care lipsește se desenează ca liniuță, niciodată ca număr inventat.
5. **Trei niveluri de text într-un card:** titlu, subtitlu, corp. Cel mult trei niveluri de umbră în toată aplicația.
6. **Suprafețe de sticlă doar pentru ce plutește.** Bare, foi, popovere, notificări și etichete de pe hartă sunt translucide cu estompare; cardurile de pagină sunt opace.
7. **Mișcare scurtă și utilă.** Nimic de nivel de interfață nu durează peste 500 ms. Se mișcă doar transformarea și opacitatea (singura excepție: culorile la hover, 160 ms).
8. **Doar valori din tokeni.** Nicio culoare hex, nicio curbă de mișcare și nicio durată în milisecunde scrise direct într-o pagină sau componentă; totul vine din tokenii de la secțiunile 2, 4 și 8. Excepții permise: scena 3D, pagina de răspuns fără React (6 culori scrise de mână, cu valorile din tabelele 2.1 și 2.2; vezi 2.3), și linii marcate explicit cu motivul.

### 1.2 Accesibilitate (obligatorie)

| Zonă | Regulă |
|---|---|
| Contrast text | Textul mic trebuie să aibă cel puțin 4,5:1 pe orice fundal pe care aplicația îl pune sub el: ink, ink-2, ink-3 pe canvas, surface, sunken, hover, raised; brand-ink pe aceleași suprafețe și pe tentele cyan; scarlet-ink, ok-ink, warn-ink pe raised, surface, canvas și pe tentele lor; on-strong pe umplerile cyan și roșii; on-brand pe cyan. Un test din aplicația de referință calculează toate perechile și pică sub 4,5:1. |
| Contrast grafic | Pictogramele, marginile de control, barele, punctele și textul mare trebuie să aibă cel puțin 3:1: brand pe surface și canvas, scarlet pe surface și canvas, ok pe surface, warn pe surface și canvas, ink-3 pe surface, marginea de control (#71839a) pe surface și canvas, marginile cyan, chihlimbar, roșie și verde pe card. |
| Eticheta pe umplere | Eticheta de pe o umplere cyan sau roșie trebuie să fie închisă (#04202b, 7:1 pe cyan). Alb pe #00b8eb are doar 2,3:1 și nu trebuie folosit. |
| Margine de câmp | Marginea unui câmp, a unei casete bifabile și pista oprită a unui comutator trebuie să fie marginea de control (#71839a), nu marginea cardului (#384758, sub 3:1). |
| Focus de tastatură | Orice element care primește focus de tastatură trebuie să arate unde este: inel cyan de 3 px (cyan cu opacitate 0,55) în jurul lui. Butoanele primesc în plus un contur de 2 px cyan, decalat cu 2 px, care câștigă peste orice umbră proprie a butonului. Un buton fără semn de focus este o greșeală. În magazin inelul este verde. Linkul „Sari la conținut” („Skip to content”) este primul stop al lui Tab în consolă: invizibil până primește focus, apoi o pastilă ridicată (fond raised, înălțime 44 px) în colțul stânga-sus, în stratul cel mai de sus. |
| Ținte de atingere | Pe ecran atins (pointer grosier) orice control care stă singur trebuie să aibă cel puțin 44 px în ambele sensuri: butoane, câmpuri, file, legături-item, rânduri de meniu, casete bifabile cu eticheta lor, rezumatul unui rând pliat. Controalele mici (buton pictogramă, buton mic, pastilă-filtru, comutator) au zona de atingere extinsă cu 10 px în jurul lor, deși se desenează mici. |
| Mișcare redusă | Cu „mișcare redusă” cerută de sistem, fiecare alunecare, scalare și arc devine o estompare de 200 ms; scheletul nu se mai animă; ținta turului nu mai alunecă. Vezi secțiunea 8.4. |
| Transparență redusă | Cu „transparență redusă” cerută de sistem, materialele devin suprafețe opace (surface sau canvas), estomparea dispare, barele devin solide. |
| Contrast mai mare | Cu „contrast mai mare” cerut de sistem, materialele devin opace, separatoarele iau culoarea separatorului puternic, iar marginea cardului ia culoarea marginii de control. |
| Culoarea nu e singurul semnal | O stare importantă trebuie să aibă și text sau formă: „date vechi de <n> s” are un triunghi cu semn de exclamare; nivelul unui semnal are eticheta „de urmărit”, „important”, „urgent”; un link din text curent este subliniat (sublinierea are 45% din culoarea textului); răspunsul „Da” sau „Nu” în vigoare are bifă și margine mai închisă, nu doar culoarea cyan. |
| Nume accesibile | Un buton fără text (pictogramă) trebuie să aibă nume accesibil și sugestie (tooltip). Un comutator are nume accesibil. Un dialog de confirmare este `alertdialog` cu focusul pornit pe butonul sigur. Valoarea lipsă a unei cifre se citește „n/a”. |
| Limba | Atributul de limbă al documentului trebuie să fie limba cererii („ro” sau „en”); fiecare opțiune a comutatorului de limbă are propriul atribut de limbă. |
| Citire pe telefon | Pe paginile din afara consolei, sub 640 px, subtitlul crește la 14/20 px și corpul la 13/18 px, ca textul curent să nu stea la nivelul de legendă. |

## 2. Culori

Aplicația are trei straturi de culoare: **primitive** (valori brute, nu le cere o componentă), **semantice** (ce cere o componentă) și **utilitare** (aceleași nume semantice puse la dispoziția stilurilor de pagină). Un ecran nou trebuie să ceară doar nume semantice. Toate valorile de mai jos sunt cele din aplicația de referință și trebuie păstrate exact (un test le verifică).

### 2.1 Culori primitive

| Nume | Valoare | Folosit pentru |
|---|---|---|
| sky 50 | #d9f4fc | cyan foarte deschis (ilustrații, clipuri desenate) |
| sky 100 | #b8eafa | cyan deschis |
| sky 300 | #4fd0f5 | cyan pentru text mic pe tentă; capătul de sus al umplerii la hover |
| sky 400 | #33c6ef | cyan la apăsare |
| sky 500 | #00b8eb | „Electric Cyan”: acțiune principală și stare aleasă |
| sky 600 | #0aa3d2 | cyan mai închis |
| sky 700 | #0a7fa3 | cyan închis |
| sky 800 | #0b5f7a | cyan foarte închis |
| sky 900 | #1a4659 | tentă cyan puternică (apa de pe hartă, fundalul unei file alese) |
| sky 950 | #1c3c4d | tentă cyan discretă |
| scarlet 300 | #ff8e96 | text roșu mic |
| scarlet 400 | #ff9299 | roșu la apăsare |
| scarlet 500 | #ff747d | „Critical Red”: urgență |
| scarlet 950 | #3f343f | tentă roșie |
| slate 0 | #ffffff | alb pur (hârtia unui cod QR, butonul comutatorului) |
| slate 25 | #f2f5fa | text principal |
| slate 100 | #dfe6ee | gri deschis |
| slate 200 | #c5d0dd | text secundar |
| slate 300 | #a4b3c5 | text terțiar, estompat |
| slate 600 | #384758 | marginea cardului |
| slate 700 | #435266 | gri închis |
| slate 800 | #303b47 | suprafață ridicată |
| slate 850 | #202a35 | suprafața cardului (grafit) |
| slate 900 | #18212b | fântâna din interiorul unui card |
| slate 950 | #141b24 | solul paginii (titan negru) |
| ecran | #0b1016 | fundalul unui ecran care arată o imagine sau un video, mai închis decât solul |

Numele „sky”, „scarlet” și „slate” sunt mai vechi decât tema: sky este familia cyan, scarlet familia roșie, slate griurile de titan. Treptele 50 și 100 sunt deschise, de la 800 în sus sunt închise, în orice temă.

### 2.2 Culori semantice

| Nume | Valoare | Rol |
|---|---|---|
| canvas | #141b24 | solul paginii; fundalul câmpului de căutare rapidă; fundalul hărții |
| surface | #202a35 | cardul, panoul; materialele translucide devin surface la transparență redusă |
| sunken | #18212b | fântâna din interiorul unui card: pista unei bare, insigna neutră, fundalul câmpului, bara laterală, antetul tabelului, fundalul pastilei de conexiune |
| raised | #303b47 | ce stă pe un card: buton secundar, insignă neutră, dialog, filă aleasă |
| hover | #2a3542 | rând peste care trece cursorul; rând de meniu apăsat |
| ink | #f2f5fa | text principal |
| ink-2 | #c5d0dd | text secundar |
| ink-3 | #a4b3c5 | text terțiar, estompat, substituent de câmp |
| on-brand, on-strong | #04202b | eticheta de pe umplere cyan sau roșie |
| paper | #ffffff | hârtia unui cod QR, indiferent de temă |
| paper-ink | #0f1b2a | modulele întunecate ale unui cod QR (raport cu hârtia cel puțin 7:1) |
| card-border | #384758 | marginea de 1 px a cardului |
| line | rgb(164 179 197) cu opacitate 0,14 | separatoare în interiorul unui card |
| line-strong | rgb(164 179 197) cu opacitate 0,30 | separatoare puternice, contur de buton secundar, linia unei cronologii |
| control-edge | #71839a | marginea unui câmp, a unei casete, pista oprită a unui comutator (3:1) |
| brand, brand-strong | #00b8eb | acțiune principală, stare aleasă, punct de progres |
| brand-press | #33c6ef | la apăsare |
| brand-ink | #4fd0f5 | text cyan mic pe tentă; linkuri; eticheta unei file alese |
| brand-tint | #1c3c4d | fundal cyan discret (rând activ, filă de meniu curentă, notă) |
| brand-tint-2 | #1a4659 | fundal cyan puternic (indicatorul unui control segmentat, filă aleasă, numărul unui rând) |
| scarlet, scarlet-strong | #ff747d | urgență, punctul „live”, conexiune pierdută |
| scarlet-press | #ff9299 | la apăsare |
| scarlet-ink | #ff8e96 | text roșu mic |
| scarlet-tint | #3f343f | fundal roșu discret |
| ok | #66d6aa | verde operațional |
| ok-ink | #7dddb7 | text verde mic |
| ok-tint | #294044 | fundal verde discret |
| warn | #f1be72 | chihlimbar: avertisment, important; nu trebuie citit ca roșu |
| warn-ink | #f4c784 | text chihlimbar mic |
| warn-tint | #3b3d3d | fundal chihlimbar discret |

Umpleri și efecte de culoare:

| Nume | Valoare | Folosit pentru |
|---|---|---|
| umplere principală | gradient vertical de la #2cc5f2 la #00a9d9; la hover de la #4fd0f5 la #0ab5e6 | butonul principal |
| sclipire | gradient vertical de la alb 4,5% la transparent, pe primele 62% | suprafețe de card, buton secundar, foi, dialoguri |
| inel de focus | umbră de 3 px, cyan cu opacitate 0,55 | focus de tastatură |
| umbră de obiect | umbră de contur 0 3 px 5 px, rgb(5 9 14) la 0,45 | obiecte fără cutie: pictograme de loc, avatare, orbul QM |
| perdea | rgb(5 9 14) la 0,62 | straturi modale |
| fundal etichete pe hartă | rgb(20 27 36) la 0,88 | eticheta unui loc de pe hartă |

### 2.3 Materiale translucide

Estomparea este aceeași peste tot: 20 px cu saturație 1,6.

| Material | Valoare | Folosit pentru |
|---|---|---|
| subțire | rgb(32 42 53) la 0,74 | cel mai transparent; folosit doar cu text ink |
| obișnuit | rgb(32 42 53) la 0,86 | etichete de comandă peste hartă, piulițe de pe hartă, indicator de detaliu al unei cifre |
| gros | rgb(32 42 53) la 0,95 | foi, popovere, notificări, notificările de sub pastila de conexiune, bule de stare |
| chrome | rgb(20 27 36) la 0,86 | antet de site lipit, banda „Demo”, antetul sticky al coloanei „Ce cere atenție” |
| bară | rgb(20 27 36), opac | bara de file de pe telefon și banda de sub ea |
| margine | rgb(255 255 255) la 0,07 | contur interior de 1 px al materialelor |
| muchie | rgb(164 179 197) la 0,20 | conturul de 0,5 px al etichetelor de pe hartă |

Pagina de răspuns fără React (modulul 03, secțiunea 5.4) își scrie singură șase culori cu valorile din tabele: canvas, surface, ink, ink-3, margine (card-border) și brand.

### 2.4 Culorile de stare (ok, atenție, pericol)

| Stare | Umplere sau punct | Text mic | Fundal discret | Margine pe card | Folosire |
|---|---|---|---|---|---|
| ok | #66d6aa | #7dddb7 | #294044 | ok la 42% | operațional, rezolvat, la timp, comutator pornit, om de tură |
| atenție | #f1be72 | #f4c784 | #3b3d3d | warn la 42% sau 45% | important, avertisment, simulare, privești alt moment decât prezentul, date vechi, notă care trebuie citită înainte de a acționa |
| pericol | #ff747d | #ff8e96 | #3f343f | scarlet la 38% până la 45% | urgent, conexiune pierdută, acțiune distructivă, punct „live” |
| cyan | #00b8eb | #4fd0f5 | #1c3c4d | brand la 42% până la 70% | ales, curent, acțiune principală, informare |

Reguli de folosire:
1. Roșul trebuie rezervat urgenței reale. Insigna „live” și tonul „scarlet” trebuie folosite doar pentru urgență.
2. Nivelurile unui semnal din „Ce cere atenție” sunt trei: 1 „de urmărit” / EN „to watch” (cyan), 2 „important” / EN „important” (chihlimbar), 3 „urgent” / EN „urgent” (roșu). Un card de semnal de nivel 3 care nu e în lucru primește marginea roșie estompată (ton „urgent”).
3. Pe o hartă, o alertă de nivel 3 are inel roșu, una mai joasă inel chihlimbar; numărătoarea de pe etichetă este chihlimbar, sau roșie dacă locul are semnale.
4. Ce este simulat se spune în nota de la capătul paginii, în text liniștit (ink-3); nu se colorează.

### 2.5 Harta de căldură pentru densitate

Există trei scări, fiecare cu un rol precis. Ele trebuie să rămână distincte una de alta.

**A. Ocuparea unui sector (bare, cartonașe, tonul din Event Control).** Ocuparea este numărul de oameni împărțit la capacitate. Peste ocuparea 0,85 tonul este chihlimbar, de la 0,95 în sus roșu, altfel verde. Tonul colorează punctul rândului, valoarea și bara subțire de sub rând (pista are ink-3 la 38%, înălțime 0,25 rem la bare, 0,3 rem la cartonașe).

**B. Culoarea unui sector pe harta plată.** Se calculează un coeficient k din ocupare: (ocuparea minus 0,45) împărțit la 0,5, limitat între 0 și 1. Culoarea sectorului este în spațiul de culoare HSL: nuanța 150 minus 150·k (adică de la verde, prin galben, la roșu), saturația 85%, luminozitatea 50%, opacitatea 0,08 plus 0,3·k. Un sector fără date primește tenta cyan discretă (brand-tint). Conturul sectorului este cyan la 0,4 opacitate, 0,2 unități. Culoarea trece de la o valoare la alta în 400 ms cu curba „smooth”.

**C. Heatmap de locație (celule din locațiile cu acord).** Culoarea unei celule depinde de ponderea ei din cea mai aglomerată celulă afișată (0 până la 1). Scara are trei opriri, cu interpolare liniară între ele:

| Pondere | Culoare | Aspect |
|---|---|---|
| 0 | rgb(64 92 255) | violet-albastru: liniștit |
| 0,5 | rgb(255 46 160) | magenta |
| 1 | rgb(255 214 0) | galben: cea mai aglomerată |

Opacitatea celulei este 0,45 plus 0,4·pondere (hartă plată și ecranul de participant 0,35 plus 0,5·pondere). Scara este aleasă să iasă în evidență pe gazonul verde și pe nisipul solului, ceea ce nu face o scară de la albastru la roșu; ea nu trebuie înlocuită cu aceea. Legenda spune cât din oameni sunt observați („Heatmap locație: observat doar la {pct}% din cei din incintă ({source}). Ceilalți oameni nu apar în celule.” / EN „Location heatmap: observed for only {pct}% of the people inside ({source}). The other people do not appear in the cells.”; fără date: „Heatmap locație: fără date de locație acum.” / EN „Location heatmap: no location data right now.”).

Alte praguri de ton folosite de panouri: coadă la poartă cel puțin 400 persoane = chihlimbar, cel puțin 900 = roșu; stoc sub 20% = chihlimbar, sub 10% = roșu.

Pe hartă, oamenii de tură au culoare de departament în HSL (nuanță proprie fiecărui departament, saturația 75%, luminozitatea 62%); legenda spune „vestă albastră pentru departamentul ales, gri în rest” („blue vest for the chosen department, grey for the rest”).

### 2.6 Culori de cronologie și program

- Cronologia (punctele): cyan implicit, roșu, verde sau gri (ink-3).
- Coloanele programului pe scene (patru culori care se repetă): violet #8f7fd6 (singura culoare brută din aplicație, păstrată ca atare), chihlimbar, cyan, verde. Fiecare spectacol are fundalul culorii coloanei amestecată 22% cu surface.
- Pe cursorul de timp, un set de program este o piuliță cu umplere cyan 26% peste raised, pe benzile 1 și 2 verde și chihlimbar 22%.

### 2.7 Variabilele vechi

Numele mai vechi (fond, text, accent, margine, eroare, succes, avertisment, rază) se mapează pe tokeni doar sub elementul rădăcină care poartă atributul `data-ui` cu valoarea „apple” (corpul paginii îl are), ca vechile componente să se deseneze la fel. Noul cod trebuie să ceară tokenii direct și nu trebuie să redefinească acele nume în afara regulii.

### 2.8 Light și dark

Nu există light. Singura temă este cea întunecată; documentul declară schema de culori „dark”. Atributul de temă acceptă valoarea „dark” doar ca sinonim al temei unice. Nu trebuie construită comutare de temă.

### 2.9 Varianta magazinului (Beach, Please! pentru demo)

Paginile magazinului de bilete, coșului, plății simulate și comenzii (grupul de rute al magazinului) poartă o variantă a temei, desenată după structura și senzația paginii organizatorilor, fără nicio imagine, font sau foaie de stil a lor (vezi regulile din [brand/README.md](../brand/README.md)). Sub ea tokenii sunt re-puntați, așa că toate componentele din secțiunea 6 se desenează în noua culoare. Consola rămâne Titanium Dark.

| Nume | Valoare | Folosire |
|---|---|---|
| sol | #0a0b0a | fundal (cu strălucire verde radială în sus și grăunte de zgomot la 0,08) |
| card | #171917 | cardul; cardul 2: #121412 |
| fântână | #101210 | corespondentul lui sunken |
| ridicat | #232723 | corespondentul lui raised |
| hover | #1f231f | |
| margine card | #2c312c | |
| margine bară | rgb(255 255 255) la 0,09 | |
| text | #f4f6f3 | text principal; secundar #d3d8d0; terțiar #adb5aa |
| verde | #5be04c | accent (focus, preț „golden”) ; neon #62f53e |
| mov | #ee95f7 | accent pentru bilet „premium” |
| roșu | #ff7b7b | |
| brand (acțiune) | #3fc93a | umplere de la #3fc23d la #2c9f2f; text pe umplere #031207; la hover de la #4bd048 la #32ac35 |
| inel de focus | verde #5be04c la 0,6 | |
| margine de control | #7b8678 | |

Fontul de afiș al magazinului este Anton (greutate 400), majuscule, pentru titluri, prețuri și numele biletelor; textul curent rămâne Inter. Cardurile de bilet sunt tentate verde pentru „Golden Circle” (margine rgb(98 220 80) la 0,6) și mov pentru „VIP” (margine rgb(206 118 226) la 0,55).

## 3. Tipografie

### 3.1 Familii

| Rol | Familie |
|---|---|
| UI și display | **Inter** (subseturile latin și latin-ext, necesar pentru diacriticele românești), servit de aplicație la compilare, nu de un CDN la cerere; afișare „swap”. Șir de rezervă, în ordine: fontul de sistem Apple (SF Pro Text, pentru display SF Pro Display), BlinkMacSystemFont, system-ui, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif |
| Mono | ui-monospace, SF Mono, SFMono-Regular, Menlo, Consolas, monospace |
| Afiș | **Anton**, greutate 400 (licență liberă), pentru numele șabloanelor din studioul fanilor puse peste clipuri, ca pe un afiș de line-up, și pentru magazinul de bilete (varianta 2.9) |

Titlurile h1, h2, h3 folosesc fonta display, înălțime de rând 1,15 și spațiere între litere -0,014 em. Corpul paginii: înălțime de rând 1,5, netezire de caractere activă (antialiasing), randare optimizată pentru lizibilitate, dimensionare optică automată. Elementele de formular moștenesc familia textului.

Nu trebuie copiat fontul comercial Helvetica Now Display al organizatorilor (e al unui terț, vezi [brand/README.md](../brand/README.md)).

### 3.2 Scara de mărimi

| Nume | Mărime / înălțime de rând | Folosire |
|---|---|---|
| caption2 | 11 px / 14 px | etichete mici, antet de tabel, etichete de grup din meniu, indiciu de tastă |
| caption | 12 px / 16 px | legende, corp de card, eticheta de pastilă |
| footnote | 13 px / 18 px | subtitlu de card, meniu, butoane, câmp de căutare rapidă |
| body | 14 px / 20 px | text curent, câmp |
| callout | 15 px / 21 px | titlu de card, rând numerotat, titlu de rând |
| headline | 17 px / 22 px | titlul cardului de tur, ceasul camerei, valoare de cifră în varianta text, titlul unui produs |
| title3 | 20 px / 26 px | titlu al camerei Event Control în varianta compactă |
| title2 | 22 px / 28 px | titluri mari de secțiune (rezervat) |
| title1 | 28 px / 34 px | titlul cardului de autentificare |
| large | 34 px / 40 px | rezervat |

### 3.3 Niveluri de text și titluri

| Nivel | Mărime / înălțime | Greutate | Spațiere | Culoare | Unde |
|---|---|---|---|---|---|
| titlu de card | 15 / 21 px | 600 | -0,01 em | ink | primul rând al oricărui card |
| subtitlu de card | 13 / 18 px | 400 | normală | ink-2 | al doilea rând |
| corp de card | 12 / 17 px | 400 | normală | ink-3 | al treilea rând |
| etichetă deasupra unei cifre („eyebrow”) | 12 / 16 px | 600 | +0,01 em | ink-3 | deasupra unei valori; în rândul de cifre devine 13 / 18 px, ink-2 |
| titlu de pagină | 31 / 38 px (1,9375 / 2,375 rem) | 600 | -0,02 em | ink | antetul unei pagini; sub 640 px: 24 / 30 px |
| titlu de panou, de secțiune, de foaie, de dialog | 19 / 24 px (1,1875 / 1,5 rem) | 600 | -0,012 em | ink | `h2` ale panourilor; la `h3` panou 16 / 22 px |
| subtitlu de pagină | 13 / 20 px | 400 | normală | ink-3 | sub titlu, lățime maximă 68 caractere |
| subtitlu de panou | 12 / 18 px | 400 | normală | ink-3 | sub titlul panoului, maximum 76 caractere pe rând |
| valoare de cifră (rând „kpi”) | 31 / 36 px | 600 | -0,02 em | ink | tabulară; sub 640 px 24 / 30 px; în Event Control pe ecran înalt 32 / 38 px |
| valoare de cifră (rând obișnuit) | 26 / 32 px | 600 | -0,02 em | ink | tabulară; în rând „compact” pe telefon 18 / 24 px |
| valoare-text (în loc de număr) | 17 / 22 px (în rând „kpi” 19 / 24 px) | 600 | -0,012 em | ink | cel mult două rânduri, echilibrat |
| antet de tabel | 11 px, majuscule | 600 | +0,04 em | ink-3 | pe fond sunken |
| text de tabel | 13 px | 400 | normală | ink | celulă; pe telefon: nume 15 / 21 px 600, valoare 15 / 21 px 600 tabulară, meta 12 / 18 px ink-3 |
| etichetă de grup în meniu | 11 / 16 px, majuscule | 600 | +0,05 em | ink-3 | |
| cuvântul de marcă | 22 / 24 px, litere mici | 600 | -0,02 em | ink | „cue drop” cu punctul final în cyan (brand) |
| sloganul mărcii | 10 / 14 px, majuscule | 500 | +0,06 em | ink-3 | sub cuvântul de marcă |
| buton | 13 / 20 px (mic 12 px, mare 15 px) | 600 | -0,004 em | după variantă | |
| insignă | 12 / 18 px | 600 | normală („live”: +0,04 em) | după ton | |
| câmp | 14 / 20 px | 400 | normală | ink | |
| rând de meniu | 13 px | 500 (curent 600) | normală | ink-2 (curent brand-ink) | pe telefon, în foaie 15 px |
| etichetă de filă pe telefon | 12 / 16 px | 500 (curentă 600) | normală | ink-2 (curentă brand-ink) | |
| titlu de autentificare | 28 / 34 px | 700 | -0,024 em | ink | |
| ceasul camerei | 17 / 22 px | 600 | -0,01 em | ink | Event Control (în cursorul de timp ora are 16 px, iar pe ecran lat cu titlu 19 px) |

Cifrele dintr-un tabel sau dintr-un contor trebuie să fie tabulare (aceeași lățime pentru fiecare cifră), alinierea numerelor din tabel la dreapta.

### 3.4 Pe ecranul de scenă și pe telecomandă

Slide-urile și prompterul au mărimi fluide (clamp), nu scara de mai sus; vezi secțiunea 7.4.

## 4. Spațiere, raze, umbre, estompare, straturi, puncte de rupere, înălțimi de cadru

### 4.1 Spațiere

Grila este de 4 px. Valorile numite: 4, 8, 12, 16, 20, 24, 32, 40 px. Pe lângă ele, componentele folosesc valori în rem care sunt multipli ai lui 0,05 rem (de exemplu 0,55 rem, 0,75 rem, 1,15 rem); aceste valori sunt date la fiecare componentă (secțiunea 6) și trebuie respectate.

| Măsură | Valoare |
|---|---|
| Chenarul paginii (gutter) | 1 rem sub 768 px; 1,75 rem de la 768 px; în consolă de la 768 px 1,25 rem |
| Lățimi de pagină | „wide” 80 rem (în consolă de la 768 px: 90 rem); „page” 64 rem (în consolă, paginile Echipa și Program iau lățimea „wide”); „narrow” 40 rem; „form” 28 rem; „full” fără limită |
| Padding pagină | sus 1,5 rem (cu „flush”: 0,75 rem), laterale = chenarul, jos 4 rem |
| Spațiu între panouri și carduri | 0,75 rem (stivă de panouri), 1 rem (stivă obișnuită), 1,5 rem (stivă largă) |
| Padding card (clasa veche) | 20 px; panou 1,1 rem sus, 1,15 rem laterale, 1,15 rem jos; cartonaș de cifră 0,8 rem / 1 rem |
| Gol sub antetul de pagină | 1,25 rem (în cadrul consolei 0,5 rem plus golul de 0,75 rem) |

### 4.2 Raze

| Nume | Valoare | Folosire |
|---|---|---|
| xs | 6 px | linkuri focusate, rezumate |
| insignă | 7 px | insigne |
| mic | 8 px | butoane mici, intrări de meniu, indicator de segmentat, câmp mic |
| control | 10 px | butoane, câmpuri, segmentat, rânduri de listă, note, rânduri numerotate, tile-uri |
| 12 px | | cod QR pe hârtie, bule de chat, cartonaș în panou, marca mică |
| card | 14 px | carduri, panouri, popovere, toasturi, harta în card, cardul de cod QR al biletului |
| foaie | 18 px | foi, dialog de autentificare, foaia „Mai mult” (doar colțurile de sus) |
| pilulă | 999 px | pastile, chipuri, comutator, puncte, bare de progres |

Marca de aplicație: 12 px la 2,75 rem în bara laterală lată, 8 px la 1,6 rem pe telefon și în antet. Orbul QM este un cerc de 3,5 rem.

### 4.3 Umbre (cel mult trei niveluri)

| Nivel | Valoare | Folosit pentru |
|---|---|---|
| 1 | 0 1 px 2 px rgb(5 9 14 / 0,30) și 0 8 px 22 px -10 px rgb(5 9 14 / 0,45) | carduri |
| 2 | 0 2 px 4 px rgb(5 9 14 / 0,32) și 0 14 px 30 px -10 px rgb(5 9 14 / 0,55) | card ridicat la hover, rând apăsat, sugestie |
| 3 | 0 4 px 10 px rgb(5 9 14 / 0,35) și 0 30 px 64 px -14 px rgb(5 9 14 / 0,70) | foi, popovere, dialoguri, toasturi, panoul QM |
| obiect | 0 3 px 5 px rgb(5 9 14 / 0,45), ca umbră de contur | obiecte fără cutie |

Alte umbre fixe: luciul butonului principal (0 8 px 18 px -10 px, cyan la 0,7, plus muchie luminoasă interioară albă 0,3 sus); muchia interioară a butonului secundar (albă 0,05 sus); marginea de sticlă (1 px interior rgb(255 255 255 / 0,07)); fântâna de sub bara de sus (un gradient de 10 px de la rgb(5 9 14 / 0,28) la transparent, în loc de linie).

### 4.4 Estompare

Estomparea fundalului este peste tot „blur 20 px, saturație 1,6” (vezi 2.3). Estomparea apare la intrare de la 0 la 20 px, deci foile și popoverele intră „din ceață”. Nu există alte valori de estompare.

### 4.5 Straturi (z-index)

| Strat | Valoare | Ce stă aici |
|---|---|---|
| hartă | 10 | harta, controalele ei |
| foaie | 20 | foi, panouri laterale |
| QM | 25 | orbul și panoul QM |
| bară | 40 | bara de sus lipită, bara de file, coloana „Ce cere atenție” lipită |
| popover | 50 | popovere, perdele, dialoguri, foaia de meniu, ținta turului; panoul de anunț al camerei de control stă la 51 |
| toast | 60 | notificările (centrate sus) |
| live | 70 | pastila de conexiune |
| banner | 80 | banda „Demo”, cardul turului, linkul „Sari la conținut” |

Pe ecranul de scenă pastila de oprire stă cu 1 peste banner.

### 4.6 Puncte de rupere

Punctele sunt în rem și px. Un modul nu trebuie să introducă puncte noi fără a le adăuga aici.

| Lățime | Ce se schimbă |
|---|---|
| 30 rem (480 px) | lista de definiții trece pe o coloană; antetul magazinului se strânge (contul devine pictogramă); butoanele din subsolul foii iau toată lățimea sub 480 px |
| 40 rem (640 px) | tabelele devin liste grupate; rândul de cifre trece pe două coloane (compact: trei); titlul de pagină scade la 24 px; textul „Date de test” din antet dispare; cardul turului ocupă lățimea ecranului minus 1 rem; scara fontului de pe pagini publice crește cu un pas |
| 48 rem (768 px) | **telefon** sub, **ecran lat** de la: apare bara laterală de 13,25 rem și bara de sus; dispare bara de file; pastila de conexiune stă fixă în colț; chenarul paginii crește |
| 64 rem (1024 px) | rândurile numerotate își pun sfârșitul pe aceeași linie; Event Control cu înălțime fixă de fereastră (doar dacă și înălțimea este cel puțin 860 px); legendă de cursor de timp de la 1100 px |
| 85 rem (1360 px) | panoul de context stă lângă coloana principală (17 până la 20,5 rem); sub această lățime stă sub ea (sau deasupra, la „aside first”) |
| 1100 px | cinci cifre pe un rând în Event Control (sub: trei) |
| 1440 px și 860 px înălțime | cadrul „larg” al camerei Event Control (desenat pentru 1536 x 960): coloana din dreapta lată de 19 până la 23 rem (22% din lățime) |

Telefonul este mai îngust de 768 px. Ecranul atins (pointer grosier) are reguli proprii de 44 px indiferent de lățime. Nu există un cadru separat pentru tabletă: între 768 și 1024 px se folosește cadrul lat al consolei, cu ajustări (câmpul de căutare rapidă de 9,5 rem, firimitura primește mai mult loc, cifrele câte două pe rând; în Event Control, sub 1100 px, cifrele stau câte trei).

### 4.7 Înălțimile cadrului

| Element | Valoare |
|---|---|
| bandă „Demo” | 2,25 rem plus marginea de siguranță de jos a telefonului |
| bară de file (telefon) | 3,25 rem, stă pe banda „Demo” |
| bară de sus a consolei | cel puțin 3,25 rem (2,5 rem pe ecrane sub 1440 x 860 în Event Control) |
| bară laterală | lățime 13,25 rem, înălțime = fereastra minus banda; rând de marcă 3 rem pe telefon |
| țintă de atingere | 44 px |
| spațiul de jos al corpului | egal cu banda „Demo”; pe telefon în consolă banda plus bara de file; în Event Control pe tot ecranul doar banda |
| foaia „Mai mult” | cel mult 80% din ecran, stă pe banda „Demo” |
| fișa de formular pe telefon | cel mult 92% din ecran minus banda |
| cardul turului | lățime 22 rem, 2,9 rem de la marginea de jos, 4,2 rem de sus |

## 5. Pictograme și ilustrații

### 5.1 Pictograme de meniu și interfață

Toate pictogramele sunt desenate pentru aplicație, ca linie, pe o grilă de 24 x 24, trăsătură de 1,6 (în Frontrow 1,8), capete și îmbinări rotunjite, fără umplere, culoarea textului din jur (moștenită). Nu se folosește nicio bibliotecă de pictograme. Mărimi: 1 rem în rândul de meniu, 1,375 rem pe bara de file (pe o pastilă de 0,1 rem sus-jos și 0,9 rem stânga-dreapta), 1,125 rem pe cardul utilizatorului, 0,875 rem la chevroanele de grup și la cardul de eveniment. Pictograma este decorativă (ascunsă pentru cititor de ecran); numele vine din text. Pictograma unui rând de meniu este gri terțiar, devine brand-ink la elementul curent. O pictogramă necunoscută cade pe un cerc mic.

Setul de pictograme ale consolei, după numele secțiunii, și ce desenează:

| Secțiune | Desen |
|---|---|
| Event Control (harta) | hartă pliată cu două linii de pliu |
| Ce arde azi | flacără |
| Juridic | balanță |
| Suport | căști |
| Clipuri | ecran video cu cameră |
| Recomandări | stea |
| Anti-fraudă | scut cu bifă |
| Logistică | cutie în perspectivă |
| Lansare | rachetă |
| Structură | arbore de organigramă |
| Oameni | persoană cu plus |
| Acreditări | ecuson cu persoană |
| Evenimente, Program | calendar |
| Poartă | clădire cu poartă |
| Decizii | foaie cu rânduri |
| Financiar | bare crescătoare |
| Mesaje | bulă de dialog |
| Studio | microfon |
| Regie | monitor pe suport |
| Coduri QR | pătrate de cod QR |
| Echipa | două persoane |
| Frontrow | notă muzicală |
| Mesajul artistului | bulă cu simbol de redare |
| Integrare | două verigi legate |
| Jurnal | carte cu semn |
| Start | cerc cu simbol de redare |
| Venituri | linie crescătoare cu săgeată |
| Parteneri | două cercuri suprapuse |
| Raport | foaie cu bare |
| Bucla | două săgeți circulare |
| Creierul | trei noduri legate |
| QM | față zâmbitoare |
| Mai mult | trei linii orizontale |

Pictograme ale aplicației fanului (Frontrow, grilă 24, trăsătură 1,8): Misiuni (ținta cu trei cercuri), Feed (ecran vertical cu simbol de redare), Studio (cameră), Clasament (trei bare), Shop (geantă de cumpărături), Eu (bust de persoană), Intră (ușă cu săgeată).

Alte pictograme: lupa din câmpul de căutare rapidă (1 rem), glifa „Enter” cyan (0,875 rem) la capătul rândului ales, chevronul de grup (0,875 rem, se rotește 90 de grade la plierea grupului), chevron de rând-link (săgeată de 0,5 rem desenată cu margini de 2 px), triunghiul cu semn de exclamare din pastila de date vechi (0,875 rem, trăsătură 2,2), trei puncte „…” pentru meniul „Mai multe acțiuni”.

### 5.2 Marca

Marca este un pătrat rotunjit (56 x 56 unități, colțuri de 14) cu fundal #0B1220 și contur cyan #00B8EB de 2 unități, în care stă un arc alb-deschis (#F2F5FA, trăsătură 4, capete rotunjite) care formează litera „C” deschisă spre dreapta, și un punct cyan plin în dreapta arcului. Cuvântul de marcă este „cue drop” cu litere mici și cu punctul final cyan. Marca are 1,6 rem pe telefon și în antetul de site, 2,75 rem în bara laterală lată, 2,5 rem pe cardul de autentificare.

### 5.3 Pictograme de pe hartă

Harta plată este un desen vectorial pe o grilă de 100 x 100 unități. Ea arată: decor simplificat (apa în sky 900, restul zonelor ca blocuri sunken cu linie fină; calea ferată dungată; drumuri cu line-strong), sectoare tentate (vezi 2.5), locurile ca pictograme mici (scenă, poartă, bar, bloc sanitar, punct medical, turn, cameră, punct de lucru) cu fond surface și contur în culoarea stării (ok, warn, scarlet, ink-3 sau cyan pentru selectat), eticheta locului cu fundal translucid, un cerc de alertă (roșu sau chihlimbar) cu semn de exclamare, conuri de cameră cyan la 0,25 până la 0,28, ruta de evacuare roșie cu dungi mișcătoare și puncte roșii de ieșire. Pictogramele de loc folosesc umbra de obiect. Un punct de lucru pulsează de trei ori (0,9 s) cât un eveniment live îl privește; un inel roșu de alertă pulsează de trei ori (1,8 s). Cu mișcare redusă pulsarea dispare.

Harta 3D (modulul 07) este singura zonă care poate folosi culori și materiale proprii; legenda ei și oamenii de pe ea urmează regulile din 2.5.

### 5.4 Ilustrații

- Aplicația nu folosește fotografii. Clipurile de test din studio sunt mișcare abstractă desenată în SVG (puls, derivă, rotire lentă: 2,4 s, 3 s, 14 s); nu sunt poze și nu sunt videoclipuri reale.
- Produsele din magazinul fanilor sunt obiecte decupate desenate în SVG, la 36% din lățimea unui cadru 16:9 cu fundal în gradient de la canvas la surface, cu umbră de obiect.
- Codul QR este desenat ca SVG pe hârtie albă (padding 0,5 rem, rază 12 px; pe bilet padding 0,75 rem, lățime maximă 15 rem, margine de card).
- Pentru materialele organizatorilor (logo-uri, ilustrații) vezi [brand/README.md](../brand/README.md): se folosesc doar în demo, cu banda „Demo HACKSTAGE · nu este magazinul oficial”.

## 6. Componente

Fiecare componentă trebuie să existe cu variantele și stările de mai jos. Valorile se referă la secțiunile 2 până la 4. „Hover” se aplică doar cu mouse. „Focus” se referă la focusul de tastatură (vezi 1.2). Starea „încărcare” se rezolvă prin schelet sau prin dezactivare; „eroare” prin marginea roșie sau prin notă roșie.

Un tabel cu denumirile vechi („ui”) și noi („ds”): butonul `primary` rămâne `primary`, `ghost` devine `secondary`, `danger` devine `destructive`; insignele `accent`, `success`, `error` devin `brand`, `ok`, `scarlet`; cardul vechi are padding de 20 px; câmpul vechi are aceeași înfățișare ca cel nou; tabelul este cel nou. Codul nou trebuie să folosească numele noi.

### 6.1 Butoane

**Buton.** Acțiune apăsabilă. Înălțimi: mic (sm) 1,75 rem cu 12 px și raza 8 px, mediu (md) 2,25 rem, mare (lg) 2,75 rem cu 15 px; microbuton 1,5 rem, 12 px, 500, rază 8 px, fără umbră (pentru acțiuni de rând într-o listă densă). Padding orizontal 0,95 rem (mic 0,7, mare 1,25, micro 0,55). Gol între pictogramă și text 0,4 rem. Text pe un rând, fără rupere. Rază de control 10 px. Pe ecran atins înălțimea devine 44 px la orice mărime.

| Variantă | Aspect normal | Hover | Apăsat sau „ales” |
|---|---|---|---|
| principal (primary) | umplere principală cyan cu luciu, text on-strong, contur alb la 0,2, muchie luminoasă sus, luciu cyan sub | umplere de hover (mai deschisă) | scară 0,97 |
| secundar (secondary) | sclipire peste raised, text ink, contur line-strong, muchie sus și umbra 1 | fondul amestecat 14% cu ink | `aria-pressed` adevărat: fond brand-tint-2, text brand-ink, contur cyan 70% |
| liniștit (quiet) | fără fond, text brand-ink | fond brand-tint | scară 0,97 |
| distructiv (destructive) | sclipire peste scarlet-tint, text scarlet-ink, contur roșu 62%, umbra 1 | fond roșu 24% amestecat cu surface | în Event Control, cu `data-active`: umplere roșie plină, text on-strong |
| sticlă (opțional, pentru butoane peste hartă) | material obișnuit cu estompare | | |

Apăsare: scară 0,97 în 100 ms (curba de ieșire); revenirea durează 400 ms cu „smooth”. Dezactivat: opacitate 0,45, cursor implicit. Focus: contur de 2 px cyan, decalat 2 px. Încărcare: nu există stare proprie; cât timp o acțiune rulează butonul este dezactivat sau eticheta lui se schimbă. Eroare: butonul nu are; mesajul de eroare stă lângă el într-o notă roșie. Link-ul în formă de buton arată la fel ca butonul. Mărimile mici au zonă de atingere extinsă cu 10 px.

**Buton pictogramă.** Rotund, 2 rem (pe ecran atins 44 px), fără fond, culoare ink-2. Hover: fond raised, culoare ink. Apăsat: scară 0,97. Nume accesibil obligatoriu și sugestie. În antete de foaie și dialog este pătrat cu raza 10 px, fond raised sau surface, contur interior line.

**Chip (pastilă de comandă).** Pilulă cu padding 0,3 rem / 0,8 rem, contur line-strong, fond raised, text 13 / 18 px. Hover: fond mai deschis 14%, contur control-edge. Dezactivat: opacitate 0,5. Zonă de atingere extinsă cu 10 px.

**Buton „Mai multe acțiuni”.** Buton mic cu trei puncte „…” (20 px, 700, spațiere 0,06 em, contur card-border, lățime minimă 2,25 rem; pe ecran atins 44 px), nume accesibil „Mai multe acțiuni” / EN „More actions”.

### 6.2 Insignă, punct, link

**Insignă.** Etichetă mică, padding 0,05 rem / 0,5 rem, rază 7 px, 12 / 18 px, 600. Tonuri: neutral (fond raised, text ink-2), brand (brand-tint, brand-ink), ok (ok-tint, ok-ink), warn (warn-tint, warn-ink), scarlet (scarlet-tint, scarlet-ink), live (umplere roșie plină, text on-strong, spațiere +0,04 em). Formă „pilulă” opțională. Tonurile scarlet și live trebuie folosite doar pentru urgență.

**Punct de stare.** Cerc de 0,5 rem: neutru ink-3, ok verde, live roșu. În cardul utilizatorului 0,375 rem.

**Link în text.** Culoare brand-ink, subliniat (45% din culoarea textului) când stă în text curent, subtitlu sau notă; hover subliniat, apăsat opacitate 0,6. Un link care stă singur într-un rând de acțiuni nu e subliniat. Pe ecran atins zona linkului este centrată și are cel puțin 44 px.

### 6.3 Carduri și panouri

**Card.** Suprafață surface cu sclipire fină, contur de 1 px card-border, rază 14 px, umbra 1. Variante: interactiv (hover: se ridică 1 px și apare umbra 2 pe un strat separat care își schimbă doar opacitatea, 220 ms; apăsat: scară 0,97), selectat (contur cyan, fond brand-tint cu sclipire, contur dublu), ton „urgent” (contur roșu 38% amestecat cu card-border). Stări de text: titlu, subtitlu, corp (vezi 3.3).

**Panou.** Un card cu antet propriu: titlu 19 px (la h3 16 px), subtitlu, acțiune la dreapta, corp. Padding 1,1 / 1,15 rem; antetul se rupe pe un al doilea rând când e îngust. Variante: „flush” (corp fără padding lateral, pentru un tabel; antetul păstrează padding), ton „urgent”. Un tabel într-un panou este o bandă a panoului: fără fundal, margine și umbră proprii, antetul cu colțurile rotunjite de 10 px. Un panou poate fi pliabil: titlul este rezumat, cu un chevron în dreapta (se rotește 180 de grade; pe ecran atins zona de atingere crește cu o margine negativă de 0,6 rem).

**Tile.** Suprafață interioară a unui panou, o treaptă mai închisă (sunken 55% amestecat cu surface), contur line, rază 10 px, padding 0,8 / 0,9 rem. Tonuri: „urgent” (contur roșu 45%), „warn” (chihlimbar 45%), „brand” (cyan 60%). Număr în tile 19 / 24 px, 600, tabular.

**Rând numerotat.** Număr într-un pătrat de 2,5 rem (rază 10, brand-tint-2, text brand-ink 13 px 600), titlu 15 / 21 px, subtitlu 13 / 19 px, sfârșit. Contur line, rază 10, padding 0,75 / 0,85 rem. Tonuri: urgent (contur roșu 45%), warn (chihlimbar 45%), „făcut” (opacitate 0,62). De la 64 rem sfârșitul stă la dreapta.

**Rânduri cu o acțiune.** Listă în care fiecare rând spune un lucru și are o singură acțiune, separate de linii fine; tonul urgent sau warn adaugă o bară interioară de 2 px stânga, roșie sau chihlimbar. Titlu 15 / 21 px, sub 13 / 19 px. De la 640 px acțiunea stă la dreapta, fără rupere.

**Link-card de context și bloc de context.** Cardul din panoul de context are înălțime minimă 3,5 rem, contur card-border, rază 10, fond sunken 45% amestecat cu surface, cu chevron cyan în dreapta (0,875 rem); hover fond hover; apăsat scară 0,98. Blocul de context are o linie line deasupra, titlu 15 px.

**Zonă de depunere.** Contur punctat de 1 px control-edge, fond sunken, rază 14 px, conținut centrat.

**Citat.** Margine stânga de 2 px cyan 60%, text 13 / 19 px italic ink-2.

**Cod QR.** Pe hârtie albă, rază 12, padding 0,5 rem; pe bilet vezi 5.4.

### 6.4 Câmpuri și controale de formular

**Câmp (input, select, textarea).** Lățime completă, înălțime minimă 2,25 rem (pe ecran atins 44 px), padding 0,4 / 0,75 rem, fond sunken, contur 1 px control-edge, rază 10 px, text 14 / 20 px. Substituent: ink-3. Hover: conturul devine ink-3. Focus: contur cyan plus inel cyan de 3 px. Invalid (`aria-invalid`): contur roșu; cu focus inel roșu 35%. Dezactivat: opacitate 0,55. Select: fără aspectul nativ, cu chevron gri de 12 px în dreapta, padding dreapta 2 rem. Textarea: se redimensionează pe verticală. Mărime mică (select compact): înălțime 1,75 rem, 12 px, padding dreapta 1,6 rem. În foi și dialoguri înălțimea este 2,5 rem iar fondul este canvas 70% amestecat cu surface. Eroare: mesajul stă sub câmp într-o notă roșie sau în text scarlet-ink.

**Etichetă de câmp.** Text subtitlu deasupra controlului; în foi: 12 / 16 px, 600, ink-2.

**Casetă bifabilă și radio.** 1,25 rem, culoare de accent cyan; rândul cu eticheta este ținta (cel puțin 44 px). „Alegere” (grup de variante): fiecare opțiune este un rând întreg (înălțime minimă 44 px, contur card-border, fond surface, rază 10); cea aleasă are contur cyan dublu și fond brand-tint; focus: inel; dezactivată: text ink-3 pe fond canvas. Varianta „card” are titlu și două rânduri sub el, cu radioul sus.

**Comutator.** Buton cu `role=switch`, 2,5 x 1,5 rem, pilulă. Oprit: pistă control-edge. Pornit: pistă verde (ok). Butonul rotund alb (1,25 rem, umbră mică) se mută 1 rem în 300 ms cu „snappy”. Nume accesibil obligatoriu, zonă de atingere extinsă.

**Segmentat și file.** Control cu 2 sau mai multe opțiuni pe o grilă egală, cu padding 2 px, fond sunken, contur interior card-border, rază 10. Un indicator (brand-tint-2, contur cyan 62%, rază 8) alunecă sub opțiunea aleasă în 300 ms cu „snappy”. Opțiunea are înălțime minimă 1,75 rem (ecran atins 44 px), 13 px, 500, culoare ink-2; cea aleasă brand-ink, 600. Rol `radiogroup` (alegere) sau `tablist` (file: săgețile stânga și dreapta aleg vecinul și mută focusul, Home și End merg la capete, doar fila aleasă este în ordinea lui Tab). Ton „avertisment”: indicatorul și textul alesei sunt chihlimbar (pentru simulare). Opțiunile dezactivate au opacitate 0,5.

**Filtre-link.** File care sunt linkuri (adresa poartă alegerea): pilule de 2 rem (44 px pe ecran atins), contur card-border, fond surface, text 13 px 500 ink-2; hover fond hover; curentă: fond brand-tint-2, text brand-ink, contur cyan 70%, 600. Pe telefon un rând lung stă pe o singură linie care derulează lateral până la marginile ecranului, cu cea curentă adusă în vedere.

**Selector de fișier.** Buton în stilul aplicației și numele fișierului ales alături: „Alege fișierul” / EN „Choose file”, „Niciun fișier ales” / EN „No file chosen” (regiune `aria-live=polite`). Controlul nativ este ascuns dar rămâne pentru tastatură.

**Select cu trimitere automată.** Select care își trimite formularul la alegere; fără scripturi formularul păstrează butonul lui.

### 6.5 Liste și tabele

**Rând de listă.** Rând pe toată lățimea, padding 0,55 / 0,75 rem, rază 10, text aliniat la stânga. Hover (doar butonul sau linkul): fond hover. Apăsat: scară 0,97. Activ: fond brand-tint, contur interior cyan 45%.

**Tabel.** Card cu antet lipit (sticky), rânduri cu linie fină, text 13 px. Antet: 11 px majuscule, ink-3, fond sunken, padding 0,55 / 0,9 rem. Celulă: padding 0,65 / 0,9 rem, linie line deasupra. Hover rând: fond hover (doar cu mouse). Coloană numerică: aliniere dreapta, cifre tabulare, fără rupere. Variantă „bare” (în interiorul unui card): fără chenar propriu, antetul cu colțuri rotunjite. Pe ecran lat un tabel nu lărgește pagina: derulează în propria cutie. Rând gol: text centrat ink-3, padding 1,5 / 1 rem.

Pe telefon (sub 640 px) tabelul devine o listă grupată de rânduri pe două linii, o singură suprafață cu linii fine între rânduri, înălțime minimă 3,5 rem, padding 0,7 / 0,9 rem, rândul apăsat primește fond sunken. Rolul celulei (`data-role`): „primary” (numele, 15 / 21 px 600, ocupă linia 1), „value” (numărul, 15 px 600 tabular, la dreapta liniei 1), „meta” (linia a doua, 12 / 18 px ink-3), „action” (acțiunea, pe linie proprie, aliniată dreapta, deasupra legăturii rândului), „detail” (doar pe ecran lat). Un rând fără roluri: prima celulă este numele, ultimul număr valoarea, restul o linie meta; numele coloanei apare în fața unei celule meta „etichetate” („Coloană: valoare”). Linkul celulei „primary” răspunde la o atingere oriunde pe rând; orice alt control stă deasupra. Antetul dispare vizual (rămâne pentru cititor de ecran).

**Limită pe telefon.** Un tabel lung poate arăta doar primele 10, 15 sau 20 de rânduri și un buton sub el: „Arată încă <n>” / EN „Show <n> more” sau „Arată restul rândurilor” / EN „Show the remaining rows”; dispare după apăsare.

**Căutare în tabel.** Câmp deasupra tabelului (lățime maximă 22 rem), apare când tabelul are peste 20 de rânduri, cu substituent și nume „Caută în tabel” / EN „Search the table”; ascunde rândurile care nu conțin textul; o regiune de stare spune „Rânduri găsite: <n>” / EN „Rows found: <n>” când textul nu e gol, altfel e goală.

**Listă de definiții.** Termen (13 px, ink-3) și valoare (14 px, ink) pe două coloane (termen cel puțin 7 rem); sub 480 px o coloană; varianta „perechi” păstrează termenul stânga și valoarea dreapta pe telefon.

**Listă lungă pe telefon („Mai multe”).** Primele rânduri și un buton pentru rest; pe ecran lat lista întreagă (sau la cerere, la orice lățime).

**Lista de întrebări gata ale asistentului.** Rânduri de 3 rem cu o linie fină între ele, chevron la capăt, hover fond hover, apăsat fond sunken, dezactivat 0,5.

### 6.6 Foi, dialoguri, popovere, sugestii, notificări

**Perdea.** Strat rgb(5 9 14 / 0,62), intră cu o estompare de 220 ms; folosit doar pentru o sarcină modală (confirmare distructivă, foaia de pe telefon).

**Foaie.** Panou care alunecă dintr-o margine (stânga, dreapta, jos): material gros cu estompare, contur card-border, rază 18 px, umbra 3. Intrare: 300 ms cu „snappy”, de la 22 px în afară (26 px de jos), scară 0,97, opacitate 0; ieșire: 300 ms cu „smooth”. Nu întunecă și nu blochează ce e în spate (fără perdea). Antet de foaie: titlu 19 / 24 px, subtitlu 12 / 17 px ink-3, buton de închidere pătrat, linie sub el; nume de închidere „Închide” / EN „Close”. Panourile Event Control au fond raised 55% amestecat cu surface, rază 14 px.

**Dialog de confirmare.** `role=alertdialog`, `aria-modal`, centrat pe perdea, lățime maximă 26 rem, padding 1,25 rem, fond raised cu sclipire (fără estompare), titlu 19 px cu linie sub el, linie liniștită, corp 14 / 20 px ink-2, acțiuni pe linie desprinsă de o linie fină: calea de ieșire în stânga, acțiunea în dreapta (butoane de cel puțin 7,5 rem). Ton „distructiv” sau „principal”. Focusul pornește pe butonul sigur („Renunț” / EN „Cancel”), Tab rămâne înăuntru, Escape și clicul pe perdea închid, buton de închidere în colț (`dialog-close`, nume „Închide” / EN „Close”), la închidere focusul se întoarce la elementul care l-a deschis.

**Buton cu confirmare.** Buton de trimitere care întreabă întâi; verificările browserului (câmp obligatoriu) vorbesc înaintea întrebării; „Da” trimite același formular cu acest buton ca trimițător; fără scripturi trimite direct.

**Foaie-formular.** Buton care deschide un formular în foaie (`form-sheet`): pe ecran lat la mijloc, lățime maximă 36 rem, înălțime maximă 90% din ecran sau 46 rem; pe telefon se ridică de jos peste banda „Demo”, colțuri de sus 18 px, înălțime maximă 92% din ecran minus banda. Ia focusul, ține Tab înăuntru, se închide la Escape, la butonul de închidere și la clic lângă ea; ce s-a scris se pierde la închidere.

**Popover.** Buton care deschide un panou sub el: lățime minimă 14 rem, padding 0,5 rem, material gros, rază 14 px, umbra 3; crește din colțul butonului (scară 0,94, estompare 0 la 20 px, aliniere stânga sau dreapta); se închide la Escape (și focusul se întoarce la buton), la clic în afară și când Tab iese din el; `role=dialog` cu numele butonului. **Meniu „Mai multe acțiuni”:** popover cu rânduri de 2,125 rem (44 px pe ecran atins), 13 px 500, hover fond hover, focus inel, dezactivat 0,5, lățime minimă 13 rem.

**Sugestie (tooltip).** Apare după 350 ms de hover sau focus, deasupra elementului: fond raised, text ink 12 / 16 px, rază 8 px, contur interior line-strong plus umbra 2, intrare din 4 px mai jos cu scară 0,96. Copilul își păstrează numele accesibil.

**Toast (notificare).** Card translucid (material gros, rază 14 px, umbra 3, padding 0,7 / 1 rem) care cade de sus, centrat, lățime min(92% din ecran, 24 rem), stratul „toast”. Intrare 300 ms cu „snappy” de la 14 px mai sus. Conținut: rând de meta (oră), titlu (nivel „titlu de card”), detaliu pe cel mult două rânduri. Mai multe deodată se pliază la titlurile lor sub cea mai nouă (padding 0,4 / 1 rem, titlu pe un rând 13 px). Începe sub antetul paginii.

**Notă.** Bandă colorată cu mesaj, padding 0,65 / 0,9 rem, rază 10, text 13 / 18 px. Tonuri: neutral (fond raised, contur line), brand, ok, warn, scarlet (fond tentă, text -ink, contur culoare 42%). Notă de pagină: linie liniștită la capătul paginii, 11 / 16 px, ink-3, spune ce e simulat.

**Notă care trebuie citită înainte de a acționa (în panourile Event Control).** Fond warn-tint, contur chihlimbar 45%, titlu strong în warn-ink 13 px.

### 6.7 Stare goală, schelet, progres, cifre

**Stare goală.** Titlu, subtitlu opțional (cel mult 28 de caractere pe rând), acțiune opțională; centrat, padding 1,5 / 1 rem, gol 0,35 rem.

**Schelet.** Dreptunghi cu strălucire care curge: înălțime 3 rem, rază 10, gradient orizontal sunken, raised, sunken pe 200% din lățime, 1,3 s liniar, la nesfârșit. `aria-busy`. Scheletul unei pagini (`role=status`, nume „Se încarcă” / EN „Loading”) are 3 rânduri implicit, fiecare de 4 rem, rază 14 px, cu gol de 0,75 rem. Cu mișcare redusă nu se animă.

**Cifră (KPI).** Card cu etichetă (13 / 18 px, ink-2), valoare mare (32 / 38 px, 24 px pe telefon, tabulară; în rândul de cartonașe „kpi” al unei pagini 31 / 36 px) și o linie de detaliu (11 / 15 px, ink-3, cel mult două rânduri). Padding 0,8 / 1 rem (în rând „kpi” 0,9 / 1,1 rem, înălțime minimă 6,25 rem; pe telefon 0,65 / 0,85 rem). Variante: text în loc de număr (valoarea 17 px, cel mult două rânduri), „hint” (detaliul nu ocupă loc: plutește sub cifră în material obișnuit la hover sau focus, cifra are focus de tastatură cu contur de 2 px). O valoare lipsă („n/a”, „-” sau goală) se desenează ca o liniuță discretă, cu „n/a” pentru cititor de ecran, niciodată un număr inventat. Eticheta păstrează litera mare și pe telefon.

**Rând de cifre.** Grilă auto-fit de cartonașe (cel puțin 9 rem; „kpi” 9,5 rem), gol 0,75 rem. Sub 640 px: două coloane (un ultim cartonaș singur ia tot rândul); „compact”: trei pe rând, fără detaliu, valoare 18 px. Între 640 și 1024 px: două pe rând. Nu trebuie mai mult de patru cifre „kpi” într-un rând (Event Control are cinci pe ecran lat). O cifră poate fi link spre partea paginii pe care o numără.

**Bară de progres.** Înălțime 0,375 rem, pilulă, pistă sunken, umplere cyan care se scalează de la stânga în 400 ms cu „sheet”; tonuri ok, warn, scarlet. Bara cu valoarea lângă ea (contor de mesaj): 0,5 rem înălțime, lățime 8 până la 16 rem.

**Pași (Stepper).** Cercuri de 1,5 rem cu număr (12 px, 600, tabular) unite de o linie de 1,25 rem; făcut: fond brand-tint-2, text brand-ink; curent: umplere brand-strong, text on-strong, `aria-current=step`, text ink 600; viitor: fond sunken, text ink-2.

**Cronologie.** Linie verticală de 1 px line-strong cu puncte de 0,625 rem (cu inel surface de 3 px); ton al punctului: cyan, roșu, verde, gri. Titlu, detaliu, oră.

### 6.8 Navigare

**Bara laterală (ecran lat).** Lățime 13,25 rem, lipită sus, înălțime fereastra minus banda, fond sunken, linie line la dreapta, padding 1 / 0,75 rem. De sus în jos: rândul mărcii (marcă 2,75 rem și cuvântul „cue drop.”), cardul evenimentului activ (fond surface cu sclipire, contur card-border, rază 10, pătrat de inițiale 2,125 rem brand-tint-2), cinci grupuri pliabile (titlu de grup 11 px majuscule, înălțime 1,75 rem, chevron care se rotește 90 de grade la plierea grupului; hover fond ink 5%), lista de intrări (înălțime 1,6875 rem la ecran lat, 2,125 rem pe telefon, 44 px pe ecran atins; 13 px 500; pictogramă 1 rem; hover fond ink 5%; apăsat scară 0,97; curent: fond brand-tint, text brand-ink 600, contur interior cyan 78%), iar jos, lipit, cardul utilizatorului (fond sunken, linie sus). Pe telefon rămâne doar rândul mărcii.

**Bara de sus (ecran lat).** Nu e lipită; înălțime minimă 3,25 rem, padding 0,5 rem / chenar. Stânga: firimitura (13 px, ink-3; pagina curentă ink 600; trasee proprii ale paginii se mută în bară). Dreapta: câmpul de căutare rapidă (lățime între 11 și 17,5 rem, 22% din ecran; înălțime 2,125 rem; fond canvas, contur interior control-edge, rază 12; focus contur cyan plus inel; indicator de tastă 11 px) și comutatorul de limbă (lățime minimă 6,75 rem). Pastila de conexiune este fixă în colț, deci bara lasă 11 rem liber.

**Căutare rapidă (panou).** Se deschide sub câmp: lățime cel puțin 23 rem (cel mult ecranul minus 2 rem), înălțime maximă 30 rem sau 74% din ecran, fond raised cu sclipire, contur card-border. Antet cu titlu 19 px și subtitlu 12 px; rânduri ca cardulețe mici surface de 2,5 rem (44 px pe ecran atins) cu glifa „Enter” cyan; cel ales: fond brand-tint-2, contur cyan 55%; titluri de gen („oameni”, „locuri”) 11 px majuscule +0,06 em; grupul rezultatului 11 px, trunchiat la 45%.

**Bara de file (telefon).** Fixă jos peste banda „Demo”, înălțime 3,25 rem, solidă, margine sus line. Grilă de fișe egale (4 în consolă, 6 la fani). Fișa: pictogramă 1,375 rem pe o pastilă, etichetă 12 / 16 px, înălțime cel puțin 44 px, rază 12. Curentă (sau „Mai mult” deschisă): text brand-ink 600, pastila cyan (brand-tint-2) cu pictograma brand. Focus: inel. Apăsat: scară 0,97. Banda de sub bară primește același material solid.

**Foaia „Mai mult”.** Se ridică de jos peste banda „Demo”, înălțime maximă 80% din ecran, colțuri sus 18 px, mâner (2,25 x 0,25 rem, line-strong), perdea în spate; corp derulabil cu cele cinci grupuri și un bloc de limbă cu linie sus.

**Antetul de site.** Lipit sus, material „chrome”, o umbră fină în jos, un rând pe orice lățime, logo cu zonă de atingere de 44 px. **Banda „Demo”.** Vezi 6.10.

**Pastila de conexiune.** Pilulă de 12 px (înălțime 1,125 rem, padding 0,15 / 0,65 rem), fond sunken, contur interior card-border, text ink-2 600; punct verde când e bine. Fixă în colț (sus 0,75 rem, dreapta 1 rem) pe ecran lat. Stări: conectare, proaspăt, se actualizează, în pauză (punct verde, text); se reconectează (punct gol cu contur, fond sunken, text ink-2); date vechi (fond warn-tint, text warn-ink, contur chihlimbar 60%, triunghi cu semn de exclamare 0,875 rem); conexiune pierdută (`data-online` fals): fond roșu plin cu text on-strong. Cifrele sunt tabulare. Textele sunt în [03 Cadrul aplicației](module/03-cadru-limba-tur.md), secțiunea 3.6.

**Comutator de limbă.** Control segmentat RO | EN (vezi 6.4), lățime minimă 6,75 rem în bara de sus, fiecare opțiune cel puțin 44 px pe ecran atins.

**Secțiuni cu file.** Secțiunile unei pagini lungi stau una sub alta cu linkuri de salt deasupra pe ecran lat; pe telefon (sau oricând, la cerere) devin file, una pe ecran, celelalte rămân montate dar ascunse; adresa cu `#id` deschide secțiunea. Prima desenare e decisă de stilul paginii, ca nimic să nu sară.

**Firimitură.** „Unde sunt”: 13 px, ink-3, separate de linii; ultimul element este pagina curentă (ink 600, `aria-current=page`); linkurile brand-ink. În consolă stă în bara de sus; în alt loc, deasupra titlului. Nume „Pagina” / EN „Page”.

### 6.9 Pagina și așezarea

**Container de pagină.** Lățime maximă din scara de la 4.1 (`wide`, `page`, `narrow`, `form`, `full`), centrat, chenar lateral = gutter. Variante: „flush” (padding sus 0,75 rem), „flush jos” (fără padding jos, următorul container începe la 1 rem), eșalonare la prima încărcare.

**Antet de pagină.** Titlu 31 / 38 px, o linie de subtitlu (poate fi bloc; poate conține `details`), acțiunea principală la dreapta, la înălțimea titlului (înălțime minimă 2,375 rem). Se rupe pe două rânduri când e îngust.

**Separare în două (Split).** Coloană principală și panou de context pe dreapta (17 până la 20,5 rem) de la 85 rem; mai îngust: panoul stă sub coloana principală, sau deasupra la „aside first”. Gol 0,75 rem.

**„Cum se citește”.** `details` cu text pliat: rezumat 13 px 500 brand-ink cu chevron (se rotește 90 de grade), corp 13 / 19 px ink-2, lățime maximă 68 caractere. Rezumatul are 44 px pe ecran atins.

**Introducere.** Prima propoziție la vedere (se taie la primul punct urmat de spațiu), restul pliat sub o linie.

**Rând pliat (Fold).** Secțiune secundară ca rând cu nume (15 / 22 px) și cifră la dreapta, închis; conținutul rămâne în pagină. Închis: padding vertical 0,8 rem. „Mai multe opțiuni” / EN „More options”: câmpuri opționale sub o linie.

**Mișcare de pagină.** Vezi 8.2.

### 6.10 Cadrul global

**Banda „Demo”.** `role=note`, fixată jos pe toată lățimea, înălțime 2,25 rem plus marginea de siguranță, text centrat 12 px ink-3, spațiere 0,01 em, material „chrome”, margine sus line, stratul „banner”. Text: „Demo HACKSTAGE · nu este magazinul oficial” / EN „HACKSTAGE demo · not the official shop”. Pe telefon în consolă stă sub bara de file și are același material solid.

**Banda „doar-citire”.** Primul element al paginii: text centrat 14 px 600, culoare warn-ink pe fond sunken cu margine jos chihlimbară.

**Cardul turului.** Vezi [03 Cadrul aplicației](module/03-cadru-limba-tur.md), secțiunea 3.10.2: card fix, 22 rem, în stratul „banner”; bară de progres de 3 px; inel de 2 px cyan cu strălucire de 4 px în jurul elementului ales, margine 4 px, se mută în 400 ms.

**Pagina de autentificare.** Card centrat: lățime maximă 24 rem, padding 1,75 rem, rază 18 px, umbra 3; marcă 2,5 rem, titlu 28 / 34 px 700, formular cu gol 0,9 rem.

**Linia evenimentului activ.** Vezi modulul 03, secțiunea 3.8.

### 6.11 Componente de domeniu (aceleași tokeni)

- **Card de semnal** („Ce cere atenție”): card cu padding 14 px, un punct de 0,625 rem în culoarea nivelului (verde când semnalul e în lucru), titlu pe un rând cu elipsă (două rânduri când e lung), condiția în ink 600, timpul sub; selectat: contur cyan; intră de la 18 px în dreapta în 400 ms cu eșalonare 45 ms, iese pe același drum.
- **Rând de contor** (sector, poartă, stoc): punct de 0,5 rem în culoarea stării, nume, valoare în culoarea stării, bară subțire de 0,25 rem; hover fond hover; activ fond brand-tint.
- **Pastilă de status al camerei** (indicatorul proprietarului): pilulă cu punct verde; chihlimbar sau roșu cu fond tentat când nu e bine.
- **Cursor de timp:** piesă lată, buton „redare” pătrat 2 rem (raised, contur card-border, rază 10; apăsat fond brand-tint-2), ora 16 px 600 (19 px pe ecran lat), benzi cu seturile; când privești alt moment ora și nota devin chihlimbar, iar „Moment” apare ca pilulă chihlimbară cu calea înapoi.
- **Panoul și orbul QM:** panou lat de până la 24 rem (pe telefon între marginile ecranului, înălțime 70%), rază 14 px, umbra 3, stratul „QM”; mesajul utilizatorului este o bulă cyan (brand-tint-2, contur cyan 50%), răspunsul o bulă canvas 55% amestecat cu surface cu contur; orbul are 3,5 rem, un inel care se rotește când gândește (1,1 s liniar), unul care pulsează când ascultă și unul îngroșat când vorbește.
- **Cartonaș de program (coloană pe scenă):** vezi 2.6.
- **Pastilă-ticker** (ultimele evenimente): pilulă cu padding 0,15 / 0,75 rem, contur card-border, fond surface, 12 px, lățime maximă 26 rem; banda are 2,25 rem și derulează lateral cu margine estompată.
- **Etichetă pe hartă (chip):** material obișnuit cu estompare, contur interior mat-edge, contur de 0,5 px muchie, umbra 1.

## 7. Tipare de ecran

### 7.1 Pagina de consolă (schelet)

Aplicația are patru tipuri de ecran. Pagina de consolă este cea mai frecventă; de sus în jos, în cadrul consolei (bară laterală de 13,25 rem și bara de sus):

1. antetul paginii: titlul (31 px), o linie de subtitlu, acțiunea principală la dreapta; firimitura stă în bara de sus;
2. un rând de cifre „kpi” (cel mult patru, pe un rând cu gol de 0,75 rem), doar dacă pagina are date;
3. un spațiu de lucru cu două coloane: coloana principală cu **panouri** (card cu titlu de 19 px, subtitlu, acțiune, corp; tabelele în panou „flush”), și, de la 85 rem, panoul de context pe dreapta (17 până la 20,5 rem) cu link-carduri și blocuri; sub 85 rem panoul de context stă sub coloană;
4. „Cum se citește” sau o notă de pagină la capăt, care spune ce e simulat.

Lățimea utilă în consolă este 90 rem, chenarul 1,25 rem de la 768 px (paginile Echipa și Program au aceeași lățime); sub 768 px lățimea este ecranul, cu 1 rem de chenar. Panourile sunt separate cu 0,75 rem. Pagina intră cu o ridicare de 6 px în 220 ms; la prima încărcare cardurile intră eșalonat (vezi 8.2).

Un detaliu (un contract, un om, un punct de pe hartă) trebuie să se deschidă într-un panou lateral sau într-o foaie, nu într-o pagină nouă, ca pagina de dedesubt să rămână. Cel mult două apăsări de la ecranul principal până la rezolvarea unui semnal.

Pe telefon: nicio bară de sus, bara de file jos, tabelele ca liste, secțiunile lungi ca file, „Mai multe” pentru liste lungi, formularele secundare în foi care se ridică de jos.

### 7.2 Camera de control (Event Control)

Pe ecran lat și înalt (cel puțin 1024 x 860) camera are exact înălțimea ferestrei: bara laterală și camera o împart, pagina nu derulează. Pe o fereastră mai scundă pagina derulează normal. De sus în jos:

1. antetul camerei pe un rând: titlul (31 px pe ecran mare, 24 px pe ecrane mai mici, 20 px pe telefon), domeniul, ceasul („HH:MM” 17 px 600 plus ziua), controlul de timp și starea (cât de proaspăt e ecranul, în text tăcut gri; chihlimbar doar când conexiunea a căzut), trei acțiuni (butoane de 2,5 rem pe ecran mare) și meniul „…”;
2. rândul de cinci cifre (gol 0,75 rem, padding 0,4 / 1,5 rem; pe ecran înalt cifra are 32 px);
3. rândul principal: în stânga inspectorul (file, un panou pe rând), la mijloc cardul hărții (antet cu titlu și comutatorul între hartă plată și 3D, harta într-un cadru cu rază 10 px), în dreapta coloana „Ce cere atenție” (card de 14 px cu antet lipit, semnalele, apoi panouri „boards” sub un rând de file); lățimea coloanei din dreapta este 19 până la 23 rem (22% din lățime) pe ecranele mari; sub 1440 x 860 harta rămâne cât era: antet subțire, cardul hărții fără padding, chenare mai mici;
4. cursorul de timp sub hartă (titlu pe ecran lat, ora și controalele la dreapta) și o linie de ultime evenimente (2,25 rem);
5. orbul QM plutește în colțul hărții (stratul 25).

Modul „ecran complet” (`?ecran=complet`): harta ocupă toată fereastra (fără card și fără antet de hartă); bara de file de pe telefon dispare. Un panou deschis în dreapta hărții ia spațiul liber fără să acopere controalele. Pe telefon antetul se rupe: titlul și meniul pe primul rând, apoi controlul de timp, apoi acțiunile; controalele de peste hartă trec pe un al doilea rând.

Peretele regiei (panouri într-un perete de ecrane): paginile încărcate într-un panou ascund antetul, banda, bara laterală, bara de sus, bara de file și linkul „Sari la conținut”; spațiul de jos al corpului devine zero. Un panou pulsează o dată (1,4 s, cu un inel și o strălucire interioară cyan) când pasul care îl schimbă a ajuns.

### 7.3 Aplicația fanului (telefon)

Prima rută este telefonul: Frontrow, biletul meu și paginile echipei de teren (`/eu`) sunt gândite întâi pentru 390 x 844. Pagina stă într-un container „narrow” (40 rem) centrat. Bara de jos este aceeași bară de file ca în consolă, peste banda „Demo”: Misiuni (ținta), Feed (ecran vertical), Studio (cameră), Clasament („Leaderboard”), Shop („Shop”), Eu („Me”), iar înainte de intrare, în loc de „Eu”, „Intră” („Enter”). Pe ecran lat aceleași destinații sunt pilule sub antet („Frontrow” este prima), iar bara de jos dispare.

- **Feed-ul** este exact un ecran: pagina nu derulează, un singur cadru derulează cu prindere pe card (scroll snap vertical, obligatoriu); cardurile iau toată lățimea fără contur și rază, cu o linie sus; antetul de site dispare pe telefon; numărătoarea este o pilulă în bara de file-linkuri (chihlimbar când e plină). Autorul 24 / 30 px 700, descrierea 15 px cel mult cinci rânduri, o acțiune pe toată lățimea la capăt, regula de moderare 13 px 600.
- **Biletul**: codul QR este eroul, pe hârtie albă (lățime maximă 15 rem), codul sub el 17 px 600 cu spațiere 0,04 em, o singură acțiune dedesubt, titlul 20 / 26 px 700.
- **Alegeri**: rânduri întregi de 44 px (vezi 6.4); coșul are pași de cantitate pătrați de 44 px și totalul cu butonul lipit jos pe telefon.
- Textul curent este un pas mai mare pe telefon (14 / 20 și 13 / 18 px, vezi 1.2).
- Aplicația echipei de teren (`/eu`) folosește aceleași componente și aceiași tokeni, tot pentru telefon.

### 7.4 Ecranul de prezentare (ecranul de scenă și telecomanda)

**Ecranul de scenă (slide-urile).** Tot ecranul, o singură idee, litere mari. Fundal canvas (#141b24), text #f2f5fa, text estompat rgb(248 250 252 / 0,66), accentul este cyan 500, fonta display (Inter). Spațiere interioară fluidă (între 1,5 rem și 5 rem sus-jos, între 1,25 rem și 8 rem laterale), conținut centrat, lățime maximă 78 rem, înălțime cel puțin fereastra minus banda. Nu se folosește roșu (nimic de aici nu e urgent).

| Element | Mărime | Greutate | Alte |
|---|---|---|---|
| ora mare | de la 3 rem la 10 rem (10,5% din lățime), înălțime 0,98 | 700 | spațiere -0,045 em, tabulară |
| propoziția | de la 2 rem la 5,9 rem (5,9% din lățime), înălțime 1,06 | 700 | spațiere -0,038 em, echilibrată |
| marca | de la 1,4 rem la 2,6 rem | 700 | culoare cyan 500, spațiere -0,02 em |
| etichetă de sus (eyebrow) | de la 0,95 rem la 1,5 rem | 600 | majuscule, +0,08 em, culoare estompată |
| nota de subsol | de la 0,8 rem la 1,05 rem | 400 | culoare estompată |
| „întrebarea” | de la 1,15 rem la 2,7 rem | 600 | linie de 2 px deasupra, rgb(248 250 252 / 0,22) |

Straturile unei diagrame: stratul de sus are fond cyan la 0,14 cu contur interior de 2 px cyan, cu patru elemente umplute cyan 500 cu text on-brand 700; stratul de bază are fond alb la 0,07 cu contur interior de 1 px alb la 0,28. Roata de cuvinte este un cerc cu arce care intră pe rând. Elementele apar pe rând (opacitate și o ridicare de 0,35 em, 400 ms, curba de ieșire): „liniile” după 800 ms plus 1200 ms pe poziție, „cele cinci” după 160 ms plus 135 ms pe poziție; arcele după 300 ms plus 220 ms pe poziție; doar când mișcarea nu e redusă (în caz contrar elementele apar imediat).

**Pastila ecranului de scenă.** Mică, fixă jos-stânga, în banda „Demo”, în stratul banner plus 1: pilulă de 1,6 rem, fond surface, contur interior card-border, 11 px, ink-3, cu un punct cyan de 0,4 rem și un buton rotund de oprire de 1,25 rem.

**Telecomanda (telefon).** Gândită la 390 x 844: coloană de cel mult 32 rem, padding 0,9 / 1 rem, jos un loc de 5,25 rem pentru bară. Titlu 28 / 34 px 700; stare ca un rând de 2,5 rem (fond sunken, punct de 0,6 rem care devine chihlimbar când ecranul întârzie); titlul pasului 24 / 29 px 700; fraza de spus este citită de la un braț distanță: notă cu margine stânga de 3 px cyan, 15 / 22 px; faptele pe fond sunken; fiecare control are cel puțin 44 px. Bara de jos „Înapoi” / „Înainte” este solidă (nu translucidă, ca textul care derulează să nu devină zgomot), stă pe banda „Demo”, coloane 2 la 3, într-un container de cel mult 32 rem; nota de reușită este verde (ok-tint). Rândul de salt este un card de 3 rem cu cerc numerotat de 2 rem. Prompterul: fraza care urmează 28 / 37 px 600 în ink-3, fraza curentă luminată (ink); bara de buclă de patru segmente (pistă de 0,3 rem, umplere cyan, 400 ms). Codul QR de asociere: hârtie albă 9,5 rem.

## 8. Mișcare

### 8.1 Durate și curbe

| Nume | Valoare | Folosire |
|---|---|---|
| apăsare | 100 ms | scară 0,97 la apăsare (curba de ieșire a browserului, fără săritură) |
| rapid | 160 ms | culorile la hover, evidențierea de la prezentare |
| de bază | 220 ms | estompări, trecerea de pagină, perdea, intrarea sugestiei |
| foaie | 300 ms | foi, popovere, toasturi, comutator, indicator de segmentat, stare chihlimbară |
| mișcare | 400 ms | tot ce se mută: ridicarea cardului, bare de progres, apariția cardurilor, inelul turului |
| mișcare redusă | 200 ms | estompare liniară în loc de orice mișcare |
| eșalonare | 45 ms | între carduri la prima încărcare |

| Curbă | Valoare | Folosire |
|---|---|---|
| standard | cubic-bezier(0,25; 0,1; 0,25; 1) | estompări, tranziții de culoare |
| ieșire | cubic-bezier(0,16; 1; 0,3; 1) | ridicarea paginii, apariția cardurilor |
| foaie | cubic-bezier(0,32; 0,72; 0; 1) | intrări eșalonate de carduri, bare de progres |
| smooth | arc critic amortizat, fără săritură, aproximativ 400 ms (rezervă: cubic-bezier(0,22; 1; 0,36; 1)) | mutări și repoziționări, apăsare și revenire |
| snappy | arc ușor subamortizat, aproximativ 4% depășire, aproximativ 300 ms (rezervă: cubic-bezier(0,34; 1,25; 0,64; 1)) | foi, popovere, toasturi, comutator, indicator de segmentat |

Un arc de „smooth” sau „snappy” se descrie prin tabelul lui de puncte; un browser care nu cunoaște funcția de arc cade pe curba de rezervă. Nimic de nivel de interfață nu durează peste 500 ms.

### 8.2 Ce se animă

| Element | Mișcare |
|---|---|
| trecere între pagini | estompare cu ridicare de 6 px, 220 ms, curba de ieșire, la fiecare navigare |
| prima încărcare | cardurile intră eșalonat (45 ms între ele, ridicare de 10 px, 400 ms, curba „foaie”); după 900 ms documentul primește marcajul „booted” și navigările următoare doar se estompează |
| buton, card interactiv, chip, rând de listă, fișă de meniu, filă | scară 0,97 la apăsare (100 ms), revenire 400 ms „smooth” |
| card interactiv | la hover se ridică 1 px și umbra 2 apare prin opacitate (220 ms) |
| comutator, indicator de segmentat | 300 ms „snappy” |
| foaie, popover, toast | intră în 300 ms „snappy” cu scară de la 0,94 sau 0,97 și estompare de la 0; ies în 300 ms „smooth”; toast de sus cu 14 px |
| perdea | estompare 220 ms |
| sugestie | după 350 ms de hover sau focus, intră din 4 px mai jos |
| bară de progres, contor | scalare de la stânga în 400 ms cu curba „foaie” |
| chevron de grup, rând pliat | rotire 400 ms „smooth” |
| rând care se deschide sub părinte | pista grilei crește în 400 ms, conținutul apare în 220 ms |
| card de semnal | intră și iese pe aceeași cale, 18 px lateral, 400 ms, eșalonat |
| culoarea unui sector | trece 400 ms „smooth” |
| pastila de conexiune | fără mișcare |
| cursor de timp | capul de citire se mută cu transformare și opacitate; punctul „live” pulsează între 0,25 și 1 la 300 ms |
| orbul QM | inelul se rotește când gândește (1,1 s) |
| punct de lucru și inel de alertă pe hartă | pulsează de trei ori (0,9 s și 1,8 s), nu în buclă |
| perete (regie) | un panou pulsează o dată (1,4 s) |
| schelet | strălucire care curge, 1,3 s liniar, buclă |
| studio (clipuri abstracte) | puls 2,4 s, derivă 3 s alternativă, rotire 14 s |
| ținta turului | se mută în 400 ms; cardul turului intră cu ridicare de 8 px în 300 ms |
| derulare feed | defilare lină, doar când mișcarea nu e redusă |

### 8.3 Ce nu se animă

Pagina nu se mișcă mai mult de 500 ms. Nu se animă lățimea, înălțimea, marginea sau paddingul (o excepție: o pistă de grilă care se deschide). Nu există bucle infinite în „chrome”: indicatorul „în tură” este un punct nemișcat. Ecranul care se actualizează singur nu pâlpâie.

### 8.4 Mișcare redusă

Când sistemul cere „mișcare redusă”:
- fiecare alunecare, scalare și arc dintr-o componentă devine o estompare liniară de 200 ms (butoane, carduri, chipuri, rânduri, fișe, filele, bare de progres, sugestii); apăsarea nu mai scalează;
- foile, popoverele, toasturile și cardurile eșalonate apar printr-o estompare de 200 ms, fără întârziere;
- scheletul nu se mai animă; sugestia și indicatorul de segmentat nu mai alunecă;
- trecerea între pagini este o estompare de 200 ms;
- pulsările de pe hartă, perete și orb dispar; cartonașele de semnal doar se estompează; rotirea chevronilor dispare;
- slide-urile de prezentare apar imediat, fără intrare eșalonată; derularea feed-ului nu mai este lină;
- animațiile de studio (puls, derivă, rotire) se opresc.

## 9. Figma

Fișierul proiectului: https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB

Regulă: o pagină pe modul, cu numele modulului; cadrele ecranelor se leagă la final, după ce modulul e construit. Pe lângă paginile modulelor, fișierul poate avea două pagini de fundație: „Fundație” (variabilele de la secțiunile 2 până la 4, ca tokeni) și „Componente” (secțiunea 6, cu variante și stări).

Variabile recomandate în Figma: o colecție „Primitive” (secțiunea 2.1), una „Semantice” (secțiunea 2.2, cu numele de acolo), o colecție de raze (4.2), una de spațiere (4.1), una de umbre (4.3, ca stiluri de efect) și stiluri de text pentru scara din 3.2 și nivelurile din 3.3. Pe cadre se folosesc două dimensiuni de referință: telefon 390 x 844 și ecran lat 1536 x 960 (dimensiunea pentru care a fost desenat cadrul „larg” al camerei de control).

Referințe de design ale aplicației de referință, nu legături din acest fișier (numere de noduri din tabla Figma anterioară): tabla de tokeni „Titanium Dark” 17:12042; Event Control 8:390; panourile de evacuare 14:11779, de anunț 14:11807, de QM 14:11865, de sector 14:12022; căutarea rapidă 14:11984; dialoguri și foi-formular 14:11954; confirmare 14:11928; Echipa 13:11813; Program 13:12214; alte cadre ale valului D2 în familiile 12:* și 13:*. Ele pot ajuta la comparație, dar sursa de adevăr pentru valori este acest fișier.

Paginile fișierului (una pe modul, în ordinea din [00-START-AICI.md](00-START-AICI.md)):

| Pagină | Modul | Pagină | Modul |
|---|---|---|---|
| 01 | Poarta cu parolă, roluri, coduri QR, siguranța site-ului | 20 | Recomandări și suport |
| 02 | Magazia de date și gemenul digital | 21 | Siguranța publicului |
| 03 | Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat | 22 | Integrare și ingestie de date live |
| 04 | Start, ghid de testare și „Pornește de la zero” | 23 | Lansare cu coadă și anti-fraudă |
| 05 | Evenimente și linkuri de invitație | 24 | Magazin de bilete, coș și plată simulată |
| 06 | Structura evenimentului, harta plată, constructorul de organigramă, registrul deciziilor | 25 | Biletul meu și locația cu acord |
| 07 | Harta 3D | 26 | Frontrow: contul fanului, misiuni, panoul organizatorului |
| 08 | Event Control | 27 | Frontrow: feed, clasament, magazin |
| 09 | Consola: „Ce arde azi”, Creierul, privire generală | 28 | Frontrow: studioul fanului |
| 10 | QM, asistentul vocal și scris | 29 | Studio pentru artiști |
| 11 | Mesaje, predări și jurnal | 30 | Creație (imagine, video, audio pe GPU) |
| 12 | Oameni și acces | 31 | Jackpot UGC și montajul în browser |
| 13 | Departamente și arborele echipei | 32 | Campanii de clipuri (Top 10) |
| 14 | Acreditări, poarta de acces și oamenii de pe teren | 33 | Bucla: de la clip la comandă |
| 15 | Firme și contracte | 34 | Telecomanda de pe telefon și ecranul de scenă |
| 16 | Facturi, bugete, stoc și salarizare | 35 | Mesajul artistului |
| 17 | Venituri, parteneri și raportul de după eveniment | 36 | Prezentare pe ecrane (slide-uri) |
| 18 | Juridic | 37 | Regie și scenarii demo |
| 19 | Logistică și program | | |

## 10. Ce nu facem

- Nu facem temă deschisă și nici comutare de temă (2.8). Magazinul are doar o variantă tot întunecată (2.9).
- Nu scriem nicio culoare hex, curbă de mișcare sau durată în milisecunde direct într-o pagină sau componentă; totul vine din tokeni (1.1, punctul 8). Un test din aplicația de referință verifică acest lucru.
- Nu folosim alb pe umplere cyan sau roșie (2,3:1); eticheta trebuie să fie #04202b.
- Nu folosim chihlimbarul ca roșu și nici roșul ca avertisment. Nu folosim roșul decât pentru urgență reală.
- Nu avem mai mult de trei niveluri de umbră și nu avem mai mult de trei niveluri de text într-un card.
- Nu mișcăm nimic de nivel de interfață peste 500 ms; nu mișcăm dimensiuni, margini sau padding.
- Nu desenăm un număr inventat acolo unde datele lipsesc: se desenează liniuța discretă și „n/a” pentru cititor de ecran.
- Nu folosim fotografii sau videoclipuri reale în demo; clipurile de test sunt desenate abstract, iar materialele organizatorilor se folosesc doar cu banda „Demo HACKSTAGE” (vezi [brand/README.md](../brand/README.md)).
- Nu copiem fonturile comerciale ale organizatorilor (Helvetica Now Display). Folosim Inter și Anton (ambele cu licență liberă, servite de aplicație).
- Nu adăugăm o bibliotecă de pictograme; pictogramele sunt cele desenate pe grilă de 24 (secțiunea 5). Emoji nu trebuie folosite ca pictograme de interfață (decizie de proiect).
- Nu folosim linia lungă de pauză (em dash) în textele pentru utilizatori; folosim punctul, virgula, două puncte sau punctul median „·”. În română trebuie folosite literele cu virgulă dedesubt (s și t cu virgulă), nu cele cu cedilă.
- Nu construim un sistem de teme per client sau un editor de aspect; o singură temă, un singur set de tokeni.
- Nu facem o aplicație separată pentru tabletă; între 768 și 1024 px se folosește cadrul consolei, strâns.
- Nu schimbăm valorile din acest fișier într-un modul fără a actualiza mai întâi acest fișier și tabla Figma.
