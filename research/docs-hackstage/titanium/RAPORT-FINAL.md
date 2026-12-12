# SCENA în noul aspect Titanium Dark: raport final

Data: 4 decembrie 2026. Ramura de lucru: `titanium-dark`.

## Pe scurt

- **Ce s-a făcut:** toată aplicația SCENA are acum aspectul întunecat din Figma (Titanium Dark).
- **Ce nu s-a schimbat:** ce face aplicația. Toate paginile, butoanele, permisiunile și confirmările merg ca înainte.
- **Unde e:** doar pe ramura `titanium-dark`, pe calculatorul de lucru. Nimic nu a ajuns pe site-ul public.
- **Ramura `main`:** neatinsă.
- **Când ajunge pe site:** numai când spui tu. Atunci ramura `titanium-dark` se unește cu `main`.

## Ce s-a schimbat

- **Culorile și fonturile:** fond negru-albăstrui, carduri gri închis, acțiunile principale în cyan. Un singur font, Inter, cu aceleași mărimi peste tot.
- **Meniul din stânga:** logo-ul „scena.” cu pulsul, alegerea evenimentului, cele cinci grupe de meniu cu iconițe, contul jos.
- **Bara de sus:** un singur „unde sunt” (Scena / pagina), căutarea „Caută în Scena… ⌘K” și comutatorul RO/EN.
- **Antetul paginii:** titlul, o linie care spune ce e pagina, butoanele în dreapta, la înălțimea titlului.
- **Cifrele de sus:** un rând de carduri cu aceeași mărime pe toate paginile.
- **Panoul din dreapta:** aceeași lățime pe toate paginile; pe ecrane mai înguste coboară sub conținut.
- **Event Control:** harta 3D și harta plată au rămas cele adevărate. S-au schimbat doar rama, butoanele și panourile din jur.
- **Ferestrele care se deschid peste pagină:** evacuarea, anunțul, QM, moderarea, căutarea și detaliile de sector au aspectul nou.
- **Ultimele retușuri (azi):** 20 px sub fiecare antet de pagină, sumele de bani pe un singur rând pe telefon, panoul „Propune o decizie” cu o linie de explicație.
- **O eroare reparată (azi):** după o vizită în Event Control, pe un ecran mare, nicio altă pagină nu mai mergea derulată în jos. Cauza: aplicația ține Event Control ascuns în fundal, iar blocarea derulării rămânea activă. Acum blocarea ține doar cât Event Control e chiar pe ecran. Am verificat: din Event Control în Venituri și în Program, la 1920x1080, pagina se derulează. Aceeași reparație e și pe `main`, făcută acolo de alt coleg; aici am preluat-o și am mutat pe același semn două reguli ale barei de sus.

## Testele, cu cifrele reale

Toate au rulat pe calculatorul de lucru, fără chei de servicii externe, cu o copie de date care se șterge la final (`SCENA_PERSIST=0`).

- **Verificarea codului (`npx tsc --noEmit`):** fără nicio eroare.
- **Verificarea stilului de cod (`npx eslint src tests`):** fără nicio eroare.
- **Testele rapide (`npx vitest run`):** 380 de fișiere, **4042 de teste trecute din 4042**.
- **Testele care folosesc aplicația ca un om (`npm run e2e`), rularea finală:** **278 trecute pe serverul principal și 6 pe al doilea server, 0 picate**, în 23 de minute.
- **O rulare mai devreme azi:** 277 trecute și 1 picat (un test din Frontrow: punctele unui fan nu apăruseră încă după aprobare). În rularea finală a trecut. Detaliile sunt mai jos, la „Ce e încă greșit”.
- **Datele de lucru:** fișierul `.data/store.json` a rămas identic (aceeași amprentă `180c72899051dca87fbc2e7c6a36b008`).

## Unde ne-am abătut de la design, intenționat

- **Text închis pe butoanele cyan:** textul alb pe cyan nu se citește destul de bine. Textul închis trece pragul de lizibilitate.
- **Fără grafice mici în carduri (sparkline):** aplicația nu are istoricul din care să le deseneze. Nu am pus grafice inventate.
- **Fără vreme:** aplicația nu are o sursă de vreme. Nu am pus o vreme inventată.
- **Fără cifre în meniu:** cifrele din meniul din design sunt exemple. Aplicația nu le are, așa că nu le-am pus.
- **Butoanele hărții rămân pe hartă:** acolo sunt la îndemână când lucrezi cu harta.
- **Butoane din design fără funcție:** unele ecrane din Figma sunt „Concept” și au butoane care nu fac nimic în aplicație. Nu le-am pus, ca să nu păcălească pe nimeni.
- **Patru ferestre din design nu există în aplicație:** Previzualizare anunț, Revizuiește decizia, Filtre și sortare, Verifică un cod. Funcția lor există deja în pagină: nota de verificare din anunț, blocul „Hotărăște” din Decizii, filtrele din fiecare listă, cititorul de coduri din Poartă. Acestea au primit aspectul ferestrelor.
- **Ce are aplicația și designul nu:** am păstrat. De exemplu bannerul demo, etichetele „Simulare” și „date de test”, telecomanda de prezentare, mesajul artistului.

## Telefon

- **Figma nu are ecrane de telefon.** Variantele de telefon sunt adaptările noastre.
- **Pe telefon:** meniul devine o bară jos (Event Control, Ce arde azi, Mesaje, Mai mult), cardurile cu cifre stau câte două pe rând, panoul din dreapta coboară sub conținut.
- **Atingere:** butoanele au cel puțin 44 px înălțime când ecranul e atins cu degetul.
- **Capturi:** câte una pentru fiecare ecran, în `telefon/`.

## Ce NU s-a verificat

- **Un telefon adevărat:** doar un browser care imită un telefon.
- **Un cititor de ecran** (pentru nevăzători): nu s-a încercat.
- **O placă video reală** pentru harta 3D: harta a mers în browserul de test, nu pe mai multe calculatoare.
- **Modelul de inteligență artificială real:** toate verificările au mers fără chei, cu răspunsurile din reguli.
- **Site-ul public:** nimic nu a fost pus acolo, deci nimic nu s-a verificat acolo.

## Ce e încă greșit sau incomplet

- **Un test din Frontrow e instabil:** „un fan de modă veche … contul și profilul sunt unul la unul”. A picat o dată în rularea completă și a trecut în cea finală. Rulat singur, pică de fiecare dată (3 din 3), dar la alt pas: acolo cere ca în lista de rezultate să apară și un fan „Fără bilet”, iar într-o aplicație proaspătă toți fanii din frunte au bilet. Codul acelei pagini (regulile, datele, butoanele) nu a fost atins de redesign. Testul trebuie făcut independent de ordinea în care rulează. Nu l-am slăbit.
- **Echipa și Program** nu au rândul de cifre și panoul din dreapta din design. Aplicația nu are aceste cifre, iar pagina Echipa e văzută și de echipe care nu pot da sarcini. Am păstrat paginile cum sunt, în aspectul nou.
- **Pagina Echipa** se vede goală într-o aplicație proaspătă („Nicio sarcină acum”). Cu sarcini nu am verificat-o.
- **Un mesaj scurt (notificarea din colț)** acoperă pentru câteva secunde cardurile cu cifre de sus, după ce scrii o decizie.
- **Paginile publice** (magazin, bilet, aplicația fanilor, pagina artistului, campanii) au doar culorile și fonturile noi. Nu au cadre Figma.

## Unde găsești dovezile

- `comparatie/`: designul (stânga) lângă aplicație (dreapta), pentru fiecare din cele 34 de ecrane și pentru ferestre (6 care există, plus 2 care arată ce ține locul ferestrelor lipsă). Event Control e capturat cu seara grea pornită.
- `telefon/`: fiecare ecran pe telefon.
- `inainte/`: cum arăta aplicația înainte.
- `ACOPERIRE-RUTE.md`: toate cele 89 de pagini și 34 de rute de server, fiecare cu starea ei.

## Cum vezi aplicația pe calculatorul tău

```
cd /Users/qmpro/Desktop/Proiecte/hackstage-2026/app-titanium
export SCENA_PERSIST=0 ANTHROPIC_API_KEY= ELEVENLABS_API_KEY= HEYGEN_API_KEY= SCENA_BRIDGE_KEY=
npx next dev -p 4600
```

Apoi deschizi `http://localhost:4600` în browser. În acest mod nu se cere parolă, iar datele sunt doar în memorie și dispar când oprești (Ctrl+C).
