# Modulul 14: Acreditări, poarta de acces și oamenii de pe teren

Prioritate la demo: **obligatoriu**. Depinde de: [06 Structura și deciziile](06-structura-decizii.md), [12 Oameni](12-oameni.md), [24 Magazin, coș și plată](24-magazin-cos-plata.md). Folosește și: [01 Poarta, rolurile și codurile QR](01-poarta-roluri-qr.md) (sesiunea unui post, linkul `/intra/<jeton>`), [05 Evenimente](05-evenimente.md) (pagina `/eu/eveniment` și evenimentul pregătit), [08 Event Control](08-event-control.md) (ceasul demo, mersul oamenilor pe hartă, panoul „Anunț către participanți”, lista „Oamenii cerși”), [10 QM](10-qm.md) (distanța pe alei, generatorul pseudo-aleator, trimiterea oamenilor), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (căsuța și predările din `/eu`), [19 Logistică și program](19-logistica-program.md) (sarcinile postului), [21 Siguranța publicului](21-siguranta-publicului.md) (evacuarea în `/eu`), [22 Integrare și ingestie](22-integrare-ingestie.md) (evenimentele de poartă și de pontaj), [25 Biletul meu și locația](25-bilet-locatie.md) (bannerul de anunțuri al participantului), [26 Frontrow, nucleul](26-frontrow-nucleu.md) (insigna de demo a fanului).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde există varianta engleză, apare după „EN:”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `inside_since`) sunt denumiri de câmpuri sau de chei de date pe care le alegem noi, nu cod. Codurile MAJUSCULE dintre ghilimele inverse (de exemplu `ZONE_NOT_ALLOWED`) sunt coduri de răspuns ale protocolului: le trimite serverul și le citesc testele, deci se păstrează identic. „Post” înseamnă postul din organigramă (cu un titular), nu o poartă fizică; „poartă” înseamnă un punct de lucru de tip poartă. „Insignă” și „acreditare” sunt același lucru. „Înăuntru” înseamnă că insigna sau biletul a intrat pe la o poartă și nu a ieșit. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Orice text care vine din domeniu (un nume de om, un titlu de post, un nume de zonă sau de poartă) se afișează așa cum este, netradus. Dacă o secțiune de mai jos contrazice o alta, câștigă secțiunea 6.3 (Precizări).

## 1. Scop

Modulul acoperă tot drumul unui om de la „invitat pe un post” la „lucrează pe teren”, și drumul unui cod de la „scanat” la „permis sau refuzat”:

1. **Acreditările.** Fiecare om invitat pe un post primește o insignă digitală: un cod aleator, un tip (staff, artist, partener, presă), zonele pe care le deschide și o perioadă de valabilitate. Insigna se face odată cu invitația și se retrage odată cu invitația sau cu omul. Organizatorul vede tabelul tuturor insignelor, îl poate descărca (fără coduri întregi), poate seta pentru fiecare tip ce zone deschide și cât timp rămâne valabil, și poate emite insignele care lipsesc oamenilor invitați înainte să existe acreditările.
2. **Cititorul de la poartă.** Un singur cititor (`/consola/poarta`) pentru bilete, insigne de staff și insigne de demo ale fanilor din Frontrow. Primește un cod, o poartă, o zonă și un sens (intrare sau ieșire) și răspunde „Permis” sau „Refuzat” cu motivul, după o ordine fixă de verificări. O citire bună schimbă starea „înăuntru/afară” și trimite un eveniment prin ingestie: scanare de participant pentru bilet (cu un șir opac derivat din cod, în câmpul `wristband`, adică „brățara” logică a biletului) și scanare de staff, separată, pentru insigna de staff. Personalul nu intră în cifrele publicului.
3. **Fâșia „Staff acreditat”** din Event Control: câți au intrat azi, câți sunt înăuntru, câte acreditări sunt active, citite din evenimentele de staff.
4. **„Acreditarea mea”** (`/eu/acreditare`): pe telefonul omului, codul QR al insignei lui, tipul, zonele, valabilitatea și dacă e înăuntru.
5. **„Postul meu”** (`/eu`): pagina de telefon a omului de pe post, cu cinci secțiuni (Acum, Sarcini, Mesaje, Hartă, Raport). Primește cereri reale („mergi la X”) cu 60 de secunde de răspuns, dă „Sunt la post” (pontaj prin ingestie), raportează de pe teren (coadă, lipsă stoc, incident, ajutor), vede harta cu drumul, instrucțiunea de evacuare și anunțurile. Ce nu a ajuns la server pe un telefon fără semnal stă într-o coadă locală, se vede și pleacă o singură dată.
6. **Pagina evenimentului pregătit** (`/eu/eveniment`): ce vede un om care a intrat printr-o invitație la un eveniment pregătit.
7. **Starea oamenilor de pe teren din partea serverului**: prezența (bătaia de inimă), cererile cu ciclul lor de viață (cerut, primit, refuzat, fără răspuns, pe drum, ajuns, încheiat), propunerea următorului om liber după o ratare și anunțarea șefului la a doua ratare, rechemarea oamenilor trimiși, rapoartele de pe teren care devin probleme observate, anunțurile către participanți (inclusiv panoul din Event Control și bannerul participantului) și linkurile de post (emitere, revocare, expirare).

### Non-scopuri

- Nu se scanează cu camera: cititorul primește cod scris sau lipit. Câmpul spune „cod de bilet sau ACR-...”.
- Platforma de bilete nu este atinsă: starea „înăuntru” a unui bilet se ține doar în această aplicație de demo (textul ecranului o spune).
- Nu se citesc locația GPS a telefonului, amprentele dispozitivului sau alte date personale: locul unui om este locul postului lui sau locul spre care a fost trimis.
- Nu există notificări push; pagina `/eu` interoghează serverul la fiecare 3 secunde.
- Insignele nu se editează după emitere (zonele și orele rămân cele de la emitere) și nu se re-emit: o insignă nouă apare doar printr-o invitație nouă, prin „Emite acreditările lipsă” sau printr-o recompensă Frontrow aprobată.
- Aplicația nu face acreditări din tabel; tabelul doar le arată (și le retrage pe cele Frontrow). Invitarea oamenilor este în [12 Oameni](12-oameni.md).
- Cititorul nu trimite nimic pentru o citire refuzată și nu trimite nimic pentru insigna unui fan Frontrow.
- Numele, codurile, notele și motivele de refuz nu ajung niciodată în jurnal sau în evenimentele de ingestie (jurnalul spune doar id-uri).
- Nu se emit insigne reale: codurile sunt de demo și nu deschid nimic în afara aplicației (textul „Date de test: ...” apare pe fiecare ecran de acreditări).
- Hărțile 3D, constructorul de organigramă, contractele și plățile nu sunt aici.

## 2. Cine îl folosește

Matricea completă de permisiuni este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Aici sunt limitele acestui modul.

| Rol | Acces | Ce vede / ce face | Limite |
|---|---|---|---|
| Proprietar | Toate ecranele consolei din modul. `/eu` și `/eu/acreditare` nu au conținut pentru el. | Tabelul tuturor acreditărilor, regulile, „Emite acreditările lipsă”, „Retrage” la insignele Frontrow, cititorul de la poartă, descărcarea CSV, panoul de anunțuri din Event Control. | Pe `/eu` vede cardul „Scanează codul primit de la șeful tău” (nu are post). Nu poate răspunde la cereri. |
| Organizator | Ca proprietarul, cu aceleași drepturi de scriere pe acreditări, reguli, poartă și anunțuri. | La fel. Setează regulile (alături de proprietar). | `/eu` îi arată cardul „Scanează codul...”: sesiunea lui nu e legată de un post. |
| Șef de departament sau director de direcție (sesiune de post) | `/consola/acreditari` (partea lui), `/eu`, `/eu/acreditare`. `/consola/poarta` doar dacă postul lui stă la o poartă. | Vede doar acreditările oamenilor din raza lui (postul sau departamentul persoanei), fără insignele Frontrow. Exportă CSV cu aceleași rânduri. Poate emite linkuri de post pentru posturile lui. | Nu vede regulile și nu vede panoul „Acreditări lipsă”. Nu retrage insigne Frontrow. |
| Post la o poartă (sesiune de post, linkul valid) | `/consola/poarta`, `/eu`, `/eu/acreditare`. | Folosește cititorul. Pe `/eu` are tot ce are orice post. | Nu vede tabelul de acreditări (404) dacă nu e șef sau director. |
| Post de execuție sau șef de echipă (sesiune de post, linkul valid) | `/eu`, `/eu/acreditare`. | Pagina lui de telefon: cereri, pontaj, rapoarte, hartă, mesaje, sarcini. Vede doar ce ține de postul lui. | Cititorul de la poartă și tabelul dau 404 (pagina nu există pentru el). |
| Client, artist, echipă, marketing | Nimic din modul. | Căile `/consola/poarta`, `/consola/acreditari`, `/eu`, `/eu/acreditare` sunt refuzate de poarta de acces a căilor (vezi [01](01-poarta-roluri-qr.md)). | Un client vede doar anunțurile valabile pe pagina lui de bilet (secțiunea 3.6). |
| Fără sesiune | Nimic. | Căile sunt refuzate de poarta de acces. | |

Reguli de acces, pe scurt (fiecare se testează în secțiunea 7):

- Cititorul de la poartă: proprietarul, organizatorul și un post al cărui loc de muncă este o poartă. Un post al cărui link a fost oprit sau a expirat nu mai deschide cititorul.
- Tabelul de acreditări: oricine poate deschide pagina Oameni (organizator, proprietar, șef de departament, director de direcție), fiecare cu raza lui.
- `/eu`: doar o sesiune de post, doar pentru postul ei, doar cât linkul ei e valid. Orice alt rol sau o sesiune de post cu linkul oprit vede cardul „Scanează codul...”.
- `/eu/acreditare`: sesiunea de post care a intrat prin linkul unei invitații. Alt fel de sesiune vede cardul „Această sesiune nu are o acreditare. Deschide linkul invitației tale.”.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (8), capturate din aplicația de referință:

- [/eu · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=96-2) · 1440x936 · pagina 10 Public și altele
- [/eu/acreditare · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=98-2) · 1440x900 · pagina 10 Public și altele
- [/eu/eveniment · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=97-2) · 1440x936 · pagina 10 Public și altele
- [/eu · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=140-2) · 375x848 · pagina 10 Public și altele
- [/eu/acreditare · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=142-2) · 375x812 · pagina 10 Public și altele
- [/eu/eveniment · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=141-2) · 375x848 · pagina 10 Public și altele
- [/consola/acreditari · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=17-2) · 1440x900 · pagina 02 Oameni și acces
- [/consola/poarta · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=18-2) · 1440x900 · pagina 02 Oameni și acces
<!-- figma-end -->

Convenții comune: titlul filei browserului este „<titlu> · Cue Drop” (titlurile: „Acreditări”, „Poartă”, „Postul meu”, „Acreditarea mea”, „Postul meu în eveniment”; EN: „Accreditations”, „Gate”, „My post”, „My accreditation”, „My post in the event”). Ecranele consolei (3.1 și 3.2) stau în cadrul comun al consolei din [03 Cadrul aplicației](03-cadru-limba-tur.md) (antet de pagină, panouri, rând de cifre, nota „Vezi și”); ecranele de telefon (3.3, 3.4, 3.5) au aspectul lor, descris mai jos. Antetul unei pagini se desenează separat de conținut: până când conținutul e gata se vede antetul, iar sub el un schelet de încărcare (rol „status”, etichetă „Se încarcă”, EN: „Loading”, trei blocuri înalte de 4 rem). Data și ora se scriu în fusul Europe/Bucharest: data ca „7 iulie 2027” (zi, lună în litere, an), ora ca „14:05” (24 de ore).

### 3.1 `/consola/acreditari`: tabelul de acreditări

Scop: arată cine are acces, în ce zone și până când; permite organizatorului să seteze regulile și să emită insignele lipsă. Se citește la fiecare încărcare (nu se păstrează în memoria cache a paginii).

De sus în jos:

1. **Antet.** Titlu „Acreditări” (EN: „Accreditations”). Subtitlu (propoziție de deschidere, restul pliat sub „Despre această pagină”, EN: „About this page”): „Insigna fiecărui om de pe un post: cod, tip, zone permise și valabilitate. Se emite odată cu invitația și se retrage odată cu omul.” (EN: „Each person's badge on a post: code, type, allowed zones and validity. It is issued with the invitation and withdrawn with the person.”). În partea pliată: „Date de test: acreditările și codurile lor sunt de demo și nu deschid nimic în afara acestei aplicații.” (EN: „Test data: accreditations and their codes are demo ones and open nothing outside this app.”).
2. **Notă de eveniment pregătit** (doar când sesiunea lucrează într-un eveniment pregătit, nu în cel de demo), ton „brand”, `data-testid="acr-event-note"`: „Acreditările evenimentului „{name}”, în pregătire. Citirea la poartă nu există încă pentru el.” (EN: „The accreditations of the event "{name}", in preparation. Reading at the gate does not exist for it yet.”).
3. **Notă „emise”** (când adresa are `?ok=issued:<n>:<m>`), ton „ok”, rol „status”, `data-testid="acr-issued"`: „Acreditări emise: {n}.” și, dacă m este mai mare ca 0, adăugat după un spațiu: „Nu au încăput: {m} (lista are cel mult 2500).” (EN: „Accreditations issued: {n}.” / „Did not fit: {m} (the list holds at most 2500).”).
4. **Notă „Frontrow retrasă”** (`?ok=frontrow-revoked`), ton „ok”, rol „status”, `data-testid="acr-frontrow-revoked"`: „Acreditarea Frontrow a fost retrasă. Poarta o refuză acum, iar fanul vede că e retrasă.” (EN: „The Frontrow accreditation was stopped. The gate now refuses it and the fan sees that it is stopped.”).
5. **Notă „regulă”** (`?ok=rule`, `?ok=reset` sau `?ok=same`), ton „ok”, rol „status”, `data-testid="acr-rule-done"`: pentru `rule` „Regula a fost salvată și trecută în jurnal.” (EN: „The rule was saved and written in the journal.”); pentru `reset` „Tipul are din nou valorile implicite de demo.” (EN: „The type has the demo default values again.”); pentru `same` „Nimic de schimbat: regula era deja așa.” (EN: „Nothing to change: the rule was already like that.”).
6. **Notă de eroare** (când adresa are `?e=<cod>`), ton „scarlet”, rol „alert”, `data-testid="acr-error"`. Textul după cod: `NOT_ALLOWED` „Doar organizatorul și proprietarul schimbă regulile acreditărilor.” (EN: „Only the organiser and the owner change the accreditation rules.”); `BAD_TYPE` „Tipul de acreditare nu există.” (EN: „That accreditation type does not exist.”); `BAD_HOURS` „Valabilitatea e un număr întreg de ore, între 1 și 720.” (EN: „Validity is a whole number of hours, from 1 to 720.”); `BAD_ZONE` „O zonă aleasă nu există pe teren.” (EN: „A chosen zone does not exist on the ground.”); `NO_ZONES` „Alege cel puțin o zonă.” (EN: „Choose at least one zone.”). Orice alt cod: „Schimbarea nu a mers.” (EN: „The change did not go through.”).
7. **Panou „Acreditări lipsă”** (doar pentru organizator și proprietar, doar când numărul oamenilor fără acreditare este mai mare ca 0), `data-testid="acr-missing"`. Titlu „Acreditări lipsă” (EN: „Missing accreditations”). Sub-titlu: „{n} oameni au fost invitați înainte să existe acreditările și nu au niciuna. Poți emite acum câte una, de tip staff, după regula tipului. A doua oară nu mai emite nimic.” (EN: „{n} people were invited before accreditations existed and have none. You can issue one for each now, of type staff, by the rule of the type. Pressing it again issues nothing.”). Acțiune în dreapta: formular cu câmp ascuns „eveniment” (id-ul evenimentului pregătit în care lucrezi, gol pentru demo) și butonul „Emite acreditările lipsă” (EN: „Issue the missing accreditations”), `data-testid="acr-issue-missing"`.
8. **Rând de patru cifre** (în această ordine; fiecare cu detaliul care apare la hover sau la focus):

| Etichetă | EN | Valoare | Detaliu | EN detaliu |
|---|---|---|---|---|
| „Acreditări” | Accreditations | câte insigne de staff sunt în tabel (fără Frontrow) | „emise până acum” | issued so far |
| „Active” | Active | câte au starea „activă” acum | „valabile acum” | valid now |
| „Înăuntru” | Inside | câte sunt înăuntru acum (au intrat, n-au ieșit, și încă active) | „au intrat și nu au ieșit” | came in and have not gone out |
| „Retrase sau expirate” | Revoked or expired | total minus active (include „încă nevalabile”) | „nu mai deschid nimic” | open nothing any more |

9. **Panou „Lista de acreditări”** (EN: „Accreditation list”), titlu cu id de ancoră „lista-acreditari”. Sub-titlu: „Vezi toate acreditările.” (organizator, proprietar; EN: „You see all accreditations.”) sau „Vezi doar acreditările oamenilor din raza ta.” (șef; EN: „You see only the accreditations of the people within your reach.”), apoi legătura „Descarcă tabelul (CSV)” (EN: „Download the table (CSV)”), `data-testid="acr-csv"`, atribut de descărcare, cu titlul „Fișierul nu conține codurile, doar ultimele patru caractere ale fiecăruia.” (EN: „The file does not hold the codes, only the last four characters of each.”); adresa este `/consola/export/oameni/acreditari` (cu `?eveniment=<id>` când lucrezi într-un eveniment pregătit). Dacă există insigne Frontrow vizibile: o linie `data-testid="acr-frontrow-count"`: „Acreditări de demo din Frontrow: {n}. Sunt în listă, dar în afara cifrelor de mai sus.” (EN: „Demo accreditations from Frontrow: {n}. They are in the list but outside the figures above.”).
10. **Tabelul** `data-testid="acr-table"` (etichetă „Acreditări”), sau starea goală (mai jos). Coloanele, în ordine: „Persoană” (Person), „Tip” (Type), „Post” (Post), „Zone permise” (Allowed zones), „Valabilă până” (Valid until), „Stare” (State), „Înăuntru” (Inside), „Cod” (Code). Un rând pe acreditare, cu atributele `data-state` (activa, retrasa, expirata, inca_nevalabila), `data-type` (staff, artist, partener, presa, fan) și, pentru Frontrow, `data-source="frontrow"`. Celulele:
   - Persoană: numele (titlu). Pentru Frontrow, dedesubt insigna „Frontrow · demo” (ton accent, `data-testid="acr-frontrow-tag"`, titlul „Acreditare de demo, făcută de o recompensă Frontrow aprobată. Nu e un bilet și nu intră în comenzi, venituri, bilete vândute sau cifrele de antifraudă. Nici în numărul de staff.”; EN: „Frontrow · demo” / „A demo accreditation made by an approved Frontrow reward. It is not a ticket and is not part of orders, revenue, tickets sold or the anti-fraud figures. Nor of the staff count.”).
   - Tip: „Staff”, „Artist”, „Partener”, „Presă”, „Fan Frontrow” (EN: Staff, Artist, Partner, Press, Frontrow fan).
   - Post: titlul postului; dedesubt (text mic) id-ul postului (pentru Frontrow: titlul „Frontrow (demo)” și dedesubt id-ul cererii Frontrow).
   - Zone permise: numele zonelor, separate prin virgulă și spațiu.
   - Valabilă până: „{data}, {ora}” (cu eticheta coloanei în față pe telefon).
   - Stare: insignă colorată: „Activă” (succes), „Retrasă” (eroare), „Expirată” (neutru), „Încă nevalabilă” (avertisment); EN: Active, Revoked, Expired, Not valid yet.
   - Înăuntru: „da” sau „nu” (EN: yes, no); dedesubt, în text mic, numele ultimei porți citite, dacă există (cu eticheta coloanei în față pe telefon).
   - Cod: „...” urmat de ultimele 4 caractere ale codului (niciodată codul întreg). Pentru o insignă Frontrow neretrasă, doar pentru organizator și proprietar, sub el butonul liniștit „Retrage” (EN: „Stop it”), `data-testid="acr-frontrow-revoke-<id-cerere>"`, care trimite formularul de retragere.
   Ordinea rândurilor: cele mai noi emise primele; la egalitate de moment, id-ul acreditării descrescător (comparat ca text).
   **Starea goală** (nicio acreditare vizibilă), `data-testid="acr-empty"`, centrat: „Nicio acreditare încă.” și dedesubt „O acreditare apare când inviți un om pe un post, din pagina Oameni.” (EN: „No accreditation yet.” / „An accreditation appears when you invite a person to a post, from the People page.”).
11. **Secțiunea pliabilă „Regulile acreditărilor”** (doar organizator și proprietar), element de detalii cu id „reguli”, `data-testid="acr-rules"`, deschisă din start doar când adresa poartă `?ok=` (alta decât `frontrow-revoked`) sau `?e=`. Rezumat: „Regulile acreditărilor” (EN: „Accreditation rules”). Text: „Pentru fiecare tip: zonele pe care le deschide și cât timp rămâne valabilă. Regula se aplică acreditărilor făcute de acum înainte; cele deja făcute rămân cum au fost.” (EN: „For each type: the zones it opens and how long it stays valid. The rule applies to accreditations made from now on; those already made stay as they were.”). Patru cartonașe (două pe rând pe ecran lat), câte unul pentru Staff, Artist, Partener, Presă, în această ordine, `data-testid="acr-rule-<tip>"` cu `data-implicit="yes"` sau `"no"`. În fiecare:
    - Titlul tipului; dacă regula e cea implicită, insigna neutră „valori implicite de demo” (EN: „demo default values”).
    - Formular de salvare: câmpuri ascunse „eveniment” și „tip”; fieldset „Zone permise” (EN: „Allowed zones”) cu câte o casetă pentru fiecare zonă a terenului (cele 17 din 4.N, în ordinea din 4.N), bifată dacă regula o conține; caseta „Adaugă și zona locului de muncă al postului” (EN: „Also add the zone of the post's workplace”), bifată dacă `own_zone` este adevărat; câmpul numeric „Valabilitate, în ore (1 până la 720)” (EN: „Validity, in hours (1 to 720)”), minim 1, maxim 720, pas 1, obligatoriu, cu valoarea curentă; butonul „Salvează regula” (EN: „Save the rule”), `data-testid="acr-rule-save-<tip>"`. Casetele și câmpul au ținte de cel puțin 44 px pe ecrane tactile.
    - Dacă regula nu e cea implicită: formular separat cu butonul liniștit „Revino la valorile implicite” (EN: „Back to the default values”), `data-testid="acr-rule-reset-<tip>"`.
12. **Rând „Vezi și”** (`data-testid="tb-context"`, etichetă „Vezi și”, EN: „See also”): „Oameni” (titlul legăturii: „Oamenii, posturile și invitațiile lor.”), „Poartă” (doar când evenimentul curent e cel de demo și sesiunea poate deschide cititorul; titlul „Citești un cod la o poartă.”), „Structura” („Direcții, departamente și posturi.”); fiecare cu `data-testid="tb-go-oameni"`, `tb-go-poarta`, `tb-go-structura`. O legătură spre o pagină pe care sesiunea nu o poate deschide nu apare deloc.

Stări: **gol** (punctul 10); **încărcare** (scheletul de mai sus); **eroare** (nota de la punctul 6, în adresă; pagina nu are altă stare de eroare); **telefon (sub 768 px)**: panourile se aliniază într-o coloană, cartonașele de reguli stau unul sub altul, iar tabelul trece în rânduri-cartonaș în care celulele „Valabilă până” și „Înăuntru” poartă eticheta coloanei; **fără drept**: o sesiune care nu poate deschide pagina Oameni sau un post fără raza de șef primește pagina „nu există” (404); **eveniment pregătit**: nota de la punctul 2, tabelul și regulile sunt ale evenimentului, iar „Poartă” lipsește din „Vezi și”.

### 3.2 `/consola/poarta`: cititorul de la poartă

Scop: un cod, o poartă, o zonă, un sens; răspunsul este „Permis” sau „Refuzat” cu motivul. Se citește la fiecare încărcare. Pagina există doar pentru evenimentul de demo.

De sus în jos:

1. **Antet.** Titlu „Poartă” (EN: „Gate”). Subtitlu: „Cititorul de la poartă: același cod, aceeași verificare pentru bilet și pentru acreditare. Scrie sau scanează codul.” (EN: „The gate reader: the same code, the same check for a ticket and for an accreditation. Type or scan the code.”); în partea pliată același „Date de test: ...” ca la 3.1.
2. **Panou „Verifică un cod”** (EN: „Check a code”), cu sub-titlul „{n} porți: {nume}.” (EN: „{n} gates: {names}.”), unde numele sunt numele de afișare ale porților, în ordinea id-urilor (comparate ca text cu numere), despărțite prin „, ”; în demo: „4 porți: Intrarea de nord-vest, Fast Lane nord-vest, Intrarea de sud-est, Fast Lane sud-est.”. Conținutul stă într-un înveliș cu atributul `data-tour="gate"` (ținta turului ghidat, [03](03-cadru-limba-tur.md)).
3. **Cititorul** `data-testid="gate-reader"`, de sus în jos:
   - **Câmpul de cod**: o pictogramă pătrată cu textul „QR” (decor, ascunsă cititoarelor de ecran), eticheta „Cod” (EN: „Code”), câmp de text `data-testid="gate-code"`, substituent „cod de bilet sau ACR-...” (EN: „ticket code or ACR-...”), cel mult 80 de caractere, fără completare automată, tastatura cu majuscule, fără corectură ortografică, cu focus automat la încărcare.
   - **Trei liste** (pe ecran lat în rând, pe telefon una sub alta): „Poarta” (EN: „Gate”), `data-testid="gate-gate"`, cu toate porțile (valoarea este id-ul porții, textul este numele), prima selectată; „Zona în care intră” (EN: „Zone entered”), `data-testid="gate-zone"`, cu toate zonele din 4.N (valoarea este numele scurt al zonei, textul este numele zonei), „perimetru” selectată; „Sens” (EN: „Direction”), `data-testid="gate-dir"`, cu „Intrare” (valoarea `in`, EN: „In”) și „Ieșire” (valoarea `out`, EN: „Out”), „Intrare” selectată.
   - **Butonul „Validează”** (EN: „Validate”), `data-testid="gate-go"`, de tip trimitere. În timpul trimiterii scrie „Se verifică...” (EN: „Checking...”). Este dezactivat cât timp se trimite sau cât timp câmpul de cod este gol (după ce se taie spațiile). Cât câmpul e gol, lângă buton stă textul „Scrie sau scanează un cod ca să îl poți valida.” (EN: „Type or scan a code to validate it.”), legat de buton prin descriere accesibilă. Tasta Enter în câmpul de cod trimite formularul, dar numai dacă codul nu e gol.
4. **Eroarea de citire** (rol „alert”, scarlet), când serverul refuză cererea ca atare (nu verdictul): „Nu s-a putut citi codul. Încearcă din nou.” (EN: „The code could not be read. Try again.”). Rezultatul anterior rămâne pe ecran.
5. **Cardul de rezultat** (apare după prima citire), `data-testid="gate-result"`, rol „status”, regiune vie politicoasă, atributul `data-allowed="yes"` sau `"no"`:
   - Insigna „Permis” (succes; EN: „Allowed”) sau „Refuzat” (eroare; EN: „Refused”) și linia `data-testid="gate-line"`: pentru permis, o linie din tabelul 3.2.a; pentru refuz, motivul din tabelul 3.2.b.
   - Pentru o insignă Frontrow: insigna `data-testid="gate-frontrow-tag"` cu „Frontrow · demo” (accent).
   - Pentru o insignă (staff sau Frontrow) cu persoană: `data-testid="gate-who"`: „Persoană: {nume}, {post}” (EN: „Person: {name}, {post}”), sau pentru Frontrow „Fan: {nume}” (EN: „Fan: {name}”). Este locul unde paznicul compară numele cu fața omului. Un bilet și un cod necunoscut nu au linia aceasta.
   - Pentru Frontrow, și paragraful: „Acreditare de demo din Frontrow, a unui fan. Nu e staff, nu se trimite la ingestie și nu mișcă nicio cifră.” (EN: „A fan's demo accreditation from Frontrow. It is not staff, it is not sent to ingestion and it moves no figure.”).
   - Linia mică „{poarta} · {zona}” cu numele de afișare ale porții și zonei.
   - Linia de trimitere, doar când verdictul a fost permis și nu e Frontrow: „Trimis prin ingestie ca scanare de staff, separat de public.” (staff; EN: „Sent through ingestion as a staff scan, separate from the public.”), „Trimis prin ingestie ca scanare de participant.” (bilet; EN: „Sent through ingestion as a participant scan.”), sau, dacă ingestia n-a putut primi evenimentul: „Răspunsul rămâne valabil, dar evenimentul nu a ajuns la ingestie.” (EN: „The answer stands, but the event did not reach ingestion.”).
6. **Secțiunea „Ultimele citiri din această sesiune”** (EN: „Latest reads in this session”), regiune cu această etichetă și același titlu: gol „Nicio citire încă.” (EN: „No read yet.”); altfel lista `data-testid="gate-recent"` cu cel mult 8 citiri, cea mai nouă prima, fiecare rând cu insigna „Permis”/„Refuzat”, linia (aceeași ca la 5), insigna „Frontrow · demo” dacă e cazul și ora „HH:MM”. Lista trăiește doar în pagina deschisă (se pierde la reîncărcare).
7. **Nota liniștită** de la sfârșit: „Un bilet trebuie să existe, să aibă voie în zonă (un bilet General Access nu intră în zonele VIP) și să nu fie deja înăuntru. Starea intrării se ține doar în această aplicație de demo; platforma de bilete nu e atinsă.” (EN: „A ticket must exist, be allowed in the zone (a General Access ticket does not enter the VIP zones) and not be inside already. The entry state is kept in this demo app only; the ticketing platform is not touched.”).
8. **Rând „Vezi și”**: „Acreditări”, „Oameni” (cu `data-testid="tb-go-acreditari"`, `tb-go-oameni`; titlul primei: „Cine are acces, în ce zone și până când.”).

Comportament după trimitere (indiferent dacă verdictul e permis sau refuzat): codul se golește, focusul revine pe câmpul de cod, rezultatul nou înlocuiește cardul și se pune primul în lista de citiri (care se taie la 8). Poarta, zona și sensul rămân cum au fost alese.

**3.2.a Liniile unui verdict „Permis”**

| Situație | RO | EN |
|---|---|---|
| Insignă, intrare | „{tip} · permis în zona {zonă}” (de exemplu „Staff · permis în zona Perimetrul festivalului”) | „{type} · allowed in zone {zone}” |
| Insignă, ieșire | „{tip} · ieșit din zona {zonă}” | „{type} · left zone {zone}” |
| Bilet, intrare | „Bilet valid · intrare, {zonă}” | „Valid ticket · in, {zone}” |
| Bilet, ieșire | „Bilet valid · ieșire, {zonă}” | „Valid ticket · out, {zone}” |

Tipul se scrie cu eticheta lui: Staff, Artist, Partener, Presă, Fan Frontrow (EN: Staff, Artist, Partner, Press, Frontrow fan).

**3.2.b Motivele unui verdict „Refuzat”** (codul, apoi textul)

| Cod | RO | EN |
|---|---|---|
| `UNKNOWN_CODE` | „Cod necunoscut: nu e un bilet și nici o acreditare.” | „Unknown code: neither a ticket nor an accreditation.” |
| `BAD_GATE` | „Poarta aleasă nu există.” | „That gate does not exist.” |
| `BAD_ZONE` | „Zona aleasă nu există.” | „That zone does not exist.” |
| `REVOKED` | „Acreditarea a fost retrasă.” | „The accreditation was revoked.” |
| `NOT_YET_VALID` | „Acreditarea nu e încă valabilă.” | „The accreditation is not valid yet.” |
| `EXPIRED` | „Acreditarea a expirat.” | „The accreditation has expired.” |
| `ZONE_NOT_ALLOWED` (insignă) | „Zonă nepermisă pentru această acreditare.” | „Zone not allowed for this accreditation.” |
| `ALREADY_INSIDE` (insignă) | „Deja înăuntru: acreditarea a intrat și nu a ieșit.” | „Already inside: the accreditation came in and has not gone out.” |
| `NOT_INSIDE` (insignă) | „Nu figurează înăuntru, deci nu poate ieși.” | „Not recorded as inside, so it cannot go out.” |
| `ZONE_NOT_ALLOWED` (bilet) | „Biletul nu dă voie în zona aceasta: un bilet General Access nu intră în zonele VIP.” | „The ticket does not allow this zone: a General Access ticket does not enter the VIP zones.” |
| `ALREADY_INSIDE` (bilet) | „Deja înăuntru: biletul a intrat și nu a ieșit.” | „Already inside: the ticket came in and has not gone out.” |
| `NOT_INSIDE` (bilet) | „Biletul nu figurează înăuntru, deci nu poate ieși.” | „The ticket is not recorded as inside, so it cannot go out.” |
| orice alt cod | „Nu s-a putut citi codul. Încearcă din nou.” | „The code could not be read. Try again.” |

Un verdict de bilet folosește rândurile „(bilet)” pentru cele trei coduri care au variantă de bilet; pentru oricare alt cod (de exemplu `UNKNOWN_CODE`) folosește rândul general. Un verdict „staff” sau „necunoscut” folosește rândurile generale.

### 3.3 `/eu/acreditare`: „Acreditarea mea”

Scop: omul arată la poartă codul insignei lui. Coloană îngustă, gândită întâi pentru telefon. Se citește la fiecare încărcare.

**Când sesiunea are o acreditare** (sesiune de post intrată printr-un link de invitație, cu pagina `/eu` permisă), `data-testid="acr-me"`, de sus în jos:

1. Antet: titlu „Acreditarea mea” (EN: „My accreditation”), subtitlu „Arată codul la poartă. Cititorul îl verifică la fel ca un bilet.” (EN: „Show the code at the gate. The reader checks it the same way as a ticket.”), în dreapta comutatorul de limbă.
2. Notă neutră: „Date de test: acreditările și codurile lor sunt de demo și nu deschid nimic în afara acestei aplicații.”
3. Cartonașul codului, centrat, cu atributul `data-state` egal cu starea insignei: codul QR (imagine cu eticheta „Cod QR al acreditării”, EN: „QR code of the accreditation”; alb, lățime maximă 16 rem, rotunjit; când starea nu e „activă”, imaginea e estompată la 35% și are atributul `data-dimmed="true"`), codul scris (`data-testid="acr-me-code"`, de exemplu „ACR-7K2M-Q9XD-4WTB”) și insigna de stare (`data-testid="acr-me-state"`: „Activă” succes, „Retrasă” eroare, „Expirată” neutru, „Încă nevalabilă” avertisment).
4. Cartonaș de detalii (listă de definiții): „Nume” (Name) = numele omului; „Post” (Post) = „{titlul postului}, {departamentul sau, în lipsă, direcția}”; „Tip” (Type) = eticheta tipului; „Zone permise” (Allowed zones) = numele zonelor, despărțite prin virgulă; „Valabilă” (Valid) = „de la {data, ora} până la {data, ora}” (EN: „from {from} until {to}”); „Acum” (Now) = „ești înăuntru” sau „ești afară” (EN: „you are inside” / „you are outside”).
5. Legătura „Înapoi la postul meu” (EN: „Back to my post”) spre `/eu`.

Codul QR codifică exact textul codului (corecție de eroare medie, margine 1, întunecat #04121a pe alb), desenat pe server ca SVG. **Când nu există acreditare** (sesiune fără link de invitație, link care nu e al unei invitații, proprietar, organizator sau alt rol), `data-testid="acr-me-none"`: titlul „Acreditarea mea”, textul „Această sesiune nu are o acreditare. Deschide linkul invitației tale.” (EN: „This session has no accreditation. Open the link of your invitation.”), butonul „Înapoi la postul meu” și comutatorul de limbă. Pe telefon nu trebuie să existe derulare pe orizontală, iar codul QR trebuie să fie mai lat de 150 px la 390 px lățime de ecran.

### 3.4 `/eu`: „Postul meu”

Scop: pagina de telefon a omului de pe post. Doar pentru o sesiune de post cu link valid; arată doar postul din sesiune, niciodată un post primit din adresă sau din formular. Se citește la încărcare, apoi se reînnoiește la fiecare 3 secunde.

**3.4.0 Fără sesiune de post.** Cardul `data-testid="eu-empty"` (ecran întreg, card centrat de 24 rem): titlul „Scanează codul primit de la șeful tău” (EN: „Scan the code your supervisor gave you”), textul „Pagina asta se deschide doar din codul QR al postului tău. Dacă l-ai pierdut, cere unul nou.” (EN: „This page only opens from your post's QR code. If you lost it, ask for a new one.”), comutatorul de limbă. Apare pentru: fără sesiune, proprietar, organizator, client, artist, echipă, post cu link oprit sau expirat, post inexistent.

**3.4.1 Structura paginii** (`data-testid="eu-page"`), pe coloană, cu înălțime de cel puțin tot ecranul și loc jos pentru bara de file:

- **Antet**: titlul postului (h1, o linie), sub el „{titular} · {departament}” (departamentul postului, sau, în lipsă, direcția). Dacă omul de pe post are o acreditare neretrasă: legătura „Acreditarea mea” (EN: „My accreditation”), `data-testid="eu-accreditation-link"`, spre `/eu/acreditare`. În dreapta, comutatorul de limbă. Pe un rând propriu, în dreapta: **eticheta de conexiune** `data-testid="eu-conn"` cu atributul `data-state` (connecting, fresh, refreshing, paused, reconnecting, stale): un punct (verde la stări bune, gol la „reconnecting”, semnul de avertisment la „stale”), textul vizibil al stării și, pentru cititoare de ecran, un text separat cu anunț politicos („Conexiunea merge, ecranul se actualizează.” / „Conexiunea s-a întrerupt, încerc din nou.” / „Datele de pe ecran sunt vechi.”; EN: „The connection works, the screen is updating.” / „The connection dropped, trying again.” / „The data on screen is old.”). Textele vizibile: „se conectează…” (connecting, EN: „connecting…”), „actualizat acum {n} s” (fresh; EN: „updated {n} s ago”), „se actualizează…” (refreshing; EN: „updating…”), „în pauză” (paused; EN: „paused”), „se reconectează…” (reconnecting; EN: „reconnecting…”), „date vechi de {n} s” sau „date vechi de {n} min” (stale; EN: „data {n} s old” / „data {n} min old”; în minute de la 120 s în sus, întregi, rotunjite în jos). Pe „stale” eticheta are titlul „Ce vezi pe ecran poate fi depășit: nu au mai sosit date. Încerc din nou.” (EN: „What you see may be out of date: no data has arrived. Trying again.”). Regulile stărilor sunt în 5.8.
- **Bannerul de evacuare** (doar când e o evacuare în vigoare), în partea de sus, rol „alert”, `data-testid="evac-banner"` ([21](21-siguranta-publicului.md) îi dă textele).
- **Corpul** (grilă, pe ecran lat coloană de cel mult 34 rem, centrată): **fâșia cozii** (3.4.2), apoi, doar când secțiunea „Acum” e deschisă și există evacuare, cardul de evacuare (3.4.3), apoi conținutul secțiunii deschise.
- **Bara de file** (jos, fixă, deasupra bannerului demo): navigare cu eticheta „Secțiuni” (EN: „Sections”), cinci butoane în grilă egală: „Acum”, „Sarcini”, „Mesaje”, „Hartă”, „Raport” (EN: Now, Tasks, Messages, Map, Report), `data-testid="tab-acum"`, `tab-sarcini`, `tab-mesaje`, `tab-harta`, `tab-raport`; fila deschisă are `aria-current="page"`. Pe fila „Mesaje”, un punct cu numărul mesajelor necitite; pe „Acum”, un punct cu „1” când există o cerere de răspuns; pe „Sarcini”, un punct cu numărul predărilor primite (intrate). Punctul are eticheta „{n} noi” (EN: „{n} new”) și apare doar când numărul e mai mare ca 0. Prima secțiune deschisă este „Acum”.

Toate țintele apăsabile din `.eu` (butoane, legături, rezumate, liste, câmpuri de text mare) trebuie să aibă cel puțin 44 px înălțime pe un telefon de 390 px. Fără derulare pe orizontală.

**3.4.2 Fâșia „Netrimise încă”** (`data-testid="eu-queue"`, regiune cu eticheta „Netrimise încă”, EN: „Not sent yet”, sus în corp pe toate secțiunile; nu se desenează deloc dacă nu așteaptă nimic și nu e nicio notă). Conține:
- Linia „Netrimise încă · {n}” (n = acțiunile din coadă).
- Câte un rând per acțiune (`data-testid="eu-queued"`, atribute `data-state` waiting, sending, check sau failed și `data-kind` accept, refuse, arrive sau report): semn (ceas pentru waiting și sending, avertisment pentru check și failed), numele acțiunii și starea (`data-testid="eu-queued-state"`).
  - Numele: răspuns „Răspuns „Am primit, plec” · {loc}” sau „Răspuns „Nu pot” · {loc}” (EN: `Answer "Got it, on my way" · {place}` / `Answer "I can't" · {place}`); sosire „„Am ajuns” · {loc}” (EN: `"I'm here" · {place}`); raport „Raport: {tip} · {loc}” (EN: `Report: {kind} · {place}`), cu tipul în limba paginii (Coadă mare, Lipsă stoc, Incident, Am nevoie de ajutor). Nota unui raport nu apare niciodată aici.
  - Starea, urmată de „de la {HH:MM}” (EN: „since {t}”): waiting „În așteptare, se trimite când revine semnalul.” (EN: „Waiting, it is sent when the signal is back.”); sending „Se trimite…” (EN: „Sending…”); check „Verifică: nu știm dacă raportul a ajuns și a trecut prea mult timp ca să îl retrimitem singuri. Dacă îl trimiți din nou, poate apărea de două ori.” (EN: „Check: we do not know whether the report arrived, and too much time has passed to resend it by ourselves. If you send it again, it may show up twice.”); failed „Nu a fost primit: {motiv}” (EN: „Not accepted: {why}”), cu motivul serverului sau, pentru o sosire care nu mai e pe drum, „Cererea aceasta nu mai e pe drum.” (EN: „This request is no longer on its way.”).
  - Pentru un raport „Am nevoie de ajutor” care nu e în starea failed: linia scarlet, rol „alert”, „Cererea de ajutor NU a plecat încă. Dacă e urgent, cheamă pe cineva de lângă tine.” (EN: „Your request for help has NOT left yet. If it is urgent, call someone near you.”).
  - Butoane: la waiting „Anulează” (`eu-queued-cancel`; EN: „Cancel”); la check „Trimite din nou” (`eu-queued-resend`; EN: „Send again”) și „Renunță” (`eu-queued-drop`; EN: „Drop it”); la failed „Am înțeles” (`eu-queued-dismiss`; EN: „Got it”). La sending nu există buton.
- Note de livrare (rol „status”, `data-testid="eu-delivered"`), cel mult 3 odată, fiecare dispare după 10 secunde: „A ajuns: {numele acțiunii}” (EN: „Arrived: {what}”) sau, când serverul avea deja răspunsul, „Serverul avea deja un răspuns: {numele acțiunii}” (EN: „The server already had an answer: {what}”).

**3.4.3 Cardul de evacuare** (doar pe „Acum”, când e o evacuare), `data-testid="eu-evac"`, aria „Instrucțiunea ta” (EN: „Your instruction”): insigna scarlet „Exercițiu de evacuare” (exercițiu; EN: „Evacuation drill”) sau „Evacuare” (EN: „Evacuation”); titlul mare = titlul instrucțiunii postului; textul instrucțiunii; „Planul e de demo: decizia aparține responsabilului de siguranță.” (EN: „The plan is a demo: the decision belongs to the safety officer.”). Titlul și textul vin din [21](21-siguranta-publicului.md).

**3.4.4 Secțiunea „Acum”** (implicită). În această ordine:

a) **Un singur card, după ce i se cere postului acum** (cele patru valori ale cardului „acum” din 5.10: `cerere`, `drum`, `ajuns`, `liber`):

| Situație | Card | Conținut |
|---|---|---|
| Cerere în așteptarea răspunsului (`cerere`) | `data-testid="eu-ask"`, aria „Cerere nouă” (EN: „New request”), fundal de accent | Insigna „Ți se cere ceva acum” (EN: „You are being asked now”). Titlu mare „Mergi la {loc}” (EN: „Go to {place}”). Text: „Cerut de {cine}. Pleci de la {de unde}, cam {s} de secunde pe jos.” (EN: „Asked by {by}. You leave from {from}, about {s} seconds on foot.”) urmat de „ Răspunde în {s} s.” (EN: „ Answer within {s} s.”) cu numărătoarea inversă care scade în fiecare secundă și nu coboară sub 0. |
| ...cu răspunsul deja în coadă | același card | în loc de butoane, rândul `data-testid="eu-ask-pending"`, rol „status”: „Răspunsul tău așteaptă semnal. Încă nu a ajuns.” (EN: „Your answer is waiting for signal. It has not arrived yet.”) |
| ...fără răspuns în coadă | același card | Două butoane mari, lipite de partea de jos a ecranului, deasupra barei de file: „Am primit, plec” (EN: „Got it, on my way”, `data-testid="eu-accept"`) și „Nu pot” (EN: „I can't”, `data-testid="eu-decline"`, secundar). |
| După „Nu pot” | același card, în locul butoanelor | Titlul „De ce nu poți?” (EN: „Why can't you?”). Grup de cinci butoane-opțiuni cu eticheta „Motivul” (EN: „Reason”), în ordinea: „Sunt ocupat cu altceva”, „Sunt la un incident”, „Sunt în pauză”, „Sunt prea departe”, „Alt motiv” (EN: „I'm busy with something else”, „I'm at an incident”, „I'm on a break”, „I'm too far away”, „Another reason”), `data-testid="reason-ocupat"`, `reason-incident`, `reason-pauza`, `reason-departe`, `reason-alt`; cel ales are `aria-pressed="true"`; lista derulează dacă depășește 40% din înălțimea ecranului. Apoi câmpul „Vrei să adaugi ceva? (opțional)” (EN: „Anything to add? (optional)”), zonă de text de 2 rânduri, cel mult 140 de caractere. Butoanele „Trimite refuzul” (EN: „Send the refusal”, `data-testid="eu-send-refusal"`, dezactivat cât nu e ales un motiv sau cât se trimite) și „Înapoi” (EN: „Back”, liniștit; revine la cele două butoane). |
| Pe drum (`drum`: stările „primit” și „pe drum”) | `data-testid="eu-going"`, aria „Ești pe drum” (EN: „You're on your way”) | Insigna cu starea („Primit” sau „Pe drum”; EN: „Accepted”/„On the way”), titlul „Mergi la {loc}”, textul „Harta ți-a arătat drumul în „Hartă”. Când ajungi, apasă butonul de mai jos.” (EN: „The route is on the "Map" tab. When you get there, press the button below.”), butonul „Am ajuns” (EN: „I'm here”, `data-testid="eu-arrived"`), sau, dacă apăsarea e în coadă, `data-testid="eu-arrive-pending"`: „Apăsarea ta așteaptă semnal. Încă nu a ajuns la server.” (EN: „Your tap is waiting for signal. It has not reached the server yet.”). |
| Ajuns (`ajuns`) | `data-testid="eu-there"`, aria „Ai ajuns” (EN: „You're there”), fundal de succes | Insigna „Ajuns” (EN: „Arrived”), titlul „Ești la {loc}” (EN: „You're at {place}”), textul „Rămâi acolo cât ține nevoia. Dacă se schimbă ceva, raportează.” (EN: „Stay there as long as you are needed. If anything changes, report it.”). |
| Nimic cerut (`liber`) | `data-testid="eu-free"`, aria „Nimic cerut” (EN: „Nothing asked”), bloc liniștit (nu card), cu o bifă | Titlul „Nimic cerut acum” (EN: „Nothing asked right now”), textul „Când cineva îți cere să mergi undeva, apare aici, mare, cu două butoane.” (EN: „When someone asks you to go somewhere, it shows up here, large, with two buttons.”). |

Erorile unui răspuns apar în card, sub butoane, rol „alert”, ton scarlet, mic: textul serverului, sau „Sunt deja prea multe netrimise. Așteaptă semnalul sau anulează una.” (EN: „Too many are waiting already. Wait for the signal or cancel one.”) când coada e plină. Erorile unei sosiri „Am ajuns” apar în rândul de stare al cardului turei (punctul c).

b) **Rândul „Următoarea sarcină”** (doar dacă există): buton întreg, `data-testid="eu-next-task"`, cu liniile „Următoarea sarcină” (EN: „Next task”), titlul, detaliul și „Toate sarcinile ({n})” (EN: „All tasks ({n})”); apăsarea deschide secțiunea „Sarcini”. Conținutul: dacă există predări primite, prima predare primită (subiectul și starea ei în cuvinte); altfel prima sarcină (titlu și locul). n = sarcinile plus predările primite. Rândul stă deasupra cardului turei.

c) **Cardul turei** (aria „Tura mea”, EN: „My shift”): titlul „Tura A”, „Tura B”, „Tura C” (EN: „Shift A”...) sau „Tura de birou” (EN: „Office shift”); insigna „de tură acum” (ok; EN: „on shift now”) sau „în afara turei” (neutru; EN: „off shift”). Text: „{ore}. Locul tău: {loc}.” (EN: „{hours}. Your place: {place}.”) cu orele „07:00 până la 15:00” (EN: „07:00 to 15:00”), locul necunoscut „încă necunoscut” (EN: „not known yet”). Apoi:
   - dacă locul e cunoscut: butonul mare „Sunt la post” (EN: „I'm at my post”), `data-testid="eu-checkin"`; după un pontaj din ultimele 12 ore, butonul devine secundar și scrie „Pontat la {HH:MM}. Dă din nou” (EN: „Checked in at {t}. Check in again”);
   - altfel textul „Pontajul apare când știm locul tău de lucru.” (EN: „Check-in shows up once we know where you work.”).
   - sub ele, rând de stare (rol „status”) cu rezultatul ultimei apăsări: „Pontaj dat la {loc}.” (EN: „Checked in at {place}.”), eroarea serverului, sau, dacă cererea n-a putut pleca, „Fără semnal: pontajul nu a plecat. Încearcă din nou când revine.” (EN: „No signal: the check-in did not leave. Try again when it is back.”); pentru o sosire „Am ajuns” refuzată apare aici „Cererea aceasta nu mai e pe drum.”. Pontajul nu intră niciodată în coada de pe telefon: se dă din nou cu mâna.

Orele turelor: A 07:00 până la 15:00, B 15:00 până la 23:00, C 23:00 până la 07:00, birou 09:00 până la 18:00.

**3.4.5 Secțiunea „Sarcini”.** Dacă există predări (primite sau trimise de postul acesta): lista de predări din [11](11-mesaje-jurnal.md), lată pe tot ecranul, cu deschiderea unui fir din ea (trece pe „Mesaje” cu firul deschis). Apoi cardul „Sarcinile mele” (EN: „My tasks”): gol „Nicio sarcină deschisă pentru postul tău.” (EN: „No open tasks for your post.”) când nu sunt nici sarcini nici predări; „Nicio altă sarcină.” (EN: „No other tasks.”) când sunt predări dar nu sarcini; altfel o listă de sarcini, fiecare cu titlul, apoi „{loc}” și, dacă are termen, „ · până la {HH:MM}” (EN: „ · by {t}”; ora este cea din termenul ISO, caracterele 11 până la 16).

**3.4.6 Secțiunea „Mesaje”.** Căsuța postului (etichetă „Mesajele mele”, EN: „My messages”), din [11](11-mesaje-jurnal.md), pentru căsuța de tip „post” a postului din sesiune.

**3.4.7 Secțiunea „Hartă”.** Regiune cu aria „Harta” (EN: „Map”): harta plată `data-testid="eu-map"` (imagine SVG; eticheta: „Harta: de la {de unde} la {până unde}” când există destinație, altfel „Harta, centrată pe {loc}”, cu „locul tău”/„festival” în lipsă; EN: „Map: from {from} to {to}” / „Map, centred on {place}”, „your place”/„the festival”), apoi rândul „Drumul spre {loc} e linia întreruptă.” (EN: „The dashed line is the route to {place}.”) când postul are o cerere sau un drum, altfel „Harta e centrată pe locul tău. Când ți se cere să mergi undeva, apare și drumul.” (EN: „The map is centred on your place. When you are asked to go somewhere, the route shows up too.”). Conținutul hărții este în 5.9.

**3.4.8 Secțiunea „Raport”.** Pasul 1: regiunea „Ce raportezi” (EN: „What you report”) cu întrebarea „Ce vrei să raportezi?” (EN: „What do you want to report?”) și patru butoane mari în grilă de două coloane, `data-testid="kind-coada"`, `kind-stoc`, `kind-incident`, `kind-ajutor`: „Coadă mare”, „Lipsă stoc”, „Incident”, „Am nevoie de ajutor” (EN: „Long queue”, „Out of stock”, „Incident”, „I need help”); ultimul are tonul scarlet (`data-urgent="true"`); cel ales are `aria-pressed="true"`; apăsarea șterge mesajul de rezultat de mai jos. Pasul 2 (apare după alegerea tipului), card „Detalii” (EN: „Details”):
- Lista „Unde” (EN: „Where”), `data-testid="report-place"`, cu locurile pe care postul are voie să le raporteze, sortate după nume (ordine română, numerele ca numere), implicit locul postului (sau primul). Pentru postul cu locul „Zona Beach, Please! Stage” lista este: Beach, Please! Stage; Centru și Food Corner; Comandă; Eclipse Music Spot; Essence Stage; Nibiru Arena; The Bus; The Fool Stand-up Comedy; Zona Beach, Please! Stage; Zona Essence și est; Zona Nibiru Arena.
- Pentru „Am nevoie de ajutor”: textul „„Am nevoie de ajutor” are mereu gravitatea mare și anunță șeful tău și Event Control.” (EN: „"I need help" is always high severity and alerts your supervisor and Event Control.”). Pentru celelalte: „Cât de grav” (EN: „How serious”) și un comutator cu trei opțiuni, aria „Gravitatea” (EN: „Severity”): „Mică”, „Medie”, „Mare” (EN: „Low”, „Medium”, „High”), implicit „Medie”.
- Detalii pliabil: rezumatul „Adaugă o notă (opțional)” (EN: „Add a note (optional)”, `data-testid="report-add-note"`) și, în el, câmpul „Notă (opțional, {n}/{max})” (EN: „Note (optional, {n}/{max})”) cu n = lungimea curentă și max = 280, zonă de text de 3 rânduri, cel mult 280 de caractere, `data-testid="report-note"`.
- Butonul mare „Trimite raportul” (EN: „Send the report”) sau, pentru ajutor, „Cere ajutor” (EN: „Ask for help”, ton distructiv), `data-testid="report-send"`, dezactivat cât se trimite.
- Mesajul de rezultat `data-testid="report-msg"` (rol „status” la succes, „alert” la eroare): „Raportul a plecat. Apare la Event Control ca problemă observată de postul tău.” (EN: „The report is sent. It shows up in Event Control as an issue your post spotted.”); pentru ajutor „Cererea ta de ajutor a plecat la șeful tău și la Event Control.” (EN: „Your call for help went to your supervisor and to Event Control.”); când serverul a unit raportul cu unul de acum câteva minute „Mulțumim. Era deja raportat acum câteva minute: am adăugat o confirmare.” (EN: „Thanks. It was already reported a few minutes ago: we added a confirmation.”); când e o retrimitere pe care serverul a unit-o cu prima sosire „Raportul a ajuns la Event Control.” (EN: „The report reached Event Control.”); când n-a putut pleca „Serverul nu a confirmat. Am păstrat-o pe telefon și o trimitem când revine semnalul.” (EN: „The server has not confirmed it. We kept it on the phone and will send it when the signal is back.”); eroare a serverului: textul lui; fără text: „Nu s-a putut trimite.” (EN: „Could not send it.”); coadă plină: „Sunt deja prea multe netrimise. Așteaptă semnalul sau anulează una.” După succes sau punere în coadă, tipul alegerii și nota se golesc (formularul se închide).

### 3.5 `/eu/eveniment`: pagina evenimentului pregătit

Scop: ce vede un om care a intrat printr-o invitație la un eveniment pregătit (nu cel de demo): evenimentul și locul lui în el. Nu citește nimic din evenimentul de demo. Se citește la fiecare încărcare.

Când linkul sesiunii aparține unui eveniment pregătit și încă deschide ceva: card centrat (`data-testid="eu-event"`, coloană de cel mult 24 rem), de sus în jos: titlul „Ai intrat în „{nume eveniment}”” (EN: `You are in "{name}"`); linia „{când} · {loc}” (perioada evenimentului și locul lui; EN la fel); listă de definiții: „Postul tău” = „{titlu} ({id post})”, „Departament” = numele sau „fără”, „Loc de lucru” = numele sau „fără”, „Răspunzi în fața” = șeful, „Ce ai de făcut” = responsabilitatea (EN: Your post, Department, Work place, You answer to, What you are in charge of; „fără” EN: „none”); dacă linkul are expirare: „Linkul tău deschide ușa până la {data, ora}.” (EN: „Your link opens the door until {when}.”); nota neutră „Evenimentul e în pregătire. Aici vezi doar locul tău în el; harta și telemetria sunt ale evenimentului de demo.” (EN: „The event is in preparation. Here you only see your own place in it; the map and the telemetry belong to the demo event.”); dacă postul are departament: legătura „Casa departamentului meu” (EN: „My department's home”, `data-testid="eu-event-home"`) spre pagina acasă a departamentului; comutatorul de limbă.

Când nu există nimic de arătat (nu e sesiune, linkul nu e al unui eveniment pregătit, linkul a fost oprit sau a expirat, evenimentul nu mai există): `data-testid="eu-event-none"`, card cu titlul „Linkul nu mai deschide nimic” (EN: „The link no longer opens anything”), textul „Invitația a fost oprită sau a expirat. Cere organizatorului un link nou.” (EN: „The invitation was stopped or has run out. Ask the organiser for a new link.”) și comutatorul de limbă. Datele (evenimentul, postul, șeful) le construiește [05 Evenimente](05-evenimente.md). Pe telefon nu trebuie să existe derulare pe orizontală.

### 3.6 Panouri din alte ecrane, construite aici

Aceste trei piese aparțin ecranelor altor module dar se construiesc în acest modul, pentru că partea lor de date este aici.

**3.6.1 Panoul „Anunț către participanți”** (deschis din Event Control, [08](08-event-control.md); doar organizator și proprietar). Foaie dreaptă cu fundal estompat (`data-testid="announce-scrim"`; apăsarea lui închide), dialog modal `data-testid="announce-panel"` (eticheta „Anunț către participanți”, EN: „Announcement to participants”), cu focus prins în el și Escape pentru închidere. Antet: titlul „Anunț către participanți”, subtitlul „Apare pe paginile lor, ca banner și în lista „Anunțuri”” (EN: `Shows on their pages, as a banner and in the "Announcements" list`), butonul de închidere „Închide anunțul” (EN: „Close the announcement”). Corp, de sus în jos: lista „Cui” (EN: „To”, `data-testid="ann-target"`; „Toți participanții” = valoarea `all`, apoi zonele hărții cu interior (fără perimetru) și, pentru fiecare scenă, „Sectorul de la {scena}”); câmpul „Titlu ({n}/{max})” (EN: „Title ({n}/{max})”, max 60, `data-testid="ann-title"`, focus automat); „Text ({n}/{max})” (EN: „Text ({n}/{max})”, max 240, 4 rânduri, `data-testid="ann-text"`); „Cât de important” (EN: „How important”) cu comutatorul „Gravitatea” („Informare”, „Atenție”, „Urgent”; EN: „Info”, „Heads-up”, „Urgent”), implicit „Informare”; „Cât timp ține” (EN: „How long it lasts”) cu comutatorul „Valabilitatea” („15 min”, „30 min”, „60 min”), implicit 30; nota „Verifică destinatarii și conținutul” cu „Anunțul pleacă imediat ce apeși „Trimite anunțul”, către cine ai ales mai sus.” (EN: „Check the recipients and the content” / `The announcement goes out as soon as you press "Send the announcement", to whoever you chose above.`); când ecranul privește alt moment: „Privești alt moment: anunțurile se trimit doar în prezent.” (EN: „You are viewing another moment: announcements are sent only in the present.”); când titlul sau textul e gol: `data-testid="ann-need"` „Scrie un titlu și un text ca să poți trimite.” (EN: „Write a title and a text to be able to send.”). Butoanele: „Anulează” (EN: „Cancel”, `ann-cancel`) și „Trimite anunțul” (EN: „Send the announcement”, `ann-send`; ton distructiv când gravitatea e „Urgent”; în timpul trimiterii „Se trimite…”; dezactivat când se trimite, când ecranul privește alt moment sau când titlul sau textul e gol după tăierea spațiilor). O a doua apăsare în același cadru nu trimite a doua cerere. Rezultat `data-testid="ann-msg"`: succes „Anunțul a plecat. Participanții îl văd pe pagina biletului, a locației și în program.” (EN: „The announcement is out. Participants see it on their ticket page, their location page and in the line-up.”), după care titlul și textul se golesc și lista „Trimise” se reîncarcă; duplicat „Același anunț a plecat acum mai puțin de un minut către aceiași participanți și e încă pe paginile lor. Nu l-am trimis a doua oară.” (EN: „The same announcement went to the same participants less than a minute ago and is still on their pages. It was not sent a second time.”); altă eroare: textul serverului sau „Nu s-a putut trimite.” (EN: „Could not send it.”). Lista „Trimise” (EN: „Sent”): gol „Niciun anunț încă.” (EN: „No announcements yet.”); altfel primele 8, cele mai noi primele, fiecare cu titlul, insigna gravității (scarlet pentru Urgent, avertisment pentru Atenție, brand pentru Informare), linia „{țintă} · {HH:MM}, {ține până la {HH:MM} | încheiat} · trimis de {cine}{ (prin QM)}” (EN: „lasts until {t}” / „ended” / „sent by {who}” / „ (via QM)”) și linia `data-testid="ann-shown"`: „Arătat în {n} sesiuni” sau, la n egal cu 1, „Arătat în {n} sesiune” (EN: „Shown in {n} sessions” / „Shown in {n} session”). Doar numărul sesiunilor, niciodată cine.

**3.6.2 Bannerul și lista de anunțuri a participantului** (se montează pe paginile participantului, [25](25-bilet-locatie.md) și în program). Secțiune cu eticheta „Anunțuri” (EN: „Announcements”), `data-testid="announcements"`; nu se desenează dacă nu e niciun anunț valabil. Bannerul `data-testid="announcement-banner"` (rol „alert” pentru urgent, „status” altfel; `data-severity`; culori: scarlet urgent, avertisment atenție, brand informare) arată cel mai grav anunț care îl vizează pe participant (rangul gravității descrescător, apoi `valid_until` descrescător), cu titlul, textul și „{gravitatea} · până la {HH:MM}” (EN: „until {end}”). Butonul `data-testid="announcements-toggle"` „Anunțuri ({n})” (EN: „Announcements ({n})”) deschide lista cu eticheta „Lista anunțurilor” (EN: „List of announcements”), `data-testid="announcement-row"` pe rând: titlu, insigna gravității, text, „{țintă}” (țintă „toți participanții” sau numele zonei) urmat, pentru un anunț de zonă care îl vizează, de „ · ești în zonă” (EN: „ · you are in this zone”) și „ · până la {HH:MM}”. Citește la fiecare 10 secunde, doar cât fila e vizibilă. Pentru fiecare anunț din banner pe care browserul nu l-a numărat încă (memoria locală `scena.anunturi.vazute`, ultimele 40 de id-uri), trimite o singură dată o numărare. Doar clienții și proprietarul pot trimite numărarea.

**3.6.3 Lista „Oamenii cerși”** (în cardurile de probleme din Event Control, [08](08-event-control.md)). Listă cu eticheta „Oamenii cerși” (EN: „People requested”), `data-testid="dispatch-list"`, un rând pe cerere: „{titular} · {titlu post}”, insigna stării `data-testid="dispatch-chip"` cu `data-state` (texte: „Cerut”, „Primit”, „Refuzat”, „Fără răspuns”, „Pe drum”, „Ajuns”, „Încheiat”; EN: Requested, Accepted, Refused, No answer, On the way, Arrived, Done; la o cerere simulată se adaugă „ (simulat)”, EN: „ (simulated)”; tonuri: cerut și încheiat neutru, primit și pe drum brand, ajuns ok, refuzat și fără răspuns avertisment, niciodată scarlet), motivul refuzului (și textul liber, după „: ”) numai pentru cine vede cererea, „Șeful departamentului a fost anunțat.” (EN: „The head of department has been told.”) la cerere escaladată, și, la o cerere ratată fără înlocuitor, propunerea `data-testid="dispatch-proposal"`: „Următorul liber: {titular}, {titlu}, de la {loc}, cam {s} de secunde pe jos.” (EN: „Next free: ... from {from}, about {s} seconds on foot.”) cu butonul „Trimite-l pe el” (EN: „Send this one”, `dispatch-propose-send`; în timpul trimiterii „Se trimite…”; dezactivat când ecranul privește alt moment sau se trimite). Când vede în listă o cerere „fără răspuns” pe care nu a anunțat-o încă, ecranul cheamă o singură dată „așază cererile” (5.9), niciodată din citirea periodică.

## 4. Date

Entitățile partajate (post, punct de lucru, zonă, bilet, jurnal, persoană, invitație) sunt descrise în [../04-date.md](../04-date.md). Aici sunt câmpurile pe care le citește sau le scrie acest modul. Momentele sunt texte ISO 8601 în UTC (de exemplu `2026-11-27T10:00:00.000Z`). Ce se scrie în magazie se scrie ca un singur document pe „sertar” (acreditările și regulile în sertarul „oameni”, starea terenului în sertarul „teren”), conform [02 Magazia de date](02-magazie-date.md); citirea nu scrie niciodată.

### 4.1 Acreditarea (în sertarul „oameni”, lista `accreditations`, cel mult 2500)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `acr-` urmat de un număr de patru cifre din contorul „oameni” (un singur contor pentru persoane `om-`, invitații `inv-` și acreditări `acr-`, deci numerele nu sunt consecutive pe tip) | `acr-0007` |
| `person_id` | text | da | persoana căreia îi aparține (la insigna Frontrow: id-ul fanului) | `om-0003` |
| `post_id` | text | da | postul pe care era persoana la emitere (la Frontrow: text gol) | `23a.1.1.1` |
| `invitation_id` | text | da | invitația cu care s-a făcut (la Frontrow: id-ul cererii Frontrow) | `inv-0005` |
| `code` | text | da | ce citește cititorul; aleator, vezi ACR-03; niciodată în jurnal, în CSV (doar ultimele 4 caractere) sau în evenimente | `ACR-7K2M-Q9XD-4WTB` |
| `type` | text | da | `staff`, `artist`, `partener`, `presa` sau `fan` | `staff` |
| `frontrow` | obiect | nu | prezent doar la insigna unui fan: `fan_id`, `request_id`, `fan_name`, `reward` (`bilet`, `meet` sau `backstage`) | `{ fan_id: f-5, request_id: ..., fan_name: ..., reward: backstage }` |
| `zones` | listă de texte | da | numele scurte ale zonelor (fără prefixul `zona:`): `perimetru`, `vip-vest`, `sector-1` | `["perimetru","sector-1"]` |
| `valid_from` | moment | da | momentul emiterii | `2026-11-27T10:00:00.000Z` |
| `valid_until` | moment | da | `valid_from` plus orele regulii (sau ale recompensei) | `2026-11-30T10:00:00.000Z` |
| `issued_by` | text | da | `proprietar`, `organizator`, `post:<id>` (după cine a invitat) sau `frontrow` | `proprietar` |
| `issued_at` | moment | da | momentul emiterii | |
| `revoked_at` | moment sau gol | da | când a fost retrasă; gol cât e în picioare | `null` |
| `revoked_by` | text sau gol | da | cine a retras-o | `organizator` |
| `inside_since` | moment sau gol | da | când a intrat și n-a ieșit; gol altfel | `null` |
| `last_gate` | text sau gol | da | id-ul ultimei porți la care a fost citită cu succes | `poarta-1` |

Starea unei acreditări nu se păstrează, se calculează (ACR-10): `activa`, `retrasa`, `expirata`, `inca_nevalabila`.

### 4.2 Regula unui tip (în sertarul „oameni”, `accreditation_rules`, o intrare pe tip, doar dacă organizatorul a setat-o)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `zones` | listă de texte | da | zonele pe care le deschide tipul, fără dubluri | `["perimetru","vip-vest"]` |
| `own_zone` | adevărat sau fals | da | dacă se adaugă și zona locului de muncă al postului | `true` |
| `hours` | număr întreg | da | valabilitatea, de la 1 la 720 | `72` |

Regulile implicite de demo (când nu există intrare): `zones` = `perimetru` plus, doar pentru `artist`, `vip-vest`; `own_zone` = adevărat; `hours` = 72.

| Tip | `zones` implicit | `own_zone` | `hours` |
|---|---|---|---|
| staff | perimetru | da | 72 |
| artist | perimetru, vip-vest | da | 72 |
| partener | perimetru | da | 72 |
| presa | perimetru | da | 72 |

### 4.3 Biletul demo (câmpurile pe care le citește cititorul; entitatea întreagă în [../04-date.md](../04-date.md))

| Câmp | Tip | Sens |
|---|---|---|
| `barcode` | text | codul pe care îl scrie paznicul; aleator la fiecare pornire a datelor de demo (șaisprezece caractere hexazecimale majuscule) |
| `mapping_name` | text | numele comercial al tipului de bilet (SKU), de exemplu `BEACHPLEASE_2027_GA`; din el se citește clasa de acces (ACR-20) |
| `entity_id` | număr | numărul biletului; singurul lucru despre bilet care ajunge în jurnal |
| `inside_since` | moment sau absent | când a intrat pe la o poartă a acestei aplicații și n-a ieșit |
| `last_gate` | text sau absent | ultima poartă de intrare sau ieșire reușită |

### 4.4 Porțile și zonele (din structura terenului, [06](06-structura-decizii.md))

O poartă este un punct de lucru cu tipul „poartă”. O zonă se identifică prin numele scurt: `perimetru`, `sector-1` până la `sector-4`, `food-nord`, `food-centru`, `vip-vest`, `hype-play`, `amusement`, `spital`, `camping`, `parcare-mare`, `parcare-mica`, `autobuze`, `drop-off`, `heliport`. Zona „VIP” (tipul de zonă „Zonă VIP”) este singura zonă premium: `vip-vest`. Lista cu nume este în 4.9.

### 4.5 Starea terenului (sertarul „teren”, un singur document)

Conține: `requests` (cererile), `presence` (prezența, după id de post), `reports` (rapoartele), `announcements` (anunțurile), `links` (linkurile de post) și `revoked` (lista id-urilor de link oprite). Starea goală are toate listele goale. Contorul „teren” numără toate id-urile (`cerere-0001`, `raport-0002`, `anunt-0003`, `link-0004`: un singur contor, deci niciun id nu se repetă; pe un eveniment pregătit id-ul începe cu id-ul evenimentului și o liniuță).

**Cererea** (`requests`, cel mult 120, cele mai noi):

| Câmp | Tip | Sens |
|---|---|---|
| `id` | text | `cerere-<nnnn>` |
| `chain_id` | text | id-ul primei cereri dintr-un șir de propuneri; două ratări în același șir escaladează |
| `post_id` | text | postul căruia i se cere |
| `from_work_point_id` | text | de unde pleacă |
| `to_work_point_id` | text | unde e rugat să meargă |
| `issue_key` | text, opțional | problema din Event Control care a născut cererea |
| `created_at` | moment | |
| `expires_at` | moment | la cerere reală: sfârșitul celor 60 de secunde (sau al celor din variabila `SCENA_DISPATCH_TIMEOUT_SECONDS`); la cerere simulată: momentul răspunsului simulat |
| `mode` | `real` sau `simulat` | `real` dacă postul avea pagina `/eu` deschisă (ACR-35) |
| `by_post_id` | text sau gol | postul în numele căruia s-a făcut cererea |
| `by_label` | text | cine a cerut, așa cum îl vede omul („Organizator”, „Proprietar”, „{titlu}, {titular}” sau „Event Control”) |
| `minutes` | număr | cât ține deplasarea; implicit 40 |
| `answer` | obiect sau gol | `{ at, kind: primit sau refuzat, reason?, text? }` |
| `arrived_at` | moment sau gol | când omul a apăsat „Am ajuns” sau a dat pontaj la destinație |
| `deployment_id` | text sau gol | trimiterea pe hartă (din Event Control, [08](08-event-control.md)) legată de cerere |
| `replaced_by` | text sau gol | cererea următoare, după o ratare |
| `escalated` | adevărat/fals | șeful departamentului a fost anunțat |

Motivele de refuz: `ocupat` „Sunt ocupat cu altceva”, `incident` „Sunt la un incident”, `pauza` „Sunt în pauză”, `departe` „Sunt prea departe”, `alt` „Alt motiv”; plus motivul intern `fara_raspuns` (o tăcere devenită ratare), care nu are text.

**Raportul** (`reports`, cel mult 80; cele cu `last_at` mai vechi de 3 ore se scot la fiecare raport nou):

| Câmp | Tip | Sens |
|---|---|---|
| `id` | text | `raport-<nnnn>` |
| `kind` | `coada`, `stoc`, `incident`, `ajutor` | etichete „Coadă mare”, „Lipsă stoc”, „Incident”, „Am nevoie de ajutor” |
| `work_point_id` | text | locul raportat |
| `severity` | 1, 2 sau 3 | mică, medie, mare |
| `note` | text | cel mult 280 de caractere, text simplu |
| `by_post_id` | text | postul care a raportat |
| `at`, `last_at` | momente | primul raport; ultima confirmare |
| `confirmations` | număr | câte alte posturi au confirmat |
| `confirmed_by` | listă de id-uri de posturi | |

**Anunțul** (`announcements`, cel mult 40; cele încheiate de peste 2 ore se scot la fiecare anunț nou): `id` (`anunt-<nnnn>`), `title` (1 până la 60 de caractere), `text` (1 până la 240), `target` (`{ kind: all }` sau `{ kind: zone, zone_id, label }`), `severity` (`info`, `atentie`, `urgent`; etichete „Informare”, „Atenție”, „Urgent”), `created_at`, `valid_until`, `by_label`, `by_post_id`, `via` (`ecran` sau `qm`), `decision_id` (decizia din registru, [06](06-structura-decizii.md)), `shown` (câte sesiuni l-au arătat; cel mult 100000).

**Linkul de post** (`links`, cel mult 200 pe evenimentul de demo și 1000 pe un eveniment pregătit): `id` (`link-<nnnn>`), `post_id`, `issued_at`, `expires_at`, `issued_by`, `last_seen_at` (ultima bătaie de inimă care a scris).

**Prezența** (`presence`, după id de post): `beat` (ultima bătaie scrisă) și, opțional, `checkin` (ultimul pontaj).

### 4.6 Ce primește pagina `/eu` la fiecare interogare (vederea postului)

| Câmp | Sens |
|---|---|
| `at`, `clock` | momentul interogării și ceasul demo al Event Control „HH:MM” (la ora 10:00 UTC a momentului dat, „10:00”) |
| `post` | `id`, `title`, `holder` (numele omului de pe post, sau titularul din organigramă), `department` (numele departamentului sau, în lipsă, al direcției) |
| `has_accreditation` | adevărat dacă omul de pe post are cel puțin o acreditare neretrasă pe acest post |
| `shift` | `code` (A, B, C, birou), `hours` (de exemplu „07:00 până la 15:00”), `on_duty` |
| `place` | locul de lucru curent (`id`, `name`) sau gol |
| `can_checkin` | adevărat dacă locul e cunoscut |
| `checked_in_at` | ultimul pontaj, doar dacă are mai puțin de 12 ore |
| `live` | adevărat dacă postul are `/eu` deschis (ACR-34) |
| `now` | `kind` (`cerere`, `drum`, `ajuns`, `liber`), `ask` (id, loc, de unde, cine, `expires_at`, `walk_seconds`) sau `going` (id, loc, `state`, `state_label`, `arrives_at`) |
| `tasks` | cel mult 12 sarcini deschise ale postului: `id`, `kind`, `title`, `detail` (numele locului), `when`, `status` |
| `handoffs` | cel mult 8 predări, din [11](11-mesaje-jurnal.md) |
| `messaging` | starea căsuței (`unread`, `stamp`), din [11](11-mesaje-jurnal.md) |
| `map` | `ground` (zonele și locurile fără oameni), `me`, `dest`, `route` (4.6.a) |
| `report` | `kinds` (4 etichete), `places`, `default_place` |
| `refusal_reasons` | cele 5 motive cu etichetele lor |
| `evacuation` | evacuarea în vigoare sau gol: `id`, `zone`, `exercise`, `reason`, `started_at`, `minutes`, `instruction` (`headline`, `text`) |
| `stamp` | un text care se schimbă când se schimbă orice arată pagina (evacuarea, căsuța, numărul și starea cererilor, numărul sarcinilor, existența acreditării); pagina nu îl folosește la desen |

**4.6.a Harta.** `ground` conține `bounds` (patru numere, minimul și maximul pe cele două axe), `zones` (perimetrul și sectoarele: `id`, `name`, `type`, `polygon`) și `places` (scenele și porțile: `id`, `kind` `scena` sau `poarta`, `name`, `x`, `z`). `me` este locul de plecare al omului: locul postului cât timp cererea e în așteptare sau omul e pe drum (ca să se vadă drumul de la locul lui spre destinație), altfel locul de lucru curent (cel unde a fost trimis, dacă e trimis). `dest` este destinația cererii sau a drumului. `route` este lista punctelor drumului pe alei (`[x, z]` în pătratul 0 la 100), goală dacă `me` sau `dest` lipsește sau sunt același punct.

### 4.7 Evenimentele pe care le trimite acest modul prin ingestie (forma completă și validările în [22 Integrare și ingestie](22-integrare-ingestie.md))

Toate au `v` = 1, `id`, `source`, `ts` (ISO cu decalaj).

| Tip | Producător (`source`) | Câmpuri | Când |
|---|---|---|---|
| `gate_scan` | `porti` | `gate` (id poartă), `dir` (`in` sau `out`), `lane` = 1, `wristband` (șir opac: SHA-256 în hexazecimal al textului `bilet:<barcode>`) | o citire reușită a unui bilet |
| `staff_gate` | `porti` | `gate`, `dir`, `lane` = 1, `badge` (SHA-256 în hexazecimal al textului `acreditare:<id acreditare>`), `badge_type` (staff, artist, partener, presa) | o citire reușită a unei insigne de staff |
| `staff_checkin` | `teren` | `post` (id post), `place` (id loc) | „Sunt la post” |

Id-ul unui eveniment de poartă este deterministic: pentru bilet `porti-bil-<primele 12 caractere din SHA-256 al barcode-ului>-<dir>-<secunda întreagă din epoca Unix>`; pentru insignă `porti-acr-<id acreditare>-<dir>-<secunda întreagă>`. Pentru pontaj: `teren-<id post>-<milisecundele momentului>`. Astfel o lucrare reluată (de exemplu după un conflict de magazie) trimite același eveniment, iar magazia îl ține o singură dată.

### 4.8 O acțiune din coada telefonului (în `localStorage`, cheia `scena.eu.queue.v1:<id post>`)

Valoarea păstrată este un obiect cu `v` = 1 și lista `items`. Fiecare acțiune:

| Câmp | Tip | Sens |
|---|---|---|
| `id` | text | făcut pe telefon (identificator aleator) |
| `kind` | `accept`, `refuse`, `arrive`, `report` | |
| `key` | text | identitatea acțiunii: `answer:<id cerere>` (pentru accept și refuse), `arrive:<id cerere>`, `report:<tip>:<id loc>` (loc gol dacă nu e ales) |
| `vars` | obiect | ce are nevoie scrierea: `id` (cerere); la refuz și `reason`, `text`; la raport `kind`, `placeId`, `severity`, `note` |
| `place` | text | numele locului, pentru linia de pe ecran |
| `detail` | text sau gol | tipul raportului sau motivul refuzului (id) |
| `created_at` | număr | milisecunde |
| `tried_at` | număr sau gol | când o cerere pentru acțiune a plecat prima oară fără să primească răspuns: de atunci poate fi ajuns |
| `sending_at` | număr sau gol | când a început cererea de acum |
| `attempts` | număr | |
| `state` | `waiting`, `sending`, `check`, `failed` | |
| `error` | text sau gol | cuvintele serverului când a zis nu |

### 4.9 Datele demo exacte

**Pornirea datelor de demo (în orice test și în orice demonstrație proaspătă):** nicio persoană, nicio invitație, nicio acreditare, nicio regulă setată, starea „teren” goală (nicio cerere, prezență, raport, anunț sau link). 11 bilete. Acreditările apar doar prin invitații (testele le fac cu invitarea) sau prin aprobarea unei recompense Frontrow (în demonstrație: fanul `f-5`, recompensa „Acces backstage”, făcută la scenariul Frontrow, [26](26-frontrow-nucleu.md)).

**Porțile** (punctele de lucru de tip poartă, în ordinea id-urilor):

| Id | Nume afișat |
|---|---|
| `poarta-1` | Intrarea de nord-vest |
| `poarta-2` | Fast Lane nord-vest |
| `poarta-3` | Intrarea de sud-est |
| `poarta-4` | Fast Lane sud-est |

**Zonele** (în ordinea în care apar în lista „Zona în care intră” și la regulile acreditărilor):

| Nume scurt | Nume afișat |
|---|---|
| `perimetru` | Perimetrul festivalului |
| `sector-1` | Zona Beach, Please! Stage |
| `sector-2` | Zona Nibiru Arena |
| `sector-3` | Centru și Food Corner |
| `sector-4` | Zona Essence și est |
| `food-nord` | Food Corner nord |
| `food-centru` | Food Corner centru |
| `vip-vest` | Zona VIP vest |
| `hype-play` | Hype Play |
| `amusement` | Amusement Park |
| `spital` | Spital de campanie |
| `camping` | Camping |
| `parcare-mare` | Parcare mare |
| `parcare-mica` | Parcare mică |
| `autobuze` | Stația de autocare |
| `drop-off` | Drop-off |
| `heliport` | Heliport |

**Biletele demo** (11; barcode-urile sunt aleatoare la fiecare pornire, numerele `entity_id` sunt fixe; testele le citesc din magazie, nu le scriu de mână):

| `entity_id` | `mapping_name` | Clasa de acces |
|---|---|---|
| 1 până la 6 | `BEACHPLEASE_2027_GA` | general |
| 7 până la 11 | `PROGRAM_TEST_BILET_ZI_0708` | fără verificare de zonă |

**Posturile folosite de teste.**

| Id | Titlu | Titular | Tură | Loc de lucru | Departament | Nivel |
|---|---|---|---|---|---|---|
| `23a.1.1.1` | Artist liaison | (fără, se adaugă oameni de test) | birou | `central` („Comandă”) | al șefului `F23` | execuție |
| `23a.1.2.1` | Runner artist | | birou | `central` | | execuție |
| `23b.1.1.1` | Coordonator acces backstage | | B | `scena-1` („Beach, Please! Stage”) | | execuție |
| `F23` | Manager backstage | | birou | `central` | șef de departament | șef de departament |
| `F2` | Producător executiv | Oana Pătrunjel | birou | `central` | „Producție executivă” (`dep-02`) | șef de departament |
| `F8` | Manager autorizare | Dorian Fulgerean | birou | `central` | `dep-08` | șef de departament |
| `F10` | Manager asigurări | Rareș Omătescu | birou | `central` | `dep-10` | șef de departament |
| `54a.1.1.1` | Operator scanner | | | `poarta-1` | | execuție |
| `54a.1` | Șef poartă | | | `poarta-1` | | șef de echipă |
| `47a.1.1.1` | Steward | Anamaria Zburdalnic | B | `sector-1` („Zona Beach, Please! Stage”) | „Crowd management” (`dep-47`) | execuție |
| `47a.1.1.2` | Steward | Tudor Răsfățatu | C | `sector-1` | `dep-47` | execuție |
| `47a.1.2.1` | Observator flux | Corina Fluturescu | A | `sector-1` | `dep-47` | execuție |
| `47a.2.1.1` | Steward | Maria Vântureanu | B | `sector-2` | `dep-47` | execuție |

Locurile: `central` = „Comandă”, `sector-1` = „Zona Beach, Please! Stage”, `scena-1` = „Beach, Please! Stage”, `bar-6` = „Bar 6”, `punct-info-3` = „Info sud”.

**Zonele pe care le deschide o insignă emisă cu regulile implicite:** `23a.1.1.1` și `F23` (locul „Comandă”, care nu e în nicio zonă): staff `["perimetru"]`, artist `["perimetru","vip-vest"]`. `23b.1.1.1` (la „Beach, Please! Stage”, care e în `sector-1`): staff `["perimetru","sector-1"]`, artist `["perimetru","vip-vest","sector-1"]`.

**Momentele folosite de teste.**

| Nume | Moment (UTC) | Folosit la |
|---|---|---|
| acreditări | `2026-11-27T10:00:00Z` | testele de acreditări (ceasul demo arată 10:00) |
| seara de joi | `2026-07-09T22:14:00Z` | testele „teren”: ziua festivalului joi 9 iulie 2026, 22:14 |
| ora de vârf | `2026-07-09T21:00:00Z` | testele de ingestie la poartă |
| datele de pornire | `2026-11-26T12:00:00Z` | momentul de la care se seamănă datele de demo ale testelor |

**Starea unui post „F2”, la `2026-11-27T10:00Z`** (cum se vede în pagina `/eu` din scenariul de telefon): tura „birou”, `on_duty` adevărat, orele „09:00 până la 18:00”, locul „Comandă”, singurul loc raportabil „Comandă”, departamentul „Producție executivă”. Un raport făcut de pe `F2` apare în coadă ca „Raport: Coadă mare · Comandă”.

**Starea postului `47a.1.1.1`, la `2026-07-09T22:14Z`:** tura B (de tură acum, „15:00 până la 23:00”), ceas „22:14”, locul „Zona Beach, Please! Stage”, departament „Crowd management”, 11 locuri raportabile (lista din 3.4.8), loc implicit `sector-1`.

**Harta participantului** (aceeași pe care o primește `/eu`): `bounds` = (-70, -26, 100, 100); 10 zone (6 ale perimetrului și cele 4 sectoare); 10 locuri (cele 6 scene și cele 4 porți).

### 4.10 Forma înregistrărilor scrise în jurnal

Toate înregistrările au `actor` gol (cu excepția celor marcate), `synthetic` adevărat și momentul scrierii. Jurnalul nu primește niciodată: un nume de om, un cod de acreditare sau de bilet, o notă de raport, un text sau un motiv de refuz.

| Tip | `subject` | Câmpuri `data` | Când |
|---|---|---|---|
| `acreditari.issued` | `person:<person_id>` | `accreditation_id`, `person_id`, `post_id`, `invitation_id`, `type`, `by`; la Frontrow și `source` = `frontrow`, `request_id`, `reward` | la emitere |
| `acreditari.revoked` | `person:<person_id>` | `accreditation_id`, `person_id`, `post_id`, `reason` (`invitation`, `person`, `moved`, `frontrow`), `by` | la retragere (o singură dată pe acreditare) |
| `acreditari.entry`, `acreditari.exit` | `accreditation:<id>` | `accreditation_id`, `gate`, `zone`, `dir` | o citire reușită de insignă |
| `acreditari.refused` | `accreditation:<id>` | `accreditation_id`, `reason`, `gate`, `zone`, `dir` | o citire refuzată, doar când codul a găsit o insignă |
| `bilete.refused` | `ticket:<entity_id>` | `ticket_id`, `reason`, `gate`, `zone`, `dir` | o citire refuzată de bilet (nu pentru cod necunoscut, poartă sau zonă greșite) |
| `acreditari.rules_changed` | `rule:<tip>` | `type`, `zones`, `own_zone`, `hours`, `by`; sau `type`, `reset` = adevărat, `by` | schimbarea sau resetarea unei reguli; `by` = `proprietar` sau `organizator` |
| `acreditari.backfilled` | `acreditari` | `issued`, `skipped`, `by` | o rulare „Emite acreditările lipsă” care a emis cel puțin una |
| `teren.request_answered` (actor: postul) | `cerere:<id>` | `request_id`, `answer` (`primit` sau `refuzat`), `work_point_id`, `work_point_ids` (lista cu destinația), opțional `issue_key` | la răspunsul unui om (niciodată motivul sau textul) |
| `teren.request_arrived` (actor: postul) | `cerere:<id>` | `request_id`, `work_point_id`, `work_point_ids` | „Am ajuns” sau pontaj la destinație |
| `teren.request_missed` (actor: postul) | `cerere:<id>` | `request_id`, `work_point_id`, `work_point_ids` | o tăcere devenită ratare |
| `teren.proposal_sent` (actor: cine a trimis) | `cerere:<id nou>` | `request_id` (cel nou), `after` (cel ratat), `work_point_id`, `work_point_ids` | o propunere trimisă |
| `teren.report_filed` (actor: postul) | `raport:<id>` | `report_id`, `kind`, `label`, `severity`, `work_point_id`, `work_point_ids` | un raport nou |
| `teren.report_confirmed` (actor: postul) | `raport:<id>` | `report_id`, `kind`, `work_point_id`, `work_point_ids` | un raport unit cu unul existent |
| `teren.announced` (actor: postul sau gol) | `anunt:<id>` | `announcement_id`, `title`, `severity`, `target` (numele zonei sau „toți”), `by`, `via`, `decision_id` | un anunț trimis |
| `teren.announcement_duplicate` | `anunt:<id primul>` | `announcement_id`, `title`, `target`, `severity`, `by`, `via`, `seconds`, `label` („Anunț identic refuzat: „{titlu}” plecase acum {s} s.”) | un anunț identic refuzat |
| `teren.link_issued` | `link:<id>` | `link_id`, `post_id`, `by` | un link emis |
| `teren.link_revoked` | `link:<id>` | `link_id`, `post_id`, `by` | un link oprit |

Un anunț mai scrie și o înregistrare în registrul deciziilor ([06](06-structura-decizii.md)) cu titlul „Anunț către participanți: {titlu}” (vezi 5.12).

## 5. Reguli

### 5.1 Reguli numerotate

**Acreditări**

**ACR-01.** **Tipurile de acreditare.** Un organizator poate invita un om cu unul dintre patru tipuri: `staff`, `artist`, `partener`, `presa` (în română „Staff”, „Artist”, „Partener”, „Presă”). Aceleași patru tipuri le primește și evenimentul de poartă `staff_gate` (câmpul `badge_type`); cele două liste trebuie să rămână egale, în aceeași ordine. Un al cincilea tip, `fan`, apare doar pe insignele de demo ale fanilor Frontrow; nimeni nu invită un fan pe un post, nu există regulă pentru el, iar evenimentul de poartă al unui fan nu se trimite.

**ACR-02.** **O acreditare pentru fiecare invitație.** Invitația unui om pe un post face în același moment o acreditare (tipul cerut la invitație, implicit `staff`). Invitația este refuzată (cod `LIMIT_INVITATIONS`) dacă lista are deja 2500 de acreditări. Acreditarea poartă `issued_by` = cine a invitat. Jurnalul primește `acreditari.issued`. Linkul invitației (valabil 24 sau 48 de ore, hotărât la invitație, [12](12-oameni.md)) și valabilitatea acreditării (din regulă, implicit 72 de ore) sunt două termene independente: linkul hotărăște cât timp merge pagina `/eu`, acreditarea hotărăște cât timp deschide ușa.

**ACR-03.** **Codul.** Un cod are forma `ACR-` urmat de trei grupe de câte patru caractere, despărțite prin liniuță (`ACR-7K2M-Q9XD-4WTB`): douăsprezece caractere alese aleator, fiecare din alfabetul de 32 de caractere `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (cifrele și literele majuscule, fără I, L, O, U), din octeți aleatori de la generatorul criptografic al sistemului (fiecare octet modulo 32), adică 60 de biți. Un cod nu se poate ghici. Se compară fără litere mici și fără spații la margini: „ acr-7k2m-q9xd-4wtb ” citește aceeași insignă ca „ACR-7K2M-Q9XD-4WTB”. Codul nu se scrie niciodată în jurnal, în evenimente, în CSV (doar ultimele patru caractere) sau în tabel (doar „...” și ultimele patru).

**ACR-04.** **Valabilitatea.** `valid_from` este momentul emiterii; `valid_until` este `valid_from` plus orele regulii tipului (implicit 72). Pentru o insignă Frontrow orele vin din recompensă (bilet 72, backstage 72, meet and greet 6). Un număr de ore este un număr întreg între 1 și 720.

**ACR-05.** **Zonele la emitere.** Zonele unei insigne noi sunt, în ordine: zonele regulii tipului, apoi, dacă regula cere `own_zone`, zona locului de muncă al postului (cea mai mică zonă, fără perimetru, a cărei conturi conține locul; nimic pentru o poartă, pentru „Comandă” sau pentru un loc care nu e în nicio zonă). Se scot dublurile (rămâne prima apariție) și se păstrează doar zonele care există pe terenul curent. Exemple: 4.9.

**ACR-06.** **Regula unui tip.** Fiecare tip are o regulă: ce zone deschide, dacă se adaugă zona locului de muncă și câte ore ține. Cât organizatorul nu a setat-o, e cea implicită de demo (4.2), iar ecranul o marchează „valori implicite de demo”. Citirea unei reguli nu scrie niciodată nimic. O regulă nouă se aplică doar acreditărilor făcute de acum înainte: cele deja făcute își păstrează zonele și orele. Regulile unui eveniment pregătit sunt ale lui și nu ating demoul (și invers).

**ACR-07.** **Setarea unei reguli.** Doar proprietarul și organizatorul. Verificările, în ordine, cu primul cod găsit: sesiune lipsă sau alt rol: `NOT_ALLOWED`; tip necunoscut: `BAD_TYPE`; orele nu sunt un număr întreg între 1 și 720 (inclusiv 1,5, 0 sau 721): `BAD_HOURS`; zonele se taie de spații, se scot cele goale și dublurile, iar dacă nu rămâne nicio zonă: `NO_ZONES`; o zonă care nu există pe teren: `BAD_ZONE`. Dacă regula nouă e egală cu cea în vigoare (aceleași ore, același `own_zone`, aceleași zone indiferent de ordine), nu se schimbă și nu se scrie nimic (răspuns `same`). Altfel se păstrează regula nouă și se scrie `acreditari.rules_changed` cu cine a setat-o (`proprietar` sau `organizator`).

**ACR-08.** **Revenirea la valorile implicite.** Aceleași persoane ca la ACR-07. Pentru un tip care nu are regulă proprie: nu se schimbă nimic și nu se scrie nimic. Altfel regula proprie se șterge și se scrie `acreditari.rules_changed` cu `reset` adevărat. Un tip necunoscut: `BAD_TYPE`.

**ACR-09.** **Retragerea unei acreditări.** O acreditare se retrage: când invitația ei e oprită (motiv `invitation`), când omul își pierde accesul (`person`), când omul e mutat pe alt post (`moved`: acreditarea de pe postul vechi se retrage, iar o invitație nouă face alta, cu alt cod) și când organizatorul sau proprietarul retrage o insignă Frontrow (`frontrow`). La retragere se pun `revoked_at` și `revoked_by`, se șterge `inside_since` și se scrie `acreditari.revoked` o singură dată; o acreditare deja retrasă nu se retrage a doua oară și nu produce un al doilea eveniment. O acreditare retrasă rămâne în tabel, cu starea „Retrasă”.

**ACR-10.** **Starea în timp.** În ordinea asta: dacă `revoked_at` e pus: `retrasa` (bate orice); altfel, dacă momentul curent e înaintea lui `valid_from`: `inca_nevalabila`; altfel, dacă momentul curent este mai mic decât `valid_until`: `activa`; altfel `expirata` (adică la `valid_until` exact insigna e deja expirată). „Înăuntru” pe ecran înseamnă `inside_since` pus și starea `activa`.

**ACR-11.** **Limita listei.** Lista ține cel mult 2500 de acreditări. O acreditare care nu mai încape nu se face; la „Emite acreditările lipsă” se numără ca „nu au încăput”.

**ACR-12.** **„Emite acreditările lipsă”.** Doar proprietarul și organizatorul (cine nu are raza „toți”: `NOT_ALLOWED`). Caută oamenii care sunt încă pe postul lor, nu au accesul retras și au o invitație neoprită, pe același post, care nu are nicio acreditare; pentru fiecare face câte o acreditare de tip `staff`, după regula tipului din momentul acela, emisă de cine apasă. Rezultatul este perechea (emise, nu au încăput). Nu scrie nimic dacă nu e nimic de emis (nici jurnal). Dacă a emis ceva, scrie `acreditari.backfilled` o singură dată, cu numerele. O a doua rulare nu mai găsește pe nimeni și nu scrie nimic. Panoul apare doar dacă numărul oamenilor fără acreditare e mai mare ca 0.

**ACR-13.** **Insigna Frontrow.** O recompensă Frontrow aprobată face o insignă de demo (tip `fan`) cu aceeași funcție ca insignele de staff: aceeași formă de cod, aceleași stări, aceleași verificări la poartă. Nu are persoană, post sau invitație în Scena; zonele și orele vin din recompensă (bilet: doar `perimetru`, 72 de ore; backstage: `perimetru` și `vip-vest`, 72 de ore; meet and greet: aceleași două zone, 6 ore; merch: nicio insignă). În tabel are eticheta „Frontrow · demo” și numele fanului, o văd doar organizatorul și proprietarul (un șef de departament nu), nu intră în nicio cifră de staff (ACR-15) și se retrage cu „Retrage” (doar organizator și proprietar; `NOT_ALLOWED` altfel). Retragerea unei insigne care nu e Frontrow nu face nimic și răspunde ca refuz (`NOT_ALLOWED`). Cititorul o citește ca pe orice insignă, cu două diferențe: nu se verifică persoana (nu există în lista Oameni) și o citire reușită nu trimite niciun eveniment (ACR-27).

**ACR-14.** **Cine ce vede în tabel.** Organizatorul și proprietarul văd toate insignele (inclusiv Frontrow). Un șef de departament sau un director de direcție vede insignele oamenilor al căror post sau al căror departament e în raza lui (fără Frontrow). Alte posturi nu deschid pagina. O insignă fără persoană găsită în lista Oameni nu se arată.

**ACR-15.** **Ordinea și cifrele tabelului.** Rândurile, cele mai noi emise primele; la același moment, id-ul descrescător, comparat ca text. Cifrele din rândul de sus numără doar insignele care nu sunt Frontrow: „Acreditări” = toate cele vizibile care nu sunt Frontrow; „Active” = cele cu starea `activa`; „Înăuntru” = cele care sunt înăuntru acum (ACR-10); „Retrase sau expirate” = „Acreditări” minus „Active” (deci include și cele „încă nevalabile”). Insignele Frontrow se numără separat pe linia „Acreditări de demo din Frontrow: {n}”.

**ACR-16.** **Exportul CSV.** Fișierul `scena-acreditari.csv` are aceleași rânduri ca pagina pentru aceeași sesiune, în aceeași ordine, cu un rând de antet. Format: UTF-8 cu marcajul de ordine a octeților la început, câmpurile separate prin „;”, rândurile prin salt de linie Windows, un câmp între ghilimele dacă conține separatorul, ghilimele, salt de linie sau spații la margini (regulile comune ale exporturilor din aplicație). Coloanele, în ordine: „Persoană”, „Tip”, „Cod post”, „Post”, „Departament”, „Zone permise”, „Valabilă de la”, „Valabilă până la”, „Stare”, „Înăuntru acum”, „Ultima poartă”, „Sfârșit de cod”, „Emisă la”, „Emisă de”. Valorile: tipul ca „staff”, „artist”, „partener”, „presă”, „fan Frontrow (demo)”; starea ca „activă”, „retrasă”, „expirată”, „încă nevalabilă”; „Înăuntru acum” ca „da” sau „nu”; „Sfârșit de cod” = ultimele patru caractere; zonele cu numele lor, despărțite prin „, ”. Codul întreg nu se află nicăieri în fișier. Ruta este `/consola/export/oameni/acreditari` (5.14).

**ACR-17.** **Eveniment pregătit.** Pe pagina de acreditări, câmpul ascuns „eveniment” al fiecărui formular spune în ce eveniment pregătit s-a desenat pagina (gol pentru demo); acțiunea lucrează pe acel eveniment și niciodată pe cel din cookie. Pentru un eveniment pregătit nu există cititor la poartă (nota „Citirea la poartă nu există încă pentru el.”). Retragerea insignelor Frontrow lucrează mereu pe evenimentul de demo, oricare eveniment arată pagina.

**Poarta**

**ACR-18.** **Ordinea verificărilor la poartă.** Un cod citit la o poartă primește verdictul după această ordine fixă, primul „nu” oprește: (1) poarta există și este un punct de lucru de tip poartă, altfel `BAD_GATE`; (2) zona există, altfel `BAD_ZONE`; (3) codul nu e gol (după curățare, ACR-19), altfel `UNKNOWN_CODE`; (4) codul este un bilet (5.7); (5) codul este o insignă (5.7); (6) altfel `UNKNOWN_CODE`. Poarta și zona se verifică înaintea codului, ca o setare greșită a cititorului să nu fie luată drept un cod rău.

**ACR-19.** **Citirea codului.** Textul codului se curăță ca text simplu al modulului Oameni (caracterele de control devin spații, șirurile de spații se strâng într-unul singur, spațiile de la margini se taie) și are cel mult 80 de caractere. Mai întâi se caută un bilet cu textul așa cum e, apoi cu textul în majuscule; dacă nu e bilet, se caută o insignă (fără litere mici, fără spații la margini). Un bilet este căutat înaintea unei insigne.

**ACR-20.** **Clasa de acces a unui bilet.** Se citește din numele comercial (SKU) al tipului, în majuscule, niciodată dintr-o listă separată: dacă SKU-ul conține un segment `CMP` (la început sau după o liniuță de jos) urmat de liniuță de jos, e fără verificare de zonă (cazarea și camping); dacă are un segment `VIP`, `UVIP` sau `GC` (la început sau după o liniuță de jos), urmat de liniuță de jos, de semnul plus sau de sfârșit, e „premium”; dacă are un segment `GA` sau `GAP` (la început sau după o liniuță de jos), urmat de liniuță de jos sau de sfârșit, e „general”; orice altceva (categoriile unui spectacol cu locuri, upgrade-urile, biletul de test al zilei) e fără verificare de zonă. Verificările se fac în ordinea asta (camping, premium, general). Zonele premium sunt zonele a căror tip este „Zonă VIP” (în demo, `vip-vest`). Un bilet general nu intră într-o zonă premium; orice alt caz e permis. Exemple din teste: general: `BEACHPLEASE_2027_GA`, `BEACHPLEASE_2027_GAP`, `BEACHPLEASE_GA_DAY4_PDV`, `BEACHPLEASE_BP_PARTY_1911_GA_TIER2`; premium: `BEACHPLEASE_2027_VIP`, `BEACHPLEASE_2027_UVIP`, `BEACHPLEASE_2027_UVIP+GC`, `BEACHPLEASE_2027_GC`, `BEACHPLEASE_UVIP_DAY4_PDV`; fără verificare: `BEACHPLEASE_2027_CMP_CAMPING_PLACE`, `BG_ADRIANNOROCEL_1908_CATA`, `TICKET-UPGRADE`, `PROGRAM_TEST_BILET_ZI_0708`, text gol.

**ACR-21.** **Verdictul pentru bilet.** La intrare: dacă clasa de acces nu are voie în zonă, `ZONE_NOT_ALLOWED` (se verifică înaintea lui „deja înăuntru”); dacă biletul are `inside_since` pus, `ALREADY_INSIDE`; altfel permis. La ieșire: dacă biletul nu are `inside_since`, `NOT_INSIDE`; altfel permis. Zona nu se verifică la ieșire (un bilet general care e înăuntru poate ieși „din” zona VIP). După o ieșire reușită, biletul poate intra din nou.

**ACR-22.** **Verdictul pentru insignă.** În ordinea asta, primul „nu” oprește: (1) retrasă: `REVOKED`; (2) persoana nu mai are voie (ACR-23): `REVOKED`; (3) încă nevalabilă: `NOT_YET_VALID`; (4) expirată: `EXPIRED`; (5) la intrare: zona nu e printre zonele insignei: `ZONE_NOT_ALLOWED`, apoi deja înăuntru: `ALREADY_INSIDE`; la ieșire: nu e înăuntru: `NOT_INSIDE`; (6) altfel permis. „Retrasă” are întâietate față de „expirată” și de zonă.

**ACR-23.** **Persoana contează.** O insignă obișnuită (nu Frontrow) nu e citită ca valabilă dacă persoana ei nu mai există în lista Oameni, are accesul retras sau nu mai e pe postul pentru care s-a făcut insigna, chiar dacă lista de acreditări încă o arată. Se refuză cu `REVOKED`. O insignă Frontrow nu are persoană și postul nu se verifică: contează doar propria ei retragere.

**ACR-24.** **Validarea nu scrie.** Calcularea unui verdict este o citire pură: același cod, aceeași poartă, aceeași zonă, același sens și același moment dau mereu același răspuns, iar magazia și jurnalul rămân neatinse (cititorul și paginile care o folosesc o pot chema de câte ori e nevoie).

**ACR-25.** **Ce scrie o citire.** După un verdict: pentru o insignă permisă la intrare, `inside_since` = momentul citirii și `last_gate` = poarta; la ieșire, `inside_since` se șterge și `last_gate` = poarta; se scrie `acreditari.entry` sau `acreditari.exit`. Pentru un bilet permis: `inside_since` (la intrare) sau gol (la ieșire) și `last_gate`. Pentru o insignă refuzată (cod găsit): `acreditari.refused`. Pentru un bilet refuzat: `bilete.refused` cu numărul biletului. Un cod necunoscut, o poartă greșită sau o zonă greșită nu lasă nimic.

**ACR-26.** **Jurnalul spune doar id-uri.** Niciuna din înregistrările de la ACR-25 nu conține numele omului, codul insignei sau al biletului.

**ACR-27.** **Evenimentul de ingestie.** Doar o citire reușită trimite ceva. Un bilet: `gate_scan` cu `wristband` = SHA-256 al textului `bilet:<barcode>`. O insignă de staff: `staff_gate` cu `badge` = SHA-256 al textului `acreditare:<id>` și `badge_type` = tipul. O insignă `fan`: nimic. O citire refuzată: nimic (cifrele publice nu se mișcă). Producătorul este `porti`, `lane` = 1, `ts` = momentul citirii. Evenimentele de staff sunt o serie separată (`staff_in`, `staff_out`): nu intră în „Intrați”, în incintă, în venituri sau în raport, iar cifrele publicului (intrați, plecați, înăuntru) rămân identice după scanări de staff și cresc doar după un bilet. Un eveniment de staff nu poartă niciodată numele omului sau codul insignei.

**ACR-28.** **Ingestia nu merge.** Dacă producătorul `porti` nu există sau magazia de evenimente nu poate primi evenimentul (eroare, refuz, un număr de evenimente acceptate plus duplicate diferit de 1), răspunsul cititorului rămâne valabil (starea înăuntru/afară s-a schimbat deja), iar ecranul spune „Răspunsul rămâne valabil, dar evenimentul nu a ajuns la ingestie.” Nu se reîncearcă în tăcere.

**ACR-29.** **Cine poate citi.** Acțiunea de citire a cititorului acceptă: sensul `in` sau `out` (altceva: răspuns `BAD_INPUT`); codul tăiat la 80 de caractere, poarta și zona tăiate la 64; sesiunea trebuie să poată deschide pagina cititorului în momentul citirii, altfel `NOT_ALLOWED`. După citire se reîmprospătează pagina de acreditări.

**ACR-30.** **Fâșia „Staff acreditat”.** Pentru ziua curentă: „Intrați azi” = suma seriei `staff_in` din ziua curentă, „Plecați” = suma seriei `staff_out`, „Înăuntru acum” = `max(0, intrați minus plecați)`, „Acreditări active” = acreditările care nu sunt Frontrow și au starea `activa`. Dacă evenimentele nu pot fi citite, fâșia întreagă este „necunoscută” (nu se desenează zerouri). Citirea unei baze de date poate fi partajată cel mult o dată pe secundă între ecrane; magazia în memorie se citește de fiecare dată. Textele fâșiei: „Staff acreditat”, „Intrați azi”, „Înăuntru acum”, „Acreditări active” și nota „Separat de public: nu intră în Intrați, în incintă, în venituri sau în raport. Date de test.” (EN: „Accredited staff”, „Entered today”, „Inside now”, „Active accreditations”, „Kept apart from the public: not counted in Entered, in the grounds, in revenue or in the report. Test data.”). Desenul fâșiei este în [08 Event Control](08-event-control.md).

**ACR-31.** **Starea ecranului cititorului.** Vezi 3.2: lista ultimelor citiri ține 8; după fiecare răspuns primit codul se golește și focusul revine în câmp; Enter trimite doar cu cod nevid; butonul e dezactivat cât se trimite sau cât codul e gol.

**Postul meu, pe teren**

**ACR-32.** **Cine intră pe `/eu`.** Doar o sesiune de post, pentru postul din sesiune. Postul, locul și sesiunea nu vin niciodată dintr-un argument al cererii: orice id de cerere, sarcină sau fir al altui post nu găsește nimic. O sesiune venită printr-un link se oprește când linkul e revocat, a expirat (momentul se judecă după ceasul serverului primit de funcție, nu după ceasul mașinii) sau lipsește din listă; o sesiune fără link (cod de post vechi) nu e legată de lista de linkuri și rămâne valabilă. Un link cu un id care nu a fost emis niciodată nu deschide nimic. Orice alt rol primește un refuz la operațiile `/eu`.

**ACR-33.** **Citirea paginii nu scrie.** Vederea postului este o citire pură; pagina o cere la încărcare și apoi la fiecare 3 secunde cât fila e vizibilă. Nu cunoaște alt post și nu scrie nimic în magazie.

**ACR-34.** **Bătaia de inimă.** Pagina trimite o bătaie imediat ce se deschide și apoi la fiecare 30 de secunde, doar cât fila e vizibilă (și la fiecare revenire a filei în prim-plan). Serverul scrie bătaia doar când postul nu era activ (nicio bătaie sau una mai veche de 150 de secunde) sau când bătaia păstrată are cel puțin 90 de secunde; orice apel înainte de asta nu schimbă nimic și răspunde că n-a scris. Un post este „activ” (`live`) dacă bătaia păstrată are cel mult 150 de secunde (o bătaie din viitor mai mult de 30 de secunde nu e crezută; una mai nouă de atât e acceptată). La o scriere se scot și marcajele posturilor care n-au dat semn de 10 minute (nici bătaie, nici pontaj) și, dacă bătaia a scris, se pune `last_seen_at` pe linkul sesiunii. Din 40 de bătăi la 30 de secunde, serverul scrie de 14 ori (în trei, una), iar postul rămâne activ tot timpul. După o tăcere mai lungă de 150 de secunde, prima bătaie scrie imediat.

**ACR-35.** **Cerere reală sau simulată.** O cerere către un om care are `/eu` deschis (activ) în clipa cererii e `real`: așteaptă răspunsul lui o fereastră de 60 de secunde (variabila `SCENA_DISPATCH_TIMEOUT_SECONDS` o poate seta între 5 și 300 de secunde, întregi; orice altă valoare lasă 60). Orice altă cerere e `simulat`: primește singură răspunsul „primit” după 2 până la 4 secunde (întârzierea este aceeași pentru același post: 2 plus, împărțit la 10, întregul cel mai apropiat de 20 × u, unde u este numărul dintre 0 și 1 dat de funcția de amestec a simulării pentru id-ul postului cu seed-ul 77, descrisă în [10 QM](10-qm.md), secțiunea 4.8, punctul 2g) și pornește deplasarea din acel moment. Deplasarea unei cereri reale începe la „Am primit, plec”.

**ACR-36.** **Ciclul de viață al unei cereri.** Starea se calculează la momentul citirii, în ordinea asta: fără răspuns: „fără răspuns” dacă `expires_at` a trecut, altfel „cerut”; cu răspuns „refuzat”: „fără răspuns” dacă motivul e `fara_raspuns`, altfel „refuzat”; cu răspuns „primit”: înaintea momentului răspunsului „cerut”; după `answer.at` plus `minutes` minute „încheiat”; dacă `arrived_at` e pus și trecut „ajuns”; în primele 4 secunde de la răspuns „primit”; apoi, cât omul încă merge (timpul de mers dintre cele două locuri, `6 + 0,5 × distanța dreaptă în unități ale aranjamentului` secunde, [10 QM](10-qm.md) secțiunea 4.8, 2f), „pe drum”; după aceea „ajuns”. Un rând „încheiat” dispare din lista organizatorului după 15 minute de la creare. Cererile mai vechi de `minutes` plus 2 ore se scot la fiecare cerere nouă, iar lista ține cel mult 120. Un post cu o cerere în starea „cerut”, „primit” sau „pe drum” nu e liber pentru alta.

**ACR-37.** **Răspunsul unui om.** Doar postul căruia i s-a făcut cererea, doar o dată, doar cât e „cerută”. Verificările, în ordine: cerere găsită și a postului (altfel `NOT_FOUND` „Cererea nu există.”); cerere reală (altfel `SIMULATED` „Cererea aceasta primește răspuns simulat.”); fără răspuns anterior (altfel `ALREADY_ANSWERED` „Ai răspuns deja.”); încă în fereastră (altfel `EXPIRED` „Cererea a expirat fără răspuns.”). La „primit”: se înregistrează răspunsul și pornește deplasarea (figura omului pleacă pe hartă). La „refuzat”: motivul trebuie să fie unul din cele cinci (altfel `BAD_REASON` „Alege un motiv din listă.”); textul liber se curăță ca text simplu și se taie la 140 de caractere; se înregistrează răspunsul și se verifică escaladarea (ACR-40). Jurnalul spune doar că omul a răspuns „primit” sau „refuzat”, niciodată motivul sau textul. Operația GraphQL primește `answer` egal cu „primit” sau „refuzat”; orice altceva: `BAD_ANSWER` „Răspunsul poate fi „primit” sau „refuzat”.”

**ACR-38.** **„Am ajuns”.** Doar pentru cererea pe care postul merge acum (starea „primit” sau „pe drum”). Fără cerere: `NOT_FOUND` „Nu ai nicio cerere pe drum.”; cu cerere dar nu pe drum: `NOT_WALKING` „Ai ajuns deja.” (dacă e deja „ajuns”) sau „Cererea nu e pe drum.”. Se pune `arrived_at`, figura de pe hartă ajunge la loc imediat (nu peste câteva secunde) și se scrie `teren.request_arrived`. Pontajul făcut la locul destinației are același efect.

**ACR-39.** **„Sunt la post”.** Locul este locul unde a fost trimis postul (dacă e pe o trimitere) sau locul lui; fără loc cunoscut: `NO_PLACE` „Nu știm încă locul tău de lucru, deci nu poți da „Sunt la post”.”; a doua apăsare în mai puțin de un minut: `TOO_SOON` „Ai dat deja „Sunt la post” acum un minut.”. Pontajul trimite un eveniment `staff_checkin` prin ingestie, prin același drum ca orice producător, în numele postului, cu cheia serverului din variabila `SCENA_TEREN_KEY` (în afara producției, în lipsa ei se folosește cheia de dezvoltare a producătorului `teren`; în producție, în lipsa ei: `NOT_CONFIGURED` „Pontajul nu este configurat (SCENA_TEREN_KEY lipsește).”). Dacă ingestia răspunde cu eroare sau nu răspunde: `INGEST` „Pontajul nu a putut fi trimis. Încearcă din nou.”; dacă nu acceptă niciun eveniment: `REJECTED` „Pontajul a fost respins.”. La succes: se notează momentul pontajului (rămâne vizibil 12 ore) și, dacă locul este destinația cererii pe care merge postul, se socotește „ajuns” (ACR-38). Răspunsul spune numele locului. Pontajul nu se pune în coada de pe telefon.

**ACR-40.** **Ratarea, propunerea, escaladarea.** O cerere refuzată sau rămasă fără răspuns este o ratare. O tăcere devine ratare doar când ecranul o vede și o anunță (5.9): se scrie `teren.request_missed`, răspunsul devine refuz cu motivul `fara_raspuns`, apoi se verifică escaladarea; citirile periodice nu scriu. A doua ratare a aceluiași șir (`chain_id`) anunță o dată pe șeful departamentului omului (primul post `sef_departament` din departament): mesaj de la postul care a cerut (sau de la biroul Event Control) cu textul „Două cereri de trimitere la {loc} au rămas fără om ({titulari}: refuz sau fără răspuns). Te rog să preiei tu.”, iar toate cererile șirului se marchează `escalated`. **Propunerea** pentru o ratare fără înlocuitor: cel mai apropiat om liber din același departament, din oamenii aflați acum pe teren, fără cei deja întrebați în șir sau pentru același loc în ultimele 30 de minute, fără cei cu o cerere deschisă, fără cei care se mișcă acum pe hartă și fără cei propuși deja pentru altă ratare deschisă; ordinea: întâi posturile de execuție, apoi după distanța pe alei, apoi după id (comparat ca text cu numere). Propunerile pentru mai multe ratări deschise se calculează în ordinea creării cererilor, fiecare luând cel mai apropiat om pe care nu l-a luat o propunere dinaintea ei, deci doi nu primesc același om. Propunerea nu pleacă singură: o trimite cineva cu „Trimite-l pe el” (`NEAUTORIZAT` „Nu ești autentificat.” fără sesiune; `NOT_FOUND` „Cererea nu există.”; `NEAUTORIZAT` „Cererea aceasta nu ține de partea ta.” dacă cererea nu e a razei; `NO_PROPOSAL` „Nu mai e nimeni liber de propus.”). Cererea nouă are același `chain_id` și aceleași minute; cea veche primește `replaced_by` și se scrie `teren.proposal_sent`.

**ACR-41.** **Rechemarea.** La cererea Event Control, oamenii numiți se întorc la postul lor: șederea fiecăruia încetează în clipa aceea (pe hartă merg înapoi pe alei), iar cererea pe care erau trimiși se încheie. O trimitere care ține și alți oameni se desparte, rămânând pe loc doar ceilalți. Un om trimis dar încă fără răspuns sau care încă nu merge e doar retras (cererea primește răspunsul „primit” cu 0 minute). Rezultatul: lista oamenilor care erau cu adevărat plecați; ceilalți nu se ating. A doua rulare nu găsește pe nimeni.

**ACR-42.** **Rapoartele.** Verificările unui raport, în ordine: postul există (altfel `NEAUTORIZAT` „Nu ești legat de un post.”); tipul (unul din cele patru, altfel `BAD_KIND` „Alege unul dintre cele patru tipuri.”); locul (implicit locul postului; trebuie să fie locul postului sau al unui post din același departament, altfel `NEAUTORIZAT` „Poți raporta doar de la locurile departamentului tău.”), nota de cel mult 280 de caractere text simplu (altfel `NOTE_TOO_LONG` „Nota are cel mult 280 de caractere.”) și gravitatea 1, 2 sau 3 (altfel `BAD_SEVERITY` „Alege gravitatea: mică, medie sau mare.”); „Am nevoie de ajutor” are mereu gravitatea 3, oricât s-ar trimite. Un post nu poate trimite mai mult de 5 rapoarte (numărând și confirmările lui) în 10 minute (`RATE_LIMITED` „Ai trimis prea multe rapoarte într-un timp scurt. Așteaptă câteva minute.”). Același tip la același loc în mai puțin de 5 minute de la ultima apariție nu e o problemă nouă: se unește cu primul, `last_at` se reînnoiește, gravitatea devine maximul dintre cele două, iar dacă cel care raportează e alt post decât primul sau decât un confirmator anterior, `confirmations` crește cu 1 și postul se adaugă la `confirmed_by`; se scrie `teren.report_confirmed`. Altfel se face un raport nou (`teren.report_filed`). „Am nevoie de ajutor” trimite în plus un mesaj (textul „{titlu post}, {titular}, cere ajutor la {loc}. Mergi acolo sau trimite pe cineva.”) șefului departamentului și biroului Event Control, fără postul care a cerut.

**ACR-43.** **Raportul devine problemă.** Un raport e o problemă observată de postul lui, cu lanțul obișnuit de decizie ([08](08-event-control.md)), cât timp: (a) nu e mai vechi de 45 de minute de la ultima reînnoire și nu e din viitor; (b) nu a fost tratat acum mai mult de 10 minute (dacă cineva a acționat asupra problemei după raport, mai ține 10 minute). Mai multe rapoarte de același tip la același loc sunt o singură problemă: gravitatea cea mai mare, momentul primului, nota primului, confirmările însumate; eticheta este „{eticheta tipului} la {loc}” urmată, când sunt confirmări, de „ (+{n} confirmare)” sau „ (+{n} confirmări)”. Tipul problemei este `raport_<tip>`. Nota rămâne date (se afișează cu caractere scăpate), nu instrucțiune.

**ACR-44.** **Ce arată pagina.** Tura și orele: A 07:00 până la 15:00, B 15:00 până la 23:00, C 23:00 până la 07:00, birou 09:00 până la 18:00; `on_duty` se judecă după ora (UTC) a ceasului demo. Sarcinile: cele ale postului (proprietarul sarcinii este exact „{titlu post}, {titular}”), nefăcute, cel mult 12. Predările: cele trimise sau primite de post, cel mult 8. Locurile raportabile: locul postului și locurile posturilor din același departament, care există. Nu se arată alți oameni.

**ACR-45.** **Evacuarea.** Când e o evacuare în vigoare, pagina arată bannerul și cardul de instrucțiune al postului (titlul, textul). `minutes` este de la începutul evacuării, înmulțit cu viteza simulată a evacuării, rotunjit în jos, minim 0.

**ACR-46.** **Coada de pe telefon.** Fiecare acțiune care nu a ajuns la server stă în coadă, pe `localStorage`, sub cheia postului; dacă telefonul refuză spațiul, coada trăiește în memorie cât timp pagina e deschisă. Acțiunea se scrie în coadă înainte să se trimită orice. Coada ține cel mult 12 acțiuni; a 13-a nu intră (mesajul „Sunt deja prea multe netrimise. Așteaptă semnalul sau anulează una.”). Aceeași acțiune de două ori nu intră: același răspuns la aceeași cerere (accept sau refuz), aceeași sosire, același raport (același tip, același loc) înseamnă una singură. Se trimite în ordine, una câte una, de o singură filă (o fereastră care găsește altă filă trimițând o lasă pe aceea). O acțiune iese din coadă doar la răspunsul serverului, niciodată înainte; o acțiune în așteptare poate fi anulată, una a cărei cerere e pe drum nu. Coada citită din depozit nu e crezută oarbă: tot ce nu e o coadă din versiunea 1 se citește ca goală, un rând cu o stare necunoscută, cu cheie care nu corespunde conținutului, duplicat sau cu valori de alt tip se aruncă, se păstrează cel mult 12. Fiecare post are coada lui.

**ACR-47.** **Retrimiterea.** O acțiune care a plecat dar al cărei răspuns nu a sosit „poate să fi ajuns” (`tried_at`). Un răspuns la cerere sau o sosire se poate retrimite oricând, în orice moment (serverul le ia o singură dată și spune „deja”): dacă serverul răspunde „Ai răspuns deja.” (`ALREADY_ANSWERED`) la un răspuns care poate să fi ajuns, sau „NOT_WALKING” la o sosire care poate să fi ajuns când citirea paginii spune că postul e „ajuns”, acțiunea e socotită livrată („Serverul avea deja un răspuns”). Același cod la prima încercare e o refuzare obișnuită. Un raport care poate să fi ajuns se retrimite singur doar în primele 4 minute de la prima încercare care ar fi putut ajunge (cu un minut mai puțin decât fereastra de 5 minute în care serverul unește o repetare cu primul); după asta intră în starea „check” și un om hotărăște („Trimite din nou” poate duce la un raport dublu, „Renunță”). Un raport care sigur n-a plecat (telefonul știa că e offline) se trimite oricând revine semnalul. La o pagină redeschisă, o acțiune care era „se trimite” devine „în așteptare” cu `tried_at` pus (și un raport trece la „check” dacă a trecut fereastra). Un refuz al serverului rămâne în listă cu cuvintele lui până îl scoate omul și nu se retrimite niciodată. O retrimitere pe care serverul a unit-o cu prima sosire e un singur raport.

**ACR-48.** **Conexiunea.** Starea etichetei se calculează din patru fapte: când a pornit pagina, ultima citire reușită, dacă ultima citire a eșuat, dacă fila e ascunsă. Ordinea: fila ascunsă: „paused”; fila tocmai revenită și nicio citire reușită de atunci, în primele 5 secunde: „refreshing”; datele mai vechi de 15 secunde: „stale”; ultima citire eșuată: „reconnecting”; nicio citire reușită încă: „connecting”; altfel „fresh” cu secundele de la ultima citire. Vârsta datelor se spune în secunde până la 120 și în minute (rotunjite în jos) de la 120. Starea se reîmprospătează în fiecare secundă. O filă ascunsă nu e o eroare: nu întreabă nimic și revenirea nu trece prin „stale” sau „reconnecting”. Când o citire reușește, coada se încearcă imediat.

**ACR-49.** **Confidențialitate pe teren.** Nota unui raport, textul unui refuz și motivul lui nu se scriu niciodată în jurnal sau în loguri; se păstrează doar ca date, văzute de cine vede cererea sau raportul. Nicio locație a dispozitivului nu se citește. O notă cu etichete sau caractere speciale se păstrează ca text și se afișează scăpată.

**ACR-50.** **Linkurile de post.** Un link se emite pentru un post care există, cu o expirare de cel puțin un minut în viitor (altfel `BAD_EXPIRY` „Expirarea trebuie să fie peste cel puțin un minut.”) și de cel mult 48 de ore (altfel `BAD_EXPIRY` „Un link ține cel mult 48 de ore.”); un post inexistent: `POST_NOT_FOUND` „Postul nu există.”. Expirarea implicită (dacă nu e dată) este sfârșitul turei postului: următorul 15:00 (A), 23:00 (B), 07:00 (C) sau 18:00 (birou), la cel puțin 30 de minute distanță și cel mult 14 ore de acum. Lista ține cel mult 200 de linkuri (1000 pe un eveniment pregătit); linkurile expirate de peste o zi ies din listă la o emitere nouă. Garda împotriva pierderii unui link viu este la invitație: o invitație care ar depăși limita, numărând linkurile încă valabile, este refuzată cu `TOO_MANY_LINKS` ([12](12-oameni.md)). Un link se revocă (`NOT_FOUND` „Linkul nu există.” dacă lipsește); revocarea se scrie o dată în lista de oprite. Emiterea și revocarea sunt permise proprietarului și organizatorului pentru orice post, și unui șef de departament sau director pentru posturile departamentelor lui (alt post: nimic). Linkurile se scriu în jurnal (`teren.link_issued`, `teren.link_revoked`) cu cine le-a făcut. Lista de linkuri o văd aceleași persoane: întâi cele active (neoprite și neexpirate), apoi după momentul emiterii descrescător.

**ACR-51.** **Anunțurile către participanți.** Le trimit doar proprietarul și organizatorul (sau QM, la cererea vocală a organizatorului, cu propriile lui porți). Titlul are 1 până la 60 de caractere (altfel `BAD_TITLE` „Titlul are între 1 și 60 de caractere.”), textul 1 până la 240 (`BAD_TEXT` „Textul are între 1 și 240 de caractere.”), gravitatea una din „info”, „atentie”, „urgent” (`BAD_SEVERITY` „Gravitatea poate fi informare, atenție sau urgent.”), valabilitatea 15, 30 sau 60 de minute (`BAD_VALIDITY` „Valabilitatea poate fi de 15, 30 sau 60 de minute.”), ținta „toți” sau o zonă a hărții sau o scenă (al cărei sector devine ținta; `BAD_TARGET` „Zona aleasă nu există.”). Un anunț valid este scris ca decizie în registru („Anunț către participanți: {titlu}”, cerut de cine l-a trimis, cu „, dat vocal, prin QM” dacă a venit prin QM) și se scrie `teren.announced` (5.12). Trăiește de la trimitere până la `valid_until`.

**ACR-52.** **Anunț duplicat.** Același titlu, același text (fără diferențe de spații sau de litere mari și mici), aceeași țintă și aceeași gravitate, trimis din nou în mai puțin de 60 de secunde de la primul, este refuzat cu `DUPLICATE` („Același anunț a plecat acum {s} s către aceiași participanți și e încă pe paginile lor. Nu l-am trimis a doua oară.”, cu s = secundele scurse, minim 1, rotunjite) și lasă doar `teren.announcement_duplicate`. Un cuvânt schimbat, altă zonă sau altă gravitate înseamnă anunț nou, care pleacă imediat.

**ACR-53.** **Anunțurile pe pagina participantului.** Un anunț valid e în „lista” fiecărui participant. E și în „banner” dacă e pentru toți sau dacă ținta lui e o zonă în care participantul se află acum (se știe doar cu locația pornită, din poziția lui calculată). Fără locație, un anunț de zonă e doar în listă. Ordinea: gravitatea descrescător (urgent, atenție, informare), apoi `valid_until` descrescător. Un anunț numărat „arătat” doar dacă e valabil; numărul crește cu 1 și nu depășește 100000. Organizatorul vede doar numărul de sesiuni, niciodată cine.

**ACR-54.** **Pagina evenimentului pregătit.** Arată evenimentul și postul omului din linkul de invitație al unui eveniment pregătit. Linkul unui eveniment pregătit duce, la intrare, direct la `/eu/eveniment`, nu la `/eu` ([01](01-poarta-roluri-qr.md)). Nu citește nimic din evenimentul de demo. Linkul oprit sau expirat: cardul „Linkul nu mai deschide nimic”.

**ACR-55.** **Acreditarea mea.** Pagina arată insigna invitației al cărei link a deschis sesiunea (nu a unui alt om); fără link de invitație nu există insignă. Numele este cel al omului din lista Oameni (sau al titularului din organigramă). Starea „retrasă” se vede (nu codul „ca valid”). Codul QR conține exact codul.

**ACR-56.** **Texte.** Toate textele de mai sus există în română și engleză; niciun text nu conține linie lungă de pauză; diacriticele sunt cu virgulă (ș, ț). Textele care vin din domeniu (nume, titluri, zone) nu se traduc.

**ACR-57.** **Telefon.** Pe un telefon de 390 px lățime, `/eu`, `/eu/acreditare` și `/eu/eveniment` nu au derulare pe orizontală; toate țintele apăsabile din `/eu` au cel puțin 44 px înălțime; codul QR al insignei are peste 150 px lățime.

### 5.2 Emiterea unei acreditări, pas cu pas

Se petrece în interiorul invitației unui om pe un post ([12 Oameni](12-oameni.md) descrie restul invitației). Intrări: persoana, postul, invitația, tipul (implicit `staff`), cine invită (`by`), momentul.

1. Dacă lista are deja 2500 de acreditări, invitația întreagă e refuzată (`LIMIT_INVITATIONS`); nu se face nimic.
2. Se ia regula tipului (4.2) așa cum e în acest moment: cea setată de organizator sau cea implicită.
3. Se alege id-ul din contorul „oameni” (`acr-<nnnn>`) și codul (ACR-03).
4. Se calculează zonele (ACR-05) și valabilitatea (ACR-04): `valid_from` = momentul invitației; `valid_until` = plus orele regulii.
5. Se completează restul: `issued_by` = `by`, `issued_at` = momentul, `revoked_at`, `revoked_by`, `inside_since`, `last_gate` goale.
6. Se scrie în jurnal `acreditari.issued` (4.10), fără cod și fără nume.
7. Acreditarea se adaugă la lista „oameni”, în aceeași scriere cu invitația.

Insigna Frontrow urmează aceiași pași, cu zonele și orele recompensei și cu tipul `fan` (ACR-13).

### 5.3 „Salvează regula” și „Revino la valorile implicite” (acțiuni de formular)

Ambele sunt formulare care trimit către server și se întorc pe `/consola/acreditari` cu un rezultat în adresă (`?ok=<cod>` pentru succes, `?e=<cod>` pentru refuz). Nu există alt răspuns.

**Salvează regula.** Câmpuri: `eveniment` (cel mult 20 de caractere; gol = demo), `tip` (cel mult 40), `zona` (câmp repetat, câte unul pentru fiecare zonă bifată, fiecare tăiat la 64), `locul` (valoarea „on” când caseta e bifată, altfel lipsește), `ore` (cel mult 6 caractere, citit ca număr: gol sau nenumeric devine un număr care nu e întreg între 1 și 720, deci `BAD_HOURS`). Pași în ordine: (1) tipul trebuie să fie unul din cele patru, altfel redirecționare cu `?e=BAD_TYPE`; (2) sesiunea trebuie să fie proprietar sau organizator și evenimentul numit trebuie să fie unul pe care are voie să-l lucreze (demo sau pregătit), altfel `?e=NOT_ALLOWED`; (3) se aplică ACR-07; (4) rezultatul: `?ok=rule` dacă regula s-a schimbat, `?ok=same` dacă era deja așa, `?e=<cod>` pentru un refuz (`BAD_HOURS`, `NO_ZONES`, `BAD_ZONE`).

**Revino la valorile implicite.** Câmpuri: `eveniment`, `tip`. Pași: (1) tip valid, altfel `?e=BAD_TYPE`; (2) proprietar sau organizator, altfel `?e=NOT_ALLOWED`; (3) ACR-08; (4) `?ok=reset` dacă a șters o regulă proprie, `?ok=same` dacă nu era niciuna.

Pagina deschide secțiunea „Regulile acreditărilor” după orice rezultat de acest fel, ca omul să vadă ce s-a întâmplat acolo.

### 5.4 „Emite acreditările lipsă”

Formular cu câmpul `eveniment`. Pași: (1) proprietar sau organizator, altfel `?e=NOT_ALLOWED`; (2) se aplică ACR-12; (3) întoarcere cu `?ok=issued:<emise>:<nu au încăput>`. O rulare fără nimic de emis întoarce `?ok=issued:0:0` (pagina arată „Acreditări emise: 0.”).

### 5.5 „Retrage” la o insignă Frontrow

Formular cu câmpul `acreditare` (id, cel mult 20 de caractere). Pași: (1) doar proprietar sau organizator, altfel `?e=NOT_ALLOWED`; (2) pe evenimentul de demo, acreditarea trebuie să existe și să fie Frontrow (altfel `?e=NOT_ALLOWED`); (3) dacă nu e deja retrasă, se retrage (ACR-09, motiv `frontrow`, `by` = `proprietar` sau `organizator`); o insignă deja retrasă rămâne cum e și răspunsul tot „retrasă”; (4) se reîmprospătează și paginile Frontrow ale fanilor; (5) întoarcere cu `?ok=frontrow-revoked`. De acum poarta refuză codul cu `REVOKED`, iar panoul fanului spune că e retrasă ([26](26-frontrow-nucleu.md)).

### 5.6 O citire la poartă, cap-coadă

1. Omul scrie codul, alege poarta, zona și sensul și apasă „Validează” (sau Enter cu cod nevid).
2. Pagina trimite către server un obiect cu `code`, `gate`, `zone`, `dir`. Serverul: (a) sensul trebuie să fie `in` sau `out`, altfel răspunde `BAD_INPUT`; (b) taie codul la 80 și poarta și zona la 64 de caractere; (c) sesiunea trebuie să poată deschide pagina „poartă”, altfel `NOT_ALLOWED`.
3. Se calculează verdictul (5.7). Se aplică (ACR-25). Dacă verdictul e permis și nu e insignă Frontrow, se trimite evenimentul (ACR-27) prin ingestie ca producătorul `porti`; răspunsul ingestiei spune dacă a ajuns (un eveniment acceptat sau recunoscut ca duplicat înseamnă „a ajuns”; orice altceva sau o excepție înseamnă „nu a ajuns”).
4. Serverul întoarce un rezultat cu câmpurile: `allowed` (da/nu), `kind` (`ticket`, `staff`, `unknown`), `reason` (codul refuzului sau gol), `type` (tipul insignei; gol pentru bilet permis și pentru cod necunoscut), `source` (`frontrow` pentru o insignă Frontrow citită ca insignă, altfel gol), `dir`, `gate` (numele de afișare al porții, sau id-ul dacă poarta nu există), `zone` (numele zonei, sau textul primit dacă zona nu există), `person` (`name` și `post`, doar pentru verdictele de tip `staff`, adică insigne găsite: pentru Frontrow numele fanului și postul „Frontrow (demo)”; gol dacă omul nu mai e în lista Oameni), `sent` (da/nu/gol: gol dacă n-a plecat niciun eveniment), `at` (momentul).
5. Pagina desenează cardul și lista (3.2). Se reîmprospătează pagina de acreditări (cifra „Înăuntru” se schimbă).

### 5.7 Algoritmul verdictului la poartă (pur, fără scrieri)

Intrare: cod, poartă, zonă, sens, moment. Ieșire: un verdict cu `ok`, tipul (`ticket`, `staff`, `unknown`), motivul, id-ul insignei (dacă e cazul), tipul insignei, numărul biletului (dacă e cazul), poarta, zona, sensul.

1. Curăță codul (ACR-19).
2. Dacă poarta nu există sau nu e de tip poartă: refuz `BAD_GATE`, tip `unknown`.
3. Dacă zona nu e o zonă a terenului: refuz `BAD_ZONE`, tip `unknown`.
4. Dacă codul e gol: refuz `UNKNOWN_CODE`, tip `unknown`.
5. Caută un bilet cu acest cod (așa cum e, apoi în majuscule). Dacă există:
   - sens `in`: dacă clasa de acces a biletului nu are voie în zonă (ACR-20): refuz `ZONE_NOT_ALLOWED` (tip `ticket`, cu numărul biletului); altfel, dacă biletul e deja înăuntru: refuz `ALREADY_INSIDE` (tip `ticket`);
   - sens `out`: dacă biletul nu e înăuntru: refuz `NOT_INSIDE` (tip `ticket`);
   - altfel: permis, tip `ticket`, cu codul de bare, poarta, zona, sensul.
6. Altfel caută o insignă cu acest cod. Dacă nu există: refuz `UNKNOWN_CODE`, tip `unknown`.
7. Calculează starea insignei (ACR-10). Dacă e `retrasa`: refuz `REVOKED` (tip `staff`, cu id-ul și tipul insignei).
8. Dacă insigna nu e Frontrow și persoana ei lipsește, are accesul retras sau nu mai e pe postul insignei: refuz `REVOKED`.
9. Dacă starea e `inca_nevalabila`: refuz `NOT_YET_VALID`. Dacă e `expirata`: refuz `EXPIRED`.
10. Sens `in`: dacă zona nu e printre zonele insignei: refuz `ZONE_NOT_ALLOWED`; altfel, dacă e deja înăuntru: refuz `ALREADY_INSIDE`. Sens `out`: dacă nu e înăuntru: refuz `NOT_INSIDE`.
11. Altfel: permis, tip `staff`, cu id-ul insignei, tipul ei, postul, poarta, zona, sensul.

Exemple (cu datele din 4.9 și tabelul de emitere implicită): un staff pe `23a.1.1.1` citit la `poarta-1` în `perimetru`, intrare: permis „Staff”; același cod în `vip-vest`: `ZONE_NOT_ALLOWED`; după retragerea omului, oricare dintre citiri: `REVOKED` (și la momentul în care ar fi fost expirat, tot `REVOKED`); la `valid_until` exact: `EXPIRED`; cu un minut înainte de `valid_from`: `NOT_YET_VALID`; ieșire fără intrare: `NOT_INSIDE`; intrare, apoi iar intrare: `ALREADY_INSIDE`; intrare, ieșire, intrare: permis a treia oară.

### 5.8 Operațiile paginii `/eu` (interfața dintre telefon și server)

Telefonul vorbește cu serverul prin ruta `POST /api/graphql` (corpul: o interogare și variabile; răspunsul: un obiect cu `data`). Fiecare scriere întoarce un obiect `{ ok, data, user_errors }`, unde `user_errors` e o listă de perechi (`code`, `message`). Un rol care nu are voie primește `NEAUTORIZAT` „Rolul tău nu are voie să facă asta.”. Operațiile pe care le poate chema o sesiune de post sunt cele de mai jos (celelalte roluri primesc refuz la cele de scriere ale lui `/eu`).

| Operație | Cine | Intrări | Ce face | Răspuns |
|---|---|---|---|---|
| `scena_eu` (citire) | sesiune de post cu link valid | niciuna | întoarce vederea postului (4.6); pentru orice altceva, gol | vederea sau gol |
| `scena_euHeartbeat` | idem | niciuna | ACR-34 | `ok` și `data.wrote` (adevărat dacă a scris) |
| `scena_euAnswer` | idem | `id` (cerere), `answer` (`primit` sau `refuzat`), `reason`, `text` | ACR-37 | cererea actualizată sau coduri `NOT_FOUND`, `SIMULATED`, `ALREADY_ANSWERED`, `EXPIRED`, `BAD_REASON`, `BAD_ANSWER` |
| `scena_euArrive` | idem | niciuna | ACR-38 pe cererea pe care merge postul | cererea sau `NOT_FOUND`, `NOT_WALKING` |
| `scena_euReport` | idem | `kind`, `placeId` (gol = locul postului), `severity` (număr), `note` | ACR-42 | `data.merged` (adevărat dacă s-a unit cu un raport existent) și `data.id`, sau coduri `NEAUTORIZAT`, `BAD_KIND`, `NOTE_TOO_LONG`, `BAD_SEVERITY`, `RATE_LIMITED` |
| `scena_dispatchProposal` | sesiune care vede cererea (organizator, proprietar, post cu raza) | `requestId` | ACR-40, propunerea | cererea nouă sau coduri |
| `scena_settleDispatch` | orice sesiune cu raza unui post sau a tuturor | niciuna | așază cererile rămase fără răspuns (5.9) | `data.settled` (câte a așezat) |
| `scena_sendAnnouncement` | proprietar, organizator | `title`, `text`, `target`, `severity`, `minutes` | ACR-51 și ACR-52 | anunțul sau coduri |
| `scena_announcementRows` (citire) | proprietar, organizator | niciuna | lista anunțurilor (cele mai noi primele, cu `active`, `target_label`) și țintele posibile | `{ rows, targets }` sau gol |
| `scena_announcements` (citire) | client (sau proprietar), cu biletul lui ca parametru opțional `barcode` | `barcode` | ACR-53 | `{ banner, list }` |
| `scena_announcementShown` | client sau proprietar | `id` | numără o sesiune care a arătat anunțul (ACR-53) | `data.counted` |
| `scena_entryLinks` (citire) | proprietar, organizator, șef de departament sau director | niciuna | lista linkurilor (ACR-50) | listă sau gol |
| `scena_issueLink` | idem, doar pentru posturile razei | `postId`, `expiresAt` (opțional) | ACR-50 | `data.id`, `data.expires_at` |
| `scena_revokeLink` | idem | `id` | ACR-50 | linkul oprit |

Un `scena_announcements` cu `barcode` al altcuiva întoarce refuz. Pe `scena_issueLink` un post din afara razei primește refuz fără a afla dacă există.

**Clientul telefonului.** O scriere are un timp de 10 secunde; dacă n-a răspuns în acest timp, se oprește și se tratează ca eșec de rețea (cererea poate să fi ajuns). Dacă telefonul știe că e offline (browserul spune că nu are rețea), scrierea nici nu pleacă (eșec de rețea, „n-a plecat”). Răspunsurile 408, 502, 503, 504 (ale unui intermediar) sunt eșec de rețea cu „a plecat”. Orice alt răspuns care nu e reușit, sau o eroare GraphQL, sau un răspuns necitibil: eșec obișnuit cu textul „Nu s-a putut trimite. Încearcă din nou.”. Un refuz al serverului păstrează codul și cuvintele lui. Citirea paginii se face la fiecare 3 secunde; un răspuns care nu e o vedere (fără `at` sau fără `post`) e tratat ca eșec.

### 5.9 Cum se fac, se așază și se propun cererile

**Crearea** (o cheamă Event Control sau QM, [08](08-event-control.md), [10](10-qm.md); pagina `/eu` doar le arată): pentru fiecare om trimis se face câte o cerere. Intrări: omul (post și locul de unde pleacă), destinația, problema (opțional), cine cere (post și etichetă), minutele (implicit 40) și, la propuneri, șirul. Pași: (1) id `cerere-<nnnn>`; (2) real dacă postul e activ (ACR-34), altfel simulat; (3) `expires_at` = peste 60 de secunde (sau cele din `SCENA_DISPATCH_TIMEOUT_SECONDS`) la real, peste 2 până la 4 secunde (ACR-35) la simulat; (4) `chain_id` = id-ul propriu, dacă nu vine dat; (5) o cerere simulată primește imediat răspunsul „primit” la `expires_at` și pornește deplasarea (o trimitere pe hartă cu id nou `trimitere-<nnnn>`, de la locul de plecare la destinație, pentru acest om, de la `expires_at` până la `expires_at` plus `minutes`, cu problema dacă există); (6) lista cererilor se taie (ACR-36).

**Așezarea** („așază cererile”, cheamă `scena_settleDispatch`): pentru fiecare cerere fără răspuns a cărei stare e „fără răspuns”: se scrie `teren.request_missed`, răspunsul devine refuz cu motivul `fara_raspuns` (la momentul așezării) și se verifică escaladarea (ACR-40). Se cheamă doar din ecran, când vede o cerere „fără răspuns” pe care n-a anunțat-o încă, o singură dată pentru fiecare id; niciodată dintr-o citire periodică. A doua rulare așază zero.

**Trimiterea unei propuneri** și **rechemarea**: ACR-40 și ACR-41.

**Ce vede organizatorul** (lista „Oamenii cerși”): cererile din ultimele ore către locurile razei lui, sau făcute de posturile lui, cu starea calculată, `simulated`, motivul (textul etichetă al motivului, gol pentru „fără răspuns”), textul liber, propunerea (pentru o ratare fără înlocuitor) și `escalated`. Motivul și textul le vede doar cine vede cererea.

### 5.10 Cum se construiește vederea postului

1. Postul și raza lui trebuie să existe; altfel nimic.
2. Ceasul demo al Event Control dă `clock` („HH:MM”).
3. Locul curent: locul unde e trimis postul acum (dacă e pe o trimitere), altfel locul de lucru al postului; gol dacă locul nu există în magazie.
4. Cardul „acum”: dacă există o cerere reală în starea „cerut” pentru post: `cerere` cu `ask` (id, locul și numele destinației, numele locului de plecare, `by_label`, `expires_at`, secundele de mers rotunjite în sus din timpul de mers dintre cele două locuri); altfel, dacă există o cerere pe care postul merge (starea „primit”, „pe drum” sau „ajuns”): `ajuns` dacă starea e „ajuns”, altfel `drum`, cu `going` (id, destinația, starea și eticheta ei, `arrives_at` din plasarea de pe hartă sau gol); altfel `liber`.
5. Harta: `me` = locul de plecare al omului (locul postului) cât timp e `cerere` sau `drum`, altfel locul curent; `dest` = destinația cererii sau a drumului; `route` = drumul pe alei de la `me` la `dest` când există ambele și sunt diferite, altfel gol.
6. Sarcini, predări, locuri raportabile, tură: ACR-44. Locurile raportabile se ordonează după nume, în ordinea limbii române, cu numerele ca numere; implicit e locul curent dacă e în listă, altfel primul, altfel gol.
7. `has_accreditation`, `evacuation`, `stamp`: 4.6.

### 5.11 Coada telefonului, algoritmul de trimitere

Pentru tot ce urmează, „acțiunea” este o acțiune din 4.8.

1. **Trimitere de către om.** Se face acțiunea nouă (stare `waiting`, `attempts` 0, `tried_at` gol); se adaugă în coadă dacă nu e duplicat sau dacă nu e plină (ACR-46) și se scrie în depozit; apoi se pornește trimiterea. Răspunsul către ecranul care a cerut este: `delivered` (cu datele serverului), `already`, `refused` (cu cuvintele serverului), `queued` (păstrat pe telefon, nu a ajuns) sau `full` (nu s-a păstrat).
2. **Trimiterea.** O singură fereastră trimite din coadă la un moment dat (blocare între file; o filă care află altă filă trimițând nu trimite). Cu blocarea luată: (a) acțiunile rămase `sending` de la o pagină închisă se readuc la `waiting`, cu `tried_at` pus (ACR-47); (b) se așază rapoartele prea vechi la `check`; (c) se ia prima acțiune `waiting`; dacă nu e niciuna sau telefonul e offline, se oprește; (d) se marchează `sending` (`sending_at` = acum, `attempts` plus 1); (e) se trimite; (f) se așază rezultatul: `delivered` și `already` scot acțiunea din coadă; `refused` o păstrează în `failed` cu cuvintele serverului (iar dacă un ecran o așteaptă, ecranul o spune pe loc și acțiunea iese din coadă); `network` o readuce la `waiting` și, dacă cererea a plecat, pune `tried_at` (o dată, la prima dată) și oprește trimiterea; (g) la `delivered` sau `already` fără ecran care așteaptă, se adaugă o notă de livrare pentru 10 secunde (cel mult 3); (h) după fiecare acțiune care nu e eșec de rețea se reîmprospătează vederea paginii; (i) se continuă cu următoarea.
3. **Cum se trimite fiecare fel.** `accept`: scriere de răspuns „primit”. `refuse`: răspuns „refuzat” cu motivul și textul. `report`: raportul cu tipul, locul, gravitatea, nota. `arrive`: întâi se citește vederea; dacă postul e deja „ajuns” la aceeași cerere, e `already`; dacă nu mai merge pe aceeași cerere sau nu e pe `drum`, e `refused` cu codul intern al clientului `NOT_WALKING_NOW`, spus „Cererea aceasta nu mai e pe drum.” (în limba paginii); altfel se trimite sosirea; dacă serverul răspunde `NOT_WALKING` și o nouă citire spune că postul a ajuns, e `already`.
4. **Când se încearcă din nou.** La fiecare citire reușită a paginii, la evenimentul „online” al browserului și la deschiderea paginii. Evenimentul de depozit al altei file actualizează lista.
5. **Anularea** (butoanele „Anulează”, „Renunță”, „Am înțeles”) scoate acțiunea din coadă dacă nu e `sending`. „Trimite din nou” aduce o acțiune `check` la `waiting`, cu `tried_at` gol.

### 5.12 Trimiterea unui anunț, pas cu pas

1. Doar proprietar sau organizator (operația `scena_sendAnnouncement`); altfel refuz.
2. Se verifică câmpurile (ACR-51). Titlul și textul se curăță ca text simplu al terenului (caracterele de control se scot, sfârșiturile de rând devin salt de linie, spațiile de la margini se taie); ținta „all” sau gol înseamnă toți; altfel se caută o zonă cu acel id (cu sau fără prefixul `zona:`), un sector, sau o scenă (pentru care ținta e sectorul în care stă scena și eticheta „{zonă} (sectorul de la {scena})”).
3. Duplicat (ACR-52): se refuză, se scrie `teren.announcement_duplicate`.
4. Se alege biroul care „propune” decizia: postul care trimite sau, în lipsă, biroul Event Control. Dacă există, se scrie o decizie în registru (`what` „Anunț către participanți: {titlu}”; `based_on` „Cerut de {cine}.” sau „Cerut de {cine}, dat vocal, prin QM.”; două opțiuni: „Anunț către participanți: {titlu}” cu consecința „Participanții văd anunțul {minute} de minute, {toți | la {zonă}}.” și „Nu trimite nimic” cu consecința „Participanții nu află nimic nou.”; alegerea = prima; `why` „Trimis de {cine}.”; sursa `anunt`; schimbarea „anunț către participanți”).
5. Se creează anunțul (`anunt-<nnnn>`), cu `valid_until` = acum plus minutele, `by_label` = „Proprietar” sau „Organizator”, `via` = `ecran` (sau `qm`), `shown` 0 și `decision_id`; lista se taie (cele încheiate de peste 2 ore ies, cel mult 40) și se scrie `teren.announced`.

### 5.13 Linkuri de post: emitere, folosire, revocare

1. **Emitere** (ACR-50): se alege id-ul `link-<nnnn>`, se pun `issued_at`, `expires_at`, `issued_by`, `last_seen_at` gol; lista se curăță de linkurile expirate de peste o zi; se curăță și lista celor oprite de id-urile care nu mai sunt pe listă; se scrie `teren.link_issued`. Jetonul de sesiune al postului poartă id-ul linkului (modulul [01](01-poarta-roluri-qr.md) îl semnează).
2. **Folosire.** La fiecare cerere a unei sesiuni venite printr-un link: linkul trebuie să fie pe listă, să nu fie oprit, să nu fi expirat (`expires_at` mai mare decât momentul curent) și să fie al postului din sesiune; altfel sesiunea e refuzată. O sesiune fără link nu e atinsă de listă.
3. **Văzut.** Când o bătaie de inimă a scris (ACR-34), se pune `last_seen_at` pe link. Nu se înregistrează niciun dispozitiv.
4. **Revocare:** id-ul se adaugă la lista celor oprite (o singură dată) și se scrie `teren.link_revoked`; sesiunea de pe acel link e refuzată la cererea următoare.

### 5.14 Exportul CSV și vederea „Acreditarea mea”

**Ruta** `GET /consola/export/oameni/acreditari` (cu `?eveniment=<id>` pentru un eveniment pregătit). Răspunde cu antetele `cache-control: no-store` și `x-content-type-options: nosniff`. Pași: (1) dacă `eveniment` e dat și nu e un id valid sau sesiunea nu are voie pe evenimentul acela: 403 cu textul „Neautorizat.”; (2) sesiunea trebuie să poată deschide pagina Oameni și să aibă o rază, altfel 403 „Neautorizat.”; (3) tabelul `acreditari` întoarce fișierul din ACR-16 (`text/csv; charset=utf-8`, descărcare cu numele `scena-acreditari.csv`); orice alt nume de tabel: 404 „Tabelul nu există.”.

**Vederea „Acreditarea mea”**: pași: (1) din jetonul sesiunii se ia id-ul linkului; (2) se caută invitația cu acest link; (3) se caută acreditarea acelei invitații; (4) dacă una din ele lipsește sau postul nu mai există, nu e acreditare; (5) numele este al persoanei din lista Oameni, altfel al titularului din organigramă; departamentul este al postului (sau al direcției, în lipsă); `inside` = `inside_since` pus (fără să țină cont de stare); restul din acreditare (4.1). Citire pură.

### 5.15 Pagina `/eu/eveniment`

Pași: (1) se citește rolul cu care omul a intrat (chiar dacă browserul e conectat și cu parola, ca organizatorul care încearcă un link); (2) se ia id-ul linkului din jeton; evenimentul pregătit se deduce din forma lui: `ev<număr>-link-<nnnn>`; (3) se cere de la modulul Evenimente aterizarea omului: evenimentul, postul, departamentul, locul de lucru, șeful și responsabilitatea; dacă nu există nimic de arătat (linkul e oprit sau expirat, evenimentul e șters sau nu e al acestui om): cardul „Linkul nu mai deschide nimic”; (4) altfel cardul din 3.5. Nu se citește nimic din evenimentul de demo.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

| Piesă | Ce face aici | Variabile de mediu (numai nume) | Timpi și rezervă |
|---|---|---|---|
| Ingestia de evenimente (în același proces, [22](22-integrare-ingestie.md)) | primește `gate_scan`, `staff_gate` (producătorul `porti`) și `staff_checkin` (producătorul `teren`) | `SCENA_INGEST_KEYS` (harta producătorilor către amprenta cheii lor; în teste), `SCENA_TEREN_KEY` (cheia serverului a producătorului `teren`) | Pontajul cheamă ingestia printr-o adresă fixă, nerutabilă (`http://scena.invalid/api/ingest/events`), cu antetul `Authorization: Bearer <cheia>` și `x-scena-producer: teren`; nimic din cererea omului nu alege adresa. Cheie lipsă în producție: `NOT_CONFIGURED`; în afara producției: cheia de dezvoltare a producătorului. Citirile poartă nu au nevoie de cheie (producătorul `porti` e al serverului). Ingestia căzută: ACR-28. |
| Magazia de evenimente | citirea fâșiei de staff (seriile `staff_in`, `staff_out`) | (vezi [02](02-magazie-date.md)) | O magazie în baze de date se citește cel mult o dată pe secundă pentru toate ecranele; magazia în memorie se citește de fiecare dată. Orice eroare: fâșia e necunoscută. |
| Cod QR | desenează codul insignei pe server ca SVG | (niciuna) | Biblioteca de coduri QR se declară în [../02-stack-si-conventii.md](../02-stack-si-conventii.md) (Art. 5.3). Corecție de eroare medie, margine 1, întunecat `#04121a` pe alb. |
| Browser: `localStorage` | coada telefonului, cheia `scena.eu.queue.v1:<id post>`; numărarea anunțurilor văzute, cheia `scena.anunturi.vazute` | (niciuna) | Dacă browserul refuză, coada trăiește în memorie. |
| Browser: blocări între file (`navigator.locks`) | o singură filă trimite din coadă | (niciuna) | Fără acest API, se trimite fără blocare. |
| Browser: `online`, `visibilitychange`, `storage`, `navigator.onLine` | reia trimiterea, oprește citirile cât fila e ascunsă, sincronizează lista între file, nu trimite offline | (niciuna) | |
| Browser: `Intl` | data și ora în fusul Europe/Bucharest, locale `ro-RO` și `en` | (niciuna) | |
| Generator criptografic și SHA-256 al sistemului | codurile (ACR-03) și amprentele din evenimente (4.7) | (niciuna) | |
| Setare de demo | scurtează fereastra de răspuns a unui om | `SCENA_DISPATCH_TIMEOUT_SECONDS` (întreg între 5 și 300; altfel 60) | |

### 6.2 Cazuri limită

| Caz limită | Ce se întâmplă |
|---|---|
| Cod gol sau doar spații | `UNKNOWN_CODE`; butonul „Validează” nici nu se activează pe ecran |
| Cod cu litere mici sau cu spații la margini | insigna se găsește (fără litere mici, fără spații); un bilet se caută întâi cum e, apoi în majuscule |
| Codul e și al unui bilet și al unei insigne | e citit ca bilet (biletul se caută primul) |
| Poartă sau zonă care nu există (de exemplu o formă falsificată) | `BAD_GATE` sau `BAD_ZONE`, tip „necunoscut”, nimic scris; un punct de lucru care nu e poartă e tot `BAD_GATE` |
| Sens care nu e `in` sau `out` | serverul răspunde `BAD_INPUT`; ecranul spune „Nu s-a putut citi codul. Încearcă din nou.” |
| Insignă citită exact la `valid_until` | `EXPIRED` |
| Insignă retrasă cât omul e înăuntru | `inside_since` se șterge la retragere; orice citire de acum e `REVOKED` |
| Omul e mutat pe alt post sau își pierde accesul | acreditarea se retrage (ACR-09); chiar dacă lista ar mai arăta-o, poarta o refuză (ACR-23) |
| Un bilet general la poarta din zona VIP, ieșire | permis dacă e înăuntru (zona nu se verifică la ieșire) |
| Același bilet citit de două ori la intrare în aceeași secundă | a doua e `ALREADY_INSIDE`; în ingestie există un singur eveniment (id deterministic) |
| Magazia de evenimente căzută | verdictul rămâne, ecranul spune că evenimentul n-a ajuns (ACR-28) |
| Insignă Frontrow | citită ca insignă (retrasă, expirată, zonă, deja înăuntru la fel), cu „Fan: {nume}”, dar nu trimite niciun eveniment și nu intră în nicio cifră |
| Listă de 2500 de acreditări | o nouă invitație e refuzată; „Emite acreditările lipsă” numără „nu au încăput” |
| Aceeași regulă salvată de două ori | a doua dată: `same`, nimic scris în jurnal |
| Organizator într-un eveniment pregătit | tabelul și regulile sunt ale evenimentului; nu există cititor; retragerea Frontrow merge pe demo |
| Sesiune de post cu linkul revocat sau expirat | `/eu` arată „Scanează codul primit de la șeful tău”; operațiile sunt refuzate; cititorul și tabelul nu se deschid |
| Cerere către un om fără `/eu` deschis | simulată: răspunde singură în 2 până la 4 secunde; nu apare pe niciun telefon |
| Răspuns după fereastră | `EXPIRED` „Cererea a expirat fără răspuns.”; ecranul își reîmprospătează cardul |
| Al doilea răspuns la aceeași cerere (alt telefon, retrimitere) | `ALREADY_ANSWERED` „Ai răspuns deja.”; dacă e o retrimitere a aceluiași om, coada o socotește livrată |
| „Am ajuns” când cererea nu mai e pe drum | „Cererea aceasta nu mai e pe drum.” |
| Pontaj de două ori într-un minut | `TOO_SOON` „Ai dat deja „Sunt la post” acum un minut.” |
| Post fără loc de lucru cunoscut | nu există butonul „Sunt la post”; textul „Pontajul apare când știm locul tău de lucru.” |
| Raport duplicat într-un interval de 5 minute | „+1 confirmare” (alt post) sau doar reînnoire (același post); mesajul „Mulțumim. Era deja raportat acum câteva minute: am adăugat o confirmare.” |
| Al șaselea raport în 10 minute | `RATE_LIMITED` |
| Raport pentru un loc din alt departament | `NEAUTORIZAT` „Poți raporta doar de la locurile departamentului tău.” |
| Notă de 281 de caractere | `NOTE_TOO_LONG`; de 280: primită |
| Telefon fără semnal | acțiunea stă în coadă și se vede; „Cererea de ajutor NU a plecat încă...”; pleacă o singură dată la revenire |
| Răspunsul serverului se pierde pe drum | un raport se retrimite singur în 4 minute; serverul îl unește cu primul („Raportul a ajuns la Event Control.”); după 4 minute stă la „check” |
| Spațiul de stocare al telefonului refuzat | coada trăiește în memorie până se închide pagina |
| Două file ale aceluiași telefon | doar una trimite din coadă; cealaltă își actualizează lista din depozit |
| Fila ascunsă | nu citește, nu bate inima; „în pauză”, fără „date vechi” la revenire |
| Evacuare în timpul unei cereri | cardul de evacuare și bannerul apar peste „Acum”; cererea rămâne vizibilă sub ele |
| Anunț identic în 60 de secunde | refuzat (`DUPLICATE`), un rând în jurnal |
| Anunț de zonă și participant fără locație | doar în listă, nu în banner |
| Ora afișată | „Pontat la”, ora ultimelor citiri și termenele sarcinilor sunt în fusul Europe/Bucharest sau cum le dă domeniul (termenul unei sarcini arată caracterele 11 până la 16 ale momentului, fără conversie); orele turei și `on_duty` folosesc ora demo (UTC) |

### 6.3 Precizări

Precizările câștigă față de orice formulare mai veche din secțiunile de mai sus.

1. „Poartă” are două sensuri în produs: o pagină (`/consola/poarta`) și un punct de lucru de tip poartă. Cititorul alege punctul, nu pagina.
2. Lista „Poarta” a cititorului arată numele porților, dar trimite id-ul porții; lista „Zona în care intră” arată numele zonei și trimite numele scurt (`perimetru`, `vip-vest`). Ordinea zonelor este cea din 4.9 (perimetrul primul, apoi sectoarele, zonele de mâncare, VIP, joacă, parc de distracții, spital, camping, parcări, stația de autocare, drop-off, heliport).
3. În rezultatul unei citiri, câmpul `type` pentru un bilet permis este gol (linia spune „Bilet valid”), iar pentru un refuz de bilet este gol; pentru un refuz de insignă este tipul insignei.
4. Pe cardul unei citiri, „Permis” și „Refuzat” sunt insigne; textul lor apare înaintea liniei în ordinea citirii pe ecran (testele de browser citesc „Permis Staff · permis în zona Perimetrul festivalului”, cu spațiile strânse la unul).
5. Câmpurile cititorului trebuie să aibă etichete legate de câmp (numele accesibile „Cod”, „Poarta”, „Zona în care intră”, „Sens”), nu doar text lângă ele, ca testele să le poată găsi după rol și nume. Lista de citiri e o regiune cu eticheta „Ultimele citiri din această sesiune”.
6. Un cod citit în pagina `/consola/poarta` nu se păstrează în browser după trimitere (câmpul se golește), iar lista de citiri nu conține codul, ci doar linia și ora.
7. O citire la poartă schimbă starea unei insigne chiar dacă ingestia nu merge (ACR-28). „Înăuntru” pe tabel vine din starea insignei, nu din evenimente.
8. Ordinea unor cifre depinde de ceas: „Acreditări active” din fâșia de staff e calculată la momentul cererii; „Intrați azi” este suma serii din ziua calendaristică a acelui moment (cheia zilei din ingestie, [22](22-integrare-ingestie.md)).
9. Acțiunile de formular nu au alt răspuns decât redirecționarea cu `?ok=` sau `?e=`; adresa curată (fără parametri) se reia la următoarea navigare. Un cod necunoscut în `?e=` se arată ca „Schimbarea nu a mers.”; un `?ok=` necunoscut nu arată nimic.
10. Când un post stă la o poartă (exemplu: `54a.1.1.1`, „Operator scanner”, la `poarta-1`), vede cititorul; același post nu vede tabelul de acreditări, pentru că nu e șef.
11. „Sunt la post” trimite un eveniment cu `place` = locul curent al postului, nu locul din sesiune; locul curent poate fi destinația unei cereri pe care postul merge.
12. Pagina `/eu` are mereu aceeași ordine de secțiuni și aceleași teste-id, indiferent de limbă; schimbarea limbii cu comutatorul nu pierde coada, cererea sau secțiunea deschisă (schimbă doar textele).
13. Valoarea `stamp` din vedere nu are rol în desen; poate fi omisă din interfața de telefon, dar un test o poate compara între două citiri ca să afle dacă s-a schimbat ceva.
14. Insigna Frontrow, când e retrasă, rămâne în tabel cu starea „Retrasă” și fără butonul „Retrage”.
15. Textul „Date de test: ...” al acreditărilor apare în antetul paginilor de consolă și pe pagina „Acreditarea mea”; nu e un titlu de pagină, e o notă.
16. Un anunț „către participanți” nu are legătură cu evacuarea: evacuarea are propriile porți și propriul text ([21](21-siguranta-publicului.md)) și nu trece prin acest flux.
17. O retrimitere de „Sunt la post” nu se retrimite singură niciodată, iar pontajul nu intră în coadă: dacă n-a plecat, omul îl dă din nou.
18. `link-<nnnn>` și celelalte id-uri ale terenului sunt numerotate într-un singur contor al sertarului „teren”: `cerere-0001`, apoi `raport-0002`, apoi `anunt-0003`.
19. La o invitație, durata linkului (24 sau 48 de ore) nu schimbă valabilitatea insignei (72 de ore implicit) și nici invers.
20. Deschiderea paginii `/eu` cu un post ale cărui date lipsesc (postul nu mai există) dă cardul „Scanează codul primit de la șeful tău”.

## 7. Criterii de acceptare

Datele de pornire ale fiecărui test sunt cele din 4.9; „lumea” înseamnă datele de demo proaspete, cu postul `F23` șef de departament, posturile `23a.1.1.1`, `23a.1.2.1`, `23b.1.1.1` ale departamentului lui, și posturi ale altor departamente. „A invita” înseamnă a pune un om pe un post și a-l invita (cu tip implicit `staff`), ceea ce face acreditarea.

### 7.1 Grupul de teste „acces” (acreditări)

- Dacă sesiunea e proprietar, organizator sau un post care stă la o poartă, atunci poate deschide cititorul de la poartă.
- Dacă sesiunea e un post de altundeva, șeful unui departament, un post inexistent, clientul, artistul, echipa sau fără sesiune, atunci cititorul nu se deschide.
- Dacă un post de poartă are linkul oprit, atunci cititorul nu se mai deschide pentru sesiunea lui (înainte de oprire se deschidea).
- Dacă sesiunea e de post, atunci căile `/consola/poarta`, `/consola/acreditari` și `/eu/acreditare` sunt permise; dacă e client, artist sau echipă, căile `/consola/poarta` și `/consola/acreditari` sunt refuzate.
- Dacă sunt două persoane invitate pe posturi din departamente diferite, atunci organizatorul vede ambele acreditări, șeful departamentului primului vede doar pe a primului, iar un post simplu nu are rază deloc.
- Dacă se exportă CSV pentru șef, atunci fișierul se numește „scena-acreditari.csv”, începe cu marcajul de ordine a octeților, conține numele omului din raza lui și nu pe cel din afara razei, nu conține codul întreg dar conține ultimele patru caractere, și are 2 rânduri (antet și o acreditare); pentru organizator are 3.
- Dacă invitația unui om e oprită, atunci acreditarea lui rămâne în tabel cu starea „retrasă” și cu „înăuntru” fals.

### 7.2 Grupul de teste „texte” (acreditări)

- Dacă se ia fiecare motiv de refuz al porții, atunci cheia lui de dicționar este `acr.refuse.<cod>` și are text în română și în engleză; un cod necunoscut se spune prin „Nu s-a putut citi codul. Încearcă din nou.”.
- Dacă se ia fiecare tip de acreditare și fiecare stare, atunci au text în română și engleză („Activă”, „Încă nevalabilă” etc.).
- Dacă se citesc textele de acreditări, atunci niciunul nu conține linie lungă de pauză, titlul este „Acreditări”, starea „Încă nevalabilă”, tipul „Presă”, navigarea „Poartă”.

### 7.3 Grupul de teste „poartă” (insignă)

- Dacă un staff citit în zona „perimetru” la intrare, atunci verdictul e permis, tip „staff”, cu id-ul insignei, zona și postul.
- Dacă insigna e citită în `vip-vest`, atunci refuz `ZONE_NOT_ALLOWED`, tip „staff”, cu id-ul insignei.
- Dacă omul e retras, atunci refuz `REVOKED`, chiar și la un moment la care insigna ar fi expirat și într-o zonă nepermisă.
- Dacă momentul e exact `valid_until`, atunci `EXPIRED`; dacă e cu un minut înainte de `valid_from`, atunci `NOT_YET_VALID`.
- Dacă ieșirea vine înaintea oricărei intrări, atunci `NOT_INSIDE`; după o intrare aplicată, `inside_since` e momentul intrării; a doua intrare e `ALREADY_INSIDE`; ieșirea e permisă și șterge `inside_since`; intrarea următoare e permisă.
- Dacă codul e necunoscut sau gol, atunci `UNKNOWN_CODE`; dacă poarta nu există sau e altceva decât o poartă, atunci `BAD_GATE`; dacă zona nu există, atunci `BAD_ZONE`.
- Dacă se citește un cod de bilet, atunci verdictul e „bilet”, permis, cu codul de bare.
- Dacă același cod se validează de două ori fără a aplica, atunci răspunsul e identic, starea „oameni” e neschimbată și numărul de înregistrări din jurnal e neschimbat.
- Dacă se aplică o intrare permisă și una refuzată pentru zonă, atunci jurnalul are exact un `acreditari.entry` cu insigna, poarta, zona, sensul și un `acreditari.refused` cu motivul, și nu conține nici numele omului nici codul.

### 7.4 Grupul de teste „ingestie la poartă”

- Dacă un staff intră și apoi iese prin citirea completă (verdict, scriere și trimitere prin ingestie), atunci ingestia primește `staff_in` 1 și apoi `staff_out` 1, iar `gate_in` și `gate_out` rămân 0.
- Dacă citirea e refuzată (zonă nepermisă), atunci rezultatul spune „nu s-a trimis” (gol) și magazia de evenimente rămâne goală.
- Dacă se citește un bilet, atunci `gate_in` = 1 și `staff_in` = 0.
- Dacă magazia de evenimente aruncă o eroare la scriere, atunci rezultatul e „n-a ajuns” (fals) iar verdictul rămâne permis.
- Dacă un eveniment de staff este citit din magazie, atunci nu conține numele omului și nici codul insignei.
- Dacă trei bilete intră, apoi trei staff intră și unul iese, atunci cifrele publicului (intrați, plecați, înăuntru) sunt aceleași cu cele de dinainte de staff, `staff_in` e 3, iar după încă un bilet „intrați” crește la 4.

### 7.5 Grupul de teste „emitere”

- Dacă se invită un om, atunci acreditarea are tip „staff”, `issued_by` „proprietar”, `revoked_at` gol, `inside_since` gol, cod în forma `ACR-` plus trei grupe de câte patru caractere din alfabet, `valid_from` egal cu momentul invitației, `valid_until` la 72 de ore după, zona „perimetru”, starea „activă”; se găsește după cod și după codul cu litere mici.
- Dacă invitația alege tipul „artist”, atunci insigna are și „vip-vest”, iar insigna „staff” nu o are; codurile sunt diferite.
- Dacă se invită un om, atunci jurnalul are un singur `acreditari.issued` cu id-urile și tipul, și nu conține numele omului sau codul.
- Dacă invitația se oprește, atunci `revoked_at` e momentul opririi, starea e „retrasă” și jurnalul are un `acreditari.revoked`.
- Dacă accesul omului se retrage sau omul e mutat pe alt post, atunci acreditarea veche se retrage; dacă o acreditare e deja retrasă și omul se retrage, atunci jurnalul are tot un singur `acreditari.revoked`.
- Dacă momentul e înaintea începutului: „încă nevalabilă”; la `valid_until`: „expirată”; o acreditare retrasă la `valid_until`: „retrasă”.
- Dacă se compară lista tipurilor de acreditare cu lista tipurilor din evenimentul de poartă, atunci sunt egale, în aceeași ordine.

### 7.6 Grupul de teste „reguli”

- Dacă nu s-a setat nimic, atunci cele patru tipuri apar în ordinea staff, artist, partener, presă, toate „implicite”; staff are `perimetru`, `own_zone` adevărat, 72 de ore; artist are `perimetru` și `vip-vest`; presa are 72 de ore.
- Dacă organizatorul setează pentru artist doar `perimetru`, fără zona locului, 24 de ore, atunci rezultatul e „schimbat”; insigna următoare are doar `perimetru` și valabilă 24 de ore; cea veche își păstrează zonele și orele; artistul nu mai e „implicit”, staff rămâne „implicit”.
- Dacă regula staff ține zona locului de muncă, atunci insigna de pe un post cu loc într-un sector are mai multe zone decât una fără zona locului (care e doar `perimetru`).
- Dacă proprietarul setează presă cu `perimetru` și `vip-vest`, `own_zone` adevărat, 48 de ore, atunci jurnalul are un `acreditari.rules_changed` cu tipul, orele, zonele, `own_zone` și `by` „proprietar”; aceleași valori scrise din nou (zonele în altă ordine) dau „nemodificat” și nu adaugă nimic în jurnal.
- Dacă se resetează un tip fără regulă proprie, atunci nu se schimbă nimic; după o setare, resetarea schimbă, tipul revine la 72 de ore și „implicit”, iar jurnalul are două înregistrări de regulă.
- Dacă orele sunt 0, 721 sau 1,5, atunci `BAD_HOURS`; dacă o zonă nu există, `BAD_ZONE`; dacă lista de zone e goală, `NO_ZONES`; dacă tipul nu există, `BAD_TYPE`; dacă cine cere e un șef de departament sau nimeni, `NOT_ALLOWED`; și nu se scrie nimic în jurnal.
- Dacă un eveniment pregătit are propria regulă, atunci regula demoului nu se schimbă (6 ore în eveniment, 72 în demo).
- Dacă sunt doi oameni invitați fără acreditare (starea de dinainte să existe acreditările) și un al treilea cu acreditare, atunci „Emite acreditările lipsă” emite 2, jurnalul are 5 `acreditari.issued` în total și un `acreditari.backfilled`; a doua rulare emite 0 și nu scrie nimic.
- Dacă regula staff e schimbată la 10 ore, fără zona locului, atunci acreditarea emisă din „lipsă” are tipul „staff”, zona `perimetru`, `issued_by` „proprietar” și valabilitate 10 ore; o invitație oprită, un om scos și un om fără invitație nu primesc acreditare.
- Dacă cine cere „lipsă” e un șef sau nimeni, atunci `NOT_ALLOWED` și nu se face nimic.
- Dacă lucrul e într-un eveniment pregătit, atunci „Emite acreditările lipsă” emite în datele lui și nu în ale demoului.

### 7.7 Grupul de teste „bilet la poartă”

- Dacă se ia numele comercial al biletului, atunci `BEACHPLEASE_2027_GA`, `_GAP`, `BEACHPLEASE_GA_DAY4_PDV` și `BEACHPLEASE_BP_PARTY_1911_GA_TIER2` sunt „general”; `..._VIP`, `..._UVIP`, `..._UVIP+GC`, `..._GC`, `BEACHPLEASE_UVIP_DAY4_PDV` sunt „premium”; `..._CMP_CAMPING_PLACE`, `BG_ADRIANNOROCEL_1908_CATA`, `TICKET-UPGRADE`, `PROGRAM_TEST_BILET_ZI_0708` și textul gol nu au verificare de zonă.
- Dacă un bilet e citit la ieșire înaintea unei intrări, atunci `NOT_INSIDE`; după intrare, `inside_since` e momentul intrării; a doua intrare e `ALREADY_INSIDE`; după ieșire, `inside_since` e gol și intrarea e din nou permisă.
- Dacă biletul e general, atunci în `vip-vest` e `ZONE_NOT_ALLOWED` și în `perimetru` e permis; dacă e VIP, golden circle sau bilet de zi, `vip-vest` e permis.
- Dacă un bilet general e înăuntru, atunci o nouă intrare în `vip-vest` e `ZONE_NOT_ALLOWED` (zona înaintea lui „deja înăuntru”), iar ieșirea „din” `vip-vest` e permisă.
- Dacă validarea se cheamă de două ori fără a aplica, atunci răspunsul e egal și biletul e neschimbat.
- Dacă se aplică o intrare și o a doua intrare refuzată, atunci jurnalul are exact un `bilete.refused` cu motivul `ALREADY_INSIDE`, poarta, zona și sensul, și nu conține codul biletului.
- Dacă un bilet intră prin citirea completă, apoi o a doua intrare, o intrare în zona VIP și o ieșire a altui bilet care nu e înăuntru, atunci ingestia are `gate_in` 1, `gate_out` 0 și un singur eveniment în total; după ieșirea reală, `gate_out` e 1.

### 7.8 Grupul de teste „vederi”

- Dacă sesiunea a intrat prin linkul invitației, atunci pagina „Acreditarea mea” arată numele omului, tip „staff”, stare „activă”, codul, `inside` fals, zona `perimetru` și titlul postului.
- Dacă sesiunea nu are link, are un link inexistent sau e client, atunci nu are acreditare; dacă linkul invitației e al unui alt post, tot insigna invitației se arată (după invitație, nu după post).
- Dacă invitația e oprită, atunci pagina arată starea „retrasă”.
- Dacă postul nu a fost invitat, atunci `has_accreditation` e fals; după invitație e adevărat pe acel post și fals pe altul.
- Dacă se cheamă validarea, pagina acreditării, vederea postului și fâșia de staff, atunci magazia nu primește nicio scriere; după o citire aplicată primește.
- Dacă doi staff intră în aceeași zi, iar unul iese, atunci fâșia de staff e (intrați 2, plecați 1, înăuntru 1, active 2); înainte de scanări e (0, 0, 0, 2).
- Dacă magazia de evenimente nu poate fi citită, atunci fâșia e „necunoscută”, nu zerouri.

### 7.9 Grupul de teste „teren: acces la `/eu`”

- Dacă sesiunea e client, artist sau echipă, atunci operațiile `/eu` sunt refuzate și pagina nu se deschide; dacă e post, se deschide; dacă e organizator, nu se deschide; proprietarul primește vedere goală; căile `/eu` sunt permise pentru post și refuzate pentru client.
- Dacă un post primește o cerere reală și un alt post încearcă să răspundă, atunci refuzul e fără efect; postul corect poate răspunde; celălalt post își vede cardul „liber”, cel corect nu.
- Dacă un post refuză cu motivul „alt” și un text care conține un caracter de control și cuvântul „PRIVAT”, atunci operația reușește și nimic din jurnal nu conține „PRIVAT”; un al doilea răspuns e refuzat.
- Dacă un raport vine cu un loc din alt departament, atunci e refuzat; cu loc implicit și nota cu etichete, reușește și raportul e al postului din sesiune.
- Dacă postul trimite bătaia de inimă de două ori imediat, atunci prima scrie, a doua nu.
- Dacă un link emis pentru o oră e judecat la momentul +30 de minute, atunci sesiunea e permisă; la +61 de minute nu e permisă și raza ei dispare.
- Dacă linkul e revocat, atunci sesiunea e refuzată la cererea următoare.
- Dacă sesiunea e client, post sau echipă, atunci trimiterea unui anunț e refuzată; dacă e organizator sau proprietar, anunțul pleacă; același text trimis a doua oară imediat e refuzat ca duplicat, iar unul cu alt text pleacă.
- Dacă un client citește anunțurile, atunci vede lista valabilă și nu numărătoarea organizatorului; cu biletul altcuiva e refuzat.
- Dacă pontajul se cere cu cheia serverului setată, atunci evenimentul `staff_checkin` ajunge în agregate (un eveniment, cu `ref` = locul postului), iar a doua apăsare după 5 secunde e `TOO_SOON`; în producție, fără cheie, `NOT_CONFIGURED`.

### 7.10 Grupul de teste „teren: cereri”

- Dacă bătăile vin la fiecare 30 de secunde, atunci prima (secunda 0) scrie, cele de la 30 și 60 de secunde nu scriu (bătaia păstrată rămâne cea de la 0 și postul e activ la 60), cea de la 90 scrie; postul e activ încă 149 de secunde după o bătaie păstrată și nu mai e activ la 151; un post necunoscut nu e activ; după o tăcere de 400 de secunde prima bătaie scrie imediat.
- Dacă vin 40 de bătăi la 30 s, atunci serverul scrie de 14 ori și postul e activ la fiecare.
- Dacă omul nu are `/eu` deschis, atunci cererea e simulată, răspunsul vine în 2 până la 4 secunde, apoi „primit”, „pe drum”, „ajuns” (după timpul de mers), și lista organizatorului o marchează simulată.
- Dacă omul are `/eu` deschis, atunci cererea e reală, figura nu pleacă până la „Am primit, plec”, apoi „primit” (4 secunde), „pe drum”, iar „Am ajuns” o duce la „ajuns”.
- Dacă omul refuză cu motiv, atunci starea e „refuzat”, motivul apare ca „Sunt în pauză” în lista organizatorului, jurnalul nu conține „SECRETA” sau „pauza”, apare o propunere cu alt om, propunerea nu pleacă singură (șirul are o cerere), iar după „Trimite-l pe el” șirul are două și propunerea dispare.
- Dacă 60 de secunde trec fără răspuns, atunci cererea e „fără răspuns” (la 59 de secunde încă „cerută”), un răspuns târziu e refuzat, prima așezare returnează 1 și a doua 0, și apare propunerea; a doua ratare a șirului marchează escaladarea și creează un fir de mesaje nou către șef.
- Dacă alt post încearcă să răspundă sau să dea „Am ajuns” pe cererea mea, atunci e refuzat.
- Dacă răspund o dată „primit”, atunci un al doilea răspuns („refuzat”) e refuzat.
- Dacă motivul refuzului e inventat, atunci răspunsul e refuzat.
- Dacă două șiruri de cereri ratate au ca „cel mai apropiat liber” același om, atunci propunerile sunt pentru oameni diferiți, în ordinea creării cererilor; după ce prima propunere pleacă, a doua nu primește același om.

### 7.11 Grupul de teste „teren: rapoarte, anunțuri, linkuri, pagina”

- Dacă un post raportează „coadă” cu gravitatea 2 și o notă cu etichete, atunci apare ca problemă de tip `raport_coada` observată de postul lui, cu un decident, gravitate 2, iar nota rămâne text cu etichete.
- Dacă un al doilea post de la același loc raportează „lipsă stoc” gravitate 3 la 3 minute după unul de gravitate 1, atunci se unește (1 confirmare, un singur raport, o singură problemă); după 10 minute fără activitate, un raport nou face al doilea.
- Dacă postul raportează „ajutor” cu gravitatea 1, atunci raportul are 3 și apar fire noi de mesaje către șef și birou.
- Dacă nota are 281 de caractere, atunci refuz; cu 280, reușește; o notă secretă nu apare în jurnal.
- Dacă locul e din alt departament, atunci `NEAUTORIZAT`; gravitatea 7 sau tip inventat: refuz.
- Dacă un post trimite 8 rapoarte în 8 secunde pe tipuri și locuri diferite, atunci cel puțin unul e `RATE_LIMITED`.
- Dacă se trimite un anunț „toți”, 30 de minute, atunci are o decizie în registru cu „Organizator” în motiv, e în listă la +29 de minute și nu mai e la +31.
- Dacă titlul are 61 de caractere, textul 241, gravitatea „grav”, valabilitatea 20 sau ținta „nicăieri”, atunci refuz; cu titlul de 60, textul de 240, ținta „sector-1”, 60 de minute, „urgent”, reușește.
- Dacă anunțul are ținta „sector-1” și participantul n-are locație, atunci e în listă, nu în banner; un anunț „toți” e și în banner.
- Dacă se numără sesiunile care au arătat un anunț, atunci două numărări îl duc la 2, una la +40 de minute nu mai numără; organizatorul vede numărul, niciun câmp „sesiuni”.
- Dacă se emite un link și se folosește, atunci sesiunea e permisă la +10 minute și oprită la +61; după revocare e oprită și lista îl arată „inactiv”; un cod de post fără link nu e afectat; un link care n-a fost emis niciodată nu deschide nimic.
- Dacă postul e inexistent, expirarea e acum sau peste 72 de ore, atunci emiterea e refuzată.
- Dacă se ia vederea unui post, atunci cardul e „liber”, se poate pontaja, nu cunoaște alt post (gol pentru `nu-exista`) și locurile raportabile sunt ale postului.

### 7.12 Grupul de teste „pagina `/eu` (desen)”

- Dacă pagina se desenează prima oară, atunci spune „se conectează…” și starea „connecting”, nu spune „actualizat acum”, „conectat” sau „Netrimise încă” și nu desenează coada.
- Dacă postul nu are sarcini, atunci rândul „Următoarea sarcină” lipsește; dacă are două, atunci rândul arată prima („Verifică gardul de la Poarta 2”), „Toate sarcinile (2)”, nu arată a doua și vine înaintea cardului turei („Sunt la post”).
- Dacă o acțiune din coadă are tipul răspuns accept, atunci eticheta e „Răspuns „Am primit, plec” · Poarta 1” în română și `Answer "Got it, on my way" · Poarta 1` în engleză; refuz: „Răspuns „Nu pot” · Poarta 1”; sosire: „„Am ajuns” · Poarta 1”; raport: „Raport: Coadă mare · Bar 3”, și engleza nu conține nota.
- Dacă eticheta de conexiune pornește, atunci spune „se conectează…” (EN „connecting…”), cu `data-state="connecting"` și nu spune „updated”/„actualizat”.

### 7.13 Grupul de teste „coada telefonului” (reguli pure)

- Dacă aceeași cerere primește un accept și apoi un refuz, atunci rămâne primul; același raport (tip și loc) de două ori e unul; alt tip sau alt loc e alt raport; a 13-a acțiune e refuzată ca „plină”.
- Dacă acțiunile sunt un accept și o sosire, atunci se trimit în ordine; cât e una `sending`, ambele stau în listă; după `delivered` iese doar prima.
- Dacă un eșec de rețea vine când telefonul știa că e offline, atunci acțiunea rămâne `waiting` cu `tried_at` gol; dacă cererea a plecat, `tried_at` e momentul trimiterii; un eșec ulterior nu mută primul `tried_at`.
- Dacă o acțiune e anulată în așteptare, atunci iese; dacă e `sending`, nu iese; după un eșec de rețea poate fi anulată.
- Dacă un accept cu `tried_at` primește „Ai răspuns deja.”, atunci e `already`; fără `tried_at`, e refuz; o sosire cu `tried_at` și „NOT_WALKING” e `already` doar dacă citirea spune „ajuns”, altfel e refuz.
- Dacă un raport care poate să fi ajuns trece de 4 minute, atunci trece la `check` și nu mai pleacă singur; la 4 minute minus o milisecundă încă pleacă; după „Trimite din nou” e `waiting` cu `tried_at` gol; „Renunță” îl scoate.
- Dacă un raport n-a plecat deloc, atunci pleacă oricând revine semnalul, chiar după trei ore.
- Dacă serverul a unit o retrimitere de raport cu prima, atunci rezultatul e `delivered` marcat ca repetare.
- Dacă serverul refuză, atunci acțiunea stă `failed` cu cuvintele lui, nu se retrimite și poate fi scoasă.
- Dacă pagina se închide cu două cereri în zbor, atunci la redeschidere ambele sunt `waiting` cu `tried_at` pus; după 30 de minute raportul e la `check`, răspunsul tot `waiting`.
- Dacă depozitul conține altceva decât o coadă din versiunea 1, atunci se citește goală; rândurile cu stare necunoscută, cheie nepotrivită, valori de alt tip, duplicate sunt aruncate; cheile a două posturi diferă.
- Dacă se compară fereastra sigură de retrimitere (4 minute) cu fereastra de unire a serverului (5 minute), atunci prima e mai mică, cu cel puțin un minut diferență.

### 7.14 Scenariul de browser „05 Acreditare și poartă”

- Dacă un om e invitat pe postul `F8` și intră cu linkul pe un telefon de 390 px, atunci `/eu/acreditare` are titlul „Acreditarea mea”, imaginea „Cod QR al acreditării”, codul `ACR-XXXX-XXXX-XXXX` scris, „Staff” și „Perimetrul festivalului”, fără derulare orizontală.
- Dacă acel cod se citește la `poarta-1` în „perimetru” (intrare), atunci prima linie din ultimele citiri conține „Permis Staff · permis în zona Perimetrul festivalului”; în `vip-vest`, „Refuzat Zonă nepermisă pentru această acreditare.”.
- Dacă un bilet General Access cumpărat în demo se citește la `poarta-3` în `vip-vest`, atunci „Refuzat Biletul nu dă voie în zona aceasta”; în „perimetru”, „Permis”.
- Dacă omul e retras din pagina Oameni (cu confirmarea „Retragi accesul lui Poartă Staff?”), atunci codul e citit „Refuzat Acreditarea a fost retrasă.”.

### 7.15 Scenariul de browser „21 Frontrow: acreditarea la poartă”

- Dacă fanul `f-5` are recompensa „Acces backstage” aprobată, atunci codul lui `ACR-...` se vede pe telefon (QR vizibil, în ecran, fără derulare orizontală); la `poarta-1` în `vip-vest`, permis, linia conține „Fan Frontrow”, eticheta „Frontrow · demo” și „Fan: ” cu numele; în `camping`, refuz „Zonă nepermisă pentru această acreditare.”; ieșirea din `vip-vest` e permisă.
- Dacă organizatorul deschide tabelul, atunci rândul `data-source="frontrow"` are eticheta „Frontrow · demo” și tipul „Fan Frontrow”, linia „Acreditări de demo din Frontrow: 1.” e vizibilă; după „Retrage”, nota „Acreditarea Frontrow a fost retrasă...” apare și rândul are `data-state="retrasa"`.
- Dacă codul se mai citește, atunci „Acreditarea a fost retrasă.”, iar panoul fanului spune că e retrasă și păstrează codul.
- Dacă se deschide lista de acreditări, atunci `acr-frontrow-count` spune „Acreditări de demo din Frontrow: 1.” și tabelul are exact un rând Frontrow.

### 7.16 Scenariul de browser „16 Pe telefon” (partea omului de pe post)

- Dacă un om e invitat pe `F10` și intră cu linkul pe 390 px, atunci ajunge pe casa departamentului, apoi prin „Postul meu” la `/eu`, unde se vede butonul „Sunt la post”, fără derulare orizontală.
- Dacă apasă „Sunt la post”, atunci apare „Pontaj dat la Comandă.” și niciunul din mesajele de eroare de pontaj.
- Dacă deschide `/eu/acreditare`, atunci imaginea „Cod QR al acreditării” e vizibilă, fără derulare orizontală, mai lată de 150 px.

### 7.17 Scenariul de browser „37 Pe telefon, fără semnal”

- Dacă postul `F2` deschide `/eu` pe 390 px, atunci eticheta de conexiune arată „actualizat acum {n} s” cu `data-state="fresh"`, iar toate țintele din „Acum” și din „Raport” au cel puțin 44 px.
- Dacă telefonul pierde semnalul, atunci eticheta spune „se reconectează…” cu `data-state="reconnecting"`; un raport „Coadă mare” primește mesajul „Serverul nu a confirmat. Am păstrat-o pe telefon și o trimitem când revine semnalul.”, coada are 1 element cu „Raport: Coadă mare · Comandă”, starea „În așteptare, se trimite când revine semnalul.” și `data-state="waiting"`; nu apare „Raportul a plecat” sau „A ajuns:”; nicio cerere nu pleacă; depozitul local are un element pe cheia postului; același raport apăsat din nou rămâne unul.
- Dacă datele îmbătrânesc, atunci eticheta spune „date vechi de {n} s” (în 30 de secunde), cu `data-state="stale"` și cu semnul de avertisment.
- Dacă semnalul revine, atunci coada se golește, apare „A ajuns: Raport: Coadă mare · Comandă”, eticheta revine la „actualizat acum”, după 8 secunde în plus s-a trimis exact o cerere, serverul a răspuns o singură dată „reușit, raport nou (neunit)” și depozitul local e gol.
- Dacă un raport e anulat în așteptare, atunci nu pleacă niciodată.
- Dacă răspunsul serverului se pierde pe drum, atunci telefonul spune „Serverul nu a confirmat...”, apoi retrimite singur raportul, apare „A ajuns: Raport: Lipsă stoc · Comandă”, în total două cereri, iar singurul răspuns primit spune „unit cu primul”.

### 7.18 Scenariul de browser „06 Eveniment nou” (partea `/eu/eveniment`)

- Dacă un om intră cu linkul unui eveniment pregătit pe 390 px, atunci ajunge pe casa departamentului (cu nota că e în evenimentul pregătit), iar `/eu/eveniment` are titlul „Ai intrat în „Festival E2E Test”” și nu are derulare orizontală.

### 7.19 Scenariul de browser „14 Acces” (părțile acestui modul)

- Dacă sesiunea e proprietar, atunci `/eu`, `/eu/acreditare`, `/consola/acreditari`, `/consola/poarta` sunt permise; dacă e client, artist, echipă sau marketing, atunci `/eu` e refuzat.

## 8. Prompt de construcție

> **Sarcină.** Construiește modulul 14, „Acreditări, poarta de acces și oamenii de pe teren”, al aplicației Cue Drop, de la zero, în cadrul hackathonului HACKSTAGE (nu se folosește cod scris înainte de eveniment). Textul acestui fișier este singura specificație: nu ghici nimic, iar acolo unde două secțiuni se contrazic, câștigă secțiunea 6.3.
>
> **Ce există deja (module anterioare).** [01 Poarta, rolurile și codurile QR](01-poarta-roluri-qr.md) (sesiunile de rol, linkurile `/intra/<jeton>`, matricea de căi), [02 Magazia de date](02-magazie-date.md) (sertarele „oameni” și „teren”, jurnalul, contoarele), [03 Cadrul aplicației](03-cadru-limba-tur.md) (antet, panouri, rând de cifre, nota „Vezi și”, RO/EN, comutatorul de limbă, schelet de încărcare), [06 Structura și deciziile](06-structura-decizii.md) (puncte de lucru, zone, posturi, registrul deciziilor), [08 Event Control](08-event-control.md) (ceasul demo, mersul oamenilor pe hartă, panoul de anunțuri, lista „Oamenii cerși”), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (căsuța și predările), [12 Oameni](12-oameni.md) (persoane, invitații, retragere, mutare), [22 Integrare și ingestie](22-integrare-ingestie.md) (ruta de evenimente), [24 Magazin](24-magazin-cos-plata.md) (biletele demo). Dacă un modul de care depinzi nu e gata, folosește o piesă provizorie cu aceeași formă și spune-o în raport.
>
> **Fișiere de bază de urmat:** [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
>
> **Pași, în ordine.**
> 1. Datele: entitățile din secțiunile 4.1 până la 4.8 și starea de pornire din 4.9 (nicio acreditare, regulă, cerere, raport, anunț sau link la început; 11 bilete; porțile și zonele din 4.9).
> 2. Acreditările (domeniu pur, fără ecran): tipurile, codul, valabilitatea, zonele, regulile, retragerea, starea în timp, emiterea lipsă, limita de 2500, insigna Frontrow: regulile ACR-01 până la ACR-17 și fluxul 5.2. Conectează emiterea la invitația din modulul 12 și retragerea la oprirea invitației, retragerea omului și mutarea lui.
> 3. Poarta (domeniu pur și server): algoritmul verdictului 5.7 (ACR-18 până la ACR-24), aplicarea citirii și jurnalul (ACR-25, ACR-26), evenimentele de ingestie și rezerva când ingestia nu merge (ACR-27, ACR-28), acțiunea serverului (ACR-29, 5.6), fâșia de staff (ACR-30).
> 4. Ecranele consolei: 3.1 (tabelul, regulile, „Emite acreditările lipsă”, retragerea Frontrow) cu acțiunile 5.3 până la 5.5 și exportul 5.14; 3.2 (cititorul) cu toate liniile din 3.2.a și 3.2.b.
> 5. „Acreditarea mea” (3.3, vederea din 5.14).
> 6. Starea terenului: prezența (ACR-34), cererile și ciclul lor (ACR-35 până la ACR-41, 5.9), rapoartele (ACR-42, ACR-43), linkurile (ACR-50, 5.13), anunțurile (ACR-51 până la ACR-53, 5.12) și operațiile 5.8; conectează-le la Event Control (modulul 08) pentru trimiterea și rechemarea oamenilor.
> 7. Vederea postului (4.6, 5.10) și pagina `/eu` (3.4): fâșia cozii (3.4.2), cardul de evacuare (3.4.3), cele cinci secțiuni (3.4.4 până la 3.4.8), pontajul (ACR-39), eticheta de conexiune (ACR-48), coada telefonului (ACR-46, ACR-47, 5.11), harta (4.6.a).
> 8. `/eu/eveniment` (3.5, 5.15).
> 9. Panourile din alte ecrane (3.6): panoul de anunțuri, bannerul și lista participantului, lista „Oamenii cerși”.
> 10. Texte: toate din secțiunea 3 și din dicționarele RO/EN; fără linie lungă de pauză; diacritice cu virgulă.
>
> **Reguli care nu se negociază.** (a) Validarea la poartă este pură: nu scrie nimic; scrierea e un pas separat. (b) Codul, numele, notele și motivele de refuz nu ajung niciodată în jurnal, în evenimente sau în loguri. (c) O acțiune a telefonului iese din coadă doar la răspunsul serverului și nu se spune niciodată „trimis” înainte de asta. (d) O citire refuzată și insigna unui fan Frontrow nu trimit nimic prin ingestie; staff-ul nu intră în cifrele publicului. (e) Postul, locul și sesiunea vin întotdeauna din sesiune, niciodată din argument. (f) Nu inventa cifre, nume sau texte: tot ce se afișează vine din datele de demo din 4.9 sau din calcule descrise aici. (g) Un fișier CSV nu conține coduri întregi. (h) Pe telefon de 390 px nu există derulare orizontală, iar țintele din `/eu` au cel puțin 44 px.
>
> **Teste.** Scrie câte un test pentru fiecare linie din secțiunea 7, folosind datele din 4.9 (și datele de demo proaspete). Gata înseamnă că toate trec, iar scenariile de browser 05, 21 (partea de poartă), 16 (partea omului de pe post), 37 și 06 (partea `/eu/eveniment`) trec pe un telefon de 390 px și pe un ecran lat. Raportează sincer ce nu merge; nu declara „gata” fără rularea testelor.

## 9. Prioritate la demo

**Obligatoriu.** Biletul scanat la poartă, cu un verdict clar „Permis” sau „Refuzat” și motivul, este un moment-cheie al demonstrației; fără acreditări nu există a doua jumătate a poveștii (omul cu insigna care nu intră în VIP). `/eu` este locul unde „oamenii de pe teren” devin reali (o cerere care apare pe un telefon deschis și un raport care ajunge la Event Control). Orele sunt estimate cu un asistent AI care primește secțiunea 8 și fișierele de bază.

| Nivel | Ce intră | Ore (cu AI) |
|---|---|---|
| **Minim** | Datele 4.1 până la 4.4 și 4.9; emiterea acreditării la invitație cu regula implicită (ACR-02 până la ACR-05, ACR-09, ACR-10); cititorul `/consola/poarta` cu toate verdictele pentru bilet și insignă și toate textele din 3.2.a și 3.2.b (ACR-18 până la ACR-26, 5.6, 5.7), fără ingestie; tabelul simplu din 3.1 (rândurile, cele patru cifre, starea goală), fără reguli, fără CSV, fără Frontrow; „Acreditarea mea” cu codul QR (3.3); `/eu` doar cu antet, „Acum” în stările „liber” și „cerere simulată” și cardul turei, fără pontaj, fără coadă. | 6 |
| **Bun** | Tot ce e la Minim, plus: evenimentele de ingestie ale porții și fâșia de staff (ACR-27, ACR-28, ACR-30); regulile acreditărilor, „Emite acreditările lipsă”, exportul CSV, insigna Frontrow în tabel și la poartă (ACR-06 până la ACR-08, ACR-11 până la ACR-16); `/eu` complet pe fluxul feliei verticale: cereri reale cu răspuns („Am primit, plec”, „Nu pot” cu motiv, „Am ajuns”), „Sunt la post”, secțiunile Sarcini, Mesaje, Hartă, Raport cu rapoartele reale care devin probleme, prezența și bătaia de inimă, eticheta de conexiune, cardul de evacuare (ACR-32 până la ACR-45, ACR-48, 5.8 până la 5.10). | +9 (în total 15) |
| **Complet** | Tot ce e la Bun, plus: coada telefonului fără semnal cu retrimiterea (ACR-46, ACR-47, 5.11, 3.4.2), propunerea următorului om și escaladarea (ACR-40), rechemarea (ACR-41), linkurile de post cu emitere, revocare și expirare (ACR-50, 5.13), anunțurile către participanți cu panoul, duplicatul, bannerul și numărarea (ACR-51 până la ACR-53, 5.12, 3.6), `/eu/eveniment` (3.5, 5.15), lista „Oamenii cerși” (3.6.3), toate testele din secțiunea 7 și cele cinci scenarii de browser. | +10 (în total 25) |

Dacă timpul se termină, ordinea de tăiere este: scenariile de browser, anunțurile, coada telefonului, propunerile și escaladarea, regulile acreditărilor, CSV. Nu se taie niciodată verdictele la poartă și textele lor.
