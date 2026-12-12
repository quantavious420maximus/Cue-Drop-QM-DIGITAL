# Repetiție și plan B, varianta 2, pentru sâmbătă 12 decembrie 2026

Scris pe 4 decembrie 2026. Completează `REPETITIE-SI-PLAN-B.md` (varianta 1), care rămâne bună pentru ceas, emițător, comutatoare și copii de siguranță. Aici e ce s-a schimbat de atunci: telecomanda de pe telefon, ecranul de scenă, aspectul întunecat, seara grea pornită din telefon, pașii cu artistul și pasul cu codurile QR.

Pentru acest document nu s-a rulat nimic, nici pe laptop, nici pe siteul online. Totul vine din cod și din documentele existente.

**Cum citești semnele**

- **[DOAR TU]:** se poate verifica doar cu mâna ta, pe telefonul și laptopul tău.
- **[ONLINE]:** are nevoie de siteul online.
- **de măsurat de tine:** niciun document nu are acest timp măsurat.
- **măsurat la 1 decembrie:** vine din repetiția automată din varianta 1, pe laptop, fără internet.

## Ce s-a schimbat față de varianta 1

- **Prezentarea se conduce de pe telefon.** Telefonul deschide `/telecomanda`. Laptopul de pe scenă deschide `/prezentare/ecran` și urmează singur.
- **Turul vechi în 14 pași** („Prezentare în 5 minute”) există încă, dar pitch-ul are acum 18 pași proprii, pe telefon.
- **Seara grea pornește dintr-un buton.** Nu mai muți „Ceas demo” cu mâna pentru demo-ul cu QM. Butonul pune ceasul pe joi, 21:45, și la oprire îl pune la loc.
- **QM execută pe loc** comenzile complete ale proprietarului care mută oameni sau stoc. Evacuarea și anunțurile cer mereu confirmare.
- **Aspectul e întunecat** (Titanium Dark): fond închis, butoane cyan.
- **Pașii cu artistul au butoane adevărate:** aprobarea, destinațiile, biletul cumpărat.

## Cum merge telecomanda, pe scurt

1. **Pe laptop:** deschizi `/prezentare/ecran` și apeși „Acest ecran urmează telecomanda”. Sus apare eticheta „Ecran de scenă · urmează telecomanda”.
2. **Pe telefon:** scanezi codul QR de pe aceeași pagină. Telefonul cere parola o dată (cea din `app/PAROLA-DEMO.txt`). Se deschide „Telecomanda”.
3. **Apeși „Înainte”.** Laptopul deschide primul pas. Textul din aplicație spune că fiecare apăsare ajunge „în cam o secundă”. Cât durează în sală: de măsurat de tine.
4. **Ce citești pe telefon, sus:**
   - „Ecranul a urmat”: e bine.
   - „Ecranul nu a răspuns încă”: laptopul nu a confirmat ultima apăsare.
   - „Nimic trimis încă”: nu ai apăsat nimic.
   - „Telefonul nu ajunge la server. Verifică internetul.”: telefonul nu are rețea.
5. **Laptopul rămâne al tău.** Poți da clic oriunde. La următoarea apăsare pe telefon, urmează din nou.
6. **„Toți pașii”** te duce direct la orice pas. Ai nevoie de el, pentru că ordinea din `PITCH-SCENARIU-v2.md` e alta decât cea din telecomandă.
7. **„Spune-i lui QM”:** scrii o propoziție pe telefon (cel mult 400 de caractere) și ajunge în fereastra lui QM de pe laptop. Răspunsul se aude din laptop, nu din telefon.
8. **Doar proprietarul** poate folosi telecomanda.

## Seara dinainte

- [ ] **Laptopul** [DOAR TU]: încărcat, la priză, actualizările automate oprite.
- [ ] **Telefonul** [DOAR TU]: încărcat, cu o baterie externă în geantă. Blocarea automată a ecranului pusă pe cât mai mult. „Nu deranja” pornit, ca să nu apară apeluri și mesaje peste telecomandă.
- [ ] **Care variantă e online** [ONLINE] [DOAR TU]: deschide siteul și uită-te dacă e întunecat. Raportul Titanium spune că aspectul nou nu era pus pe siteul public la data lui. Dacă siteul e încă deschis la culoare, întreabă înainte de a repeta: repeți pe ce vei arăta.
- [ ] **Planul B construit:** în Terminal, în folderul `app`, `npm run build` o dată, apoi `npm run scena:plan-b`. Aștepți „PLAN B is up” și adresa `http://localhost:4410`. Intri cu parola, deschizi Event Control. Apoi Ctrl+C.
- [ ] **Telecomanda pe planul B** [DOAR TU]: nu a încercat-o nimeni. Vezi mai jos „Planul B și telecomanda” și încearc-o acum, nu sâmbătă.
- [ ] **Repetiția completă** [ONLINE] [DOAR TU]: mergi prin toți pașii din `PITCH-SCENARIU-v2.md`, cu telefonul în mână și cu cronometrul. Notezi cât durează fiecare pas.
- [ ] **Repetiția scurtă** [ONLINE] [DOAR TU]: la fel, pentru varianta scurtă.
- [ ] **Artistul, o dată, cap-coadă** [ONLINE] [DOAR TU]: acord, poză, voce, „Generează proba”, „Aprobă proba”, un bilet cumpărat, clipul pe bilet. Notezi cât a durat proba și cât a durat clipul cumpărătorului.
- [ ] **Clipul de rezervă:** verifică pe laptop că se deschid `docs/mesaj-artist/proba-din-aplicatie.mp4` și `docs/mesaj-artist/proba-andru-ro.mp4`. Le arăți dacă HeyGen nu răspunde.
- [ ] **Plafonul de clipuri:** aplicația lasă implicit 30 de generări pe zi (ziua se schimbă la miezul nopții UTC, adică la 02:00 în București, iarna). Repetițiile din aceeași zi se numără. Sâmbătă dimineață nu face mai mult de una sau două.
- [ ] **Cheile** [ONLINE] [DOAR TU]: în „Starea scenei”, Model și Voce spun „cheie setată”. Pe pagina organizatorului de la „Mesajul artistului” nu trebuie să scrie „HeyGen nu este legat”.
- [ ] **Acordul artistului, de la zero:** dacă vrei să dai acordul pe scenă, artistul demo trebuie să fie fără acord la început. După repetiție, apasă „Retrage acordul” pe pagina artistului.

## O oră înainte

- [ ] **Rețeaua sălii** [DOAR TU]: laptopul și telefonul deschid amândouă siteul. Ai hotspotul de la telefon pregătit, cu parola știută. Atenție: dacă telefonul e și telecomandă, și hotspot, rămâne fără baterie mai repede. Mai bine un al doilea telefon ca hotspot.
- [ ] **Siteul online** [ONLINE]: intri cu parola pe laptop, deschizi „Starea scenei”. Trebuie să fie verde.
- [ ] **Sunetul** [DOAR TU]: QM vorbește din laptop. Leagă laptopul la boxele sălii și pune o întrebare de probă.
- [ ] **Ecranul sălii** [DOAR TU]: aspectul e întunecat. Uită-te din fundul sălii dacă se citesc textul gri și butoanele cyan pe proiector. Dacă nu, ridică luminozitatea proiectorului și stinge luminile din față.
- [ ] **Harta 3D** [DOAR TU]: deschide Event Control pe proiector. Dacă se mișcă greu, treci pe harta plată din comutatorul de pe cardul hărții.
- [ ] **Planul B pornit în fundal:** `npm run scena:plan-b` într-o fereastră Terminal ascunsă.
- [ ] **Telefoanele juriului:** scanează cu un alt telefon un cod de la pasul „Codurile QR”, pe rețeaua sălii. Dacă nu se deschide, juriul nu va putea nici el.
- [ ] **Pauza lui QM:** limita e de 60 de întrebări la 10 minute pentru tine. Lasă 10 minute fără întrebări înainte de scenă.

## Cinci minute înainte

1. [ ] **Laptop:** `/prezentare/ecran`, apeși „Acest ecran urmează telecomanda”.
2. [ ] **Telefon:** „Telecomanda” deschisă. Alegi lungimea: „Întreagă” sau „Scurtă”.
3. [ ] **O apăsare de probă:** „Înainte”, laptopul arată slide-ul „Seara grea”, telefonul spune „Ecranul a urmat”. Apoi „Oprește prezentarea”, ca juriul să nu vadă slide-ul dinainte.
4. [ ] **„Starea scenei” verde.** La „Comutatoare active” scrie „niciunul”.
5. [ ] **Seara grea e oprită.** Dacă a rămas pornită de la repetiție, apasă „Oprește seara grea” la pasul 4.
6. [ ] **Artistul demo e fără acord** (dacă dai acordul pe scenă).
7. [ ] **Sunetul laptopului** e pornit și dus la boxe.
8. [ ] **Ecranul laptopului nu adoarme.** Pagina de scenă trebuie să rămână deschisă și vizibilă.

## Mersul pe scenă, cu timpii

| Pasul | Cât durează |
|---|---|
| Intri cu parola, pe laptop | 1 s, măsurat la 1 decembrie |
| Intri cu parola, pe telefon | de măsurat de tine |
| O apăsare pe telefon până apare pe laptop | de măsurat de tine (textul aplicației spune „cam o secundă”) |
| Un slide se deschide | de măsurat de tine |
| „Pornește seara grea” până se vede harta plină | de măsurat de tine |
| Event Control se deschide | 1 s, măsurat la 1 decembrie, cu aspectul vechi. De măsurat din nou |
| QM răspunde la o comandă | 1 până la 2 s fără model, măsurat la 1 decembrie. Cu modelul real, online: de măsurat de tine |
| Oamenii pleacă pe hartă după comandă | 3 până la 4 s, măsurat la 1 decembrie |
| Cei trei ajung la poartă | de măsurat de tine |
| Echipa de securitate ajunge și QM spune raportul | de măsurat de tine (textul de pe telefon spune „în mai puțin de un minut”) |
| Poza pleacă la HeyGen | de măsurat de tine |
| Proba artistului e gata | de măsurat de tine (ciorna 1 notează „cam 50 de secunde” la o probă) |
| Jackpot dă variantele | de măsurat de tine (limita din cod: 12 secunde, plus 4 pentru fiecare variantă peste 3, apoi varianta locală) |
| „Un clip explodează” își face pașii | de măsurat de tine |
| Juratul cumpără un bilet | 3 s până la comandă, măsurat la 1 decembrie, pe laptop. Pe telefonul juratului: de măsurat de tine |
| Clipul juratului e gata | de măsurat de tine |
| Trecerea la planul B | de măsurat de tine (varianta 1 spune că planul B pornește în aproximativ 5 secunde) |

## Seara grea, din telefon

- **Pornire:** la pasul 4, „Pornește seara grea: festival plin, trei probleme”. Telefonul spune „Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.”
- **Ce face singură:** dacă sursa era Live, trece pe simulare. Dacă ceasul simulării era oprit, îl pornește. Telefonul îți spune ce a schimbat.
- **Din nou de la capăt:** apeși același buton. Tot ce ai comandat în seara grea se șterge.
- **Oprire:** „Oprește seara grea”. Ceasul, sursa și efectele revin cum erau.
- **Ordinea butoanelor:** poarta (un buton), barul (întrebarea, apoi comanda), scandalul (raportul, securitatea, înapoi la hartă).
- **Nu amesteca:** cât e pornită seara grea, nu muta „Ceas demo” cu mâna.

## Pașii cu artistul

- **Pagina se deschide pe telefon.** La pasul „Pagina artistului, pe viu”, primul buton deschide pagina artistului chiar pe telefon. Ecranul de scenă arată aceeași pagină.
- **Ordinea:** bifezi acordul, încarci poza, înregistrezi vocea (se oprește singură la 10 secunde), o asculți, „Trimite organizatorului”, apoi „Generează proba”.
- **Întoarcerea:** după ce ai terminat, te întorci în „Telecomanda”. Din cod, pagina artistului pare să se deschidă în aceeași filă, deci te întorci cu „Înapoi” din browser. De verificat de tine pe telefon. Repetă mișcarea asta, e locul unde te poți încurca.
- **Plasa de siguranță:** în cod există și un clip pregătit dinainte pentru următorul cumpărător de demo (cel de pe `/demo/client`, nu un jurat cu numele lui). Dacă vrei să îl folosești, cere să ți se arate butonul la repetiție.
- **„Unde s-a ajuns”:** la pașii cu artistul, telefonul arată singur dacă portretul și vocea au sosit, dacă proba e gata și cine a cumpărat ultimul bilet.
- **Aprobarea:** „Aprobă proba” merge doar când proba e gata. Apoi bifezi destinațiile. „Mesajele de mulțumire pentru cumpărători” trebuie să rămână bifat, altfel juratul nu primește clip.
- **Vocea:** clipul e vorbit cu vocea pregătită dinainte. Înregistrarea de pe scenă e doar mostră. Spune-o dacă întreabă cineva.

## Pasul cu codurile QR

- **Ce vede sala:** codurile pe roluri: Client, Artist, Organizator, Echipă, Post.
- **Ce îi spui juratului client:** să cumpere un bilet și să aleagă artistul „Andru”. Alt artist nu poate fi ales.
- **Ce urmărești pe telefon:** „Ultimul bilet cumpărat: …”. Când apare, apeși „Arată biletul cumpărat”.
- **Dacă textul e scris de asistent:** dacă organizatorul a ales asta, clipul așteaptă cel mult 40 de secunde textul, apoi folosește textul aprobat. Pentru scenă, mai sigur e textul aprobat. [de completat de Andru: ce alegi]

## Dacă ceva nu merge (câte o linie)

- **Telefonul spune „Ecranul nu a răspuns încă”:** uită-te la laptop. Dacă pagina s-a schimbat, mergi mai departe. Dacă nu, pe laptop deschizi `/prezentare/ecran` și apeși din nou „Acest ecran urmează telecomanda”.
- **Telefonul spune „Niciun ecran nu urmează telecomanda”:** laptopul nu e pus pe urmărire. Același lucru: `/prezentare/ecran`, butonul.
- **Telefonul spune „Telefonul nu ajunge la server”:** treci telefonul pe date mobile. Dacă nici așa, lași telefonul și conduci de pe laptop, cu mâna.
- **Telefonul cere din nou parola:** o scrii. Ține fișierul `app/PAROLA-DEMO.txt` la îndemână pe laptop, nu pe ecranul sălii.
- **Telefonul spune „Doar proprietarul poate folosi telecomanda”:** ai intrat cu alt rol (de exemplu printr-un cod QR de client). Intră din nou cu parola.
- **Telefonul s-a blocat sau s-a descărcat:** pe laptop, într-o a doua fereastră care nu e pe proiector, deschizi `/telecomanda`. Sau mergi cu mâna prin pagini.
- **Laptopul arată alt pas decât telefonul:** apeși pe telefon pasul dorit din „Toți pașii”.
- **Seara grea nu apare:** apasă din nou butonul. Dacă scrie „Structura nu e încărcată”, în Regie apeși „Pornește de la zero”, apoi din nou butonul.
- **QM cere confirmare:** „Da, confirmă” pe telefon.
- **QM răspunde lent:** în Regie, comutatorul „Fără model (Claude)”. QM răspunde din reguli. Cele patru fraze ale serii grele merg și așa.
- **QM nu se aude:** verifică sunetul laptopului și ieșirea spre boxe. Apoi în Regie, „Fără vocea ElevenLabs”: vorbește vocea browserului.
- **QM spune „Prea multe cereri”:** ai trecut de 60 de întrebări în 10 minute. Treci la partea de conținut și revino, sau treci la planul B.
- **Harta e lentă:** comutatorul dintre cele două hărți, de pe cardul hărții: alegi harta plată.
- **Microfonul e refuzat pe pagina artistului:** dai voie paginii din setările browserului și încerci din nou. Dacă nu merge, sari peste voce.
- **„HeyGen nu este legat” sau proba nu vine:** arăți `docs/mesaj-artist/proba-din-aplicatie.mp4` și spui că e de la repetiție.
- **Proba a eșuat:** „Încearcă din nou”, o singură dată. Apoi clipul de rezervă.
- **Juratul nu primește clipul:** verifici pe telefon „Unde s-a ajuns”. Dacă scrie că mesajul nu e aprobat pentru cumpărători, bifezi destinația de mulțumire. Dacă biletul cumpărat înainte de bifare își primește clipul după: de verificat de tine la repetiție.
- **Codul QR nu se deschide pe telefonul juratului:** rețeaua sălii blochează. Îi dai hotspotul tău sau cumperi tu biletul.
- **Pagina e goală:** reîncarci o dată. Apoi „Starea scenei”. Apoi planul B.
- **O pagină nu se derulează în jos:** era o eroare după o vizită în Event Control, reparată pe 4 decembrie. Dacă o vezi, siteul are o variantă veche: reîncarcă pagina.
- **Un mesaj mic din colț acoperă cifrele de sus:** dispare singur în câteva secunde. E cunoscut.

## Planul B și telecomanda

- **Ce e planul B:** aceeași aplicație, pornită pe laptop, la `http://localhost:4410`, fără internet.
- **Telefonul nu ajunge la planul B.** Adresa `localhost` există doar pe laptop. Pe planul B conduci de pe laptop: fie cu mâna, prin pagini, fie cu `/telecomanda` într-o a doua fereastră, care nu e pe proiector.
- **Neîncercat:** nimeni nu a încercat telecomanda și ecranul de scenă pe planul B. Încearcă seara dinainte [DOAR TU].
- **Ce nu merge pe planul B:** nimic nu pleacă pe internet. Deci nu se face niciun clip la HeyGen, QM răspunde din reguli, vocea e a browserului. Pentru artist arăți clipul de rezervă.
- **Ce merge:** harta, seara grea, cele patru fraze pentru QM, slide-urile, campania, Bucla, Frontrow.

## Trecerea la planul B, în sub un minut

1. Fereastra Terminal cu `npm run scena:plan-b` e deja deschisă, de la „o oră înainte”.
2. Pe laptop deschizi `http://localhost:4410` și intri cu aceeași parolă.
3. Deschizi `/prezentare/ecran`, apeși butonul de urmărire. Într-o a doua fereastră deschizi `/telecomanda` și sari la pasul la care erai, din „Toți pașii”.
4. Dacă erai în demo-ul cu QM, apeși din nou „Pornește seara grea”. Datele planului B sunt o copie, seara grea nu e pornită acolo.
5. Spui juriului, într-o frază: „Arătăm copia locală, aceeași aplicație.”

Cât durează toată trecerea: de măsurat de tine, cu cronometrul, seara dinainte.

**Ce vede juriul diferit**

- Adresa din bară e `localhost:4410`.
- QM răspunde din reguli, cu vocea browserului.
- Nu se face niciun clip nou.
- Datele sunt o copie: ce s-a făcut online nu e acolo. Biletul cumpărat de jurat nu apare.

## După

Rămâne valabil tot ce scrie în varianta 1 la „După”: rotirea cheilor, plafonul de cheltuială, curățenia. În plus:

- [ ] **Retrage acordul** artistului demo, dacă nu mai vrei clipuri cu fața ta.
- [ ] **Oprește seara grea** și „Oprește prezentarea” pe telecomandă.
- [ ] **Rotește și cheia HeyGen** [ONLINE] [DOAR TU], împreună cu celelalte.

## Ce a rămas de încercat de un om

- Telecomanda pe telefonul tău adevărat, pe rețeaua sălii.
- Microfonul în Safari, pe pagina artistului.
- Aspectul întunecat pe proiectorul sălii.
- Harta 3D pe laptopul tău legat la proiector.
- Vocea lui QM pe boxele sălii.
- Telecomanda pe planul B.
- Toți timpii marcați „de măsurat de tine”.
