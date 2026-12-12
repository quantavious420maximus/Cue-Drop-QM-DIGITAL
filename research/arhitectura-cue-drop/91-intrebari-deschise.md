# 91. Întrebări deschise și decizii luate

Depinde de: [00-START-AICI.md](00-START-AICI.md).

Când au scris modulele, autorii au găsit locuri unde aplicația de referință nu hotărăște clar ce trebuie să se întâmple, sau unde codul contrazice documentele vechi. Regula a fost: **codul are dreptate**, iar modulul descrie comportamentul real în secțiunea 6.3 („Precizări”). Lista de mai jos le adună pe toate, ca echipa să decidă înainte de 12 decembrie dacă păstrează comportamentul sau îl schimbă.

Rândurile marcate „REZOLVAT” au fost deja hotărâte în document (de obicei o verificare de securitate adăugată). Rândurile marcate „IMPORTANT” cer o decizie înainte de eveniment.

## Modulul 01: [poarta](module/01-poarta-roluri-qr.md)

1. Lista de linkuri de telefon plină (200, 1000 la eveniment pregătit) poate scoate un link încă valabil; documentat comportamentul real.
2. Linkul de post revocat sau expirat nu e verificat la poartă, doar de pagini și API.
3. Sesiunea clientului ține e-mailul, nu amprenta customer_ref (compromis vechi).

## Modulul 02: [magazie](module/02-magazie-date.md)

1. Editorul GraphQL de pe GET /api/graphql: opțional.
2. Numărul de evenimente din jurnal după seed: 394 măsurat (modulul 04).
3. Contoarele cozii de lansare: la modulul 23.

## Modulul 03: [cadru](module/03-cadru-limba-tur.md)

1. Turul are 14 pași în cod (README spunea 12); documentat 14.
2. „Felinarul” din meniu: calculul există, nu e desenat; scos din scop.
3. Mecanismele turului nefolosite de niciun pas (flux live, panou de siguranță): păstrate opțional.

## Fișierul de bază 03: [design](03-design.md)

1. Gravitatea 1 desenată cyan în cod (propunerea din 4 decembrie: gri).
2. Id-urile de noduri Figma vechi pot să nu existe în fișierul nou.
3. Violetul #8f7fd6 rămâne excepție fără jeton.

## Modulul 04: [start](module/04-start-reset.md)

1. IMPORTANT: 959 posturi, 168 subdepartamente, 12 direcții vin dintr-un fișier de organigramă de 811 KB. Doc dă numărătorile și regulile, nu textul fiecărui post. De decis: regulă de generare la eveniment sau fișier de date adus (date, nu cod).
2. Clipurile campaniei (74 clipuri, 172 citiri) vin din generatorul modulului 32.
3. Pagina / nu e în meniu; rolurile primesc 403.

## Modulul 05: [evenimente](module/05-evenimente.md)

1. Comutare spre eveniment inexistent: redirect cu ?e=event_not_found, lista nu arată mesaj.
2. Valabilitatea invitației: interfața oferă 24 și 48 h, serverul acceptă 1-48.
3. id ascuns malformat: s-a ales întoarcerea la listă (precizarea 11), codul nu face asta.

## Modulul 06: [structura](module/06-structura-decizii.md)

1. Textele libere ale celor 959 de posturi (599 de fraze unice) nu sunt în document; id-urile, titlurile, șefii și locurile se reconstruiesc exact dintr-o rețetă (4.5.4). Restul textelor se scriu la eveniment. (Leagă de întrebarea de la 04.)
2. Ctrl+Shift+Z în ciornă: de ignorat.
3. Două componente nefolosite ale hărții plate.

## Modulul 07: [harta 3D](module/07-harta-3d.md)

1. Varianta simplă a hărții pentru pagina Structurii nu e montată nicăieri.
2. „Fast lane” detectat diferit (nume vs id); în demo condițiile din planul de mulțime nu se declanșează.
3. Locul final al omului trimis diferă între harta 3D și cea plată; turul cinematic durează 23,3 s.

## Modulul 08: [event control](module/08-event-control.md)

1. Fereastra „are /eu deschis”: 150 s în cod (catalogul spunea 90 s).
2. Dacă pasul final al deciziei eșuează după efect, nu există anulare.
3. /consola/incident/[id]: pagina aici, domeniul incidentului la modulul 21.

## Modulul 09: [consola](module/09-consola-semnale-creier.md)

1. Eticheta EN din meniu „Hot right now” față de titlul „What is burning today”.
2. Creierul pentru organizator: fără partea personală și fără plată (după export și e2e 26), pagina nu are test.
3. Redirect /consola -> /control: codul HTTP nu e fixat.

## Modulul 11: [mesaje](module/11-mesaje-jurnal.md)

1. Predare cu text prea lung lasă un fir gol; reconstrucția validează înainte (precizarea 9).
2. Vizibilitatea firului de atribuire: live include departamentul, seedul nu.
3. Două ceasuri: București pentru mesaje, UTC pentru termenele predărilor.

## Modulul 12: [oameni](module/12-oameni.md)

1. Dosarul citește mereu evenimentul demo; oamenii adăugați într-un eveniment pregătit nu au dosar.
2. Ordinea codurilor de post (sortare naturală) decide telefonul și nr. contractului; 10 repere date.
3. Reinvitarea unui om deja activ după expirarea linkului.

## Modulul 13: [departamente](module/13-departamente-echipa.md)

1. Rolul „echipa” deschide doar /echipa, nu arborele; arborele e în /consola/structura (organizator, proprietar).
2. Scenariul de browser 36 se contrazice la „Listă”; urmat codul.
3. Departamentul de probă al testului probabil F23 (nedovedit).

## Modulul 14: [acreditari](module/14-acreditari-poarta-teren.md)

1. Linkurile de telefon: garanția că nu se pierde un link valabil depinde de verificarea TOO_MANY_LINKS din modulul 12.
2. Două ceasuri (UTC pentru ture, București pentru pontaj).
3. Nu există cititor separat de brățări; brățara e amprenta codului biletului.
4. REZOLVAT de Q.M.: argumentele GraphQL se scriu în snake_case în depozitul nou ([02-stack-si-conventii.md](02-stack-si-conventii.md), secțiunea 3.2).

## Modulul 15: [firme](module/15-firme-contracte.md)

1. „Încheie” apăsat de două ori: fără cheie de idempotență.
2. Erorile de stare a contractului rămân în română și pe sesiunea engleză.
3. Prescurtarea datei din liste depinde de platformă; nu se testează.

## Modulul 16: [facturi](module/16-facturi-bugete-stoc-salarizare.md)

1. „restantă de N de zile” și pentru N=1; corectura gramaticală e permisă.
2. Pierderea sau corecția de stoc: regulă fără ecran.
3. Procentele exacte de stoc depind de modelul de mulțime din modulul 08.

## Modulul 17: [venituri](module/17-venituri-parteneri-raport.md)

1. Rezumatul local scrie numărul de zile numărate, care nu e în fapte (verificarea numerelor îl poate respinge); precizarea 6.3.8 permite un câmp nou.
2. Fraza verde de succes nu se vede după confirmare.
3. „Cifre înghețate la” arată ora reală, subtitlul ora demo.

## Modulul 18: [juridic](module/18-juridic.md)

1. Contradicțiile se calculează între toate regulile, nu doar cele confirmate.
2. Regulile setate de lansare apar în listele Juridic, dar nu în „Ce arde azi”.
3. Pagina nu are data-testid; propus un set nou. Încărcarea prin API nu are limită.

## Modulul 19: [logistica](module/19-logistica-program.md)

1. Subtitlul /program spune 7-11 iulie 2027, datele acoperă 7-9 iulie.
2. Notele de mutare pe /program rămân în română și în engleză.
3. Un concert anulat poate fi mutat și apare „mutat”.

## Modulul 20: [recomandari](module/20-recomandari-suport.md)

1. Lista de anunțuri în engleză afișează lunile în română.
2. REZOLVAT de Q.M.: acceptarea ofertei nu verifica proprietarul; la reconstrucție se adaugă verificarea.
3. Fiecare afișare a biletului poate face până la 3 apeluri Claude, fără cache.

## Modulul 21: [siguranta](module/21-siguranta-publicului.md)

1. Linia „Observat” arată id-ul intern al motivului și numărul fără separator de mii.
2. Cifrele planului de evacuare depind de aleile din 07 și de ture din 06; testele verifică doar relații.
3. Ce vede un post în rândurile de incident: regulă din cod, fără test.

## Modulul 22: [integrare](module/22-integrare-ingestie.md)

1. Câmpul `field` la respingerea de schemă: primul câmp greșit; poate lipsi la un câmp în plus.
2. Comutatorul „Sursă date” descris și în 02 și 08; 22 are prioritate (ING-49).

## Modulul 23: [lansare](module/23-lansare-anti-frauda.md)

1. Organizatorul primește 403 pe /lansare, deși butonul din Anti-fraudă duce acolo.
2. REZOLVAT de Q.M.: scena_networks dădea e-mailul întreg; la reconstrucție se maschează.
3. Coada avansează doar cât timp e deschisă sala de așteptare (fără ceas pe server).

## Modulul 24: [magazin](module/24-magazin-cos-plata.md)

1. Liniile comenzii folosesc prețul curent, totalurile sunt înghețate.
2. Ratele depind de data de azi: pe 12 decembrie se văd cel mult 7 rate. Testele trebuie să fixeze ceasul.
3. Banda sălii de așteptare doar în română.

## Modulul 25: [bilet](module/25-bilet-locatie.md)

1. Pagina biletului nu arată ziua și soldul brățării (câmpurile există); scos din scop.
2. Locația: nicio perioadă de păstrare și nicio ștergere automată, doar resetul. De decis o perioadă reală (GDPR).
3. Când proprietarul acționează pe biletul altcuiva, jurnalul nu notează proprietarul.

## Modulul 26: [frontrow](module/26-frontrow-nucleu.md)

1. Câmpurile formularului de misiune după creare: „poate” fi golit.
2. Închide/Deschide/Refuză în consolă: fără mesaj de succes sau eroare.
3. Data minimă din formular (zi UTC) față de regula 23:59 București.

## Modulul 27: [frontrow feed](module/27-frontrow-feed-shop.md)

1. Golirea formularului după trimitere: netestată.
2. IMPORTANT înainte de lansare reală: regulile TikTok/Instagram despre puncte pentru răspunsuri nu sunt verificate.
3. Lista de acreditări plină: aprobarea premiului reușește fără ecuson, fără mesaj.

## Modulul 28: [studio fani](module/28-frontrow-studio-fani.md)

1. Descărcarea nu verifică fișierul șters după 30 de zile (redirect spre adresă moartă).
2. Fișierele încărcate dar netrimise nu se șterg niciodată.
3. Nota „Asta văd fanii...” o vede doar proprietarul. Tipurile de jurnal studio.approved / studio.rejected lipsesc din lista modulului 02.

## Modulul 29: [studio](module/29-studio-artisti.md)

1. Scanare respinsă: artistul rămâne blocat până își retrage consimțământul.
2. Marketing: poarta lasă /consola/studio, pagina dă 404; acasă e /consola/studio/fani.
3. Panourile scenariului folosesc ?ca=, care merge doar pentru proprietar.
4. Rutele de încărcare și descărcare a clipurilor fanilor sunt descrise în modulul 28.

## Modulul 30: [creatie](module/30-creatie.md)

1. Butonul de oprire cât placa video încă pornește nu șterge podul.
2. Fișierele cu tip necunoscut sunt respinse de bucket după 3 încercări.
3. Synapse: editările rămân locale, nu rulează.
4. Galeriile și oprirea automată a plăcii video (lucrul din 6 decembrie) sunt incluse; ramura a fost deja unită.

## Modulul 31: [jackpot](module/31-jackpot-ugc.md)

1. Marketingul trece de poartă pe /consola/studio/jackpot, pagina dă 404 (același tipar ca la 29 și 33: rolul marketing aproape nefolosit).
2. Trimiterea unui lot eșuată la jumătate nu se anulează.
3. Regula „doar cuvintele tale” e aplicată doar la subtitrări.

## Modulul 32: [campanii](module/32-campanii-clipuri.md)

1. Salvarea regulilor din consolă dă id-uri noi materialelor și rupe legăturile clipurilor.
2. REZOLVAT de Q.M.: înscrierea nu lega ?fan= de sesiune; la reconstrucție se leagă.
3. Organizatorul primește 403 pe /campanii/..., marketingul nu deschide /consola/clipuri.

## Modulul 33: [bucla](module/33-bucla.md)

1. „Motivul (rămâne în jurnal)” dar motivul nu ajunge în linia de jurnal.
2. Marketingul nu are acces la /consola/bucla în cod, deși harta îl trece.
3. „Creează linkurile lipsă” ignoră ?ca=.

## Modulul 34: [telecomanda](module/34-telecomanda.md)

1. REZOLVAT de Q.M.: textele cu 18/8 pași scrise 20/10 în 04, 34, 36.
2. Două fișiere de test din hartă nu țin de modul.
3. Nimic nu împiedică două ecrane de scenă simultan.

## Modulul 35: [mesaj artist](module/35-mesaj-artist.md)

1. Modulul nu folosește ElevenLabs: mostra de voce se înregistrează în browser, clipurile folosesc vocea pregătită din HeyGen.
2. Modul HeyGen fals: comportament descris, mecanismul de comutare rămâne de ales.
3. Ramura PNG la încărcare e de neatins (doar JPEG).

## Modulul 36: [prezentare](module/36-prezentare-ecrane.md)

1. Dicționarul spune 18 pași (8 scurt), codul are 20 (10); documentat 20 și 10.
2. Rolurile pe /api/prezentare: 403 din rută, 401 din poartă.
3. „Cel mai nou bilet” al rulării depinde de ordinea din modulul 35.

## Modulul 37: [regie](module/37-regie-scenarii.md)

1. Rezumatele procedurilor scriu „iT, ticketing” (literă mică forțată).
2. Unele texte ale Regiei nu au engleză.
3. /regie nu are ceas propriu de reîmprospătare.
