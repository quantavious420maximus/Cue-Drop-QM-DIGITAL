# Acoperirea rutelor: SCENA Titanium Dark

Ramura `titanium-dark`. Inventar refăcut din `src/app` pe 2026-12-04: **89 de pagini și 34 de handlere**, comparate fișier cu fișier cu `source/app-route-inventory.json` din pachetul de predare: 123 în ambele, niciuna doar într-o parte. Nicio rută ștearsă, redenumită sau inaccesibilă. Niciun fișier `route.ts`, `src/domain/**`, `src/twin/**` sau `src/lib/session.ts` nu a fost modificat față de punctul de plecare (`3b591a0`).

**Stări:** *potrivește structura* = aceeași ordine de blocuri ca în cadrul Figma; *adaptat* = limbajul vizual Figma, structura păstrează funcțiile aplicației; *doar tokenuri* = culori, fonturi, carduri și componente comune noi, fără cadru Figma; *handler neatins* = rută de server, logica neschimbată.

Peste tot rămân: bannerul demo, etichetele „Simulare”/„Live”, „simulat”, „date de test”, testele `data-testid`, textele RO și EN.

## Pagini și handlere

| Rută | Tip | Cadru Figma | Stare | Păstrat deși designul nu are | Din design lăsat deoparte și de ce |
|---|---|---|---|---|---|
| `/` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/artist/[act]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/artist/[act]/misiuni` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/bilet/[barcode]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/bilet/[barcode]/locatie` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/bilete` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri („Beach, Please!” din magazin lăsat exact cum era) | nimic (nu are cadru Figma) |
| `/campanii/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/campanii/[id]/inscriere` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/campanii/[id]/participant/[fanId]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/comanda/[order]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/consola` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/acreditari` | pagină | 12:3081 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/anti-frauda` | pagină | 13:9030 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/bucla` | pagină | 13:6232 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/bugete` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/clipuri` | pagină | 13:5830 | potrivește structura | confirmarea moderării cu motiv; toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/contracte` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/contracte/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/creierul` | pagină | 13:9832 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/decizii` | pagină | 12:1855 | adaptat | titlul „Registrul deciziilor”, formularul „Propune o decizie” în panoul din dreapta, blocul „Hotărăște” în pagină | dialogul „Revizuiește decizia” (în aplicație e blocul din pagină), butonul „Decizie nouă” separat (formularul e în panou) |
| `/consola/departament/[id]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/evenimente` | pagină | 12:3889 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/evenimente/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/evenimente/[id]/structura` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/evenimente/nou` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/facturi` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/firme` | pagină | 12:4285 | adaptat | cele șase pagini de contabilitate ca file, filtrul pe departament, eticheta „Date de demo” | graficele concept fără date |
| `/consola/frontrow` | pagină | 13:6632 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/incident/[id]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/integrare` | pagină | 13:8221 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/juridic` | pagină | 13:9431 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/jurnal` | pagină | 12:1435 | adaptat | titlul „Jurnal de incident”; toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/jurnal/[cheie]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/lansare` | pagină | 13:8633 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/logistica` | pagină | 12:5917 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/mesaj-artist` | pagină | 13:7036 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/mesaje` | pagină | 12:1009 | adaptat | titlul „Mesaje și predări”; toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/oameni` | pagină | 12:2669 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/oameni/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/parteneri` | pagină | 12:5101 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/parteneri/[id]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/poarta` | pagină | 12:3485 | adaptat | cititorul de coduri din pagină; toate funcțiile, textele și linkurile paginii, neschimbate | dialogul „Verifică un cod” (în aplicație e cititorul din pagină), sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/post/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/punct/[id]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/qm` | pagină | 13:10244 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/raport` | pagină | 12:5505 | potrivește structura | tipărirea în PDF; toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/recomandari` | pagină | 13:7424 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/salarizare` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/semnale` | pagină | 12:541 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/stoc` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/structura` | pagină | 12:2267 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/structura/constructor` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/structura/constructor/ciorna/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/consola/studio` | pagină | 13:5398 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/studio/jackpot` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/studio/jackpot/clip/[id]` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/studio/jackpot/montaj` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/suport` | pagină | 13:7828 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/consola/surse` | pagină | fără cadru | adaptat | tot conținutul; stilizat cu panourile și antetul comun | nimic (nu are cadru Figma) |
| `/consola/venituri` | pagină | 12:4689 | potrivește structura | nota de simulare, graficul pe ore, tabelul pe ore, compararea cu ziua precedentă | filele „Azi / Ediție / Perioadă” (nu există date pe ediție), butonul „Exportă raport” (raportul are pagina lui) |
| `/control` | pagină | 8:390 | potrivește structura | harta funcțională 3D și plată, controalele hărții pe hartă, evacuarea în două pași, QM, istoric, prognoză, bannerul demo, etichetele „Simulare”/„date de test” | vremea, sparkline-urile, insignele din meniu (nu există date reale pentru ele) |
| `/control/brief` | pagină | fără cadru | doar tokenuri | tot conținutul; preia antetul, cardurile și tabelele comune | nimic (nu are cadru Figma) |
| `/cos` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri („Beach, Please!” din magazin lăsat exact cum era) | nimic (nu are cadru Figma) |
| `/demo/client` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/echipa` | pagină | 13:11813 | adaptat | sarcinile primite de la organizator, starea „Nicio sarcină acum”, legătura spre Program | cifrele de sus și butonul „Asignează sarcină” (pagina e și pentru echipe, fără drept de asignare) |
| `/eu` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/eu/acreditare` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/eu/eveniment` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/clasament` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/eu` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/feed` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/intra` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/misiuni` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/misiuni/[id]` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/frontrow/shop` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/lansare` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/magazin` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri („Beach, Please!” din magazin lăsat exact cum era) | nimic (nu are cadru Figma) |
| `/parola` | pagină | fără cadru | doar tokenuri | tot ecranul, cu stilul nou prin tokenuri; formularul de parolă | nimic (nu are cadru Figma) |
| `/plata-simulata` | pagină | fără cadru | doar tokenuri | tot conținutul; pagină publică, stil nou prin tokenuri | nimic (nu are cadru Figma) |
| `/prezentare/ecran` | pagină | fără cadru | doar tokenuri | tot ecranul, cu stilul nou prin tokenuri; etichetele serii pregătite și ale telecomenzii | nimic (nu are cadru Figma) |
| `/prezentare/s/[slide]` | pagină | fără cadru | doar tokenuri | tot ecranul, cu stilul nou prin tokenuri; etichetele serii pregătite și ale telecomenzii | nimic (nu are cadru Figma) |
| `/program` | pagină | 13:12214 | adaptat | toate zilele programului demo, eticheta „Acte demo, inventate” | cifrele de sus, panoul „Detalii & acțiuni”, butonul „Vezi calendar” (fără funcție în aplicație) |
| `/qr` | pagină | 13:11425 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/regie` | pagină | 13:11034 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/regie/perete` | pagină | fără cadru | doar tokenuri | tot ecranul, cu stilul nou prin tokenuri; etichetele serii pregătite și ale telecomenzii | nimic (nu are cadru Figma) |
| `/regie/stare` | pagină | 13:12626 | potrivește structura | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/start` | pagină | 13:10645 | adaptat | toate funcțiile, textele și linkurile paginii, neschimbate | sparkline-urile și controalele concept fără funcție în aplicație |
| `/telecomanda` | pagină | fără cadru | doar tokenuri | tot ecranul, cu stilul nou prin tokenuri; etichetele serii pregătite și ale telecomenzii | nimic (nu are cadru Figma) |
| `/api/brief` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/cron/clipuri` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/graphql` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/ingest/events` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/ingest/health` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/ingest/reference` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/jackpot/captions` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/jackpot/generate` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/mesaj-artist/portret` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/mesaj-artist/status` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/mesaj-artist/voce` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/prezentare` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/prezentare/fapte` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/punte/mesaj` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/punte/mesaj/[id]` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/qm/asculta` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/qm/ask` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/qm/cameras` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/qm/voce` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/raport` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/regie/emitator` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/regie/modul` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/api/regie/stare` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/c/[code]` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/consola/creierul/export` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/consola/export/[pagina]/[tabel]` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/consola/jurnal/[cheie]/csv` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/consola/qm/export` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/consola/salarizare/export` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/demo/bilet` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/frontrow/r/[code]` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/intra/[token]` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/intra/platforma` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |
| `/parola/intra` | handler | fără cadru | handler neatins | logica neschimbată (niciun fișier route.ts modificat) | nu se aplică |

## Cele 10 suprapuneri (overlay)

| Nod | Suprapunere | În aplicație | Ce poartă aspectul |
|---|---|---|---|
| 14:11779 | Solicitare de evacuare | există | foaia nemodală din dreapta pe Event Control (turul o evidențiază); deschiderea nu pornește nimic, confirmarea are doi pași |
| 14:11807 | Anunț participanți | există | dialog centrat de la 768 px; pe telefon foaie de jos |
| 14:11840 | Previzualizare anunț | NU există | nota „Verifică destinatarii și conținutul” din dialogul de anunț; anunțul pleacă la „Trimite anunțul”, fără pas de previzualizare |
| 14:11865 | QM · Asistent operațional | există | panoul ancorat deasupra orbului QM, pe hartă |
| 14:11898 | Revizuiește decizia | NU există ca dialog | blocul „Hotărăște” din pagina Decizii, cu același stil de panou |
| 14:11928 | Confirmă moderarea clipului | există | dialogul de confirmare, cu motivul pe ton chihlimbar |
| 14:11954 | Filtre și sortare | NU există | filtrele din pagină (rândul de filtre al fiecărei liste) |
| 14:11984 | Caută în Scena | există | căutarea rapidă (⌘K / Ctrl+K), atașată câmpului din bara de sus |
| 14:12022 | Detalii sector | există | foaia din stânga de pe Event Control |
| 14:12048 | Verifică un cod | NU există ca dialog | cititorul de coduri din pagina Poartă |

Patru nu există ca suprapuneri în aplicație (Previzualizare anunț, Revizuiește decizia, Filtre și sortare, Verifică un cod). Nu au fost inventate: funcția lor există deja în pagină, iar aspectul lor e purtat de elementele din coloana a patra.
