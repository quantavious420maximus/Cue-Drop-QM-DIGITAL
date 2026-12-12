# Modulul 21: Siguranța publicului (evacuare, praguri de densitate, jurnal de incident)

Prioritate la demo: **important**. Depinde de: [08 Event Control](08-event-control.md). Folosește și: [02 Magazia de date](02-magazie-date.md) (colecțiile, jurnalul, contoarele), [06 Structura și deciziile](06-structura-decizii.md) (sectoare, porți, scene, posturi, registrul deciziilor), [07 Harta 3D](07-harta-3d.md) (aleile și desenul evacuării pe hartă), [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md) (semnalul unui anunț de artist), [10 QM](10-qm.md) (evacuarea prin voce), [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md) (paginile jurnalului de incident), [13 Departamente și arborele echipei](13-departamente-echipa.md) (pagina `/echipa`), [14 Acreditări, poartă și oameni pe teren](14-acreditari-poarta-teren.md) (anunțurile către participanți, cererile către oameni, pagina `/eu`), [19 Logistică și program](19-logistica-program.md) (mutarea concertelor, programul public), [25 Biletul meu și locația cu acord](25-bilet-locatie.md) (pagina biletului), [29 Studio pentru artiști](29-studio-artisti.md) (pagina artistului), [37 Regie și scenarii](37-regie-scenarii.md) (exercițiul accelerat, peretele).

Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `time_scale`, `evacuare_start`) sunt denumiri de câmpuri, de chei sau de operații pe care le alegem noi, nu cod. „Zonă” este tot ce se poate evacua: toată incinta, un sector sau sectorul unei scene. „Treaptă” este unul din cele trei niveluri de densitate (atenție, acțiune, oprire intrări). „Anunț de artist” este mesajul prin care un artist spune organizatorului că întârzie sau că nu mai poate ajunge; nu are legătură cu „anunțul către participanți”, care este un text afișat publicului. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Orice cifră de siguranță din acest modul (oameni, minute, suprafețe, lățimi de porți) este o estimare de demo și trebuie spusă ca atare pe ecran.

## 1. Scop

Modulul răspunde la întrebarea „ce facem dacă publicul este în pericol?”, pe două căi: o evacuare calculată și o schimbare de program provocată de un artist. El:

1. **Calculează planul unei evacuări** pentru o zonă (toată incinta, un sector sau sectorul unei scene): câți oameni sunt acolo, pe ce trasee pe alei merg spre porți, cât lasă fiecare poartă să treacă pe minut, în câte minute se golește zona și ce oameni din echipele de siguranță trebuie mutați unde. Calculul nu schimbă nimic în date.
2. **Pornește și oprește evacuarea în doi pași**: primul pas dă planul și o întrebare „Confirmi?” cu un jeton semnat (valabil 2 minute, o singură dată, doar pentru sesiunea care a cerut); al doilea pas, făcut cu jetonul, pornește efectiv. Pornirea scrie o decizie în registru, trimite participanților un anunț urgent, cere oamenilor din echipe să meargă la porți și la marginea zonei, scrie starea și jurnalul. Oprirea face drumul invers: oamenii se întorc, cererile se opresc, anunțul se retrage.
3. **Arată evacuarea pe fiecare ecran**: un banner roșu (marcat „EXERCIȚIU” când e un exercițiu) în Event Control, pe peretele Regiei și pe telefonul fiecărui post; pe telefonul postului, instrucțiunea lui (unde stă, ce deschide); pe hartă, traseele și mulțimea care se rărește (desenul este în [07 Harta 3D](07-harta-3d.md)). Progresul zonei (în zonă, pe drum, ieșiți) este un model dedus din plan, nu o măsurătoare.
4. **Rulează exercițiul accelerat** pentru demo (de până la 30 de ori mai repede decât timpul real, doar pentru exerciții), spunând pe fiecare ecran că este exercițiu.
5. **Calculează densitatea pe sector** (persoane pe metru pătrat de suprafață utilă, dintr-o suprafață estimată) și treapta atinsă (atenție, acțiune, oprire intrări), cu procedura și acțiunea recomandată pentru fiecare treaptă. Pragurile pot fi mutate de organizator, în limite, iar fiecare schimbare intră în jurnal. Event Control folosește aceste praguri ca să ridice gravitatea unui sector aglomerat și ca să prevadă „urmează” treapta următoare ([08 Event Control](08-event-control.md), EC-16).
6. **Ține domeniul „anunț de artist”**: ce spune artistul (întârziere cu minute sau „nu mai pot ajunge” cu un motiv), ce variante are organizatorul (cu efectul lor calculat), ce se întâmplă când organizatorul hotărăște (programul se schimbă, patru echipe primesc sarcini, fiecare bilet de o zi al zilei respective primește o înștiințare cu alegeri), ce poate alege fanul pe biletul lui și cum se închide incidentul când ultima sarcină e gata. Pagina de decizie `/consola/incident/[id]` este în [08 Event Control](08-event-control.md) (secțiunea 3.12); pagina `/echipa` este în [13 Departamente și arborele echipei](13-departamente-echipa.md).
7. **Alcătuiește conținutul jurnalului de incident**: lista incidentelor zilei și a evacuărilor și cronologia fiecăruia (cine a văzut, cine a decis, cine a fost trimis, ce a răspuns fiecare, când s-a închis), plus exportul CSV. Paginile `/consola/jurnal` și `/consola/jurnal/<cheie>` sunt în [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md); aici sunt regulile după care se construiesc rândurile și intrările.
8. **Dă programul public cu modificări**: zile, scene, concerte în ordinea timpului, cu „modificat” și „anulat” și nota a ceea ce s-a schimbat. Pagina `/program` este în [19 Logistică și program](19-logistica-program.md); funcția care îi dă datele este aici.
9. **Dă artistului partea lui de siguranță a programului**: formularul „Anunță organizatorul”, cardul „Anunțul tău” cu starea și răspunsul organizatorului. Restul paginii artistului este în [29 Studio pentru artiști](29-studio-artisti.md).

### Non-scopuri

- Nu înlocuiește planul real de urgență al evenimentului și nu hotărăște nimic singur: platforma doar calculează și propune; hotărârea aparține responsabilului de siguranță, iar textul acesta apare pe ecran. Orice cifră este estimare de demo.
- Nu pornește niciodată o evacuare automat, nici când un sector depășește o treaptă. Treptele produc probleme, sugestii și avertizări; evacuarea o pornește un om cu dreptul potrivit, în doi pași.
- Nu trimite alarme, SMS-uri, notificări push sau apeluri în afara aplicației. Anunțul către participanți se vede doar pe paginile aplicației.
- Nu numără oameni reali și nu folosește camere: oamenii dintr-un sector vin din simulare sau, când sursa de date este Live, din numărul primit prin ingestie ([22 Integrare și ingestie](22-integrare-ingestie.md)).
- Nu se pot evacua două zone în același timp: o singură evacuare poate fi în curs. Nu se redeschide o evacuare încheiată; se pornește una nouă.
- Nu se poate evacua o parte dintr-un sector, nici un camping sau o parcare (la „toată incinta” nu se contează oamenii din camping și parcări).
- Nu rambursează bani: o cerere de rambursare a unui fan este doar un caz deschis la Suport, pe care îl hotărăște un om. Nicio propoziție din modul nu promite bani.
- Nu schimbă un anunț de artist după ce organizatorul a hotărât; nu are două decizii pe același anunț.
- Nu are filtre pe lista de incidente (acestea nu există în această versiune) și nu are variantă de tipărit proprie: varianta de tipărit a jurnalului este a paginii din modulul 11.
- Nu desenează harta, mulțimea, traseele sau peretele; le dă doar datele ([07 Harta 3D](07-harta-3d.md), [37 Regie și scenarii](37-regie-scenarii.md)).
- Nu permite lățimilor de porți, vitezei de mers, timpului de reacție sau suprafețelor să fie schimbate din interfață; sunt ipoteze fixe de demo (secțiunea 4.6).

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Rol | Acces | Ce vede sau face | Limite |
|---|---|---|---|
| Proprietar (sesiunea parolei) | complet | Planifică, pornește și oprește evacuarea; schimbă pragurile; vede densitatea, bannerul, jurnalul de incident, anunțurile de artist; hotărăște un anunț de artist; preia sarcini de echipă; poate raporta în numele oricărui artist | Orice confirmare a lui e legată de sesiunea lui: jetonul cerut de proprietar nu se poate folosi din altă sesiune |
| Organizator (rol semnat) | complet pentru siguranță | La fel ca proprietarul: planifică, pornește, oprește, schimbă pragurile, hotărăște anunțurile de artist, vede tot jurnalul | Nu poate raporta în numele unui artist; nu vede paginile numai ale proprietarului |
| Post cu dreptul de siguranță (sesiune de post legată de un post real, activă) | evacuare și praguri | Doar trei posturi: șeful „Securitate și pază”, șeful „Crowd management” și directorul direcției de siguranță. În datele demo: „Manager securitate” (`F46`), „Crowd Safety Manager” (`F47`) și „Director siguranță operațională” (`D7`). Planifică, pornește, oprește, schimbă pragurile. Își vede propria instrucțiune pe `/eu` | Sesiunea de post trebuie să fie vie (linkul de post nu a expirat, 5.1 SIG-02). Domeniul de vedere al postului rămâne cel din [08 Event Control](08-event-control.md): vede densitatea sectoarelor lui |
| Post de teren sau șef al altui departament | doar citire | Vede bannerul evacuării, instrucțiunea lui pe `/eu`, densitatea sectoarelor din domeniul lui, treptele și procedurile | Nu poate cere planul, nu poate porni, opri sau schimba praguri (operațiile sunt refuzate de poartă); panoul îi spune „Evacuarea o pornesc doar organizatorul și șeful siguranței. Aici vezi pragurile de densitate și procedurile.” Nu vede mutările echipelor din plan |
| Artist (rol semnat cu actul lui) | doar actul lui | Trimite „Întârzii” sau „Nu mai pot ajunge”; vede cardul „Anunțul tău” și răspunsul organizatorului | Nu vede lista anunțurilor, nu hotărăște, nu vede sarcinile echipelor |
| Echipă | sarcinile echipelor | Vede lista de sarcini ([13](13-departamente-echipa.md)), preia („Am preluat”) și termină („Gata”) | Nu vede anunțurile de artist, nu hotărăște, nu raportează |
| Client (cu bilet) | doar biletul lui | Vede pe biletul lui înștiințarea cu alegeri și alege o singură dată; vede anunțul urgent de evacuare ca banner ([14](14-acreditari-poarta-teren.md)) | Nu poate alege pe biletul altcuiva; nu vede nimic din plan |
| Marketing | nimic din modul | | Operațiile modulului sunt refuzate |
| Fără sesiune | 401 pe API, redirecționare spre poartă pe pagini | | Nimic nu se citește și nu se scrie |

Regula pe operații: operațiile de planificare, pornire, oprire și schimbare a pragurilor (`scena_evacuationPlan`, `scena_evacuationAsk`, `scena_evacuationConfirm`, `scena_evacuationEndAsk`, `scena_evacuationEndConfirm`, `scena_setDensityThresholds`) sunt permise unui post doar dacă postul este un șef de siguranță; pentru proprietar și organizator sunt mereu permise; pentru orice alt rol sunt refuzate de poartă (403) înainte să ajungă la logică. Dreptul este verificat încă o dată în logică (SIG-01).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Modulul nu are un cadru propriu: elementele lui apar în cadrele modulelor care îl folosesc.
<!-- figma-end -->

### 3.0 Unde apare fiecare lucru

| Suprafață | Ruta | Cine o ține | Ce pune acest modul pe ea |
|---|---|---|---|
| Butonul din antetul Event Control | `/control` | [08](08-event-control.md) | Textul butonului depinde de drept (3.1) |
| Bannerul de evacuare | `/control`, `/regie/perete`, `/eu` | acest modul | Componenta bannerului (3.2) |
| Panoul „Siguranță” | `/control` | acest modul | Evacuare, plan, confirmări, densitate (3.3) |
| Instrucțiunea postului | `/eu`, fila „acum” | [14](14-acreditari-poarta-teren.md) | Datele și textul instrucțiunii (3.4) |
| Peretele Regiei | `/regie/perete` | [37](37-regie-scenarii.md) | Bannerul, deasupra panourilor (3.5) |
| Harta (3D și plată) | în `/control` și în structură | [07](07-harta-3d.md) | Datele evacuării (3.6) |
| Cardul „Anunț” cu alegeri | `/bilet/<cod>` | [25](25-bilet-locatie.md) | Componenta cardului (3.7) |
| Formularul artistului și cardul „Anunțul tău” | `/artist/<act>` | [29](29-studio-artisti.md) | Cele două componente (3.8) |
| Decizia unui anunț de artist | `/consola/incident/<id>` | [08](08-event-control.md) 3.12 | Datele, variantele, regulile (5.10) |
| Sarcinile echipelor | `/echipa` | [13](13-departamente-echipa.md) | Datele și regulile (5.10.5) |
| Jurnalul de incident | `/consola/jurnal`, `/consola/jurnal/<cheie>` | [11](11-mesaje-jurnal.md) | Rândurile și intrările (5.9) |
| Programul public | `/program` | [19](19-logistica-program.md) | Datele (5.11) |

### 3.1 Butonul din antetul Event Control

Pe rândul de comenzi al antetului din `/control` (în grupul din dreapta, după butonul de mesaje și înaintea butonului „Anunț participanți”), un buton mic cu o iconiță de triunghi de avertizare, `data-testid` `safety-open`, `aria-expanded` adevărat cât panoul e deschis, `data-tour` `safety`.

| Situație | Text RO | Text EN | Aspect |
|---|---|---|---|
| Sesiunea poate evacua (proprietar, organizator, șef de siguranță) | „Evacuare” | „Evacuation” | buton „destructiv” (roșu) |
| Sesiunea nu poate evacua, dar o evacuare e în curs | „Siguranță” | „Safety” | buton „destructiv”, atributul `data-active` egal cu „true” |
| Sesiunea nu poate evacua, nicio evacuare | „Siguranță” | „Safety” | buton secundar |

Un clic deschide sau închide panoul „Siguranță” (3.3). Turul ghidat poate deschide panoul fără clic (doar ca stare de vedere: panoul nu pornește nimic singur).

### 3.2 Bannerul de evacuare

Un singur banner, același pe Event Control, pe peretele Regiei și pe telefonul postului. `role="alert"`, `data-testid` `evac-banner`, atributul `data-exercise` este „true” pentru un exercițiu și „false” pentru o evacuare reală. Apare doar cât o evacuare este în curs la momentul privit.

De la stânga la dreapta, pe un rând care trece pe rândul următor când nu încape:

1. **Titlul** (îngroșat): pentru exercițiu „EXERCIȚIU · ” urmat de „Evacuare în curs: <zona>”; pentru evacuare reală doar „Evacuare în curs: <zona>”. EN: „DRILL · Evacuation under way: <zone>”. Zona vine în română din domeniu și se spune în limba ecranului prin glosarul din 5.12.
2. **Subtitlul** (mai mic, mai estompat): „de <n> min”, apoi, dacă există motiv, „ · <motivul>”, apoi mereu „ · plan de demo, decide responsabilul de siguranță”. EN: „for <n> min”, „ · <reason>”, „ · demo plan, the safety officer decides”. `<n>` este partea întreagă (rotunjită în jos, cel puțin 0) a minutelor scurse de la pornire; motivul se dă doar pe Event Control (eticheta motivului), nu pe perete și nu pe `/eu`.
3. **Detaliu** opțional (un element liber).
4. **Acțiuni** opționale, împinse la dreapta. Pe Event Control sunt două butoane mici: „Planul” (EN „The plan”, `data-testid` `banner-plan`, secundar) care deschide panoul „Siguranță”, și un buton liniștit (`data-testid` `evac-focus`, `aria-pressed` adevărat când „Arată tot” e activ): „Dă harta” (EN „Focus on the map”) cât ecranul este în modul „harta primește loc”, respectiv „Arată tot” (EN „Show everything”) cât celelalte panouri sunt afișate.

Aspect: chenar de 1 px în roșu-stacojiu (55% opacitate), colțuri ca ale controalelor, fundal roșu deschis, text roșu închis, mărime „callout”. Un exercițiu are chenarul punctat (dashed). Apare cu o mișcare scurtă (opacitate și o deplasare de 4 px în jos spre poziție); cu „mișcare redusă” cerută de sistem nu are animație. Pe ecrane cu înălțimea de cel mult 780 px, spațiile se strâng și subtitlul se ascunde. Pe perete și pe `/eu` bannerul are clasa „evac-wall”: fără margini, fără colțuri rotunjite, fără chenar lateral.

Comportament pe Event Control: cât o evacuare e în curs, harta primește loc (rândul de cifre, banda de știri și panourile secundare se pliază; problemele rămân). „Dă harta” / „Arată tot” comută asta; starea este per evacuare (se resetează la o evacuare nouă) și este doar stare de vedere. Un panou pliat nu ascunde niciodată o evacuare activă.

### 3.3 Panoul „Siguranță”

Foaie care intră din dreapta (`data-testid` `safety-panel`, `data-tour` `safety-panel`, `aria-label` „Siguranță”), poziționată fix: la 5 rem de sus, 1 rem de la dreapta, 1 rem de la jos, lățime cel mult 28 rem și cel mult lățimea ecranului minus 2 rem (pe telefon, sub 768 px, ocupă aproape toată lățimea), conținut cu derulare. Încărcarea nu are stare proprie: panoul se desenează din vederea de control deja încărcată; cât durează o cerere, butoanele se dezactivează și textul „Se trimite…” apare pe butonul de confirmare.

Antet: titlul „Siguranță” (EN „Safety”), subtitlul „Evacuare și praguri de densitate” (EN „Evacuation and density thresholds”), butonul de închidere cu eticheta „Închide siguranța” (EN „Close safety”). Corp, de sus în jos: secțiunea de evacuare (una din trei: 3.3.1, 3.3.3 sau textul de la 3.3.6), secțiunea de densitate (3.3.5), apoi nota cu legătura „Jurnalul incidentelor” (spre `/consola/jurnal`) urmată de textul „, cu export CSV și variantă de tipărit.” (EN „Incident log” și „, with CSV export and a print version.”).

Cât ecranul privește alt moment decât prezentul (cursorul de timp al Event Control nu e pe „acum”), panoul este „înghețat”: butoanele care scriu sunt dezactivate și o notă spune de ce (3.3.6).

#### 3.3.1 Formularul de pornire (nicio evacuare în curs, sesiunea poate evacua)

Secțiune cu `aria-label` „Mod evacuare” (EN „Evacuation mode”), `data-testid` `evac-form`. De sus în jos:

| Element | RO | EN | Comportament |
|---|---|---|---|
| Titlu | „Mod „Evacuare”” | „“Evacuation” mode” | |
| Notă de avertizare | etichetă îngroșată „Acțiune critică” (EN „Critical action”), apoi „Plan de demo. Decizia aparține responsabilului de siguranță; platforma doar calculează și propune. Nimic nu pornește fără două confirmări.” | „Demo plan. The decision belongs to the safety officer; the platform only calculates and proposes. Nothing starts without two confirmations.” | fix |
| Câmpul „Zona” | „Zona” (EN „Zone”) | | listă (`data-testid` `evac-target`) cu opțiunile din 4.8.1, grupate în ordinea: toată incinta, sectoare, scene; implicit „Sectorul scenei Beach, Please! Stage” (id `scena-1`), iar dacă acela nu există, prima opțiune; schimbarea zonei șterge planul afișat și confirmarea deschisă |
| Câmpul „Motiv” | „Motiv” (EN „Reason”) | | listă (`data-testid` `evac-reason`) cu cele șase motive (5.1 SIG-12), implicit „Exercițiu”; schimbarea motivului șterge confirmarea deschisă (planul rămâne) |
| Câmpul „Scrie motivul” | „Scrie motivul” (EN „Write the reason”) | | apare numai pentru motivul „Alt motiv”; text de cel mult 160 de caractere |
| Butonul „Arată planul” | „Arată planul” (EN „Show the plan”) | | secundar, `data-testid` `evac-plan-btn`; dezactivat cât lucrează o cerere sau fără zonă; nu pornește nimic |
| Butonul „Pornește evacuarea…” | „Pornește evacuarea…” (EN „Start the evacuation…”) | | „destructiv”, `data-testid` `evac-ask`; dezactivat cât lucrează o cerere, cât panoul e înghețat, fără zonă sau cât o confirmare e deschisă |
| Notă înghețat | „Privești alt moment: evacuarea se pornește doar în prezent.” | „You are looking at another moment: an evacuation can only be started in the present.” | doar cât ecranul privește alt moment |
| Confirmarea | 3.3.2 | | apare după „Pornește evacuarea…” reușit |
| Rezumatul planului | 3.3.4 | | apare după „Arată planul” sau după o cerere de pornire reușită |
| Eroare | textul serverului, tradus de glosar | | `role="alert"`, text mic roșu |

#### 3.3.2 Confirmarea („Confirmi?”)

Un bloc `role="group"` cu `aria-label` „Confirmare” (EN „Confirmation”), `data-testid` `evac-confirm`, chenar roșu deschis. Conține: întrebarea (textul `prompt` primit de la server, tradus în EN prin glosar; vezi 5.3.3 pentru textul exact), nota „Confirmarea e valabilă două minute, doar pentru sesiunea asta și o singură dată.” (EN „The confirmation is valid for two minutes, only for this session and only once.”), și două butoane: primul, de confirmare (`data-testid` `evac-confirm-yes`), cu textul „Confirm exercițiul” (EN „Confirm the drill”) când motivul ales este „Exercițiu” și „Confirm evacuarea” (EN „Confirm the evacuation”) altfel; la sfârșitul evacuării textul este „Confirm încheierea” (EN „Confirm the end”); cât lucrează cererea textul devine „Se trimite…” (EN „Sending…”). Al doilea, „Renunț” (EN „Cancel”), închide blocul fără să trimită nimic. Pornirea: butonul de confirmare este „destructiv”; la încheiere este „primar”. Blocul nu se închide singur când trec cele două minute; confirmarea expirată este refuzată de server (5.3), iar interfața arată eroarea.

După o confirmare reușită, blocul și planul dispar, iar vederea de control se reîncarcă imediat (bannerul apare).

#### 3.3.3 Evacuarea în curs

Secțiune cu `aria-label` „Evacuare în curs” (EN „Evacuation under way”), `data-testid` `evac-active`. Apare (în locul formularului) oricui vede panoul, cât o evacuare e în curs la momentul privit, indiferent de drept. De sus în jos:

1. Titlul: pentru exercițiu „EXERCIȚIU · ” plus „Evacuare în curs: <zona>” (EN „DRILL · Evacuation under way: <zone>”).
2. Linia de notă: „Motiv: <motiv>” (EN „Reason: <reason>”), apoi, dacă există text de motiv, „, <textul>”, apoi „. Pornită de <cine>.” (EN „Started by <who>.”), apoi un spațiu și nota „Plan de demo: decizia aparține responsabilului de siguranță, platforma doar calculează și propune.” (EN „Demo plan: the decision belongs to the safety officer, the platform only calculates and proposes.”).
3. O bară de progres cu eticheta „Cât din zonă s-a golit” (EN „How much of the zone has cleared”), cu valoarea: partea ieșită plus jumătate din partea pe drum (între 0 și 1; bara arată cel puțin 1,5%).
4. Linia de model: „Model, nu măsurătoare: în zonă <a>%, pe drum <b>%, ieșiți <c>% (la <t> min din <T>).” (EN „A model, not a measurement: in the zone <a>%, on the way <b>%, out <c>% (at <t> min of <T>).”). Procentele sunt întregi rotunjite din cotele din 5.6.2; `<t>` sunt minutele scurse (o zecimală, virgulă în RO și punct în EN), `<T>` este timpul planului.
5. Butonul „Încheie evacuarea” (EN „End the evacuation”), secundar, `data-testid` `evac-end`; apare doar dacă sesiunea poate evacua și nicio întrebare de încheiere nu e deschisă; dezactivat cât lucrează o cerere sau cât panoul e înghețat.
6. Dacă întrebarea de încheiere e deschisă: blocul de confirmare (3.3.2) cu întrebarea de încheiere.
7. Nota „Privești alt moment: evacuarea se oprește doar în prezent.” (EN „You are looking at another moment: an evacuation can only be ended in the present.”) cât panoul e înghețat.
8. Eroarea, dacă există.
9. Rezumatul planului (3.3.4). Pentru o sesiune care nu poate evacua, planul nu are lista mutărilor echipelor (5.1 SIG-27).

#### 3.3.4 Rezumatul planului

Bloc `data-testid` `evac-plan`, de sus în jos:

1. Titlul: „<zona>: <n> de oameni, timp estimat <m> min” (EN „<zone>: <n> people, estimated time <m> min”). `<n>` cu separator de mii românesc (17.661) sau englezesc (17,661); `<m>` cu o zecimală (15,4 în RO, 15.4 în EN).
2. Nota: „Oamenii vin din <sursa>. Capacitatea ieșirilor deschise: <c> persoane pe minut. Din timp, <r> min sunt pentru reacție.” unde sursa este „Live” sau „simulare” (EN „People counts come from <the simulation|Live>. Capacity of the open exits: <c> people per minute. Of the time, <r> min is reaction time.”).
3. Lista de trasee (`aria-label` „Trasee”, EN „Routes”), un rând pe traseu: numele porții îngroșat și trunchiat; „<n> oameni” (EN „<n> people”); linia „<L> m (estimat), <w> min de mers · poarta de <l> m lasă <c> pe minut” (EN „<L> m (estimated), <w> min on foot · the <l> m gate lets <c> through per minute”); „gata la <t> min” (EN „clear at <t> min”).
4. „Porți: <lista>.” (EN „Gates: <list>.”) unde fiecare poartă apare ca „<nume> (se deschide)” sau „<nume> (rămâne pregătită)” (EN „opens” / „stays ready”).
5. Dacă există mutări și sesiunea poate vedea echipele: un bloc pliabil cu rezumatul „Echipe care se mută (<n>)” (EN „Teams that move (<n>)”), cu câte o linie „<titular>, <titlu post>: de la <loc> la <loc>. <sarcina>.” (EN „<holder>, <title>: from <place> to <place>. <task>.”).
6. Un bloc pliabil „Pe ce se sprijină cifrele” (EN „What the figures rest on”) cu fiecare ipoteză din plan, o linie.

#### 3.3.5 Secțiunea de densitate

Secțiune `aria-label` „Praguri de densitate” (EN „Density thresholds”), `data-testid` `density-panel`. Titlul „Densitate pe sector” (EN „Density by sector”); nota „Persoane pe m² de suprafață utilă, estimate din suprafața sectorului de pe harta ilustrată. Valorile sunt de demo.” (EN „People per m² of usable area, estimated from the sector area on the illustrated map. The values are demo values.”).

Lista sectoarelor din domeniul sesiunii (un rând `data-testid` `density-row` pe sector, în ordinea telemetriei): numele sectorului îngroșat; „<d> / m²” cu două zecimale și virgulă (EN punct); linia „<oameni> de oameni, suprafață estimată <A> m², utilă <U> m²” (EN „<n> people, estimated area <A> m², usable <U> m²”); un ecuson: „sub prag” (EN „below threshold”, neutru) când treapta e 0, altfel numele treptei („Atenție” ton albastru, „Acțiune” ton galben, „Oprire intrări” ton roșu; EN „Attention”, „Action”, „Entry stop”).

Apoi trei casete de treaptă (`data-testid` `step-atentie`, `step-actiune`, `step-oprire`), fiecare cu `data-reached` adevărat dacă cea mai mare treaptă atinsă de vreun sector din listă este mai mare decât indicele ei (prima caseta se aprinde de la treapta 1): titlul „<i>. <treapta> · de la <prag> persoane pe m²” (EN „<i>. <step> · from <threshold> people per m²”), linia „Procedură: <text>” și linia „Recomandat: <text>” (EN „Procedure:”, „Recommended:”). Textele de procedură și recomandare sunt în 5.7.3.

Editorul de praguri apare doar dacă sesiunea poate evacua: titlul „Pragurile (organizatorul le schimbă, în limite)” (EN „Thresholds (the organiser changes them, within limits)”); pentru fiecare treaptă un rând cu eticheta „<treapta> (<min> până la <max>)” (EN „<step> (<min> to <max>)”) și un câmp numeric zecimal (`data-testid` `th-atentie`, `th-actiune`, `th-oprire`, `aria-label` „Prag <treapta>”, EN „<step> threshold”); nota „Treptele cresc, cu cel puțin 0,1 între ele. Fiecare schimbare e în jurnal, cu cine a făcut-o.” plus, dacă pragurile au fost schimbate, „ Ultima: <cine>.” (EN „The steps go up, at least 0.1 apart. Every change is logged, with who made it.” și „ Last: <who>.”); butoanele „Salvează pragurile” (`data-testid` `th-save`; EN „Save the thresholds”) și „Valorile de pornire” (EN „Starting values”), ambele dezactivate cât lucrează o cerere sau cât panoul e înghețat; mesajul de rezultat: la succes (`role="status"`) „Pragurile s-au schimbat și sunt în jurnal.” (EN „The thresholds have changed and are in the log.”), la reset „Valorile de pornire sunt înapoi.” (EN „The starting values are back.”); la eroare (`role="alert"`) textul serverului tradus, sau „Nu s-a putut salva.” (EN „Could not save.”), respectiv „Nu s-a putut.” (EN „That did not work.”). Valorile din câmpuri se scriu cu virgulă în RO și punct în EN; la trimitere virgula se înlocuiește cu punct și textul se citește ca număr. După o schimbare reușită, câmpurile se reîncarcă din valorile noi (secțiunea se redesenează când cele trei valori se schimbă). Limitele afișate sunt cele din 5.7.4.

#### 3.3.6 Stări

| Stare | Ce se vede |
|---|---|
| Gol (nicio evacuare, sesiune cu drept) | Formularul 3.3.1 |
| Gol, sesiune fără drept | În locul formularului, nota „Evacuarea o pornesc doar organizatorul și șeful siguranței. Aici vezi pragurile de densitate și procedurile.” (EN „Only the organiser and the head of safety can start an evacuation. Here you see the density thresholds and the procedures.”); densitatea (fără editor) |
| Evacuare în curs | Secțiunea 3.3.3 (pentru orice sesiune) |
| Înghețat (alt moment) | Butoanele care scriu sunt dezactivate; notele „Privești alt moment: …” |
| Încărcare | Nu există ecran de încărcare; cât durează o cerere butoanele sunt dezactivate, iar confirmarea arată „Se trimite…” |
| Eroare | Mesajul serverului, tradus, în `role="alert"` (mesajele verbatim sunt în 5.3 și 5.5) |
| Telefon (sub 768 px) | Panoul ocupă aproape toată lățimea (lățimea ecranului minus 2 rem), cu derulare; butoanele rămân pe un rând care se rupe |
| Fără drept la pagină (403) | Pagina `/control` nu există pentru roluri fără acces ([08](08-event-control.md)); operațiile de scriere sunt refuzate de poartă |

### 3.4 Instrucțiunea postului pe `/eu`

Pe pagina de telefon a unui post ([14 Acreditări, poartă și oameni pe teren](14-acreditari-poarta-teren.md)), cât o evacuare e în curs: (a) bannerul 3.2 sus, pe orice filă, cu clasa „evac-wall”, fără motiv; (b) pe fila „Acum”, un card (`data-testid` `eu-evac`, `data-kind` „evacuare”, `aria-label` „Instrucțiunea ta” / EN „Your instruction”) cu: un ecuson roșu „Exercițiu de evacuare” (EN „Evacuation drill”) pentru exercițiu sau „Evacuare” (EN „Evacuation”) pentru evacuare reală; titlul mare al instrucțiunii; textul instrucțiunii; și nota „Planul e de demo: decizia aparține responsabilului de siguranță.” (EN „The plan is a demo: the decision belongs to the safety officer.”). Datele cardului vin din datele paginii `/eu`: id, zonă, exercițiu, motiv, momentul pornirii, minutele scurse (cu timpul accelerat) și instrucțiunea postului, calculată după regulile din 5.6.1. Fără evacuare, cardul nu există.

### 3.5 Bannerul pe peretele Regiei

`/regie/perete` ([37](37-regie-scenarii.md)) arată bannerul 3.2 (clasa „evac-wall”, fără motiv) deasupra panourilor, indiferent de scenariul care rulează, cât o evacuare este în curs; datele peretelui poartă zona, dacă e exercițiu și minutele scurse (cu timpul accelerat, rotunjite în jos).

### 3.6 Harta

Harta 3D și harta plată ([07](07-harta-3d.md), H3D-36 la H3D-39 și 5.9.7) primesc din vederea de control: id-ul evacuării, traseele planului (id-ul porții, punctele drumului, oamenii), sectoarele evacuate, dacă e toată incinta, numărul de oameni și cotele de progres. Acest modul nu desenează nimic; contractul de date este în 4.5.

### 3.7 Cardul „Anunț” cu alegeri, pe bilet

Pe `/bilet/<cod>` ([25](25-bilet-locatie.md)), deasupra cardului biletului și deasupra celorlalte înștiințări, pentru bilete cu o înștiințare care oferă alegeri (cea mai nouă înștiințare cu alegeri a biletului). Card cu `role="status"` și chenar galben.

De sus în jos:

1. Eticheta „Anunț” (EN „Notice”), majuscule mici, îngroșată, galben închis.
2. Textul înștiințării, ca în 5.10.4, tradus în EN prin glosarul programului.
3. Dacă alegerea a fost făcută: doar propoziția de confirmare (`data-testid` `alegere-confirmata`), îngroșată; nu mai există butoane.
4. Altfel: un rând de butoane, câte unul pentru fiecare alegere oferită, în ordinea „alta_zi”, „beneficiu”, „rambursare”: „Biletul valabil într-o altă zi” (EN „The ticket valid on another day”), „Un beneficiu din partea festivalului” (EN „A benefit from the festival”), „O cerere de rambursare” (EN „A refund request”). Butonul ales este „primar”, celelalte „fantomă”. La alegerea unui buton apare câmpul lui:
   - „Biletul valabil într-o altă zi”: listă „Ziua în care vrei să folosești biletul” (EN „The day you want to use the ticket”) cu zilele programului, fără ziua biletului, ordonate crescător, afișate ca dată în limba ecranului; implicit prima zi.
   - „Un beneficiu din partea festivalului”: listă „Beneficiul (exemple, cu stoc inventat)” (EN „The benefit (examples, with made-up stock)”) cu beneficiile de compensare cu stoc; implicit primul.
   - „O cerere de rambursare”: câmp text de cel mult 300 de caractere „Vrei să adaugi ceva pentru cine îți citește cererea? (opțional)” (EN „Do you want to add something for whoever reads your request? (optional)”) și sub el „Cererea ajunge la un om din echipa de suport. Nimic nu se rambursează automat.” (EN „The request reaches a person on the support team. Nothing is refunded automatically.”).
5. Butonul de trimitere: „Trimite cererea” (EN „Send the request”) pentru rambursare, „Confirmă alegerea” (EN „Confirm the choice”) pentru celelalte; dezactivat cât lucrează cererea.
6. Eroarea (`role="alert"`, roșu mic): mesajul serverului (5.10.4), tradus.

Schimbarea butonului șterge eroarea anterioară și reinițializează câmpul. Un bilet care nu a primit o înștiințare cu alegeri nu are cardul. Înștiințările fără alegeri (cea pentru o întârziere) apar ca „carduri de înștiințare” obișnuite cu butonul „Am înțeles” (EN „Got it”), ținute de [19](19-logistica-program.md).

### 3.8 Partea artistului pe `/artist/<act>`

Aceleași două componente apar pe pagina artistului ([29](29-studio-artisti.md)):

**Cardul „Anunțul tău”** (`aria-labelledby` „raspuns”, chenar galben), apare dacă artistul are un anunț (cel mai nou al actului, oricare ar fi starea). De sus în jos: titlul „Anunțul tău” (EN „Your message”); un ecuson de stare („Trimis, așteaptă răspunsul organizatorului” galben / „Organizatorul a hotărât, echipele lucrează” albastru / „Rezolvat” verde; EN „Sent, waiting for the organiser to answer” / „The organiser has decided, the teams are working” / „Resolved”); propoziția „Ai anunțat că nu mai poți ajunge (<motivul>).” (EN „You said you can no longer make it (<reason>).”) sau „Ai anunțat că întârzii cu <minute>.” (EN „You said you will be late by <minutes>.”), cu minutele spuse ca „1 minut”, „5 minute”, „30 de minute” în română și „1 minute”, „<n> minutes” în engleză, cu motivele „transport”, „sănătate”, „motive tehnice”, „alt motiv” (EN „transport”, „health”, „technical reasons”, „another reason”; „fără motiv” / „no reason given” dacă lipsește), urmată, dacă există notă, de „ Nota ta: „<nota>”.” (EN „ Your note: "<note>".”); și, după hotărâre, „Organizatorul a hotărât: <eticheta variantei>.” (EN „The organiser has decided: <label>.”, cu eticheta tradusă prin glosarul programului).

**Formularul „Anunță organizatorul”** (EN „Tell the organiser”): apare doar când artistul nu are anunț sau când anunțul lui este încă „nou”; când organizatorul a hotărât și anunțul nu e rezolvat, în locul formularului apare „Echipele lucrează la anunțul tău, așa că nu mai poți schimba mesajul acum.” (EN „The teams are working on your message, so you can no longer change it.”). Conținut:

| Element | RO | EN | Comportament |
|---|---|---|---|
| Grup de două butoane (`aria-label` „Ce anunți”, EN „What you are telling them”) | „Întârzii” / „Nu mai pot ajunge” | „I am late” / „I can no longer make it” | `aria-pressed`; implicit „Întârzii”; schimbarea închide confirmarea |
| Câmp numeric (doar „Întârzii”) | „Cu câte minute întârzii?” | „How many minutes late?” | tip număr, minim 5, maxim 360, pas 5, implicit 30 |
| Listă (doar „Nu mai pot ajunge”) | „Motivul” cu opțiunile „Transport”, „Sănătate”, „Motive tehnice”, „Alt motiv” | „The reason”: „Transport”, „Health”, „Technical reasons”, „Another reason” | implicit „Transport” |
| Câmp text lung | „Notă pentru organizator (opțional)” | „Note for the organiser (optional)” | cel mult 300 de caractere, 2 rânduri |
| Buton | „Trimite” („Întârzii”) / „Continuă” („Nu mai pot ajunge”) | „Send” / „Continue” | dezactivat cât lucrează cererea sau la „Întârzii” cu minutele goale |
| Confirmare (doar „Nu mai pot ajunge”, după „Continuă”) | „Sigur? Organizatorul va afla acum că <actul> nu mai poate ajunge și va hotărî ce se întâmplă cu concertul și cu fanii care au bilet.” cu butoanele „Da, trimite” (roșu) și „Renunț” | „Are you sure? The organiser will learn now that <act> can no longer make it and will decide what happens with the concert and with the fans who hold a ticket.” cu „Yes, send” și „Never mind” | „Întârzii” se trimite direct, fără confirmare |
| Rezultat | la succes (`role="status"`, verde): „Organizatorul a primit mesajul. Vezi răspunsul aici.” („Întârzii”) sau „Organizatorul a primit mesajul că nu mai poți ajunge. Vezi răspunsul aici.” | „The organiser has your message. See the answer here.” / „The organiser has your message that you can no longer make it. See the answer here.” | la eroare (`role="alert"`, roșu): mesajul serverului (5.10.1) |

Titlul cardului este „Anunță organizatorul” (EN „Tell the organiser”). Doar artistul actului respectiv (sau proprietarul) poate trimite; altfel răspunsul este „Rolul tău nu are voie să facă asta.” (vezi precizarea din 6.3).

### 3.9 Ce nu este aici

Pagina `/consola/incident/[id]` (titlu, formular „Hotărăște”, contoare, carduri de echipe), pagina `/echipa`, paginile jurnalului și pagina `/program` sunt descrise în modulele 08, 13, 11 și 19. Din acest modul acele pagini primesc datele și regulile din secțiunile 4 și 5.

## 4. Date

Entitățile partajate (post, departament, punct de lucru, decizie, cerere către om, anunț către participanți, jurnal, bilet, notificare, beneficiu, caz de suport) sunt descrise în [../04-date.md](../04-date.md) și în modulele [02](02-magazie-date.md), [06](06-structura-decizii.md), [08](08-event-control.md), [14](14-acreditari-poarta-teren.md) și [19](19-logistica-program.md). Aici sunt câmpurile pe care le citește sau le scrie acest modul. Colecțiile folosesc numele din [02 Magazia de date](02-magazie-date.md): `siguranta` (o singură înregistrare, cheia `state`), `reports`, `team_tasks`, `choices`, plus scrieri în `decisions`, `notifications`, `tickets`, `benefits`, `cases`, `slots`, `transports`, `tasks`, `counters` și în jurnal.

### 4.1 Starea siguranței (colecția `siguranta`, cheia `state`)

Citirea fără înregistrare dă starea goală (nicio evacuare, praguri nule); citirea nu scrie niciodată. Se păstrează cel mult 12 evacuări (la a 13-a se renunță la cea mai veche).

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `evacuations` | listă de evacuări (4.2) | da (poate fi goală) | Evacuarea în curs (cel mult una fără `ended_at`) și cele de dinainte, în ordinea pornirii | listă cu 1 element |
| `thresholds` | pragurile de densitate (4.4) sau nul | da | Pragurile puse de organizator; nul înseamnă valorile de pornire | nul |

Contoare (colecția `counters`, [02](02-magazie-date.md) 4.6): `siguranta_seq` (număr întreg, crește cu 1 la fiecare evacuare pornită) și mărcile „Confirmi?” folosite (`qm:used:<semnătură>`, valoarea este momentul în ms după care marca nu mai contează; se păstrează 10 minute, adică 2 minute valabilitatea jetonului plus 8). O resetare a datelor demo golește colecția `siguranta` odată cu grupa „control” ([04](04-start-reset.md)); după reset nu există nicio evacuare și nu există praguri puse.

### 4.2 Evacuarea

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text: „evacuare-” plus numărătorul pe cel puțin 3 cifre | da | Identificator, unic, nu se refolosește | `evacuare-001` |
| `zone_id` | text | da | Ținta cerută: `toata-incinta`, un id de sector sau un id de scenă | `sector-1` |
| `zone` | text | da | Numele zonei, în română, așa cum se arată | „Zona Beach, Please! Stage” |
| `reason` | unul din șase motive (5.1 SIG-12) | da | Motivul ales | `aglomeratie` |
| `reason_text` | text, cel mult 160 de caractere | da (poate fi gol) | Textul liber al motivului (obligatoriu pentru `altul`) | „Scurgere de gaz” |
| `exercise` | adevărat/fals | da | Adevărat doar pentru motivul `exercitiu` | fals |
| `started_at` | moment ISO | da | Când s-a pornit | `2026-07-09T22:14:00.000Z` |
| `ended_at` | moment ISO sau nul | da | Când s-a încheiat; nul cât e în curs | nul |
| `started_by` | text | da | Cine a pornit: „Organizator”, „Proprietar”, sau „<titlul postului>, <titularul>”; când a pornit QM, sufixul „, dat vocal, prin QM” | „Organizator” |
| `ended_by` | text sau nul | da | Cine a încheiat, la fel | nul |
| `decision_id` | text sau nul | da | Decizia de pornire din registru (nul dacă nu există un post care să o propună) | `decizie-0001` |
| `end_decision_id` | text sau nul | da | Decizia de încheiere | nul |
| `announcement_id` | text sau nul | da | Anunțul către participanți trimis la pornire | `anunt-0001` |
| `plan` | planul (4.3) | da | Planul calculat în clipa pornirii, înghețat | vezi 4.8.3 |
| `request_ids` | listă de text | da | Cererile către oameni făcute la pornire | `cerere-0002` … `cerere-0011` |
| `time_scale` | număr între 1 și 30 | nu | Câte minute ale planului trec într-un minut real; lipsește pentru o evacuare normală; setat doar pe exerciții de Regie (5.6.3) | 15 |

### 4.3 Planul

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `zone_id`, `zone` | text | da | Ca în 4.2 | `sector-1`, „Zona Beach, Please! Stage” |
| `sector_ids` | listă de id-uri de sector | da | Sectoarele pe care le golește planul (toate patru pentru toată incinta, ordonate natural) | `["sector-1"]` |
| `whole_site` | adevărat/fals | da | Evacuare a întregii incinte | fals |
| `people` | număr întreg ≥ 0 | da | Oamenii din sectoarele evacuate la momentul planului (rotunjiți, fiecare sector cel puțin 0) | 17661 |
| `people_basis` | `simulat` sau `live` | da | `live` doar când sursa de date a telemetriei este Live | `simulat` |
| `routes` | listă de trasee (cel mult 6) | da | Traseele cele mai încărcate | 4 trasee |
| `gates_open` | listă, o înregistrare pe poartă a terenului | da | Toate porțile, cu ce fac | 4 porți |
| `total_capacity_per_min` | număr întreg | da | Suma capacităților porților care primesc oameni | 2624 |
| `clear_minutes` | număr cu o zecimală | da | Minute de la ordin până când zona e goală, cu reacția inclusă | 15,4 |
| `reaction_minutes` | număr cu o zecimală | da | Minute de reacție (90 de secunde) | 1,5 |
| `moves` | listă de mutări de oameni | da | Oamenii din echipe care se mută (poate fi goală) | 10 mutări |
| `assumptions` | listă de propoziții | da | Ipotezele care fac cifrele nesigure, câte o propoziție | 5 propoziții |
| `note` | text | da | „Plan de demo. Decizia de evacuare aparține responsabilului de siguranță; platforma doar calculează și propune. Lățimile porților, viteza de mers și suprafețele sunt ipoteze de demo.” | |

**Traseu**: `exit_id`, `exit` (numele porții), `path` (listă de puncte ale pătratului dispunerii, minimum 2), `length_m` (metri, întreg), `walk_minutes` (o zecimală), `people` (întreg), `capacity_per_min` (întreg), `width_m`, `clear_minutes` (o zecimală: minutele de la ordin până când ultimul om al traseului a ieșit, mersul inclus, fără reacție).
**Poartă în plan** (`gates_open`): `id`, `name`, `width_m`, `capacity_per_min`, `opens` (adevărat dacă poarta apare pe cel puțin un traseu din listă; fals înseamnă „rămâne pregătită”).
**Mutare**: `post_id`, `title`, `holder`, `from_id`, `from`, `to_id`, `to`, `task`.
**Instrucțiunea unui post**: `post_id`, `headline`, `text`, `to_work_point_id` (sau nul).

### 4.4 Pragurile de densitate (în `thresholds`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `atentie` | număr, persoane pe m² | da | De la această densitate este treapta 1 | 1,8 |
| `actiune` | număr | da | Treapta 2 | 1,9 |
| `oprire` | număr | da | Treapta 3 (oprire intrări) | 2,05 |
| `edited_by` | text sau nul | da | Cine le-a schimbat | „Organizator” |
| `edited_at` | moment ISO sau nul | da | Când | `2026-07-09T22:14:00.000Z` |

### 4.5 Contractul de date către Event Control, harta, peretele și `/eu`

Vederea de control ([08](08-event-control.md)) poartă un obiect `safety` cu: `evacuation` (sau nul), `can_evacuate`, `density` (rânduri fără textele de procedură), `thresholds` și `targets`.

| Câmp din `safety` | Conținut |
|---|---|
| `evacuation` | evacuarea în vigoare la momentul privit (început ≤ moment și fie nesfârșită, fie sfârșitul după moment), cu: `id`, `zone_id`, `zone`, `reason`, `reason_label` (textul motivului), `reason_text`, `exercise`, `started_at`, `ended_at`, `started_by`, `plan` (fără `moves` pentru o sesiune care nu comandă și nu are domeniu total), `progress`, `banner`, `note`, `time_scale` (1 când nu e accelerat) |
| `progress` | `in_zone`, `moving`, `gone` (cote de la 0 la 1, trei zecimale; împreună dau 1), `elapsed_min` (minute scurse, înmulțite cu `time_scale`, o zecimală), `done` (adevărat când `elapsed_min` ≥ `clear_minutes`) |
| `banner` | „[EXERCIȚIU · ]Evacuare în curs: <zona>” |
| `note` | „Plan de demo: decizia aparține responsabilului de siguranță, platforma doar calculează și propune.” |
| `can_evacuate` | dreptul sesiunii de a porni și opri (5.1 SIG-04) |
| `density` | un rând pe sector din domeniul sesiunii: `id`, `name`, `people`, `area_m2`, `usable_m2`, `area_estimated` (mereu adevărat), `density` (două zecimale), `step` (0 la 3), `step_label` (sau nul) |
| `thresholds` | `values` (`atentie`, `actiune`, `oprire`), `edited_by`, `edited_at` |
| `targets` | lista zonelor care se pot evacua (4.8.1) doar dacă sesiunea poate evacua; altfel listă goală |

Peretele ([37](37-regie-scenarii.md)) primește doar `zone`, `exercise`, `minutes` (minutele reale scurse înmulțite cu `time_scale`, rotunjite în jos, cel puțin 0). Pagina `/eu` ([14](14-acreditari-poarta-teren.md)) primește `id`, `zone`, `exercise`, `reason`, `started_at`, `minutes` (la fel ca pentru perete) și `instruction` (4.3).

### 4.6 Ipotezele fixe ale modulului

| Mărime | Valoare | Sursă sau mențiune |
|---|---|---|
| Fluxul printr-o ieșire | 82 de persoane pe metru de lățime pe minut (teren plat) | Green Guide (Guide to Safety at Sports Grounds, Marea Britanie), 82 pe suprafețe plane și 66 pe trepte, citat de sgsa.org.uk (pagina despre egress), citit la 2026-11-27; ediția trebuie verificată |
| Viteza de mers a mulțimii | 1 m/s | ipoteză de demo (literatura dă 1 până la 1,5 m/s pentru mulțimi dense; 1 este capătul prudent) |
| Reacția după ordin | 90 de secunde (1,5 minute) | ipoteză de demo |
| Suprafața unei unități pătrate a dispunerii | 21 m² (dispunerea e un pătrat de 100 pe 100, perimetrul anunțat de circa 21 ha: 210.000 m² împărțiți la 10.000) | harta nu e la scară; orice suprafață și orice lungime este o estimare |
| Lungimea unei unități de dispunere | rădăcina pătrată din 21 (circa 4,583 m) | derivată |
| Partea utilă a unui sector (unde pot sta oamenii) | 40% din suprafață | ipoteză de demo (restul: alei, scenă, baruri, tribune, toalete, clădiri) |
| Lățimea porților | 12 m pentru o poartă al cărei nume conține „intrarea” (fără deosebire de majuscule), 4 m pentru una al cărei nume conține „fast”, 6 m pentru orice altă poartă; verificarea „fast” se face întâi | ipoteză de demo (harta oficială nu dă lățimi) |
| Numărul maxim de trasee în plan | 6 | |
| Praguri de pornire | atenție 1,8, acțiune 1,9, oprire intrări 2,05 persoane pe m² | demo: circa 84%, 89% și 96% din capacitatea simulată a unui sector; o seară liniștită (70 la 80%) nu ridică nimic |
| Limitele pragurilor | atenție 0,5 la 3; acțiune 0,75 la 3,5; oprire intrări 1 la 4; decalaj minim 0,1 între trepte | 4 persoane pe m² este limita de stat în picioare în siguranță folosită în ghidurile de mulțime |
| Valabilitatea unei confirmări | 2 minute | |
| Valabilitatea anunțului de evacuare | 60 de minute (se scurtează la încheiere) | |
| Valabilitatea anunțului „Evacuarea s-a încheiat” | 15 minute | |
| Cerere către om: valabilitate | minutele rotunjite în sus ale planului plus 5 | |
| Oameni cerși la fiecare poartă folosită | cel mult 2 din „Securitate și pază” și cel mult 2 din „Crowd management” | |
| Oameni cerși la un sector evacuat parțial | cel mult 2 din „Crowd management” pe sector | |
| Viteza maximă a exercițiului | 30 | |

### 4.7 Anunțul de artist, decizia, sarcina, alegerea fanului

**Anunț de artist** (colecția `reports`, cheia id-ul):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | identificator generat (uuid) | da | | `9bed5b5f-…` |
| `act` | text, id-ul actului din legături | da | Numele actului fără diacritice, cu litere mici, grupuri de alte caractere înlocuite cu liniuță, fără liniuțe la capete | `trupa-nisipul-canta` |
| `act_name` | text | da | Numele din program | „Trupa Nisipul Cântă” |
| `slot_id` | text | da | Intervalul din program al actului (primul care nu e anulat) | `slot:2027-07-08-mare-nisip` |
| `kind` | `intarziere` sau `anulare` | da | | `anulare` |
| `minutes` | număr întreg 5 la 360 sau nul | da | Doar la `intarziere` | nul |
| `reason` | `transport`, `sanatate`, `tehnic`, `altul` sau nul | da | Doar la `anulare` | `transport` |
| `note` | text, cel mult 300 de caractere, fără spații la capete | da (poate fi gol) | Nota artistului | „Autocarul s-a defectat.” |
| `created_at` | moment ISO | da | | |
| `status` | `nou`, `in_lucru`, `rezolvat` | da | `nou` la creare; `in_lucru` după hotărâre; `rezolvat` când toate sarcinile sunt gata | `nou` |
| `decision` | decizia (mai jos) sau nul | da | | nul |

**Decizia** (în câmpul `decision`): `option` (id-ul variantei), `option_kind` (`muta`, `alt_interval`, `inlocuieste`, `anuleaza`), `option_label` (textul variantei), `fan_choices` (lista alegerilor oferite, în ordinea `alta_zi`, `beneficiu`, `rambursare`), `by` (cine a hotărât: `organizator:demo`), `at`, `tickets_notified` (număr).

**Sarcină de echipă** (colecția `team_tasks`):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text: `teamtask:<id raport>:<echipa>:<număr de la 1 în cadrul echipei>` | da | | `teamtask:9bed…:suport:2` |
| `report_id` | text | da | Anunțul din care vine | |
| `team` | `transport`, `tehnic`, `comunicare`, `suport` | da | | `suport` |
| `title` | text | da | Titlul, construit din fapte (5.10.3) | „Răspunde fanilor cu bilet de o zi pentru 2027-07-08: 5 bilete anunțate” |
| `status` | `de_facut`, `preluat`, `gata` | da | | `de_facut` |
| `taken_by` | text sau nul | da | Cine a preluat prima dată | `echipa:demo` |
| `created_at` | moment ISO | da | | |
| `done_at` | moment ISO sau nul | da | | nul |

**Alegerea fanului** (colecția `choices`, cheia `<id raport>|<cod de bare>`): `report_id`, `barcode`, `choice` (`alta_zi`, `beneficiu`, `rambursare`), `detail` (ziua în format an-lună-zi, id-ul beneficiului sau cuvintele fanului pentru rambursare; cel mult 300 de caractere), `at`, `case_id` (cazul de suport deschis de o rambursare, altfel nul).

**Notificare cu alegeri** (în colecția `notifications`, [19](19-logistica-program.md)): pe lângă câmpurile obișnuite (`id` de forma `notification:<uuid>`, `fan_id`, `barcode`, `text`, `created_at`, `read` fals) poartă `incident` cu `report_id` și `choices` (lista alegerilor oferite). O notificare fără alegeri (la o întârziere) nu are `incident`.

**Caz de suport** deschis de o rambursare ([20](20-recomandari-suport.md), colecția `cases`): `id` (uuid), `barcode`, `question`, `intent` „refund”, `facts` (o listă cu un fapt: „Bilet” cu numele biletului, sursă câmpul `name` al biletului), `status` „open”, `reason` „needs_human”, `created_at`, `closed_at` nul.

**Rând din programul public** (rezultatul funcției „programul public”): zile, în fiecare zi scene, în fiecare scenă intervale cu `id`, `act`, `start` și `end` (ora, `HH:MM`), `status` (`normal`, `modificat`, `anulat`), `note` (sau nul).

### 4.8 Datele demo exacte

Datele care urmează sunt cele pe care se sprijină testele din secțiunea 7. Seria completă este în [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (secțiunile 4.10 „Program de test” și produsul de o zi, 4.8 beneficiile, 4.12 structura evenimentului); aici sunt doar valorile de care are nevoie acest modul, iar cifrele de populare ale terenului la 22:14 vin din telemetria din [08](08-event-control.md).

#### 4.8.1 Terenul siguranței

Momentul de referință al testelor de siguranță este **9 iulie 2026, 22:14** (câmpurile UTC sunt ora de pe perete). Ceasul de control este cel real al testului (fără decalaj).

| Sector (`id`) | Nume | Dreptunghi în dispunere (x0, z0, x1, z1) | Suprafață estimată (m²) | Utilă (m²) |
|---|---|---|---|---|
| `sector-1` | Zona Beach, Please! Stage | 4, 55, 40, 92 | 27.972 | 11.189 |
| `sector-2` | Zona Nibiru Arena | 40, 58, 68, 92 | 19.992 | 7.997 |
| `sector-3` | Centru și Food Corner | 34, 10, 72, 56 | 36.708 | 14.683 |
| `sector-4` | Zona Essence și est | 72, 8, 96, 58 | 25.200 | 10.080 |

Suprafața estimată = (x1 minus x0) înmulțit cu (z1 minus z0) înmulțit cu 21, rotunjită; utila = suprafața nerotunjită înmulțită cu 0,4, rotunjită (ex. sector-1: 36 × 37 × 21 = 27.972; × 0,4 = 11.188,8, adică 11.189).

| Poartă (`id`) | Nume | Poziție (x, z) | Lățime (m) | Capacitate pe minut |
|---|---|---|---|---|
| `poarta-1` | Intrarea de nord-vest | 2, 1 | 12 | 984 |
| `poarta-2` | Fast Lane nord-vest | 7, 5 | 4 | 328 |
| `poarta-3` | Intrarea de sud-est | 96, 93 | 12 | 984 |
| `poarta-4` | Fast Lane sud-est | 91, 90 | 4 | 328 |

| Scenă (`id`) | Nume | Poziție (x, z) | Sectorul ei (regula: cel mai mic sector care o conține, altfel cel mai apropiat) |
|---|---|---|---|
| `scena-1` | Beach, Please! Stage | 24, 79 | `sector-1` |
| `scena-2` | Essence Stage | 88, 18 | `sector-4` |
| `scena-3` | Nibiru Arena | 55, 81 | `sector-2` |
| `scena-4` | The Fool Stand-up Comedy | 74, 60 | `sector-4` |
| `scena-5` | Eclipse Music Spot | 59, 33 | `sector-3` |
| `scena-6` | The Bus | 30, 40 | `sector-3` |

Numele zonei unei scene este „<numele sectorului> (sectorul scenei <numele scenei>)”, de exemplu „Zona Essence și est (sectorul scenei Essence Stage)”. Sectorul unei scene vine din regula din [06 Structura și deciziile](06-structura-decizii.md) (aceeași regulă ca în Event Control).

Zonele care se pot evacua (în ordinea listei, 11 opțiuni): „Toată incinta” (`toata-incinta`); „Zona Beach, Please! Stage” (`sector-1`); „Zona Nibiru Arena” (`sector-2`); „Centru și Food Corner” (`sector-3`); „Zona Essence și est” (`sector-4`); „Sectorul scenei Beach, Please! Stage” (`scena-1`); „Sectorul scenei Essence Stage” (`scena-2`); „Sectorul scenei Nibiru Arena” (`scena-3`); „Sectorul scenei The Fool Stand-up Comedy” (`scena-4`); „Sectorul scenei Eclipse Music Spot” (`scena-5`); „Sectorul scenei The Bus” (`scena-6`). Ordinea: întâi toată incinta, apoi sectoarele ordonate după id (comparație numerică), apoi scenele ordonate după id.

#### 4.8.2 Densitatea la 22:14 (valorile implicite ale pragurilor)

| Sector | Oameni | Capacitate simulată | Suprafață utilă (m²) | Densitate (pers/m²) | Treaptă |
|---|---|---|---|---|---|
| `sector-1` | 17.661 | 24.200 | 11.189 | 1,58 | 0 (sub prag) |
| `sector-2` | 14.085 | 17.400 | 7.997 | 1,76 | 0 |
| `sector-3` | 17.292 | 31.500 | 14.683 | 1,18 | 0 |
| `sector-4` | 12.878 | 21.300 | 10.080 | 1,28 | 0 |

Sursa telemetriei este simularea (`people_basis` „simulat”). Cota de umplere la care se atinge fiecare treaptă (pragul înmulțit cu suprafața utilă, împărțit la capacitate): `sector-1`: 0,8322, 0,8785, 0,9478; `sector-2`: 0,8273, 0,8732, 0,9422; `sector-3`: 0,8390, 0,8856, 0,9556; `sector-4`: 0,8518, 0,8992, 0,9701 (pentru atenție, acțiune, oprire).

#### 4.8.3 Planul pentru `sector-1` la 22:14 (și pentru `scena-1`, identic în afara numelui zonei)

Zona: „Zona Beach, Please! Stage”; pentru `scena-1`: „Zona Beach, Please! Stage (sectorul scenei Beach, Please! Stage)”. Oameni 17.661 (simulat); capacitate totală 2.624 pe minut; timp 15,4 minute; reacție 1,5 minute.

| Traseu (poartă) | Lungime (m) | Mers (min) | Oameni | Capacitate/min | Lățime (m) | Gata la (min) |
|---|---|---|---|---|---|---|
| `poarta-1` Intrarea de nord-vest | 365 | 6,1 | 7.725 | 984 | 12 | 13,9 |
| `poarta-3` Intrarea de sud-est | 506 | 8,4 | 5.421 | 984 | 12 | 13,9 |
| `poarta-2` Fast Lane nord-vest | 347 | 5,8 | 2.673 | 328 | 4 | 13,9 |
| `poarta-4` Fast Lane sud-est | 499 | 8,3 | 1.842 | 328 | 4 | 13,9 |

Cele patru porți se deschid (`opens` adevărat). Ipotezele (cinci propoziții, în ordine): „Fluxul printr-o ieșire: 82 persoane pe metru de lățime pe minut pe teren plat (Green Guide, citat de sgsa.org.uk; ediția de verificat).”; „Lățimile porților (12 m intrările, 4 m culoarele Fast Lane) sunt ipoteze de demo: harta oficială nu le dă.”; „Viteza de mers 1 m/s și o reacție de 90 de secunde sunt ipoteze de demo.”; „Lungimile vin de pe harta ilustrată, care nu e la scară: sunt estimări din suprafața anunțată de 21 ha.”; „Nu se contează oamenii din afara sectoarelor evacuate.”.

Mutările de la 22:14 (10, toate din „Crowd management”): la acea oră sunt 10 oameni liberi în „Crowd management” și niciunul în „Securitate și pază” (în total 147 de oameni de tură liberi), deci planul nu are nicio mutare din „Securitate și pază”. Oamenii liberi depind de datele de structură și de ture ([06](06-structura-decizii.md), [08](08-event-control.md)):

| Post | Titlu | Titular | De la | La | Sarcina |
|---|---|---|---|---|---|
| `47b.6.1.1` | Steward front of stage | Emanuel Izvoraș | The Bus (`scena-6`) | Intrarea de nord-vest | Ghidează publicul spre Intrarea de nord-vest, fără să oprești fluxul |
| `47a.1.1.1` | Steward | Anamaria Zburdalnic | Zona Beach, Please! Stage (`sector-1`) | Intrarea de nord-vest | la fel |
| `47b.3.1.1` | Steward front of stage | Nicoleta Ghiocelu | Nibiru Arena (`scena-3`) | Intrarea de sud-est | Ghidează publicul spre Intrarea de sud-est, fără să oprești fluxul |
| `47b.4.1.1` | Steward front of stage | Dorian Gâlgâitoru | The Fool Stand-up Comedy (`scena-4`) | Intrarea de sud-est | la fel |
| `47a.3.1.1` | Steward | Teodora Hățișanu | Centru și Food Corner (`sector-3`) | Fast Lane nord-vest | Ghidează publicul spre Fast Lane nord-vest, fără să oprești fluxul |
| `47b.1.1.1` | Steward front of stage | Sânziana Dumbrăvescu | Beach, Please! Stage (`scena-1`) | Fast Lane nord-vest | la fel |
| `47a.4.1.1` | Steward | Daria Ciripescu | Zona Essence și est (`sector-4`) | Fast Lane sud-est | Ghidează publicul spre Fast Lane sud-est, fără să oprești fluxul |
| `47a.2.1.1` | Steward | Maria Vântureanu | Zona Nibiru Arena (`sector-2`) | Fast Lane sud-est | la fel |
| `47b.5.1.1` | Steward front of stage | Paula Ițișoru | Eclipse Music Spot (`scena-5`) | Zona Beach, Please! Stage | Oprește accesul în zonă: nimeni nu mai intră |
| `47b.2.1.1` | Steward front of stage | Adrian Dăngănel | Essence Stage (`scena-2`) | Zona Beach, Please! Stage | la fel |

(Alegerea oamenilor este în 5.2.1: întâi câte doi din „Securitate și pază” la fiecare poartă folosită, apoi câte doi din „Crowd management” la fiecare poartă, apoi câte doi din „Crowd management” la sectorul evacuat. Un om nu se alege de două ori. La 22:14 cei 10 oameni liberi din „Crowd management” sunt împărțiți exact așa: 8 la cele patru porți și 2 la sector.)

#### 4.8.4 Planul pentru `toata-incinta` la 22:14

Zona: „Toată incinta”; `sector_ids` = `sector-1`, `sector-2`, `sector-3`, `sector-4`; `whole_site` adevărat; oameni 61.916 (simulat; 17.661 + 14.085 + 17.292 + 12.878); capacitate totală 1.968 pe minut (două porți de 12 m folosite); timp 32,8 minute. Se deschid doar `poarta-1` și `poarta-3`; `poarta-2` și `poarta-4` „rămân pregătite” (`opens` fals). Primele șase trasee, în ordinea oamenilor: `poarta-1` 7.236 oameni (350 m, 5,8 min mers, gata la 29,5 min); `poarta-1` 6.930 (365 m, 6,1, gata la 29,8); `poarta-3` 6.288 (506 m, 8,4, 31,8); `poarta-3` 5.704 (674 m, 11,2, 34,6); `poarta-3` 5.546 (294 m, 4,9, 28,3); `poarta-3` 5.493 (358 m, 6,0, 29,4). Mutări: patru stewarzi: Emanuel Izvoraș și Anamaria Zburdalnic spre Intrarea de nord-vest, Nicoleta Ghiocelu și Dorian Gâlgâitoru spre Intrarea de sud-est (nu există mutări de oprire a accesului la toată incinta). Ultima ipoteză este „La o evacuare a întregii incinte nu se contează oamenii din camping și parcări.”. Aceste cifre depind de toată rețeaua de alei din [07](07-harta-3d.md) 5.8.1; un constructor care obține alte numere pe alte alei trebuie să păstreze relațiile din 5.2 (nu cifrele exacte), cu excepția ordinii de mărime a testelor din secțiunea 7.

#### 4.8.5 O evacuare pornită la 22:14 de organizator (`sector-1`, „aglomerație”) și încheiată la 22:24

Pornire la 22:14: întrebarea de confirmare este „Confirmi evacuarea „Zona Beach, Please! Stage”, motiv: Aglomerație periculoasă? Se mută 17.661 de oameni (estimare simulată), timp estimat 15,4 minute. Decizia aparține responsabilului de siguranță.”. Se creează: evacuarea `evacuare-001` (`started_by` „Organizator”); decizia `decizie-0001` (postul care propune și hotărăște este `F5`, „Manager Event Control”); anunțul `anunt-0001` cu decizia `decizie-0002`; zece cereri `cerere-0002` … `cerere-0011` (numărătorul cererilor și al anunțurilor este același, de aceea prima cerere este 0002); înștiințarea către participanți urgentă, valabilă până la 23:14. Cererile sunt valabile 21 de minute (15,4 rotunjit în sus, 16, plus 5) și sunt marcate „simulat” (răspunsurile vin la 2 până la 4 secunde după cerere, fix pentru fiecare om).

La 22:24 (10 minute mai târziu), întrebarea de încheiere este „Confirmi încheierea evacuării „Zona Beach, Please! Stage”? Zona se consideră sigură, iar anunțul către participanți se retrage.”. După confirmare: anunțul de evacuare se scurtează până la 22:24; decizia de încheiere este `decizie-0003`; se trimite anunțul „Evacuarea s-a încheiat” (`anunt-0012`, informare, 15 minute, zona `sector-1`) cu decizia `decizie-0004`.

Progresul planului de 15,4 minute (reacția 1,5): după 0, 1 și 1,5 minute: în zonă 1, pe drum 0, ieșiți 0; la 3 minute: 0,936 / 0,064 / 0; la 5: 0,705 / 0,295 / 0; la 8: 0,257 / 0,598 / 0,145; la 10: 0,044 / 0,538 / 0,418; la 12: 0 / 0,281 / 0,719; la 14: 0 / 0,056 / 0,944; la 15,4: 0 / 0 / 1 (și `done` adevărat).

#### 4.8.6 Datele pentru anunțul unui artist (ediția 2027 din „Program de test”)

Din [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) 4.10 și 4.6.2. Momentul testelor de incident este **26 noiembrie 2026, 12:00 UTC** (ora la care s-au semănat datele demo; ziua nu contează pentru reguli).

- Actul din exemple: „Trupa Nisipul Cântă” (id în legături `trupa-nisipul-canta`), intervalul `slot:2027-07-08-mare-nisip`, scena Beach, Please! Stage, 8 iulie 2027, 21:30 până la 23:00. Transporturile lui: `transport:08-tur` „Autocar spre Trupa Nisipul Cântă” plecare 2027-07-08T20:30, și `transport:08-retur` „Autocar de întoarcere, seara de 8 iulie” plecare 2027-07-08T23:15. Sarcinile lui deschise (3): „Probă de sunet pentru Trupa Nisipul Cântă”, „Primirea și cazarea trupei Trupa Nisipul Cântă”, „Pregătirea camerei de backstage și a cinei pentru Trupa Nisipul Cântă”. Materialul de campanie legat de interval: „Interviu cu Trupa Nisipul Cântă (exemplu)”.
- Bilete de o zi pentru 8 iulie: cinci (comenzile SCN-000004 la SCN-000008, produsul `PROGRAM_TEST_BILET_ZI_0708`, e-mailurile `cezar.albu`, `dana.preda`, `emil.rusu`, `flavia.nistor`, `gabi.tudose`, toate la `@example.test`). Codurile de bare sunt întâmplătoare la fiecare pornire; ordinea cerută de teste este ordinea numărului intern al biletului (de la 7 la 11).
- Alte zile ale programului: 7 iulie 2027 și 9 iulie 2027 (deci „altă zi” pentru un bilet de 8 iulie înseamnă exact aceste două, în ordine crescătoare).
- Beneficii de compensare cu stoc (id începe cu `benefit:program:`): `benefit:program:upgrade` „Upgrade de bilet (compensație pentru schimbarea programului)”, stoc 60; `benefit:program:credit` „Credit pe brățară (compensație pentru schimbarea programului)”, stoc 60. Alte beneficii (de exemplu `benefit:clipuri:upgrade`, stoc 1) nu sunt de compensare.
- Alte acte ale programului: „Formația Ceasul Verde” (7 iulie 19:00-20:15, Beach, Please! Stage), „Duo Umbrela Roșie” (7 iulie 20:00-21:00), „Fanfara Lunii Plate” (9 iulie 19:30-20:45).

Opțiunile pentru un anunț „nu mai pot ajunge” (motiv „transport”, nota „Autocarul s-a defectat.”) al „Trupei Nisipul Cântă”, în ordine: „Mută în alt interval liber: 7 iulie, 17:30, Beach, Please! Stage” (id `liber:2027-07-07T17:30`); „Mută în alt interval liber: 9 iulie, 18:00, Beach, Please! Stage” (id `liber:2027-07-09T18:00`); „Înlocuiește cu Formația Ceasul Verde” (id `inlocuieste:formatia-ceasul-verde`); „Înlocuiește cu Duo Umbrela Roșie” (id `inlocuieste:duo-umbrela-rosie`); „Anulează concertul” (id `anuleaza`). Fiecare are propoziția de impact „Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.”.
Opțiunea pentru o întârziere de 30 de minute: o singură variantă, „Mută cu 30 de minute” (id `muta:30`, noua oră 2027-07-08T22:00), cu aceeași propoziție de impact. Pentru „Formația Ceasul Verde” cu 120 de minute: se suprapune, deci varianta este id `muta:210`, noua oră 2027-07-07T22:30, cu eticheta care conține „cel mai apropiat interval liber”.

Sarcinile după „Anulează concertul” cu toate cele trei alegeri (în ordinea la care le dă lista, adică după echipă alfabetic, apoi după număr): comunicare 1 „Publică anularea concertului „Trupa Nisipul Cântă” și actualizează programul public”; comunicare 2 „Actualizează 1 materialul de campanie legat de „Trupa Nisipul Cântă””; suport 1 „Răspunde fanilor cu bilet de o zi pentru 2027-07-08: 5 bilete anunțate”; suport 2 „Analizează cererile de rambursare: le hotărăște un om, nimic nu se rambursează automat”; tehnic 1 „Scoate „Trupa Nisipul Cântă” din planul de scenă și de sunet, scena Beach, Please! Stage”; transport 1 „Anulează sau reprogramează „Autocar spre Trupa Nisipul Cântă”: concertul „Trupa Nisipul Cântă” nu mai are loc”; transport 2 „Anulează sau reprogramează „Autocar de întoarcere, seara de 8 iulie”: concertul „Trupa Nisipul Cântă” nu mai are loc”. Șapte sarcini.

Înștiințarea de pe bilet pentru anulare cu cele trei alegeri: „Concertul „Trupa Nisipul Cântă” de pe scena Beach, Please! Stage, 8 iulie, 21:30, nu va mai avea loc. Poți alege: să folosești biletul într-o altă zi din program; un beneficiu din partea festivalului (un upgrade sau un credit pe brățară, cât timp sunt în stoc); să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat. Alegerea o faci pe biletul tău.”.

Pentru o întârziere de 30 de minute (varianta `muta:30`, fără alegeri): șase sarcini: comunicare „Anunță noua oră a lui „Trupa Nisipul Cântă” pe canalele festivalului”; comunicare „Actualizează 1 materialul de campanie legat de „Trupa Nisipul Cântă””; suport „Răspunde fanilor cu bilet de o zi pentru 2027-07-08: 5 bilete anunțate”; tehnic „Mută proba de sunet și lumina pentru „Trupa Nisipul Cântă” la 8 iulie, 22:00”; transport „Reprogramează „Autocar spre Trupa Nisipul Cântă” la 8 iulie, 21:00”; transport „Reprogramează „Autocar de întoarcere, seara de 8 iulie” la 8 iulie, 23:45”. Înștiințarea: „Programul s-a schimbat: „Trupa Nisipul Cântă”, de pe scena Beach, Please! Stage, nu mai începe pe 8 iulie, 21:30, ci pe 8 iulie, 22:00.” (fără alegeri).

Pentru înlocuirea cu „Duo Umbrela Roșie” și alegerea „rambursare”: înștiințarea „Programul s-a schimbat: în locul lui „Trupa Nisipul Cântă”, pe scena Beach, Please! Stage, 8 iulie, 21:30, cântă „Duo Umbrela Roșie”. Poți alege: să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat. Alegerea o faci pe biletul tău.”; sarcinile: comunicare „Anunță că „Duo Umbrela Roșie” cântă în locul lui „Trupa Nisipul Cântă””; comunicare „Actualizează 1 materialul de campanie legat de „Trupa Nisipul Cântă””; suport „Răspunde fanilor cu bilet de o zi pentru 2027-07-08: 5 bilete anunțate”; suport „Analizează cererile de rambursare: le hotărăște un om, nimic nu se rambursează automat”; tehnic „Pregătește scena Beach, Please! Stage pentru „Duo Umbrela Roșie” (cerințe tehnice noi)”; transport „Verifică „Autocar spre Trupa Nisipul Cântă” pentru „Duo Umbrela Roșie”, care cântă în locul lui „Trupa Nisipul Cântă””; transport „Verifică „Autocar de întoarcere, seara de 8 iulie” pentru „Duo Umbrela Roșie”, care cântă în locul lui „Trupa Nisipul Cântă””. Etichetele autocarelor se schimbă în „Autocar spre Duo Umbrela Roșie”, iar titlurile sarcinilor care conțineau numele vechi se schimbă la fel.

### 4.9 Forma înregistrărilor scrise

#### 4.9.1 Intrările jurnalului de evenimente ([02](02-magazie-date.md) 4.5)

Toate au `synthetic` adevărat (sunt date de demonstrație).

| Tip | Actor | Subiect | Câmpurile `data` | Când |
|---|---|---|---|---|
| `siguranta.evacuation_asked` (pornire) | postul care cere, sau nul pentru proprietar și organizator | `evacuare:<id zonă cerută>` | `zone`, `reason`, `exercise`, `by`, `label` = „[Exercițiu: ]evacuarea „<zona>” a fost cerută, în așteptarea confirmării” | la cererea planului cu jeton reușită (5.3.1) |
| `siguranta.evacuation_asked` (încheiere) | la fel | `evacuare:<id evacuare>` | `evacuation_id`, `zone`, `exercise`, `by`, `label` = „[Exercițiu: ]încheierea evacuării „<zona>” a fost cerută, în așteptarea confirmării” | la cererea de încheiere |
| `siguranta.evacuation_started` | postul sau nul | `evacuare:<id evacuare>` | `evacuation_id`, `zone`, `reason`, `exercise`, `people`, `clear_minutes`, `by`, `decision_id`, `work_point_ids` (sectoarele), `label` = „[EXERCIȚIU: ]Evacuare pornită: <zona>” | la pornire |
| `siguranta.evacuation_ended` | la fel | la fel | `evacuation_id`, `zone`, `exercise`, `by`, `decision_id` (decizia de încheiere), `work_point_ids`, `label` = „[EXERCIȚIU: ]Evacuare încheiată: <zona>” | la încheiere |
| `siguranta.thresholds` | nul | `siguranta:praguri` | schimbare: `by`, `before` (cele trei praguri vechi), `after` (cele noi, rotunjite la două zecimale), `label` = „Praguri de densitate schimbate”; resetare: `by`, `after` (valorile de pornire), `label` = „Praguri de densitate puse înapoi pe valorile de pornire” | la schimbare și la resetare |
| `artist.reported` | `artist:<id act>` | `report:<id raport>` | `report_id`, `act`, `act_name`, `kind`, `minutes`, `reason`, `slot_id`, `note` | la un anunț de artist |
| `artist.report_replaced` | `artist:<id act>` | `report:<id raport vechi>` | `report_id`, `act` | când un anunț nou îl înlocuiește pe cel nehotărât |
| `incident.decided` | cine a hotărât (`organizator:demo`) | `report:<id raport>` | `report_id`, `act`, `act_name`, `kind` (felul variantei), `option`, `option_label`, `fan_choices`, `tasks` (număr), `tickets` (număr) | la hotărâre |
| `incident.notified` | la fel | `ticket:<cod de bare>` | `report_id`, `act_name`, `choices` | câte una pe bilet anunțat |
| `team.task_created` | la fel | `team:<echipa>` | `task_id`, `report_id`, `team`, `title` | câte una pe sarcină |
| `team.task_status` | cine a preluat sau terminat | `team:<echipa>` | `task_id`, `report_id`, `team`, `title`, `from`, `to`, `act` | la „Am preluat” și „Gata” |
| `incident.resolved` | cine a terminat ultima | `report:<id raport>` | `report_id`, `act`, `act_name` | când ultima sarcină devine „gata” |
| `fan.chose` | e-mailul cumpărătorului | `ticket:<cod de bare>` | `report_id`, `choice`, `detail` (gol pentru rambursare) | la alegerea unui fan |
| `support.escalated` | nul | `case:<id caz>` | `intent` „refund”, `reason` „needs_human”, `barcode` | la o rambursare |
| `support.notice` | cine a hotărât | `slot:<id interval>` | `act`, `from`, `to`, `fans` (cumpărători distincți), `tickets` | când o mutare e anunțată (la hotărâre, doar pentru „muta” și „alt interval”, dacă există bilete) |
| `slot.moved` / `slot.replaced` / `slot.cancelled` | cine a hotărât | `slot:<id interval>` | pentru mutare vezi [19](19-logistica-program.md); pentru înlocuire `from_act`, `act`; pentru anulare `act`, `starts_at` | cu schimbarea programului |

La pornirea unei evacuări apar și intrările altor module: o `decision.taken` cu `source` „evacuare” pentru decizia de pornire, o `decision.taken` cu `source` „anunt” și o `teren.announced` pentru anunț, câte o linie pentru fiecare cerere către om ([14](14-acreditari-poarta-teren.md), [08](08-event-control.md) EC-41). Ordinea la pornire: decizia evacuării, decizia și anunțul participanților, cererile, apoi `siguranta.evacuation_started`. Ordinea la încheiere: întrebarea de încheiere (`siguranta.evacuation_asked`), decizia de încheiere, decizia și anunțul „Evacuarea s-a încheiat” (doar pentru evacuare reală), apoi `siguranta.evacuation_ended`.

Cum arată aceste linii pe ecranele „Live” ale organizatorului ([02](02-magazie-date.md) 4.5, [08](08-event-control.md)): `siguranta.evacuation_asked`: titlul este `label`, detaliul „Se așteaptă confirmarea.”, legătura `/control`; `siguranta.evacuation_started` și `siguranta.evacuation_ended`: titlul este `label`, detaliul „<cine, cel mult 80 de caractere>. Decizia aparține responsabilului de siguranță.”, legătura `/control`; `siguranta.thresholds`: titlul `label`, detaliul cine (cel mult 80 de caractere), legătura `/control`. Doar organizatorul le vede; alte roluri nu primesc nimic. Pentru incidentul unui artist, în aceleași ecrane: `artist.reported`: titlul „<artist> nu mai poate ajunge” sau „<artist> întârzie <timp>”, detaliul „Motiv: <motiv>. Hotărăște ce se întâmplă mai departe.” (fără partea cu motivul la o întârziere), legătura `/consola/incident/<id raport>` (pentru artistul actului: „Anunțul tău a ajuns la organizator” cu detaliul „Primești răspunsul aici, imediat ce hotărăște.”, legătura spre pagina lui); `incident.decided`: „Hotărârea a plecat la echipă” cu detaliul „<eticheta variantei>. <n sarcină|sarcini>, <n bilet anunțat|bilete anunțate>.” pentru organizator, „Sarcini noi de la organizator” („<n sarcină nouă|sarcini noi> pentru „<artist>”.”) pentru echipă, „Organizatorul a hotărât” pentru artist, „Programul s-a schimbat” pentru clienți (doar la anulare și înlocuire); `incident.notified`: pentru clientul biletului „Mesaj pentru biletul tău” cu „Programul s-a schimbat pentru „<artist>”. Poți alege ce faci mai departe.”; `team.task_status`: „Sarcină preluată” sau „Sarcină terminată” cu detaliul „<echipa>: <titlul, cel mult 90 de caractere>”; `incident.resolved`: „Incident rezolvat” („Echipele au terminat tot pentru „<artist>”.” pentru organizator, „Toate sarcinile pentru „<artist>” sunt gata.” pentru echipă, „Totul e rezolvat” pentru artist); `fan.chose`: „Un fan a ales” (organizator) sau „Alegerea ta a fost înregistrată” (clientul biletului) cu eticheta alegerii. Rândurile `team.task_created` sunt „liniștite” pentru echipă și organizator.

#### 4.9.2 Decizia evacuării din registrul de decizii ([06](06-structura-decizii.md))

La pornire: `what` „[EXERCIȚIU: ]Evacuare: <zona>”; `where_work_point_id` primul sector al planului (sau primul punct de lucru dacă acela lipsește); `proposed_by_post_id` și `decided_by_post_id` același post (cel care a pornit, sau, pentru proprietar și organizator, postul „Manager Event Control”, ori „Director general” dacă acela lipsește; dacă niciunul nu există, decizia nu se scrie și `decision_id` rămâne nul); `based_on` „Motiv: <eticheta motivului>[, <textul motivului>]. Plan calculat de platformă: <oameni> oameni, <n> trasee, <minute> minute (ipoteze de demo).” (oamenii fără separator de mii, minutele cu virgulă); `options`: două variante, prima cu eticheta egală cu `what` și consecința „Se deschid <n> porți, se mută <m> oameni, participanții primesc un anunț.” (n porțile care se deschid, m numărul de mutări), a doua „Nu evacua” cu consecința „Nu se schimbă nimic; zona rămâne cu publicul în ea.”; `chosen` egal cu `what`; `why` „Pornită de <cine>[: <textul motivului>]. Hotărârea aparține responsabilului de siguranță.”; `tasks` cele mutările ca „<titular>: <sarcina>” (cel mult 20); `changed` „evacuare pornită”; `source` „evacuare”; `by` cine a pornit.
La încheiere: `what` „[EXERCIȚIU: ]Încheiere evacuare: <zona>”; `based_on` „Evacuarea a ținut <n> minute.” (minute întregi, rotunjite); `options`: eticheta egală cu `what` cu consecința „Zona se consideră sigură; echipele se întorc la posturi; anunțul se retrage.” și „Continuă evacuarea” cu „Evacuarea rămâne în curs.”; `why` „Încheiată de <cine>.”; `changed` „evacuare încheiată”; `source` „evacuare”.
La decizia unui anunț de artist: `what` „<artist>: artistul a anunțat că nu mai poate ajunge” sau „<artist>: artistul a anunțat o întârziere de <timp>”; `where_work_point_id` punctul de lucru al scenei intervalului (sau `central` dacă nu se află); `proposed_by_post_id` postul „Artist liaison” (id de rezervă `23a.1.1.1`); `based_on` „Anunțul artistului <id raport>[, motiv: <motivul>].”; `options` toate variantele cu propoziția lor de impact; `decided_by_post_id` postul „Director artistic” (id de rezervă `F20`); `chosen` eticheta variantei alese; `why` „Hotărât de organizator în consolă, cu alegeri pentru fani: <alegerile separate prin virgulă>.” sau, fără alegeri, „Hotărât de organizator în consolă.”; `informed_post_ids` posturile „Artist Transport Manager” (`F25`), „Director tehnic” (`F28`), „Director comunicare” (`F75`), „Guest Services Manager” (`F56`); `tasks` titlurile sarcinilor; `changed` „<eticheta variantei>. <n bilet anunțat|bilete anunțate>, <m sarcină|sarcini> pentru echipe.”; `source` „incident”; `by` cine a hotărât. În datele demo: `F5` „Manager Event Control” (Maria Hățișanu).

#### 4.9.3 Anunțul și cererile evacuării ([14](14-acreditari-poarta-teren.md))

Anunțul de la pornire: titlul „[EXERCIȚIU · ]Evacuare” plus, pentru o zonă care nu e toată incinta, „: <zona>”, tăiat la 60 de caractere; textul pentru exercițiu „Aceasta este o simulare, nu o urgență reală. Se exersează evacuarea: <zona>.”, altfel „Evacuare în curs. Urmează indicațiile echipelor și mergi calm spre ieșirea indicată, fără să alergi.”; ținta „toți” pentru toată incinta sau primul sector al planului; gravitatea „urgent”; valabilitate 60 de minute; trimis de cine a pornit, prin „ecran”. Anunțul de la încheiere (doar evacuare reală): titlul „Evacuarea s-a încheiat”, textul „Zona e din nou sigură. Poți reveni la program.”, gravitatea „info”, 15 minute, aceeași țintă. Un exercițiu nu lasă niciun anunț nou la încheiere.
Cererile către oameni: una pe om din plan; `issue_key` „evacuare:<id evacuare>”, destinația `to_work_point_id` a mutării, plecarea `from_work_point_id`, `by_label` „[EXERCIȚIU: ]<cine a pornit>”, valabilitate minutele planului rotunjite în sus plus 5.

## 5. Reguli

### 5.1 Reguli numerotate

**SIG-01.** **Cine poate planifica, porni și opri o evacuare.** Proprietarul și organizatorul întotdeauna. O sesiune de post numai dacă postul ei este un șef de siguranță (SIG-03) și sesiunea este vie (SIG-02). Orice alt rol (client, artist, echipă, marketing), un post care nu e șef de siguranță, un post inexistent și lipsa sesiunii: nu. Regula se verifică în logică la fiecare dintre cele patru operații de scriere (cerere de pornire, confirmare de pornire, cerere de încheiere, confirmare de încheiere), la planificare și la schimbarea pragurilor; refuzul este codul `NEAUTORIZAT` cu textul „Doar proprietarul, organizatorul și șeful siguranței pot porni sau opri o evacuare.” (pentru schimbarea pragurilor și pentru planificare prin API, refuzul vine de la poartă, vezi SIG-05).

**SIG-02.** **Sesiunea de post trebuie să fie vie.** Un post nu poate evacua dacă linkul de post al sesiunii nu mai e valid în momentul acesta (expirat sau revocat; regula de „sesiune vie” este cea din [14 Acreditări, poartă și oameni pe teren](14-acreditari-poarta-teren.md) și din [01 Poarta, roluri, QR](01-poarta-roluri-qr.md)).

**SIG-03.** **Cine este șef de siguranță.** Un post este șef de siguranță dacă (a) nivelul lui este „șef de departament” și departamentul lui este „Securitate și pază” (`dep-46`) sau „Crowd management” (`dep-47`), sau (b) nivelul lui este „director de direcție” și direcția lui este direcția departamentului „Securitate și pază”. Nu este șef de siguranță: un post de execuție, un șef al oricărui alt departament (de exemplu „Director medical”, `F49`, sau „Trezorier-șef”, `F14`), un post inexistent. În datele demo sunt exact trei: `F46`, `F47`, `D7`.

**SIG-04.** **Dreptul din vedere.** Vederea de control spune `can_evacuate` astfel: pentru o sesiune fără post (proprietar sau organizator) adevărat dacă domeniul ei este total; pentru o sesiune de post adevărat dacă postul este șef de siguranță. Doar dacă este adevărat, vederea poartă lista zonelor (`targets`); altfel lista este goală.

**SIG-05.** **Poarta operațiilor.** Cele șase operații (`scena_evacuationPlan`, `scena_evacuationAsk`, `scena_evacuationConfirm`, `scena_evacuationEndAsk`, `scena_evacuationEndConfirm`, `scena_setDensityThresholds`) sunt refuzate cu 403 oricărui post al cărui domeniu nu spune „poate evacua”, oricărui client, artist, echipă și fără sesiune (în tabelul de operații din [../05-roluri-si-acces.md](../05-roluri-si-acces.md)). Refuzul se face înainte de logică și nu lasă nicio urmă în date.

**SIG-06.** **Evacuarea se pornește și se oprește doar în prezent.** Interfața dezactivează butoanele care scriu cât ecranul privește alt moment decât „acum” și spune de ce; QM, când e cerută o evacuare cu ecranul pe alt moment, aduce ecranul înapoi la prezent (cursorul devine nul) și cere confirmarea obișnuită, fără să pornească nimic în acea tură. Serverul acționează mereu la ceasul de control de acum, nu la momentul privit.

**SIG-07.** **Calculul planului nu scrie nimic.** `scena_evacuationPlan`, afișarea panoului și interogarea de control cu o evacuare în ea lasă numărul de scrieri în magazie exact zero. Cererea de pornire (primul pas) scrie doar linia de jurnal „cerută”.

**SIG-08.** **Zona.** Se poate cere: `toata-incinta` (toate sectoarele care au dreptunghi, ordonate natural după id), un sector care are dreptunghi, sau o scenă (care stă pentru sectorul ei, cu numele „<sector> (sectorul scenei <scena>)”). Orice altă țintă (o poartă, un bar, un id necunoscut) sau un sector fără dreptunghi este refuzat cu `ZONE_NOT_FOUND`: „Zona aleasă nu există sau nu are un sector pe hartă.”. Dacă terenul nu are nicio poartă: `NO_EXITS` „Terenul nu are nicio poartă, deci nu există ieșiri pe care să se calculeze un plan.”.

**SIG-09.** **Oamenii din plan.** Numărul de oameni al fiecărui sector este cel din telemetria momentului (modulul [08](08-event-control.md)), rotunjit la întreg și cel puțin 0; planul însumează sectoarele zonei. `people_basis` este „live” numai când sursa telemetriei este Live, altfel „simulat”. La „toată incinta” nu se numără oamenii din camping și parcări (nu sunt sectoare).

**SIG-10.** **Planul fără oameni.** Dacă în zonă nu e nimeni (de exemplu la ora 9:00, înainte de deschiderea porților), planul are tot trasee și porți: `people` este 0, traseele se desenează după ce poate trece fiecare poartă, cel puțin o poartă are `opens` adevărat, timpul este reacția plus timpul de mers al celui mai lung traseu folosit (fără coadă). Nu este eroare.

**SIG-11.** **Porți, lățimi, flux.** Capacitatea unei porți este lățimea ei înmulțită cu 82 de persoane pe minut. Lățimea vine din numele porții (4.6). Capacitatea afișată pe traseu și cea din `gates_open` sunt rotunjite la întreg; capacitatea totală este suma capacităților (nerotunjite) ale porților care apar pe traseele afișate, rotunjită.

**SIG-12.** **Motivele.** Exact șase, cu aceste etichete în română (și englezele din dicționar, 3.3.1): `exercitiu` „Exercițiu”, `incendiu` „Incendiu sau fum”, `furtuna` „Furtună puternică”, `securitate` „Amenințare de securitate”, `aglomeratie` „Aglomerație periculoasă”, `altul` „Alt motiv”. Orice altă valoare: `BAD_REASON` „Alege un motiv din listă.”. Motivul `altul` cere textul `reason_text` nevid după curățare: altfel `REASON_TEXT_REQUIRED` „Scrie motivul.”. Textul motivului se curăță: caracterele de control (coduri 0 la 31 și 127) devin spații, spațiile repetate devin unul, se taie spațiile de la capete, se taie la 160 de caractere; un text care nu e șir devine gol. Textul se păstrează și pentru celelalte motive, dacă a fost dat.

**SIG-13.** **Exercițiul este marcat peste tot.** O evacuare cu motivul `exercitiu` are `exercise` adevărat. Pentru ea: întrebarea de pornire începe cu „EXERCIȚIU. ”; întrebarea de încheiere la fel; titlul bannerului, al panoului, al deciziei, al anunțului, al rândului din jurnal și titlul cererilor poartă marcajul (formele exacte în 4.9.2, 4.9.3 și 5.3.3); anunțul către participanți spune că e o simulare; la încheiere nu se trimite niciun anunț nou. Doar un exercițiu poate rula accelerat (SIG-28).

**SIG-14.** **Două confirmări, nimic fără ele.** O evacuare nu pornește și nu se încheie dintr-o singură cerere. Primul pas dă planul (la pornire), întrebarea și un jeton; al doilea pas cere jetonul înapoi. Un jeton nu e un drept: la al doilea pas dreptul din SIG-01 se verifică din nou.

**SIG-15.** **Jetonul de confirmare.** Un șir semnat (cu secretul sesiunilor, `SCENA_SESSION_SECRET`; fără parolă configurată, cu o cheie fixă de dezvoltare; fără configurare deloc: `NECONFIGURAT` „Site-ul nu este configurat.”) care poartă: cine l-a cerut (`owner` sau `<rol>:<sub>`), felul (`evacuare_start` sau `evacuare_end`), ce a fost cerut (la pornire: ținta, motivul, textul motivului; la încheiere: id-ul evacuării), întrebarea și expirarea (momentul cererii plus 2 minute). Este refuzat dacă: semnătura nu se potrivește (jeton modificat, altă cheie), a expirat, a fost cerut de altă sesiune (alt `owner` sau `<rol>:<sub>`, inclusiv alt post), are alt fel decât cel așteptat, e gol sau mai lung de 4000 de caractere. Refuzul este `CONFIRMARE_INVALIDA` („Confirmarea nu mai e valabilă. Cere din nou planul.” la pornire, „Confirmarea nu mai e valabilă. Cere din nou.” la încheiere). Un jeton valabil se poate folosi o singură dată: după o pornire sau o încheiere reușită, se scrie o marcă „folosit” legată de semnătura jetonului (păstrată 10 minute, secțiunea 4.1), iar o a doua folosire (chiar înăuntrul celor 2 minute, chiar după ce evacuarea pornită de jeton s-a încheiat) este refuzată cu `CONFIRMARE_FOLOSITA` „Confirmarea asta a fost deja folosită.”. Marca se scrie doar dacă acțiunea a reușit; o pornire care a eșuat (de exemplu pentru că între timp pornise alta) nu consumă jetonul. Un jeton de încheiere poartă id-ul evacuării pentru care a fost cerut și nu poate închide o altă evacuare, mai târzie.

**SIG-16.** **Un jeton aparține principalului, nu browserului.** Jetonul este legat de identitatea sesiunii (`organizator:<sub>` pentru organizator), nu de un browser anume: un al doilea browser cu aceeași autentificare de organizator îl poate confirma. Aceasta este comportamentul căutat; nu trebuie schimbat.

**SIG-17.** **O singură evacuare în curs.** Cât există o evacuare nesfârșită, cererea de pornire dă `ALREADY_ACTIVE` „O evacuare este deja în curs. Oprește-o întâi.”, iar pornirea efectivă (cu un jeton obținut înainte) dă `ALREADY_ACTIVE` „O evacuare este deja în curs.”. Cererea de încheiere fără evacuare în curs: `NOT_ACTIVE` „Nicio evacuare nu e în curs.”.

**SIG-18.** **Ce face pornirea, în ordine.** (1) verifică motivul, (2) verifică lipsa altei evacuări, (3) recalculează planul la momentul pornirii (planul din cerere nu se reutilizează), (4) scrie decizia în registru (dacă există un post care să o propună), (5) trimite anunțul urgent către participanți, (6) face cererile către oameni, (7) scrie evacuarea în stare, (8) scrie linia de jurnal „pornită”. Detaliile în 5.4. Dacă planul de la momentul pornirii nu mai e calculabil, pornirea eșuează cu eroarea planului și nu scrie nimic.

**SIG-19.** **Cine propune și cine hotărăște decizia evacuării.** Postul care a pornit (dacă pornirea e a unui post). Pentru proprietar și organizator (și pentru Regie), postul „Manager Event Control”, iar dacă nu există, „Director general” ([11](11-mesaje-jurnal.md) MES-06). Fără niciunul, decizia nu se scrie, `decision_id` rămâne nul, iar evacuarea pornește totuși. La pornirea de către QM, eticheta celui care a pornit are sufixul „, dat vocal, prin QM”, la fel în `started_by` și în motivul deciziei.

**SIG-20.** **Anunțul urgent.** Titlu, text, țintă și valabilitate ca în 4.9.3, trimis cu aceleași reguli ca orice anunț către participanți ([14](14-acreditari-poarta-teren.md)), dar fără protecția de duplicat de 60 de secunde (evacuarea folosește trimiterea simplă, nu cea de ecran). Anunțul este „urgent” și nu poartă nicio mențiune de simulare pentru o evacuare reală, chiar dacă sursa de date este Simularea.

**SIG-21.** **Cererile către oameni.** Mutările planului se grupează după destinație, în ordinea în care apar destinațiile în lista mutărilor; pentru fiecare destinație se face câte o cerere pentru fiecare om, cu `issue_key` „evacuare:<id evacuare>”, `by_label` „[EXERCIȚIU: ]<cine a pornit>” și valabilitate de minutele planului rotunjite în sus plus 5 minute. Cererile se răspund ca orice cerere către om: real când postul are `/eu` deschis, simulat altfel ([08](08-event-control.md) EC-41, EC-42). Numărul cererilor este egal cu numărul mutărilor.

**SIG-22.** **Evacuările păstrate.** Se păstrează cel mult 12, cele mai noi. Id-ul unei evacuări este „evacuare-” plus numărătorul `siguranta_seq` cu cel puțin 3 cifre, fără refolosire.

**SIG-23.** **Încheierea, în ordine.** (1) verifică evacuarea în curs (și că este cea din jeton), (2) scrie decizia de încheiere (dacă există post), (3) închide efectele (SIG-24), (4) marchează evacuarea ca încheiată (momentul, cine), (5) trimite anunțul „Evacuarea s-a încheiat” doar dacă nu e exercițiu, (6) scrie linia „încheiată”. Id-ul din jeton care nu mai e al evacuării în curs dă `NOT_ACTIVE` „Evacuarea asta nu mai e în curs.”.

**SIG-24.** **Ce se închide la încheiere.** (a) Trimiterile active ale evacuării (cele cu `issue_key` „evacuare:<id>” și `until` în viitor) primesc `until` egal cu momentul încheierii, deci oamenii se întorc la posturi. (b) Cererile cu același `issue_key`: o cerere fără răspuns primește `expires_at` egal cu momentul încheierii (dacă expira mai târziu); o cerere cu răspunsul „primit” al cărei timp scurs de la răspuns (minute rotunjite în sus) e mai mic decât valabilitatea ei își scurtează valabilitatea la acel timp (cel puțin 1 minut); alte cereri rămân. (c) Anunțul evacuării își scurtează `valid_until` la momentul încheierii. După încheiere nu rămâne nimic activ din evacuare: nicio trimitere, niciun anunț valabil, niciun banner.

**SIG-25.** **Evacuarea pe cursorul de timp.** O evacuare este „în vigoare” la un moment dacă a început la sau înainte de el și fie nu s-a încheiat, fie s-a încheiat după el. Pentru un moment dinaintea pornirii nu există evacuare; între pornire și încheiere există; după încheiere nu. Aceeași regulă dă bannerul, vederea și peretele. Evacuarea „activă” (pentru oprire și pornire) este cea fără `ended_at`, oricare ar fi momentul privit.

**SIG-26.** **Progresul zonei.** Un model, nu o măsurătoare (formulele în 5.6.2). Nimeni nu pleacă în timpul reacției; apoi zona se golește monoton până la timpul planului; la timpul planului zona e goală. Cotele „în zonă”, „pe drum”, „ieșiți” dau împreună 1 (toleranță 0,01). Textul spune „Model, nu măsurătoare”.

**SIG-27.** **Ce văd sesiunile.** Orice sesiune cu acces la vedere vede bannerul, zona, motivul, cine a pornit, progresul și planul (traseele, porțile, ipotezele). Mutările echipelor din plan (`moves`) le vede numai o sesiune care poate evacua sau al cărei domeniu este total; celelalte primesc `moves` gol. Fiecare post își vede oricum instrucțiunea lui pe `/eu`.

**SIG-28.** **Timpul accelerat.** Un exercițiu poate rula accelerat: `time_scale` între 1 și 30 (valoarea cerută se taie la aceste limite; exercițiul Regiei folosește 15). Timpul scurs al planului este timpul real scurs înmulțit cu `time_scale`; bannerul, panoul, harta și `/eu` folosesc acest timp, deci toate ecranele rămân de acord. O evacuare reală nu poate fi accelerată: `NOT_EXERCISE` „Doar un exercițiu poate rula accelerat.”; un id necunoscut: `NOT_ACTIVE` „Evacuarea nu există.”. Accelerarea nu se poate cere din interfață, doar prin Regie ([37](37-regie-scenarii.md)).

**SIG-29.** **Instrucțiunea fiecărui post.** Se calculează după regulile din 5.6.1, în ordinea: are o mutare; stă la o poartă din plan; stă în zonă; altfel nu are sarcină. Este o citire: nu scrie.

**SIG-30.** **Mutările echipelor.** Se aleg oameni liberi (de tură acum pe teren la ora de control, neocupați de altă trimitere, fără o cerere în așteptare) din „Securitate și pază” pentru deschiderea porților și din „Crowd management” pentru ghidarea fluxului și pentru oprirea accesului în zonă; fiecare om se alege cel mult o dată; la egalitate câștigă omul de execuție înaintea șefilor, apoi cel mai apropiat pe alei, apoi id-ul (5.2.1). Dacă nu sunt destui oameni liberi, mutările sunt mai puține: nu e eroare.

**SIG-31.** **Bannerul.** Aceeași componentă pe toate ecranele (3.2): acolo unde nu are loc motivul, nu se arată. Un exercițiu are marcajul „EXERCIȚIU · ” (EN „DRILL · ”) în titlu și chenarul punctat. Minutele sunt partea întreagă a timpului scurs, cel puțin 0.

**SIG-32.** **Cifrele sunt estimări de demo.** Fiecare plan poartă `note` și cinci ipoteze; fiecare întrebare de confirmare spune „Decizia aparține responsabilului de siguranță.”; fiecare ecran cu un plan spune că planul e de demo. Nu trebuie scoase.

**SIG-33.** **Suprafața și densitatea.** Suprafața estimată a unui sector este latura x înmulțită cu latura z (în unități ale dispunerii) înmulțită cu 21 m²; suprafața utilă este 40% din ea; ambele rotunjite la întreg; un sector fără dreptunghi nu are suprafață și nu apare în densitate. Densitatea este oamenii împărțiți la suprafața utilă (0 dacă suprafața utilă este 0). Valoarea afișată se rotunjește la două zecimale; treapta se calculează din valoarea nerotunjită.

**SIG-34.** **Treapta.** Treapta atinsă este 3 dacă densitatea este cel puțin egală cu pragul „oprire intrări”, altfel 2 dacă este cel puțin egală cu „acțiune”, altfel 1 dacă este cel puțin egală cu „atenție”, altfel 0. Egalitatea cu pragul atinge treapta. Etichetele: „Atenție”, „Acțiune”, „Oprire intrări”.

**SIG-35.** **Pragurile.** Trei numere în persoane pe m²: atenție între 0,5 și 3, acțiune între 0,75 și 3,5, oprire intrări între 1 și 4; fiecare treaptă cu cel puțin 0,1 peste cea de dinainte. Valorile se rotunjesc la două zecimale la salvare. Valorile de pornire: 1,8; 1,9; 2,05. Verificările și mesajele în 5.7.4.

**SIG-36.** **Fiecare schimbare de praguri e în jurnal.** La salvare, intrarea `siguranta.thresholds` poartă cine, pragurile de dinainte și cele noi; la resetare, cine și valorile de pornire. Pragurile refuzate nu scriu nimic și nu schimbă pragurile în vigoare. Resetarea pune `thresholds` pe nul.

**SIG-37.** **Cine schimbă pragurile.** Aceiași ca la evacuare (SIG-01): proprietar, organizator, șef de siguranță. Valoarea „editat de” este eticheta celui care a salvat („Proprietar”, „Organizator” sau „<titlul postului>, <titularul>”).

**SIG-38.** **Densitatea în Event Control.** Gravitatea unei probleme „sector aglomerat” este maximul dintre cea din umplere și treapta de densitate atinsă (atenție 1, acțiune 2, oprire intrări 3); un sector care a atins o treaptă dar nu are problemă din umplere primește o problemă cu gravitatea egală cu treapta. Titlul problemei spune „<sector> e plin în proporție de <p>%, <d> persoane pe m² (estimat), treapta „<treapta>”” când sectorul a atins o treaptă. Cu pragurile coborâte la 0,9; 2,5; 3, o seară liniștită (22:00) trece în „atenție” în cel mai aglomerat sector (gravitatea 1, titlul conține „treapta „Atenție”” și „estimat”). Regulile Event Control sunt în [08](08-event-control.md) EC-16; ele citesc din acest modul densitatea și treapta.

**SIG-39.** **Prognoza pe trepte.** Pentru un sector, prognoza „urmează” urmărește următoarea treaptă neatinsă: umplerea la care se atinge o treaptă este pragul înmulțit cu suprafața utilă, împărțit la capacitatea simulată a sectorului; prima treaptă (în ordinea atenție, acțiune, oprire) a cărei umplere e mai mare decât umplerea de acum devine limita urmărită, iar titlul spune „În aproximativ <n> min <sector> trece de <p>% (treapta „<treapta>”, <d> persoane pe m², estimat)”. Cheia problemei prognozate începe cu „urmeaza:”. Valorile pe sector pentru pragurile de pornire sunt în 4.8.2.

**SIG-40.** **Domeniul densității.** Rândurile de densitate din vedere sunt doar ale sectoarelor din domeniul sesiunii (total pentru proprietar și organizator; un post vede doar ce vede și în Event Control). Pragurile și „editat de” se văd întotdeauna.

**SIG-41.** **Cine vede lista incidentelor.** Lista (5.9) conține problemele deschise sau în care a acționat cineva, din domeniul sesiunii, și, doar pentru domeniul total, evacuările. Un post nu vede evacuările și nici cronologia unei evacuări (răspunsul este nul / „Incidentul nu există sau nu ține de partea ta.”).

**SIG-42.** **Cronologia este sortată după moment.** Intrările unei cronologii sunt ordonate crescător după momentul `at` (comparație pe text ISO); la același moment rămâne ordinea de inserare. Prima intrare a unei probleme este „Observat”. Nu există intrare din viitor față de momentul privit.

**SIG-43.** **Răspuns real sau simulat.** O intrare care vine din cererea către un om (trimis, confirmat, refuzat, ajuns) poartă `mode` „real” dacă cererea a fost reală (omul avea `/eu` deschis) și „simulat” altfel; celelalte intrări au `mode` nul. Exportul CSV scrie „simulat” sau „real” în ultima coloană și lasă gol pentru nul. Nota cronologiei spune că un răspuns „simulat” a venit de la ceas.

**SIG-44.** **Cronologia unei evacuări nu amestecă evacuările.** Întrebarea care a pornit evacuarea este cea mai nouă întrebare „cerută” a aceleiași zone, făcută cel mult 5 minute înainte de pornire, după pornirea oricărei evacuări anterioare, și fără `evacuation_id`; fiecare întrebare se folosește o singură dată. La două evacuări succesive ale aceleiași zone, fiecare cronologie are exact două intrări „cerută” (cea de pornire și cea de încheiere), exact o intrare „Încheiat”, și nicio intrare în afara intervalului de la 5 minute înainte de pornire până la 1 minut după încheiere.

**SIG-45.** **Exportul CSV al unui incident.** Antet „Incident;Ora;Pas;Cine;Ce s-a întâmplat;Răspuns”, separator „;”, rânduri terminate cu CRLF, fișier UTF-8 cu marca de ordine a octeților (BOM) la început, câte un rând pe intrare: titlul incidentului, momentul ISO complet, eticheta felului, cine, textul, „simulat”/„real”/gol. Numele fișierului: „scena-jurnal-incident-” plus cheia incidentului în care orice grup de caractere care nu e literă, cifră, liniuță sau liniuță jos devine o liniuță, tăiată la 60 de caractere, plus „.csv” (de exemplu „scena-jurnal-incident-evacuare-evacuare-001.csv”). Regulile de scriere a celulelor (ghilimele, prefix contra formulelor, virgulă zecimală pentru numere) sunt cele ale exporturilor din [17 Venituri, parteneri și raport](17-venituri-parteneri-raport.md).

**SIG-46.** **Anunțul unui artist: ce se acceptă.** Verificările, în ordine: actul există în program cu un interval neanulat (`ACT_NOT_FOUND`); felul este „intarziere” sau „anulare” (`BAD_KIND`); la întârziere, minutele sunt un număr întreg între 5 și 360 (`BAD_MINUTES`); la anulare, motivul este unul din „transport”, „sanatate”, „tehnic”, „altul” (`BAD_REASON`); nota are cel mult 300 de caractere după ce se taie spațiile de la capete (`NOTE_TOO_LONG`). La o întârziere, motivul se ignoră; la o anulare, minutele se ignoră. Mesajele exacte în 5.10.1. O eroare nu scrie nimic.

**SIG-47.** **Un anunț nou îl înlocuiește pe cel nehotărât.** Dacă actul are un anunț „nou” (fără hotărâre), anunțul nou îl șterge pe cel vechi (se scrie `artist.report_replaced`). Dacă anunțul actului este „în lucru”, anunțul nou este refuzat cu `ALREADY_DECIDED`. Dacă este „rezolvat”, se poate trimite unul nou. La un moment, actul are cel mult un anunț nerezolvat.

**SIG-48.** **Variantele organizatorului.** Un anunț nehotărât are variante calculate de Logistică, fiecare cu efectul ei; unul hotărât sau inexistent nu are niciuna. La o întârziere: varianta „Mută cu N minute” dacă mutarea cerută se poate face; altfel cel mai apropiat interval liber (cu pasul de 5 minute, până la 720 de minute în plus), cu eticheta care spune de ce; dacă nici așa nu se găsește, doar „Anulează concertul”. La o anulare: până la două intervale libere pe alte zile (cea mai apropiată zi întâi, ora cât mai apropiată de cea inițială), până la două acte fără alt concert în acea zi, apoi „Anulează concertul”, mereu ultima. Detaliile în 5.10.2.

**SIG-49.** **Hotărârea.** Verificările în ordine: anunțul există; este „nou”; varianta există între variantele de acum; alegerile pentru fani sunt cunoscute; o anulare are cel puțin o alegere. La orice eroare nu se schimbă nimic (nici programul, nici sarcinile, nici jurnalul). Hotărârea: schimbă programul, anunță biletele, face sarcinile, trece anunțul în „în lucru”, scrie jurnalul și decizia (5.10.3). O a doua hotărâre pentru același anunț: `ALREADY_DECIDED`.

**SIG-50.** **Doar biletele afectate sunt anunțate.** Se anunță biletele de o zi valabile în ziua intervalului (ziua dinaintea schimbării), indiferent de zi a noii ore. Un bilet de alt tip sau al altei zile nu primește nimic.

**SIG-51.** **Nicio promisiune de bani.** Nicio înștiințare, nicio sarcină, nicio confirmare și nicio întrebare a unui caz nu spune „îți returnăm”, „vei primi banii”, „banii înapoi” sau „garant”. Rambursarea este numai o cerere pe care o hotărăște un om; textul spune „nimic nu se rambursează automat”.

**SIG-52.** **Cel puțin o sarcină pe echipă.** Cele patru echipe (transport, tehnic, comunicare, suport) primesc fiecare cel puțin o sarcină la fiecare hotărâre; titlurile încep cu literă mare și se construiesc din fapte (5.10.3). Sarcinile pornesc în „de făcut”.

**SIG-53.** **Alegerea fanului.** O singură alegere pe bilet și înștiințare, doar dintre cele oferite, doar dacă biletul a primit o înștiințare cu alegeri, doar de proprietarul biletului. Alegerea nu se mai schimbă. Verificările în 5.10.4.

**SIG-54.** **Rambursarea este un caz de suport.** Alegerea „rambursare” deschide un caz de suport (intenție „refund”, motiv „needs_human”, stare „open”) și scrie `support.escalated`; nu mișcă bani și nu schimbă comenzile.

**SIG-55.** **Beneficiul scade stocul.** Alegerea „beneficiu” cere un beneficiu de compensare (id care începe cu „benefit:program:”) cu stoc mai mare ca 0 și scade stocul cu 1. Beneficiile care nu sunt de compensare sunt refuzate.

**SIG-56.** **Altă zi schimbă valabilitatea biletului.** Alegerea „alta_zi” cere o zi din program, alta decât ziua de acum a biletului, și setează ziua de valabilitate a biletului la ea; biletul apare apoi printre biletele de o zi ale zilei noi și dispare din cele ale zilei vechi.

**SIG-57.** **Sarcinile echipelor.** „Am preluat” trece o sarcină din „de făcut” în „preluat” și îl notează pe cel care a preluat (prima dată); „Gata” o duce în „gata” (cu momentul) chiar și direct din „de făcut”. O sarcină deja „gata” sau deja în starea cerută nu se schimbă și nu scrie nimic. Un id necunoscut: `TASK_NOT_FOUND`. Când ultima sarcină a unui anunț „în lucru” devine „gata”, anunțul devine „rezolvat”, se scrie `incident.resolved`, iar semnalul „Incident în lucru: <artist>” din „Ce arde azi” dispare ([09](09-consola-semnale-creier.md)).

**SIG-58.** **Cine face ce în incident.** Raportează: artistul actului (sau proprietarul). Hotărăște: organizatorul sau proprietarul. Citește anunțurile și variantele: organizatorul (și proprietarul). Preia și termină sarcini: echipa, organizatorul, proprietarul. Alege pe bilet: sesiunea care deține biletul (cumpărătorul) sau proprietarul. Orice altceva este refuzat cu `NEAUTORIZAT` „Rolul tău nu are voie să facă asta.”, iar nimic nu se schimbă.

**SIG-59.** **Programul public.** Zilele în ordine crescătoare, în fiecare zi scenele în ordine alfabetică, în fiecare scenă intervalele în ordinea timpului; scenele fără intervale în ziua respectivă se omit. Un interval mutat este „modificat”, cu nota „Înainte începea pe <ziua, ora>.”; un interval înlocuit este „modificat”, cu nota „În locul lui <actul>.”; un interval anulat este „anulat”, cu nota „Concertul nu mai are loc.”; unul neatins este „normal”, fără notă. Ora este în format „HH:MM”.

**SIG-60.** **Evacuarea prin QM este mereu confirmată.** QM nu pornește și nu oprește niciodată o evacuare în tura care o cere: spune planul și întreabă „Confirmi?”, iar abia „Da” în tura următoare o face, o singură dată ([10 QM](10-qm.md), QM-12). Ce face QM aici folosește aceleași reguli (SIG-01, SIG-12, SIG-17, SIG-18) și scrie `started_by` cu sufixul „, dat vocal, prin QM”.

**SIG-61.** **Citirile nu scriu.** Interogarea de control, lista incidentelor, cronologia, programul public și vederea artistului nu scriu nimic în magazie.

**SIG-62.** **Limba.** Domeniul răspunde o singură dată, în română. Ecranul (sau QM, pentru cine întreabă în engleză) pune textul în engleză prin glosarul din 5.12; un text pe care glosarul nu îl cunoaște (nume proprii, text scris de un om) rămâne neschimbat. Cuvintele interfeței vin din dicționarele din secțiunea 3.

**SIG-63.** **Resetarea.** „Pornește de la zero” golește colecția `siguranta` (nicio evacuare, praguri de pornire), împreună cu grupa „control” ([04](04-start-reset.md) 4.1.1). Anunțurile de artist, sarcinile și alegerile se golesc cu resetarea colecțiilor lor ([02](02-magazie-date.md)).

### 5.2 Calculul planului, pas cu pas

Intrare: ținta (SIG-08) și momentul. Rezultat: planul din 4.3, sau eroare. Nu se scrie nimic.

1. **Zona.** Se află sectoarele (SIG-08). Se iau toate porțile terenului (punctele de tip „poartă”), ordonate natural după id. Fără sectoare: `ZONE_NOT_FOUND`; fără porți: `NO_EXITS`.
2. **Oamenii.** Telemetria momentului dă oamenii fiecărui sector (SIG-09); `people` este suma.
3. **Drumul.** Pentru fiecare sector și fiecare poartă se ia drumul pe alei de la mijlocul dreptunghiului sectorului (media lui x0 și x1, media lui z0 și z1) la poziția porții, ca listă de puncte ale pătratului dispunerii, folosind graful aleilor din [07 Harta 3D](07-harta-3d.md) 5.8.1 (drumul în linie dreaptă când un capăt nu e aproape de o alee). Lungimea în metri este lungimea liniei frânte în unități înmulțită cu rădăcina pătrată din 21; mersul în minute este lungimea în metri împărțită la 1 și la 60.
4. **Capacitățile.** Capacitatea porții j este lățimea ei înmulțită cu 82.
5. **Mersul mediu spre o poartă.** Pentru poarta j, mersul mediu este media mersului sector-poartă, ponderată cu oamenii fiecărui sector; dacă nu e nimeni în zonă, este mersul primului sector spre poarta j.
6. **Timpul T.** Cel mai mic număr de minute T (de la momentul în care oamenii încep să meargă) pentru care porțile pot trece toți oamenii, știind că poarta j începe să treacă oameni abia după ce primii au ajuns la ea: suma după porți a capacității porții înmulțită cu maximul dintre 0 și (T minus mersul mediu spre poartă) trebuie să fie cel puțin egală cu `people`. Se caută prin înjumătățire, în 60 de pași, între 0 și (cel mai lung mers mediu plus oamenii împărțiți la cea mai mică capacitate, cel puțin 1, plus 1). Fără oameni sau fără porți, T este 0.
7. **Împărțirea oamenilor.** Pentru fiecare sector i, oamenii lui se împart între porți proporțional cu ponderea porții: capacitatea porții înmulțită cu maximul dintre 0 și (T minus mersul sector-poartă), iar când T este 0, doar capacitatea. Dacă suma ponderilor e 0, toți oamenii sectorului merg la prima poartă. Rezultă, pentru fiecare pereche sector-poartă, un număr de oameni și o fracție din oamenii sectorului (fracția oamenilor dacă sunt oameni, altfel fracția ponderilor). Încărcarea porții este suma oamenilor trimiși la ea din toate sectoarele.
8. **Traseele.** Se păstrează perechile cu fracția cel puțin 0,03 și (când există oameni în zonă) cu cel puțin 3% din oamenii zonei. Se ordonează după oamenii descrescător, apoi fracția descrescător, apoi indicele sectorului, apoi indicele porții, și se păstrează primele 6. Pentru fiecare: poarta, drumul, lungimea rotunjită, mersul rotunjit la o zecimală, oamenii rotunjiți, capacitatea porții rotunjită, lățimea, și `clear_minutes` = mersul perechii plus încărcarea porții împărțită la capacitatea porții, rotunjit la o zecimală.
9. **Porțile.** `gates_open` are toate porțile, cu `opens` adevărat pentru cele care apar pe cel puțin un traseu păstrat. `total_capacity_per_min` este suma lățime × 82 a porților cu `opens` adevărat.
10. **Timpul.** `clear_minutes` este reacția (1,5) plus T, rotunjit la o zecimală; `reaction_minutes` este 1,5.
11. **Ipotezele și nota.** Cele cinci propoziții din 4.8.3 (a cincea depinde de zonă: pentru toată incinta „La o evacuare a întregii incinte nu se contează oamenii din camping și parcări.”, altfel „Nu se contează oamenii din afara sectoarelor evacuate.”); numerele din prime trei propoziții vin din constantele din 4.6 (82; 12 și 4; 1 m/s; 90 de secunde). `note` este textul din 4.3.
12. **Mutările.** Se calculează după 5.2.1 și se pun în plan.

#### 5.2.1 Alegerea oamenilor din plan

Intrare: planul fără mutări și momentul. Oamenii liberi sunt oamenii de tură aflați pe teren la ora de control (regula „oameni pe teren” din [06](06-structura-decizii.md)), cu postul, departamentul, titlul, nivelul și locul în care se află. Ocupați sunt posturile care sunt acum trimise de o altă decizie ([08](08-event-control.md)). Distanța între două locuri este distanța pe alei din [10 QM](10-qm.md) (B65). Alegerea a n oameni dintr-un departament pentru o țintă: se exclud cei ocupați și cei deja la țintă; se păstrează cei din departamentul cerut cu distanță finită; se ordonează întâi cei de execuție, apoi ceilalți (șefii), apoi după distanță crescător, apoi după id (comparație numerică); se iau primii n; fiecare ales devine ocupat pentru restul calculului. Pașii, în ordine:

1. Pentru fiecare poartă care apare pe cel puțin un traseu (o dată pe poartă, în ordinea traseelor): 2 oameni din „Securitate și pază”, sarcina „Deschide <poarta> ca ieșire și ține culoarul liber”, destinația poarta.
2. Pentru fiecare poartă folosită, în aceeași ordine: 2 oameni din „Crowd management”, sarcina „Ghidează publicul spre <poarta>, fără să oprești fluxul”, destinația poarta.
3. Dacă zona nu e toată incinta: pentru fiecare sector al planului, 2 oameni din „Crowd management”, sarcina „Oprește accesul în zonă: nimeni nu mai intră”, destinația sectorul.

Fiecare mutare are postul, titlul, titularul (gol dacă lipsește), de unde (locul în care se afla), unde, sarcina.

### 5.3 Pornirea evacuării, pas cu pas

#### 5.3.1 Pasul 1: cererea (`scena_evacuationAsk`, butonul „Pornește evacuarea…”)

Intrare: `target`, `reason`, `reasonText` (opțional). Verificări, în ordine, oprire la prima: dreptul (SIG-01) → `NEAUTORIZAT`; motiv valid (SIG-12) → `BAD_REASON`; text pentru „altul” → `REASON_TEXT_REQUIRED`; nicio evacuare în curs → `ALREADY_ACTIVE` „O evacuare este deja în curs. Oprește-o întâi.”; planul se calculează (SIG-08 la SIG-11) cu erorile lui. Apoi: `exercise` este adevărat dacă motivul este „exercitiu”; se compune întrebarea (5.3.3); se semnează jetonul (SIG-15) cu felul `evacuare_start`; se scrie intrarea `siguranta.evacuation_asked` (4.9.1, forma „pornire”). Ieșire: `token`, `prompt`, `plan`, `exercise`. Nu s-a pornit nimic.

#### 5.3.2 Pasul 2: confirmarea (`scena_evacuationConfirm`, butonul „Confirm evacuarea” / „Confirm exercițiul”)

Intrare: `token`. Verificări în ordine: dreptul (`NEAUTORIZAT`); jetonul valid și de felul pornirii (`CONFIRMARE_INVALIDA`); jetonul nefolosit (`CONFIRMARE_FOLOSITA`); apoi pornirea efectivă (5.4) cu ținta, motivul și textul din jeton. La succes se scrie marca „folosit”. Ieșire: `id`, `zone`, `exercise`.

#### 5.3.3 Textul întrebării

„[EXERCIȚIU. ]Confirmi evacuarea „<zona>”, motiv: <eticheta motivului>? Se mută <n> de oameni (estimare <simulată|din Live>), timp estimat <m> minute. Decizia aparține responsabilului de siguranță.” `<n>` cu separator de mii românesc (17.661), `<m>` cu o zecimală și virgulă (15,4).

### 5.4 Ce face pornirea efectivă

1. Motiv valid, altfel `BAD_REASON`; nicio evacuare în curs, altfel `ALREADY_ACTIVE` „O evacuare este deja în curs.”; planul se recalculează la momentul acesta, cu erorile lui.
2. Se curăță textul motivului; id-ul nou (`siguranta_seq` plus 1, „evacuare-001”); eticheta „EXERCIȚIU: ” pentru exercițiu.
3. Decizia (4.9.2), dacă există un post care o propune (SIG-19).
4. Anunțul către participanți (4.9.3): titlul „[EXERCIȚIU · ]Evacuare[: <zona>]” tăiat la 60 de caractere; ținta „toți” la toată incinta, altfel primul sector al planului; gravitatea „urgent”; 60 de minute. Dacă anunțul nu se poate trimite, `announcement_id` rămâne nul și pornirea continuă.
5. Cererile către oameni (SIG-21).
6. Evacuarea se scrie la sfârșitul listei din `siguranta` (se păstrează ultimele 12) cu `started_at` momentul acesta, `started_by` eticheta, `plan`, `request_ids`.
7. Linia de jurnal `siguranta.evacuation_started` (4.9.1).
Ieșire: evacuarea. După pornire, bannerul apare pe toate ecranele la următoarea citire (cel mult câteva secunde); pe Event Control apare imediat (panoul reîncarcă vederea).

### 5.5 Încheierea, pas cu pas

**Pasul 1** (`scena_evacuationEndAsk`, butonul „Încheie evacuarea”): dreptul (`NEAUTORIZAT`); există o evacuare în curs (`NOT_ACTIVE` „Nicio evacuare nu e în curs.”); întrebarea „[EXERCIȚIU. ]Confirmi încheierea evacuării „<zona>”? Zona se consideră sigură, iar anunțul către participanți se retrage.”; jeton cu felul `evacuare_end` și id-ul evacuării; linia `siguranta.evacuation_asked` (forma „încheiere”). **Pasul 2** (`scena_evacuationEndConfirm`): dreptul; jeton valid (`CONFIRMARE_INVALIDA`); nefolosit (`CONFIRMARE_FOLOSITA`); apoi încheierea efectivă (SIG-23, SIG-24) pentru id-ul din jeton. Ieșire: `id`. Un jeton de încheiere folosit sau al altei evacuări nu încheie nimic.

### 5.6 Instrucțiuni, progres, exercițiul accelerat

#### 5.6.1 Instrucțiunea unui post

Prefixul „EXERCIȚIU. ” se pune la începutul titlului pentru un exercițiu. Primul caz care se potrivește câștigă:

1. **Postul are o mutare în plan:** titlul „<prefix>Mergi la <destinația>”, textul „<sarcina>. Pleci de la <locul de plecare>.”, `to_work_point_id` destinația.
2. **Postul stă la o poartă a planului:** titlul „<prefix>Deschide <poarta>”; textul, dacă poarta se deschide: „Deschide poarta ca ieșire și ține culoarul liber. Debit planificat: <c> persoane pe minut.”, altfel „Poarta rămâne pregătită; nu primește oameni din planul acesta.”; destinația poarta.
3. **Postul stă în zonă** (zona este toată incinta, sau locul postului este un sector al planului, sau poziția locului postului este în interiorul dreptunghiului unui sector al planului, marginile incluse): titlul „<prefix>Ghidează publicul spre ieșire”; textul „Rămâi la postul tău și îndrumă oamenii calm spre <poarta traseului cu cei mai mulți oameni>. Nu opri fluxul.” sau, fără trasee, „Rămâi la postul tău și îndrumă oamenii calm spre ieșiri.”; destinația poarta aceea sau nimic.
4. **Altfel:** titlul „<prefix>Rămâi la postul tău”, textul „Nu ai o sarcină în planul de evacuare. Fii gata să primești indicații noi.”, fără destinație.

Exemple (plan `sector-1`, 22:14): postul `47b.6.1.1` primește titlul „Mergi la Intrarea de nord-vest” și textul „Ghidează publicul spre Intrarea de nord-vest, fără să oprești fluxul. Pleci de la The Bus.”.

#### 5.6.2 Progresul

Fie t timpul scurs în minute ale planului (timpul real scurs de la pornire înmulțit cu `time_scale`, cel puțin 0), C `clear_minutes`, R `reaction_minutes`, și W = maximul dintre 0,5 și (C minus R). Fie „netezire(a, b, x)” funcția care ia (x minus a) împărțit la maximul dintre (b minus a) și o valoare foarte mică, o taie între 0 și 1 și întoarce u înmulțit cu u înmulțit cu (3 minus 2u). Atunci: `left` = netezire(R, R + 0,7 W, t); `gone_raw` = netezire(R + 0,3 W, C, t). `in_zone` = 1 minus `left`; `moving` = maximul dintre 0 și (`left` minus `gone_raw`); `gone` = minimul dintre `gone_raw` și `left`. Cotele se rotunjesc la trei zecimale; `elapsed_min` la o zecimală; `done` este adevărat când t ≥ C. Valori de verificare în 4.8.5.

#### 5.6.3 Exercițiul accelerat (contractul cu Regia)

Scenariul „Evacuare parțială a sectorului scenei mari” ([37](37-regie-scenarii.md)) cere planul pentru sectorul scenei `scena-1` cu motivul „exercitiu”, în numele „Regie (exercițiu)”, cu un jeton semnat cu o cheie fixă internă a Regiei (nu cea a sesiunilor), îl confirmă la 10 secunde, apoi cheamă accelerarea cu factorul 15 (deci un plan de aproximativ un sfert de oră rulează în aproximativ un minut), lasă oamenii să răspundă (cererile se rezolvă de ceas), îl încheie în doi pași și, la sfârșit, ceasul de control, mutat seara pentru demo (între 20:00 și 23:00 pe ceasul de control, altfel pe 21:45), revine exact la valoarea de dinainte. Înainte de scenariu nu trebuie să existe o evacuare în curs (altfel scenariul e blocat cu „O evacuare este deja în curs. Încheie-o întâi din Event Control.”). După scenariu, nimic din evacuare nu rămâne activ (SIG-24); jurnalul păstrează tot.

### 5.7 Densitatea și pragurile

#### 5.7.1 Suprafața și densitatea

Vezi SIG-33 și SIG-34. Funcții folosite și de alte module: densitatea unui sector la un număr de oameni; umplerea la care se atinge o treaptă (pragul × suprafața utilă ÷ capacitatea sectorului; nulă dacă sectorul nu are suprafață sau capacitatea nu e pozitivă); densitatea unei umpleri (umplere × capacitate ÷ suprafața utilă); gravitatea unui sector la un moment (treapta atinsă, 0 la 3, 0 dacă sectorul lipsește). Formatul textului de densitate: numărul rotunjit la două zecimale, cu virgulă, urmat de „ persoane pe m²” (de exemplu „1,58 persoane pe m²”).

#### 5.7.2 Rândul de densitate

`id`, `name` (numele punctului de lucru), `people`, `area_m2`, `usable_m2`, `area_estimated` mereu adevărat, `density` (două zecimale), `step` (0 la 3), `step_label` (sau nul), plus, în funcția internă, `procedure` și `recommended` (textul treptei); vederea de control le omite (ecranul le are în dicționar, 3.3.5).

#### 5.7.3 Textele treptelor

| Treaptă | Etichetă | Procedură | Recomandat |
|---|---|---|---|
| 1 | „Atenție” (EN „Attention”) | „Crowd management urmărește sectorul din minut în minut și pregătește oamenii cei mai apropiați. Nu se schimbă nimic pentru public.” | „Pune echipa cea mai apropiată în așteptare lângă sector și verifică culoarele de ieșire.” |
| 2 | „Acțiune” (EN „Action”) | „Se reduce intrarea publicului în sector: echipa se mută la marginea lui, se face un anunț pe ecrane și de la scenă, se deschide un culoar de scurgere.” | „Trimite echipa la sector, anunță publicul să nu mai înainteze și deschide un culoar.” |
| 3 | „Oprire intrări” (EN „Entry stop”) | „Se opresc intrările în sector și, dacă densitatea nu scade, responsabilul de siguranță hotărăște dacă se oprește programul sau se evacuează o parte din sector.” | „Oprește intrările în sector, cere confirmarea responsabilului de siguranță și pregătește planul „Evacuare” pentru zonă.” |

Englezele procedurilor și recomandărilor sunt în dicționarul din 5.12.2 (cheile `safe.step.<treapta>.procedure` și `.recommended`). Textele sunt de demo și se înlocuiesc cu procedura evenimentului.

#### 5.7.4 Verificarea și salvarea pragurilor

Verificările, în ordine: pentru fiecare treaptă în ordinea atenție, acțiune, oprire: valoarea trebuie să fie un număr finit, altfel `BAD_THRESHOLD` „Pragul „<Treapta>” trebuie să fie un număr.”; apoi să fie în limite, altfel `THRESHOLD_OUT_OF_BOUNDS` „Pragul „<Treapta>” poate fi între <min> și <max> persoane pe m².” (limitele cu virgulă zecimală: „0,5 și 3”, „0,75 și 3,5”, „1 și 4”); în final, acțiune trebuie să fie cel puțin atenție plus 0,1 și oprire cel puțin acțiune plus 0,1 (cu o toleranță de 0,000000001), altfel `THRESHOLDS_NOT_IN_ORDER` „Treptele trebuie să crească: atenție, apoi acțiune, apoi oprire intrări, cu cel puțin 0,1 între ele.”. `<Treapta>` este eticheta („Atenție”, „Acțiune”, „Oprire intrări”). Exemple: 1,8; 1,9; 2,05 valid; atenție 0,4 (sub minim) invalid; 2; 1,9; 2,05 invalid (nu cresc); 1,8; 1,85; 5 invalid (oprire peste 4); NaN invalid. La salvare, valorile se rotunjesc la două zecimale, se scriu cu `edited_by` și `edited_at`, iar intrarea de jurnal (SIG-36) păstrează valorile de dinainte. Interfața citește valorile cu virgulă sau punct. O operație fără una din valori (sau cu o valoare nenumerică) primește `BAD_THRESHOLD`; una cu valoare nulă primește `THRESHOLD_OUT_OF_BOUNDS` pentru treapta respectivă. Cu cererea „resetează” pragurile revin la 1,8; 1,9; 2,05 și `thresholds` devine nul.

### 5.8 Operațiile API ale modulului

Toate prin API-ul GraphQL principal (tabelul operațiilor din [02 Magazia de date](02-magazie-date.md)), cu prefixul `scena_`. Fiecare răspuns de scriere este `{ok, data, user_errors}` (siguranță) sau forma indicată (incident). Refuzul de drept: `ok` fals, `data` nul, `user_errors` cu `NEAUTORIZAT` „Rolul tău nu are voie să facă asta.” (sau 403 de la poartă, SIG-05).

| Operație | Intrare | Ieșire | Cine |
|---|---|---|---|
| `scena_evacuationPlan` (citire) | `target` | planul (4.3) | proprietar, organizator, șef de siguranță |
| `scena_evacuationAsk` | `target`, `reason`, `reasonText` | `token`, `prompt`, `plan`, `exercise` | la fel |
| `scena_evacuationConfirm` | `token` | `id`, `zone`, `exercise` | la fel |
| `scena_evacuationEndAsk` | nimic | `token`, `prompt` | la fel |
| `scena_evacuationEndConfirm` | `token` | `id` | la fel |
| `scena_setDensityThresholds` | `atentie`, `actiune`, `oprire` (numere) sau `reset` (adevărat) | pragurile salvate (4.4) sau `{reset: adevărat}` | la fel |
| `scena_incidentRows` (citire) | nimic | lista din 5.9.1, sau nul fără domeniu | orice sesiune cu domeniu de control |
| `scena_incidentLog` (citire) | `key` | cronologia din 5.9.2 plus `csv_name`, sau nul | orice sesiune cu domeniu de control |
| `scena_reportFromArtist` | `act`, `kind`, `minutes`, `reason`, `note` | `{report, user_errors}` | artistul actului, proprietar |
| `scena_incidents` (citire) | nimic | lista anunțurilor, cele mai noi întâi; listă goală pentru alte roluri decât organizator și proprietar | organizator, proprietar |
| `scena_incident` (citire) | `id` | `{report, options, counts, tasks}` (variantele cu id, fel, etichetă, noua oră, înlocuitor, propoziție de impact, numărul de transporturi, sarcini, bilete de o zi, materiale; numerele alegerilor; sarcinile) sau nul | organizator, proprietar |
| `scena_decideIncident` | `reportId`, `option`, `fanChoices` | `{report, tasks, notified, user_errors}` | organizator, proprietar |
| `scena_chooseFanOption` | `barcode`, `choice`, `detail` | `{choice, case_id, user_errors}` | proprietarul biletului, proprietar |
| `scena_teamTasks` (citire) | `team` opțional | sarcinile (listă goală pentru alte roluri decât echipă, organizator, proprietar) | echipă, organizator, proprietar |
| `scena_takeTeamTask`, `scena_finishTeamTask` | `id` | `{task, user_errors}` | echipă, organizator, proprietar |

La poarta API (secțiunea 2 și [../05-roluri-si-acces.md](../05-roluri-si-acces.md)), un rol care nu are operația în lista lui primește 403 înainte de logică (de exemplu echipa pe `scena_incidents`, clientul pe `scena_decideIncident`); resolverul răspunde în plus, ca a doua plasă, cu listă goală sau nul sau cu `NEAUTORIZAT`. Organizatorul poate apela orice operație a modulului, iar un post poate apela citirile jurnalului (în domeniul lui).

Cine apare ca autor: pentru o sesiune de rol, `<rol>:demo` (de exemplu `organizator:demo`, `echipa:demo`); pentru proprietar, valoarea de rezervă a operației (`organizator:demo` la hotărâre, `echipa:demo` la sarcini). Acțiunile de pe pagini (butonul „Hotărăște”, butoanele „Am preluat” și „Gata”, formularul artistului, alegerea fanului) folosesc aceleași funcții și aceleași refuzuri; ele scriu `organizator:demo` ca autor al hotărârii și `echipa:demo` ca autor al sarcinilor.

### 5.9 Jurnalul de incident: rândurile și cronologia

Paginile sunt în [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md) (3.7, 3.8, 4.10); aici este felul în care se construiesc.

#### 5.9.1 Lista (`scena_incidentRows`)

Rândurile vin din: (a) problemele zilei din domeniul sesiunii care sunt deschise sau în care a acționat cineva (calculul intervalelor este în [08](08-event-control.md), „ziua”); fiecare devine un rând cu `key` cheia problemei (de exemplu `sector_aglomerat:sector-1`), `title` „<locul>: <felul în cuvinte>” (felurile în 5.9.3), `place`, `severity` (1 la 3), `opened_at`, `closed_at` (nul dacă e deschisă), `acted` (adevărat dacă cineva a acționat), `exercise` fals; (b) doar pentru domeniu total: fiecare evacuare, cu `key` „evacuare:<id>”, `title` „[EXERCIȚIU · ]Evacuare: <zona>”, `place` zona, `severity` 3, `opened_at` pornirea, `closed_at` încheierea (sau nul), `acted` adevărat, `exercise`. Ordinea: după `opened_at` descrescător (comparație pe text ISO); un rând repetat (aceeași cheie și același început) apare o singură dată. Exemplu: după o evacuare pornită la 22:14, lista conține „Evacuare: Zona Beach, Please! Stage” cu gravitatea 3, alături de problemele zilei („Zona Beach, Please! Stage: fluxuri încrucișate”, gravitatea 1, deschisă la 22:17, și celelalte).

#### 5.9.2 Cronologia unei probleme (cheie care nu începe cu „evacuare:”)

Se caută intervalul problemei (cel mai nou interval al cheii din domeniu); dacă cheia a avut o acțiune dar problema a dispărut fără să fie încă scrisă ca încheiată, intervalul se reconstituie din înregistrarea acțiunii (gravitatea 2, începutul din momentul acțiunii, sfârșitul „acum” dacă problema nu mai apare). Dacă nu există interval sau problema nu e a domeniului sesiunii: eroarea `INCIDENT_NOT_FOUND` „Incidentul nu există sau nu ține de partea ta.”. Intrările:

1. „Observat” la începutul intervalului, de către persoana care a observat (titlul și titularul ei) sau „Event Control”: „Problema apare la <locul>.” plus, dacă lanțul de decizie are un decident, „ Decide: <titlu, titular>.”.
2. Din jurnalul de evenimente, evenimentele cu `issue_key` egal cu cheia, între 5 minute înainte de început și 2 minute după sfârșit (sau fără limită superioară dacă problema e deschisă): `control.issue_opened` devine „Informare” („Problema e preluată: <titlul>”), `control.action_taken` devine „Decizie” („<eticheta acțiunii>. <efectul>” plus „ Motiv: <motivul deciziei>” dacă există), `control.issue_resolved` devine „Încheiat” de „Event Control” cu „Cifrele au coborât sub prag: zona s-a degajat.”.
3. Cererile către oameni (5.9.4) cu aceeași cheie, create în același interval.
4. Ordonare crescătoare după moment. Dacă problema s-a încheiat și nu există nicio intrare „Încheiat”, se adaugă „Încheiat” la sfârșit de către „Event Control” cu „Problema s-a încheiat.”.

Câmpuri: `key`, `title` „<locul>: <felul>”, `place`, `kind`, `severity`, `opened_at`, `closed_at`, `minutes` (de la început la sfârșit sau la acum, rotunjit, cel puțin 0), `exercise` fals, `entries`, `note` = „Jurnalul se alcătuiește din registrul de decizii, din jurnalul de evenimente și din cererile trimise oamenilor. Un răspuns marcat „simulat” a venit de la ceas, nu de la un om.”.

Un om apare ca „<titlul postului>, <titularul>” (iar dacă postul nu mai există, id-ul lui sau „necunoscut”). Etichetele felurilor de intrare (în română): `vazut` „Observat”, `decis` „Decizie”, `trimis` „Trimis”, `confirmat` „Confirmat”, `refuzat` „Refuzat sau fără răspuns”, `ajuns` „Ajuns la loc”, `anunt` „Anunț”, `inchis` „Încheiat”, `info` „Informare”.

#### 5.9.3 Felurile de probleme în cuvinte

`sector_aglomerat` „sector aglomerat”; `coada_poarta` „coadă la poartă”; `stoc_scazut` „stoc scăzut”; `bloc_sanitar` „bloc sanitar indisponibil”; `intarziere_artist` „artist întârziat”; `coada_inainte_de_scena` „coadă înainte de scenă”; `sector_final_noapte` „sector la final de noapte”; `fluxuri_incrucisate` „fluxuri încrucișate”; `factura_restanta` „factură restantă”; `buget_depasit` „buget depășit”; `raport_coada` „coadă raportată din teren”; `raport_stoc` „lipsă de stoc raportată din teren”; `raport_incident` „incident raportat din teren”; `raport_ajutor` „cerere de ajutor din teren”. Un fel nelistat apare cu numele lui intern.

#### 5.9.4 Intrările care vin din cererile către oameni

Pentru fiecare cerere: `who` este omul trimis; `mode` este „real” dacă cererea a fost reală, altfel „simulat”. (1) „Trimis” la `created_at`, de către cel care a cerut (`by_label`): „Cerere către <om>: mergi la <locul de sosire> (de la <locul de plecare>).”. (2) Dacă omul a primit: „Confirmat” la momentul răspunsului, cine e omul: „A primit și pleacă.”. Dacă a refuzat: „Refuzat sau fără răspuns” la momentul răspunsului: „Fără răspuns în fereastra de timp.” când motivul este „fara_raspuns”, altfel „Nu poate: <motivul>.” cu motivele „Sunt ocupat cu altceva”, „Sunt la un incident”, „Sunt în pauză”, „Sunt prea departe”, „Alt motiv” (sau „fără motiv” dacă nu e unul cunoscut). Dacă nu a răspuns și valabilitatea a trecut: „Refuzat sau fără răspuns” la `expires_at`: „Fără răspuns în fereastra de timp.”. (3) Dacă a primit și sosirea (momentul în care a ajuns, sau momentul răspunsului plus timpul de mers dintre locuri) a trecut și starea cererii nu mai e „cerut”: „Ajuns la loc” la momentul sosirii: „A ajuns la <locul de sosire>.”.

#### 5.9.5 Cronologia unei evacuări (cheia „evacuare:<id>”)

Doar domeniul total o vede (SIG-41). Intrările: (a) toate liniile de jurnal `siguranta.evacuation_*` ale evacuării (cele cu `evacuation_id` egal cu id-ul; plus întrebarea de pornire potrivită, SIG-44), fiecare cu felul „Încheiat” dacă linia e `evacuation_ended`, „Decizie” dacă e `evacuation_started`, altfel „Informare”, cine este câmpul `by` (sau postul actorului), textul este `label`; (b) „Observat” la pornire, de cine a pornit: „Motiv: <textul motivului (motivul)> sau <motivul>. Plan: <oameni> oameni, <n> trasee, <minute> minute estimate.” (cu motivul ca id intern, de exemplu „aglomeratie”, oamenii fără separator de mii și minutele cu virgulă); (c) „Anunț” la crearea anunțului, de către cel care l-a trimis: „Anunț către participanți: „<titlul>”.”; (d) cererile către oameni cu `issue_key` „evacuare:<id>” (5.9.4); ordonare după moment. Câmpuri: `title` „[EXERCIȚIU · ]Evacuare: <zona>”, `place` zona, `kind` „evacuare”, `severity` 3, `opened_at`, `closed_at`, `minutes` (de la pornire la încheiere sau la acum), `exercise`, `entries`, `note` = nota de mai sus urmată de „ Planul rămâne un plan de demo: decizia aparține responsabilului de siguranță.”. Evacuarea cu un id necunoscut sau pentru un post: `INCIDENT_NOT_FOUND`.

Exemplu (evacuare pornită la 22:14 de organizator, văzută la 22:17): „Informare” (cerută), „Decizie” (pornită), „Observat” (motiv și plan), „Anunț”, 10 intrări „Trimis” la 22:14:00 (una pe om), 10 „Confirmat” cu `mode` „simulat” între 22:14:02,5 și 22:14:04 și 10 „Ajuns la loc” între 22:14:28 și 22:14:51; după încheierea de la 22:24 mai apar încă o „Informare” (cererea de încheiere) și „Încheiat”.

### 5.10 Incidentul unui artist, pas cu pas

#### 5.10.1 Anunțul (`scena_reportFromArtist`, formularul artistului)

Verificări în ordine, oprire la prima (cu mesajele verbatim): actul nu are interval neanulat: `ACT_NOT_FOUND` „Nu găsesc actul acesta în program.”; felul nu e „intarziere” sau „anulare”: `BAD_KIND` „Alege „Întârzii” sau „Nu mai pot ajunge”.”; la întârziere, minutele nu sunt un număr întreg între 5 și 360: `BAD_MINUTES` „Scrie câte minute întârzii, un număr întreg între 5 și 360.”; la anulare, motivul nu e din listă: `BAD_REASON` „Alege un motiv: transport, sănătate, tehnic sau altul.”; nota (după tăierea spațiilor) peste 300 de caractere: `NOTE_TOO_LONG` „Nota poate avea cel mult 300 de caractere.”; actul are un anunț „în lucru”: `ALREADY_DECIDED` „Organizatorul a hotărât deja și echipele lucrează. Nu mai poți schimba anunțul acum.”. Apoi: un anunț „nou” al actului se șterge (`artist.report_replaced`); se creează anunțul (id nou, `act` din numele din program, `act_name`, `slot_id`, `kind`, `minutes` sau nul, `reason` sau nul, `note`, `created_at`, status „nou”, decizie nulă) și se scrie `artist.reported`. Actul din legătură se cheamă după numele din program: „Trupa Nisipul Cântă” are id `trupa-nisipul-canta`, iar „  Fanfara Lunii Plate!! ” are id `fanfara-lunii-plate`. Consecința în „Ce arde azi”: un anunț nou este semnalul cu gravitatea 3 din vârful listei, cu legătura `/consola/incident/<id>` și titlul „<artist> nu mai poate ajunge” sau „<artist> întârzie <timp>” ([09](09-consola-semnale-creier.md) CON-21). Minutele se spun ca „1 minut”, „5 minute”, „19 minute”, „20 de minute”, „30 de minute”, „100 de minute”, „120 de minute”: numărul urmat de „ de” când ultimele două cifre sunt 00 sau cel puțin 20, apoi „ minute”; excepția este exact 1: „1 minut”.

#### 5.10.2 Variantele

Intrare: id-ul anunțului. Un anunț inexistent sau nu „nou” nu are variante. Fiecare variantă are: `id` stabil pentru aceeași alegere (`muta:<minute>`, `liber:<noua oră>`, `inlocuieste:<id act>`, `anuleaza`), `kind`, `label`, intervalul, noua oră (sau nul), înlocuitorul (id și nume, sau nul), impactul (transporturile, sarcinile deschise, biletele de o zi ale zilei, cumpărătorii, materialele de campanie legate de interval) și propoziția de impact (5.10.2.1).

**Întârziere.** Se încearcă mutarea intervalului cu minutele spuse (previzualizarea din [19 Logistică și program](19-logistica-program.md): ora nouă diferă de cea veche; intervalul rămâne în zilele programului, de la prima la ultima zi; nu se suprapune cu alt interval pe aceeași scenă, capetele care se ating fiind permise, iar intervalele anulate lasă locul liber). Dacă reușește: o singură variantă „Mută cu <minute>” (minutele scrise ca în 5.10.1, de exemplu „Mută cu 30 de minute”, id `muta:30`). Dacă nu: se încearcă, din 5 în 5 minute în plus începând de la minutele spuse plus 5, până la 720 de minute; prima care reușește dă singura variantă „Mută cu <minute găsite>, cel mai apropiat interval liber (cu <minute spuse> s-ar suprapune)” (id `muta:<minute găsite>`). Dacă nu se găsește niciuna, singura variantă este „Anulează concertul”.
**Anulare.** (1) Intervale libere pe alte zile: zilele programului, fără ziua intervalului, ordonate după distanța în zile față de ziua intervalului, apoi după dată; pentru fiecare zi, până se adună două variante: orele de început posibile sunt din 30 în 30 de minute de la 12:00 la 23:30, ordonate după apropierea de ora inițială (la egalitate, cea mai devreme); se sare peste ora la care concertul (cu aceeași durată) ar sfârși în altă zi; prima oră al cărei preview reușește dă varianta „Mută în alt interval liber: <ziua, ora>, <scena>” (id `liber:<noua oră>`), și se trece la ziua următoare. (2) Înlocuiri: până la două acte din program (în ordinea primului lor interval) care nu sunt actul însuși și nu au niciun interval neanulat în ziua intervalului: „Înlocuiește cu <actul>” (id `inlocuieste:<id act>`). (3) „Anulează concertul” (id `anuleaza`), mereu ultima. Un act al cărui interval a fost anulat nu ocupă ziua.

##### 5.10.2.1 Propoziția de impact

„Atinge <t>, <s>, <b>[, <m>] și <ultimul>.”: părțile sunt, în ordine, transporturile („1 transport” / „n transporturi”), sarcinile („1 sarcină” / „n sarcini”), biletele de o zi („1 bilet de o zi” / „n bilete de o zi”) și, doar dacă există, materialele de campanie („1 material de campanie” / „n materiale de campanie”); toate în afară de ultima se despart prin virgulă, iar ultima se leagă cu „ și ”, apoi punct. Exemplu: „Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.”. Pentru variantele care nu mută nimic în timp (înlocuire, anulare), impactul este cel static al intervalului (aceleași transporturi, sarcini deschise, bilete, materiale).

#### 5.10.3 Hotărârea (`scena_decideIncident`, butonul „Trimite la echipă și anunță fanii”)

Intrare: `reportId`, `option`, `fanChoices`, autorul. Verificări în ordine, oprire la prima: `REPORT_NOT_FOUND` „Anunțul <id> nu există.”; `ALREADY_DECIDED` „Pentru anunțul acesta s-a hotărât deja.”; `OPTION_NOT_FOUND` „Varianta aleasă nu mai e valabilă. Reîncarcă pagina și alege din nou.”; `BAD_FAN_CHOICE` „Alegerile pentru fani pot fi: altă zi, beneficiu sau rambursare.” (o alegere în afara celor trei); `FAN_CHOICE_REQUIRED` „Bifează cel puțin o alegere pentru fanii cu bilet: altă zi, beneficiu sau rambursare.” (anulare fără nicio alegere). Alegerile se păstrează în ordinea alta_zi, beneficiu, rambursare, fără dubluri. Pașii:

1. **Programul.** „Mută” și „alt interval”: se mută intervalul (transporturile și sarcinile deschise se mută cu aceeași diferență; scrie `slot.moved`), fără anunț automat al Logisticii; „înlocuiește”: se schimbă actul intervalului, intervalul primește schimbarea „înlocuit” cu actul vechi și momentul, numele vechi din etichetele transporturilor și din titlurile sarcinilor deschise se înlocuiește cu numele nou (`slot.replaced`); „anulează”: intervalul primește schimbarea „anulat” cu momentul (`slot.cancelled`). Dacă mutarea eșuează (de exemplu un conflict apărut între timp), hotărârea eșuează cu eroarea Logisticii și nu schimbă nimic.
2. **Înștiințările.** Pentru fiecare bilet de o zi al zilei intervalului (ziua dinaintea schimbării; ordinea numărului intern al biletului), o notificare (`read` fals, `fan_id` al fanului după e-mail sau e-mailul însuși, textul din 5.10.3.1; cu `incident` {raportul, alegerile} doar dacă există alegeri) și `incident.notified`. La „mută” și „alt interval”, dacă există bilete, un `support.notice`.
3. **Sarcinile.** Pentru fiecare echipă, în ordinea transport, tehnic, comunicare, suport, titlurile din 5.10.3.2, fiecare cu id-ul `teamtask:<raport>:<echipa>:<n>` (n de la 1 în echipă), starea „de făcut”, `created_at` momentul hotărârii; `team.task_created` pentru fiecare.
4. **Anunțul.** Starea devine „în lucru”, câmpul `decision` se completează (4.7); se scrie `incident.decided`.
5. **Decizia în registru** (4.9.2).
Ieșire: anunțul actualizat, varianta, sarcinile, numărul de bilete anunțate. Mesajul din pagină după succes: „Trimis. <n> sarcini pentru echipe și <m> bilete anunțate.” (pagina e în [08](08-event-control.md)).

##### 5.10.3.1 Textul înștiințării

Capul: pentru „anulează”: „Concertul „<actul>” de pe scena <scena>, <ora de început dinainte>, nu va mai avea loc.”; pentru „înlocuiește”: „Programul s-a schimbat: în locul lui „<actul vechi>”, pe scena <scena>, <ora>, cântă „<actul nou>”.”; pentru „mută” și „alt interval”: „Programul s-a schimbat: „<actul>”, de pe scena <scena>, nu mai începe pe <ora veche>, ci pe <ora nouă>.”. Ora se scrie „<zi> <luna în cuvinte>, <HH:MM>” (de exemplu „8 iulie, 21:30”). Dacă există alegeri: coada „ Poți alege: <explicațiile alegerilor, despărțite prin „; ”>. Alegerea o faci pe biletul tău.”, cu explicațiile: alta_zi „să folosești biletul într-o altă zi din program”; beneficiu „un beneficiu din partea festivalului (un upgrade sau un credit pe brățară, cât timp sunt în stoc)”; rambursare „să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat”. Exemplele complete sunt în 4.8.6.

##### 5.10.3.2 Titlurile sarcinilor

Fie „act” actul dinainte, „nou” actul de după (același la mutare și anulare).
**Transport**, câte una pentru fiecare transport care deservește intervalul, în ordinea transporturilor: la „anulează” „Anulează sau reprogramează „<eticheta>”: concertul „<act>” nu mai are loc”; la „înlocuiește” „Verifică „<eticheta>” pentru „<nou>”, care cântă în locul lui „<act>””; la mutare „Reprogramează „<eticheta>” la <noua plecare, ca zi și oră>” (plecarea mutată cu aceeași diferență). Dacă nu există transport: „Confirmă furnizorului de transport că pentru „<act>” nu e nimic de schimbat”.
**Tehnic**, o sarcină: „anulează”: „Scoate „<act>” din planul de scenă și de sunet, scena <scena>”; „înlocuiește”: „Pregătește scena <scena> pentru „<nou>” (cerințe tehnice noi)”; mutare: „Mută proba de sunet și lumina pentru „<act>” la <noua oră>”.
**Comunicare**: „anulează”: „Publică anularea concertului „<act>” și actualizează programul public”; „înlocuiește”: „Anunță că „<nou>” cântă în locul lui „<act>””; mutare: „Anunță noua oră a lui „<act>” pe canalele festivalului”; plus, dacă intervalul are materiale de campanie legate (n ≥ 1): „Actualizează <n> materialul de campanie legat de „<act>”” când n este 1, respectiv „Actualizează <n> materialele de campanie legate de „<act>”” când n > 1.
**Suport**: „Răspunde fanilor cu bilet de o zi pentru <ziua intervalului, an-lună-zi>: <n> bilet anunțat|bilete anunțate”; plus, dacă alegerile includ „rambursare”: „Analizează cererile de rambursare: le hotărăște un om, nimic nu se rambursează automat”.

#### 5.10.4 Alegerea fanului (`scena_chooseFanOption`, cardul de pe bilet)

Intrare: `barcode`, `choice`, `detail`. Dreptul: proprietarul biletului sau proprietarul site-ului. Verificări în ordine: biletul nu există: `TICKET_NOT_FOUND` „Nu am găsit biletul cu acest cod.”; biletul nu are înștiințare cu alegeri (cea mai nouă a lui cu `incident`): `NO_CHOICE_OFFERED` „Pentru biletul acesta nu e nicio alegere de făcut.”; alegerea nu e din cele trei: `BAD_CHOICE` „Alege una dintre variantele de pe bilet.”; alegerea nu e între cele oferite: `CHOICE_NOT_OFFERED` „Varianta aceasta nu e printre cele oferite pentru biletul tău.”; există deja o alegere pentru acest bilet și acest anunț: `ALREADY_CHOSEN` „Ai ales deja pentru acest bilet. Alegerea nu se mai schimbă aici.”; textul (tăiat la capete) peste 300 de caractere: `DETAIL_TOO_LONG` „Textul poate avea cel mult 300 de caractere.”. Apoi, după alegere: **alta_zi**: ziua trebuie să fie una din zilele programului cu cel puțin un concert neanulat, alta decât ziua de acum a biletului, altfel `BAD_DAY` „Alege o zi din program, alta decât cea de acum.”; biletul primește ziua. **beneficiu**: beneficiul trebuie să existe și să fie de compensare, altfel `BAD_BENEFIT` „Alege unul dintre beneficiile din listă.”; stocul să fie peste 0, altfel `OUT_OF_STOCK` „Nu mai e stoc pentru <numele beneficiului>.”; stocul scade cu 1. **rambursare**: se deschide cazul de suport cu întrebarea „Cerere de rambursare după schimbarea programului („<actul>”).[ Nota fanului: <nota>]” (nota doar dacă există) și faptul „Bilet: <numele biletului>”; se scrie `support.escalated`. În toate cazurile se scrie alegerea (`detail` este textul), cu `case_id` când s-a deschis un caz, și `fan.chose` (cu `detail` gol la rambursare). Textul de confirmare de pe bilet: alta_zi „Biletul tău e acum valabil pe <ziua>.” (ziua ca an-lună-zi, de exemplu „Biletul tău e acum valabil pe 2027-07-09.”); beneficiu „Ai ales <numele beneficiului>. L-am trecut pe biletul tău.” (sau „Ai ales un beneficiu. L-am trecut pe biletul tău.” dacă numele nu se găsește); rambursare „Cererea ta de rambursare a ajuns la echipa de suport. Un om o analizează și îți scrie; deocamdată nu s-a hotărât nimic.”. Numărătoarea pentru consolă a unui anunț: `notified` (bilete distincte anunțate), `alta_zi`, `beneficiu`, `rambursare` (câte alegeri de fiecare fel) și `fara_alegere` (anunțați minus cei care au ales, cel puțin 0); pentru un anunț necunoscut toate sunt 0. Biletele „altă zi” oferă zilele programului, ordonate crescător, fără ziua curentă a biletului (pentru ziua 8 iulie 2027: 7 iulie și 9 iulie).

#### 5.10.5 Sarcinile echipelor

Lista: filtrabilă pe echipă și pe anunț, ordonată după `created_at`, apoi după id. Progresul unui anunț este (sarcini „gata”, total sarcini). „Am preluat” și „Gata” se comportă ca în SIG-57; `team.task_status` poartă `from`, `to` și `act` (id-ul actului anunțului). După ultima sarcină „gata” a unui anunț „în lucru”, anunțul devine „rezolvat”.

#### 5.10.6 Pagina artistului: datele

Pentru un act cu cel puțin un interval în program (altfel nu există pagina), vederea cuprinde: numele; intervalele actului (în ordinea timpului, cele anulate incluse); transporturile care servesc aceste intervale, fiecare cu numele furnizorului (de exemplu „Autocare Fictive SRL”); sarcinile intervalelor (`title`, `owner`, `due_at`, `status`, propoziția din contract de la care vine sau nul, documentul sau nul); partea de fani: din campania cu starea „live” (dacă există), materialele legate de intervalele actului, vizualizările însumate ale clipurilor eligibile făcute din acele materiale (ultima valoare cunoscută a fiecărui clip), numărul clipurilor, primii cinci fani după vizualizări (descrescător, la egalitate după nume, în ordine românească; cel mult 5, suma lor cel mult totalul), numele celui care ține premiul „timp cu artistul preferat” în clasament acum (sau nul) și titlul campaniei; și anunțul cel mai nou al actului (oricare ar fi starea) sau nul. Un act fără material are materiale goale și zero vizualizări, zero clipuri, listă goală (nu cifre inventate). Datele campaniilor sunt în [32 Campanii de clipuri](32-campanii-clipuri.md).

### 5.11 Programul public cu modificări

Funcția dă lista zilelor (ordonate), fiecare cu scenele (ordine alfabetică, fără scenele fără intervale în ziua respectivă) și fiecare scenă cu intervalele ei în ordinea timpului. Un interval: `id`, `act`, `start` și `end` ca „HH:MM”, `status` și `note` (SIG-59). La începutul datelor demo fiecare interval este „normal”, fără notă. Exemple: după mutarea lui `slot:2027-07-08-mare-nisip` la 22:00: `status` „modificat”, `start` „22:00”, `note` „Înainte începea pe 8 iulie, 21:30.”; după anularea lui `slot:2027-07-08-mica-valuri`: `status` „anulat”, `note` „Concertul nu mai are loc.”; după înlocuirea lui `slot:2027-07-08-mare-nisip` cu „Duo Umbrela Roșie”: `act` „Duo Umbrela Roșie”, `status` „modificat”, ziua rămâne 8 iulie. Pe dispunerea generică (datele de test „generice”), programul are trei zile (7, 8, 9 iulie 2027), patru scene („Scenă 1” la „Scenă 4”; în prima zi doar „Scenă 1” și „Scenă 2”).

### 5.12 Limba: glosarul românesc-englez al siguranței

#### 5.12.1 Principiu

Domeniul construiește propoziții în română (zone, ipoteze, sarcini de echipă, întrebările de confirmare, cine a pornit, refuzurile). Interfața le arată în limba ecranului prin glosar: se caută întâi propoziția exactă, apoi șabloanele cu nume și numere păstrate (numele sunt date; numerele se scriu englezește: separator de mii virgulă, zecimală punct); o propoziție necunoscută rămâne neschimbată. Etichetele motivelor și ale treptelor se traduc prin dicționar (cheile `safe.reason.<motiv>` și `safe.step.<treapta>`).

#### 5.12.2 Propoziții exacte

| Română | English |
|---|---|
| Toată incinta | Whole site |
| Organizator | Organiser |
| Proprietar | Owner |
| Sesiune necunoscută | Unknown session |
| Plan de demo. Decizia de evacuare aparține responsabilului de siguranță; platforma doar calculează și propune. Lățimile porților, viteza de mers și suprafețele sunt ipoteze de demo. | Demo plan. The decision to evacuate belongs to the safety officer; the platform only calculates and proposes. Gate widths, walking speed and areas are demo assumptions. |
| Plan de demo: decizia aparține responsabilului de siguranță, platforma doar calculează și propune. | Demo plan: the decision belongs to the safety officer, the platform only calculates and proposes. |
| Lungimile vin de pe harta ilustrată, care nu e la scară: sunt estimări din suprafața anunțată de 21 ha. | Lengths come from the illustrated map, which is not to scale: they are estimates from the announced area of 21 ha. |
| La o evacuare a întregii incinte nu se contează oamenii din camping și parcări. | An evacuation of the whole site does not count the people in the campsite and car parks. |
| Nu se contează oamenii din afara sectoarelor evacuate. | People outside the evacuated sectors are not counted. |
| Oprește accesul în zonă: nimeni nu mai intră | Close access to the zone: nobody else goes in |
| Doar proprietarul, organizatorul și șeful siguranței pot porni sau opri o evacuare. | Only the owner, the organiser and the head of safety can start or stop an evacuation. |
| Alege un motiv din listă. | Pick a reason from the list. |
| Scrie motivul. | Write the reason. |
| O evacuare este deja în curs. Oprește-o întâi. | An evacuation is already under way. Stop it first. |
| O evacuare este deja în curs. | An evacuation is already under way. |
| Nicio evacuare nu e în curs. | No evacuation is under way. |
| Evacuarea asta nu mai e în curs. | That evacuation is no longer under way. |
| Confirmarea nu mai e valabilă. Cere din nou planul. | The confirmation is no longer valid. Ask for the plan again. |
| Confirmarea nu mai e valabilă. Cere din nou. | The confirmation is no longer valid. Ask again. |
| Confirmarea asta a fost deja folosită. | That confirmation has already been used. |
| Zona aleasă nu există sau nu are un sector pe hartă. | The chosen zone does not exist or has no sector on the map. |
| Terenul nu are nicio poartă, deci nu există ieșiri pe care să se calculeze un plan. | The ground has no gates, so there are no exits to work a plan out on. |
| Nu pot calcula planul. | I cannot work out the plan. |
| Treptele trebuie să crească: atenție, apoi acțiune, apoi oprire intrări, cu cel puțin 0,1 între ele. | The steps must go up: attention, then action, then entry stop, at least 0.1 apart. |
| Rolul tău nu are voie să facă asta. | Your role is not allowed to do that. |
| Site-ul nu este configurat. | The site is not configured. |
| Nu s-a putut trimite. Încearcă din nou. | Could not send. Try again. |

#### 5.12.3 Șabloane

| Română | English |
|---|---|
| Sectorul scenei <S> | Sector of <S> |
| <Z> (sectorul scenei <S>) | <Z> (sector of <S>) |
| Fluxul printr-o ieșire: <n> persoane pe metru de lățime pe minut pe teren plat (Green Guide, citat de sgsa.org.uk; ediția de verificat). | Flow through an exit: <n> people per metre of width per minute on level ground (Green Guide, as cited by sgsa.org.uk; edition to be checked). |
| Lățimile porților (<a> m intrările, <b> m culoarele Fast Lane) sunt ipoteze de demo: harta oficială nu le dă. | Gate widths (<a> m for the entrances, <b> m for the Fast Lane corridors) are demo assumptions: the official map does not give them. |
| Viteza de mers <v> m/s și o reacție de <s> de secunde sunt ipoteze de demo. | A walking speed of <v> m/s and a reaction time of <s> seconds are demo assumptions. |
| Deschide <P> ca ieșire și ține culoarul liber | Open <P> as an exit and keep the corridor clear |
| Ghidează publicul spre <P>, fără să oprești fluxul | Guide the audience towards <P> without stopping the flow |
| <cine>, dat vocal, prin QM | <cine în engleză>, by voice, through QM |
| [EXERCIȚIU. ]Confirmi evacuarea „<Z>”, motiv: <M>? Se mută <n> de oameni (estimare <din Live|simulată>), timp estimat <m> minute. Decizia aparține responsabilului de siguranță. | [DRILL. ]Confirm the evacuation of “<Z>”, reason: <motiv cu litere mici>? <n> people move (<estimate from Live|simulated estimate>), estimated time <m> minutes. The decision belongs to the safety officer. |
| [EXERCIȚIU. ]Confirmi încheierea evacuării „<Z>”? Zona se consideră sigură, iar anunțul către participanți se retrage. | [DRILL. ]Confirm ending the evacuation of “<Z>”? The zone is considered safe, and the announcement to participants is withdrawn. |
| Pragul „<T>” trebuie să fie un număr. | The “<T>” threshold must be a number. |
| Pragul „<T>” poate fi între <a> și <b> persoane pe m². | The “<T>” threshold can be between <a> and <b> people per m². |

În engleză, ghilimelele sunt „“ ”” (curbe), numerele cu virgulă la mii și punct la zecimale (17,661; 15.4), zecimalele din mesajele de prag cu punct. Cuvintele „EXERCIȚIU” devin „DRILL”.

#### 5.12.4 Alte texte engleze

Toate textele de interfață ale modulului au varianta engleză în secțiunea 3 (panou, plan, banner, card de bilet, formular de artist). Textele construite pe server ale anunțului de artist (înștiințări, sarcini, variante, confirmări de alegere, eticheta „Înainte începea pe …”) se traduc cu glosarul programului ([19](19-logistica-program.md)) care ține numele actelor și scenelor neschimbate; erorile formularului artistului prin glosarul magazinului. Construcția lor este în română pe server și nu face parte din acest glosar.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

- **Niciun serviciu extern.** Evacuarea, densitatea, jurnalul și incidentul de artist nu cheamă niciun model, nicio rețea în afara aplicației. Fără chei API, totul merge.
- **Variabile de mediu (doar nume).** `SCENA_SESSION_SECRET` (cheia cu care se semnează jetoanele „Confirmi?”; același ca pentru sesiunile din [01](01-poarta-roluri-qr.md)); `SCENA_PASSWORD` (poarta site-ului: cu poarta oprită în dezvoltare, jetoanele se semnează cu o cheie fixă de dezvoltare; fără nicio configurare în producție, operațiile de pornire și încheiere răspund `NECONFIGURAT` „Site-ul nu este configurat.”). Nicio valoare nu se scrie în documente, în jurnal sau în răspunsuri.
- **Sursa de date Live.** Când sursa este Live ([22 Integrare și ingestie](22-integrare-ingestie.md)), oamenii din plan sunt numărul măsurat primit prin ingestie, `people_basis` este „live”, iar întrebarea spune „estimare din Live”. Altfel este „simulat”.
- **Citirea și reîncărcarea.** Event Control, peretele și `/eu` se reîncarcă singure (sondare periodică, [08](08-event-control.md), [14](14-acreditari-poarta-teren.md)). Sondarea nu cheamă niciodată o operație de scriere. Bannerul apare pe fiecare ecran la următoarea sondare.
- **API-uri de browser.** Doar media query `prefers-reduced-motion` (oprește animația bannerului și a liniilor de pe hartă) și formatarea numerelor după limba ecranului (separator de mii și zecimală). Nu există sunet, vibrații, notificări push sau alarme.
- **Timeout-uri.** Jetonul „Confirmi?”: 2 minute. Anunțul de evacuare: 60 de minute. Cererile către oameni: minutele planului plus 5. Nicio operație a modulului nu are timeout propriu.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Cer planul pentru o poartă sau un id necunoscut | `ZONE_NOT_FOUND` „Zona aleasă nu există sau nu are un sector pe hartă.”; nimic nu se scrie |
| Terenul nu are nicio poartă | `NO_EXITS`; nu se poate planifica nimic |
| Zona nu are oameni (de exemplu 9:00) | Planul se calculează cu 0 oameni, cu trasee și porți; timpul este reacția plus mersul cel mai lung; se poate porni |
| Pornesc o evacuare cât alta e în curs | La cerere: `ALREADY_ACTIVE` „O evacuare este deja în curs. Oprește-o întâi.”; la confirmare cu un jeton mai vechi: `ALREADY_ACTIVE` „O evacuare este deja în curs.”, jetonul rămâne nefolosit |
| Confirm după 2 minute | `CONFIRMARE_INVALIDA`; interfața arată eroarea, cere din nou planul |
| Confirm de două ori cu același jeton (două clicuri, două taburi) | Prima reușește; a doua `CONFIRMARE_FOLOSITA` sau, dacă evacuarea e deja în curs, `ALREADY_ACTIVE`; nu pornește a doua evacuare |
| Jeton de la un post folosit de organizator (sau invers) | `CONFIRMARE_INVALIDA` |
| Jeton de pornire folosit la încheiere (sau invers) | `CONFIRMARE_INVALIDA` (felul diferă) |
| Jeton de încheiere al evacuării anterioare, pe o evacuare nouă | Refuzat: `CONFIRMARE_FOLOSITA` dacă a fost folosit, altfel `NOT_ACTIVE` „Evacuarea asta nu mai e în curs.” |
| Încheiere fără evacuare în curs | `NOT_ACTIVE` „Nicio evacuare nu e în curs.” |
| Privesc alt moment decât „acum” | Butoanele care scriu sunt dezactivate, cu nota „Privești alt moment: …”; bannerul și panoul arată evacuarea la momentul privit (înainte de pornire nu există; după încheiere nu există) |
| Nu există niciun post care să propună decizia (nici „Manager Event Control”, nici „Director general”) | Evacuarea pornește fără decizie în registru; `decision_id` este nul |
| Nu sunt oameni liberi pentru mutări | Planul are mai puține mutări sau niciuna; evacuarea pornește; cererile sunt tot atâtea câte mutări |
| Anunțul către participanți nu se poate trimite | `announcement_id` nul; pornirea continuă |
| Motiv „Alt motiv” fără text | `REASON_TEXT_REQUIRED` „Scrie motivul.” |
| Text de motiv cu coduri de control sau peste 160 de caractere | Se curăță și se taie la 160 |
| Încerc să accelerez o evacuare reală | `NOT_EXERCISE` „Doar un exercițiu poate rula accelerat.” |
| Un exercițiu accelerat ajunge la sfârșitul planului | `progress.done` adevărat; bannerul rămâne până la încheiere; încheierea o face un om (sau scenariul) |
| Pragul „acțiune” nu e cu cel puțin 0,1 peste „atenție” | `THRESHOLDS_NOT_IN_ORDER`; pragurile în vigoare nu se schimbă |
| Prag peste maxim (de exemplu oprire 5) | `THRESHOLD_OUT_OF_BOUNDS` „Pragul „Oprire intrări” poate fi între 1 și 4 persoane pe m².” |
| Un sector fără dreptunghi | Nu are suprafață: nu apare în densitate și nu se poate evacua |
| Capacitate de sector 0 | Umplerea la care se atinge o treaptă este nulă; prognoza nu urmărește treapta |
| Același anunț de artist trimis a doua oară înainte de hotărâre | Îl înlocuiește pe primul (`artist.report_replaced`) |
| Anunț nou după ce organizatorul a hotărât | `ALREADY_DECIDED` „Organizatorul a hotărât deja și echipele lucrează. Nu mai poți schimba anunțul acum.” |
| Întârziere care s-ar suprapune | O singură variantă: cel mai apropiat interval liber, cu eticheta care o spune; dacă nu există nici unul, doar „Anulează concertul” |
| Variantă aleasă care între timp nu mai e valabilă | `OPTION_NOT_FOUND`; nimic nu se schimbă; pagina cere să reîncarce |
| Hotărâre pentru un anunț deja hotărât | `ALREADY_DECIDED` „Pentru anunțul acesta s-a hotărât deja.” |
| Anulare fără nicio alegere pentru fani | `FAN_CHOICE_REQUIRED`; nu se schimbă nimic |
| Mutare care eșuează la aplicare (conflict apărut) | Hotărârea eșuează cu eroarea Logisticii; nu se schimbă nimic |
| Fan fără înștiințare cu alegeri | `NO_CHOICE_OFFERED`; cardul „Anunț” nici nu apare |
| Fan alege a doua oară | `ALREADY_CHOSEN` |
| Fan alege un beneficiu fără stoc | `OUT_OF_STOCK` „Nu mai e stoc pentru <numele>.” |
| Fan alege ziua curentă a biletului sau o zi din afara programului | `BAD_DAY` |
| Fan cere rambursare | Se deschide un caz „open” pentru un om; nu se mișcă bani; confirmarea spune că nimic nu s-a hotărât |
| Ultima sarcină devine „gata” | Anunțul devine „rezolvat”, `incident.resolved`, semnalul din „Ce arde azi” dispare |
| „Am preluat” pe o sarcină deja preluată sau „gata” | Nu se schimbă nimic, nu se scrie nimic |
| Act fără interval neanulat | `ACT_NOT_FOUND`; pagina artistului nu există dacă actul nu are niciun interval |
| Cheie de incident necunoscută sau din afara domeniului | `INCIDENT_NOT_FOUND`; pagina de jurnal e „negăsită” ([11](11-mesaje-jurnal.md)) |
| Resetare în timpul unei evacuări | Colecția `siguranta` se golește; bannerul dispare; cererile și anunțul se golesc cu resetarea lor |

### 6.3 Precizări

Aceste precizări au prioritate asupra oricărei secțiuni anterioare.

1. **Ceasul.** Toate calculele serverului folosesc ceasul de control de acum (care, în demo, poate fi mutat cu un decalaj, [08](08-event-control.md)); `started_at`, `ended_at`, `created_at` sunt momente ISO complete cu milisecunde (`2026-07-09T22:14:00.000Z`). Testele fixează momentul (9 iulie 2026, 22:14) și câmpurile UTC sunt ora de pe perete.
2. **Rotunjiri.** Rotunjirea este cea obișnuită (jumătatea în sus). Oamenii pe sector: la întreg. Lungimea traseului: la metru întreg. Minute: la o zecimală (mers, `clear_minutes`, `elapsed_min`). Cotele de progres: la trei zecimale. Densitatea: la două zecimale în rând, nerotunjită în calculul treptei. Suprafețele: la metru pătrat întreg. Pragurile: la două zecimale. Capacitatea: la întreg.
3. **Ordinea la egalitate.** Comparațiile de id-uri sunt „naturale” (numerice: `poarta-2` înaintea lui `poarta-10`). Traseele: oameni descrescător, apoi fracție descrescător, apoi indicele sectorului, apoi al porții. Oamenii liberi: execuție înaintea șefilor, distanță, id. Sarcinile: `created_at`, apoi id. Lista de incidente: `opened_at` descrescător.
4. **Departamentele de siguranță.** În datele demo sunt „Securitate și pază” (cod 46, id `dep-46`) și „Crowd management” (cod 47, id `dep-47`), în direcția `dir-7` „Siguranță”; un constructor care își creează propriile date trebuie să păstreze aceste două departamente și o direcție care le conține, plus postul de director al direcției (în demo „Director siguranță operațională”, `D7`).
5. **Numărătorul comun al cererilor și anunțurilor.** Cererile către oameni și anunțurile către participanți folosesc același numărător cu patru cifre (`cerere-0002`, `anunt-0001`, `anunt-0012`); deciziile au propriul numărător (`decizie-0001`); evacuările `siguranta_seq`. Ele nu se refolosesc și nu au goluri în aceeași serie, dar seriile diferă.
6. **Cine hotărăște în demo.** Pentru sesiunile fără post (proprietar, organizator, Regia) registrul pune la „propus de” și „hotărât de” postul `F5` „Manager Event Control” (Maria Hățișanu), conform [11](11-mesaje-jurnal.md) MES-06.
7. **Un jeton este al identității.** Vezi SIG-16: un organizator din alt browser poate confirma; un proprietar nu poate confirma jetonul unui organizator.
8. **Textul de motiv în jurnal.** Intrarea „Observat” a cronologiei unei evacuări scrie motivul ca id intern („aglomeratie”) sau „<text> (<id>)”, nu eticheta; este comportamentul curent și nu trebuie „corectat” fără a schimba și testul de referință.
9. **Unde apare „simulat”.** Pe cererile către oameni, nu pe anunțul către participanți: o evacuare reală pornită cât sursa este Simularea trimite un anunț urgent fără nicio mențiune de simulare (de pe pagina publică nu trebuie să rezulte „simulat”). Cifrele din panou spun „estimare simulată” când sursa e Simularea.
10. **Doar un plan.** Orice text al panoului sau al unei întrebări spune că decizia aparține responsabilului de siguranță; un constructor nu trebuie să adauge un buton „evacuează automat” sau o regulă care pornește singură evacuarea.
11. **Alegerile la o întârziere.** La un anunț de întârziere, organizatorul poate totuși bifa alegeri pentru fani (opțional); dacă bifează, înștiințarea poartă alegerile și are cardul „Anunț” pe bilet; dacă nu bifează, înștiințarea e un card obișnuit „Am înțeles”.
12. **Ziua biletului.** Pentru fanii care au ales deja „altă zi” înainte de o a doua schimbare, ziua lor de valabilitate este cea aleasă (nu cea din produs); înștiințările unei schimbări se trimit biletelor valabile în acea zi.
13. **Doar domeniul total vede evacuările în jurnal.** Un post (chiar și un șef de siguranță cu domeniul lui restrâns) nu vede nici rândul, nici cronologia unei evacuări; vede doar problemele din domeniul lui.
14. **Numele fișierului CSV** nu conține diacritice și nici alte caractere decât litere, cifre, liniuță și liniuță jos.
15. **Planul se înghețează.** Planul din evacuarea pornită nu se recalculează cât evacuarea e în curs; progresul se calculează din el.
16. **Imposibil de inventat.** Nu inventa lățimi de porți, viteze de mers, timpi de reacție sau praguri diferite de cele din 4.6; nu inventa numere de oameni (vin din telemetrie).
17. **Textele de demo.** Procedurile și recomandările treptelor sunt text de demo „de înlocuit cu procedura evenimentului”; nu sunt proceduri reale de siguranță.

## 7. Criterii de acceptare

Testele folosesc datele din 4.8 (teren la 22:14 pentru siguranță, programul de test pentru incident). Fiecare linie este un test.

### Grupul de teste «planul de evacuare» (cinci teste și două verificări de referință)

- Dacă cer planul pentru `sector-1` la 22:14, atunci planul reușește, `people` este egal cu oamenii din telemetrie (17.661), are cel puțin un traseu, fiecare traseu are capacitatea egală cu lățimea înmulțită cu 82 și un drum de cel puțin două puncte.
- Dacă adun capacitățile porților care se deschid, atunci suma este `total_capacity_per_min` (2.624 pentru `sector-1`).
- Dacă împart oamenii la capacitatea totală și adaug reacția de 1,5 minute, atunci `clear_minutes` nu este mai mic decât acest rezultat rotunjit la o zecimală minus 0,1 (15,4 pentru `sector-1`).
- Dacă adun oamenii traseelor afișate, atunci suma depășește 90% din oamenii zonei (traseele mici pot lipsi).
- Dacă citesc ipotezele planului, atunci conțin textul „ipoteze de demo”.
- Dacă cer planul pentru `toata-incinta`, atunci `whole_site` este adevărat, oamenii sunt mai mulți decât la `sector-1` (61.916 față de 17.661) și timpul este mai mare (32,8 față de 15,4 minute); și dacă un plan are atât o poartă lată (peste 6 m) cât și una îngustă (sub 6 m) pe trasee, atunci traseul porții late duce mai mulți oameni.
- Dacă cer planul pentru `scena-1`, atunci `sector_ids` este `sector-1`; dacă cer o zonă necunoscută, atunci planul este refuzat; dacă cer planul pe un magazin numărat, atunci numărul de scrieri este 0.
- Dacă citesc mutările planului, atunci fiecare om apare o singură dată, sunt cel puțin una, și toți sunt din „Securitate și pază” (`dep-46`) sau „Crowd management” (`dep-47`).
- Dacă calculez progresul unui plan cu timpul 15 și reacția 1,5, atunci la 1 minut „în zonă” este 1; pentru orice minut de la 0 la 16 „în zonă” nu crește; suma cotelor este 1 cu toleranță 0,01; la 15 minute `done` este adevărat și „în zonă” este 0.
- Dacă cer planul pentru toată incinta la 9:00, înainte de deschiderea porților, atunci `people` este 0, există trasee și cel puțin o poartă are `opens` adevărat.
- Dacă cer planul pentru `sector-1` la 22:14, atunci cele patru trasee au, în această ordine, porțile `poarta-1` (7.725 oameni, 365 m, 13,9 minute), `poarta-3` (5.421, 506 m, 13,9), `poarta-2` (2.673, 347 m, 13,9) și `poarta-4` (1.842, 499 m, 13,9), cu capacitățile 984, 984, 328, 328 și mutările din 4.8.3 (valori de referință care depind de rețeaua de alei din 07).

### Grupul de teste «cine poate porni sau opri o evacuare»

- Dacă sesiunea este proprietarul, organizatorul, „Crowd Safety Manager” (`F47`) sau „Manager securitate” (`F46`), atunci poate evacua.
- Dacă sesiunea este un post de teren (`47a.1.1.1`), un șef al altui departament (`F49`, `F14`), un post inexistent, un client, un artist, echipa sau lipsa sesiunii, atunci nu poate evacua.
- Dacă un post de teren cere pornirea cu jeton, atunci răspunsul este `NEAUTORIZAT`.

### Grupul de teste «pornire și oprire în doi pași»

- Dacă organizatorul cere pornirea pentru `sector-1` cu motivul „aglomerație”, atunci nicio evacuare nu e activă, întrebarea conține „Confirmi”; după confirmare evacuarea e activă, `exercise` fals, `decision_id` nenul, decizia are `what` care conține „Evacuare”, jurnalul conține `siguranta.evacuation_asked` și `siguranta.evacuation_started`, există un anunț „urgent” cu id-ul evacuării, și numărul cererilor cu `issue_key` „evacuare:<id>” este egal cu numărul mutărilor.
- Dacă folosesc același jeton a doua oară, atunci pornirea e refuzată; dacă cer pornirea pentru `sector-2` cât prima e în curs, atunci codul este `ALREADY_ACTIVE`.
- Dacă folosesc jetonul din altă sesiune (proprietarul pe jetonul organizatorului), după 3 minute, modificat, cu altă cheie sau un șir gol, atunci nu pornește nimic.
- Dacă cer pornirea cu motivul „altul” fără text sau cu un motiv inventat, atunci este refuzată; cu textul „Scurgere de gaz” reușește.
- Dacă pornesc un exercițiu, atunci întrebarea începe cu „EXERCIȚIU”, evacuarea are `exercise` adevărat, există oameni trimiși (trimiteri active); dacă cer încheierea la 10 minute, atunci evacuarea e încă activă până la confirmare; după confirmare nu mai e nimic activ, nu mai e niciun anunț valabil, după 40 de minute nu mai există trimiteri, jurnalul conține `siguranta.evacuation_ended`, jetonul de încheiere nu mai poate fi folosit și o nouă cerere de încheiere este refuzată.
- Dacă pornesc la 22:14 și încheiere la 22:24, atunci evacuarea este în vigoare la 22:19, nu la 22:09 și nu la 22:26.
- Dacă șeful securității (`F46`) pornește o evacuare, atunci decizia are `decided_by_post_id` `F46`; instrucțiunea unui om mutat are destinația mutării; instrucțiunea unui om de la o poartă liberă începe cu „Deschide”; a unui om departe de zonă începe cu „Rămâi”.
- Dacă o evacuare pornită de un jeton s-a încheiat și jetonul de pornire e folosit din nou în cele 2 minute, atunci răspunsul este `CONFIRMARE_FOLOSITA` și nu rămâne nicio evacuare activă.
- Dacă un jeton de încheiere deja folosit e încercat după pornirea unei a doua evacuări, atunci nu o încheie.
- Dacă organizatorul confirmă jetonul din alt browser cu aceeași autentificare, atunci pornește.
- Dacă pornesc o evacuare reală cât sursa e Simularea, atunci participanții văd un anunț „urgent” fără cuvântul „simul”.
- Dacă trimit de două ori același anunț prin trimiterea simplă, atunci ambele reușesc și se scriu două decizii.

### Grupul de teste «praguri de densitate»

- Dacă citesc densitatea unui sector, atunci `area_estimated` este adevărat și densitatea este oamenii împărțiți la suprafața utilă (1,58 pentru `sector-1` la 22:14).
- Dacă verific pragurile 1,8; 1,9; 2,05, atunci sunt valide; cu atenție sub minim, cu atenție 2 și acțiune 1,9, cu 1,8; 1,85; 5, cu un număr nenumeric, atunci sunt invalide.
- Dacă salvez 1; 1,5; 2, atunci pragul „atenție” efectiv este 1 și jurnalul are `siguranta.thresholds`; dacă încerc 9; 9,5; 10, atunci e refuzat și pragul rămâne 1; după resetare pragurile sunt cele de pornire și starea are `thresholds` nul.
- Dacă densitatea este 1,95, atunci treapta este 2; la 2,1 este 3; la 1,2 este 0 (cu pragurile de pornire).
- Dacă cobor pragurile la 0,9; 2,5; 3 la 22:00, atunci apar mai multe probleme „sector aglomerat”; cea nouă are gravitatea 1, titlul conține „treapta „Atenție”” și „estimat”.
- Dacă cobor pragurile la 1,3; 1,5; 1,7 și urmăresc prognoza între 17:00 și 23:00 din 15 în 15 minute, atunci apare o avertizare cu cheia care începe cu „urmeaza:” și titlul conține „treapta „(Atenție|Acțiune|Oprire intrări)”” și „persoane pe m², estimat”.
- Dacă încarc densitatea la 22:14 cu pragurile de pornire, atunci toate cele patru sectoare sunt sub prag (1,58; 1,76; 1,18; 1,28) și cota de umplere la care se atinge „atenție” este 0,8322 la `sector-1`.

### Grupul de teste «jurnalul de incident»

- Dacă organizatorul acționează pe `sector_aglomerat:sector-1` cu „trimite echipa” și citesc cronologia, atunci prima intrare e „Observat”, apar „Decizie”, „Trimis”, „Confirmat”, intrările sunt în ordine cronologică, confirmările au `mode` „simulat”, CSV începe cu marca BOM, antetul conține „;”, numele fișierului se termină cu „.csv”; pentru o cheie inexistentă citirea e refuzată.
- Dacă pornesc și opresc de două ori aceeași zonă la 20 de minute distanță și citesc fiecare cronologie, atunci fiecare are exact două intrări „cerută”, exact o intrare „Încheiat” și nicio intrare în afara intervalului de la 5 minute înainte de pornire până la 1 minut după încheiere.
- Dacă o evacuare pornită la 22:14 e citită la 22:17, atunci lista incidentelor conține rândul „Evacuare: Zona Beach, Please! Stage” cu gravitatea 3 și cronologia are intrările „Informare”, „Decizie”, „Observat”, „Anunț”, zece „Trimis”, zece „Confirmat” cu `mode` „simulat” și zece „Ajuns la loc”.
- Dacă dau CSV-ul unei evacuări, atunci numele fișierului este „scena-jurnal-incident-evacuare-evacuare-001.csv” și antetul este „Incident;Ora;Pas;Cine;Ce s-a întâmplat;Răspuns”.

### Grupul de teste «evacuarea prin GraphQL»

- Dacă organizatorul cere, confirmă, citește vederea de control și încheie în doi pași, atunci după cerere nu e nimic activ, după confirmare vederea are `safety.evacuation` cu zona și `can_evacuate` adevărat, după cererea de încheiere evacuarea e încă activă, după confirmare nu mai e.
- Dacă un post de teren, un șef de alt departament, un client, un artist sau echipa încearcă să planifice, să ceară, să încheie, să confirme sau să schimbe pragurile, atunci fiecare operație dă eroare (refuzat) și nu rămâne nicio evacuare activă.
- Dacă șeful „Crowd management” (`F47`) cere planul pentru `sector-2`, atunci reușește; jetonul lui nu merge cu organizatorul, nici cu proprietarul; merge cu el; decizia are `decided_by_post_id` `F47`; poate schimba pragurile.
- Dacă interoghez controlul cu o evacuare în ea, atunci câmpul `safety` există și numărul de scrieri e 0.
- Dacă organizatorul pornește un exercițiu și citește lista de incidente și cronologia lui, atunci rândul are titlul care începe cu „EXERCIȚIU”, cronologia are intrări „Trimis” și „Confirmat” cu `mode` „simulat” și `exercise` adevărat, iar un post al altui departament primește nul la cronologie.

### Grupul de teste «QM și siguranța»

- Dacă întreb „care e densitatea la scena mare?”, atunci planul QM are unealta `density_of`, răspunsul conține „persoane pe metru pătrat” și „estimat”, toate numerele vin din date și nu se schimbă nimic.
- Dacă întreb „ce se întâmplă dacă evacuez zona Beach, Please! Stage?”, atunci răspunsul conține „Dacă evacuezi” și „N-am pornit nimic”, nu e propunere în așteptare, nu există evacuare și nicio cerere; „ce se întâmplă dacă evacuez toată incinta” folosește unealta `evacuation_plan` cu `toata-incinta`.
- Dacă cer „pornește evacuarea zonei Beach, Please! Stage, exercițiu”, atunci tura cere „Confirmi?” (prompt-ul se termină cu „Confirmi?” și începe cu „EXERCIȚIU”), nu pornește nimic; un „nu” în tura următoare lasă totul neschimbat („nu fac nimic”); un „Da” pornește exercițiul („Evacuare pornită”), `exercise` adevărat, decizia are în `why` „dat vocal, prin QM”, `started_by` conține „prin QM”; același „Da” a doua oară spune „deja folosită”; numărul cererilor este egal cu numărul mutărilor.
- Dacă spun „evacuarea zonei Beach, Please! Stage?”, „cât ar dura să evacuăm sectorul Nibiru Arena” sau doar „da”, atunci nu se propune nicio pornire.
- Dacă un post de teren cere să planifice sau să pornească, atunci răspunsul conține „doar organizatorul și șeful siguranței”, fără propunere; „Crowd Safety Manager” (`F47`) primește „Confirmi?”.
- Dacă ecranul privește o oră în urmă și cer pornirea, atunci tura aduce cursorul la prezent, cere „Confirmi”, nu pornește nimic.

### Grupul de teste «exercițiul din Regie»

- Dacă rulez pas cu pas „Evacuare parțială a sectorului scenei mari”, atunci după primul pas planul e calculat și nimic nu e pornit; după al doilea e activ un exercițiu cu `time_scale` 15 pe `sector-1`, cu decizia „EXERCIȚIU…”; peretele spune exercițiu, primul anunț al participanților începe cu „EXERCIȚIU”, cererile sunt marcate „EXERCIȚIU”, lista de incidente are rândul cu „EXERCIȚIU”, există oameni trimiși; după al cincilea pas nu mai e activ nimic; după al șaselea scenariul e „terminat”; apoi nu există evacuare în vigoare, nici bannerul pe perete, nici anunț valabil, nici trimiteri o oră mai târziu, ceasul de control revine, iar cronologia exercițiului are `exercise` adevărat, `closed_at` nenul și o intrare „Încheiat”.
- Dacă rulez scenariul automat, atunci se termină, nimic nu rămâne activ și există exact o evacuare în istoric.
- Dacă o evacuare e în curs, atunci o a doua pornire a scenariului este refuzată.

### Grupul de teste «urgență (UX-003)»

- Dacă o evacuare pornită de un jeton a fost încheiată, atunci același jeton, încă în cele 2 minute, dă `CONFIRMARE_FOLOSITA`.
- Dacă încerc să închei a doua evacuare (`sector-2`) cu jetonul de încheiere al primei, atunci nu o încheie.
- Dacă alt browser cu aceeași autentificare de organizator confirmă jetonul, atunci pornește (comportament de păstrat).
- Dacă pornesc o evacuare reală cât sursa e Simularea, atunci anunțul „urgent” se vede pe paginile participanților fără „simul” în text.

### Grupul de teste «dicționarul și glosarul siguranței»

- Dacă citesc dicționarul românesc, atunci etichetele motivelor sunt exact cele din domeniu, iar etichetele, procedurile și recomandările treptelor sunt exact textele domeniului.
- Dacă iau fiecare zonă care se poate evacua și planul ei, atunci numele zonei, ipotezele, sarcinile mutărilor și nota au o traducere engleză fără cuvinte românești rămase (în afară de nume proprii); în română textul rămâne neschimbat; „Toată incinta” devine „Whole site”, „Sectorul scenei Beach, Please! Stage” devine „Sector of Beach, Please! Stage”.
- Dacă cer pornirea pentru fiecare motiv, atunci întrebarea tradusă începe cu „Confirm the evacuation of “” (sau „DRILL. Confirm the evacuation of “” pentru exercițiu) și se potrivește cu forma „<n> people move (simulated estimate), estimated time <m> minutes. The decision belongs to the safety officer.” cu numerele englezești; întrebarea de încheiere pentru „Toată incinta” exercițiu devine exact „DRILL. Confirm ending the evacuation of “Whole site”? The zone is considered safe, and the announcement to participants is withdrawn.”.
- Dacă o evacuare e pornită de QM, atunci „Organizator, dat vocal, prin QM” devine „Organiser, by voice, through QM”.
- Dacă primesc refuzurile motivului lipsă și pragurilor invalide, atunci au traducere engleză; „Rolul tău nu are voie să facă asta.” devine „Your role is not allowed to do that.”.
- Dacă dau glosarului un text necunoscut („Scurgere de gaz”) sau gol, atunci îl întoarce neschimbat.
- Dacă desenez rezumatul planului și bannerul fără limbă, atunci textul românesc conține „de oameni, timp estimat” și „Pe ce se sprijină cifrele”; bannerul pentru „Toată incinta”, exercițiu, 4,6 minute, motiv „Exercițiu” conține „EXERCIȚIU · Evacuare în curs: Toată incinta” și „de 4 min · Exercițiu · plan de demo, decide responsabilul de siguranță”. În engleză conține „What the figures rest on”, „DRILL · Evacuation under way: Whole site” și „for 4 min · Drill · demo plan, the safety officer decides”, fără cuvinte românești rămase.

### Grupul de teste «mulțimea în timpul unei evacuări» (în [07](07-harta-3d.md))

- Dacă pornesc o evacuare a lui `sector-1` (motiv „aglomerație”, 22:14), atunci imediat după pornire hărțile primesc evacuarea, nu se desenează fluxuri „evac:”; la 0,6 din timpul de golire există oameni care merg pe traseele planului; după timpul de golire plus 1 minut nu mai există, iar oamenii sectorului sunt 0.

### Grupul de teste «raportul artistului»

- Dacă dau numele „Trupa Nisipul Cântă” sau „  Fanfara Lunii Plate!! ”, atunci id-urile sunt `trupa-nisipul-canta` și `fanfara-lunii-plate`.
- Dacă artistul anunță o întârziere de 120 de minute cu nota „ Ne prinde ploaia. ”, atunci anunțul are `act` `trupa-nisipul-canta`, `act_name`, `slot_id` `slot:2027-07-08-mare-nisip`, `kind` „intarziere”, `minutes` 120, `reason` nul, nota „Ne prinde ploaia.”, status „nou”, decizie nulă, `created_at` momentul, și o singură intrare `artist.reported` cu `report_id`, `act`, `kind`, `minutes`.
- Dacă trimit: anulare fără motiv, anulare cu motivul „vreme”, întârziere fără minute, cu 2, cu 1000, cu 12,5, felul „plecat”, un act inexistent, o notă de 301 de caractere, atunci fiecare e refuzat și lista de anunțuri rămâne goală; o anulare cu motivul „sanatate” reușește.
- Dacă un al doilea anunț vine după un anunț nehotărât, atunci îl înlocuiește (rămâne unul, cel nou, „anulare”); dacă primul e „în lucru”, atunci al doilea e refuzat cu `ALREADY_DECIDED`; dacă e „rezolvat”, atunci al doilea reușește.
- Dacă un anunț de anulare e trimis, atunci primul semnal din „Ce arde azi” are id `incident:<id>`, gravitatea 3, sursa „logistică”, legătura `/consola/incident/<id>` și titlul „Trupa Nisipul Cântă nu mai poate ajunge”.
- Dacă scriu minutele 1, 5, 19, 20, 30, 100, 120, atunci rezultatul este „1 minut”, „5 minute”, „19 minute”, „20 de minute”, „30 de minute”, „100 de minute”, „120 de minute”.

### Grupul de teste «pagina artistului: datele»

- Dacă citesc vederea actului „Trupa Nisipul Cântă”, atunci numele este corect, intervalul este `slot:2027-07-08-mare-nisip`, transporturile sunt `transport:08-retur` și `transport:08-tur` (ordonate după id), primul are furnizorul „Autocare Fictive SRL”, există 3 sarcini cu termenul în ziua de 8 iulie 2027, materialul „Interviu cu Trupa Nisipul Cântă (exemplu)”, clipurile și vizualizările sunt peste zero, primii fani sunt cel mult 5 și ordonați descrescător după vizualizări, suma lor nu depășește totalul, și există un nume pentru premiul „timp cu artistul preferat”.
- Dacă cer vederea unui act inexistent, atunci rezultatul este nul; pentru „Fanfara Lunii Plate” partea de fani are materiale goale, zero vizualizări, zero clipuri, listă goală.

### Grupul de teste «opțiunile organizatorului»

- Dacă artistul întârzie 30 de minute, atunci există o singură variantă: id `muta:30`, tip „muta”, eticheta „Mută cu 30 de minute”, noua oră 2027-07-08T22:00, 2 transporturi, 3 sarcini, 5 bilete de o zi și propoziția „Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.”.
- Dacă „Formația Ceasul Verde” întârzie 120 de minute (s-ar suprapune), atunci varianta este `muta:210`, noua oră 2027-07-07T22:30, eticheta conține „cel mai apropiat interval liber”.
- Dacă „Trupa Nisipul Cântă” anulează cu motivul „sănătate”, atunci există două intervale libere pe zile diferite, niciunul pe 8 iulie; înlocuirile sunt „Formația Ceasul Verde” și „Duo Umbrela Roșie” (în această ordine; niciunul nu cântă pe 8 iulie); ultima variantă este „anuleaza”; fiecare propoziție începe cu „Atinge ”.
- Dacă anunțul nu există sau e deja hotărât, atunci nu are variante.

### Grupul de teste «hotărârea unui anunț»

- Dacă hotărăsc o anulare fără nicio alegere, cu o alegere necunoscută („bani”), cu o variantă inventată, pentru un anunț inexistent, atunci erorile sunt `FAN_CHOICE_REQUIRED`, `BAD_FAN_CHOICE`, `OPTION_NOT_FOUND`, `REPORT_NOT_FOUND`; anunțul rămâne „nou”, intervalul nu are schimbare, nu există sarcini, nu există `incident.decided`.
- Dacă hotărăsc „anuleaza” cu cele trei alegeri, atunci intervalul are schimbarea „anulat”, anunțul este „în lucru”, decizia are `option` „anuleaza”, `fan_choices` complete, `by` cine a hotărât, `tickets_notified` 5; fiecare dintre cele patru echipe are cel puțin o sarcină, toate „de făcut” și cu titlul începând cu literă mare; există o sarcină de transport cu „Autocar spre Trupa Nisipul Cântă” și una de suport cu „rambursare”; exact cele 5 bilete de o zi ale zilei au notificări cu textul „nu va mai avea loc”, nu și celelalte; jurnalul are o `incident.decided`, tot atâtea `team.task_created` cât sarcinile și cinci `incident.notified`.
- Dacă citesc notificările și sarcinile după o anulare, atunci niciuna nu conține „îți returnăm”, „vei primi banii”, „banii înapoi” sau „garant”, iar prima notificare conține „nimic nu se rambursează automat”.
- Dacă hotărăsc a doua oară același anunț, atunci `ALREADY_DECIDED`.
- Dacă hotărăsc o întârziere „muta:120” fără alegeri, atunci intervalul începe la 2027-07-08T23:30 cu schimbarea „mutat” și ora de dinainte 21:30, autocarul `transport:08-tur` pleacă la 22:30, sunt 5 bilete anunțate cu un text care conține „nu mai începe” și fără `incident`, există un `support.notice` și un `slot.moved`, și fiecare echipă are sarcini.
- Dacă hotărăsc „inlocuieste:duo-umbrela-rosie” cu alegerea „rambursare”, atunci intervalul are actul „Duo Umbrela Roșie” cu schimbarea „înlocuit” și „Trupa Nisipul Cântă” ca act vechi, autocarul `transport:08-tur` are eticheta „Autocar spre Duo Umbrela Roșie”, iar o sarcină conține „Probă de sunet pentru Duo Umbrela Roșie”.
- Dacă anulez „Trupa Nisipul Cântă”, atunci un alt concert (`slot:2027-07-08-mare-ceata`) poate fi mutat acolo unde cânta cea anulată (înainte nu), pentru că un interval anulat lasă locul liber.

### Grupul de teste «alegerile fanilor»

- Dacă un bilet alege „altă zi”, atunci o zi din afara programului sau ziua curentă dă `BAD_DAY`; „2027-07-09” reușește; zilele oferite sunt 7 și 9 iulie; biletul are ziua nouă și dispare din biletele de o zi ale zilei vechi; confirmarea este „Biletul tău e acum valabil pe 2027-07-09.”; alte bilete nu se schimbă.
- Dacă un bilet alege „beneficiu”, atunci un beneficiu care nu e de compensare sau inexistent dă `BAD_BENEFIT`; `benefit:program:upgrade` reușește și stocul scade cu 1; beneficiile nu compensatorii rămân neatinse (stocul de `benefit:clipuri:upgrade` rămâne 1); cu stoc 0 dă `OUT_OF_STOCK`; `benefit:program:credit` reușește.
- Dacă un bilet alege „rambursare” cu nota „Nu pot veni în altă zi.”, atunci se deschide un caz cu `barcode`, intenția „refund”, motivul „needs_human”, starea „open” și întrebarea „Cerere de rambursare …”; comenzile nu se schimbă; textul de confirmare conține „Un om” și nicio promisiune; semnalul `suport:case:<id>` apare în „Ce arde azi”; alegerea păstrează `case_id`.
- Dacă anunțul oferă doar „altă zi”, atunci „beneficiu” dă `CHOICE_NOT_OFFERED`, o alegere necunoscută `BAD_CHOICE`, a doua „alta_zi” `ALREADY_CHOSEN`, un cod inexistent `TICKET_NOT_FOUND`, un bilet fără înștiințare `NO_CHOICE_OFFERED`; ziua rămâne cea aleasă prima oară.
- Dacă trei bilete aleg câte „altă zi”, „beneficiu”, „rambursare”, atunci numărătoarea este `notified` 5, `alta_zi` 1, `beneficiu` 1, `rambursare` 1, `fara_alegere` 2; pentru un anunț inexistent toate sunt 0.

### Grupul de teste «echipele»

- Dacă preiau prima sarcină, atunci este „preluat” cu `taken_by` cel care a preluat; o a doua preluare de altcineva nu schimbă `taken_by`; terminarea o duce în „gata” cu `done_at` momentul; terminând toate, în afară de ultima, anunțul rămâne „în lucru” și semnalul are detaliul „<n-1> din <n> sarcini sunt gata.” (titlul „Incident în lucru: Trupa Nisipul Cântă”); fără `incident.resolved`; la ultima, anunțul devine „rezolvat”, semnalul dispare, există exact o `incident.resolved`; un id inexistent dă `TASK_NOT_FOUND`.
- Dacă citesc produsul de o zi din datele demo, atunci are o singură zi (`nr_of_days` 1).

### Grupul de teste «programul public»

- Dacă citesc programul de pornire (datele „generice” de test), atunci sunt trei zile (7, 8, 9 iulie 2027), în prima zi scenele „Scenă 1” și „Scenă 2”, patru scene în total, și toate intervalele sunt „normal” fără notă.
- Dacă mut un interval la 22:00 sau anulez altul, atunci primul e „modificat” cu `start` „22:00” și nota „Înainte începea pe 8 iulie, 21:30.”, al doilea e „anulat” cu „Concertul nu mai are loc.”.
- Dacă înlocuiesc „Trupa Nisipul Cântă” cu „Duo Umbrela Roșie”, atunci intervalul rămâne în ziua 8 iulie, cu numele nou și status „modificat”.

### Grupul de teste «paza hotărârii și a alegerii» (securitate)

- Dacă un client, un artist, echipa sau fără sesiune încearcă să hotărască un anunț, atunci primește `NEAUTORIZAT` și `notified` 0; anunțul rămâne „nou” și nu se creează sarcini; organizatorul și proprietarul pot hotărî (5 bilete anunțate).
- Dacă clientul, artistul, echipa sau fără sesiune citesc lista de anunțuri și un anunț, atunci primesc listă goală și nul; organizatorul primește un anunț și vederea lui.
- Dacă un client alege pentru biletul altuia, fără sesiune de cumpărător, ca artist sau fără sesiune, atunci răspunsul este `NEAUTORIZAT` și biletul altuia nu se schimbă; pentru propriul bilet alegerea reușește.
- Dacă un client sau un artist încearcă să preia sau să termine o sarcină, atunci primește `NEAUTORIZAT` și sarcina rămâne „de făcut”; echipa și organizatorul preiau, proprietarul poate; lista de sarcini e goală pentru client și plină pentru echipă.

### Scenariul de browser

Nu există un scenariu de browser propriu acestui modul; evacuarea se demonstrează prin scenariul „Evacuare parțială a sectorului scenei mari” ([37](37-regie-scenarii.md)). Pentru verificare manuală: pe `/control` deschid „Evacuare”, aleg „Sectorul scenei Beach, Please! Stage” și „Exercițiu”, apăs „Arată planul” (apare „Zona Beach, Please! Stage (sectorul scenei Beach, Please! Stage): 17.661 de oameni, timp estimat 15,4 min”), apăs „Pornește evacuarea…”, apoi „Confirm exercițiul”: apare bannerul „EXERCIȚIU · Evacuare în curs: …” pe Event Control și pe `/regie/perete`; apăs „Încheie evacuarea” și „Confirm încheierea”: bannerul dispare.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Siguranța publicului” al aplicației Cue Drop, exact după fișierul „Modulul 21: Siguranța publicului”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal (02), cadrul și limba (03), datele demo (04), structura cu sectoare, porți, scene, posturi și registrul de decizii (06), harta (07), Event Control cu vederea de control și cu cererile către oameni (08), mesajele și jurnalul (11), oamenii (12), departamentele și `/echipa` (13), oamenii de pe teren și anunțurile către participanți (14), logistica și programul (19), pagina biletului (25) și QM (10). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele și constantele** (secțiunile 4.1 la 4.7 și 4.6): colecția `siguranta` cu cheia `state`, evacuarea, planul, pragurile, anunțul de artist, sarcina, alegerea; constantele fixe (82, 1 m/s, 90 de secunde, 21 m², 40%, lățimile porților, limitele pragurilor).
> 2. **Calculul planului și al densității** ca funcții pure (secțiunile 5.2, 5.2.1, 5.7 și regulile SIG-07 la SIG-11, SIG-33 la SIG-36): oamenii din telemetrie, drumul pe alei, timpul prin înjumătățire, împărțirea pe porți, trasee, mutări, rânduri de densitate, trepte, verificarea pragurilor. Scrie testele cu valorile din 4.8.2 și 4.8.3.
> 3. **Drepturile și jetonul** (SIG-01 la SIG-05, SIG-15, SIG-16): cine poate evacua, jetonul semnat de 2 minute, o singură folosire, legat de sesiune și de fel.
> 4. **Pornirea și încheierea** (secțiunile 5.3, 5.4, 5.5 și SIG-17 la SIG-25): cererea, confirmarea, decizia în registru (4.9.2), anunțul (4.9.3), cererile către oameni, starea, jurnalul (4.9.1), efectele încheierii.
> 5. **Progresul, instrucțiunile și exercițiul accelerat** (secțiunea 5.6 și SIG-26 la SIG-31).
> 6. **Operațiile API** (secțiunea 5.8) cu poarta pe operații (SIG-05) și refuzurile exacte.
> 7. **Jurnalul de incident** (secțiunea 5.9, SIG-41 la SIG-45): lista, cronologia unei probleme, cronologia unei evacuări, exportul CSV.
> 8. **Incidentul unui artist** (secțiunea 5.10): anunțul (5.10.1), variantele (5.10.2), hotărârea cu înștiințări, sarcini și decizie (5.10.3), alegerea fanului (5.10.4), sarcinile echipelor (5.10.5), vederea artistului (5.10.6), programul public (5.11).
> 9. **Interfața** (secțiunea 3): butonul din antet (3.1), bannerul (3.2), panoul „Siguranță” cu formular, confirmare, evacuare în curs, rezumatul planului și densitate (3.3), cardul de pe `/eu` (3.4), cardul „Anunț” de pe bilet (3.7), formularul și cardul artistului (3.8), cu textele RO și EN exact cum sunt date și glosarul din 5.12.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nicio evacuare nu pornește sau se încheie fără două confirmări cu jeton semnat; jetonul este al sesiunii, de 2 minute, o singură dată; planul nu scrie nimic; nu inventa lățimi, viteze, timpi de reacție sau praguri; fiecare ecran cu un plan spune că decizia aparține responsabilului de siguranță; un exercițiu este marcat peste tot; doar un exercițiu poate fi accelerat; nu promite niciodată bani unui fan; un anunț de artist hotărât nu se mai schimbă; doar organizatorul și proprietarul hotărăsc; doar proprietarul biletului alege pe bilet; nu folosi niciun serviciu extern; nu scrie chei sau parole nicăieri. Fără chei API, totul trebuie să meargă.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind datele din secțiunea 4.8; modulul e gata când toate trec, iar verificarea manuală din „Scenariul de browser” merge în browser.

## 9. Prioritate la demo

**Important.** Evacuarea cu două confirmări, planul cu trasee pe hartă și bannerul roșu pe toate ecranele sunt cel mai dramatic și mai ușor de înțeles moment al unei demonstrații de siguranță; incidentul unui artist arată cum o schimbare de program ajunge la echipe și la fani. Nu este obligatoriu: Event Control merge fără el.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | Planul de evacuare (oameni din telemetrie, trasee spre porți, timp), pornirea și încheierea în doi pași cu jeton, bannerul pe Event Control, panoul „Siguranță” cu zona, motivul, planul și confirmarea, densitatea pe sector cu treptele și pragurile implicite | 3 ore |
| Bun | Anunțul urgent către participanți, cererile către oameni și mutările echipelor, decizia în registru, bannerul pe `/eu` cu instrucțiunea postului și pe perete, pragurile editabile cu jurnal, jurnalul de incident cu cronologie și CSV, exercițiul accelerat din Regie | plus 3 ore |
| Complet | Incidentul unui artist cap-coadă: formularul artistului, variantele cu efectul lor, hotărârea cu înștiințări, sarcinile celor patru echipe, alegerile fanilor pe bilet, rezolvarea incidentului, programul public cu modificări, glosarul englez complet, evacuarea prin QM | plus 4 ore |
