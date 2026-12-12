# Modulul 20: Recomandări și suport

Prioritate la demo: **bonus**. Depinde de: [18 Juridic](18-juridic.md) (regulile confirmate și contradicțiile dintre ele), [19 Logistică și program](19-logistica-program.md) (anunțurile de program mutat pe care Suport le afișează). Folosește și: [02 Magazia de date](02-magazie-date.md) (colecțiile `offers`, `priorities`, `cases`, `benefits`, jurnalul), [04 Start și datele demo](04-start-reset.md) (cumpărătorii, biletele, regulile, beneficiile), [24 Magazin, coș și plată](24-magazin-cos-plata.md) (coșul în care ajunge o ofertă acceptată), [25 Biletul meu](25-bilet-locatie.md) (pagina pe care stau cardurile „Îți lipsește” și cardul „Întreabă ceva despre bilet”), [09 Consola, semnale](09-consola-semnale-creier.md) (semnalele „Caz de suport deschis” și „Stoc fără oferte”), [23 Lansare și anti-fraudă](23-lansare-anti-frauda.md) (scorul de risc care oprește ofertele).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături acolo unde există. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Golul” este ceea ce îi lipsește unui fan cu bilet (drumul, somnul, intrarea rapidă sau un upgrade). „Oferta” este o propunere concretă care umple un gol, pentru tot grupul fanului. „Intenția” este una din cele 13 categorii în care cade o întrebare despre bilet. „Faptul” este o valoare (cu etichetă și sursă) din care se compune un răspuns. „Caz” este o întrebare pe care o decide un om. Numele cu litere mici și liniuță jos (de exemplu `needs_human`, `fast_lane`) sunt denumiri de câmpuri, de valori sau de operații pe care le alegem noi; nu sunt cod. Sumele sunt păstrate în bani (1 leu = 100 bani) și afișate în lei. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate.

## 1. Scop

Modulul are două jumătăți care folosesc aceleași date (bilet, comandă, reguli confirmate) și aceeași disciplină: **o valoare nu o inventează niciodată modelul, o calculează aplicația.**

1. **Recomandări (oferte pentru fani).** Aplicația nu recomandă produse; **completează planul fanului**. Un fan cu bilet poate să nu aibă încă drumul (autocar), somnul (cazare), intrarea rapidă (fast lane) sau un upgrade de bilet. Organizatorul alege săptămânal care goluri contează și cât de mult (activ/oprit și o pondere pe fiecare gol). Aplicația potrivește fiecare fan cu cel mult trei oferte, calculate din datele lui (orașul, mărimea grupului, stocul, prețul), le arată pe „Biletul meu” sub „Îți lipsește” și numără din jurnal ce s-a arătat, acceptat și refuzat.
2. **Suport (asistentul de bilet și cazurile).** Un cumpărător întreabă ceva despre biletul lui. Aplicația alege o intenție, apoi **calculează răspunsul** din bilet, din comandă, din planul de rate, din brățara de demo și din regulile confirmate, fiecare valoare cu sursa ei. Dacă regula lipsește, dacă două reguli se contrazic sau dacă întrebarea e a unui om, aplicația nu ghicește: deschide un **caz** pentru organizator, cu faptele pregătite.
3. **Consola organizatorului.** `/consola/recomandari` (priorități, numărătoarea ofertelor, stocul care nu se vinde) și `/consola/suport` (cazuri deschise cu faptele și sursele, „Închide cazul”, anunțurile de program trimise, întrebările de azi pe subiect).
4. **Modelul (Claude) este opțional și doar rescrie.** Fără cheie, cu comutatorul „Fără model” pornit sau la orice eroare, totul merge cu șabloane și cuvinte-cheie, iar fanul este anunțat când răspunsul a venit fără model. Modelul poate: alege intenția unei întrebări (clasificator), rescrie textul unui răspuns, rescrie motivul unei oferte. Rezultatul rescris se păstrează doar dacă **nu adaugă niciun număr** pe care faptele nu îl au.

### Non-scopuri

- Nu se vinde nimic real: autocarele și fast lane sunt **exemple** cu stoc și preț inventate, marcate ca atare pe ecran; organizatorii nu le vând astăzi. Acceptarea unei oferte nu încasează nimic (coșul duce la plata simulată din [24](24-magazin-cos-plata.md)).
- Prețul unei oferte nu îl alege niciodată modelul. Modelul nu pune nicio valoare într-un răspuns de suport.
- Nu există răspuns manual al organizatorului către fan: pe un caz organizatorul poate doar să-l citească și să-l închidă („Închide cazul”). Nu se trimite niciun e-mail, SMS sau mesaj real.
- Nu se clasifică întrebările în alte limbi decât română și engleză (cuvintele-cheie sunt doar în aceste două limbi); alte limbi cad pe „other” cu cuvintele-cheie.
- Nu se păstrează istoric de conversație: fiecare întrebare este independentă.
- Pagina biletului (`/bilet/<cod>`), codul QR și restul biletului sunt în [25 Biletul meu](25-bilet-locatie.md); aici sunt doar cele două blocuri care stau pe ea.
- Regulile și contradicțiile se extrag, se confirmă și se rezolvă în [18 Juridic](18-juridic.md); aici sunt doar citite.
- Anunțurile de program mutat se trimit din [19 Logistică și program](19-logistica-program.md); aici sunt doar afișate.
- Nu se oferă articolele altui magazin (cod de magazin diferit de `bp`), nici beneficiile fără valoare (de exemplu premiile campaniei de clipuri).

## 2. Cine îl folosește

Detalii despre roluri: [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01 Poarta cu parolă, roluri și coduri QR](01-poarta-roluri-qr.md).

| Rol | Acces | Ce vede și ce face | Limite |
|---|---|---|---|
| Client (cumpărător) | `/bilet/<cod>` (biletul lui) | vede cardurile „Îți lipsește” (cel mult 3), „Adaugă” sau „Nu, mulțumesc”; pune întrebări în „Întreabă ceva despre bilet” | doar pe biletul cumpărătorului din sesiune; nu deschide nicio pagină `/consola`; întrebările sunt limitate la 10 pe 10 minute pe bilet și sesiune (REC-38) |
| Organizator | `/consola/recomandari`, `/consola/suport`, apoi prin GraphQL toate operațiile modulului | stabilește prioritățile, citește numărătoarea și stocul nevândut; citește și închide cazurile de suport | nu deschide `/bilet`; închiderea unui caz se scrie cu actorul „organizator:demo” (REC-41) |
| Proprietar | tot | tot ce poate organizatorul, plus pagina biletului unui cumpărător | numărat și el la limita de întrebări (contează creditul, nu rolul) |
| Post (șef de departament) | nu are drum către aceste două pagini în lista rolului | nimic aici | poarta refuză `/consola/recomandari` și `/consola/suport` unui post |
| Artist, echipă, marketing | nu | nimic aici | poarta le refuză |

Operațiile GraphQL ale modulului (secțiunea 5.13): cele de citire și scriere ale consolei sunt doar ale organizatorului și proprietarului; singura operație a clientului este `scena_ask`, doar pe biletul lui.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/consola/recomandari · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=37-2) · 1440x1017 · pagina 04 Fani și conținut
- [/consola/suport · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=38-2) · 1440x900 · pagina 04 Fani și conținut
<!-- figma-end -->

Convenții comune ale celor două pagini de consolă: titlul filei din browser este „<Nume pagină> · Cue Drop” („Recomandări · Cue Drop” / „Recommendations · Cue Drop”; „Suport · Cue Drop” / „Support · Cue Drop”). Antetul are titlul la stânga, sub el prima propoziție a introducerii și, sub ea, un rând pliat „Despre această pagină” / „About this page” (restul explicației), iar la dreapta butonul-legătură „Event Control” (`data-testid` `head-control`, duce la `/control`). Conținutul paginii se încarcă după antet; până atunci se vede un schelet de pagină. Ambele pagini sunt randate la fiecare cerere (nu se țin în cache), pentru că ofertele, stocul și cazurile se schimbă în timpul rulării. Pagina vorbește română și engleză după limba aleasă.

### 3.1 `/consola/recomandari`: pagina „Recomandări” / „Recommendations”

Scop: organizatorul alege ce goluri urmărim săptămâna aceasta, vede cât s-a arătat, acceptat și refuzat și ce stoc nu se vinde.

De sus în jos:

1. **Antet.** Titlul „Recomandări” / „Recommendations”. Prima propoziție (și singura vizibilă): „Alege ce urmărim săptămâna asta; sistemul potrivește ofertele cu fanii.” / „Choose what we go after this week; the system matches the offers to the fans.” În rândul pliat „Despre această pagină” / „About this page” stă paragraful: „Nu recomandăm produse: completăm planul fanului. Cine are bilet poate lipsi de drum, de somn, de intrare rapidă sau de un upgrade. Tu stabilești ce contează săptămâna asta; sistemul potrivește oamenii. Autocarele și fast lane sunt exemple cu stoc și preț inventate. Prețul nu îl alege AI-ul.” / „We do not recommend products: we complete the plan of the fan. Someone with a ticket may still lack the trip, a place to sleep, fast entry or an upgrade. You decide what matters this week; the system matches the people. The coaches and the fast lane are examples with invented stock and prices. The AI never picks the price.”
2. **Notificări de gol blocat** (zero sau mai multe, câte una pe fiecare gol blocat, `role` „status”, ton de avertizare). Fiecare are un rând îngroșat „<Gol> nu se oferă acum” / „<Gap> is not offered right now” (de exemplu „Somnul nu se oferă acum”) și un rând: „Regula „<cheie>” are două valori confirmate (<valori>), iar o ofertă nu poate contrazice o regulă.” / „The rule "<key>" has two confirmed values (<values>), and an offer cannot contradict a rule.”, urmat de legătura „Rezolvă contradicția în Juridic” / „Resolve the contradiction in Legal” spre `/consola/juridic` și un punct. Valorile sunt unite cu „ și ” / „ and ” (de exemplu „16 și 18”). Apar numai când regula care guvernează un gol are, la ziua de azi, două valori confirmate diferite (REC-07). În datele demo de pornire, notificarea apare pentru „Somnul” cu cheia „age” și valorile „16” și „18” (documentele inventate se contrazic).
3. **Rândul de cifre** (`data-testid` `figure-row`, patru cartonașe, două pe linie pe telefon; fiecare cartonaș este o legătură către partea de pagină pe care o numără):

| Etichetă RO | Etichetă EN | Valoare | Legătură |
|---|---|---|---|
| „Priorități active” | „Active priorities” | câte din cele 4 goluri au starea activ | `#prioritati` |
| „Arătate” | „Shown” | suma coloanei „Arătate” din tabelul de statistică | `#oferte` |
| „Acceptate” | „Accepted” | suma coloanei „Acceptate” | `#oferte` |
| „Stoc care nu se vinde” | „Stock that does not sell” | numărul de rânduri din tabelul de stoc nevândut | `#stoc` |

4. **Panoul „Prioritățile săptămânii” / „Priorities of the week”** (`id` `prioritati`). Conține formularul de priorități (3.1.1).
5. **Rândul pliat „Oferte arătate, acceptate, refuzate” / „Offers shown, accepted, declined”** (`id` `oferte`, închis la început, în dreapta numele are cifra totală „Arătate”). Înăuntru: paragraful „Numărate din jurnal, de la început. Ofertele vin de pe bilete de test.” / „Counted from the log, from the start. The offers come from test tickets.” și tabelul:

| Coloană RO | EN | Conținut |
|---|---|---|
| „Gol” | „Gap” | numele golului: „Drumul”, „Somnul”, „Intrarea rapidă”, „Upgrade-ul” (EN: „The trip”, „The sleep”, „Fast entry”, „The upgrade”) |
| „Arătate” | „Shown” | număr întreg, aliniat la dreapta |
| „Acceptate” | „Accepted” | idem |
| „Refuzate” | „Declined” | idem |

   Rândurile sunt mereu patru, în ordinea drum, somn, intrare rapidă, upgrade; un gol fără nimic are zerouri. O celulă cu valoarea 0 poartă atributul `data-zero`, iar pe ecrane înguste (sub 40 rem, adică 640 px) celula cu 0 se ascunde cu totul (cifrele nenule rămân; celulele au eticheta coloanei deasupra valorii).
6. **Rândul pliat „Stoc care nu se vinde” / „Stock that does not sell”** (`id` `stoc`, închis la început, în dreapta numărul de rânduri). Înăuntru: paragraful „Articole cu stoc și nicio ofertă acceptată, cu câți fani cu bilet au încă golul (la autocar, doar cei din orașul lui).” / „Items with stock and no accepted offer, with how many ticket holders still have the gap (for a coach, only those from its city).” Dacă nu e niciun rând: „Tot stocul are cel puțin o ofertă acceptată.” / „All stock has at least one accepted offer.” Altfel tabelul:

| Coloană RO | EN | Conținut |
|---|---|---|
| „Articol” | „Item” | numele articolului (de exemplu „Autocar din Iași”) |
| „Gol” | „Gap” | numele golului ca mai sus |
| „Stoc” | „Stock” | numărul îngroșat, apoi o insignă: „stoc real din catalog” / „real stock from the catalogue” (neutră) pentru stoc real; „stoc de exemplu” / „example stock”, „stoc sintetic din catalog, nu inventar real” / „synthetic stock from the catalogue, not real inventory” (de avertizare) pentru celelalte; „fără stoc” / „no stock” dacă tipul lipsește |
| „Fani cu golul” | „Fans with the gap” | numărul îngroșat de fani |

Stări: **gol** (fără nimic în jurnal): cifrele sunt 0, panoul de priorități arată cele patru rânduri implicite (toate active, pondere 1), tabelul de stoc arată cele 9 articole din datele demo. **Încărcare**: scheletul de pagină. **Eroare** de salvare: în formular (3.1.1). **Telefon**: coloană unică, cartonașele două pe linie, zerourile din statistică ascunse. **Fără drept**: poarta redirecționează o sesiune fără drept (client, artist, echipă, marketing, post, fără sesiune) conform [01](01-poarta-roluri-qr.md); pagina nu are altă stare „fără drept”.

#### 3.1.1 Formularul de priorități

Alcătuire, de sus în jos:

- O listă de patru rânduri (câte unul pe gol, în ordinea drum, somn, intrare rapidă, upgrade). Fiecare rând este o casetă de bifat (câmpul `active_<gol>`, mărime 20 px, înălțime de atingere minimă 44 px) cu eticheta golului („Drumul” / „The trip” etc.), bifată dacă golul e activ. Dacă golul e blocat (2, notificările), lângă etichetă apare o insignă de avertizare „Blocat” / „Blocked”.
- Un rând pliat „Mai multe opțiuni” / „More options” (închis la început) cu, pe fiecare gol, un grup de câmpuri (legenda este doar pentru cititor de ecran): numele golului, câmpul numeric „Pondere” / „Weight” (câmpul `weight_<gol>`, număr întreg, minim 0, maxim 100, pas 1, valoarea curentă, aliniat la dreapta, lățime de 5 rem) și câmpul de text „Notă” (câmpul `note_<gol>`, cel mult 200 de caractere, valoarea curentă, `aria-label` „Notă: <Gol>” / „Note: <Gap>”, text-ghid „De ce contează săptămâna asta” / „Why it matters this week”). Sub grupuri, text mic: „Un gol oprit nu primește oferte. Între golurile active, cea mai mare pondere se oferă prima; la pondere egală, cea mai ieftină pentru grup.” / „A gap that is switched off gets no offers. Among the active gaps, the highest weight is offered first; at equal weight, the cheapest for the group.”
- Butonul „Salvează prioritățile” / „Save the priorities”; cât timp se trimite, este dezactivat și scrie „Se salvează…” / „Saving…”. Lângă el, după trimitere, un mesaj `role` „status”: la succes (verde) „Prioritățile săptămânii sunt salvate.” / „The priorities of the week are saved.”; la eroare (roșu) textul erorii (5.5), în limba de ecran doar acolo unde dicționarul are traducerea (restul rămâne în română).

Acțiunea de trimitere este descrisă la 5.5.

### 3.2 `/consola/suport`: pagina „Suport” / „Support”

Scop: organizatorul vede ce întrebări au ajuns la un om, cu faptele și sursele pregătite, le închide, vede câți fani au fost anunțați de programul mutat și ce se întreabă azi.

Antet: titlul „Suport” / „Support”; prima propoziție: „Când două documente se contrazic, nu alegem: cazul ajunge aici, cu faptele și sursele pregătite.” / „When two documents contradict each other we do not choose: the case lands here, with the facts and sources prepared.” În rândul pliat „Despre această pagină”: „Întrebările vin de pe bilete de test.” / „The questions come from test tickets.”

Date citite la fiecare cerere: cazurile deschise (cele mai vechi primele), numărul total de cazuri minus cele deschise (= închise), anunțurile trimise (din [19](19-logistica-program.md)), numărul de întrebări răspunse azi pe intenție (de la 00:00 UTC al zilei curente).

**Rândul de cifre** (`data-testid` `figure-row`, patru cartonașe; nu sunt legături când pagina e „liniștită”):

| Etichetă RO | EN | Valoare | Legătură (doar când nu e liniște) |
|---|---|---|---|
| „Cazuri deschise” | „Open cases” | numărul de cazuri deschise | `#cazuri` |
| „Cazuri închise” | „Closed cases” | numărul de cazuri închise | nu este legătură |
| „Anunțuri trimise” | „Announcements sent” | numărul de anunțuri de program trimise | `#anunturi` |
| „Întrebări azi” | „Questions today” | suma numerelor din tabelul de azi | `#azi` |

**Starea „liniștită”** (nu e niciun caz deschis, niciun anunț trimis și nicio întrebare azi): sub rândul de cifre se vede un card cu starea goală: titlul „Nimic de făcut la Suport acum” / „Nothing to do in Support right now” și subtitlul: dacă există cazuri închise, „<n> cazuri închise.” / „<n> cases closed.”; altfel „Niciun caz deschis, niciun anunț trimis și nicio întrebare azi. Cazurile apar aici când două surse se contrazic sau când e nevoie de un om.” / „No open case, no announcement sent and no question today. Cases show here when two sources contradict each other or when a person is needed.” Nu se desenează panoul de cazuri și nici panoul lateral.

**Starea normală** (cel puțin un caz deschis, un anunț sau o întrebare azi): după rândul de cifre, o zonă cu panou principal și panou lateral (sub 1360 px de lățime, panoul lateral trece sub cel principal).

*Panoul lateral „Detalii și acțiuni” / „Details and actions”:*

1. Secțiunea „Anunțuri trimise” / „Announcements sent” (`id` `anunturi`). Dacă nu e niciun anunț: „Niciun concert mutat, niciun anunț trimis.” / „No concert moved, no announcement sent.” Altfel o listă (cele mai noi primele), fiecare element cu rândul „„<act>” mutat de la <de la> la <la>:” / „"<act>" moved from <from> to <to>:” (momentele în forma „8 iulie, 21:30”, luna cu litere românești și în pagina engleză) și o insignă de succes „1 fan anunțat” / „1 fan notified” sau „<n> fani anunțați” / „<n> fans notified”.
2. Secțiunea „Întrebări azi” / „Questions today” (`id` `azi`). Dacă nu e nicio întrebare: „Nicio întrebare azi.” / „No question today.” Altfel un tabel cu coloanele „Subiect” / „Topic” și „Întrebări” / „Questions” (număr îngroșat), un rând pe intenție, cele mai frecvente primele, la egalitate în ordine alfabetică după numele intenției. Subiectul este eticheta intenției (tabelul din 5.10).

*Panoul principal „Cazuri deschise” / „Open cases”* (`id` `cazuri`; în titlu, o insignă de avertizare cu numărul, doar dacă sunt cazuri deschise):

- Dacă nu e niciun caz deschis: „Niciun caz deschis.” / „No open case.” urmat, dacă există cazuri închise, de „<n> cazuri închise.” / „<n> cases closed.”
- Altfel, un card pe caz (element `article`, `data-testid` `support-case`; chenar de avertizare când motivul este „conflict”), în ordinea creării (cel mai vechi primul). În card, de sus în jos:
  1. un rând de insigne: subiectul (insignă accent, de exemplu „Rambursarea” / „Refund”), motivul (insignă de avertizare pentru „conflict”, neutră pentru celelalte: „Două surse se contrazic” / „Two sources contradict each other”, „Nicio regulă confirmată” / „No confirmed rule”, „Are nevoie de un om” / „Needs a person”) și data creării (zi cu litere: „26 noiembrie 2026” / „26 November 2026”);
  2. întrebarea fanului între ghilimele românești, exact cum a fost scrisă, îngroșată: „„<întrebarea>””;
  3. legătura „Biletul <cod>” / „Ticket <code>” spre `/bilet/<cod>`;
  4. o casetă „Ce am pregătit pentru tine:” / „What we prepared for you:” cu lista faptelor, sau, dacă lista e goală, „Nu am găsit nicio regulă și niciun fapt care să acopere întrebarea.” / „We found no rule and no fact that covers the question.” Fiecare fapt: „<etichetă>: <valoare în insignă accent> <sursa>”. Eticheta este tradusă în engleză prin dicționarul de nume cunoscute (altfel rămâne), valoarea este arătată ca dată cu litere dacă are forma an-lună-zi (12 iunie 2027) și neschimbată altfel. Sursa: „din bilet” / „from the ticket” pentru un fapt din bilet; „în <document>: „<propoziția>”” / „in <document>: "<sentence>"” pentru un fapt dintr-o regulă (propoziția rămâne cea din document, în română);
  5. butonul „Închide cazul” / „Close the case” (variantă „fantomă”, trimite formularul cu id-ul cazului; după trimitere pagina se reîncarcă și cazul dispare din listă).

Stări: **gol** = starea liniștită de mai sus; **încărcare** = schelet; **eroare**: închiderea unui caz necunoscut nu arată nimic (acțiunea ignoră rezultatul și reîncarcă pagina); **telefon**: o singură coloană, panoul lateral după cel principal; **fără drept**: ca la 3.1.

### 3.3 Blocul „Îți lipsește” / „What you are missing” (pe pagina biletului)

Scop: fanul vede până la trei oferte care îi completează planul și răspunde la fiecare. Blocul stă pe „Biletul meu” ([25](25-bilet-locatie.md)); aici se descrie tot ce ține de el. Se desenează pentru emailul cumpărătorului biletului; dacă nu există fan cu acel email sau dacă nu sunt oferte, **nu se desenează nimic** (nici titlu, nici carduri).

De sus în jos: o secțiune cu titlul `h2` „Îți lipsește” / „What you are missing” (`id` `lipseste`, `aria-labelledby` pe el) și, pentru fiecare ofertă (în ordinea 5.2), un card:

1. Titlul articolului (`h3`), tradus în engleză prin dicționar: „Autocar din <oraș>” devine „Coach from <city>”, „Upgrade la <țintă>” devine „Upgrade to <target>”, celelalte nume (de exemplu „Fast lane”, „Camping Pass”) rămân. Dacă articolul este un exemplu (beneficiul are semnul „exemplu”), lângă titlu o insignă de avertizare „Exemplu” / „Example”.
2. Motivul (5.3), în engleză prin dicționarul de forme cunoscute.
3. Dacă oferta are preț: un rând de preț: pentru un grup de mai mult de o persoană „Pentru grup: <total> (<n> × <unitar>)” / „For the group: <total> (<n> × <unit>)” (de exemplu „Pentru grup: 600 RON (4 × 150 RON)”); pentru o persoană „Preț: <preț>” / „Price: <price>” (de exemplu „Preț: 408,75 RON”). Sumele: în română „408,75 RON” (virgulă), în engleză „408.75 RON” (punct); sumele întregi fără zecimale („150 RON”).
4. Dacă articolul este un exemplu: „Stoc și preț de exemplu, nu sunt oferite de organizatori.” / „Stock and price are examples, not offered by the organisers.”
5. Două butoane, în rând: „Adaugă” / „Add” (variantă fantomă, `aria-label` „Adaugă: <titlu>” / „Add: <title>”) și „Nu, mulțumesc” / „No, thanks” (variantă liniștită). Cât timp se trimite oricare, ambele sunt dezactivate. Sub butoane, dacă acțiunea a eșuat, un mesaj `role` „alert” cu primul text de eroare (în română, nu se traduce).

Acțiuni: „Adaugă” trimite acceptarea (5.4): dacă oferta are articol din catalog, aplicația pune cookie-ul coșului (`scena_cart`, doar HTTP, `SameSite` lax, calea `/`, 7 zile) și duce fanul la `/cos`; altfel (beneficiu fără sku, upgrade) cardul dispare la reîncărcare, fără altă navigare. „Nu, mulțumesc” trimite refuzul (5.4) și cardul dispare la reîncărcare, iar oferta nu mai revine. Taste: butoanele sunt controale native, accesibile cu Tab, Enter și Space. Stări: **gol** = nu se desenează nimic; **eroare** = mesajul de sub butoane; **telefon**: carduri pe toată lățimea.

### 3.4 Cardul „Întreabă ceva despre bilet” / „Ask something about the ticket” (pe pagina biletului)

Scop: cumpărătorul pune o întrebare și primește un răspuns calculat, cu sursele. Secțiunea (`aria-labelledby` `intreaba`) stă pe „Biletul meu” ([25](25-bilet-locatie.md)). De sus în jos:

1. Titlul `h2` „Întreabă ceva despre bilet” / „Ask something about the ticket” (`id` `intreaba`).
2. Nota: RO „Asistentul răspunde din documente în română, deci întrebările de mai jos și răspunsurile lui rămân în română.”; EN „The assistant answers from the organisers' documents and from your ticket, in English. Quotes from the documents stay in their original Romanian.”
3. Grupul „Întrebări rapide” / „Quick questions” (`role` „group”): șapte butoane, în ordine, cu textele:

| # | RO | EN |
|---|---|---|
| 1 | „Ce fac dacă mi-am pierdut biletul sau nu îl găsesc în email?” | „What do I do if I lost my ticket or cannot find it in my email?” |
| 2 | „Am scris pe mail și încă nu am primit răspuns. Ce fac?” | „I wrote an email and still have no reply. What do I do?” |
| 3 | „Ce se întâmplă dacă un eveniment este anulat?” | „What happens if an event is cancelled?” |
| 4 | „Ce fac dacă rambursarea durează mai mult?” | „What if the refund takes longer?” |
| 5 | „Pot face upgrade la bilet?” | „Can I upgrade my ticket?” |
| 6 | „Pot transfera biletul altcuiva?” | „Can I transfer my ticket to someone else?” |
| 7 | „Care este limita de vârstă?” | „What is the age limit?” |

   Un clic pune textul în câmpul de întrebare și trimite imediat întrebarea. Cât timp se calculează răspunsul, butoanele sunt dezactivate.
4. Formularul: eticheta „Sau scrie întrebarea ta” / „Or write your own question”, un câmp de text pe mai multe rânduri (3 rânduri, cel mult 500 de caractere, text-ghid „De exemplu: până când pot face check-in?” / „For example: until when can I check in?”) și butonul „Trimite întrebarea” / „Send the question” (variantă fantomă; dezactivat dacă textul, fără spații la capete, e gol sau dacă se calculează; cât timp se calculează scrie „Se calculează răspunsul…” / „Working out the answer…”). Enter în câmp adaugă un rând nou; trimiterea se face din buton (sau prin trimiterea formularului).
5. Rezultatul, sub formular:
   - **Eroare** (un mesaj `role` „alert”, roșu): textul erorii (5.7), de exemplu „Nu am găsit biletul cu acest cod.”, „Scrie o întrebare.”, „Întrebarea poate avea cel mult 500 de caractere.” sau, la depășirea limitei, „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.”
   - **Răspuns**: un card (`aria-live` „polite”, chenar de avertizare când motivul este „conflict”) cu: textul răspunsului; dacă există fapte, o listă în care fiecare fapt are „<etichetă>: ” (estompat), valoarea într-o insignă accent (dată cu litere dacă are forma an-lună-zi, în limba de ecran) și dedesubt sursa: „Din biletul tău.” / „From your ticket.” sau „Sursa: <document>, „<propoziția>”” / „Source: <document>, in the original: "<sentence>"”; dacă răspunsul a venit fără model, o notă (`role` „note”, `data-testid` `ask-model-note`) cu textul din 6.1; dacă motivul este „conflict”, rândul „Două surse oficiale se contrazic. Nu am ales eu între ele.” / „Two official sources contradict each other. I did not choose between them.”; dacă a fost trimis la un om, un rând evidențiat `role` „status”: „Am trimis întrebarea ta unui coleg, cu tot contextul.” / „We have sent your question to a colleague, with all the context.”

Stări: **gol** = niciun rezultat; **încărcare** = butonul spune „Se calculează răspunsul…”; **eroare** = mesajul `alert`; **telefon**: câmpuri și butoane pe toată lățimea.

## 4. Date

Entitățile partajate (comenzi, bilete, fani, reguli, planuri de rate, jurnal) sunt definite în [../04-date.md](../04-date.md) și [02 Magazia de date](02-magazie-date.md); aici sunt câmpurile pe care le citește sau le scrie acest modul și datele demo de care depind testele. Numele colecțiilor sunt cele din modulul 02: `offers`, `priorities`, `cases`, `benefits`, `fans`, `rules`, `tickets`, `orders`, `products`, `carts`, `installment_plans`.

### 4.1 Ce citește și ce scrie modulul

| Colecție | Citește | Scrie |
|---|---|---|
| `fans` | profilul fanului (oraș, scor de risc, e-mail) | nimic |
| `orders`, `tickets`, `products` | comenzile fanului, biletele lui, produsele din catalog (preț, stoc, grup, upgrade-uri) | nimic (stocul `products` îl scade coșul din [24](24-magazin-cos-plata.md), nu acest modul) |
| `benefits` | beneficiile oferibile | stocul scade la acceptarea unei oferte fără sku; semănarea adaugă 5 beneficii |
| `rules` | regulile confirmate și valabile azi; contradicțiile (din [18](18-juridic.md)) | nimic |
| `installment_plans` | planul de rate al comenzii biletului | nimic |
| `carts` | nimic | un coș nou la acceptarea unei oferte cu sku (șters dacă adăugarea eșuează) |
| `offers` | ofertele stocate | creează, actualizează, schimbă starea |
| `priorities` | cele 4 priorități | scrie rândurile primite |
| `cases` | cazurile | creează la escaladare, închide |
| jurnalul | numără `offer.shown`, `offer.accepted`, `offer.declined`, `support.answered`, `support.notice` | scrie evenimentele din 4.4 |

**Oferta** (`offers`; cheia este id-ul ofertei):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `<id fan>|<gol>|<cheia articolului>`; cheia articolului este id-ul beneficiului, sku-ul produsului sau `upgrade:<mapping țintă>` | „fan:3f1c…|transport|benefit:recomandari:autocar-iasi” |
| `fan_id` | text | da | fanul | „fan:3f1c…” |
| `gap` | una din `transport`, `cazare`, `fast_lane`, `upgrade` | da | golul | „transport” |
| `benefit_id` | text sau nul | da | beneficiul oferit; nul pentru cazare și upgrade | „benefit:recomandari:autocar-iasi” |
| `sku` | text sau nul | da | produsul din catalog; nul pentru beneficii și upgrade | „BEACHPLEASE_2027_CMP_CAMPING_PLACE” |
| `title` | text | da | numele afișat | „Autocar din Iași” |
| `quantity` | număr întreg ≥ 1 | da | unități pentru tot grupul | 4 |
| `unit_price` | bani sau nul | da | prețul unei unități | 15000 |
| `reason` | text | da | motivul scris fanului (5.3) | „Vii din Iași cu încă trei prieteni: mai sunt 8 locuri în autocar.” |
| `status` | `shown`, `accepted` sau `declined` | da | starea | „shown” |
| `created_at` | moment | da | prima dată când a fost arătată (se păstrează la reafișări) | „2026-11-26T12:00:00.000Z” |
| `decided_at` | moment sau nul | da | când a răspuns fanul | nul |

**Prioritatea** (`priorities`; cheia este golul): `gap` (cele patru valori), `weight` (număr întreg 0 la 100), `note` (text, cel mult 200 de caractere, fără spații la capete), `active` (adevărat/fals). Un gol fără rând stocat are implicit: pondere 1, notă goală, activ.

**Cazul de suport** (`cases`): definit în [02](02-magazie-date.md) (`id`, `barcode`, `question`, `intent`, `facts`, `status`, `reason`, `created_at`, `closed_at`). Aici: `id` este un identificator unic generat la creare; `facts` sunt păstrate **mereu în română**, așa cum au fost calculate (traducerea se face doar la afișare); un fapt are `label`, `value` și `source`, iar sursa este fie `{document, sentence, note?}` (dintr-o regulă), fie `{ticket_field}` (dintr-un câmp al biletului sau al comenzii).

**Beneficiul** (`benefits`): definit în [02](02-magazie-date.md); modulul folosește `id`, `name`, `kind` (doar `transport` și `fast_lane` intră în oferte), `stock`, `value`, `example`, `store_code` (absent = magazinul `bp`; un cod diferit scoate beneficiul din oferte).

**Faptul** (în răspuns și în caz): `label` (text), `value` (text), `source` (ca mai sus).

**Răspunsul** (rezultatul întrebării): `intent` (una din cele 13), `facts` (lista, în limba răspunsului), `text` (textul final), `escalated` (adevărat/fals), `escalation_reason` (`conflict`, `no_rule`, `needs_human` sau nul), `case_id` (id-ul cazului deschis sau nul).

### 4.2 Datele demo exacte

Seturile complete (26 de produse, cumpărători, documente, reguli, beneficii) sunt în [04 Start și datele demo](04-start-reset.md), secțiunile 4.4, 4.6, 4.7 și 4.8; **acest modul nu le redefinește**. Mai jos sunt doar valorile pe care testele modulului depind direct.

**Ceasul testelor:** 2026-11-26T12:00:00Z (în teste de recomandări și de suport). Ziua pentru reguli este data UTC a acestui moment (2026-11-26).

**Cumpărătorii** (4.6 din modulul 04): Ioana Vasilescu, `ioana.vasilescu@example.test`, Cluj-Napoca, 1 bilet GA, brățara `DEMO-0001`; Matei Drăgan, `matei.dragan@example.test`, Iași, 4 bilete GA într-o comandă; Sara Popescu, `sara.popescu@example.test`, Brașov, 1 bilet GA, plată în 8 rate. Toți au scorul de risc 0. Fanul „fan.demo@example.test” nu are bilet.

**Semănarea beneficiilor din recomandări** (5 beneficii, toate cu `example` adevărat și condițiile „Exemplu: nu este oferit de organizatori. Stoc și preț inventate.”, fără cod de magazin):

| id | Nume | Fel | Stoc | Preț unitar (bani) |
|---|---|---|---|---|
| `benefit:recomandari:autocar-cluj` | Autocar din Cluj | `transport` | 12 | 18000 |
| `benefit:recomandari:autocar-iasi` | Autocar din Iași | `transport` | 8 | 15000 |
| `benefit:recomandari:autocar-timisoara` | Autocar din Timișoara | `transport` | 6 | 20000 |
| `benefit:recomandari:autocar-bucuresti` | Autocar din București | `transport` | 20 | 12000 |
| `benefit:recomandari:fast-lane` | Fast lane | `fast_lane` | 40 | 9000 |

Semănarea este idempotentă: un beneficiu care există deja nu se atinge (un stoc scăzut de o acceptare nu se reface), iar funcția întoarce câte beneficii a adăugat (5 la prima rulare, 0 la a doua). Nu scrie în jurnal.

**Cazarea oferită** (produse reale din catalog; capacitatea pe unitate nu e în catalog, e fixată aici):

| sku | Nume | Persoane pe unitate | Preț (bani) | Stoc la pornire |
|---|---|---|---|---|
| `BEACHPLEASE_2027_CMP_CAMPING_PLACE` | Camping Pass | 1 | 40875 | 479 |
| `BEACHPLEASE_2027_CMP_PREPITCHED` | Pre-Pitched Tent | 1 | 40875 | 86 |
| `BEACHPLEASE_2027_CMP_GLAMPING_2P` | Glamping (2 pers) | 2 | 231625 | 14 |
| `BEACHPLEASE_2027_CMP_GLAMPING_4P` | Glamping (4 pers) | 4 | 258875 | 14 |

Capacitatea pe unitate se folosește doar la numărat unități (REC-08), niciodată afișată ca fapt.

**Upgrade-urile unui bilet GA și prețurile lor (bani):** `BEACHPLEASE_2027_GC` 85020, `BEACHPLEASE_2027_GAP` 7085 (cel mai ieftin), `BEACHPLEASE_2027_VIP` 85020, `BEACHPLEASE_2027_UVIP` 155870, `BEACHPLEASE_2027_UVIP+GC` 269230. Numele produsului țintă al celui mai ieftin: „BEACH PLEASE 2027: General Access Plus [U+2013] 5 Days Pass” (cu liniuță mijlocie, U+2013, între „Plus” și „5 Days Pass”; este numele din catalog și singurul loc în care o liniuță poate apărea într-o ofertă). Stocul produselor țintă la pornire: 500 fiecare.

**Regulile folosite de teste** (din documentele inventate, 4.7.1 din modulul 04; toate confirmate de seed, fără interval de valabilitate):

| Cheie | Regulamentul Festivalului Marea Albastră 2027 | Regulamentul campaniei Valul de Vară |
|---|---|---|
| `age` | „16” (propoziția „Accesul este permis persoanelor cu vârsta de minimum 16 ani împliniți.”) | „18” |
| `checkin.fee` | „75 RON” | „50 RON” |
| `refund.deadline` | „14 zile” („Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.”) | „30 zile” („Cererea de rambursare se depune în termen de 30 zile de la achiziția biletului.”) |
| `refund.fee` | „15 RON” („Din suma rambursată se reține o taxă de procesare de 15 RON.”) | nu are |
| `personalize.deadline` | „2027-06-12” | „2027-05-28” |
| `wristband.deadline` | „30 zile” („Soldul rămas pe brățară se rambursează în termen de 30 zile după încheierea festivalului.”) | nu are |

Cele două documente se numesc exact „Regulamentul Festivalului Marea Albastră 2027” și „Regulamentul campaniei Valul de Vară”. În datele de pornire, patru chei sunt în contradicție: `age` (16 contra 18), `checkin.fee`, `refund.deadline`, `personalize.deadline`. Regulile `transfer`, `event.cancelled` și `checkin.deadline` **nu există**.

**Biletul Ioanei (primul bilet GA):** termen de check-in „2027-06-07”, check-in nefăcut, taxă de check-in 7500 bani, termen de personalizare „2027-06-07”, descărcare posibilă, brățară `DEMO-0001`, cinci upgrade-uri (lista de mai sus), numărul comenzii „SCN-000001”. Biletul Sarei: fără brățară; comanda „SCN-000003”.

**Brățara de demo `DEMO-0001`** (șase tranzacții fixe, date inventate): încărcare online 200 RON (2027-07-07 15:02); cumpărare Bar Plaja Nord 25 RON (16:40); cumpărare Food Court Dune 42 RON (19:15); rambursare Bar Plaja Nord 25 RON (19:30); cumpărare Stand Merch Scena 90 RON (2027-07-08 13:05); încărcare la punct 100 RON (17:20). Soldul (încărcările și rambursările adună, cumpărările scad) = 20000 − 2500 − 4200 + 2500 − 9000 + 10000 = 16800 bani = „168 RON”. Orice alt serial nu are tranzacții.

**Planul de rate al Sarei** (`PLAN-SCN-000003`): total 97555 bani, 8 rate, 1 plătită; prima rată 12197 bani plătită la 2026-11-10; următoarele șapte câte 12194 bani, scadente pe 10 decembrie 2026, 10 ianuarie, 10 februarie, 10 martie, 10 aprilie, 10 mai, 10 iunie 2027, toate neplătite. La ceasul testelor următoarea rată nu e restantă.

### 4.3 Valori derivate, pentru verificare

Pe datele de mai sus, **fără conflictul de vârstă** (regulile `age` șterse, cum fac testele) și cu ponderi egale, ofertele sunt:

| Fan | Grup | Candidați (total pentru grup, bani) | Cele 3 oferte, în ordine |
|---|---|---|---|
| Ioana | 1 | upgrade 7085, fast lane 9000, autocar din Cluj 18000, cazare (Camping Pass) 40875 | upgrade, fast_lane, transport |
| Matei | 4 | upgrade 4 × 7085 = 28340, fast lane 4 × 9000 = 36000, autocar din Iași 4 × 15000 = 60000, cazare 4 × 40875 = 163500 | upgrade, fast_lane, transport (cazarea iese după preț) |
| Sara | 1 | upgrade 7085, fast lane 9000, cazare 40875 (nu are autocar din Brașov) | upgrade, fast_lane, cazare |

Cu conflictul de vârstă prezent (datele de pornire), cazarea lipsește din toți: Sara primește exact `upgrade` și `fast_lane`.

Motivele exacte pentru Matei (oraș Iași, grup 4): autocar „Vii din Iași cu încă trei prieteni: mai sunt 8 locuri în autocar.”; fast lane „Vii din Iași cu încă trei prieteni: intrați mai repede cu fast lane, mai sunt 40 de locuri.”; upgrade „Vii din Iași cu încă trei prieteni: biletul poate urca la BEACH PLEASE 2027: General Access Plus [U+2013] 5 Days Pass, cu 70,85 RON în plus pe bilet.” Prețul pentru grup al autocarului: „Pentru grup: 600 RON (4 × 150 RON)”. Pentru Ioana, motivul autocarului este „Vii din Cluj-Napoca: mai sunt 12 locuri în autocar.”

Stocul nevândut pe datele cu cei trei cumpărători (fără alte comenzi): 9 rânduri (4 autocare, fast lane, 4 produse de cazare); „Autocar din Iași” stoc 8, 1 fan cu golul (Matei); „Autocar din București” 0 fani; „Fast lane” 3 fani; „Camping Pass” stoc real, 3 fani. În datele complete de pornire (cu cinci cumpărători de bilet de o zi fără oraș), numerele de fani cu golul pentru fast lane și pentru cele patru produse de cazare sunt 8 (calculat din reguli, nu fixat de un test) și rămân 1 la Cluj, 1 la Iași, 0 la Timișoara, 0 la București.

### 4.4 Forma înregistrărilor scrise

Toate evenimentele de mai jos au `synthetic` adevărat, în afară de `priorities.changed`. Câmpurile comune ale unui eveniment (id, număr de ordine, moment) sunt în [02](02-magazie-date.md).

| Tip | Actor | Subiect | Date | Când |
|---|---|---|---|---|
| `offer.shown` | nul | `offer:<id ofertă>` | `gap`, `fan_id`, `benefit_id`, `sku`, `quantity` | o singură dată pe ofertă, la prima afișare |
| `offer.accepted` | e-mailul fanului (nul dacă fanul lipsește) | `offer:<id>` | `gap`, `fan_id`, `quantity`, `cart_id` (nul pentru beneficii și upgrade) | la acceptare |
| `offer.declined` | e-mailul fanului | `offer:<id>` | `gap`, `fan_id` | la refuz |
| `priorities.changed` | „organizator:demo”, `synthetic` fals | „priorities” | `priorities`: lista rândurilor trimise, fiecare cu `gap`, `weight`, `active` (fără notă) | la fiecare salvare reușită |
| `support.asked` | e-mailul cumpărătorului biletului | `ticket:<cod>` | `question` (textul tăiat la margini) | la fiecare întrebare validă |
| `support.escalated` | nul | `case:<id caz>` | `intent`, `reason`, `barcode` | doar când se creează un caz nou |
| `support.answered` | nul | `ticket:<cod>` | `intent`, `escalated`, `reason` (sau nul), `case_id` (sau nul) | la fiecare întrebare validă, după cele de mai sus |
| `support.case_closed` | cine a închis | `case:<id>` | `intent` | doar la prima închidere |

Ordinea la o întrebare care deschide un caz: `support.asked`, apoi `support.escalated`, apoi `support.answered`.

**Exemplu de ofertă stocată** (Matei, autocar din Iași, la ceasul testelor): `id` „<id fan>|transport|benefit:recomandari:autocar-iasi”, `gap` „transport”, `benefit_id` „benefit:recomandari:autocar-iasi”, `sku` nul, `title` „Autocar din Iași”, `quantity` 4, `unit_price` 15000, `reason` „Vii din Iași cu încă trei prieteni: mai sunt 8 locuri în autocar.”, `status` „shown”, `created_at` „2026-11-26T12:00:00.000Z”, `decided_at` nul.

**Exemplu de caz** (Ioana, „Ce fac dacă rambursarea durează mai mult?”, regulile în contradicție): `intent` „refund”, `status` „open”, `reason` „conflict”, `facts` = două fapte cu eticheta „Termenul de rambursare”, valorile „14 zile” și „30 zile”, sursele celor două documente cu propozițiile lor, `closed_at` nul.

## 5. Reguli

### 5.1 Reguli numerotate

**Oferte**

**REC-01.** **Patru goluri, ordine fixă.** Golurile sunt exact patru, în această ordine peste tot (liste, tabele, formulare, egalități): `transport` („Drumul” / „The trip”), `cazare` („Somnul” / „The sleep”), `fast_lane` („Intrarea rapidă” / „Fast entry”), `upgrade` („Upgrade-ul” / „The upgrade”).

**REC-02.** **Cine primește oferte.** Un fan primește oferte doar dacă: există (se găsește după id sau după e-mail), are cel puțin un bilet, are cel puțin o comandă cunoscută și scorul lui de risc este **mai mic de 60** (la 60 sau mai mult nu primește nicio ofertă; pragul este cel de reținere din [23](23-lansare-anti-frauda.md)). Un fan necunoscut sau fără bilet primește lista goală, nu o eroare.

**REC-03.** **Grupul este cea mai mare comandă.** Biletele fanului se grupează pe comandă; contează numai comenzile care apar în lista de comenzi a fanului (după e-mail, fără diferență între majuscule și minuscule). **Grupul** este numărul de bilete al celei mai mari astfel de comenzi (la egalitate, prima întâlnită); o comandă ulterioară mai mică nu schimbă grupul. Toate cantitățile și prețurile pentru grup pornesc de la acest număr.

**REC-04.** **Golurile deja umplute.** Un gol este împlinit, deci nu se mai oferă, dacă (a) fanul a cumpărat într-o comandă un produs din grupul `accommodation` (împlinește doar golul `cazare`) sau (b) fanul are o ofertă **acceptată** pentru acel gol. O ofertă refuzată nu împlinește golul (REC-10). Golul `upgrade` există doar dacă cel puțin un bilet al fanului (din orice comandă) are cel puțin un upgrade disponibil. Un fan fără bilete nu are niciun gol.

**REC-05.** **Prioritatea activă.** Un gol cu prioritatea oprită (`active` fals) nu primește oferte. Fără rând stocat, golul este activ, cu pondere 1 (4.1).

**REC-06.** **Ponderea ordonează.** Ponderea (0 la 100) decide ordinea golurilor în lista finală (REC-14); un gol activ cu pondere 0 primește oferte, doar la sfârșit.

**REC-07.** **Regula care guvernează un gol.** Numai golul `cazare` are o regulă care îl guvernează: cheia `age`. Cât timp, **la ziua de azi**, există o contradicție pe cheia `age` în care cel puțin două reguli **confirmate și valabile azi** (`valid_from` gol sau cel mult azi, `valid_to` gol sau cel puțin azi) au valori diferite, golul `cazare` nu primește nicio ofertă, iar celelalte goluri nu sunt atinse. Reguli neconfirmate sau expirate nu fac contradicția efectivă. Contradicțiile se detectează pe toate documentele, fără filtru de set de date (modulul [18](18-juridic.md)). Când contradicția dispare (un om aliniază valorile) ofertele de cazare apar din nou; când apare una nouă, dispar.

**REC-08.** **Articolele candidate și numărul de unități.** Pentru `transport` și `fast_lane` candidații sunt beneficiile din magazia `benefits` care: au felul `transport` sau `fast_lane`, au valoare (preț) nenulă, aparțin magazinului `bp` (fără cod de magazin sau cod `bp`). Stocul lor este „exemplu” dacă beneficiul are semnul `example`, altfel „real”; capacitatea pe unitate este 1; pentru autocar orașul este cel din nume (tot ce urmează după „Autocar din ”). Pentru `cazare` candidații sunt cele patru produse din tabelul 4.2, doar dacă produsul există și are preț; stocul este „sintetic” dacă produsul are semnul de stoc sintetic, altfel „real”. **Unități** = grupul împărțit la capacitatea pe unitate, rotunjit în sus (4 persoane: 4 unități de Camping Pass, 2 de glamping de 2 persoane, 1 de glamping de 4 persoane).

**REC-09.** **Stocul.** Un articol cu stoc este eligibil doar dacă stocul este **mai mare ca zero și cel puțin egal cu unitățile necesare** pentru tot grupul (nu se oferă „o parte” din grup). Articolul fără stoc (upgrade-ul) nu are condiție de stoc la acest pas (REC-13 are a lui).

**REC-10.** **Refuzul se ține minte pe articol.** Dacă fanul a refuzat o ofertă, **același gol cu același articol** nu i se mai arată niciodată; alt articol din același gol se poate oferi (după refuzul Camping Pass, se oferă Pre-Pitched Tent). Refuzul nu se anulează cu timpul.

**REC-11.** **Transport doar din orașul fanului.** Un autocar se oferă numai dacă orașul fanului **începe cu** orașul autocarului, după ce ambele sunt aduse la litere mici și fără diacritice și curățate de spații la capete („Cluj-Napoca” pleacă din „Cluj”). Dacă orașul fanului sau al autocarului lipsește, nu se oferă. Un fan din Brașov (fără autocar din Brașov) nu primește autocar.

**REC-12.** **Alegerea articolului dintr-un gol.** Dintre articolele eligibile ale unui gol se alege cel cu **prețul total pentru grup cel mai mic** (preț unitar înmulțit cu unitățile; un preț lipsă înseamnă „cel mai scump”). La egalitate rămâne ordinea candidaților (beneficiile în ordinea din magazie, cazarea în ordinea din 4.2: Camping Pass înaintea Pre-Pitched Tent). Un gol fără articol eligibil nu produce ofertă.

**REC-13.** **Upgrade-ul.** Biletele cu cel puțin un upgrade disponibil, din **cea mai mare comandă a grupului**, sunt „biletele de urcat”. Opțiunile lor de upgrade se sortează după preț crescător; se alege prima opțiune al cărei produs țintă are **stoc cel puțin egal cu numărul biletelor de urcat**. Dacă nu există, nu se oferă upgrade. Oferta are: cheia articolului „upgrade:<mapping țintă>”, titlul „Upgrade la <numele produsului țintă>”, `benefit_id` și `sku` nule, prețul unitar = prețul de upgrade (diferența de preț mărită cu taxa de upgrade, din bilet), cantitatea = numărul biletelor de urcat (poate fi mai mică decât grupul).

**REC-14.** **Ordinea finală și limita.** Ofertele (cel mult una pe gol) se ordonează după **pondere descrescător**, apoi după **total pentru grup crescător** (preț unitar înmulțit cu cantitatea); la egalitate rămâne ordinea golurilor din REC-01. Se păstrează **cel mult trei**. Datele de test: la ponderi egale, Matei primește upgrade, fast lane, transport; cu ponderea 5 pe `cazare`, cazarea trece pe primul loc și lista rămâne de trei.

**REC-15.** **Oferta se stochează și se numără o singură dată.** La fiecare calcul oferta se scrie în magazie sub id-ul ei. Dacă există deja una cu același id și starea ei nu este „shown” (acceptată sau refuzată), se întoarce cea stocată, nemodificată. Dacă există una „shown”, se reînnoiește (motiv, cantitate, preț) păstrând `created_at`. `offer.shown` se scrie în jurnal **numai la prima stocare** a unei oferte, indiferent de câte ori se afișează pagina. Pe pagina biletului, ofertele arătate pentru prima dată se salvează după răspuns.

**REC-16.** **Motivul vine numai din fapte.** Motivul este o propoziție construită din: orașul fanului (dacă se știe), mărimea grupului, titlul articolului, locurile rămase (dacă se pot spune) și, la upgrade, ținta și prețul pe bilet. Formele exacte sunt la 5.3. Nu apare niciun alt număr, oraș sau nume.

**REC-17.** **Locurile rămase.** „Mai sunt N locuri” se spune doar când stocul este „real” sau „exemplu”. Pentru stocul **sintetic** din catalog (placeholder) numărul nu se spune niciodată (nici „locuri”, nici cifra) și motivul se construiește fără el; articolul se poate totuși oferi dacă stocul acoperă grupul.

**REC-18.** **Rescrierea cu model.** Când există un scriitor (Claude), motivul-șablon îi este dat împreună cu faptele; textul rescris **înlocuiește** șablonul numai dacă: nu este gol după tăierea spațiilor, **fiecare șir de cifre** din el apare și în fapte, și **numărul de liniuțe lungi sau medii** (U+2014, U+2013) din el nu depășește numărul din fapte (un nume de catalog își poate avea liniuța, altceva nu). Altfel, sau dacă scriitorul aruncă o eroare sau întoarce gol, rămâne șablonul. Pentru cititorul de engleză se folosește mereu șablonul (nu se cheamă modelul), iar textul trece prin dicționar la afișare.

**REC-19.** **Acceptarea.** Doar o ofertă în starea „shown” se poate accepta (altfel erorile din 5.4). Efectul depinde de ofertă: cu `sku` se creează un coș nou în magazia stand-in cu produsul și cantitatea grupului și e-mailul fanului ca e-mail de oaspete, iar rezultatul poartă id-ul coșului; fără `sku` dar cu `benefit_id`, beneficiul este rezervat pe loc (stocul lui scade cu cantitatea); un upgrade (fără ambele) este doar marcat acceptat. Oferta devine „accepted” cu `decided_at`. Golul se închide (REC-04).

**REC-20.** **Refuzul.** Doar o ofertă „shown” se poate refuza; devine „declined” cu `decided_at`; nu atinge stocul; articolul nu se mai oferă acelui fan (REC-10).

**REC-21.** **Prioritățile se validează toate sau niciuna.** Fiecare rând trebuie să aibă: un gol existent, fiecare gol cel mult o dată în trimitere, ponderea număr întreg între 0 și 100, nota text de cel mult 200 de caractere (măsurată înainte de a tăia spațiile), starea adevărat/fals. Dacă un rând e greșit, nu se schimbă nimic și nu se scrie nimic în jurnal. Dacă toate sunt bune, se schimbă doar rândurile trimise (cele netrimise rămân), notele se taie la margini și se scrie `priorities.changed`.

**REC-22.** **Statistica vine din jurnal.** Numărătoarea pe gol (arătate, acceptate, refuzate) se calculează din evenimentele `offer.shown`, `offer.accepted`, `offer.declined` cu momentul **cel puțin** egal cu începutul cerut; fiecare gol are mereu un rând, cu zerouri când nu s-a întâmplat nimic. Pagina de consolă numără de la începutul timpurilor.

**REC-23.** **Stocul care nu se vinde.** Sunt articolele candidate (REC-08) cu stoc **mai mare ca zero** și **nicio ofertă acceptată** pentru același gol, același beneficiu și același sku. Pentru fiecare, „fani cu golul” = numărul fanilor care au bilet, nu au umplut golul (REC-04) și, la autocar, locuiesc în orașul lui (REC-11). Riscul fanului nu contează la această numărătoare.

**REC-24.** **Exemplele sunt marcate.** Un articol din beneficii cu semnul `example` primește pe card insigna „Exemplu” / „Example” și textul „Stoc și preț de exemplu, nu sunt oferite de organizatori.”; în tabelul de stoc, stocul este etichetat „stoc de exemplu”. Cazarea (produse reale) nu are aceste semne.

**REC-25.** **Semănarea este idempotentă** (4.2): adaugă doar beneficiile lipsă și nu scrie în jurnal.

**Suport**

**REC-26.** **Treisprezece intenții.** Intențiile sunt exact: `checkin_deadline`, `checkin_fee`, `personalize_deadline`, `refund`, `lost_ticket`, `upgrade`, `installments`, `wristband_balance`, `event_cancelled`, `transfer`, `age`, `no_reply`, `other` (etichete la 5.10).

**REC-27.** **Clasificatorul pe cuvinte-cheie.** Se aplică 5.8: textul întrebării se normalizează (litere mici, fără diacritice, spații unice), apoi **prima** regulă din listă care se potrivește câștigă; ordinea este prioritatea; fără potrivire, `other`. Nu folosește rețeaua și înțelege română și engleză.

**REC-28.** **Clasificatorul cu model.** Când există cheie (și comutatorul „Fără model” e oprit), se cere modelului o singură intenție din cele 13; orice eroare, răspuns care nu e JSON sau intenție necunoscută cade **pe cuvintele-cheie**. Un clasificator care aruncă o eroare dă `other`, nu o excepție. O întrebare nu se pierde niciodată.

**REC-29.** **Întrebarea valabilă.** Se verifică, în ordine: biletul există (altfel eroarea „Nu am găsit biletul cu acest cod.”), întrebarea tăiată la margini nu e goală („Scrie o întrebare.”), întrebarea nu are mai mult de **500 de caractere** („Întrebarea poate avea cel mult 500 de caractere.”). O întrebare nevalidă nu scrie nimic (nici jurnal, nici caz).

**REC-30.** **Răspunsul se calculează, nu se scrie.** Valorile vin din: biletul (termene, taxă, descărcare, upgrade-uri, brățară, numele evenimentului), comanda (numărul), planul de rate al comenzii, tranzacțiile brățării și **regulile confirmate valabile în ziua momentului curent**, limitate la cele care se aplică produsului biletului (o regulă fără listă de produse se aplică tuturor; una cu listă se aplică doar dacă lista conține produsul biletului). Clasificatorul alege doar intenția; scriitorul poate doar rescrie. Niciunul nu pune o valoare (REC-46).

**REC-31.** **Poarta de contradicție.** Dacă, pentru cheile unei intenții, două sau mai multe reguli active au **valori diferite**, aplicația nu alege: textul spune că documentele oficiale nu spun același lucru și arată **toate** regulile cheii în contradicție (fiecare cu documentul și propoziția ei), motivul escaladării este `conflict`, se deschide un caz. Faptele calculate din bilet și regulile celorlalte chei nu se arată în acest caz. Scriitorul cu model nu se folosește deloc.

**REC-32.** **Intenții doar din regulă.** `refund` și `age` se pot răspunde doar dintr-o regulă. Fără nicio regulă activă pentru cheile lor, textul este „Nu am o regulă confirmată despre <subiect>.” urmat de „Nu pot răspunde la asta doar din bilet și din reguli.”, motivul este `no_rule`, se deschide un caz, iar faptele sunt goale.

**REC-33.** **Intenții de om.** `event_cancelled`, `transfer`, `no_reply` și `other` merg la un om dacă nicio regulă activă nu le acoperă: motivul este `needs_human`, se deschide un caz, iar cazul păstrează faptele calculate (de exemplu numele evenimentului). Dacă există o regulă confirmată pe cheia lor (`event.cancelled`, `transfer`), se răspunde normal, fără caz.

**REC-34.** **Alte situații de om.** `wristband_balance` fără brățară asociată biletului sau fără tranzacții pentru serialul ei, și `lost_ticket` când biletul nu se poate descărca, au motivul `needs_human` și deschid un caz. Altfel răspund din date, fără caz.

**REC-35.** **Un caz pe aceeași întrebare.** Un caz nou se deschide doar dacă nu există deja unul **deschis** cu același cod de bilet, aceeași intenție și aceeași întrebare (potrivire exactă a textului tăiat la margini); altfel se reia cel existent (dublu clic, reîncercare). Repetarea scrie totuși `support.asked` și `support.answered`, dar nu `support.escalated`.

**REC-36.** **Scriitorul nu poate adăuga numere.** Textul rescris înlocuiește șablonul numai dacă nu e gol și **fiecare șir de cifre** din el apare în fapte (în eticheta, valoarea, numele documentului, propoziția sau nota unui fapt; sau în numele câmpului biletului). Altfel, sau la eroare ori text gol, rămâne șablonul. Verificarea nu numără liniuțele (spre deosebire de oferte); instrucțiunea către model cere totuși să nu le folosească.

**REC-37.** **Limba răspunsului.** Răspunsul și faptele se dau în limba de ecran. Cazul păstrează faptele în română. În engleză se traduc: introducerea, numele subiectului, etichetele și valorile cunoscute ale faptelor, datele („12 June 2027”) și sumele („70.85 RON”); propoziția dintr-o regulă și numele documentului rămân cele ale organizatorilor, în română, citate ca atare.

**REC-38.** **Limita de întrebări.** O sesiune poate pune **10 întrebări în 10 minute pe un bilet**. A 11-a primește „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.”, fără nicio scriere. Același contor se aplică și operației `scena_ask` (modulul [02](02-magazie-date.md), DAT-68).

**REC-39.** **Nota „fără model”.** Dacă răspunsul a fost calculat fără model pentru că modelul a fost oprit, a întârziat, a fost aglomerat sau a eșuat, cardul arată o notă (6.1). Dacă pur și simplu nu există cheie și comutatorul nu e pornit, nu se spune nimic.

**REC-40.** **Jurnalul.** Fiecare întrebare valabilă scrie `support.asked` și `support.answered`; un caz nou scrie și `support.escalated` între ele (4.4).

**REC-41.** **Închiderea cazului.** „Închide cazul” pune starea „closed” și `closed_at`; scrie `support.case_closed` cu actorul „organizator:demo” (pe pagină) sau „jurist:demo” (prin GraphQL). Închiderea unui caz deja închis nu schimbă nimic și nu scrie nimic. Un caz necunoscut dă eroarea `CASE_NOT_FOUND` cu mesajul „Cazul <id> nu există.”.

**REC-42.** **Numărătoarea pe intenție.** Se numără evenimentele `support.answered` cu momentul cel puțin egal cu începutul cerut, pe intenție, cele mai frecvente primele; la egalitate, în ordine alfabetică după numele intenției.

**REC-43.** **Ordinea cazurilor.** Cazurile deschise se listează în ordinea creării (cel mai vechi primul); lista tuturor cazurilor, la fel.

**REC-44.** **Pagina liniștită.** Când nu există niciun caz deschis, niciun anunț trimis și nicio întrebare azi, `/consola/suport` arată starea goală din 3.2, nu panourile.

**REC-45.** **Textele șabloanelor fără liniuțe lungi.** Șabloanele de răspuns și de motiv nu conțin U+2014 sau U+2013 în afara numelor din catalog și a propozițiilor citate din documente.

**REC-46.** **Valorile nu vin de la model.** Niciun preț, nicio dată, nicio sumă, niciun termen și niciun număr de locuri nu este pus de un model. Un text de la model care adaugă un număr se respinge.

### 5.2 Cum se calculează ofertele unui fan, pas cu pas

Intrare: fanul (id sau e-mail) și momentul curent. Ieșire: 0 la 3 oferte, scrise în magazie (REC-15).

1. Fanul nu se găsește: lista goală.
2. Scorul de risc este 60 sau mai mare: lista goală (REC-02).
3. Se calculează grupul (REC-03). Grup 0 (nicio comandă cunoscută cu bilete): lista goală.
4. Se calculează golurile fanului (REC-04); lista goală dacă nu are bilete.
5. Pentru fiecare gol, în ordinea REC-01:
   1. golul este oprit (REC-05): se sare;
   2. golul are regulă care îl guvernează și aceasta e în contradicție azi (REC-07): se sare;
   3. se alcătuiește mulțimea articolelor (REC-08 sau REC-13 pentru upgrade), fiecare cu unitățile ei;
   4. se scot cele refuzate de fan (REC-10), cele fără stoc suficient (REC-09) și, la transport, cele din alt oraș (REC-11);
   5. se alege cel mai ieftin pentru grup (REC-12); dacă nu a rămas niciunul, se sare;
   6. se construiește oferta: id-ul, golul, beneficiul sau sku-ul, titlul, unitățile, prețul unitar, motivul-șablon (5.3), starea „shown”, `created_at` = al ofertei existente sau momentul curent, `decided_at` nul.
6. Se ordonează și se taie la trei (REC-14).
7. Dacă există scriitor, motivul fiecărei oferte se rescrie (REC-18). Cu model, rescrierile se așteaptă **fără ținerea magaziei**: candidații se calculează într-un job scurt, scriitorul se așteaptă între joburi, ofertele se stochează într-un al doilea job scurt (un job reluat după un conflict de versiune nu mai cheamă modelul).
8. Fiecare ofertă se stochează (REC-15) și se întoarce.

### 5.3 Textul motivului

**Începutul** (`<lead>`), din oraș și grup:

| Oraș cunoscut | Grup | Începutul |
|---|---|---|
| da | 1 | „Vii din <oraș>” |
| da | mai mare ca 1 | „Vii din <oraș> cu încă <prieteni>” |
| nu | 1 | „Ai un bilet” |
| nu | mai mare ca 1 | „Ai bilete pentru <grup> persoane” |

`<prieteni>` este numărul de însoțitori (grup minus 1): „un prieten”, „doi prieteni”, „trei prieteni”, „patru prieteni”, „cinci prieteni”, „șase prieteni”, „șapte prieteni”, „opt prieteni”, „nouă prieteni”, „zece prieteni” (1 la 10); de la 11 la 19 „<n> prieteni” (de exemplu „12 prieteni”); de la 20 în sus „<n> de prieteni” (de exemplu „25 de prieteni”).

**Locurile** (`<locuri>`): pentru N egal cu 1 „mai e 1 loc”; pentru N de la 2 la 19 „mai sunt <N> locuri”; de la 20 în sus „mai sunt <N> de locuri”.

**Propoziția** pe gol (se termină cu punct):

| Gol | Cu locuri rămase | Fără locuri rămase |
|---|---|---|
| `transport` | „<lead>: <locuri> în autocar.” | „<lead>: iată un autocar din orașul tău.” |
| `cazare` | „<lead> și nu ai încă un loc de dormit: <titlu>, <locuri>.” | „<lead> și nu ai încă un loc de dormit: <titlu>.” |
| `fast_lane` | „<lead>: <intri sau intrați> mai repede cu fast lane, <locuri>.” | „<lead>: <intri sau intrați> mai repede cu fast lane.” |
| `upgrade` | nu are locuri | „<lead>: biletul poate urca la <ținta>, cu <preț> în plus pe bilet.” |

„intri” la grup 1, „intrați” la grup mai mare. La upgrade, `<ținta>` este titlul fără prefixul „Upgrade la ”, iar `<preț>` este prețul pe bilet în forma „70,85 RON” (virgulă; fără zecimale când suma e întreagă: „75 RON”).

**Faptele date scriitorului:** titlul, grupul, grupul minus 1 (doar la grup mai mare ca 1), orașul (dacă se știe), locurile rămase (dacă se spun), ținta upgrade-ului și prețul ei (la upgrade).

**Engleza** (la afișare, prin dicționar, doar pentru formele de mai sus): „You come from <city> with <friends>” („a friend”, „two friends”, ... „ten friends”, „<n> friends”), „You come from <city>”, „You have tickets for <n> people”, „You have a ticket”; „<places> on the coach” cu „1 place left” / „<N> places left”; „here is a coach from your city”; cazare: „<lead> and do not have a place to sleep yet: <title>, <places>.”; fast lane: „<lead>: you get in faster with fast lane” (cu „you all get in faster” la grup), cu „, <places>”; upgrade: „<lead>: the ticket can go up to <target>, for 70.85 RON more per ticket.”; titluri: „Coach from <city>”, „Upgrade to <target>”. Un text necunoscut dicționarului rămâne neschimbat.

### 5.4 Acceptarea și refuzul unei oferte, pas cu pas

Acceptarea (acțiunea „Adaugă”, operația `scena_acceptOffer`):

1. Oferta nu există: eroarea `OFFER_NOT_FOUND`, „Oferta nu există.”.
2. Starea nu este „shown”: `OFFER_DECIDED`, „Ai răspuns deja la această ofertă.” (acceptarea a doua nu scade stocul a doua oară).
3. Cu `sku`: se creează un coș, se adaugă produsul cu cantitatea ofertei; dacă adăugarea eșuează (de exemplu stoc insuficient: „Stoc insuficient pentru <produs>.”), coșul **se șterge** (nu rămâne un coș orfan), nimic nu se schimbă și se întoarce eroarea coșului; la succes se pune e-mailul fanului în coș.
4. Fără `sku`, cu `benefit_id`: beneficiul lipsește (`BENEFIT_NOT_FOUND`, „Articolul din ofertă nu mai există.”); stocul e mai mic ca cantitatea (`OUT_OF_STOCK`, „Nu mai sunt destule locuri pentru <nume>.”, nimic schimbat, oferta rămâne „shown”); altfel stocul scade cu cantitatea.
5. Fără ambele (upgrade): nu se rezervă nimic.
6. Oferta devine „accepted”, `decided_at` = momentul curent; se scrie `offer.accepted` (cu id-ul coșului sau nul).
7. Pe ecran: dacă există coș, cookie-ul coșului se pune (HTTP only, `SameSite` lax, `/`, 7 zile) și se redirecționează la `/cos`; altfel se reîncarcă.

Refuzul (acțiunea „Nu, mulțumesc”, operația `scena_declineOffer`): aceleași erorile 1 și 2; oferta devine „declined”; se scrie `offer.declined`; stocul nu se atinge.

Răspunsul GraphQL al ofertei are prețurile în lei ca număr zecimal (`unit_price`, `group_price` = preț unitar înmulțit cu cantitatea; nule când prețul lipsește).

### 5.5 Prioritățile: salvarea, pas cu pas

Acțiunea „Salvează prioritățile” citește pentru fiecare dintre cele 4 goluri trei câmpuri: `active_<gol>` (activ doar dacă valoarea este „on”, adică caseta e bifată; o casetă nebifată nu se trimite), `weight_<gol>` (text transformat în număr; dacă textul tăiat la margini e gol sau lipsește, ponderea devine „nu e număr” și va fi respinsă; un text care nu e număr dă la fel) și `note_<gol>` (text, gol dacă lipsește). Apoi se aplică REC-21. Erori (cod `BAD_PRIORITY`, primul rând greșit în ordinea câmpurilor): „Golul „<nume>” nu există.”; „Fiecare gol poate apărea o singură dată.”; „Ponderea trebuie să fie un număr întreg de la 0 la 100.”; „Nota poate avea cel mult 200 de caractere.” (în engleză „The note can have at most 200 characters.”); „Starea trebuie să fie activ sau oprit.”. La succes: se reîncarcă `/consola/recomandari` și restul aplicației (pagina biletului folosește noile ponderi) și mesajul verde „Prioritățile săptămânii sunt salvate.”. Operația GraphQL `scena_setPriorities` primește doar rândurile de schimbat (ponderea ca număr zecimal; una neîntreagă este respinsă).

### 5.6 Cum se numără statistica și stocul nevândut

Statistica (`/consola/recomandari`, `scena_offerStats`): se parcurge jurnalul; un eveniment `offer.shown`, `offer.accepted` sau `offer.declined` cu momentul mai mic decât începutul cerut se sare; celelalte cresc contorul golului din `data.gap`. Operația `scena_offerStats` primește începutul ca moment ISO; fără el sau cu o valoare care nu e dată, începutul este 00:00 UTC al zilei curente.

Stocul nevândut: REC-23. Se calculează, pentru fiecare fan din magazie, golurile lui; apoi, pentru fiecare articol cu stoc, câți fani au golul (la autocar și orașul).

### 5.7 Întrebarea la asistent, pas cu pas

Acțiunea „Întreabă” (de pe card, `askAction`) și operația `scena_ask` urmează același drum:

1. Limita (REC-38), doar pe card și în operația GraphQL: depășită, se întoarce eroarea fără nimic altceva.
2. Verificările din REC-29, într-un job scurt al magaziei.
3. Clasificarea (REC-27 sau REC-28), **fără magazia ținută**; o eroare dă `other`.
4. Se calculează schița: pentru cheile intenției (5.9), contradicțiile active (REC-31), altfel faptele calculate urmate de faptele din reguli (REC-30), apoi decizia de escaladare (REC-32 până la REC-34), apoi textul (5.11).
5. Dacă există scriitor și motivul nu este `conflict`, se cere rescrierea **fără magazia ținută** (REC-36).
6. Într-un al doilea job: se scrie `support.asked`; dacă schița cere un om, se caută sau se creează cazul (REC-35, cu `support.escalated` doar la cazul nou); se scrie `support.answered`; se întoarce răspunsul (4.1).
7. Pe card, după răspuns, pagina `/consola/suport` se reîncarcă; dacă modelul a lipsit sau a eșuat, nota din 6.1 se pune pe răspuns.
8. Dacă biletul dispare între joburi, se întoarce din nou „Nu am găsit biletul cu acest cod.”.

### 5.8 Clasificatorul pe cuvinte-cheie, în ordine

Textul se normalizează (litere mici, fără diacritice, spațiile multiple devin unul, tăiat la margini). **Prima** categorie din listă ale cărei cuvinte apar **oriunde** în text (potrivire de subșir, dacă nu se spune altfel) câștigă. Apostroful și cratima din formele „nu mi-a”, „didn't” sunt opționale. Ordinea:

1. `no_reply`: „am scris”; „scris pe mail” sau „scris pe e-mail” sau „scris pe email”; „nu mi-a răspuns”; „niciun răspuns”; „nu am primit răspuns” sau „nu am primit niciun răspuns”; „fără răspuns”; „așteptat răspuns”; „no reply”; „no response”; „didn't get/receive” urmat de „a/any” opțional și „reply/response”; „no answer” (toate fără diacritice).
2. `event_cancelled`: „anulat”, „anulare”, „anuleaza”, „anuleze”, „cancel”, „se amana”, „amanat”, „postponed”.
3. `lost_ticket`: „pierdut”; „nu găsesc” sau „nu îl găsesc” sau „nu mai găsesc” sau „nu îl mai găsesc”; „nu am primit biletul” (și „nu l-am primit biletul”); „nu a venit biletul”; „lost ticket” sau „lost my ticket”; „can't find ticket” sau „can't find my ticket”; „biletul nu a ajuns”; „descarc” (începutul de cuvânt „descarcă”, „descărcare”).
4. `transfer`: „transfer”, „altcuiva”, „alta persoana”, „cedez”, „ceda ” (cu spațiu după), „redirectionez”, „schimb biletul”, „schimb titularul”, „give it to”, „give my ticket to”, „someone else”.
5. `upgrade`: „upgrade”, „mareste biletul”, „mareste categoria”, „categorie superioara”, „bilet bun” sau „bilet mai bun”, „vip”.
6. `checkin_fee`: textul conține „checkin” sau „check-in” **și** unul din „taxa”, „cost”, „pret”, „cat ” (cu spațiu după), „plat”, „fee”, „price”, în orice ordine. (O scriere „check in” cu spațiu nu intră aici.)
7. `checkin_deadline`: „check-in”, „checkin” sau „check in”.
8. `personalize_deadline`: „personaliz”; „numele de pe bilet”; „schimb numele”; „schimb datele”; „name on ticket” sau „name on the ticket”; „personalise” sau „personalize”.
9. `wristband_balance`: „bratar”, „sold ” (cu spațiu după), „soldul”, „wristband”, „balance”, „cashless”.
10. `installments`: cuvintele întregi „rate”, „rata”, „ratei”, „ratelor”; „in rate”; „installment”; „instalment”.
11. `refund`: „ramburs”, „refund”, „banii inapoi”, „returnez”, „inapoi banii”, „money back”, „retur”.
12. `age`: „varst”; cuvintele întregi „ani”, „age”; „minor”, „copil”, „age limit”, „how old”.
13. altfel: `other`.

Exemple fixate de teste (primele șapte sunt FAQ-ul public al organizatorilor): cele 7 întrebări rapide din 3.4 dau în ordine `lost_ticket`, `no_reply`, `event_cancelled`, `refund`, `upgrade`, `transfer`, `age`; „Până când pot face check-in?” dă `checkin_deadline`; „Cât costă taxa de check-in?” dă `checkin_fee`; „Până când îmi pot personaliza biletul?” dă `personalize_deadline`; „Câte rate mai am de plătit?” dă `installments`; „Care este soldul brățării mele?” dă `wristband_balance`; „Vreau să știu ce meniu e la bar” dă `other`; „How do I get my money back?” dă `refund`; „I lost my ticket” dă `lost_ticket`; „What is the age limit?” dă `age`; „CARE ESTE LIMITA DE VARSTA?” dă `age`; „Ce se intampla daca evenimentul e anulat” dă `event_cancelled`. Normalizarea lui „Brățară ȘȚâî” dă „bratara stai”.

Modelul ca clasificator: se trimite întrebarea, cu instrucțiunea din 6.1, și se cere răspuns JSON cu o singură cheie `intent`; se acceptă și un răspuns înconjurat de un bloc de cod marcat; orice altceva cade pe cuvintele-cheie.

### 5.9 Faptele fiecărei intenții

Faptele calculate se pun **înaintea** faptelor din reguli. Toate valorile calculate din bilet au sursa `{ticket_field: <câmpul>}`. Sumele se scriu în lei („75 RON”, „75,50 RON”), datele ISO cu litere la afișare („12 iunie 2027”).

| Intenție | Reguli citite (chei) | Fapte calculate (etichetă: valoare, câmp) |
|---|---|---|
| `checkin_deadline` | niciuna | „Termenul de check-in”: termenul din bilet (câmpul `checkin_deadline`) sau „nu este stabilit pe biletul tău”; „Check-in”: „făcut” sau „nefăcut” (`checkin_done`) |
| `checkin_fee` | `checkin.fee` | „Taxa de check-in”: taxa biletului (`checkin_fee_amount`) |
| `personalize_deadline` | `personalize.deadline` | „Termenul de personalizare”: termenul din bilet sau „nu este stabilit pe biletul tău” (`personalize_deadline`) |
| `refund` | `refund.deadline`, `refund.fee` | niciunul |
| `lost_ticket` | niciuna | „Descărcare”: „biletul se poate descărca din această pagină” sau „biletul nu se poate descărca” (`can_download`); „Comanda”: numărul comenzii (`order_increment_id`) |
| `upgrade` | niciuna | fără upgrade-uri: „Upgrade disponibil”: „niciunul pentru acest bilet”; altfel, câte un fapt pe upgrade: „Upgrade la <nume produs>”: prețul de upgrade (`available_upgrades`) |
| `installments` | niciuna | comanda fără plan: „Plata în rate”: „comanda nu este plătită în rate” (`order_increment_id`); cu plan: „Rate plătite”: „<plătite> din <total>”; „Totalul comenzii”: suma planului; apoi, dacă există o rată neplătită, „Următoarea rată” (sau „Rata restantă” dacă e restantă): „<sumă>, scadentă pe <data cu litere>”; altfel „Rate rămase”: „niciuna, planul este plătit integral” (toate cu sursa `installment_plan`) |
| `wristband_balance` | `wristband.deadline` | cu brățară și tranzacții: „Soldul brățării (date de test)”: soldul (`wristband_serial`); altfel „Brățara”: „nu este asociată acestui bilet” |
| `event_cancelled` | `event.cancelled` | „Evenimentul biletului tău”: numele produsului biletului (`name`) |
| `transfer` | `transfer` | „Numele de pe bilet se schimbă până la”: termenul de personalizare, sau „Numele de pe bilet”: „termenul nu este stabilit” (`personalize_deadline`) |
| `age` | `age` | niciunul |
| `no_reply`, `other` | niciuna | niciunul |

Faptele din reguli: eticheta este cea din tabelul următor (cheia necunoscută rămâne cu numele cheii), valoarea este valoarea regulii, sursa este `{document, sentence, note?}` unde `sentence` este propoziția regulii; `note` apare doar dacă un organizator a schimbat valoarea față de cea extrasă și are forma „valoare schimbată de organizator din <veche> în <nouă>”.

| Cheie | Eticheta faptului |
|---|---|
| `checkin.fee` | „Taxa de check-in conform regulamentului” |
| `personalize.deadline` | „Termenul de personalizare conform regulamentului” |
| `refund.deadline` | „Termenul de rambursare” |
| `refund.fee` | „Taxa de rambursare” |
| `wristband.deadline` | „Termenul de returnare a soldului brățării” |
| `event.cancelled` | „Anularea unui eveniment” |
| `transfer` | „Transferul biletului” |
| `age` | „Vârsta minimă de acces” |

### 5.10 Etichetele și introducerile pe intenție

| Intenție | Eticheta pe pagina Suport RO | EN | Subiectul în „Nu am o regulă confirmată despre …” RO | EN |
|---|---|---|---|---|
| `checkin_deadline` | „Termenul de check-in” | „Check-in deadline” | termenul de check-in | the check-in deadline |
| `checkin_fee` | „Taxa de check-in” | „Check-in fee” | taxa de check-in | the check-in fee |
| `personalize_deadline` | „Termenul de personalizare” | „Personalisation deadline” | termenul de personalizare | the personalisation deadline |
| `refund` | „Rambursarea” | „Refund” | rambursarea | refunds |
| `lost_ticket` | „Biletul pierdut” | „Lost ticket” | biletul pierdut | a lost ticket |
| `upgrade` | „Upgrade-ul” | „Upgrade” | upgrade-ul | the upgrade |
| `installments` | „Plata în rate” | „Paying in instalments” | plata în rate | the instalment payment |
| `wristband_balance` | „Soldul brățării” | „Wristband balance” | soldul brățării | the wristband balance |
| `event_cancelled` | „Anularea unui eveniment” | „A cancelled event” | anularea unui eveniment | a cancelled event |
| `transfer` | „Transferul biletului” | „Ticket transfer” | transferul biletului | transferring the ticket |
| `age` | „Limita de vârstă” | „Age limit” | limita de vârstă | the age limit |
| `no_reply` | „Un răspuns care întârzie” | „A reply that is late” | un răspuns care întârzie | a reply that is late |
| `other` | „Întrebarea ta” | „Your question” | întrebarea ta | your question |

**Introducerea răspunsului** (prima propoziție a textului):

| Intenție | RO | EN |
|---|---|---|
| `checkin_deadline` | „Iată ce știm despre check-in pentru biletul tău.” | „Here is what we know about the check-in for your ticket.” |
| `checkin_fee` | „Iată ce știm despre taxa de check-in.” | „Here is what we know about the check-in fee.” |
| `personalize_deadline` | „Iată ce știm despre personalizarea biletului.” | „Here is what we know about personalising your ticket.” |
| `refund` | „Iată ce spune regulamentul despre rambursare.” | „Here is what the rules say about refunds.” |
| `lost_ticket` | „Biletul nu se pierde: îl poți descărca din nou chiar de aici.” | „A ticket is never lost: you can download it again right from here.” |
| `upgrade` | „Iată ce upgrade-uri are biletul tău.” | „Here are the upgrades your ticket has.” |
| `installments` | „Iată starea plății în rate.” | „Here is the state of the instalment payment.” |
| `wristband_balance` | „Iată ce știm despre brățara ta.” | „Here is what we know about your wristband.” |
| `event_cancelled` | „Anularea unui eveniment nu e acoperită de o regulă confirmată.” | „A cancelled event is not covered by a confirmed rule.” |
| `transfer` | „Transferul biletului nu e acoperit de o regulă confirmată.” | „Transferring a ticket is not covered by a confirmed rule.” |
| `age` | „Iată ce spune regulamentul despre vârstă.” | „Here is what the rules say about age.” |
| `no_reply` | „Ne pare rău că răspunsul întârzie.” | „We are sorry the reply is late.” |
| `other` | „Nu pot răspunde la asta doar din bilet și din reguli.” | „I cannot answer this from the ticket and the rules alone.” |

### 5.11 Textul răspunsului și traducerea lui

**Textul unui răspuns obișnuit** = introducerea intenției, apoi fiecare fapt ca o propoziție, separate prin câte un spațiu. Un fapt se scrie: „<etichetă>: <valoare> <sursa>.” cu valoarea cu dată cu litere dacă are forma an-lună-zi, iar sursa: pentru un fapt din bilet „(din biletul tău)” (EN „(from your ticket)”); pentru un fapt dintr-o regulă „(sursa: <document>, „<propoziția>”)” cu, dacă există notă, „, <nota>” înaintea parantezei de închidere (EN „(source: <document>, in the original: "<sentence>"” cu „, <note>” și paranteza de închidere). Exemple: „Termenul de check-in: 7 iunie 2027 (din biletul tău).”; „Termenul de rambursare: 14 zile (sursa: Regulamentul Festivalului Marea Albastră 2027, „Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.”).”

**Textul „fără regulă”** (REC-32): „Nu am o regulă confirmată despre <subiect>. Nu pot răspunde la asta doar din bilet și din reguli.” (EN „I have no confirmed rule about <topic>. I cannot answer this from the ticket and the rules alone.”). Subiectul este cel din 5.10. Observație: pentru `refund` rezultă „Nu am o regulă confirmată despre rambursarea.”; textul se păstrează așa.

**Textul de contradicție** (REC-31): „Documentele oficiale nu spun același lucru despre <subiect>, așa că nu aleg eu între ele.” urmat de faptele regulilor în contradicție, în ordinea în care regulile au fost adăugate în magazie (EN „The official documents do not say the same thing about <topic>, so I am not choosing between them.”). Pentru întrebarea de rambursare cu datele de pornire textul conține „14 zile”, „30 zile” și „nu aleg eu”.

**Mesajul de după trimiterea la un om** (afișat de ecran, nu parte din text): „Am trimis întrebarea ta unui coleg, cu tot contextul.” / „We have sent your question to a colleague, with all the context.”

**Traducerea în engleză a faptelor.** Etichetele cunoscute: „Taxa de check-in conform regulamentului” = „Check-in fee according to the rules”; „Termenul de personalizare conform regulamentului” = „Personalisation deadline according to the rules”; „Termenul de rambursare” = „Refund deadline”; „Taxa de rambursare” = „Refund fee”; „Termenul de returnare a soldului brățării” = „Deadline to return the wristband balance”; „Anularea unui eveniment” = „Cancelling an event”; „Transferul biletului” = „Transferring the ticket”; „Vârsta minimă de acces” = „Minimum age for entry”; „Plata în rate” = „Instalment payment”; „Rate plătite” = „Instalments paid”; „Totalul comenzii” = „Order total”; „Rata restantă” = „Overdue instalment”; „Următoarea rată” = „Next instalment”; „Rate rămase” = „Instalments left”; „Termenul de check-in” = „Check-in deadline”; „Check-in” = „Check-in”; „Taxa de check-in” = „Check-in fee”; „Termenul de personalizare” = „Personalisation deadline”; „Descărcare” = „Download”; „Comanda” = „Order”; „Upgrade disponibil” = „Upgrade available”; „Brățara” = „Wristband”; „Soldul brățării (date de test)” = „Wristband balance (test data)”; „Evenimentul biletului tău” = „The event of your ticket”; „Numele de pe bilet se schimbă până la” = „The name on the ticket can be changed until”; „Numele de pe bilet” = „Name on the ticket”; „Upgrade la <nume>” = „Upgrade to <name>”. Valorile cunoscute: „comanda nu este plătită în rate” = „the order is not paid in instalments”; „niciuna, planul este plătit integral” = „none, the plan is paid in full”; „nu este stabilit pe biletul tău” = „not set on your ticket”; „făcut” = „done”; „nefăcut” = „not done”; „biletul se poate descărca din această pagină” = „the ticket can be downloaded from this page”; „biletul nu se poate descărca” = „the ticket cannot be downloaded”; „niciunul pentru acest bilet” = „none for this ticket”; „nu este asociată acestui bilet” = „not linked to this ticket”; „termenul nu este stabilit” = „the deadline is not set”. Transformări pe restul valorilor: „75,50 RON” devine „75.50 RON”; „12 iunie 2027” devine „12 June 2027”; „<a> din <b>” devine „<a> of <b>”; „, scadentă pe ” devine „, due on ”; „<n> zile” devine „<n> days”; „<n> ani” devine „<n> years”. Nota unei reguli „valoare schimbată de organizator din X în Y” devine „value changed by the organiser from X to Y” (cu X și Y traduse la fel). Ce nu se cunoaște rămâne neschimbat.

### 5.12 Cazurile de suport

- Un caz se creează numai la escaladare (REC-31 la REC-34), cu `status` „open”, `reason` (`conflict`, `no_rule`, `needs_human`), faptele schiței, întrebarea, intenția, codul biletului, `created_at`, `closed_at` nul; scrie `support.escalated`.
- Cazul se reia, nu se dublează (REC-35).
- „Închide cazul” (REC-41). Un caz închis nu se redeschide și nu se șterge.
- Numărul de cazuri închise afișat este totalul cazurilor minus cele deschise.
- Semnalele din consola [09](09-consola-semnale-creier.md): un caz deschis este un semnal de gravitate 3 pentru `conflict` și 2 pentru celelalte; un articol cu stoc și nicio ofertă acceptată alimentează semnalul „Stoc fără oferte” (gravitate 1, „<n> articole au stoc și nicio ofertă acceptată”, 9 în datele demo). Anunțurile de program mutat apar ca semnal în [09](09-consola-semnale-creier.md) cu legătură spre `/consola/suport`.

### 5.13 Operațiile GraphQL ale modulului

Toate se numesc cu prefixul `scena_`, nu aruncă erori pentru intrări greșite (răspund cu `user_errors` sau cu liste goale). Accesul este cel din [02](02-magazie-date.md) și [01](01-poarta-roluri-qr.md): organizator și proprietar la toate; clientul doar la `scena_ask` pe biletul lui.

| Operație | Tip | Intrare | Rezultat |
|---|---|---|---|
| `scena_offers` | interogare (cu model: alocarea `write`, 20 pe 10 minute pe sesiune) | `fanId` (text) | lista ofertelor (cel mult 3, stocate și numărate ca arătate prima dată); fan necunoscut: listă goală. Scriitorul este Claude când există cheie, altfel șabloanele |
| `scena_priorities` | interogare | nimic | cele 4 priorități, în ordinea REC-01 |
| `scena_offerStats` | interogare | `since` (moment ISO, opțional) | un rând pe gol: `gap`, `shown`, `accepted`, `declined` |
| `scena_acceptOffer` | mutație | `id` | `{offer, cart_id, user_errors}` (5.4) |
| `scena_declineOffer` | mutație | `id` | `{offer, user_errors}` |
| `scena_setPriorities` | mutație | `priorities`: lista `{gap, weight, note, active}` | `{priorities, user_errors}`; la eroare, prioritățile curente nemodificate |
| `scena_ask` | mutație (cu model: alocarea `ask`, 10 pe 10 minute pe sesiune și pe bilet) | `barcode`, `question` | `{answer {intent, facts, text, escalated, escalation_reason, case_id}, user_errors}`; faptele au `label`, `value`, `source_document`, `source_sentence`, `ticket_field` (cele nefolosite sunt nule) |
| `scena_supportCases` | interogare | `status` (`open` sau `closed`, opțional) | cazurile, în ordinea creării, cu faptele lor |
| `scena_intentCounts` | interogare | `since` (opțional; implicit 00:00 UTC azi) | `{intent, count}`, cele mai frecvente primele |
| `scena_closeCase` | mutație | `id` | `{support_case, user_errors}`; actorul „jurist:demo” |

Acțiunile de server ale ecranelor (nu sunt rute HTTP): salvarea priorităților (`/consola/recomandari`), „Închide cazul” (`/consola/suport`; actorul „organizator:demo”, reîncarcă pagina), „Adaugă” și „Nu, mulțumesc” (cardurile de ofertă), „Întreabă” (pagina biletului).

### 5.14 Parsarea intrărilor

- Întrebarea: tăiată la margini; lungimea se măsoară în caractere după tăiere.
- Ponderea: vezi 5.5.
- Id-ul cazului de închis: textul câmpului ascuns; gol sau necunoscut dă o eroare ignorată pe pagină.
- Orașul fanului și al autocarului: comparate fără diferență de majuscule și fără diacritice (REC-11).
- Momentul `since` din GraphQL: o valoare care nu e dată sau lipsește se înlocuiește cu începutul zilei UTC.

## 6. Integrări și cazuri limită

### 6.1 Integrări

**Claude (Anthropic).** Folosit în trei locuri, fiecare cu clientul propriu (funcționalitățile `classify`, `support`, `offers` din contorul de pe pagina de stare): clasificatorul de intenții (cel mult 100 de jetoane, răspuns structurat JSON), scriitorul de răspunsuri (cel mult 600 de jetoane) și scriitorul de motive (cel mult 300 de jetoane). Variabila de mediu: `ANTHROPIC_API_KEY`; fără ea, sau cu comutatorul „Fără model” (`ai_off`, modulul [02](02-magazie-date.md)) pornit, nu se cheamă nimic și se folosesc cuvintele-cheie și șabloanele. Fiecare cerere are timp-limită de 20 de secunde și cel mult o reîncercare; un răspuns oprit pentru refuz sau pentru lungime se tratează ca gol (rămâne șablonul). Nu se cheamă modelul cât timp magazia este ținută de un job (e o greșeală de construcție, nu un caz normal). Un eșec scrie o singură linie de jurnal tehnic cu clasa erorii, fără mesajul erorii și fără ce s-a trimis. Cu cheie, o întrebare poate face până la două cereri (clasificator și scriitor), iar fiecare afișare a paginii biletului poate face până la 3 cereri (câte una pe ofertă, doar în română); nu există cache (limită cunoscută).

**Instrucțiunile trimise modelului** (text de configurare, în română; copiate ca atare):
- Clasificator: „Clasifici întrebarea unui participant la festival într-o singură intenție, din lista: <cele 13 intenții separate prin virgulă>. Alege "other" dacă nu se potrivește nimic. Răspunde doar cu JSON de forma {"intent":"..."}.”
- Scriitor de răspuns (română): „Rescrii un răspuns de suport pentru un participant la festival, în română, cald și scurt (cel mult patru propoziții). Păstrezi exact valorile, datele și sursele din răspunsul-ciornă. Nu adaugi niciun număr, nicio dată, nicio sumă și nicio regulă care nu apare în ciornă. Nu folosești liniuțe lungi. Răspunzi doar cu textul final.” Mesajul de utilizator: „Întrebarea: <întrebarea>” pe un rând, un rând gol, „Ciorna:” și textul ciornei.
- Scriitor de răspuns (engleză): „You rewrite a support answer for a festival attendee, in English, warm and short (at most four sentences). Keep exactly the values, dates and sources of the draft answer. Quotes from the organisers' documents stay in their original Romanian. Do not add any number, date, amount or rule that is not in the draft. Do not use long dashes. Reply only with the final text.” Mesajul de utilizator: „The question: <întrebarea>”, un rând gol, „The draft:” și ciorna.
- Scriitor de motive: „Rescrii motivul unei oferte pentru un participant la festival, în română, cald, într-o singură propoziție. Păstrezi exact faptele din ciornă. Nu adaugi niciun număr, nicio sumă, niciun loc rămas și niciun oraș care nu apare în fapte. Nu folosești liniuțe lungi. Răspunzi doar cu textul final.” Mesajul de utilizator: „Fapte: <faptele separate prin „ | ”>”, un rând gol, „Ciorna:” și motivul-șablon.

**Notele „fără model”** (arătate pe cardul de răspuns când modelul nu a fost folosit din motivul respectiv; RO / EN):
- timp depășit: „Modelul nu a răspuns la timp, așa că răspunsul vine din reguli, fără model.” / „The model did not answer in time, so this answer comes from the rules, without the model.”
- comutator oprit: „Apelurile către model sunt oprite de organizator, așa că răspunsul vine din reguli, fără model.” / „Model calls are switched off by the organiser, so this answer comes from the rules, without the model.”
- aglomerat: „Modelul e aglomerat acum, așa că răspunsul vine din reguli, fără model.” / „The model is busy right now, so this answer comes from the rules, without the model.”
- altă cauză: „Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.” / „The model could not answer, so this answer comes from the rules, without the model.”

**Limitele de cereri.** `ask`: 10 pe 10 minute pe sesiune și bilet; `write`: 20 pe 10 minute pe sesiune (`scena_offers`). Contoarele sunt în memorie, pe fiecare instanță de server.

**Magazia în timpul modelului.** Modelul se așteaptă mereu **în afara** unui job de magazie (5.2, 5.7), ca un model lent să nu țină magazia.

**Alte surse.** Coșul (module [24](24-magazin-cos-plata.md)), regulile și contradicțiile ([18](18-juridic.md)), anunțurile de program ([19](19-logistica-program.md)), planul de rate ([24](24-magazin-cos-plata.md)), scorul de risc ([23](23-lansare-anti-frauda.md)).

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Fan fără bilet sau necunoscut | `scena_offers` și pagina biletului: nimic; „Îți lipsește” nu se desenează |
| Scor de risc 59 | primește oferte; la 60 sau 95 nu primește niciuna; după ce un om curăță riscul, ofertele revin |
| Două comenzi (4 și 2 bilete) | grupul rămâne 4 |
| Stoc de exemplu 3 pentru grup de 4 | autocarul nu se oferă; la stoc 4 se oferă |
| Stoc de exemplu 0 | nu se oferă; dispare și din „Stoc care nu se vinde” |
| Stoc sintetic 500 la Camping Pass | se oferă (acoperă grupul), motivul nu spune „locuri” și nu conține „500” |
| Glamping 2 persoane cu stoc 1, grup 4 | nu ajunge (ar trebui 2 unități); se oferă glamping 4 persoane, cantitatea 1 |
| Articol refuzat | dispare pentru acel fan; alt articol din același gol se oferă |
| Doar o regulă `age` confirmată | nu e contradicție; cazarea se oferă |
| Două reguli `age` (16 și 18) confirmate și valabile | cazarea nu se oferă; celelalte goluri da; pagina arată „Somnul nu se oferă acum” |
| Reguli `age` ambele expirate (cu `valid_to` în trecut) sau una neconfirmată | nu blochează cazarea |
| Orașul fanului lipsește | nu se oferă autocar; motivele încep cu „Ai un bilet” sau „Ai bilete pentru <n> persoane” |
| Oraș fără autocar (Brașov) | nu se oferă autocar |
| Orașul „Timișoara” pentru un fan | se oferă „Autocar din Timișoara” |
| Scriitor de motive care adaugă „7” sau o liniuță | se păstrează șablonul |
| Scriitor de motive care aruncă o eroare | se păstrează șablonul |
| A doua afișare a paginii biletului | nu scrie al doilea `offer.shown` |
| Acceptare cu stoc scăzut între timp | eroare, nimic schimbat, oferta rămâne „shown” |
| Acceptare cu produs epuizat între timp | eroare, coșul creat se șterge, numărul de coșuri nu crește |
| A doua acceptare | eroare „Ai răspuns deja la această ofertă.”, stocul neschimbat |
| Refuz după acceptare | eroare |
| Prioritate cu pondere 1,5, −1, 101, notă de 201 caractere, gol necunoscut sau gol dublat | eroare, nimic schimbat, nimic în jurnal |
| Salvare doar a unui rând | celelalte rămân |
| Întrebare goală sau de 501 caractere | eroare, nimic scris |
| Cod de bilet necunoscut | eroare `TICKET_NOT_FOUND`, niciun caz, niciun eveniment |
| A 11-a întrebare în 10 minute | eroarea de limită, nimic scris |
| Clasificator care aruncă | intenția `other` |
| Aceeași întrebare pusă de două ori cu caz deschis | un singur caz |
| Regulă neconfirmată sau expirată pe `age` | răspuns `no_rule`, faptele goale |
| Brățară neasociată (biletul Sarei) | `needs_human` |
| Închiderea unui caz de două ori | un singur `support.case_closed` |
| Caz necunoscut la închidere | `CASE_NOT_FOUND` |
| Model oprit prin comutator | răspunsul din șabloane, cu nota „Apelurile către model sunt oprite de organizator …” |
| Valoare de regulă schimbată de organizator | răspunsul spune „valoare schimbată de organizator din X în Y”, propoziția citată rămâne cea din document |

### 6.3 Precizări

Aceste precizări au prioritate față de secțiunile de mai sus când par în contradicție.

1. **Cine hotărăște între fani.** Acceptarea sau refuzul nu verifică în cod că cel care apasă este proprietarul ofertei; protecția este poarta de acces pe `/bilet` și faptul că id-ul ofertei conține id-ul fanului. La reconstrucție, serverul trebuie să verifice în plus că sesiunea care acceptă, refuză sau întreabă este cumpărătorul biletului de care ține oferta; altfel răspunde cu refuzul de acces obișnuit. Aplicația veche nu făcea verificarea; o adăugăm pentru că altfel un fan ar putea hotărî pentru altul.
2. **Textele de eroare ale ofertelor** („Oferta nu există.”, „Ai răspuns deja la această ofertă.”, „Articolul din ofertă nu mai există.”, „Nu mai sunt destule locuri pentru <nume>.”) se arată în română și în ecranul englez (nu au traducere). La fel erorile de prioritate, cu excepția notei din 5.5.
3. **Locul în care se scriu ofertele.** Randarea blocului „Îți lipsește” scrie oferte noi în magazie; scrierea se salvează după răspunsul paginii, nu în timpul lui. Un rol care are doar citire nu poate salva această scriere.
4. **Momentul curent.** Pagina Suport și ofertele folosesc ceasul serverului; testele fixează ceasul la 2026-11-26T12:00:00Z. Numărătoarea „azi” pe pagina Suport începe la 00:00 UTC.
5. **Formatul momentelor din anunțuri.** Anunțurile de program mutat arată lunile cu litere românești („8 iulie, 21:30”) și în pagina engleză (comportamentul codului; a se localiza este opțional și nu schimbă testele).
6. **Textul „Număr de locuri” în stoc sintetic.** Tabelul „Stoc care nu se vinde” arată numărul real din catalog chiar și pentru stoc sintetic (cu insigna „stoc sintetic din catalog, nu inventar real”); doar motivul din ofertă îl ascunde.
7. **Ofertele altui magazin și premiile.** Beneficiile din campania de clipuri (fără valoare) și cele din „Program de test” (cod de magazin `program-test`) nu se oferă niciodată.
8. **Faptele cazului.** Cazul păstrează faptele în română și cu sursa; pagina Suport le traduce doar la afișare (etichetă prin dicționar; valoarea doar ca dată).
9. **Actorii.** Închiderea de pe pagină se scrie cu „organizator:demo”, cea din GraphQL cu „jurist:demo”; ambele sunt valabile.
10. **Cronologia dublurilor.** Întrebări identice pe un caz deschis repetă `support.answered` (se numără ca întrebări în „Întrebări azi”) și nu `support.escalated`.
11. **Cum se citesc regulile „valabile azi”.** Ziua este data UTC a momentului curent; `valid_to` este inclusiv.
12. **Titlul „Îți lipsește” nu are legătură cu golul „cazare”.** Este titlul întregului bloc, care apare doar când există cel puțin o ofertă.

## 7. Criterii de acceptare

Toate testele de mai jos folosesc datele din 4.2 și ceasul 2026-11-26T12:00:00Z, cu cei trei cumpărători demo și beneficiile din recomandări semănate; la grupurile marcate „fără conflictul de vârstă” regulile `age` sunt șterse mai întâi.

### 7.1 Grupul de teste „oferte: ordinea și limita” (fără conflictul de vârstă)

- Dacă Matei (grup 4) cere oferte la ponderi egale, atunci primește exact trei, în ordinea upgrade, fast_lane, transport (cazarea 4 × 408,75 RON iese după preț).
- Dacă organizatorul pune ponderea 5 pe `cazare`, atunci cazarea e prima și lista are tot trei oferte.
- Dacă se opresc `upgrade` și `fast_lane`, atunci Matei primește transport și cazare, în această ordine.
- Dacă fanul e necunoscut sau e „fan:demo” (fără bilet), atunci lista e goală.
- Dacă Ioana cumpără Camping Pass, atunci golul `cazare` nu i se mai oferă.

### 7.2 Grupul de teste „oferte: conflictul din datele de pornire”

- Dacă documentele inventate spun 16 și 18 la `age`, atunci cazarea nu se oferă nici cu ponderea 9 pe ea, iar lista golurilor blocate este exact un rând cu golul `cazare`, cheia `age` și valorile „16” și „18”.

### 7.3 Grupul de teste „oferte: grupul” (fără conflictul de vârstă)

- Dacă Matei cere oferte, atunci transportul, fast lane și upgrade-ul au cantitatea 4; Ioana are cantitatea 1 la transport.
- Dacă Matei mai face o comandă de 2 bilete, atunci fast lane rămâne la cantitatea 4.
- Dacă stocul la Camping Pass și Pre-Pitched Tent este 0, la Glamping 2 persoane 1 și cazarea are ponderea 9, atunci oferta de cazare a lui Matei este Glamping 4 persoane, cantitatea 1.

### 7.4 Grupul de teste „oferte: stoc” (fără conflictul de vârstă)

- Dacă autocarul din Iași și fast lane au stoc 0, atunci Matei nu primește nici transport, nici fast lane.
- Dacă autocarul din Iași are stoc 3, atunci transportul nu se oferă lui Matei; la stoc 4 se oferă.
- Dacă Camping Pass are stoc sintetic 3, atunci nu se oferă lui Matei; la stoc sintetic 500 se oferă, iar motivul nu conține „500” și nu conține „locuri”.

### 7.5 Grupul de teste „oferte: refuzuri, risc, reguli” (fără conflictul de vârstă)

- Dacă prima ofertă a lui Matei e refuzată, atunci nu mai apare în lista următoare, iar golul ei nu mai apare decât dacă e cazarea (alt articol).
- Dacă Camping Pass a fost refuzat și cazarea are ponderea 9, atunci prima ofertă este Pre-Pitched Tent.
- Dacă riscul lui Matei este 59, atunci primește oferte; la 60 și la 95, lista e goală.
- Dacă se adaugă o regulă `age` „16” confirmată, atunci cazarea se oferă; dacă se adaugă și una „18”, cazarea dispare, iar transportul rămâne.
- Dacă regulile `age` „16” și „18” au `valid_to` 2026-10-01 și există una „21” neconfirmată, atunci cazarea se oferă.
- Dacă fanul e Sara (Brașov), atunci nu primește transport; dacă orașul Ioanei se șterge, nu primește transport; dacă devine „Timișoara”, oferta de transport este „Autocar din Timișoara”.

### 7.6 Grupul de teste „oferte: motivul”

- Dacă orașul lui Matei este „Cluj”, atunci motivul transportului este exact „Vii din Cluj cu încă trei prieteni: mai sunt 12 locuri în autocar.”.
- Dacă Sara nu are oraș, atunci motivele nu conțin „Brașov” sau „prieten”, iar cel de fast lane începe cu „Ai un bilet: intri mai repede”.
- Dacă Ioana cere oferte, atunci oferta de upgrade are prețul celei mai ieftine opțiuni din bilet, titlul „Upgrade la <numele țintei>”, `sku` și `benefit_id` nule.
- Dacă un scriitor întoarce un text cu aceleași numere, atunci textul lui înlocuiește șablonul; cu „7 locuri” inventat, cu o liniuță lungă, sau când aruncă o eroare, rămâne șablonul.
- Dacă scriitorul asincron întoarce „Din Cluj, cu încă trei prieteni: 12 locuri în autocar.”, atunci se păstrează; cu „Doar 7 locuri!” se păstrează șablonul; fără scriitor, lista are trei oferte.

### 7.7 Grupul de teste „oferte: jurnalul”

- Dacă ofertele lui Matei se calculează de trei ori la rând, atunci jurnalul are exact trei `offer.shown`, iar magazia are trei oferte.

### 7.8 Grupul de teste „acceptarea ofertelor” (fără conflictul de vârstă)

- Dacă Matei acceptă oferta de cazare (Camping Pass, cazarea cu ponderea 9), atunci se creează un coș cu produsul și cantitatea 4, cu e-mailul lui, totalul de bilete 4, oferta e „accepted” cu `decided_at` momentul curent.
- Dacă Matei acceptă transportul din Iași, atunci nu se creează coș, `cart_id` e nul, stocul autocarului scade de la 8 la 4.
- Dacă Matei acceptă transportul, atunci golul `transport` dispare din golurile lui.
- Dacă Matei acceptă upgrade-ul, atunci rezultatul are `cart_id` nul.
- Dacă stocul autocarului scade între timp la 2, atunci acceptarea dă eroare, oferta rămâne „shown”, stocul rămâne 2.
- Dacă Camping Pass rămâne cu stocul 1 între timp, atunci acceptarea dă eroare și numărul de coșuri nu crește.
- Dacă id-ul ofertei e necunoscut, atunci eroarea are codul `OFFER_NOT_FOUND`; dacă oferta e acceptată a doua oară, atunci dă eroare și stocul rămâne 4.
- Dacă se acceptă o ofertă, atunci jurnalul are un `offer.accepted`.

### 7.9 Grupul de teste „refuzul ofertelor” (fără conflictul de vârstă)

- Dacă Matei refuză transportul, atunci oferta e „declined”, nu mai apare nici peste o săptămână, nu mai apare niciun transport pentru el, iar jurnalul are un `offer.declined`.
- Dacă Matei refuză o ofertă, atunci stocul autocarului rămâne 8; un id necunoscut dă eroare.
- Dacă o ofertă e acceptată, atunci nu se mai poate refuza.

### 7.10 Grupul de teste „golurile planului”

- Dacă Ioana are doar biletul, atunci golurile sunt transport, cazare, fast_lane, upgrade.
- Dacă Ioana cumpără Camping Pass, atunci golurile sunt transport, fast_lane, upgrade.
- Dacă Matei are o ofertă acceptată la transport și una refuzată la fast lane, atunci golurile sunt cazare, fast_lane, upgrade.
- Dacă biletele nu au upgrade-uri, atunci golul upgrade lipsește.
- Dacă fanul nu are bilet sau e necunoscut, atunci nu are goluri; se poate cere și după e-mail.

### 7.11 Grupul de teste „priorități”

- Dacă nimic nu e stocat, atunci cele 4 goluri sunt active cu pondere 1 și notă goală, în ordinea transport, cazare, fast_lane, upgrade.
- Dacă se trimite doar `cazare` cu pondere 5, notă „ Săptămâna asta: cazare ” și activ, atunci nota se salvează tăiată, `transport` rămâne cu pondere 1 și jurnalul are un `priorities.changed`.
- Dacă un rând are pondere 1,5, −1, 101, notă de 201 caractere, gol necunoscut sau gol dublat, atunci rezultatul e eroare, prioritățile și jurnalul rămân neschimbate.

### 7.12 Grupul de teste „semănarea recomandărilor”

- Dacă se rulează semănarea pe un magazin proaspăt, atunci adaugă 5 beneficii: patru autocare (Cluj, Iași, Timișoara, București, în această ordine) și Fast lane, toate cu semnul „exemplu”, stoc și valoare pozitive.
- Dacă se rulează a doua oară, atunci întoarce 0, beneficiile și jurnalul rămân neschimbate; un stoc scăzut manual la 7 la Fast lane rămâne 7.
- Dacă se deschide magazia aplicației, atunci conține autocarul din Cluj, orașul Ioanei e „Cluj-Napoca”, al lui Matei „Iași”, iar jurnalul nu are `offer.shown`.

### 7.13 Grupul de teste „statistici și stoc nevândut”

- Dacă nu s-a întâmplat nimic, atunci cele 4 goluri au zerouri.
- Dacă Matei vede ofertele de două ori, Ioana o dată, Matei acceptă transportul și refuză fast lane, atunci transportul are arătate 2 și acceptate 1, fast lane arătate 2 și refuzate 1, upgrade arătate 2.
- Dacă se cere de la un moment cu o secundă după afișare, atunci arătatele sunt 0; de la momentul exact al afișării, 1.
- Dacă se calculează stocul nevândut, atunci autocarul din Iași are tipul de stoc „exemplu”, stoc 8, 1 fan; Bucureștiul 0 fani; fast lane 3 fani; Camping Pass tip „real”, 3 fani.
- Dacă cineva acceptă oferta pentru autocarul din Iași, atunci autocarul iese din listă; dacă fast lane are stoc 0, nu apare.

### 7.14 Grupul de teste „cardurile și blocul „Îți lipsește””

- Dacă se randează blocul pentru Matei, atunci apare „Îți lipsește”, între 1 și 3 butoane „Nu, mulțumesc”, motivul „Vii din Iași cu încă trei prieteni: mai sunt 8 locuri în autocar.”, „Autocar din Iași”, „Pentru grup: 600 RON (4 × 150 RON)”, „Adaugă”, „Exemplu”, „Stoc și preț de exemplu”, iar în afara numelui din catalog nu există nicio liniuță lungă sau medie.
- Dacă se randează de două ori, atunci numărul de `offer.shown` nu crește a doua oară.
- Dacă e-mailul e necunoscut sau fanul nu are bilet, atunci rezultatul e gol.
- Dacă un card are o singură persoană și articol real („Camping Pass”, 40875 bani), atunci arată „Preț: 408,75 RON” și nu „Exemplu”.
- Dacă lista e goală, atunci nu se desenează nimic.

### 7.15 Grupul de teste „clasificatorul pe cuvinte-cheie”

- Dacă întrebarea este una din cele 7 întrebări rapide (3.4), atunci intențiile sunt, în ordine: `lost_ticket`, `no_reply`, `event_cancelled`, `refund`, `upgrade`, `transfer`, `age`.
- Dacă întrebarea este „Până când pot face check-in?”, atunci `checkin_deadline`; „Cât costă taxa de check-in?”, `checkin_fee`; „Până când îmi pot personaliza biletul?”, `personalize_deadline`; „Câte rate mai am de plătit?”, `installments`; „Care este soldul brățării mele?”, `wristband_balance`; „Vreau să știu ce meniu e la bar”, `other`.
- Dacă întrebarea este „How do I get my money back?”, atunci `refund`; „I lost my ticket”, `lost_ticket`; „What is the age limit?”, `age`.
- Dacă textul e „CARE ESTE LIMITA DE VARSTA?” sau „Ce se intampla daca evenimentul e anulat”, atunci `age`, respectiv `event_cancelled`; normalizarea lui „Brățară ȘȚâî” dă „bratara stai”.

### 7.16 Grupul de teste „clasificatorul cu model”

- Dacă modelul răspunde {"intent":"transfer"}, atunci intenția e `transfer`.
- Dacă modelul răspunde cu text care nu e JSON, cu o intenție necunoscută sau aruncă o eroare, atunci „Care este limita de vârstă?” cade pe `age` prin cuvintele-cheie.
- Dacă nu există cheie sau cheia e doar spații, atunci se alege clasificatorul pe cuvinte-cheie; cu o cheie, un alt clasificator.

### 7.17 Grupul de teste „scriitorul Claude”

- Dacă scriitorul primește o întrebare și o ciornă, atunci mesajul către model conține ambele, iar rezultatul e textul modelului tăiat la margini.
- Dacă modelul oprește răspunsul pentru lungime sau refuz, atunci rezultatul e text gol.
- Dacă nu există cheie, atunci nu există scriitor, iar clasificatorul e cel pe cuvinte-cheie; cu cheie, scriitorul există.

### 7.18 Grupul de teste „suport: răspunsul se calculează”

- Dacă se pune oricare din cele 7 întrebări rapide pe biletul Ioanei, atunci intenția e cea așteptată (7.15) și textul are mai mult de 10 caractere.
- Dacă se pun întrebările „Am scris pe mail și încă nu am primit răspuns. Ce fac?”, „Care este limita de vârstă?” și „Ce meniu e la bar?”, atunci textele nu conțin liniuță lungă sau medie.
- Dacă regula campaniei de rambursare se șterge și Ioana întreabă despre rambursare, atunci răspunsul nu e escaladat; faptul „Termenul de rambursare” are valoarea „14 zile” și sursa documentul festivalului cu propoziția „Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.”; textul conține „14 zile”, numele documentului și propoziția între ghilimele românești.
- Dacă ambele reguli de rambursare sunt active, atunci răspunsul e escaladat cu motivul `conflict`; faptele au valorile „14 zile” și „30 zile” din cele două documente; textul conține ambele valori și „nu aleg eu”; se deschide exact un caz, cu `id` egal cu cel din răspuns, motivul `conflict`, intenția `refund` și aceleași fapte; aceeași întrebare pusă din nou nu face al doilea caz.
- Dacă se pun întrebările despre taxa de check-in, termenul de personalizare și vârstă, atunci fiecare dă `conflict`, cu valorile „50 RON” și „75 RON”, „2027-05-28” și „2027-06-12”, „16” și „18”, și există 3 cazuri deschise.
- Dacă regula `age` a campaniei se șterge, regulile `age` rămase se neconfirmă, atunci răspunsul e `no_rule` cu fapte goale; dacă se confirmă dar expiră (`valid_to` 2026-01-01), tot `no_rule`; dacă `valid_to` devine gol, atunci răspunsul nu e escaladat și primul fapt are valoarea „16”.
- Dacă Ioana întreabă până când poate face check-in, atunci răspunsul nu e escaladat, primul fapt este „Termenul de check-in” cu valoarea din bilet și sursa `checkin_deadline`, textul conține termenul cu litere, iar al doilea fapt are valoarea „nefăcut”.
- Dacă întreabă despre biletul pierdut, atunci nu e escaladat, textul conține „descărca” și nu se deschide niciun caz.
- Dacă întreabă despre upgrade, atunci numărul de fapte este numărul de upgrade-uri ale biletului, primul are valoarea prețului formatat, fără escaladare.
- Dacă Sara întreabă câte rate mai are, atunci „Rate plătite” este „1 din 8” și există „Următoarea rată” cu „scadentă pe 10 decembrie 2026”; la Ioana, primul fapt este „comanda nu este plătită în rate”.
- Dacă Ioana întreabă soldul brățării, atunci faptul „Soldul brățării (date de test)” are valoarea „168 RON” și nu e escaladat; la Sara, motivul e `needs_human`.
- Dacă se pun întrebările despre anulare, transfer, lipsa unui răspuns și „Ce meniu e la bar?”, atunci fiecare e escaladată cu `needs_human`, are `case_id`, iar în total sunt 4 cazuri deschise; mesajul după trimitere este „Am trimis întrebarea ta unui coleg, cu tot contextul.”.

### 7.19 Grupul de teste „suport: erori și jurnal”

- Dacă codul biletului e necunoscut, atunci eroarea e `TICKET_NOT_FOUND`, nu există niciun caz și niciun `support.asked`.
- Dacă întrebarea e goală (spații) sau are 501 caractere, atunci rezultatul e eroare.
- Dacă clasificatorul aruncă o eroare, atunci intenția e `other`.
- Dacă Ioana întreabă despre rambursare cu regulile în contradicție, atunci jurnalul are un `support.asked`, un `support.answered` cu `intent` „refund”, `escalated` adevărat, `reason` „conflict” și un `support.escalated`; după „Închide cazul” cazul e „closed” cu `closed_at` momentul curent, nu mai e în lista celor deschise, există un `support.case_closed`; o a doua închidere nu mai scrie nimic.
- Dacă se închide un caz necunoscut, atunci eroarea are codul `CASE_NOT_FOUND`.
- Dacă se pun două întrebări despre vârstă și una despre upgrade în aceeași zi, atunci numărătoarea de la începutul zilei este `age` 2, `upgrade` 1; de la ziua următoare, goală.

### 7.20 Grupul de teste „suport: scriitorul nu poate adăuga numere”

- Dacă regula campaniei de rambursare e ștearsă și scriitorul întoarce „Ai 99 de zile ca să ceri rambursarea.”, atunci textul rămâne șablonul și nu conține „99”.
- Dacă scriitorul întoarce „Ai 14 zile de la cumpărare ca să ceri rambursarea.”, atunci textul răspunsului e exact acesta.
- Dacă scriitorul aruncă o eroare sau întoarce doar spații, atunci rămâne șablonul.
- Dacă regulile de rambursare sunt în contradicție, atunci scriitorul nu se folosește: textul nu e „Ai 14 zile.” și conține „30 zile”.
- Dacă faptele sunt „Taxa: 75 RON” și textul e „Costă 75 RON.”, atunci verificarea trece; cu „Costă 76 RON.” nu trece; cu „Fără cifre.” trece.

### 7.21 Grupul de teste „legătura 1: o regulă schimbată în Juridic schimbă răspunsul” (date complete de pornire)

- Dacă Ioana întreabă „Cât costă taxa de check-in?” cu valorile 75 RON și 50 RON, atunci răspunsul e `conflict`, textul conține „75 RON” și „50 RON”, iar semnalul de contradicție pe `checkin.fee` există.
- Dacă organizatorul aliniază regula campaniei la „75 RON”, atunci aceeași întrebare nu mai e escaladată, textul conține „Taxa de check-in conform regulamentului: 75 RON” și „valoare schimbată de organizator din 50 RON în 75 RON”, iar semnalul dispare.
- Dacă apoi ambele valori devin „60 RON”, atunci cele două fapte din documente au valoarea „60 RON”, textul conține „valoare schimbată de organizator din 75 RON în 60 RON” și nu există semnal.
- Dacă regula de rambursare a campaniei devine „14 zile” (ca festivalul), atunci Ioana primește răspuns fără escaladare, cu „14 zile”; dacă apoi devine „45 zile”, atunci apare semnalul `refund.deadline` (gravitate 3, sursa „juridic”), întrebarea e escaladată cu `conflict`, textul conține „45 zile” și apare un semnal „Caz de suport deschis” de gravitate 3.

### 7.22 Grupul de teste „legătura 5: contradicția de vârstă și ofertele de cazare” (date complete de pornire)

- Dacă regulamentele spun 16 și 18, atunci există un semnal pentru „age”, Sara nu primește oferte de cazare și primește exact upgrade și fast_lane; după ce regula campaniei e aliniată la valoarea festivalului, Sara primește o ofertă de cazare cu starea „shown”, semnalul dispare; dacă regula devine „21”, semnalul revine și cazarea dispare.
- Dacă regula e aliniată, atunci Matei primește tot trei oferte fără cazare; după ce ponderea cazării e 5 și salvarea reușește, primește o ofertă de cazare.

### 7.23 Grupul de teste „legătura 2: un cont suspect nu primește oferte” (date complete de pornire)

- Dacă Ioana are oferte și un loc 6 în clasament, apoi o încercare de cumpărare riscantă (10 bilete în sub o secundă) o pune în reținere (risc 60 sau mai mult), atunci nu mai primește oferte, nu mai are loc în clasament; după ce un om curăță riscul, ofertele revin și locul 6 revine.

### 7.24 Grupul de teste „legătura 3: un concert mutat anunță fanii în Suport” (date complete de pornire)

- Dacă un concert se mută și cei 5 deținători ai biletului de zi sunt anunțați, atunci lista anunțurilor trimise are un rând cu concertul, de la și la momentele noi, `fans` 5 și `tickets` 5; pagina Suport arată „5 fani anunțați”.

### 7.25 Scenariul de browser 02 („cumpărătorul”)

- Dacă un cumpărător ajunge pe pagina biletului său și apasă întrebarea rapidă „Pot transfera biletul altcuiva?” („Can I transfer my ticket to someone else?”), atunci în regiunea „Întreabă” / „Ask” apare, într-un timp de cel mult 30 de secunde, „Transferul biletului nu e acoperit” / „Transferring a ticket is not covered”, fără cheie de model; în consolă nu apare nicio eroare.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Recomandări și suport” al aplicației Cue Drop, exact după fișierul „Modulul 20: Recomandări și suport”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal (modulul 02), cadrul cu meniu și limbă (modulul 03), datele demo (modulul 04), Juridic cu regulile confirmate și contradicțiile (modulul 18), Logistica cu anunțurile de program (modulul 19), magazinul cu coș (modulul 24) și pagina „Biletul meu” (modulul 25), pe care vor sta cele două blocuri ale acestui modul. Folosește stack-ul din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și accesul din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele și semănarea** (secțiunile 4.1 și 4.2): colecțiile `offers`, `priorities`, `cases`, cele cinci beneficii semănate, lista de cazare, evenimentele din 4.4. Semănarea idempotentă (REC-25).
> 2. **Golurile și ofertele** (REC-01 la REC-17 și secțiunea 5.2): golurile planului, grupul, regula care guvernează cazarea, articolele candidate, stocul, refuzurile, orașul, alegerea celui mai ieftin, upgrade-ul, ordinea după pondere apoi preț, limita de trei, stocarea cu un singur `offer.shown`. Textul motivului exact ca la 5.3 (cu numeralele pentru prieteni și forma „locuri / de locuri”).
> 3. **Rescrierea cu model a motivului** (REC-18 și secțiunea 6.1): scriitor opțional, acceptat doar fără numere noi și fără liniuțe în plus; fără scriitor sau la eroare, șablonul.
> 4. **Acceptarea, refuzul și prioritățile** (REC-19 la REC-21, secțiunile 5.4 și 5.5), apoi **statistica și stocul nevândut** (REC-22, REC-23, secțiunea 5.6).
> 5. **Pagina `/consola/recomandari`** (secțiunea 3.1) și **blocul „Îți lipsește”** (secțiunea 3.3), cu textele RO și EN exact cum sunt date.
> 6. **Asistentul de bilet** (REC-26 la REC-40, secțiunile 5.7 la 5.11): clasificatorul pe cuvinte-cheie în ordinea din 5.8, faptele pe intenție din 5.9, textele din 5.10 și 5.11, poarta de contradicție, escaladările, cazul unic pe întrebare, limita de 10 întrebări, scriitorul care nu poate adăuga numere, traducerea în engleză.
> 7. **Cazurile și pagina `/consola/suport`** (REC-41 la REC-44, secțiunea 5.12 și 3.2), apoi **cardul „Întreabă ceva despre bilet”** (secțiunea 3.4).
> 8. **Operațiile GraphQL** (secțiunea 5.13), **modelul** (secțiunea 6.1: trei clienți, comutatorul „Fără model”, notele) și verificarea cazurilor limită din 6.2.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nu pune niciun preț, dată, sumă sau număr într-un răspuns care nu vine din bilet, comandă, plan de rate, brățară sau regulă confirmată; niciun model nu alege prețul unei oferte; când două reguli active spun lucruri diferite, nu alege, arată ambele valori și deschide un caz; un caz nu se dublează; o ofertă refuzată nu mai revine; un fan cu risc 60 sau mai mult nu primește oferte; cazarea nu se oferă cât timp regula de vârstă are două valori confirmate; autocarele și fast lane sunt exemple marcate ca atare; fără cheie Anthropic și cu comutatorul „Fără model”, totul trebuie să meargă cu șabloane și cuvinte-cheie, iar fanul să afle când răspunsul a venit fără model; nu folosi liniuțe lungi în textele de utilizator; nu trimite nimic în afara aplicației.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din secțiunea 4.2 (cumpărători, beneficii, catalog, reguli, brățară, plan de rate, ceasul 2026-11-26T12:00:00Z). Modulul e gata când toate trec și când scenariul de browser din 7.25 merge în browser.

## 9. Prioritate la demo

Prioritatea este **bonus**: demonstrația stă în picioare fără acest modul, dar îl face convingător pe un punct anume al temei (aplicația completează planul fanului și răspunde din reguli fără să inventeze nimic, iar când două documente se contrazic, trimite la un om). Cele mai vizibile părți sunt blocul „Îți lipsește” și asistentul de pe „Biletul meu”, care apar în parcursul cumpărătorului, și pagina Suport, unde se vede poarta de contradicție.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | golurile, grupul, ofertele cu stoc, orașul, ordinea și limita de trei (REC-01 la REC-15), motivul din șablon (5.3), acceptarea și refuzul (5.4), prioritățile cu validare (5.5), blocul „Îți lipsește” (3.3), semănarea (4.2); asistentul cu clasificatorul pe cuvinte-cheie, faptele pe intenție, poarta de contradicție și cazurile (5.7 la 5.12), cardul „Întreabă” (3.4); fără pagini de consolă, fără model, fără engleză | 14 până la 18 |
| Bun | Minim plus paginile `/consola/recomandari` și `/consola/suport` (3.1, 3.2), statistica și stocul nevândut (5.6), traducerea în engleză a răspunsurilor și a motivelor (5.3, 5.11), operațiile GraphQL (5.13), limita de întrebări și notele „fără model” | 10 până la 14 în plus (total 24 până la 32) |
| Complet | Bun plus clasificatorul, scriitorul de răspunsuri și scriitorul de motive cu Claude, cu toate verificările (REC-18, REC-28, REC-36, 6.1), legăturile cu Juridic, anti-fraudă și Logistică (7.21 la 7.24), toate cazurile limită (6.2) și toate testele din secțiunea 7 | 6 până la 10 în plus (total 30 până la 42) |
