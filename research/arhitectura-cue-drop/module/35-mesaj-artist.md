# Modulul 35: Mesajul artistului (avatar video și voce)

Prioritate la demo: **bonus**. Depinde de: [29 Studio pentru artiști](29-studio-artisti.md) (pagina artistului și rolul „artist”). Folosește și: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md) (sesiuni de rol, cumpărătorul demo, coduri QR), [02 Magazia de date](02-magazie-date.md) (colecția `mesaj_artist`, jurnalul, comutatoarele `ai_off` și `read_only`), [04 Start și „Pornește de la zero”](04-start-reset.md) (ziua de 8 iulie și biletul de o zi), [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md) (notificările care ajung singure pe ecrane), [24 Magazin, coș și plată simulată](24-magazin-cos-plata.md) (alegerea artistului la cumpărare), [25 Biletul meu](25-bilet-locatie.md) (pagina biletului), [34 Telecomanda de pe telefon](34-telecomanda.md) (pașii 12, 13, 16 și 17, selfie-ul, numele clientului demo) și [36 Prezentare pe ecrane](36-prezentare-ecrane.md).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături (între ghilimele “ ”). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `awaiting_script`) sunt valori de date, nume de câmpuri sau chei din magazie, adică denumiri pe care le alegem noi; nu sunt cod. Codurile de refuz scrise cu majuscule (de exemplu `NO_CONSENT`) sunt valori care circulă în răspunsurile rutelor și în teste: se păstrează exact. Atributele `data-testid` se păstrează exact, pentru că testele de browser le caută. „Serviciul video” este HeyGen. „Sesiunea” din secțiunea 5.7 este sesiunea de lucru a asistentului AI al proprietarului, nu o sesiune de autentificare. Acolo unde fișierele vechi (README) și codul se contrazic, adevărul este codul și testele.

## 1. Scop

„Mesajul artistului” este un clip video scurt în care un artist îi spune cumpărătorului unui bilet pe prenume că îl așteaptă la eveniment. Clipul este generat de un serviciu din afară (HeyGen) din portretul și din vocea artistului. Fiindcă este chipul și vocea unei persoane reale, nimic nu se generează și nimic nu se arată fără două lucruri: acordul înregistrat al artistului și aprobarea organizatorului pentru textul exact. Modulul face:

1. **Acordul artistului.** Artistul de demo (Andru) bifează acordul pe pagina lui; se păstrează cine a apăsat, când, versiunea și textul exact de pe ecran. Îl poate retrage oricând, iar retragerea oprește tot (MSA-03).
2. **Portretul și mostra de voce.** Portretul se micșorează în browser, pleacă la serviciul video, iar la noi rămâne doar identificatorul primit. Mostra de voce (cel mult 10 secunde, înregistrată în browser) se păstrează doar ca mostră pentru organizator; clipurile se rostesc cu vocea pregătită dinainte în contul serviciului video.
3. **Textul.** Un text în română și unul în engleză, cu trei locuri de completat (`{nume}`, `{eveniment}`, `{data}`); AI nu schimbă nimic din text, doar completează aceste locuri.
4. **Proba.** Artistul cere un clip de probă (cu prenumele inventat „Maria”) ca să vadă și să audă organizatorul exact ce se va rosti.
5. **Aprobarea organizatorului.** Organizatorul (sau proprietarul) ascultă proba și aprobă sau respinge (cu motiv). Poate alege apoi unde merge proba aprobată: către cumpărători, echipa de conținut, promovare; nimic nu se publică nicăieri.
6. **Clipul cumpărătorului.** Cumpărătorul alege artistul la cumpărare; după aprobare i se generează un clip cu prenumele lui, evenimentul și data biletului. Clipul apare pe pagina biletului, cu eticheta „Mesaj generat cu AI, cu acordul artistului”. Un bilet primește cel mult un clip.
7. **Clipuri făcute dinainte.** Pentru clientul demo, al cărui prenume se știe înainte de cumpărare, clipul poate fi generat dinainte, ca să fie gata în clipa cumpărării.
8. **Paza banilor.** Fiecare generare consumă credite la serviciul video: există o limită zilnică (30 implicit) și două comutatoare ale proprietarului (`ai_off`, `read_only`) care opresc tot.
9. **Puntea către sesiune (opțională).** Organizatorul poate alege ca textul fiecărui cumpărător să fie scris de asistentul AI din sesiunea de lucru a proprietarului, în limite fixe; dacă sesiunea nu răspunde în 40 de secunde, se folosește textul aprobat.
10. **Notificări.** Ecranele organizatorului află singure ce a sosit (portretul, vocea, proba gata, aprobarea, clipul gata), iar clipul cumpărătorului apare singur pe bilet.
11. **Mod fals pentru teste.** Un înlocuitor al serviciului video, în procesul serverului de test, răspunde ca documentația HeyGen, fără cheie reală și fără nicio cerere care iese din calculator.

### Non-scopuri

- Nu publică nimic nicăieri. „Echipa de conținut” și „Promovare” doar înregistrează alegerea și listează proba aprobată; nu se postează, nu se trimite și nu se programează nimic.
- Nu există nicio poză, voce sau clip al unui artist real în aplicație. Singurul artist care poate fi ales este artistul de demo, Andru, care își dă acordul pe pagina lui. Al doilea nume din listă, „Playboi Carti”, este afișat închis și nu poate fi ales.
- Nu clonează voci. Vocea clipurilor este o voce deja pregătită în contul serviciului video (`HEYGEN_VOICE_ID`). Mostra înregistrată pe pagină nu se trimite nicăieri și nu schimbă nimic din ce se generează.
- Nu folosește ElevenLabs. Vocea asistentului QM (modulul [10 QM](10-qm.md)) este un alt serviciu; aici nu apare nicio cerere către ElevenLabs.
- Nu păstrează imaginea portretului, nici înregistrarea video, nici vreo adresă de redare a clipului în magazie (adresele sunt semnate și expiră; se cer din nou de fiecare dată).
- Nu trimite e-mail, SMS sau notificări reale cumpărătorului. Cumpărătorul vede clipul doar pe pagina biletului.
- Nu decide cine poate cumpăra bilete și nu calculează prețuri (modulul [24 Magazin](24-magazin-cos-plata.md)).
- Nu conduce prezentarea de pe telefon: telecomanda (modulul [34](34-telecomanda.md)) doar apelează operații din acest modul și citește faptele din secțiunea 4.9.
- Nu are chat, nu acceptă texte libere ale cumpărătorului în clip și nu schimbă textul aprobat: valorile completate nu pot aduce locuri de completat proprii.

## 2. Cine îl folosește

Matricea completă de acces este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Rol / sesiune | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Fără sesiune | rutele `/api/mesaj-artist/*`: 401; paginile: redirecționare la parolă (modulul 01); rutele punții: vezi ultimul rând | nimic | |
| Proprietar (sesiunea parolei) | complet | face tot ce face artistul (consimțământ, portret, text, probă, voce, clip făcut dinainte) și tot ce face organizatorul (aprobă, respinge, destinații, sursa textului, clip pentru clientul demo); citește statusul oricărui clip; citește mostra de voce | nu este oprit de modul `read_only`; este oprit de `ai_off` |
| Organizator | pagina `/consola/mesaj-artist`; aprobare, destinații, sursa textului, „Pregătește mesajul pentru clientul demo”; citește orice clip și mostra de voce; poate cere clipul unui bilet | nu dă acordul artistului, nu trimite portret, nu salvează textul artistului, nu cere proba | oprit de `ai_off` și de `read_only` |
| Artist `andru` | `/artist/andru` (cardul „Mesajul tău pentru fani”); portret, voce, text, probă, acord și retragere; citește statusul propriei probe și ascultă propria mostră | nu aprobă și nu respinge (nici propriul mesaj), nu deschide `/consola/mesaj-artist` (403), nu citește clipurile cumpărătorilor | oprit de `ai_off` și de `read_only` la trimiterea portretului și la generare |
| Artist cu alt act (de ex. `alta-trupa`) | nicio operație asupra lui `andru`: `NEAUTORIZAT` (403) | nimic | |
| Client (cumpărător) | `/bilet/<cod>` al lui; alegerea artistului la cumpărare; statusul clipului de pe biletul lui | vede clipul lui; cere clipul biletului lui (o singură dată) | nu vede clipul altui bilet; nu vede cuvintele serviciului video la un clip eșuat |
| Echipă, post, marketing | nicio operație din acest modul (rutele răspund `NEAUTORIZAT`, 403; pagina organizatorului: 403 de la poartă) | nimic | |
| Cheia punții (`Authorization: Bearer`) | numai rutele `/api/punte/mesaj` și `/api/punte/mesaj/<id>` | coada clipurilor care își așteaptă textul; trimite textul | fără cheie configurată rutele nu există (404); fără cheie sau cu cheie greșită: 401; cheia nu deschide nicio altă rută |

Pagina `/consola/mesaj-artist` este a organizatorului și a proprietarului. Un rol care nu este organizator primește 403 de la poartă („Rolul tău nu are acces la această pagină.”, modulul 01). Rutele `/api/mesaj-artist/*` trec poarta pentru orice sesiune de rol și își verifică singure apelantul. Doar organizatorul și proprietarul pot aproba; artistul nu aprobă niciodată, nici propriul mesaj.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/consola/mesaj-artist · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=36-2) · 1440x1605 · pagina 04 Fani și conținut
- [/consola/mesaj-artist [Asistentul] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=181-2) · 1440x1605 · pagina 04 Fani și conținut
<!-- figma-end -->

Toate textele de mai jos există în ambele limbi (română implicit, engleză). Pe telefon (sub 768 px) paginile se aranjează pe o coloană și nu au derulare pe orizontală (verificat în teste la 390 px lățime).

### 3.1 `/artist/andru`: pagina artistului de demo (cardul „Mesajul tău pentru fani”)

Rută de pagină: `/artist/<act>`; pentru `andru` pagina nu este un act din program, ci doar acest card. Alte nume: pagina actului din program (modulul [29](29-studio-artisti.md)) sau 404; niciun card pentru ele. Accesul: artistul `andru`, organizatorul, proprietarul (modulul 01). Artistul cu alt act: 403 de la poartă.

De sus în jos:

| Element | Text RO | Text EN | Poziție și comportament | `data-testid` |
|---|---|---|---|---|
| Bara live | (fără text) | | deasupra paginii; pagina se reîmprospătează singură când se întâmplă ceva pe alt dispozitiv (telefonul care înregistrează vocea, răspunsul organizatorului); vezi modulul 11 | |
| Legătură înapoi (doar proprietar) | „Înapoi la telecomandă” | “Back to the remote” | sub bara live, doar pentru sesiunea proprietarului; duce la `/telecomanda` | `mesaj-back-remote` |
| Supratitlu | „Pagina artistului” | “The artist's page” | antet, deasupra titlului | |
| Titlu h1 | „Andru” | “Andru” | numele artistului | |
| Subtitlu | „Artistul demo: chipul și vocea sunt ale lui, folosite cu acordul lui.” | “The demo artist: the face and the voice are his own, used with his consent.” | sub titlu | `mesaj-demo-artist` |
| Cardul | | | un singur card cu patru pași; atribut `data-state` = starea profilului (secțiunea 4.5) | `mesaj-card` |
| Titlul cardului (h2) | „Mesajul tău pentru fani” | “Your message for the fans” | prima linie a cardului | |
| Insigna de stare | vezi mai jos | | lângă titlu; text după stare | `mesaj-state` |
| Subtitlul cardului | „Un clip scurt în care îi spui cumpărătorului pe nume și îl aștepți la eveniment. Clipul e generat cu AI din portretul și vocea ta, doar cu acordul tău și doar după ce organizatorul aprobă textul.” | “A short clip in which you call the buyer by name and say you expect them at the event. The clip is generated with AI from your portrait and your voice, only with your consent and only after the organiser approves the text.” | sub titlu | |
| Avertisment „nelegat” | „HeyGen nu este legat” + „Lipsește: <lista>. Până atunci nu se trimite niciun portret și nu se generează niciun clip.” | “HeyGen is not connected” + “Missing: <list>. Until then no portrait is sent and no clip is generated.” | apare doar când lipsește cheia sau vocea; `<lista>` este lista numelor lipsă, separate prin „, ” (de ex. `HEYGEN_API_KEY, HEYGEN_VOICE_ID`); ton avertisment, rol „status” | `mesaj-not-connected` |

Insigna de stare (`mesaj-state`), după starea profilului: `no_consent` „Fără acord” (neutru) · `no_portrait` „Lipsește portretul” (neutru) · `no_sample` „Lipsește proba” (neutru) · `sample_running` „Proba se generează” (accent) · `sample_failed` „Proba nu a reușit” (roșu) · `awaiting_approval` „Așteaptă aprobarea organizatorului” (avertisment) · `approved` „Aprobat” (verde) · `rejected` „Respins” (roșu). EN: “No consent”, “Portrait missing”, “Sample missing”, “The sample is being generated”, “The sample failed”, “Waiting for the organiser's approval”, “Approved”, “Rejected”.

**Pasul 1: „1. Acordul tău” / “1. Your consent”** (secțiune cu titlu h3):
- Textul acordului, în limba paginii, ca citat (`mesaj-consent-text`): textul din secțiunea 4.7, exact.
- Fără acord dat: o căsuță „Am citit și sunt de acord.” / “I have read it and I agree.” (`mesaj-consent-box`) și butonul „Îmi dau acordul” / “I give my consent” (`mesaj-consent-give`), inactiv până se bifează căsuța și cât lucrează o acțiune. Apăsarea trimite versiunea textului de pe ecran și limba paginii.
- Cu acord dat: linia „Acord dat pe <data>, la <ora>.” / “Consent given on <date>, at <time>.” (`mesaj-consent-given`) și butonul discret „Retrage acordul” / “Withdraw consent” (`mesaj-withdraw`). Butonul deschide un dialog de confirmare cu titlul „Retragi acordul?” / “Withdraw your consent?”, textul „Portretul, proba și aprobarea se șterg de aici, iar mesajele deja generate nu se mai arată nimănui. Ca să reiei, treci din nou prin toți pașii.” / “The portrait, the sample and the approval are removed from here, and the messages already generated are no longer shown to anybody. To start again you go through every step once more.”, butonul de confirmare „Da, retrag acordul” / “Yes, withdraw it” și butonul „Renunț” / “Cancel”. După confirmare căsuța se debifează.

**Pasul 2: „2. Portretul tău” / “2. Your portrait”**:
- Indiciu: „O fotografie din față, cu chipul bine luminat. Se micșorează aici, în browser, înainte să plece. La noi nu se păstrează imaginea, doar identificatorul primit de la HeyGen.” / “A photo from the front, with the face well lit. It is made smaller here, in the browser, before it leaves. We do not keep the image, only the identifier HeyGen gives it.”
- Starea portretului (`mesaj-portrait-state`): „Portret trimis la HeyGen pe <data>, la <ora>.” / “Portrait sent to HeyGen on <date>, at <time>.” sau „Niciun portret trimis.” / “No portrait sent.”
- Buton de fișier „Alege o fotografie” / “Choose a photo” (acceptă orice imagine; `mesaj-portrait-file`). Fotografia se micșorează în browser (secțiunea 6.1). Dacă fișierul nu se poate citi ca imagine: „Fișierul nu a putut fi citit ca imagine. Alege un JPEG sau un PNG.” / “The file could not be read as an image. Choose a JPEG or a PNG.” (mesaj de eroare).
- După alegere: previzualizare (imaginea, text alternativ „Fotografia aleasă, așa cum pleacă” / “The chosen photo, as it leaves”), linia „Pregătită: <l> × <h> px, <kb> KB.” / “Ready: <w> × <h> px, <kb> KB.” (kb = octeții împărțiți la 1024, rotunjit, cel puțin 1), butonul „Trimite portretul la HeyGen” / “Send the portrait to HeyGen” (în timpul trimiterii „Se trimite…” / “Sending…”; `mesaj-portrait-send`), inactiv fără acord, fără cheie HeyGen sau în timpul trimiterii. Fără acord apare și „Bifează mai întâi acordul.” / “Tick the consent first.” După trimitere reușită previzualizarea dispare și pagina se reîmprospătează.
- Linia vocii (`mesaj-voice`): „Vocea: ” (aldin) + „Voce clonată existentă (din contul HeyGen).” / “Existing cloned voice (from the HeyGen account).” când `HEYGEN_VOICE_ID` este setat, altfel „Nicio voce setată: lipsește HEYGEN_VOICE_ID.” / “No voice set: HEYGEN_VOICE_ID is missing.” (eticheta EN: “The voice: ”).
- Înregistratorul de voce: secțiunea 3.2.

**Pasul 3: „3. Textul” / “3. The text”**:
- Indiciu: „Locurile de completat: {nume}, {eveniment} și {data}. Numele e obligatoriu. AI nu schimbă nimic din text: completează doar aceste locuri.” / “The placeholders: {nume}, {eveniment} and {data}. The name is required. AI changes nothing in the text: it only fills these places.”
- Două câmpuri text (3 rânduri, cel mult 280 de caractere, atribut `lang` ro respectiv en): „Textul în română” / “The text in Romanian” (`mesaj-text-ro`) și „Textul în engleză” / “The text in English” (`mesaj-text-en`). Sub fiecare: „Caractere: <n> din <max>” / “Characters: <n> of <max>” (n = lungimea textului scris acum, max = 280).
- Previzualizare sub fiecare câmp, doar când ziua evenimentului este cunoscută: „Așa se va auzi (nume de probă: Maria)” / “This is how it will sound (sample name: Maria)” și textul curent (chiar nesalvat) cu cele trei locuri completate (`mesaj-preview-ro`, `mesaj-preview-en`): `{nume}` = „Maria”, `{eveniment}` = numele programului zilei, `{data}` = „8 iulie 2027” (RO) / „8 July 2027” (EN).
- Butonul „Salvează textul” / “Save the text” (`mesaj-text-save`), inactiv cât nu sunt modificări sau cât lucrează o acțiune. Alături: „Textul are modificări nesalvate.” / “The text has unsaved changes.” când sunt modificări, altfel „Un text schimbat cere o probă nouă și o nouă aprobare.” / “A changed text needs a new sample and a new approval.” După salvare reușită: „Text salvat.” / “Text saved.”

**Pasul 4: „4. Proba” / “4. The sample”**:
- Indiciu: „Generarea e reală și consumă credite HeyGen. De obicei durează în jur de un minut.” / “The generation is real and uses HeyGen credits. It usually takes about a minute.”
- Linia de folosire (`mesaj-usage`): „Generări azi: <folosite> din <limită>” / “Generations today: <used> of <cap>”. Dacă s-a atins limita: avertisment „Limita zilnică de generări (<limită>) a fost atinsă. Mâine se poate din nou.” / “The limit of <cap> generations a day was reached. It works again tomorrow.” (`mesaj-cap`).
- Butonul „Generează proba” / “Generate the sample” (`mesaj-sample-start`); dacă există deja o probă: „Generează o probă nouă” / “Generate a new sample”; în timpul cererii: „Se trimite cererea…” / “Sending the request…”. Activ doar când: acordul stă, portretul e trimis, serviciul video e legat (cheie și voce), textul nu are modificări nesalvate, proba nu rulează acum și limita zilei nu e atinsă. Când lipsește acordul, portretul sau când textul e nesalvat apare „Mai întâi: acordul, portretul trimis și textul salvat.” / “First: the consent, the portrait sent and the text saved.”
- Dacă există o probă: „Ce se rostește în probă:” / “What the sample says:”, textul exact al probei (cu limba probei) și playerul de clip (secțiunea 3.4, public „artist”).
- După starea profilului: `awaiting_approval`: notă neutră „Proba e gata. Organizatorul o ascultă și hotărăște.” / “The sample is ready. The organiser listens to it and decides.”; `approved`: notă verde „Organizatorul a aprobat mesajul pe <data>. De acum, fiecare cumpărător care te alege primește clipul lui.” / “The organiser approved the message on <date>. From now on every buyer who chooses you gets their own clip.” (`mesaj-approved`); `rejected`: notă roșie „Organizatorul a respins mesajul. Motivul: <motivul>” / “The organiser rejected the message. The reason: <reason>” (`mesaj-rejected`).

La finalul cardului: eroarea ultimei acțiuni (rol „alert”, `mesaj-error`) și nota de succes (rol „status”). Textul erorii vine din tabelul de refuzuri (secțiunea 3.8). Pe durata unei acțiuni butoanele de acțiune sunt inactive („se așteaptă”).

Stări ale paginii: **gol** = `no_consent`, cu toate pașii vizibili și butoanele inactive acolo unde lipsește o condiție; **încărcare** = etichetele „Se trimite…”, „Se trimite cererea…”; **eroare** = linia `mesaj-error`; **telefon** = o coloană, fără derulare pe orizontală la 390 px; **fără drept** = 403 de la poartă pentru alt rol sau alt act.

### 3.2 Înregistratorul de voce („Mostra ta de voce”), în pasul 2 al cardului

Container `mesaj-voice-recorder`, cu atributul `data-phase` = `idle`, `recording`, `recorded` sau `sending`.

| Element | Text RO | Text EN | Comportament | `data-testid` |
|---|---|---|---|---|
| Titlu (h4) | „Mostra ta de voce” | “Your voice sample” | | |
| Notă despre demo | „Pentru demo folosim vocea pregătită dinainte, cu acordul artistului. Înregistrarea de acum rămâne ca mostră.” | “For the demo we use the voice prepared beforehand, with the artist's consent. The recording made now is kept as a sample.” | mereu vizibilă; textul RO este cerut exact de proprietar | `mesaj-voice-demo-note` |
| Indiciu | „Spune câteva secunde în română. Înregistrarea ajunge la organizator, lângă portret.” | “Speak for a few seconds. The recording reaches the organiser, next to the portrait.” | | |
| Mostra deja trimisă | „Mostra de voce a fost trimisă organizatorului pe <data>, la <ora> (<n> s).” / “The voice sample was sent to the organiser on <date>, at <time> (<n> s).” + un player audio (nume accesibil „Ascultă mostra trimisă” / “Listen to the sample that was sent”, nu se încarcă dinainte) | | se vede când există o mostră păstrată; sursa audio este ruta de citire a mostrei (secțiunea 5.6) cu parametrul `v` = momentul înregistrării, ca browserul să nu o țină în memorie veche | `mesaj-voice-sent`, `mesaj-voice-saved-audio` |
| Fără mostră | „Nicio mostră de voce trimisă.” / “No voice sample sent.” | | | `mesaj-voice-none` |
| În timpul înregistrării | indicator de nivel (rol „meter”, nume „Nivelul microfonului” / “Microphone level”, 0 până la 100) și „Se înregistrează: <s> s din <max>” / “Recording: <s> s of <max>” (max = 10) | | nivelul se citește din microfon, niciodată nu se redă pe difuzoare; secundele se numără la fiecare 200 ms; la 10 secunde înregistrarea se oprește singură | `mesaj-voice-live` |
| După înregistrare | „Înregistrare de <s> s, gata de trimis. Ascult-o întâi.” / “A recording of <s> s, ready to send. Listen to it first.” + player audio cu controale (nume „Ascultă înregistrarea de acum” / “Listen to this recording”) | | nimic nu pornește singur | `mesaj-voice-take`, `mesaj-voice-take-audio` |
| Buton început | „Înregistrează vocea” / “Record the voice”; după o înregistrare: „Înregistrează din nou” / “Record again” | | primar când nu e nicio înregistrare, secundar altfel; inactiv în timpul trimiterii | `mesaj-voice-start` |
| Buton oprire | „Oprește înregistrarea” / “Stop recording” | | apare în locul butonului de început cât înregistrează | `mesaj-voice-stop` |
| Buton trimitere | „Trimite organizatorului” / “Send to the organiser” (în timpul trimiterii „Se trimite…” / “Sending…”) | | apare după o înregistrare; inactiv fără acord sau în timpul trimiterii | `mesaj-voice-send` |
| Fără acord | „Înregistrarea se trimite doar după ce bifezi acordul.” / “The recording is sent only after you tick the consent.” | | se vede cât acordul lipsește | |
| Succes | „Mostra de voce a ajuns la organizator.” / “The voice sample reached the organiser.” | | | `mesaj-voice-note` |
| Erori | „Microfonul nu a putut fi folosit. Dă-i voie paginii să îl folosească și încearcă din nou.” / “The microphone could not be used. Allow the page to use it and try again.” (permisiune refuzată); „Browserul acesta nu poate înregistra sunet.” / “This browser cannot record sound.”; „Nu s-a înregistrat nimic. Încearcă din nou.” / “Nothing was recorded. Try again.” (înregistrare goală); la eroare de trimitere, textul refuzului (secțiunea 3.8) | | rol „alert” | `mesaj-voice-error` |

Microfonul se eliberează în clipa în care înregistrarea se oprește sau pagina se închide.

### 3.3 `/consola/mesaj-artist`: consola organizatorului

Titlul paginii în filă: „Mesajul artistului”. Accesul: organizator și proprietar (secțiunea 2). Intrarea din meniul consolei: grupul „Fani și conținut”, elementul „Mesajul artistului” / “Artist message” (modulul 03); titlul h1 este același.

De sus în jos:

| Element | Text RO | Text EN | Comportament | `data-testid` |
|---|---|---|---|---|
| Antet | titlu „Mesajul artistului”; subtitlu „Nimic nu ajunge la un cumpărător fără două lucruri: acordul artistului și aprobarea ta. Aprobi textul exact așa cum e scris; AI completează doar numele, evenimentul și data.” (cu legătura „Despre această pagină” care desfășoară explicația standard, modulul 03) | “Artist message”; “Nothing reaches a buyer without two things: the artist's consent and your approval. You approve the text exactly as written; AI only fills in the name, the event and the date.” (“About this page”) | | |
| Avertisment „nelegat” | la fel ca în 3.1 | la fel | apare când lipsește cheia sau vocea | `mesaj-not-connected` |
| Rând de cifre | patru cifre, fiecare cu legătură de ancoră: „Artiști” (număr = 2) → `#mesaj-artisti`; „Proba aprobată, la echipe” (număr = rânduri din lista echipelor) → `#mesaj-echipe`; „Clipurile cumpărătorilor” (număr = clipuri) → `#mesaj-clipuri`; „Așteaptă textul” (număr = bilete care așteaptă) → `#mesaj-clipuri` | “Artists”; “The approved sample, with the teams”; “The buyers' clips”; “Waiting for the text” | | |
| Panou lateral „Detalii și acțiuni” / “Details and actions” | cardul „Folosirea de azi” / “Today's use” cu linia „Generări azi: <folosite> din <limită>” (`mesaj-usage`), o bară de progres (folosite împărțit la limită; cu limita 0 bara este plină), la limită atinsă avertismentul „Limita zilnică de generări (<limită>) a fost atinsă. Mâine se poate din nou.” (`mesaj-cap`) și textul „Fiecare generare consumă credite HeyGen. Limita se schimbă din HEYGEN_DAILY_CAP.” / “Every generation uses HeyGen credits. The limit is changed with HEYGEN_DAILY_CAP.” | | pe ecran lat în dreapta, pe telefon sub conținut | `mesaj-usage-card` |
| Cardul „Cine scrie textul” / “Who writes the text” | titlu h2, comutatorul cu două opțiuni (secțiunea de mai jos) | | | `mesaj-source-card` |
| Secțiunea „Artiști” / “Artists” (`#mesaj-artisti`) | câte un card pe artist (Andru, apoi Playboi Carti) | | | `mesaj-artist-<slug>` cu `data-state` |
| Secțiunea „Proba aprobată, la echipe” (`#mesaj-echipe`) | lista echipelor | | | `mesaj-teams` |
| Secțiunea „Clipurile cumpărătorilor” (`#mesaj-clipuri`) | notă despre bilete care așteaptă, lista clipurilor | | | |

**Cardul „Cine scrie textul”.** Comutator segmentat (`mesaj-source`, cu `data-value` = `template` sau `session`; nume „Sursa textului pentru clipurile cumpărătorilor” / “Source of the text for the buyers' clips”): „Textul aprobat” / “The approved text” (`mesaj-source-template`) și „Asistentul din sesiune” / “The assistant in the session” (`mesaj-source-session`); opțiunea aleasă are `aria-checked` adevărat. Alegerea se salvează imediat și se poate lua înapoi la fel. Eroare: `mesaj-source-error`. Lipsa cheii punții: avertisment „Legătura cu sesiunea nu este configurată (lipsește SCENA_BRIDGE_KEY). Până atunci se folosește textul aprobat, orice ai alege aici.” / “The link to the session is not configured (SCENA_BRIDGE_KEY is missing). Until then the approved text is used, whatever you choose here.” (`mesaj-source-off`). Explicația „Despre această alegere” / “About this choice” conține: „Când alegi asistentul, textul mesajului fiecărui cumpărător îl scrie asistentul AI din sesiunea de lucru a proprietarului, în limitele de mai jos. Dacă sesiunea nu răspunde în 40 de secunde, se folosește textul aprobat.” / “When you choose the assistant, the text of each buyer's message is written by the AI assistant in the owner's work session, within the limits below. If the session does not answer within 40 seconds, the approved text is used.”; „Limitele: între 20 și 280 de caractere, un singur rând, cu prenumele cumpărătorului și cu data de pe bilet, fără adrese web, fără „@” și fără alte cifre decât cele din dată. Sesiunea trimite doar text; clipul îl generează tot aplicația. Probele și clipurile pregătite dinainte folosesc mereu textul aprobat.” / “The limits: between 20 and 280 characters, a single line, with the buyer's first name and the date on the ticket, no web addresses, no "@" and no digits other than those of the date. The session sends text only; the clip is still generated by the app. Samples and clips prepared ahead always use the approved text.”; și, doar când puntea e configurată: „Sesiunea trebuie să fie deschisă, iar Mac-ul proprietarului treaz. Altfel fiecare mesaj așteaptă 40 de secunde și apoi folosește textul aprobat.” / “The session must be open and the owner's Mac awake. Otherwise each message waits 40 seconds and then uses the approved text.”

**Cardul unui artist selectabil (Andru)** (`mesaj-artist-andru`, `data-state` = starea profilului). De sus în jos:
1. Titlul „Andru”, insigna „artistul demo” / “the demo artist”, insigna de stare (`mesaj-state`, aceleași texte ca în 3.1; tonuri la fel).
2. „Acord” / “Consent”: linia (`mesaj-consent-line`) „Dat de <cine> pe <data>, la <ora> (versiunea <versiune>).” / “Given by <who> on <date>, at <time> (version <version>).” unde `<cine>` este rolul scris în cuvinte: „artist” / “the artist”, „proprietar” / “the owner”, „organizator” / “the organiser” (numele nu se păstrează, doar rolul); sau „Artistul nu și-a dat acordul.” / “The artist has not given consent.” Cu acord, o explicație desfășurabilă „Textul acordului” / “The consent text” cu textul păstrat la momentul acordului.
3. „Ce a trimis artistul” / “What the artist sent” (`mesaj-material`, cu `data-portrait` = `yes` sau `no` și `data-voice` = `yes` sau `no`): când a sosit portretul sau vocea, notă „Artistul Andru a trimis materialele.” / “Artist Andru sent the material.” (`mesaj-material-notice`); „Portretul a sosit pe <data>, la <ora>.” / “The portrait arrived on <date>, at <time>.” sau „Portretul nu a sosit încă.” / “The portrait has not arrived yet.”; „Mostra de voce a sosit pe <data>, la <ora> (<n> s).” / “The voice sample arrived on <date>, at <time> (<n> s).” (`mesaj-material-voice`) cu un player audio (nume „Ascultă mostra de voce a artistului” / “Listen to the artist's voice sample”, `mesaj-material-audio`) și nota „Pentru demo folosim vocea pregătită dinainte, cu acordul artistului. Înregistrarea de acum rămâne ca mostră.”, sau „Mostra de voce nu a sosit încă.” / “The voice sample has not arrived yet.”
4. „Textul” / “The text”: cele două texte salvate (RO și EN), ca citate.
5. „Proba” / “The sample”: dacă există, „Ce se rostește în probă:” + textul probei + playerul de clip (public „organizator”); altfel „Nicio probă pentru textul și portretul de acum.” / “No sample for the text and the portrait as they are now.”
6. Linia deciziei (`mesaj-decision`), când există: „Aprobat de <cine> pe <data>, la <ora>.” / “Approved by <who> on <date>, at <time>.” sau „Respins de <cine> pe <data>, la <ora>. Motivul: <motiv>” / “Rejected by <who> on <date>, at <time>. The reason: <reason>”.
7. Butoanele deciziei, doar în stările `awaiting_approval`, `approved`, `rejected`: „Aprobă” / “Approve” (`mesaj-approve`; ascuns când decizia este deja „aprobat”); „Respinge” / “Reject” (`mesaj-reject`, secundar; ascuns când decizia este deja „respins” sau când câmpul de motiv e deschis). Nici una nu cere confirmare (o decizie se poate lua din nou). „Respinge” deschide câmpul „Motivul respingerii” / “Reason for the rejection” (`mesaj-reject-reason`, 2 rânduri, cel mult 300 de caractere, obligatoriu) și butoanele „Trimite respingerea” / “Send the rejection” (`mesaj-reject-send`, roșu, inactiv cât motivul e gol) și „Renunț” / “Cancel”. Eroarea (rol „alert”): `mesaj-org-error`.
8. Alegerea destinațiilor: în starea `approved`, grupul „Unde merge proba aprobată” / “Where the approved sample goes” (`mesaj-destinations`, cu `data-value` = destinațiile bifate separate prin virgulă, în ordinea fixă `thanks,content,promo`), cu textul „Poți bifa mai multe. De aici nu se publică nimic, nicăieri.” / “You can tick several. Nothing is published anywhere from here.” Trei căsuțe (`mesaj-dest-thanks`, `mesaj-dest-content`, `mesaj-dest-promo`), fiecare cu eticheta și nota ei: „Mesajele de mulțumire pentru cumpărători” / “Thank-you messages for buyers” cu nota „Fiecare cumpărător care alege artistul primește un clip cu prenumele lui.” / “Every buyer who picks the artist gets a clip with their first name.” (debifat: „Debifat: cumpărătorii nu mai primesc clipuri noi.” / “Unticked: buyers get no new clips.”); „Echipa de conținut” / “The content team” cu nota „Echipa de conținut găsește proba aprobată în lista de mai jos.” / “The content team finds the approved sample in the list below.”; „Promovare” / “Promotion” cu nota „Promovarea găsește proba aprobată în lista de mai jos.” / “Promotion finds the approved sample in the list below.” Fiecare bifare se salvează imediat. Eroare: `mesaj-dest-error`. În starea `awaiting_approval` în locul grupului apare „Destinațiile se aleg după ce aprobi proba.” / “The destinations are chosen after you approve the sample.” În celelalte stări nu apare nimic.
9. „Clientul demo” / “The demo client” (bloc cu pas): „Următorul cumpărător inventat se va numi <prenume>: numele vine dintr-un contor, deci se știe dinainte. Clipul lui poate fi generat acum, ca să fie gata la cumpărare. Dacă altcineva cumpără între timp, clipul rămâne nefolosit.” / “The next invented buyer will be called <name>: the name comes from a counter, so it is known ahead. Their clip can be generated now, so it is ready at the purchase. If somebody else buys in between, the clip stays unused.” Dacă există deja un clip pregătit pentru acel cumpărător (`mesaj-prepared`): „Clipul pentru <prenume> e cerut. Starea lui:” / “The clip for <name> was requested. Its status:” + player. Altfel butonul „Pregătește mesajul pentru clientul demo” / “Prepare the message for the demo client” (`mesaj-prepare`; în timpul cererii „Se trimite cererea…”), inactiv când artistul nu e `approved`, când limita zilei e atinsă sau când serviciul video nu e legat; când artistul nu e aprobat apare „Se poate după ce aprobi mesajul.” / “Possible once you approve the message.” Eroarea: `mesaj-prepare-error`.
10. Legătura „Deschide pagina artistului” / “Open the artist's page” → `/artist/<slug>`.

**Cardul unui artist închis (Playboi Carti)** (`mesaj-artist-playboi-carti`): titlul, insigna de stare „Așteaptă acordul artistului” / “Waiting for the artist's consent” (neutră) și textul „Fără acordul artistului nu există portret, voce sau clip. Rândul rămâne închis.” / “Without the artist's consent there is no portrait, voice or clip. The row stays closed.” Fără butoane.

**Secțiunea „Proba aprobată, la echipe”** (`mesaj-teams`): pentru fiecare artist care are probă și decizie, câte un rând pentru fiecare destinație bifată în afară de „Mesajele de mulțumire” (adică „Echipa de conținut” și „Promovare”): card (`mesaj-team-content` sau `mesaj-team-promo`) cu titlul destinației, insigna „Nu se publică nicăieri” / “Not published anywhere”, linia „<echipa>: proba aprobată a artistului <nume>, din <data>.” / “<team>: the approved sample of artist <name>, from <date>.” (data deciziei, doar data) și textul probei. Când nu există niciun rând: „Nicio echipă nu a primit proba.” / “No team has received the sample.” (`mesaj-teams-none`).

**Secțiunea „Clipurile cumpărătorilor”**: dacă există bilete care au ales un artist și nu au clip: notă neutră (`mesaj-waiting`) „Un cumpărător a ales un artist care nu e aprobat încă. Nu s-a generat nimic pentru el.” / “One buyer chose an artist who is not approved yet. Nothing was generated for them.” (la 1) sau „Cumpărători care au ales un artist neaprobat încă: <n>. Nu s-a generat nimic pentru ei.” / “Buyers who chose an artist not approved yet: <n>. Nothing was generated for them.” Fără clipuri: stare goală „Niciun clip încă.” / “No clip yet.” Altfel, un card pentru fiecare clip de cumpărător, cel mai nou primul (`mesaj-buyer-clip`, cu `data-status` = starea jobului): „Pentru <prenume>” / “For <name>”; insigna de stare (`Se scrie textul` / `În coadă` / `Se generează` / `Gata` / `Nereușit`; EN “Text being written” / “Queued” / “Generating” / “Ready” / “Failed”); insigna „pregătit dinainte” / “prepared ahead” când clipul a fost făcut dinainte; insigna sursei textului (`mesaj-clip-source`, cu `data-source` = `template`, `session` sau `waiting`): „Text: cel aprobat” / “Text: the approved one”, „Text: scris de asistentul din sesiune” / “Text: written by the assistant in the session”, „Text: se așteaptă sesiunea” / “Text: waiting for the session”; linia „<artist> · Cerut pe <data>, la <ora>” (EN “Requested on <date>, at <time>”) urmată de „ · ” și codul biletului ca legătură către `/bilet/<cod>` sau „biletul nu e cumpărat încă” / “the ticket is not bought yet”; când textul așteaptă sesiunea: „Dacă sesiunea nu trimite nimic la timp, se rostește textul aprobat, cel de mai jos.” / “If the session sends nothing in time, the approved text below is spoken.”; textul clipului (`mesaj-clip-script`); apoi rândul clipului: dacă starea este „gata”, doar butonul „Arată clipul” / “Show the clip” (adresa de redare se cere abia la apăsare); în orice altă stare, playerul de clip (secțiunea 3.4, public „organizator”).

Stări ale paginii: **gol** (niciun clip, nicio echipă, artist fără acord); **încărcare** (schelet de pagină cât se citește magazia); **eroare** (mesajele din 3.8 pe butoanele de acțiune); **telefon** (cardurile pe o coloană, fără derulare pe orizontală la 390 px; panoul lateral sub conținut); **fără drept** (403 de la poartă, pentru artist, client, echipă, post, marketing). Pagina se reîmprospătează singură la evenimentele din 3.7 și când un clip își schimbă starea.

### 3.4 Playerul de clip (componentă comună: artist, organizator, cumpărător)

Primește id-ul jobului, starea cu care a fost desenată pagina, cine a scris textul și publicul („artist”, „organizator”, „cumpărător”). Cât jobul așteaptă textul, e în coadă sau se generează, întreabă ruta de status (secțiunea 5.6) la fiecare 4 secunde; nu folosește socket și nu animă nimic ca să pară progres: scrie doar ce a spus serviciul. La prima întrebare întreabă imediat. Când starea se schimbă în „gata” sau „nereușit”, sau când textul a sosit (starea trece din „se scrie textul”), pagina serverului se reîmprospătează. Nu mai întreabă după „gata”, „nereușit” sau „reținut”.

| Starea răspunsului | Ce se vede | `data-testid` / atribute |
|---|---|---|
| `awaiting_script` | notă (ton accent, `aria-live` politicos): „Textul mesajului se scrie acum. Dacă nu sosește în 40 de secunde, se folosește textul aprobat de organizator.” / “The text of the message is being written now. If it does not arrive within 40 seconds, the text approved by the organiser is used.” | `mesaj-clip`, `data-status="awaiting_script"` |
| `queued` | „Cererea a plecat spre HeyGen. Așteaptă să fie preluată.” / “The request went to HeyGen. Waiting for it to be picked up.” | `data-status="queued"` |
| `processing` | „HeyGen generează clipul. Starea se verifică la câteva secunde.” / “HeyGen is generating the clip. The status is checked every few seconds.” | `data-status="processing"` |
| `ready` cu adresă | elementul video cu controale, redare inline, `preload` de metadate, poster (dacă serviciul a dat unul), nume accesibil „Mesaj video de la <nume>” / “Video message from <name>”; sub el insigna „Mesaj generat cu AI, cu acordul artistului” / “Message generated with AI, with the artist's consent” (`mesaj-ai-label`); dacă textul a fost scris de sesiune, linia „Text scris de asistentul AI, în limitele aprobate de organizator” / “Text written by the AI assistant, within the limits approved by the organiser” (`mesaj-script-by`). Videoul nu pornește singur. Dacă adresa a expirat cât pagina stă deschisă (eroare de încărcare a videoului), se cere o adresă nouă, o singură dată. | `mesaj-clip`, `data-status="ready"` (figură) |
| `ready` fără adresă încă | „Clipul e gata. Se cere adresa de redare…” / “The clip is ready. Asking for the playback address…” | `data-status="ready"` |
| `ready`, dar serviciul nu a dat adresă acum | avertisment „Clipul e gata, dar HeyGen nu a dat acum o adresă de redare.” / “The clip is ready, but HeyGen gave no playback address just now.” și butonul „Încearcă din nou” / “Try again” (cere din nou starea) | `data-status="ready"` |
| `failed` | public „cumpărător”: „Mesajul nu a putut fi generat. Nu îți arătăm nimic în locul lui.” / “The message could not be generated. We show nothing in its place.”; alt public: „Generarea nu a reușit. <cod>: <mesaj>” / “The generation failed. <code>: <message>” (cele două părți, fiecare doar dacă există) | `data-status="failed"`, ton roșu |
| `withheld` | „Clipul nu se mai arată: acordul a fost retras sau aprobarea nu mai e valabilă.” / “The clip is no longer shown: the consent was withdrawn or the approval no longer stands.” | `data-status="withheld"`, ton avertisment |

### 3.5 Mesajul pe pagina biletului (`/bilet/<cod>`)

Un card pe pagina „Biletul meu” (modulul [25](25-bilet-locatie.md)), imediat sub cardul cu datele biletului. Pagina serverului, înainte de a desena, face ca un clip care a așteptat sesiunea peste termen să primească textul aprobat (secțiunea 5.7), dacă apelantul are voie să vadă biletul; o eroare la acest pas nu ascunde biletul.

Cardul (`ticket-mesaj`, cu `data-kind` = `awaiting`, `withdrawn` sau `clip`, iar la `clip` și `data-status` = starea jobului):
- **Fără alegere** (biletul nu are artist ales: bilet vechi, cumpărat în afara demo-ului): cardul nu există deloc (nu se desenează nimic).
- Titlul h2 (id `mesaj-bilet`): „Se scrie mesajul tău” / “Your message is being written” când jobul așteaptă textul; „Mesajul tău se pregătește” / “Your message is being prepared” când e în coadă sau se generează; în orice altă stare „Mesajul tău de la <artist>” / “Your message from <artist>”.
- `awaiting` (artistul ales nu e aprobat sau nu are „mesajele de mulțumire” ca destinație): „Ai ales <artist>. Mesajul vine după ce organizatorul îl aprobă. Până atunci nu se generează nimic.” / “You chose <artist>. The message comes after the organiser approves it. Until then nothing is generated.” Nu există clip și nu există videoclip pe pagină. Cât timp nu se poate începe, pagina se reîmprospătează singură la fiecare 10 secunde. Când se poate începe (artistul e aprobat și are destinația „mesajele de mulțumire”) apare „Mesajul a fost aprobat. Se cere generarea…” / “The message was approved. Asking for the generation…” (ton accent) și se cere o singură dată clipul biletului; la refuz apare un avertisment cu textul refuzului (`ticket-mesaj-refused`); apoi pagina se reîmprospătează.
- `withdrawn` (artistul și-a retras acordul): „<artist> și-a retras acordul. Mesajul nu se mai arată.” / “<artist> withdrew their consent. The message is no longer shown.” (nu se desenează playerul).
- `clip`: dacă jobul este pregătit dinainte, o linie (`ticket-mesaj-prepared`, cu `data-premade="true"` când clipul a fost făcut din telecomandă pentru prenumele clientului demo): „Mesajul a fost pregătit dinainte de organizator, pentru numele tău.” / “The message was prepared ahead by the organiser, for your name.” sau, pentru clipul din telecomandă, „Mesajul a fost pregătit dinainte de artist, pentru prenumele tău.” / “The message was prepared ahead by the artist, for your first name.”; apoi playerul din 3.4 (public „cumpărător”). Pagina desenată de server nu conține adresa clipului: playerul o cere singur.

### 3.6 Alegerea artistului la cumpărare (contract cu modulul 24)

Formularul de cumpărare demo (`/demo/client`) și pasul de coș al magazinului (modulul [24](24-magazin-cos-plata.md)) conțin același grup de alegere; le descrie modulul 24, aici sunt doar valorile care leagă de acest modul:
- Grup (`buy-artist`), legendă „Artistul tău preferat” / “Your favourite artist”, indiciu „Alegerea e obligatorie. După cumpărare primești un mesaj video scurt de la artist, generat cu AI, cu acordul lui.” / “The choice is required. After the purchase you get a short video message from the artist, generated with AI, with their consent.”
- Câte o opțiune radio (nume de câmp `artist`) pentru fiecare nume din lista artiștilor: `buy-artist-andru` (activă, obligatorie, nebifată implicit, cu insigna „artistul demo” / “the demo artist”) și `buy-artist-playboi-carti` (inactivă, cu insigna „Așteaptă acordul artistului” / “Waiting for the artist's consent”).
- Fără alegere, browserul nu trimite formularul; dacă verificarea browserului este ocolită, serverul refuză cu „Alege artistul tău preferat.” / “Choose your favourite artist.” și nu se cumpără nimic.
- Coșul cere și prenumele (câmp text, `first_name`, cel mult 40 de caractere, obligatoriu) și păstrează cele două răspunsuri cu coșul (secțiunea 4.4); pagina de plată arată „Mesaj de la <artist> pentru <prenume>, pe bilet.” (`pp-pick`). Răspunsurile devin alegerea biletului în clipa plății.

### 3.7 Notificările care ajung singure pe ecrane

Operațiile din acest modul scriu în jurnal (secțiunea 4.8); ecranele află din fluxul live (modulul [11](11-mesaje-jurnal.md) și modulul [02](02-magazie-date.md), secțiunea de notificări). Titlurile și detaliile sunt cele din tabel (RO; engleza vine din glosarul de notificări al modulului 11):

| Eveniment | Organizator | Artistul acelui act | Cumpărătorul (doar pe biletul lui) |
|---|---|---|---|
| `mesaj.material_sent` | „Artistul <nume> a trimis materialele” / „A sosit portretul.” sau „A sosit mostra de voce, <n secundă\|secunde>.” → `/consola/mesaj-artist` | tăcut | nimic |
| `mesaj.sample_ready` | „Proba artistului <nume> e gata” / „Ascult-o și hotărăște: aprobi sau respingi.” → `/consola/mesaj-artist` | „Proba ta e gata” / „O vede și organizatorul. Aprobarea e a lui.” → `/artist/<act>` | nimic |
| `mesaj.approved` | „Mesajul artistului <nume> a fost aprobat” / „Merge la mesajele de mulțumire pentru cumpărători. Alege și alte destinații, dacă vrei.” | „Organizatorul a aprobat mesajul tău” / „De acum cumpărătorii care te aleg primesc mesajul.” | nimic |
| `mesaj.rejected` | „Mesajul artistului <nume> a fost respins” / „Artistul vede motivul pe pagina lui.” | „Organizatorul a respins mesajul tău” / „Motivul e pe pagina ta.” | nimic |
| `mesaj.clip_ready` | „Clipul unui cumpărător e gata” / „Mesajul de la <nume>, pregătit dinainte.” (clip făcut dinainte) sau „Mesajul de la <nume> a ajuns pe biletul lui.” | nimic | „Ai un mesaj de la <nume>” / „E pe biletul tău. Mesaj generat cu AI, cu acordul artistului.” → `/bilet/<cod>`, doar când codul din eveniment este biletul lui |
| `mesaj.destinations` | „Destinațiile probei aprobate” / eticheta din eveniment (cel mult 140 de caractere) | nimic | nimic |
| `mesaj.picked`, `mesaj.premade_attached`, `mesaj.consent_given`, `mesaj.consent_withdrawn`, `mesaj.text_changed`, `mesaj.generation_asked`, `mesaj.script_source_changed`, `mesaj.script_received`, `mesaj.script_fallback` | tăcut (pagina doar își recitește datele) | tăcut pentru actul propriu | nimic |

Cumpărătorul nu este niciodată numit în notificările organizatorului. `<nume>` este numele din lista artiștilor („Andru”). Un clip eșuat nu este anunțat ca gata.

### 3.8 Textele de refuz (după codul răspunsului)

Un refuz are forma `{ ok: false, code, detail }`. Pe ecran, textul se alege după `code`; un cod fără propoziție proprie primește „Nu a mers (<detaliu>).” / “It did not work (<detail>).”, unde `<detaliu>` este `detail` sau, dacă e gol, codul. `detail` este: pentru `NOT_CONNECTED` lista numelor lipsă separate prin „, ”; pentru `CAP_REACHED` limita zilei; pentru `HEYGEN_ERROR` „<cod>: <mesaj>” (sau doar `<cod>` când serviciul nu a dat mesaj); altfel gol.

| Cod | Text RO | Text EN |
|---|---|---|
| `NEAUTORIZAT` | Rolul tău nu are voie să facă asta. | Your role may not do this. |
| `READ_ONLY` | Cue Drop este în modul doar-citire: nimic nu se salvează și nimic nu se generează. | The stage is in read-only mode: nothing is saved and nothing is generated. |
| `AI_OFF` | Comutatorul „model oprit” e pus: nu se generează nimic până când proprietarul îl scoate. | The "model off" switch is on: nothing is generated until the owner turns it off. |
| `NOT_CONNECTED` | HeyGen nu este legat. Lipsește: <detaliu>. | HeyGen is not connected. Missing: <detail>. |
| `CAP_REACHED` | Limita zilnică de generări (<detaliu>) a fost atinsă. Mâine se poate din nou. | The limit of <detail> generations a day was reached. It works again tomorrow. |
| `HEYGEN_ERROR` | HeyGen a refuzat cererea (<detaliu>). | HeyGen refused the request (<detail>). |
| `NO_CONSENT` | Fără acordul artistului nu se trimite și nu se generează nimic. | Without the artist's consent nothing is sent and nothing is generated. |
| `CONSENT_STALE` | Textul acordului s-a schimbat. Citește-l din nou și bifează iar. | The consent text has changed. Read it again and tick it once more. |
| `NO_PORTRAIT` | Lipsește portretul trimis la HeyGen. | The portrait sent to HeyGen is missing. |
| `PORTRAIT_TOO_BIG` | Fotografia e prea mare, chiar și micșorată. | The photo is too large, even after it was made smaller. |
| `PORTRAIT_NOT_JPEG` | Portretul trebuie să fie un JPEG. | The portrait must be a JPEG. |
| `SAMPLE_RUNNING` | Proba se generează deja. Așteaptă să se termine. | The sample is already being generated. Wait for it to finish. |
| `NO_SAMPLE` | Nu există o probă gata pentru textul și portretul de acum. | There is no ready sample for the text and the portrait as they are now. |
| `NO_EVENT` | Biletul de o zi lipsește, deci nu se știu evenimentul și data. | The one-day ticket is missing, so the event and the date are not known. |
| `NO_NAME` | Cumpărătorul nu are un prenume care să poată fi rostit. | The buyer has no first name that can be spoken. |
| `NOT_APPROVED` | Organizatorul nu a aprobat încă mesajul artistului. | The organiser has not approved the artist's message yet. |
| `NOT_FOR_BUYERS` | Organizatorul nu a ales mesajele de mulțumire pentru cumpărători ca destinație. | The organiser has not chosen the thank-you messages for buyers as a destination. |
| `BAD_DESTINATION` | Destinația nu există. | That destination does not exist. |
| `REASON_REQUIRED` | Scrie motivul respingerii, ca artistul să știe ce să schimbe. | Write the reason for the rejection, so the artist knows what to change. |
| `ARTIST_REQUIRED` | Alege artistul tău preferat. | Choose your favourite artist. |
| `ARTIST_NOT_AVAILABLE` | Artistul acesta nu poate fi ales: așteaptă acordul lui. | This artist cannot be chosen: their consent is awaited. |
| `TEXT_TOO_SHORT` | Textul e prea scurt. | The text is too short. |
| `TEXT_TOO_LONG` | Textul e prea lung. | The text is too long. |
| `TEXT_BAD_PLACEHOLDER` | Textul are un loc de completat necunoscut. Sunt permise doar {nume}, {eveniment} și {data}. | The text has an unknown placeholder. Only {nume}, {eveniment} and {data} are allowed. |
| `TEXT_NO_NAME` | Textul trebuie să spună numele cumpărătorului: pune {nume}. | The text must say the buyer's name: put {nume} in it. |
| `VOICE_EMPTY` | Înregistrarea e goală. Înregistrează din nou. | The recording is empty. Record again. |
| `VOICE_TOO_BIG` | Înregistrarea e prea mare. Ajung câteva secunde. | The recording is too large. A few seconds are enough. |
| `VOICE_BAD_TYPE` | Înregistrarea nu e într-un format audio cunoscut. | The recording is not in a known audio format. |
| `NO_VOICE` | Nu există o mostră de voce. | There is no voice sample. |

Codurile fără propoziție proprie (primesc „Nu a mers (<cod>).”): `BAD_LANG`, `NO_PICK`, `ALREADY_FAILED`, `NAME_REQUIRED`, `BAD_SCRIPT_SOURCE`, `START_LOST`. Mesajele din domeniu (de exemplu „Textul are cel puțin 20 de caractere.”, date la MSA-04) nu se arată pe ecran: ecranul arată doar propoziția codului.

## 4. Date

Entitățile generale (bilete, comenzi, fani, jurnal, contoare, comutatoare) sunt definite în [../04-date.md](../04-date.md) și în modulul [02](02-magazie-date.md). Aici sunt doar înregistrările pe care le citește și le scrie acest modul. Toate trăiesc într-o singură colecție, `mesaj_artist` (modulul 02, secțiunea 4); cheia arată felul înregistrării. Nicio înregistrare nu conține imaginea portretului, vreo adresă de redare, vreo cheie secretă sau vreun alt text decât cele de mai jos.

### 4.1 Colecția `mesaj_artist`: chei și feluri de înregistrări

| Cheie | Fel (`kind`) | Câte | Sens |
|---|---|---|---|
| `profile:<artist>` | `profile` | cel mult una pe artist selectabil | profilul artistului: acord, portret, texte, probă, decizie |
| `clip:<id>` | `clip` | câte una pe generare cerută | un job de generare: proba sau clipul unui cumpărător |
| `pick:<cod de bare>` | `pick` | una pe bilet | artistul ales de cumpărător pentru biletul lui |
| `usage:<zi>` | `usage` | una pe zi (UTC) | câte generări s-au cerut în ziua aceea |
| `settings` | `settings` | cel mult una | cine scrie textul clipurilor cumpărătorilor |
| `voice:<artist>` | `voice` | cel mult una pe artist | mostra de voce înregistrată pe pagină |
| `cartpick:<id coș>` | `cart_pick` | una pe coș | răspunsurile din coș (prenume, artist) până la plată |

Citirea nu scrie niciodată: un artist pe care nimeni nu l-a atins se citește ca profil gol (fără acord, fără portret, textele implicite, fără probă, fără decizie, `updated_at` gol), deci o pornire de la zero și o resetare nu cer nicio semănare. Un set de chei lipsă (`settings`) se citește ca `template`. La resetarea datelor demo (modulul [04](04-start-reset.md)) toată colecția se golește, în grupul „Studio și mesajul artistului” (modulul 04, secțiunea 4.16).

### 4.2 Profilul (`profile`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `kind` | text | da | `profile` | `profile` |
| `slug` | text | da | identificatorul artistului din lista artiștilor | `andru` |
| `name` | text | da | numele afișat | `Andru` |
| `consent` | obiect sau gol | da | acordul: `by`, `at`, `version`, `text` | vezi mai jos |
| `portrait` | obiect sau gol | da | `asset_id` (identificatorul dat de serviciul video), `uploaded_at`, `by` | `{asset_id: "asset-1", uploaded_at: "2026-12-03T10:00:00.000Z", by: "artist:andru"}` |
| `voice_id` | text sau gol | da | vocea cu care s-a făcut ultima probă (identificator al serviciului video) | `voice-test` |
| `texts` | obiect `{ro, en}` | da | textul în fiecare limbă, cu locurile de completat încă în el | secțiunea 4.7 |
| `sample_id` | text sau gol | da | jobul probei pe care o vede organizatorul; gol când nu există probă pentru textul și portretul de acum | |
| `decision` | obiect sau gol | da | decizia organizatorului: `status` (`approved` sau `rejected`), `by`, `at`, `reason` (gol la aprobare), `destinations` (listă; lipsește la o decizie la care nimeni nu a ales) | `{status: "approved", by: "organizator", at: "...", reason: null}` |
| `updated_at` | text (moment ISO) | da | ultima scriere; gol la profilul necitit din magazie | |

Acordul: `by` este rolul care a apăsat (`artist:andru`, `owner`); `at` momentul; `version` versiunea textului (secțiunea 4.7); `text` textul exact din limba în care a fost citit.

### 4.3 Jobul de generare (`clip`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `kind` | text | da | `clip` | |
| `id` | text (uuid) | da | identificatorul jobului; și cheia de idempotență a cererii către serviciul video | |
| `purpose` | text | da | `sample` (proba artistului) sau `buyer` (clipul unui cumpărător, inclusiv cele făcute dinainte) | `buyer` |
| `artist` | text | da | slug-ul artistului | `andru` |
| `lang` | text | da | `ro` sau `en`: limba în care se rostește | `ro` |
| `script` | text | da | cuvintele care se rostesc: textul aprobat cu locurile completate, nimic altceva (sau textul sesiunii) | „Salut, Maria! Sunt Andru. …” |
| `voice_id` | text | da | vocea folosită | `voice-test` |
| `asset_id` | text | da | identificatorul portretului la serviciul video | `asset-1` |
| `status` | text | da | `awaiting_script`, `queued`, `processing`, `ready`, `failed` | `queued` |
| `video_id` | text sau gol | da | identificatorul videoului la serviciul video, după ce a preluat jobul | `video-1` |
| `requested_by` | text | da | cine a cerut (`artist:andru`, `owner`, `organizator`, `client`) | |
| `created_at` | text (moment ISO) | da | când s-a rezervat jobul | |
| `started_at` | text sau gol | da | când a preluat serviciul jobul | |
| `ready_at` | text sau gol | da | când a spus serviciul că e gata | |
| `failed_at` | text sau gol | da | când a eșuat | |
| `failure` | obiect sau gol | da | `code` și `message` ale eșecului | `{code: "face_not_found", message: "No face detected."}` |
| `barcode` | text sau gol | da | biletul căruia îi aparține (gol la proba artistului și la un clip făcut dinainte, până cumpără cineva) | |
| `buyer_email` | text sau gol | da | adresa cumpărătorului (clip pregătit pentru următorul cumpărător demo); gol la clipul din telecomandă | |
| `first_name` | text sau gol | da | prenumele rostit | `Maria` |
| `prepared` | adevărat/fals | da | adevărat când organizatorul sau telecomanda l-a făcut înainte de cumpărare | |
| `script_deadline` | text sau gol | nu | până când poate trimite sesiunea cuvintele, la un job `awaiting_script`; gol altfel | |
| `script_by` | text sau gol | nu | `template` sau `session`; gol cât jobul așteaptă sesiunea; lipsa înseamnă `template` | |
| `queued_at` | text sau gol | nu | când a devenit `queued` după ce a așteptat textul; de aici se numără o pornire pierdută | |
| `premade_name` | text sau gol | nu | la clipul din telecomandă: prenumele clientului demo, împăturit (fără diacritice, litere mici); după el se potrivește o cumpărare | `stefania` |
| `premade_text` | text sau gol | nu | textul (cu locurile de completat) din care s-a făcut clipul din telecomandă: un text schimbat de atunci înseamnă că clipul nu mai spune textul de acum și nu se mai dă | |

Starea afișată a unui job (`script_by` pentru afișare): gol cât jobul este `awaiting_script`, altfel valoarea câmpului sau `template` când lipsește.

### 4.4 Alegerea, folosirea, setarea, mostra de voce, răspunsurile din coș

**Alegerea (`pick`):**

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `kind` | text | da | `pick` | |
| `barcode` | text | da | biletul | |
| `artist` | text | da | slug-ul artistului ales | `andru` |
| `email` | text | da | adresa de pe bilet | |
| `first_name` | text | da | prenumele (cel scris în coș sau primul cuvânt din numele fanului); poate fi gol | `Ioana` |
| `lang` | text | da | limba paginii la cumpărare (`ro` implicit) | `ro` |
| `at` | text (moment ISO) | da | când s-a ales | |

**Folosirea zilei (`usage`):** `kind` = `usage`, `day` = ziua UTC (`2026-12-03`), `count` = număr întreg de la 0 în sus.

**Setarea (`settings`):** `kind` = `settings`, `script_source` = `template` sau `session`, `by` = rolul, `at` = momentul.

**Mostra de voce (`voice`):** `kind` = `voice`, `slug`, `mime` (`audio/webm`, `audio/mp4` sau `audio/ogg`, fără parametri), `data` (înregistrarea codificată base64), `bytes` (număr de octeți ai înregistrării), `seconds` (1 până la 10), `recorded_at`, `by`.

**Răspunsurile din coș (`cart_pick`):** `kind` = `cart_pick`, `cart_id`, `artist` (slug), `first_name` (cel mult 40 de caractere), `at`. Până la plată; apoi devin alegerea biletului (secțiunea 5.4).

### 4.5 Starea unui profil (calculată din înregistrare, niciodată păstrată)

În ordine, prima condiție adevărată:

| Starea | Condiție |
|---|---|
| `no_consent` | nu există acord |
| `no_portrait` | acord, dar nu există portret |
| `no_sample` | portret, dar `sample_id` nu duce la niciun job |
| `sample_running` | proba este `queued` sau `processing` |
| `sample_failed` | proba este `failed` |
| `approved` | proba este gata și decizia este „aprobat” |
| `rejected` | proba este gata și decizia este „respins” |
| `awaiting_approval` | proba este gata și nu există decizie |

Un artist este **aprobat** când starea este `approved`. Destinațiile unui artist sunt: nimic cât nu e aprobat; altfel decizia lui păstrată (în ordinea fixă `thanks`, `content`, `promo`) sau, când decizia nu are listă, doar `thanks`. Un artist este **pentru cumpărători** când destinațiile lui conțin `thanks`.

### 4.6 Constante

| Constantă | Valoare | Unde se aplică |
|---|---|---|
| Versiunea textului acordului | `mesaj-artist-2026-12-03` | acord |
| Lungimea textului | cel puțin 20, cel mult 280 de caractere, după curățare (spații multiple strânse într-unul, margini tăiate) | text, script al sesiunii |
| Locuri de completat | `{nume}`, `{eveniment}`, `{data}` | text |
| Prenume de probă | `Maria` | proba, previzualizarea |
| Mostra de voce | cel mult 10 secunde, cel mult 400 000 de octeți; formate `audio/webm`, `audio/mp4`, `audio/ogg` | voce |
| Portretul | cel mult 3 500 000 de octeți, JPEG; din browser pleacă cel mult 1280 px pe latura lungă, calitate 0,86 | portret |
| Limita zilnică | 30 implicit; `HEYGEN_DAILY_CAP` când e număr întreg de la 0 la 10 000 | generări |
| Așteptarea sesiunii | 40 000 ms (40 s) | puntea |
| Pornire pierdută | 120 000 ms (2 minute) | jobul `queued` |
| Interogarea stării | la fiecare 4 000 ms | playerul de clip |
| Reîmprospătarea biletului neaprobat | la fiecare 10 000 ms | cardul de pe bilet |
| Cheia punții | cel puțin 16 caractere, după tăierea marginilor | puntea |
| Corpul cererii punții | cel mult 8 000 de octeți | puntea |
| Cerere către serviciul video | oprită după 25 000 ms | HeyGen |
| Motivul respingerii | cel mult 300 de caractere | decizie |
| Prenumele | cel mult 40 de caractere; litere, semne combinate, apostrof (' și ’) și cratimă | pick, coș |
| Durata maximă a rutelor | portret 60 s; status 30 s; rutele punții 30 s | rute |

### 4.7 Datele demo exacte

**Lista artiștilor (fixă, nu se păstrează în magazie):**

| `slug` | Nume | Stare în listă | Poate fi ales |
|---|---|---|---|
| `andru` | Andru | `demo` | da |
| `playboi-carti` | Playboi Carti | `awaiting_consent` | nu; fără profil, fără card, fără acord, fără portret |

**Textele implicite** (ale unui profil gol; ambele sunt valide și nu conțin `{eveniment}`, deoarece programul de demo se cheamă „Program de test”, iar denumirea nu sună bine rostită):
- RO: „Salut, {nume}! Sunt Andru. Mulțumesc că ți-ai luat bilet. Te aștept pe {data}. Ne vedem acolo!”
- EN: “Hi {nume}! This is Andru. Thank you for getting your ticket. I will be waiting for you on {data}. See you there!”

**Textul acordului** (versiunea `mesaj-artist-2026-12-03`; se păstrează cuvânt cu cuvânt în înregistrare, în limba în care s-a citit):
- RO: „Sunt de acord ca portretul și vocea mea să fie folosite de un serviciu de inteligență artificială pentru a genera scurte mesaje video către cumpărătorii de bilete. Mesajele spun doar textul de mai jos, aprobat de organizator, în care se completează numele cumpărătorului, evenimentul și data. Fiecare mesaj poartă eticheta „Mesaj generat cu AI, cu acordul artistului”. Pot retrage acordul oricând: de atunci nu se mai generează și nu se mai arată niciun mesaj.”
- EN: “I agree that my portrait and my voice are used by an artificial intelligence service to generate short video messages for ticket buyers. The messages say only the text below, approved by the organiser, in which the buyer's name, the event and the date are filled in. Every message carries the label "Message generated with AI, with the artist's consent". I can withdraw my consent at any time: from then on no message is generated or shown.”

**Ziua și evenimentul pentru probă și pentru clipul făcut dinainte:** biletul de o zi al demo-ului (produsul cu codul `PROGRAM_TEST_BILET_ZI_0708`, modulul [04](04-start-reset.md), secțiunea 4.10) este valabil în `2027-07-08`; data se rostește „8 iulie 2027” în română și „8 July 2027” în engleză. Numele evenimentului este numele programului zilei din magazie (la demo: „Program de test”); când ziua nu are program, numele produsului sau al biletului.

**Ziua unui bilet:** ziua de validitate a biletului; dacă lipsește, data de început a dreptului de acces al produsului; dacă nici ea nu există, biletul nu are zi (`NO_EVENT`).

**Cumpărătorii demo** (cei născociți din contor, modulul [01](01-poarta-roluri-qr.md), secțiunea 4.9): primul este „Andrei Popa”, al doilea „Maria Ionescu”, al treilea „Ioan Georgescu”, al patrulea „Elena Stan”, al cincilea „Mihai Dumitru”; adresa are forma `<prenume>.<nume>.<număr>@example.test`, fără diacritice și cu litere mici (de exemplu `andrei.popa.1@example.test`). Prenumele rostit este primul cuvânt al numelui.

**Valorile folosite de teste:**

| Valoare | Folosit pentru |
|---|---|
| ceasul testelor: `2026-12-03T10:00:00Z` | toate testele de domeniu și de operații |
| artist cu act `andru`; alt act: `alta-trupa` | accesul |
| identificatorul portretului: `asset-1`; al doilea: `asset-2`; altul: `asset-another`; selfie: `asset-selfie` | portretul |
| vocea: `voice-test`; cheie falsă: `test-key-not-real`; vocea din testele clientului HeyGen: `voice-123` | contextul de generare |
| videoul unei probe: `video-sample`; al unui clip: `video-b`, `video-1`, `video-2` | identificatorii serviciului video |
| un JPEG de probă: octeții 0xFF 0xD8 0xFF 0xE0 urmați de 1, 2, 3, 4 | portretul |
| o înregistrare de probă: octeții 0x1A 0x45 0xDF 0xA3, 9, 8, 7, 6, 5, 4 (10 octeți), `audio/webm;codecs=opus`, 4 secunde | mostra de voce |
| motive de respingere: „Textul e prea lung.”, „Nu acum.”, „Mai scurt.”, „Oprit.”, „altă lumină” | decizia |
| text nou valid RO: „Bună, {nume}! Abia aștept să te văd la {eveniment}.” (și varianta „Bună, {nume}! Ne vedem pe {data} la festival, cu drag.”) | schimbarea textului |
| clientul demo al telecomenzii: implicit „Ioana”; în teste „Ștefania” | clipul făcut dinainte |
| cheia punții de test: `cheie-de-proba-a-puntii-0001` (28 de caractere); o cheie prea scurtă: `scurta` | puntea |
| textul sesiunii de probă: „Salut, <prenume>! Sunt Andru și abia aștept să cântăm împreună pe 8 iulie 2027. Ne vedem în față!” | puntea |
| textul aprobat pentru un cumpărător în română: „Salut, <prenume>! Sunt Andru. Mulțumesc că ți-ai luat bilet. Te aștept pe 8 iulie 2027. Ne vedem acolo!” | coada punții |

**Înlocuitorul serviciului video (modul fals):** `asset_id` = `e2e-asset-1`; fiecare video cerut primește `e2e-video-<n>` (n crește de la 1) cu starea de la creare „waiting”; fiecare citire de status răspunde imediat „completed”, cu adresa de redare `https://clip.e2e.invalid/v.mp4`, fără poster, durata 8; orice altă cerere către gazda serviciului video primește 404 cu `{ error: { code: "not_found", message: "the e2e stand-in does not know this call" } }`. Cheia și vocea din procesul de test sunt cuvinte născocite (`e2e-not-a-real-key`, `e2e-voice`). Domeniul `.invalid` nu se rezolvă, deci niciun clip nu poate fi redat; testele de browser opresc cererea către acea adresă.

### 4.8 Forma înregistrărilor scrise (jurnal)

Toate au `synthetic` fals și `subject` de forma `mesaj:<artist>` (cu excepția celei despre sursa textului). Datele nu conțin niciodată cuvintele unui clip, adresa sau numele cumpărătorului.

| Tip | `actor` | `subject` | `data` | Când |
|---|---|---|---|---|
| `mesaj.consent_given` | rolul care a apăsat | `mesaj:andru` | `{version}` | prima dată când se dă acordul |
| `mesaj.consent_withdrawn` | rolul | `mesaj:andru` | `{}` | la retragere |
| `mesaj.text_changed` | rolul | `mesaj:andru` | `{}` | când textul în una din limbi s-a schimbat |
| `mesaj.material_sent` | rolul | `mesaj:andru` | `{what: "portrait"}` sau `{what: "voice", seconds}` | portret păstrat; mostră păstrată |
| `mesaj.generation_asked` | rolul | `mesaj:andru` | `{job, purpose}` cu `purpose` = `sample`, `buyer`, `prepared` sau `premade`; la un clip care așteaptă sesiunea și `script: "session"` | la fiecare rezervare de job |
| `mesaj.sample_ready` / `mesaj.clip_ready` | `system` | `mesaj:andru` | `{job}` și, la clip, `barcode` (dacă are) și `prepared: true` (dacă e făcut dinainte) | când serviciul video însuși a spus că e gata, o singură dată |
| `mesaj.approved` | rolul | `mesaj:andru` | `{}` | decizie „aprobat” |
| `mesaj.rejected` | rolul | `mesaj:andru` | `{reason}` | decizie „respins” |
| `mesaj.destinations` | rolul | `mesaj:andru` | `{to: [destinațiile], label}` | când lista destinațiilor s-a schimbat |
| `mesaj.picked` | `client` | `mesaj:andru` | `{barcode}` | alegere nouă la un bilet |
| `mesaj.premade_attached` | rolul | `mesaj:andru` | `{job, barcode, status}` | un clip din telecomandă dat unui bilet |
| `mesaj.script_source_changed` | rolul | `mesaj:script` | `{to}` | când sursa textului s-a schimbat |
| `mesaj.script_received` | `session` | `mesaj:andru` | `{job}` | cuvintele sesiunii au fost primite |
| `mesaj.script_fallback` | `system` | `mesaj:andru` | `{job}`; sau `{job, refused: <cod>}` când generarea nu mai e permisă | termenul a trecut |

Eticheta din `mesaj.destinations` (`label`): fără nicio destinație „Proba aprobată nu merge nicăieri.” / “The approved sample goes nowhere.”; altfel „Proba aprobată merge la: <lista>. Nu se publică nicăieri.” unde lista are, în ordinea `thanks`, `content`, `promo`, textele „mesajele de mulțumire pentru cumpărători”, „echipa de conținut”, „promovare”, despărțite prin „, ” (EN: “The approved sample goes to: the thank-you messages for buyers, the content team, promotion. Nothing is published anywhere.”). Rolul din `actor` este: `owner`, `organizator`, `artist:<act>`, `client`.

### 4.9 Forme de răspuns și de citire

**Refuz (orice operație):** `{ ok: false, code, detail }`; reușită: `{ ok: true, ...}`.

**Starea unui clip (`GET /api/mesaj-artist/status`, câmpul `clip`):**

| Câmp | Tip | Sens |
|---|---|---|
| `status` | text | `awaiting_script`, `queued`, `processing`, `ready`, `failed` sau `withheld` (clipul există, dar nu are voie să fie arătat) |
| `script_by` | text sau gol | `template`, `session` sau gol cât clipul așteaptă sesiunea |
| `video_url` | text sau gol | adresă proaspătă, doar pentru un clip gata care are voie să fie redat |
| `poster_url` | text sau gol | la fel, pentru imaginea de poster |
| `unavailable` | adevărat/fals | adevărat când clipul e gata, dar serviciul nu a dat acum o adresă |
| `prepared` | adevărat/fals | clip făcut dinainte |
| `failure` | obiect sau gol | `{code, message}`; `message` este gol pentru un cumpărător (rolul „client”) |

**Un job pentru ecran (fără identificatorul serviciului video și fără referința la portret):** `id`, `purpose`, `status`, `lang`, `script`, `first_name`, `barcode`, `prepared`, `created_at`, `ready_at`, `failure`, `script_by`, `premade` (adevărat la clipul din telecomandă: `prepared` adevărat și `premade_name` nevid).

**Cardul artistului (citit de pagina 3.1):** `slug`, `name`, `state`, `consent` (`at`, `version`) sau gol, `portrait` (`uploaded_at`) sau gol, `voice` (`recorded_at`, `seconds`) sau gol (doar cu acord), `texts`, `sample` (un job pentru ecran) sau gol, `decision`, `preview` (valorile de completare pe limbă: `nume` = „Maria”, `eveniment`, `data`; gol când ziua demo nu există), `usage` (`used`, `cap`). Nu există card pentru un nume care nu poate fi ales.

**Vederea organizatorului (3.3):** `artists` (câte un rând pe nume din listă: `slug`, `name`, `selectable`, `state` sau `awaiting_consent`, `consent` cu `by`, `at`, `version`, `text`, `texts`, `sample`, `decision`, `portrait_at`, `voice`, `destinations`), `clips` (clipurile cumpărătorilor, cel mai nou primul, fiecare cu `artist_name`), `waiting` (bilete cu alegere și fără clip: `barcode`, `first_name`, `artist_name`, `at`, cele mai noi primele), `usage` (`used`, `cap`, `day`), `next_buyer` (`first_name` al următorului cumpărător demo și jobul pregătit pentru el, dacă există), `script_source`. Datele de pe card citesc doar ce este mai sus; nimic din ele nu conține identificatori ai serviciului video.

**Mesajul de pe bilet:** `none`; `awaiting` (`artist_name`, `can_start` = artistul e pentru cumpărători); `withdrawn` (`artist_name`); `clip` (`artist_name` și jobul). `withdrawn` se alege când există job, dar acordul artistului nu mai stă; `awaiting` când nu există job.

**Faptele pentru telecomandă (modulul [34](34-telecomanda.md)):** `artist` (`slug`, `name`, `state`, `portrait` adevărat/fals, `voice` adevărat când acordul stă și există mostră, `sample_ready`, `destinations`, `sample` = `{id, status}` sau gol), `purchase` (cea mai nouă alegere de la începutul rulării prezentării; fără începutul rulării, cea mai nouă din tot: `barcode`, `first_name`, `artist_name`, `at`, `clip` = starea clipului biletului sau gol, `premade`) sau gol, `demo` (`name` = prenumele clientului demo primit, `clip` = `{id, status, failure, attached}` pentru cel mai nou clip din telecomandă pentru acel prenume sau gol; `attached` adevărat când un bilet l-a primit). Fără adresă, fără numele de familie, fără adresa de e-mail; `null` pentru un artist care nu poate fi ales.

**Un job din coada punții (`GET /api/punte/mesaj`):** exact aceste șapte câmpuri: `id`, `artist` (numele din listă), `buyer_name` (prenumele), `lang`, `date_label` (data așa cum o scrie biletul în limba jobului), `approved_text` (textul aprobat cu locurile completate, adică ce se rostește dacă sesiunea nu trimite nimic), `deadline` (momentul ISO până când se poate trimite). Nimic altceva despre cumpărător.

## 5. Reguli

### 5.1 Reguli numerotate

**MSA-01.** **Un singur artist poate fi ales.** Lista artiștilor are exact două nume: `andru` (poate fi ales) și `playboi-carti` (listat, niciodată selectabil). Orice operație asupra unui nume care nu poate fi ales (acord, portret, voce, text, probă, decizie, destinații, alegere la cumpărare, clip) trebuie refuzată cu `ARTIST_NOT_AVAILABLE`. Pentru un nume care nu e în listă, profilul nu există.

**MSA-02.** **Acordul.** Doar artistul paginii (rolul „artist” cu `sub` = slug-ul) sau proprietarul poate da acordul; orice alt apelant primește `NEAUTORIZAT`. Operația primește versiunea textului de pe ecran și limba paginii; dacă versiunea nu este exact `mesaj-artist-2026-12-03` sau limba nu este `ro`/`en`, se refuză cu `CONSENT_STALE` și nu se schimbă nimic. Un acord care stă deja nu se schimbă și nu scrie nimic. Altfel se păstrează `by` (rolul), `at`, versiunea și textul exact al limbii citite, și se scrie `mesaj.consent_given`.

**MSA-03.** **Retragerea acordului.** Doar artistul paginii sau proprietarul. Fără acord: `NO_CONSENT`. La retragere: acordul, portretul, `voice_id`, `sample_id` și decizia devin goale; mostra de voce se șterge; textele rămân; joburile rămân în listă ca urmă a ce s-a generat, dar niciun clip nu se mai redă (MSA-22), niciun clip nou nu se cere (`NO_CONSENT`), iar biletele cu clip arată „retras”. Se scrie `mesaj.consent_withdrawn`. Reluarea cere din nou toți pașii.

**MSA-04.** **Textul (validare).** Textul se curăță mai întâi (orice secvență de spații devine un singur spațiu; marginile se taie; ce nu e text devine șir gol). Verificările, în ordine: mai scurt de 20 de caractere: `TEXT_TOO_SHORT`; mai lung de 280: `TEXT_TOO_LONG`; un loc de completat (orice conținut între acolade, chiar gol) altul decât `{nume}`, `{eveniment}`, `{data}`: `TEXT_BAD_PLACEHOLDER`; o acoladă rămasă după scoaterea locurilor de completat: `TEXT_BAD_PLACEHOLDER`; lipsa lui `{nume}`: `TEXT_NO_NAME`. Mesajele din domeniu (nu se arată pe ecran): „Textul are cel puțin 20 de caractere.”, „Textul are cel mult 280 de caractere.”, „Loc de completat necunoscut: {<ce>}. Sunt permise doar {nume}, {eveniment} și {data}.”, „O acoladă nu se închide. Sunt permise doar {nume}, {eveniment} și {data}.”, „Textul trebuie să spună numele cumpărătorului: pune {nume}.”. `{eveniment}` și `{data}` nu sunt obligatorii.

**MSA-05.** **Salvarea textului.** Doar artistul paginii sau proprietarul. Se validează întâi textul român, apoi cel englez; primul refuz oprește tot și textul păstrat rămâne. Dacă ambele texte curățate sunt identice cu cele păstrate, nu se schimbă nimic și nu se scrie nimic. Altfel se păstrează cele două texte curățate, `sample_id` și decizia devin goale (un text schimbat este un text pe care nimeni nu l-a aprobat) și se scrie `mesaj.text_changed`.

**MSA-06.** **Completarea textului.** Se înlocuiește fiecare `{nume}`, `{eveniment}`, `{data}` și nimic altceva. O valoare completată își pierde acoladele, strânge spațiile și își taie marginile, deci un nume nu poate aduce un loc de completat propriu (un nume `{data}` devine `data`). Pentru limba `ro` data se scrie „8 iulie 2027”, pentru `en` „8 July 2027” (ziua, luna în cuvinte, anul). Prenumele rostit este primul cuvânt al numelui, doar litere, semne combinate, apostrof și cratimă, cel mult 40 de caractere; gol dacă nu rămâne nimic.

**MSA-07.** **Portretul.** Doar artistul paginii sau proprietarul. Verificările, în ordine: mărimea (0 octeți sau peste 3 500 000: `PORTRAIT_TOO_BIG`); formatul (primii trei octeți trebuie să fie 0xFF 0xD8 0xFF: altfel `PORTRAIT_NOT_JPEG`); comutatoarele și acordul (secțiunea 5.2 pasul 3); abia apoi octeții pleacă la serviciul video, iar la noi se păstrează doar identificatorul primit (niciodată imaginea). Un identificator gol primit de la serviciu este `NO_PORTRAIT`. Un portret nou face `sample_id` și decizia goale. Se scrie `mesaj.material_sent` cu `what` = `portrait`.

**MSA-08.** **Mostra de voce.** Doar artistul paginii sau proprietarul trimite; artistul paginii, organizatorul și proprietarul ascultă. Cere acord (`NO_CONSENT`). Tipul trebuie să fie `audio/webm`, `audio/mp4` sau `audio/ogg` (parametrii de după `;` se ignoră, literele mari nu contează), altfel `VOICE_BAD_TYPE`; înregistrare goală `VOICE_EMPTY`; peste 400 000 de octeți `VOICE_TOO_BIG`. Secundele din cerere se rotunjesc și se încadrează între 1 și 10; o valoare lipsă sau care nu e număr înseamnă 1. O înregistrare nouă o înlocuiește pe cea veche. Mostra nu schimbă nimic din profil, probă sau decizie, nu se trimite nicăieri și nu cere cheia serviciului video. Se scrie `mesaj.material_sent` cu `what` = `voice` și `seconds`. Retragerea acordului o șterge. Cine citește mostra: fără acord sau fără mostră nimeni nu află nimic (`NO_VOICE`, 404).

**MSA-09.** **Poarta fiecărei generări.** Înainte de orice generare (probă, clip, clip pregătit, clip din telecomandă) se verifică, în această ordine: comutatorul „model oprit” (`AI_OFF`), modul doar-citire (`READ_ONLY`; ține doar sesiunile de rol, nu proprietarul), conexiunea la serviciul video (`NOT_CONNECTED`, cu lista a ce lipsește), limita zilei (`CAP_REACHED`, cu limita). Un refuz nu consumă nimic.

**MSA-10.** **Limita zilnică.** Se numără zilele în UTC (data din momentul ISO). Fiecare job rezervat crește numărătoarea zilei cu 1, la rezervare (și nu la pornire). Dacă serviciul video refuză jobul înainte să-l preia sau nu poate fi contactat, numărătoarea zilei jobului scade cu 1 (cel puțin 0), pentru că nu s-a generat nimic. Un job a cărui pornire s-a pierdut (MSA-18) nu dă înapoi nimic. Un clip dat unui bilet din cele pregătite dinainte nu consumă nimic nou. Ziua următoare începe de la zero. Limita 0 refuză orice.

**MSA-11.** **Proba.** Doar artistul paginii sau proprietarul. Verificările, în ordine: limba (`BAD_LANG`), acordul (`NO_CONSENT`), portretul (`NO_PORTRAIT`), nicio probă în lucru (`SAMPLE_RUNNING` dacă proba de acum este `queued` sau `processing`), poarta MSA-09, ziua demo (`NO_EVENT` dacă biletul de o zi nu există). Apoi: se rezervă un job de tip `sample`, `queued`, cu cuvintele = textul păstrat în limba cerută, cu `Maria`, numele programului și data zilei; `sample_id` și `voice_id` ale profilului se pun, decizia se golește; numărătoarea crește; se scrie `mesaj.generation_asked` cu `purpose` = `sample`. Abia apoi se cere videoul (secțiunea 5.8). O probă gata sau eșuată poate fi înlocuită cu una nouă.

**MSA-12.** **Decizia.** Doar organizatorul sau proprietarul (artistul nu, nici pentru propriul mesaj). Cere acord (`NO_CONSENT`) și o probă gata pentru textul și portretul de acum (`NO_SAMPLE`). „Respinge” cere motiv (`REASON_REQUIRED`); motivul se curăță și se taie la 300. Aprobarea ignoră orice motiv trimis și nu atinge textul. Decizia păstrează `by`, `at`, `reason` (gol la aprobare) și nu păstrează nicio listă de destinații (se citește ca doar „mesajele de mulțumire”). O decizie nouă începe de la capăt. Se scrie `mesaj.approved` sau `mesaj.rejected` (cu motivul).

**MSA-13.** **Destinațiile.** Doar organizatorul sau proprietarul, doar după aprobare (`NOT_APPROVED` altfel). Lista trebuie să fie o listă cu valori din {`thanks`, `content`, `promo`} (altfel `BAD_DESTINATION`); se păstrează în ordinea fixă `thanks`, `content`, `promo`, fără dubluri; lista goală e permisă. Dacă lista nu se schimbă, nu se scrie nimic. Altfel se păstrează cu decizia și se scrie `mesaj.destinations` cu eticheta din 4.8. Doar `thanks` face ca un cumpărător să primească un clip; `content` și `promo` listează proba pe pagina organizatorului, fără să publice ceva. Fără `thanks`, niciun clip nou de cumpărător nu se generează (`NOT_FOR_BUYERS`); clipurile deja făcute rămân. O apăsare pe telefon (comutarea unei singure destinații) adaugă sau scoate acea destinație din lista de acum; o valoare necunoscută este `BAD_DESTINATION`.

**MSA-14.** **Alegerea cumpărătorului.** Artistul este obligatoriu (`ARTIST_REQUIRED`) și trebuie să poată fi ales (`ARTIST_NOT_AVAILABLE`); biletul trebuie să existe (`NO_TICKET`, „Biletul nu există.”). Un bilet are o singură alegere: dacă există una, se întoarce cea veche, neschimbată. Prenumele este cel primit de la coș (după regula din MSA-06) sau, dacă lipsește, primul cuvânt al numelui fanului din magazie; poate rămâne gol. Limba este limba paginii la cumpărare, `ro` când nu e una validă. Se scrie `mesaj.picked`, fără numele sau adresa cumpărătorului. Alegerea unui artist încă neaprobat se ține minte; mesajul urmează după aprobare.

**MSA-15.** **Răspunsurile din coș.** Prenumele (curățat, MSA-06) trebuie să nu fie gol (`NAME_REQUIRED`, „Scrie prenumele.”), apoi artistul se verifică ca la MSA-14. Se păstrează cu coșul până la plată; la plată devin alegerea biletului (prenumele scris, nu cel din magazie).

**MSA-16.** **Clipul cumpărătorului.** Verificările, în ordine: biletul are alegere (`NO_PICK`); dacă biletul are deja un clip care nu a eșuat, se întoarce acela și nu se cere nimic nou („un clip pentru un bilet”); acordul stă (`NO_CONSENT`); artistul e aprobat și are portret (`NOT_APPROVED`); artistul e pentru cumpărători (`NOT_FOR_BUYERS`); un clip pregătit dinainte pentru acest cumpărător (aceeași adresă, același artist, fără bilet, neeșuat) se leagă de bilet, fără apel nou și fără consum; un clip din telecomandă potrivit (MSA-20) se leagă de bilet, cu `mesaj.premade_attached`; dacă biletul are un clip eșuat: `ALREADY_FAILED` (nu se cere singur al doilea); prenumele gol: `NO_NAME`; biletul fără zi: `NO_EVENT`; poarta MSA-09. Apoi se rezervă un job `buyer`, `queued`, cu cuvintele = textul aprobat în limba alegerii, completat cu prenumele alegerii, numele evenimentului și data zilei biletului; vocea și portretul de acum; numărătoarea crește; se scrie `mesaj.generation_asked` cu `purpose` = `buyer`. Dacă organizatorul a ales sesiunea ca scriitor și puntea are cheia, jobul se scrie în schimb `awaiting_script`, cu termen = acum plus 40 de secunde, cuvinte încă nealese (cele aprobate se păstrează în `script` ca rezervă), iar serviciul video nu se cheamă încă; numărătoarea crește oricum, deci limita ține oricum ar veni cuvintele (MSA-26 și MSA-29).

**MSA-17.** **Clipul pregătit pentru următorul cumpărător demo.** Doar organizatorul sau proprietarul. Verificările, în ordine: artist selectabil, limba (`BAD_LANG`), acord (`NO_CONSENT`), aprobat și cu portret (`NOT_APPROVED`), pentru cumpărători (`NOT_FOR_BUYERS`). Cumpărătorul următor se află fără a fi făcut (modulul 01, secțiunea 4.9). Dacă există deja un job pregătit pentru adresa lui (fără bilet, neeșuat), se întoarce acela. Altfel: ziua demo (`NO_EVENT`), poarta MSA-09; se rezervă un job `buyer` cu `prepared` adevărat, fără bilet, cu adresa cumpărătorului și prenumele lui, cuvintele = textul aprobat în limba cerută, completat; numărătoarea crește; `purpose` = `prepared`. Dacă între timp cumpără altcineva, clipul rămâne nefolosit și nu se dă niciodată altui prenume. Clipul se leagă de bilet la MSA-16.

**MSA-18.** **Stările unui job și tranzițiile.** Un job nou este `queued`. `queued` devine `processing` când serviciul a preluat cererea (se păstrează `video_id` și `started_at`); devine `failed` când serviciul a refuzat cererea sau n-a putut fi contactat (MSA-10); devine `failed` cu codul `START_LOST` și mesajul „Cererea de generare nu a ajuns la capăt.” când nu a trecut în `processing` în 2 minute de la `queued_at` (sau de la `created_at` dacă `queued_at` lipsește) și cineva întreabă starea. `processing` devine `ready` (cu `ready_at`) sau `failed` (cu `failed_at` și cauza) numai când serviciul însuși a spus asta. `ready` și `failed` sunt finale: nu se mai mișcă niciodată, nici dacă serviciul ar spune altceva. Se scrie `mesaj.sample_ready` sau `mesaj.clip_ready` o singură dată, când serviciul a spus „gata”, nu și la eșec.

**MSA-19.** **Un clip per bilet, o singură dată.** Un bilet primește cel mult un clip care nu a eșuat. Un clip pregătit se dă unui bilet o singură dată (când are `barcode`, nu mai este disponibil altora).

**MSA-20.** **Clipul din telecomandă pentru prenumele clientului demo.** Doar artistul paginii sau proprietarul (prezentatorul este artistul); organizatorul nu. Verificările, în ordine: artist selectabil, limba (`BAD_LANG`), acord (`NO_CONSENT`), portret (`NO_PORTRAIT`), prenumele (după MSA-06; fără litere: `NO_NAME`). Dacă există un clip din telecomandă pentru același artist, același prenume împăturit (fără diacritice, litere mici), aceeași limbă, același portret și același text, neeșuat și fără bilet, se întoarce acela. Altfel ziua demo (`NO_EVENT`), poarta MSA-09; se rezervă un job `buyer`, `prepared`, fără bilet și fără adresă, cu `premade_name` și `premade_text`, cuvintele = textul aprobat completat cu prenumele dat; numărătoarea crește; `purpose` = `premade`. Se poate face înainte de aprobare (ca proba), dar niciodată fără acord. **Potrivirea la cumpărare:** un bilet primește un astfel de clip numai dacă: prenumele alegerii împăturit este cel din clip; artistul este cel al clipului; acordul stă, artistul e pentru cumpărători și există portret; clipul nu are încă bilet; a fost făcut din portretul și din textul de acum, în limba alegerii; nu a eșuat. Clipul gata are întâietate; unul încă în lucru se dă și el (o generare nouă ar veni mai târziu și ar costa credite), iar biletul îi arată starea reală. A doua cumpărare cu același prenume primește un clip propriu, generat și numărat. Un alt prenume merge pe drumul obișnuit și clipul din telecomandă rămâne clientului demo. Prenumele clientului demo este implicit „Ioana”; îl schimbă prezentatorul (modulul 34).

**MSA-21.** **Cine citește starea unui clip.** Organizatorul și proprietarul orice clip; artistul paginii doar proba lui; cumpărătorul (rolul „client”) doar clipul biletului lui; ceilalți nimic. Un clip care nu există răspunde ca unul care nu e al tău (`NEAUTORIZAT`, 403), ca id-urile să nu poată fi ghicite.

**MSA-22.** **Ce înseamnă „are voie să fie redat”.** Un job are voie să fie redat când este `ready`, are `video_id`, acordul artistului stă și: la proba artistului, jobul este proba la care arată profilul acum; la clipul unui cumpărător, artistul este în starea `approved`. Altfel clipul este reținut (`withheld`): nu se cere nicio adresă serviciului video și răspunsul nu are adrese. Când acordul revine sau decizia redevine „aprobat” (pentru un clip de cumpărător), clipul redevine redat. Adresele de redare se cer de fiecare dată serviciului video și nu se păstrează nicăieri; fiecare răspuns poate avea alta.

**MSA-23.** **Eroarea unui clip.** Un cumpărător află doar că „mesajul nu a putut fi generat”; cuvintele serviciului video nu ajung la el (în răspuns, `failure.message` este gol, iar `code` rămâne). Organizatorul, proprietarul și artistul văd codul și mesajul. Un clip eșuat nu se cere a doua oară de la sine.

**MSA-24.** **Etichetă obligatorie.** Fiecare clip arătat are sub el eticheta „Mesaj generat cu AI, cu acordul artistului” / “Message generated with AI, with the artist's consent”. Videoul nu pornește singur și nu se descarcă în întregime la deschiderea paginii (se cer doar metadatele).

**MSA-25.** **Nimic secret în magazie și în răspunsuri.** Magazia păstrează doar identificatori (portret, video) și textul. Nu se păstrează imaginea, adresele de redare, nici cheia. Ce primește browserul nu conține niciodată `asset_id`, `video_id` sau `voice_id`; cheia serviciului video nu se afișează, nu se scrie în jurnal și nu se trimite browserului.

**MSA-26.** **Puntea către sesiune: când se aplică.** Cuvintele unui clip de cumpărător vin de la sesiune doar când sursa aleasă este `session` ȘI cheia punții (`SCENA_BRIDGE_KEY`, cel puțin 16 caractere după tăierea marginilor) este configurată. Altfel se folosește textul aprobat, orice ar spune comutatorul. Sursa implicită este `template`; o pornire de la zero o readuce la `template`. Proba, clipul pregătit și clipul din telecomandă folosesc mereu textul aprobat. Doar organizatorul sau proprietarul schimbă sursa; o valoare altceva decât `template` sau `session` este `BAD_SCRIPT_SOURCE`; aceeași valoare nu scrie nimic; altfel se scrie `mesaj.script_source_changed`. Alegerea ține pentru clipurile cerute de atunci; un clip deja cerut își păstrează drumul.

**MSA-27.** **Limitele cuvintelor trimise de sesiune.** Un text este bun când, în ordine: este un șir (`SCRIPT_NOT_TEXT`); după tăierea marginilor nu conține caractere de control sau de trecere la rând nou (`SCRIPT_LINE_BREAK`; sunt refuzate și tab, `\r`, `\n`, NUL, DEL, spațiul de linie următoare, separatoarele de linie și de paragraf unicode); are cel puțin 20 de caractere (`SCRIPT_TOO_SHORT`) și cel mult 280 (`SCRIPT_TOO_LONG`), numărate după tăiere; spune prenumele cumpărătorului ca un cuvânt de sine stătător, fără să conteze literele mari sau mici (nu „Ioanamaria” pentru „Ioana”; un prenume gol nu poate fi spus: `SCRIPT_NO_NAME`); conține data exact cum o scrie biletul, în limba jobului, de exemplu „8 iulie 2027” (`SCRIPT_NO_DATE`; „8 iulie” nu ajunge); nu conține „@” (`SCRIPT_AT`); nu conține adresă web, adică `://`, `www.`, sau două cuvinte lipite printr-un punct (de exemplu `exemplu.ro`) (`SCRIPT_URL`; cuvântul „www” singur nu este o adresă); nu conține nicio cifră (din orice alfabet) în afara celor din dată, dată care poate apărea de mai multe ori (`SCRIPT_DIGITS`). Limba nu se verifică. Textul se întoarce tăiat la margini și neatins altfel. Un nume cu apostrof (de exemplu „D'Angelo”) este doar un nume.

**MSA-28.** **Primirea cuvintelor sesiunii.** Verificările, în ordine: jobul există și este clipul unui cumpărător (altfel `not_found`; proba și un id necunoscut sunt la fel); jobul încă așteaptă (altfel „nu mai așteaptă”, cu starea de acum); termenul nu a trecut (altfel `DEADLINE_PASSED`; se compară momentul de acum cu termenul: la termen exact este deja târziu); cuvintele respectă MSA-27; comutatoarele și starea (în ordinea `AI_OFF`, `READ_ONLY`, `NOT_CONNECTED`, `NO_CONSENT`, `NOT_APPROVED`; modul doar-citire ține și pentru punte). Abia atunci cuvintele devin `script`, `script_by` = `session`, jobul devine `queued` cu `queued_at` = acum și vocea de acum; se scrie `mesaj.script_received` (fără cuvinte); se cere videoul pe același drum ca fără punte. Un refuz lasă jobul cum era (deci un text corectat poate urma).

**MSA-29.** **Revenirea la textul aprobat.** Un job care a așteptat sesiunea peste termen primește textul aprobat, o singură dată: oricine întreabă mai întâi (pagina biletului, înainte să se deseneze, doar pentru cine are voie să vadă acel bilet; sau interogarea de stare) mută jobul în `queued` (`script_by` = `template`, `queued_at` = acum, vocea de acum, `mesaj.script_fallback`) și cere videoul; oricine întreabă după vede un job care s-a mutat deja și nu face nimic. Două interogări în același moment cer un singur clip. În modul doar-citire, o sesiune de rol nu mută nimic (jobul așteaptă până se ridică modul). Dacă generarea nu mai e permisă la termen (model oprit, serviciu nelegat, acord retras, aprobare dispărută), jobul devine `failed` cu codul acela și mesajul „Textul nu a sosit din sesiune, iar generarea nu mai este permisă acum.”, numărătoarea zilei jobului scade cu 1 și se scrie `mesaj.script_fallback` cu `refused`. O pornire pierdută după revenire se numără de la `queued_at`, nu de la cumpărare.

**MSA-30.** **Notificările.** Se scriu singure, din operațiile de mai sus, nu din pagini. Clipul unui cumpărător și proba sunt anunțate „gata” numai după ce serviciul video a spus-o. Cumpărătorul nu este numit în notificările organizatorului (secțiunea 3.7).

**MSA-31.** **Nimic nu se publică.** Nicio destinație nu trimite proba în afara aplicației. Ecranul o spune („Nu se publică nicăieri”), iar eticheta din jurnal la fel.

**MSA-32.** **Comutatoarele proprietarului.** `ai_off` oprește orice generare și orice trimitere de portret, pentru toți, inclusiv proprietarul. `read_only` oprește aceleași operații doar pentru sesiunile de rol (și pentru punte), nu pentru proprietar. Când magazia refuză o scriere pentru modul doar-citire, operația răspunde `READ_ONLY`, nu cu o eroare.

**MSA-33.** **Alte limbi.** Proba și clipul pregătit se rostesc în limba paginii celui care le cere (cookie-ul de limbă); clipul unui cumpărător în limba paginii lui de la alegere. Textele din interfață urmează limba paginii (modulul [03](03-cadru-limba-tur.md)).

**MSA-34.** **Mod fals.** Serverul de test trebuie să poată rula cu un înlocuitor al serviciului video, în proces, cu cheie și voce născocite, care răspunde ca în secțiunea 4.7 și nu face nicio cerere în afara calculatorului. Primul server de test rulează fără cheie HeyGen și fără cheia punții (ca să se vadă starea „HeyGen nu este legat”); al doilea, cu cheia punții și înlocuitorul, rulează scenariile care generează.

**MSA-35.** **Accesul la rutele de date.** Poarta lasă orice sesiune de rol să ajungă la rutele `/api/mesaj-artist/*`; fiecare rută își verifică apelantul. Fără sesiune: 401. Rutele punții sunt scutite de parolă și de cookie-urile de rol și răspund doar cheii lor (secțiunea 5.7).

**MSA-36.** **Reîmprospătarea paginilor.** După fiecare acțiune de server se reîmprospătează `/consola/mesaj-artist` și `/artist/<act>` (la acțiunile artistului); la pagina biletului se reîmprospătează `/bilet/<cod>`. Playerul reîmprospătează pagina serverului când un job devine „gata” sau „nereușit” sau când cuvintele au sosit.

### 5.2 Fluxul artistului, pas cu pas

1. Artistul intră (cod QR al actului `andru`, modulul [01](01-poarta-roluri-qr.md)) și ajunge pe `/artist/andru`.
2. **Acord.** Bifează căsuța, apasă „Îmi dau acordul”. Acțiunea trimite versiunea textului de pe ecran și limba paginii. Verificări: apelantul este artistul paginii sau proprietarul (altfel `NEAUTORIZAT`); MSA-01, MSA-02. Pagina se reîmprospătează.
3. **Portret.** Alege fotografia; browserul o micșorează (secțiunea 6.1); „Trimite portretul la HeyGen” cere `POST /api/mesaj-artist/portret?act=andru` cu corpul JPEG. Verificările serverului, în ordine: sesiunea (401); tipul `image/jpeg` (415); lungimea declarată (413); apoi operația: apelantul (403); mărimea (413); formatul (415); apoi într-o scriere scurtă: `AI_OFF`, `READ_ONLY`, `ARTIST_NOT_AVAILABLE`, `NO_CONSENT`; octeții pleacă la serviciul video (fără să stea într-o scriere a magaziei); la eșec răspunsul este `NOT_CONNECTED` (503, `detail` = ce lipsește: cheia) sau `HEYGEN_ERROR` (502); altfel se păstrează identificatorul (MSA-07). Răspuns: `{ ok: true }`.
4. **Voce (opțional).** Înregistrează, ascultă, trimite (secțiunea 3.2; MSA-08).
5. **Text.** Editează și salvează (MSA-04, MSA-05). Un text schimbat cere o probă nouă și o nouă aprobare.
6. **Probă.** „Generează proba” (MSA-11). Starea paginii devine „Proba se generează”, apoi „Așteaptă aprobarea organizatorului”.
7. Pagina primește „Proba ta e gata” (3.7), apoi „Organizatorul a aprobat mesajul tău” sau respingerea cu motiv (pe pagină: „Organizatorul a respins mesajul. Motivul: …”).
8. Oricând: „Retrage acordul” (MSA-03).

### 5.3 Fluxul organizatorului, pas cu pas

1. Primește „Artistul Andru a trimis materialele” (o dată pentru portret, o dată pentru voce) și, pe `/consola/mesaj-artist`, vede blocul „Ce a trimis artistul” cu `data-portrait`/`data-voice` = `yes`.
2. Primește „Proba artistului Andru e gata”; ascultă proba în player.
3. „Aprobă” (MSA-12) sau „Respinge” cu motiv. Aprobarea implică doar „mesajele de mulțumire”.
4. Opțional bifează „Echipa de conținut” și „Promovare” (MSA-13); fiecare bifare apare imediat în „Proba aprobată, la echipe”, cu insigna „Nu se publică nicăieri”. Debifarea lui „Mesajele de mulțumire” oprește clipurile noi ale cumpărătorilor.
5. Opțional „Pregătește mesajul pentru clientul demo” (MSA-17).
6. Opțional „Cine scrie textul” → „Asistentul din sesiune” (MSA-26).
7. Urmărește „Clipurile cumpărătorilor”: stare, sursa textului, textul, clipul (doar la cerere pentru unul gata).

### 5.4 Fluxul cumpărătorului, pas cu pas

1. **Cumpărarea demo** (`/demo/client`): grupul de alegere (3.6) este obligatoriu; serverul îl verifică înainte să cumpere ceva (`ARTIST_REQUIRED` / `ARTIST_NOT_AVAILABLE`, cu textul din 3.8 în limba paginii). Un vizitator care are deja bilet merge la el: o a doua apăsare nu face un al doilea cumpărător (alegerea se înregistrează pe biletul existent; dacă are deja una, rămâne cea veche). Un cumpărător nou: biletul de o zi (modulul 24/01), apoi alegerea (MSA-14).
2. **Cumpărarea din magazin:** coșul cere prenumele și artistul (MSA-15); la plată, alegerea biletului este creată din răspunsurile coșului (cu prenumele scris), dacă alegerea este validă.
3. **Cererea clipului:** imediat după cumpărare, aplicația cere clipul biletului ca fiind cumpărătorul acelui bilet (la plata de organizator sau proprietar: ca ei înșiși). Cumpărarea nu se desface niciodată din cauza mesajului: un artist neaprobat, lipsa cheii sau limita atinsă sunt răspunsuri, nu erori ale cumpărării, iar pagina biletului spune cinstit ce s-a întâmplat. Cererea urmează MSA-16.
4. **Pagina biletului:** vezi 3.5. Un cumpărător al cărui artist e aprobat după cumpărare vede „Mesajul a fost aprobat. Se cere generarea…”, iar pagina cere o singură dată clipul (cumpărătorul acelui bilet, organizatorul sau proprietarul pot cere; un bilet nu primește al doilea clip).
5. **Starea:** playerul întreabă starea la 4 secunde (5.5) până când clipul e gata; apoi se arată clipul cu eticheta AI.

### 5.5 Starea unui clip: pașii serverului pentru `GET /api/mesaj-artist/status`, în ordine

1. Fără sesiune: 401 `{ ok: false, code: "NEAUTORIZAT", detail: "" }`. Un `clip` care nu este un id (36 de caractere din cifre hexazecimale și liniuțe): 403 cu același corp.
2. Se citește jobul; dacă nu există sau apelantul nu poate citi acel job (MSA-21): `NEAUTORIZAT` (403).
3. Dacă jobul este `awaiting_script`: dacă termenul a trecut se aplică revenirea (MSA-29), altfel nu se face nimic; dacă după aceea este tot `awaiting_script` sau `failed`, se răspunde cu starea.
4. Dacă jobul este `queued`: dacă au trecut 2 minute de la `queued_at` (sau `created_at`), devine `failed` cu `START_LOST` (MSA-18); se răspunde cu starea.
5. Dacă jobul este `failed` sau nu are `video_id`: se răspunde cu starea, fără alte cereri.
6. Dacă jobul este `ready` și nu are voie să fie redat (MSA-22): `withheld`, fără nicio cerere la serviciul video.
7. Se cere starea videoului la serviciul video. Dacă jobul era `processing`: cererea eșuată dă `processing`; un răspuns „în lucru” dă `processing`; un răspuns „gata” sau „nereușit” mută jobul (MSA-18); după mutare în „gata” se recalculează dacă are voie să fie redat. Pentru un job nereușit se răspunde cu starea.
8. Dacă nu are voie să fie redat: `withheld`. Dacă serviciul n-a răspuns bine, nu spune „gata” sau n-are adresă: `ready` cu `unavailable` adevărat și fără adrese. Altfel `ready` cu `video_url` și `poster_url` proaspete.
9. Răspunsul poartă `Cache-Control: no-store`; `failure.message` este gol pentru rolul „client”.

### 5.6 Rutele API

| Rută | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/api/mesaj-artist/status` | GET | parametrul `clip` (id) | `{ ok: true, clip }` (4.9) sau refuz | 200; 401 fără sesiune; 403 `NEAUTORIZAT` (id invalid, clip străin sau inexistent); 400 alt refuz |
| `/api/mesaj-artist/portret` | POST | parametrul `act` (slug); corpul = octeții JPEG; antet `Content-Type: image/jpeg`; antet `Content-Length` | `{ ok: true }` sau refuz | 200; 401; 415 (tip altul, sau nu e JPEG); 413 (declarat peste 3 500 000, sau mărime greșită); 403 `NEAUTORIZAT`; 423 `READ_ONLY`; 503 `NOT_CONNECTED` (detail = ce lipsește); 502 `HEYGEN_ERROR`; 400 altele (`AI_OFF`, `NO_CONSENT`, `ARTIST_NOT_AVAILABLE`, `NO_PORTRAIT`) |
| `/api/mesaj-artist/voce` | POST | parametrii `act` (slug) și `secunde` (număr); corpul = octeții înregistrării; antet `Content-Type` audio; `Content-Length` | `{ ok: true }` sau refuz | 200; 401; 415 (tipul nu e `audio/webm`, `audio/mp4`, `audio/ogg`); 413 (declarat peste 400 000, sau prea mare); 403; 423; 400 altele (`VOICE_EMPTY`, `NO_CONSENT`, `ARTIST_NOT_AVAILABLE`) |
| `/api/mesaj-artist/voce` | GET | parametrul `act` | octeții înregistrării cu `Content-Type` = tipul păstrat, `Content-Length`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` | 200; 401; 403 `NEAUTORIZAT` (doar artistul paginii, organizatorul, proprietarul ascultă); 404 `NO_VOICE` (fără acord sau fără mostră) |
| `/api/punte/mesaj` | GET | antet `Authorization: Bearer <cheie>` | `{ jobs: [...] }` (4.9) | 200; 401 `{ ok: false, code: "NEAUTORIZAT" }`; 404 `{ ok: false, code: "NOT_FOUND" }` (nicio cheie configurată) |
| `/api/punte/mesaj/<id>` | POST | corp JSON `{ "script": "<text>" }`, antet `Authorization` | vezi 5.7 | 200, 400, 401, 404, 409, 413, 422, 423, 502, 503 |

Toate răspunsurile JSON ale rutelor `/api/mesaj-artist/*` poartă `Cache-Control: no-store`; ale punții și `X-Robots-Tag: noindex, nofollow`. Corpul unui refuz este `{ ok: false, code, detail }` (la punte alt corp, vezi 5.7). Un cod care nu are un număr al lui din tabel este 400.

### 5.7 Puntea către sesiune

**Scop.** Cuvintele clipului unui cumpărător le poate scrie asistentul AI din sesiunea de lucru a proprietarului. Sesiunea trimite doar text; clipul îl generează aplicația. Un script rulat pe Mac-ul proprietarului întreabă coada și trimite textul scris de asistent; numai cheia punții deschide cele două rute.

**Pașii.**
1. Cu sursa `session` și cheia configurată, la cumpărare jobul devine `awaiting_script` (MSA-16). Biletul spune „Se scrie mesajul tău” (3.5). Serviciul video nu a fost cerut.
2. Sesiunea citește `GET /api/punte/mesaj`: clipurile care așteaptă și al căror termen nu a trecut, cel mai vechi primul, cu cele șapte câmpuri din 4.9. Un job fără prenume sau fără zi nu apare. Nimic despre cumpărător în afara prenumelui, limbii, datei și textului aprobat.
3. Sesiunea scrie o propoziție și o trimite cu `POST /api/punte/mesaj/<id>`.
4. Aplicația verifică (MSA-28); un text bun pornește clipul (jobul `processing`, `script_by` = `session`), pe același drum ca fără punte; clipul ține minte cine a scris textul („Text scris de asistentul AI, în limitele aprobate de organizator” sub clip; „Text: scris de asistentul din sesiune” la organizator).
5. Dacă sesiunea nu răspunde în 40 de secunde: revenirea la textul aprobat (MSA-29).

**Autentificare.** Rutele nu citesc niciun cookie. Antetul trebuie să fie exact `Authorization: Bearer <cheie>` (schema `Bearer`, cu B mare; un singur spațiu). Comparația cheii se face după un hash și nu se oprește la prima diferență, deci nu dă nimic despre cheie sau despre lungimea ei; lipsa antetului se compară și ea, pe același drum. Cheia lipsă, goală sau mai scurtă de 16 caractere: rutele nu există pentru nimeni (404 `{ ok: false, code: "NOT_FOUND" }`), indiferent ce se trimite. Antet lipsă, altă schemă, cheie greșită, cheie cu ceva în jur: 401 `{ ok: false, code: "NEAUTORIZAT" }`, fără să se citească sau să se schimbe ceva. Poarta de parolă a site-ului lasă să treacă exact `/api/punte/mesaj` și `/api/punte/mesaj/<un singur segment de litere, cifre și liniuțe>`; orice vecin (`/api/punte`, `/api/punte/`, `/api/punte/altceva`, `/api/punte/mesaj/`, `/api/punte/mesaj/a/b`, `/api/punte/mesajx`, segmente cu `..`, `%2e%2e`, `;`, spații, litere mari în `API`) rămâne în spatele parolei. Un site neconfigurat (fără parolă, în producție) nu servește nimic, nici puntea (răspunsul „indisponibil” al porții, modulul 01).

**`POST /api/punte/mesaj/<id>`, în ordine:** autentificarea (404 sau 401); `id` trebuie să aibă exact 36 de caractere din cifre hexazecimale și liniuțe (altfel 404 `NOT_FOUND`); `Content-Length` peste 8 000: 413 `{ ok: false, code: "BODY_TOO_BIG" }`; corpul citit ca text: peste 8 000 de caractere: 413; JSON stricat: 400 `{ ok: false, code: "BAD_JSON" }`; `script` este câmpul `script` al corpului când corpul este un obiect (orice altceva, inclusiv lipsa lui, înseamnă „nu este text”: 422 `SCRIPT_NOT_TEXT`). Apoi MSA-28. Răspunsuri:

| Situație | Cod | Corp |
|---|---|---|
| text primit, serviciul video cerut | 200 | `{ ok: true, id, status: "processing" }` |
| jobul nu există sau este o probă | 404 | `{ ok: false, code: "NOT_FOUND" }` |
| jobul nu mai așteaptă | 409 | `{ ok: false, code: "NOT_AWAITING", status: <starea de acum> }` |
| termenul a trecut | 409 | `{ ok: false, code: "DEADLINE_PASSED", status: "awaiting_script" }` |
| textul încalcă o limită | 422 | `{ ok: false, code: <cod MSA-27>, status: "awaiting_script" }` |
| `AI_OFF` sau `READ_ONLY` | 423 | `{ ok: false, code, status: "awaiting_script" }` |
| `NOT_CONNECTED` | 503 | idem |
| `NO_CONSENT` sau `NOT_APPROVED` | 409 | idem |
| serviciul video a refuzat sau nu a răspuns după ce textul a fost primit | 502 (503 când cauza e `NOT_CONNECTED`) | `{ ok: false, code, detail, status: "failed" }`; jobul eșuează ca pe drumul fără punte și numărătoarea zilei scade cu 1 |

**Scripturile de pe Mac (însoțitoare, în afara aplicației web; sunt un contract, nu o cerință de construit).** Scriptul de ascultare întreabă aplicația la 3 secunde (adresa din `SCENA_BRIDGE_URL`, cheia dintr-un fișier local secret, niciodată afișată); când apare cel puțin un clip scrie câte un rând JSON pe clip (cele șapte câmpuri) și iese cu 0; la erori de rețea încearcă mai departe și scrie cel mult un rând pe minut pe canalul de erori; după trei răspunsuri 401 sau 404 la rând iese cu 2. Scriptul de trimitere primește id-ul și un fișier cu text, trimite textul, scrie codul și răspunsul, iese cu 0 doar la 2xx.

### 5.8 Clientul serviciului video (HeyGen)

Adresa de bază: `https://api.heygen.com`. Fiecare cerere poartă antetul `x-api-key` cu cheia din `HEYGEN_API_KEY` (tăiată la margini), este oprită după 25 de secunde și nu așteaptă niciodată în interiorul unei scrieri a magaziei: se rezervă și se verifică într-o scriere scurtă, se face cererea în afara ei, o a doua scriere scurtă înregistrează răspunsul.

| Operație | Cerere | Citește din răspuns | Necesită |
|---|---|---|---|
| Trimite portretul | `POST /v3/assets`, multipart cu un singur câmp `file` (tipul `image/jpeg`; numele de fișier `portret.jpg`; pentru PNG `portret.png`); fără `Content-Type` scris de mână (formularul își pune singur limita) | `data.asset_id` (text nevid) | `HEYGEN_API_KEY` |
| Pornește videoul | `POST /v3/videos`, antete `Content-Type: application/json` și `Idempotency-Key` = id-ul jobului; corp JSON cu: tipul `image`, imaginea (`type` = `asset_id`, `asset_id`), `script`, `voice_id` (din `HEYGEN_VOICE_ID`), rezoluția `720p`, formatul `9:16`, `title` = „Cue Drop mesaj <primele 8 caractere ale id-ului jobului>” | `data.video_id` (text nevid) | `HEYGEN_API_KEY` și `HEYGEN_VOICE_ID` |
| Citește starea | `GET /v3/videos/<id codificat ca parte de cale>` | `data.status`; `data.video_url`, `data.thumbnail_url` (doar adrese `https`), `data.duration` (număr), `data.failure_code`, `data.failure_message` | `HEYGEN_API_KEY` |

Fără ce trebuie, operația răspunde `{ ok: false, kind: not_connected, missing: [numele lipsă în ordinea HEYGEN_API_KEY, HEYGEN_VOICE_ID] }` fără să trimită nimic. Statusurile se reduc: `completed` este „gata” doar dacă `video_url` este o adresă `https` (altfel încă „în lucru”, pentru că un video fără adresă de redare nu e gata pentru nimeni); `failed` este „nereușit”, cu `failure_code` (cel mult 80 de caractere; implicit `failed`) și `failure_message` (cel mult 200; implicit „HeyGen nu a putut genera clipul.”) și fără adrese; orice altceva (`pending`, `processing`, `waiting`, necunoscut) este „în lucru”. Adresa din `video_url` și `thumbnail_url` se întoarce doar pentru un video gata. O eroare HTTP: `{ ok: false, kind: error, status, code, message }` cu `code` și `message` din `error.code` și `error.message` (cel mult 80, respectiv 200 de caractere); fără ele, codul `http_<status>` și mesajul „HeyGen a răspuns <status>.”; fără corp JSON, la fel. O cerere care nu a putut ajunge: `status` 0, `code` `timeout` (oprită de termen) sau `unreachable`, mesajul „HeyGen nu a putut fi contactat.”. Un răspuns 200 de altă formă: `code` `unexpected_response`, mesajul „Răspunsul HeyGen nu are forma din documentație.”. Cheia nu apare niciodată în vreun răspuns, jurnal sau eroare.

Din răspunsuri, aplicația reține pe job doar `video_id`. La pornire, jobul primește `video_id` și devine `processing`; o eroare sau un `not_connected` îl face `failed` cu `NOT_CONNECTED` (mesaj = lista lipsurilor) sau cu codul și mesajul serviciului, iar operația răspunde `NOT_CONNECTED` (cu lista lipsurilor în `detail`) sau `HEYGEN_ERROR`.

### 5.9 Acțiunile de server și ce reîmprospătează

| Acțiune | Cine | Operație | Reîmprospătează |
|---|---|---|---|
| „Îmi dau acordul” | artist, proprietar | MSA-02 (cu versiunea și limba paginii) | `/artist/<act>`, `/consola/mesaj-artist` |
| „Retrage acordul” | artist, proprietar | MSA-03 | la fel |
| „Salvează textul” | artist, proprietar | MSA-05 | la fel |
| „Generează proba” | artist, proprietar | MSA-11, în limba paginii; după ea, pagina se reîmprospătează oricum | la fel |
| „Aprobă” | organizator, proprietar | MSA-12 | `/consola/mesaj-artist`, `/artist/<slug>` |
| „Respinge” cu motiv | organizator, proprietar | MSA-12 | la fel |
| „Pregătește mesajul pentru clientul demo” | organizator, proprietar | MSA-17, în limba paginii | la fel (și când refuză) |
| „Cine scrie textul” | organizator, proprietar | MSA-26 | `/consola/mesaj-artist` |
| Bifarea destinațiilor | organizator, proprietar | MSA-13 | `/consola/mesaj-artist`, `/artist/<slug>` |
| Cererea clipului biletului | cumpărătorul acelui bilet, organizator, proprietar | MSA-16 | `/bilet/<cod>`, `/consola/mesaj-artist` |

Un refuz al unei acțiuni nu reîmprospătează decât acolo unde coloana spune „și când refuză”.

### 5.10 Validarea intrărilor, pe scurt

- **Acordul:** `version` text, `lang` `ro` sau `en`.
- **Texte:** orice valoare care nu e șir devine șirul gol (deci `TEXT_TOO_SHORT`).
- **Limba unei cereri de probă sau de clip:** `ro` sau `en`, altfel `BAD_LANG` (domeniu: „Limba trebuie să fie ro sau en.”).
- **Destinații:** o listă de valori din {`thanks`, `content`, `promo`}; altceva (inclusiv un șir în loc de listă): `BAD_DESTINATION`.
- **Motiv:** orice valoare care nu e șir devine gol; se strâng spațiile și se taie la 300.
- **Alegerea:** `artist` șir nevid; `first_name` opțional.
- **Mostra de voce, `secunde`:** `Number(<valoarea>)`; ce nu e număr finit este 1.
- **`act`:** slug-ul; un nume care nu poate fi ales este refuzat de operație (nu de rută).
- **`clip`:** exact 36 de caractere din `0-9`, `a-f`, `A-F`, `-`.

## 6. Integrări și cazuri limită

### 6.1 Servicii din afară și API-uri ale browserului

**HeyGen (serviciul video).**
- Variabile de mediu (doar numele; valorile nu se scriu nicăieri în document, în cod sau în jurnal): `HEYGEN_API_KEY` (cheia contului; rămâne doar pe server), `HEYGEN_VOICE_ID` (identificatorul vocii clonate a artistului demo, pregătită dinainte în cont), `HEYGEN_DAILY_CAP` (limita zilnică; număr întreg de la 0; gol sau greșit înseamnă 30).
- Cine are nevoie de ce: trimiterea portretului cere doar cheia; pornirea unui video cere cheia și vocea; citirea stării cere cheia. Fără cheie paginile spun „HeyGen nu este legat” și nu se trimite și nu se generează nimic.
- Cereri: secțiunea 5.8 (trei operații, 25 de secunde fiecare, cheia în antetul `x-api-key`, cheie de idempotență = id-ul jobului, `720p`, `9:16`). O cerere de pornire repetată cu aceeași cheie de idempotență întoarce primul răspuns, nu un al doilea video.
- Sondaj: nu există sondaj pe server. Starea se întreabă doar când o pagină o cere (playerul, la 4 secunde, cât clipul e în lucru; telecomanda, pentru clipul din telecomandă). Un clip dat „gata” nu se mai întreabă; adresele de redare se cer din nou la fiecare afișare.
- Rezerve: serviciu căzut, cheie greșită (401), limită de cereri (429) sau răspuns nevalid duc la un job `failed` cu codul serviciului (la pornire) sau la „în lucru” (la citirea stării unui job în lucru: se mai întreabă); un clip gata fără adresă acum duce la „Clipul e gata, dar HeyGen nu a dat acum o adresă de redare.” cu „Încearcă din nou”.
- Documentația consultată: Upload Asset (`POST /v3/assets`), Create Video (`POST /v3/videos`, tipul `image`), Get Video (`GET /v3/videos/<id>`). Lista statusurilor din citire (`pending`, `processing`, `completed`, `failed`) nu include `waiting` din exemplul de la creare, de aceea orice altceva decât „completed” și „failed” este „în lucru”; nu se dă nicio durată de viață a adreselor semnate, de aceea niciuna nu se păstrează.
- Modul fals (MSA-34): înlocuitor în proces, secțiunea 4.7. Un test care vrea să nu iasă nicio cerere din calculator trebuie să folosească fie acest înlocuitor, fie un client injectat.

**ElevenLabs.** Nu este folosit de acest modul. Mostra de voce nu se trimite nicăieri; vocea clipurilor este cea din contul HeyGen. Vocea lui QM (alt serviciu) este în modulul [10](10-qm.md).

**Cheia punții.** `SCENA_BRIDGE_KEY` (cel puțin 16 caractere) deschide doar cele două rute ale punții. Aceeași valoare stă pe Mac-ul proprietarului, într-un fișier local secret; adresa aplicației pentru scripturile de pe Mac se dă în `SCENA_BRIDGE_URL`. Cheia serviciului video nu pleacă din aplicație: sesiunea trimite doar text.

**API-uri ale browserului (artist):**
- `getUserMedia` (microfon, doar audio) și `MediaRecorder`: formatul se alege în ordinea `audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, `audio/ogg;codecs=opus`, `audio/ogg`; dacă browserul nu admite niciunul pe nume, îl alege singur; dacă nu are `MediaRecorder` sau `getUserMedia`, pagina scrie „Browserul acesta nu poate înregistra sunet.” Tipul trimis este cel al înregistrării, fără parametri.
- `AudioContext` cu `AnalyserNode` (fereastră de 512): nivelul se calculează din cea mai mare abatere de la tăcere (128 într-un octet fără semn), împărțit la 128 și înmulțit cu 1,6, cel mult 1; un bloc de eșantioane cu toate valorile 128 dă 0; [128, 255, 0] dă 1; [128, 160] dă 0,4. Dacă `AudioContext` nu merge, înregistrarea merge fără indicator. Nivelul nu se redă pe difuzoare.
- `createImageBitmap` cu orientarea din fișier, desen pe `canvas`, `toBlob` JPEG: latura lungă devine cel mult 1280 px (fără mărire), calitate 0,86; pe orice eroare imaginea nu e citită („Fișierul nu a putut fi citit ca imagine…”). `URL.createObjectURL` pentru previzualizare (se eliberează la schimbare și la ieșirea din pagină). Nimic din imagine nu se păstrează în browser după trimitere.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Artistul apasă „Îmi dau acordul” de două ori (două ferestre) | a doua nu schimbă nimic și nu scrie nimic; acordul păstrat este al primei |
| Acord dat pe o versiune veche a textului (pagină rămasă deschisă) | `CONSENT_STALE`: „Textul acordului s-a schimbat. Citește-l din nou și bifează iar.” |
| Retragerea acordului cât un clip e în lucru | jobul rămâne în listă; cel care se termină nu se mai arată (`withheld`); un clip nou: `NO_CONSENT` |
| Retragere, apoi reluare | se trece din nou prin toți pașii; textele au rămas, portretul, proba și decizia nu |
| Textul schimbat după aprobare | proba și decizia se șterg; biletele cu clip deja făcut își pierd dreptul de redare (artistul nu mai e `approved`) până la o nouă probă și o nouă aprobare |
| Același text salvat din nou | nu se schimbă nimic, aprobarea stă |
| Portret nou după aprobare | proba și decizia se șterg; clipurile din telecomandă făcute cu portretul vechi nu se mai dau |
| Portretul trimis fără cheie HeyGen | 503 `NOT_CONNECTED` cu `detail` = `HEYGEN_API_KEY`; nu se păstrează nimic; pagina spune „Niciun portret trimis.” |
| Portret PNG sau alt tip către rută | 415 `PORTRAIT_NOT_JPEG`; aplicația trimite mereu JPEG din browser |
| Portret gol sau de peste 3 500 000 de octeți | 413 `PORTRAIT_TOO_BIG` |
| Mostră de voce peste 10 secunde | pagina oprește singură la 10; serverul taie secundele declarate la 10 |
| Mostră de voce fără acord | `NO_CONSENT` |
| Mostră ascultată de un rol străin sau fără sesiune | 403 sau 401; pentru mostră lipsă `NO_VOICE` (404) numai pentru cine are voie |
| Proba cerută de două ori într-un moment | a doua: `SAMPLE_RUNNING` |
| Proba cerută fără portret, fără acord, cu text nesalvat | butonul e inactiv în pagină; pe server `NO_PORTRAIT`/`NO_CONSENT` |
| Limita zilei atinsă | `CAP_REACHED`; ecranele spun „Limita zilnică de generări (<limită>) a fost atinsă. Mâine se poate din nou.”; butonul „Pregătește mesajul…” și „Generează proba” sunt inactive |
| Serviciul video refuză pornirea (de ex. fără chip în imagine) | jobul `failed` cu codul și mesajul serviciului; ziua își recapătă locul; starea artistului: `sample_failed` („Proba nu a reușit”); un cumpărător vede „Mesajul nu a putut fi generat…” |
| Serverul se oprește între rezervarea jobului și răspunsul serviciului | jobul rămâne `queued`; după 2 minute, la prima întrebare de stare, devine `failed` cu `START_LOST`; ziua nu își recapătă locul |
| Serviciul video nu răspunde la citirea stării unui job în lucru | `processing` (se mai întreabă); nu se schimbă nimic păstrat |
| Serviciul spune „gata” fără adresă de redare | tot „în lucru” |
| Clip gata, serviciul nu dă adresă acum | `ready` cu `unavailable` adevărat; „Încearcă din nou” |
| Adresa de redare expiră cât pagina stă deschisă | videoul dă eroare de încărcare; se cere o adresă nouă o singură dată |
| Cumpărătorul alege un artist neaprobat | alegerea se ține minte; nu se generează nimic; biletul spune „Mesajul vine după ce organizatorul îl aprobă…” și se recitește singur la 10 secunde; după aprobare se cere clipul o singură dată |
| Artistul e aprobat, dar „Mesajele de mulțumire” sunt debifate | `NOT_FOR_BUYERS`; biletul rămâne `awaiting` cu `can_start` fals; la bifare la loc, clipul se poate cere |
| Cumpărătorul fără prenume rostibil (de ex. doar cifre) | `NO_NAME`; nu se generează nimic |
| Bilet fără zi | `NO_EVENT` |
| Bilet cumpărat înainte de funcție sau fără alegere | niciun card de mesaj |
| Al doilea clip pentru același bilet | se întoarce primul; nimic nou, nimic consumat |
| Clip eșuat, cerut din nou de aceeași pagină | `ALREADY_FAILED`; nu se cere singur al doilea |
| Cumpărătorul cu alt prenume decât clientul demo | drumul obișnuit: clip nou, numărat; clipul din telecomandă rămâne neatins |
| Două cumpărări cu prenumele clientului demo | prima primește clipul făcut dinainte, a doua unul propriu |
| Cumpărare cu prenumele clientului demo înainte de aprobare | nimic nu se arată, biletul așteaptă; după aprobare primește clipul făcut dinainte, fără apel nou |
| Clipul făcut dinainte încă în lucru la cumpărare | se dă și el; biletul arată starea reală |
| Clipul făcut dinainte pentru „următorul cumpărător” și cumpără altcineva | clipul nu se dă nimănui cu alt prenume; rămâne nefolosit |
| Sesiunea nu răspunde în 40 de secunde | textul aprobat, o singură dată; cumpărătorul nu rămâne fără mesaj |
| Sesiunea trimite după termen | 409 `DEADLINE_PASSED`; clipul primește textul aprobat |
| Sesiunea trimite de două ori | a doua: 409 `NOT_AWAITING` cu starea de acum |
| Sesiunea trimite un text care încalcă o limită | 422 cu motivul; clipul așteaptă în continuare |
| Model oprit la termen | jobul eșuează cu `AI_OFF`; ziua își recapătă locul |
| Mod doar-citire la termen pentru o sesiune de rol | nu se mută nimic; la ridicarea modului se aplică revenirea |
| Cheia punții lipsește sau e prea scurtă | comutatorul nu schimbă nimic; textul aprobat merge direct la serviciu; rutele punții dau 404 |
| Cheia punții greșită, cu spațiu în plus, altă schemă | 401 și nimic nu se citește sau se schimbă |
| Corp de peste 8 000 de octeți, JSON stricat | 413 `BODY_TOO_BIG`; 400 `BAD_JSON` |
| Magazia refuză scrierea (mod doar-citire) | refuz `READ_ONLY`, nu eroare |
| Pornire de la zero | colecția se golește; artistul este `no_consent`; sursa textului revine la `template` |
| Pagina organizatorului deschisă de artist | 403 de la poartă („Rolul tău nu are acces la această pagină.”) |
| Pagina `/artist/playboi-carti` | niciun card; actul din program (modulul 29) sau 404 |
| Mai multe randări în același moment la revenirea după termen | un singur apel către serviciu, un singur eveniment `mesaj.script_fallback` |
| `HEYGEN_DAILY_CAP` cu valoare negativă, zecimală, text sau peste 10 000 | se folosește 30 |
| `HEYGEN_DAILY_CAP` = 0 | nimic nu se generează, bara de folosire este plină |

### 6.3 Precizări (câștigă față de secțiunile de mai sus, dacă ele se contrazic)

1. **Cuvintele clipului** sunt exact `script`: textul aprobat cu cele trei locuri completate. Nimic altceva nu se adaugă, nu se traduce și nu se rescrie (în afară de textul trimis de sesiune în modul punte, care trece prin MSA-27).
2. **Limba unui clip** este limba alegerii cumpărătorului (la un clip de cumpărător) sau limba paginii celui care a cerut proba sau clipul pregătit. Textul folosit este cel salvat pentru acea limbă.
3. **Ziua UTC.** Limita zilnică se numără pe ziua UTC a momentului în care s-a rezervat jobul; o scădere (job refuzat sau revenire refuzată) se face pe ziua în care a fost rezervat.
4. **Ordinea verificărilor** din fiecare regulă contează: primul refuz găsit este cel întors.
5. **Starea unui profil nu se păstrează**: se calculează (4.5). Nicio pagină nu trebuie să țină o copie a ei.
6. **Un job gata sau eșuat nu se mai mișcă**; o a doua informație de la serviciu despre el se ignoră.
7. **Rolul „client”** pentru status și pentru cererea clipului este cumpărătorul acelui bilet (modulul 01); organizatorul și proprietarul pot cere clipul oricărui bilet, dar cumpărarea îl cere ca cumpărătorul (sau ca organizatorul/proprietarul, când ei au plătit în magazin).
8. **Nimic nu se publică.** Nicio destinație nu trimite nimic; cuvintele „Nu se publică nicăieri” trebuie să rămână pe ecran lângă lista echipelor și în eticheta din jurnal.
9. **Etichete AI:** eticheta de sub clip are exact textul „Mesaj generat cu AI, cu acordul artistului” (EN “Message generated with AI, with the artist's consent”); consimțământul o promite cu aceleași cuvinte.
10. **Cine e „organizatorul” în operații:** rolul „organizator” sau sesiunea proprietarului; rolurile „post”, „echipă”, „marketing” nu sunt organizator aici.
11. **Telecomanda** (modulul [34](34-telecomanda.md)) nu are cod propriu pentru mesajul artistului: apelează operațiile din 5.2 și 5.3 (acord, selfie ca portret, probă, aprobare, destinații, clip pentru clientul demo) și citește faptele din 4.9. Ruta ei de fapte este numai a proprietarului, nu scrie nimic și răspunde cu `Cache-Control: no-store`. Pașii cu mesajul artistului sunt: „pagina” (12), „aprobarea” (13), „cumpărare” (16), „arată biletul” (17 pentru biletul cumpărat în prezentare) și „biletul”.
12. **Selfie-ul** din telecomandă ajunge la aceeași rută a portretului ca pagina artistului (JPEG micșorat în browser), apoi pornește singur proba și clipul făcut dinainte pentru prenumele clientului demo; mesajul de succes din telecomandă este „Portretul a ajuns. A pornit generarea probei pentru organizator și a clipului pentru <prenume>.”
13. **Comutatoarele** `ai_off` și `read_only` sunt definite în modulul [02](02-magazie-date.md); aici doar se citesc.
14. **Zile și date pe ecran** (data acordului, a portretului, a deciziei, a cererii): data și ora în formatul limbii paginii (modulul 03). Data din textul unui clip este întotdeauna ziua biletului, în cuvinte („8 iulie 2027”).
15. **Mod fals:** numele variabilei sau al comutatorului prin care se pornește înlocuitorul la serverul de test rămâne la alegerea echipei (originalul îl încarcă la pornirea procesului, nu printr-o variabilă); contează doar comportamentul din 4.7 și că nu iese nicio cerere din calculator.
16. **Etichete și titlu de filă:** titlul filei paginii organizatorului este „Mesajul artistului” (în plus față de prefixul comun al aplicației, modulul 03).
17. **Înregistrările păstrate nu au câmpuri în plus** față de 4.2 până la 4.4; un câmp care lipsește la un job vechi se citește ca „gol” (și `script_by` lipsă ca `template`).

## 7. Criterii de acceptare

Datele pentru teste sunt cele din secțiunea 4.7 (ceasul `2026-12-03T10:00:00Z`, artistul `andru`, ziua `2027-07-08`, textele implicite, serviciul video fals). Fiecare linie este un test (unitate, rută sau browser). „Gata” înseamnă că toate trec.

### 7.1 Grupul de teste «lista artiștilor și alegerea»

- Dacă se citește lista artiștilor, atunci un singur nume poate fi ales („Andru”), „Playboi Carti” este listat cu starea „așteaptă acordul”, iar un nume necunoscut nu poate fi ales.
- Dacă alegerea e lipsă sau goală, atunci `ARTIST_REQUIRED`; dacă e „playboi-carti”, atunci `ARTIST_NOT_AVAILABLE`; dacă e „andru”, atunci se acceptă.
- Dacă se încearcă acord, portret sau probă pentru „playboi-carti”, atunci `ARTIST_NOT_AVAILABLE` și magazia rămâne goală.

### 7.2 Grupul de teste «textul și locurile de completat»

- Dacă se iau textele implicite RO și EN, atunci sunt valide, conțin `{nume}` și `{data}`, nu conțin `{eveniment}` și nu conțin liniuțe lungi.
- Dacă textul e prea scurt, prea lung, fără `{nume}`, cu `{name}`, cu o acoladă nesfârșită sau nu e text, atunci primește respectiv `TEXT_TOO_SHORT`, `TEXT_TOO_LONG`, `TEXT_NO_NAME`, `TEXT_BAD_PLACEHOLDER`, `TEXT_BAD_PLACEHOLDER`, `TEXT_TOO_SHORT`.
- Dacă se completează un text cu trei valori, atunci se înlocuiesc toate aparițiile și restul textului rămâne cuvânt cu cuvânt.
- Dacă o valoare conține un loc de completat propriu (de ex. `{data}` ca nume), atunci acoladele se pierd și textul nu se schimbă („Salut, data! Ne vedem pe ZIUA.”).
- Dacă se extrage prenumele din „Andrei Popa”, „  Ana-Maria   Ionescu”, „Ștefan <b>” și „123 456”, atunci rezultatul este „Andrei”, „Ana-Maria”, „Ștefan” și gol.

### 7.3 Grupul de teste «acordul»

- Dacă artistul dă acordul în limba engleză, atunci se păstrează cine, când, versiunea `mesaj-artist-2026-12-03` și textul englez exact; textul român conține „portretul și vocea mea” și „Mesaj generat cu AI, cu acordul artistului”.
- Dacă versiunea trimisă e alta, atunci `CONSENT_STALE` și acordul rămâne gol.
- Dacă nu există acord, atunci portretul se refuză (`NO_CONSENT`), proba se refuză (`NO_CONSENT`) și nimic nu se numără.
- Dacă se retrage un acord după aprobare și un clip gata, atunci acordul, portretul, proba și decizia devin goale, clipul nu mai poate fi redat, biletul arată „retras” și un bilet nou primește `NO_CONSENT`.

### 7.4 Grupul de teste «proba și stările profilului»

- Dacă artistul parcurge pașii, atunci starea trece prin `no_consent`, `no_portrait`, `no_sample`, `sample_running`, `awaiting_approval`, `approved`, iar jobul probei este `queued` cu `voice-test` și `asset-1`, apoi `processing` cu `video-1`, apoi `ready` cu momentul de gata.
- Dacă se cere proba, atunci cuvintele sunt textul salvat cu „Maria”, numele programului și „8 iulie 2027”, fără acolade.
- Dacă un job e gata sau eșuat, atunci o a doua informație despre el nu îl mișcă („gata” rămâne „gata” cu `video-sample`).
- Dacă o probă eșuează (`face_not_found`), atunci starea e `sample_failed`, cauza se păstrează și se poate cere una nouă; dacă una rulează, atunci a doua cerere primește `SAMPLE_RUNNING`.
- Dacă un job `queued` nu a pornit, atunci la 119 999 ms rămâne `queued`, iar la 120 000 ms devine `failed` cu `START_LOST`.
- Dacă se schimbă textul sau portretul după aprobare, atunci proba și decizia se șterg; dacă se salvează același text, atunci aprobarea stă.
- Dacă un text nevalid se salvează, atunci textul păstrat rămâne cel de dinainte.

### 7.5 Grupul de teste «decizia organizatorului»

- Dacă nu există acord sau nu există o probă gata (nici una, nici una în lucru), atunci decizia se refuză (`NO_CONSENT`, `NO_SAMPLE`).
- Dacă se respinge fără motiv sau cu un motiv doar din spații, atunci `REASON_REQUIRED`; cu motiv „ Textul e prea lung. ” se păstrează „Textul e prea lung.”, cu cine și când, iar starea e `rejected`.
- Dacă se aprobă (chiar cu un motiv trimis), atunci se păstrează cine și când, motivul e gol și textul nu se schimbă.

### 7.6 Grupul de teste «clipul cumpărătorului»

- Dacă artistul nu e aprobat, atunci `NOT_APPROVED`, biletul spune „awaiting” cu `can_start` fals, ziua a numărat doar proba; după aprobare `can_start` este adevărat.
- Dacă artistul e aprobat și biletul e în engleză, atunci cuvintele sunt textul englez completat cu prenumele, evenimentul și „8 July 2027”; jobul e `buyer`, `queued`, cu bilet, limba `en`, `prepared` fals.
- Dacă se cere de două ori clipul aceluiași bilet, atunci al doilea răspuns este același job, fără consum.
- Dacă un bilet nu are artist ales, atunci `NO_PICK` și cardul de pe bilet nu există (`none`).
- Dacă clipul unui bilet eșuează, atunci o a doua cerere primește `ALREADY_FAILED` și biletul arată „failed”.
- Dacă clipul e gata și aprobarea stă, atunci poate fi redat; dacă se respinge, atunci nu mai poate fi redat.

### 7.7 Grupul de teste «clipul pregătit pentru clientul demo»

- Dacă se citește „următorul cumpărător” de două ori, atunci este același, iar cumpărarea îl dă exact pe acela; după ea următorul e altul.
- Dacă artistul nu e aprobat, atunci pregătirea primește `NOT_APPROVED`; după aprobare se rezervă un job pregătit, fără bilet, cu adresa și prenumele următorului cumpărător; o a doua pregătire întoarce același job; vederea organizatorului îl arată la „următorul cumpărător”.
- Dacă acel cumpărător cumpără, atunci biletul primește clipul pregătit, fără apel nou și fără consum, și cardul de pe bilet spune „pregătit”.
- Dacă între timp cumpără altcineva, atunci clipul nu se dă; biletul altui prenume primește un clip nou.

### 7.8 Grupul de teste «paza banilor»

- Dacă limita zilei e 3 și s-au folosit 3 generări, atunci a patra (clip sau pregătire) primește `CAP_REACHED` și numărătoarea rămâne 3.
- Dacă ziua se schimbă (24 de ore mai târziu), atunci numărătoarea începe de la 0 și o generare nouă trece.
- Dacă serviciul refuză un job înainte de pornire, atunci jobul eșuează cu cauza lui și ziua își recapătă locul (de la 1 la 0).
- Dacă sunt puse comutatoarele sau lipsește cheia, atunci ordinea refuzurilor este `AI_OFF`, `READ_ONLY`, `NOT_CONNECTED`, `CAP_REACHED`, iar un refuz nu consumă nimic și nu pune nicio probă.

### 7.9 Grupul de teste «ce se păstrează în magazie»

- Dacă se parcurg acord, portret, probă, aprobare, alegere, clip gata, atunci magazia nu conține adrese `http`, `video_url`, `thumbnail`, `base64` sau `data:image`, dar conține `asset-1` și `video-b`.
- Dacă se pornește de la zero, atunci colecția devine goală, artistul e `no_consent` și grupul „Studio și mesajul artistului” apare în rândurile de resetare.

### 7.10 Grupul de teste «clientul HeyGen»

- Dacă se citește adresa de bază, atunci este `https://api.heygen.com`.
- Dacă se trimite portretul, atunci cererea e `POST /v3/assets`, multipart cu singurul câmp `file` de tip `image/jpeg`, cu antetul cheii și fără `Content-Type` scris de mână; se citește `data.asset_id`.
- Dacă se pornește un video, atunci cererea e `POST /v3/videos` cu antetele cheii, `Content-Type: application/json` și `Idempotency-Key`; corpul are exact tipul `image`, imaginea cu `asset_id`, scriptul, vocea, `720p`, `9:16` și titlul.
- Dacă se citește un video gata, atunci URL-ul are id-ul codificat (de ex. `v_abc/../x` devine `v_abc%2F..%2Fx`), metoda e `GET` și răspunsul are statusul „gata”, adresele și durata.
- Dacă statusul este `pending`, `processing`, `waiting` sau necunoscut, atunci e „în lucru” și fără adresă.
- Dacă statusul e `failed`, atunci se întorc `failure_code` și `failure_message` și nicio adresă (chiar dacă una a fost trimisă).
- Dacă „completed” vine fără adresă sau cu adresă `http` simplă sau `javascript:`, atunci rămâne „în lucru”.
- Dacă serviciul răspunde cu o eroare, atunci codul și mesajul lui se întorc, iar cheia nu apare în nimic.
- Dacă se primesc 401, 429 sau un răspuns care nu e JSON (502), atunci erorile poartă starea: `unauthorized`, `rate_limit_exceeded`, `http_502`.
- Dacă rețeaua cade sau forma răspunsului e alta, atunci rezultatul este o eroare (`unreachable`, `unexpected_response`), nu o excepție.
- Dacă lipsește cheia, atunci toate cele trei operații răspund `not_connected` cu ce lipsește și nu se trimite nimic; dacă lipsește doar vocea, atunci portretul și citirea merg, pornirea nu.
- Dacă se citește configurația, atunci spațiile goale contează ca lipsă; dacă se citește limita zilnică, atunci „5” înseamnă 5, „0” înseamnă 0, iar „-1”, „2.5”, „multe”, spațiu și „99999999” înseamnă 30.

### 7.11 Grupul de teste «cine are voie» (operații)

- Dacă apelantul e organizator, client, echipă, artist cu alt act sau fără sesiune, atunci acord, portret, text, probă și retragere primesc `NEAUTORIZAT`, magazia rămâne goală și serviciul video nu e atins; dacă e proprietarul, atunci acordul trece cu `by` = `owner`.
- Dacă apelantul e client, echipă, artist (chiar al actului) sau fără sesiune, atunci aprobarea, respingerea și pregătirea primesc `NEAUTORIZAT`, iar decizia rămâne goală; organizatorul aprobă cu `by` = `organizator`, proprietarul respinge cu `by` = `owner` și motivul.
- Dacă respingerea nu are motiv, atunci `REASON_REQUIRED`.
- Dacă un alt client sau un artist sau echipa sau un apelant fără sesiune cere clipul unui bilet, atunci `NEAUTORIZAT` și serviciul nu e atins; cumpărătorul acelui bilet îl cere cu succes, iar organizatorul îl cere a doua oară fără clip nou.
- Dacă se citește statusul, atunci organizatorul și proprietarul citesc orice clip, artistul doar proba lui, clientul doar clipul biletului lui, ceilalți nu; un id inexistent răspunde ca unul străin.
- Dacă se verifică accesul la pagină, atunci organizatorul și proprietarul pot vedea pagina de aprobare, artistul, clientul, echipa și apelantul fără sesiune nu; artistul își deschide pagina lui și nu `/consola/mesaj-artist`; clientul nu deschide consola; organizatorul nu e oprit de la rutele de date; toate rolurile ajung la `/api/mesaj-artist/status`.

### 7.12 Grupul de teste «drumul unei generări» (operații)

- Dacă nu există acord, atunci portretul și proba primesc `NO_CONSENT` și serviciul video nu e atins.
- Dacă portretul e PNG (primii octeți 0x89 0x50 0x4E 0x47), atunci `PORTRAIT_NOT_JPEG`; dacă are 3 500 001 de octeți sau 0, atunci `PORTRAIT_TOO_BIG` și nicio cerere nu pleacă; un JPEG mic trece și se păstrează `{asset_id: "asset-1", uploaded_at, by: "artist:andru"}` fără octeții imaginii.
- Dacă artistul cere proba, atunci jobul e rezervat, cererea pleacă o singură dată cu id-ul jobului drept cheie de idempotență și starea devine `processing` cu `video-1`; răspunsul către pagină nu conține identificatori ai serviciului.
- Dacă serviciul refuză pornirea (`invalid_parameter`, „No face.”), atunci răspunsul este `HEYGEN_ERROR` cu `detail` „invalid_parameter: No face.”, starea artistului e `sample_failed` și ziua e la 0.
- Dacă lipsesc cheia și vocea, atunci răspunsul este `NOT_CONNECTED` cu `detail` „HEYGEN_API_KEY, HEYGEN_VOICE_ID”, nimic nu se apelează și contextul spune ce lipsește.
- Dacă limita vine din `HEYGEN_DAILY_CAP` = 2, atunci după probă (1) clipul primului cumpărător trece (2), iar al doilea cumpărător primește `CAP_REACHED` cu `detail` „2” (și pregătirea la fel); serviciul a fost apelat de două ori; fără variabilă limita e 30.
- Dacă `ai_off` e pus, atunci cererea clipului, pregătirea și portretul primesc `AI_OFF`; dacă `read_only` e pus, atunci sesiunile de rol primesc `READ_ONLY`, dar proprietarul poate pregăti clipul.
- Dacă magazia refuză scrierea cu eroarea de mod doar-citire, atunci operațiile răspund `READ_ONLY`, nu aruncă eroare.
- Dacă organizatorul pregătește clipul demo, atunci jobul e `prepared`, fără bilet, `processing`; o a doua pregătire nu cere nimic; cumpărătorul următor primește același clip pe bilet, fără al doilea apel.

### 7.13 Grupul de teste «starea și adresa de redare»

- Dacă jobul e în lucru, atunci fiecare întrebare cere serviciului starea; răspunsul e `{status: "processing", video_url: null, poster_url: null, unavailable: false, prepared: false, script_by: "template", failure: null}`; când serviciul spune „nereușit”, jobul eșuează cu cauza și nu mai este întrebat.
- Dacă un clip e gata, atunci fiecare întrebare primește de la serviciu o adresă nouă (diferită), poster, `unavailable` fals, și nicio adresă nu ajunge în magazie.
- Dacă serviciul nu poate da o adresă acum, atunci `ready` cu `video_url` gol și `unavailable` adevărat.
- Dacă artistul respinge sau își retrage acordul, atunci statusul e `withheld`, fără adrese și fără nicio cerere către serviciu; după o nouă aprobare clipul redevine `ready`.
- Dacă un clip eșuează, atunci cumpărătorul primește `failure.message` gol (cu cod), iar organizatorul mesajul serviciului.
- Dacă un job `queued` a rămas așa și trec 2 minute, atunci prima întrebare îl face `failed` cu `START_LOST`, fără apel către serviciu.

### 7.14 Grupul de teste «rutele de date»

- Dacă nu există sesiune (parolă configurată), atunci status și portret răspund 401 și nu ating serviciul.
- Dacă se cere statusul cu un id valid, atunci 200, `Cache-Control: no-store`, `{ ok: true, clip: { status: "ready", ... } }`; cu un id care nu e id (`../../etc`) sau fără id, atunci 403.
- Dacă se trimite portretul cu tip `image/png`, atunci 415; cu `Content-Length` 99 999 999, atunci 413; cu octeți care nu sunt JPEG, atunci 415; cu un JPEG, atunci 200 `{ ok: true }`; când serviciul răspunde „nelegat”, atunci 503 `{ ok: false, code: "NOT_CONNECTED", detail: "HEYGEN_API_KEY" }`.

### 7.15 Grupul de teste «mostra de voce»

- Dacă nu există acord, atunci mostra se refuză (`NO_CONSENT`); pentru un artist neselectabil, `ARTIST_NOT_AVAILABLE`; cu `video/mp4`, `VOICE_BAD_TYPE`; cu date goale, `VOICE_EMPTY`; cu 400 001 octeți, `VOICE_TOO_BIG`; nicio refuzare nu scrie în jurnal.
- Dacă se păstrează o mostră de 4 secunde `audio/webm;codecs=opus`, atunci tipul păstrat este `audio/webm`, secundele 4; 900 de secunde se taie la 10; o mostră nouă o înlocuiește; există o singură înregistrare de voce.
- Dacă artistul trimite o mostră după aprobare, atunci profilul, aprobarea și proba nu se schimbă; cardul și vederea organizatorului arată doar când și cât, nu înregistrarea; retragerea acordului șterge mostra.
- Dacă apelantul e organizator, client, echipă, artist cu alt act sau fără sesiune, atunci trimiterea primește `NEAUTORIZAT`; mostra goală `VOICE_EMPTY`, tipul `text/plain` `VOICE_BAD_TYPE`, peste maxim `VOICE_TOO_BIG`; citirea înainte de mostră dă `NO_VOICE`; serviciul video nu e atins; după trimitere, artistul, organizatorul și proprietarul citesc exact aceiași octeți și `audio/webm`; client, echipă, alt artist și fără sesiune primesc `NEAUTORIZAT`.
- Dacă se cheamă ruta de voce, atunci fără sesiune 401, cu rol de client 403, cu tip `image/jpeg` 415, cu `Content-Length` 99 999 999 413; citirea înainte de mostră 404; trimiterea cu `secunde` = 5 dă 200 `{ ok: true }`, păstrează 5 secunde și `by` = `owner`; citirea întoarce `audio/webm`, `no-store` și aceiași octeți; fără sesiune 401, cu rol de client 403.
- Dacă se aleg formatele înregistratorului, atunci fără suport pentru nimic rezultatul e `null`; doar `audio/mp4` ales dă `audio/mp4`; tot permis dă `audio/webm;codecs=opus`; nimic admis dă șirul gol; nivelul de la [128,128,128] e 0, la [128,255,0] 1, la [128,160] 0,4; adresa mostrei este `/api/mesaj-artist/voce?act=andru` și cu secunde `&secunde=4`; nota despre vocea pregătită este exact textul din 3.2.

### 7.16 Grupul de teste «notificările organizatorului»

- Dacă artistul trimite portretul și mostra, atunci organizatorul primește „Artistul Andru a trimis materialele” cu „A sosit portretul.” și „A sosit mostra de voce, 4 secunde.”, cu legătura spre pagina lui; artistul propriu o vede tăcută; alt artist, client, echipă și post nu o văd; jurnalul nu conține înregistrarea; engleza e „Artist Andru sent the material” și „The voice sample has arrived, 4 seconds.” (la o secundă „1 second”).
- Dacă o probă devine gata, atunci se anunță o singură dată: organizatorul „Proba artistului Andru e gata”, artistul „Proba ta e gata” cu legătura spre pagina lui.
- Dacă se aprobă, atunci organizatorul primește „Mesajul artistului Andru a fost aprobat”, artistul „Organizatorul a aprobat mesajul tău”.
- Dacă un cumpărător alege artistul, atunci notificarea de alegere e tăcută și nu conține adresa; vânzarea biletului e anunțată separat („Bilet nou vândut”).
- Dacă clipul unui cumpărător devine gata, atunci organizatorul primește „Clipul unui cumpărător e gata” cu „Mesajul de la Andru a ajuns pe biletul lui.” (fără prenumele cumpărătorului); cumpărătorul primește „Ai un mesaj de la Andru” cu legătura spre biletul lui; un alt bilet sau fără bilet nu primește nimic; nu se anunță „gata” când clipul eșuează sau e încă în lucru.

### 7.17 Grupul de teste «destinațiile probei aprobate»

- Dacă artistul e aprobat cu „Aprobă” singur, atunci destinațiile sunt doar „mesajele de mulțumire”, decizia e `{status: approved, by: organizator, at, reason: null}`, artistul e pentru cumpărători și nu s-a scris `mesaj.destinations`.
- Dacă destinațiile se aleg înainte de aprobare, atunci `NOT_APPROVED`; valori ca `altceva` sau un șir în loc de listă dau `BAD_DESTINATION`; aceeași alegere nu scrie nimic; „promo, thanks, content” se păstrează `thanks, content, promo`; eticheta e „Proba aprobată merge la: mesajele de mulțumire pentru cumpărători, echipa de conținut, promovare. Nu se publică nicăieri.” și apare organizatorului cu titlul „Destinațiile probei aprobate”; engleza este cea din 4.8; clientul nu o vede.
- Dacă „mesajele de mulțumire” se debifează, atunci cererea clipului și pregătirea primesc `NOT_FOR_BUYERS`, biletul rămâne `awaiting` cu `can_start` fals, nu se scrie nicio generare de tip `buyer`; la bifare la loc `can_start` e adevărat și clipul se poate cere; lista goală scrie „Proba aprobată nu merge nicăieri.”
- Dacă apelantul e artist, client, echipă sau fără sesiune, atunci alegerea și comutarea primesc `NEAUTORIZAT`; organizatorul alege `content, promo`; proprietarul comută `thanks` (rezultat `thanks, content, promo`); o valoare necunoscută dă `BAD_DESTINATION`.
- Dacă se ia o decizie nouă (respingere, apoi aprobare), atunci destinațiile se golesc la respingere și revin la „mesajele de mulțumire” la aprobare.

### 7.18 Grupul de teste «telecomanda: pașii mesajului» (faptele din acest modul)

- Dacă se citesc pașii, atunci niciun buton nu mai este „în așteptare”; pasul „pagina” are selfie, voce (telefon), organizator, artist; pasul „aprobarea” are „aprobă” și cele trei destinații; pasul „biletul” are coduri, bilet, organizator; „cumpărare” duce la `/magazin`; „arată biletul” are bilet și organizator; pașii cu mesajul sunt `pagina`, `aprobarea`, `cumparare`, `arata-bilet`, `biletul`.
- Dacă scena e trimisă la un bilet, atunci doar adresele `/bilet/<cod>` (cod de litere, cifre și liniuțe, până la 64 de caractere) sunt acceptate; `../consola`, `x/y`, `a b c`, `ș-bilet`, `%2e%2e` și 80 de caractere sunt refuzate; adresa `/bilet/<cod>/locatie` nu e adresă de bilet.
- Dacă se cere faptele telefonului, atunci pentru un nume neselectabil rezultatul e gol; pentru Andru fără nimic: `no_consent`, fără portret, fără voce, fără probă, fără bilet; apoi pe rând `no_portrait` cu voce adevărată, `awaiting_approval` cu portret, voce, probă gata, `approved` cu destinația `thanks`; un bilet cumpărat înainte de rularea curentă nu e „biletul din prezentare”, dar fără început al rulării e cel mai nou; fapta biletului conține doar prenumele, nu adresa și nu numele de familie; după cererea clipului starea e `queued`.
- Dacă se cheamă ruta de fapte fără sesiune, atunci 401; cu rolul de organizator, 403 fără să se citească nimic; cu parola proprietarului, 200, `no-store`, faptele corecte, și jurnalul nu crește.

### 7.19 Grupul de teste «cardul de pe bilet»

- Dacă biletul nu are artist ales, atunci cardul nu se desenează deloc.
- Dacă clipul e în lucru, atunci în ambele limbi se vede titlul „Mesajul tău se pregătește”, starea reală („Cererea a plecat spre HeyGen…”, apoi „HeyGen generează clipul…”), `data-status` corespunzător, niciun `<video>`, niciun identificator al serviciului.
- Dacă clipul așteaptă sesiunea, atunci titlul e „Se scrie mesajul tău”, apare propoziția cu cele 40 de secunde, `data-status="awaiting_script"`, nu se vede „Text scris de asistentul AI…”; după primirea cuvintelor titlul devine „Mesajul tău se pregătește” și starea `queued`.
- Dacă clipul e gata, atunci pagina desenată de server nu conține nicio adresă din magazie (`src="http…"`), titlul e „Mesajul tău de la Andru” și apare „Clipul e gata. Se cere adresa de redare…”.
- Dacă clipul a fost pregătit dinainte, atunci apare „Mesajul a fost pregătit dinainte de organizator, pentru numele tău.” (în engleză cu apostrof codificat).
- Dacă clipul a eșuat, atunci se vede „Mesajul nu a putut fi generat. Nu îți arătăm nimic în locul lui.”, fără mesajul serviciului și fără video; dacă acordul se retrage, apare „Andru și-a retras acordul. Mesajul nu se mai arată.” și nu se mai desenează playerul.
- Dacă artistul nu e aprobat, atunci cardul are `data-kind="awaiting"`, „Mesajul vine după ce organizatorul îl aprobă” și niciun player.

### 7.20 Grupul de teste «intrarea artistului»

- Dacă se deschide codul de artist de la `/qr` pentru `andru`, atunci sesiunea de rol este `artist` cu `sub` `andru`, aterizează pe `/artist/andru`, poate deschide `/artist/andru`, nu `/artist/playboi-carti` și nu `/demo/client`.
- Dacă se cere pagina lui Andru, atunci nu este un act din program (vederea de act e goală), cardul are starea `no_consent`, fără acord, fără portret, fără probă, folosire 0 din 30; pentru `playboi-carti` și un act din program (`trupa-nisipul-canta`) cardul nu există.
- Dacă se verifică dreptul la pagina `artist` pentru `andru`, atunci artistul lui, organizatorul și proprietarul pot; alt artist, client și fără sesiune nu.

### 7.21 Grupul de teste «clipul din telecomandă pentru prenumele clientului demo»

- Dacă un prenume se împătură, atunci „Ștefania”, „stefania”, „ȘTEFANIA ”, „  Ştefania Popescu” și „Stefania” dau toate `stefania`, „Ioana” diferă de „Oana”, iar goale, spații, „123”, nul și număr dau gol.
- Dacă există un clip făcut pentru „Ștefania”, atunci înainte de aprobare nu se dă; după aprobare se dă pentru „STEFANIA” și „Ştefania”; nu se dă pentru „Radu”, alt artist, altă limbă sau prenume gol; fără „mesajele de mulțumire” nu se dă nimănui.
- Dacă portretul se schimbă, textul se schimbă, clipul eșuează sau acordul se retrage, atunci clipul nu mai e dat.
- Dacă un clip e în lucru și altul gata, atunci cel gata are întâietate; un clip în lucru se dă și el.
- Dacă lipsește acordul (`NO_CONSENT`), portretul (`NO_PORTRAIT`), numele nu are litere (`NO_NAME`), limba e „de” (`BAD_LANG`), artistul e neselectabil (`ARTIST_NOT_AVAILABLE`), serviciul nu e legat (`NOT_CONNECTED`), limita 0 (`CAP_REACHED`), atunci pregătirea e refuzată și nu consumă nimic; altfel jobul e `buyer`, `prepared`, fără bilet și fără adresă, `premade_name` = `stefania`, `queued`, cu „Salut, Ștefania!”, ziua = 1; o a doua cerere (și cu „stefania”) întoarce același job, ziua rămâne 1.
- Dacă un bilet cu prenumele „stefania” cere clipul, atunci primește clipul gata, fără apel nou și fără consum, `premade` adevărat, legat de bilet, cu `mesaj.premade_attached` tăcut; clipul poate fi redat de cumpărător; a doua cumpărare cu același prenume primește un clip propriu, generat și numărat.
- Dacă prenumele e altul („Radu”), atunci cumpărătorul primește un clip nou cu „Salut, Radu!”, iar clipul din telecomandă rămâne fără bilet pentru clientul demo.
- Dacă artistul nu e aprobat la cumpărare, atunci biletul așteaptă (`awaiting`, `can_start` fals); după aprobare primește clipul făcut dinainte.
- Dacă cere un alt rol clipul din telecomandă, atunci organizatorul, clientul, echipa, alt artist și fără sesiune primesc `NEAUTORIZAT` și nu se apelează nimic; proprietarul îl cere (stare `processing`, `premade` adevărat, prenumele „Ștefania”); fără acord `NO_CONSENT`.
- Dacă telefonul întreabă faptele clientului demo, atunci fără clip: `{name: "Ștefania", clip: null}`; după cerere `queued`, apoi `processing`, apoi `ready` cu `attached` adevărat după legare la bilet; faptele cumpărării au `premade` adevărat; pentru „Oana” nu există clip.
- Dacă se citește numele clientului demo, atunci implicit este „Ioana”, se schimbă fără să miște scena (`rev` rămâne), se scrie în jurnal „Telecomanda: clientul demo se numește Ștefania.” (tăcută pentru organizator); „  ” și „42” sunt refuzate (`BAD_NAME`); „ștefania popescu” devine „ștefania”.
- Dacă prezentatorul apasă „Arată biletul”, atunci scena merge la cel mai nou bilet cumpărat în prezentare; fără cumpărare rămâne pe `/consola/mesaj-artist`; pasul „cumpărare” rămâne pe `/magazin`.
- Dacă coșul primește răspunsurile, atunci prenume gol dă `NAME_REQUIRED`, artist gol `ARTIST_REQUIRED`, „playboi-carti” `ARTIST_NOT_AVAILABLE`, nimic nu se păstrează la refuz; „ Ioana Pop ” se păstrează ca „Ioana”; alegerea biletului păstrează prenumele scris.

### 7.22 Grupul de teste «punte: limitele cuvintelor sesiunii»

- Dacă un text cu prenumele „Ioana”, data „8 iulie 2027”, pe un rând, de lungime bună, vine cu spații și rând nou la margine, atunci trece și se întoarce tăiat și neatins.
- Dacă valoarea nu e text (nedefinit, nul, număr, obiect, listă), atunci `SCRIPT_NOT_TEXT`.
- Dacă textul are sub 20 de caractere (și după tăiere), atunci `SCRIPT_TOO_SHORT`; la exact 280 trece; la 281 `SCRIPT_TOO_LONG`; exact 20 trece.
- Dacă prenumele lipsește, e lipit într-un cuvânt mai lung („Ioanamaria”), sau prenumele cerut e gol, atunci `SCRIPT_NO_NAME`; „IOANA” trece; „Ana” nu e găsit în „banană”; un nume cu apostrof („D'Angelo”) trece.
- Dacă data lipsește („opt iulie”, „8 iulie”) sau data cerută e goală, atunci `SCRIPT_NO_DATE`.
- Dacă textul conține `https://exemplu.test`, `www.exemplu` sau `exemplu.ro`, atunci `SCRIPT_URL`; cuvântul „www” singur trece; „@” (și în „andru@exemplu” sau „@andru”) dă `SCRIPT_AT`.
- Dacă textul conține „0722”, „Top 3” sau o cifră arabă din alt alfabet, atunci `SCRIPT_DIGITS`; data de două ori trece.
- Dacă textul are un rând nou, `\r\n`, tab, spațiu de linie următoare sau NUL înăuntru, atunci `SCRIPT_LINE_BREAK`.
- Dacă textul e în engleză, atunci trece (limba nu se verifică).

### 7.23 Grupul de teste «punte: comutatorul „cine scrie textul”»

- Dacă nimeni n-a ales, atunci sursa e `template`, vederea organizatorului o spune și citirea nu scrie nimic.
- Dacă artistul, clientul, echipa sau fără sesiune încearcă să schimbe sursa, atunci `NEAUTORIZAT`; organizatorul alege `session` de două ori și se scrie un singur eveniment (`organizator`, `{to: "session"}`); proprietarul revine la `template` și apoi cu o valoare necunoscută primește `BAD_SCRIPT_SOURCE`; în total două evenimente.
- Dacă magazia refuză scrierea pentru modul doar-citire, atunci `READ_ONLY`.
- Dacă se pornește de la zero, atunci sursa revine la `template`.

### 7.24 Grupul de teste «punte: cumpărarea în modul sesiune»

- Dacă un cumpărător cumpără cu sursa `session` și cheia configurată, atunci jobul e `awaiting_script`, `script_by` gol, `video_id` gol, termen = cumpărare + 40 000 ms; serviciul n-a fost apelat (doar proba), ziua a numărat 2; biletul spune `awaiting_script`; o a doua cerere întoarce același job și ziua rămâne 2.
- Dacă se citește coada, atunci are exact un element cu `id`, „Andru”, prenumele, `ro`, „8 iulie 2027”, textul aprobat completat și termenul; nu conține adresa, codul biletului sau portretul; după termen coada e goală.
- Dacă cheia lipsește, e goală, e doar spații sau e „scurta”, atunci modul sesiune nu schimbă nimic: clipul merge la serviciu cu textul aprobat (`script_by` = `template`) și coada e goală.
- Dacă sursa e `template` și cheia există, atunci clipul merge direct la serviciu.
- Dacă se cere proba sau clipul pregătit în modul sesiune, atunci rămân pe textul aprobat și nu așteaptă; coada e goală.
- Dacă limita zilei (1) sau `ai_off` sunt active, atunci cumpărarea în modul sesiune primește `CAP_REACHED` (cu `detail` „1”) respectiv `AI_OFF` și nu se creează niciun job.

### 7.25 Grupul de teste «punte: cuvintele sesiunii»

- Dacă se trimite un text bun la 5 secunde după cumpărare, atunci răspunsul este `{ ok: true, id, status: "processing" }`, serviciul primește exact acele cuvinte cu portretul și cheia de idempotență = id-ul jobului, jobul are `script_by` = `session`, `video_id` = `video-2`, `queued_at`; jurnalul are `mesaj.script_received` cu `session` și `{job}` și nu conține cuvintele; ziua rămâne 2; după „gata”, statusul are `script_by` = `session`, cardul de pe bilet și vederea organizatorului arată textul.
- Dacă se trimite al doilea text pentru același clip, atunci „nu mai așteaptă” cu starea `processing`; serviciul a primit o singură cerere pentru acest clip; un singur eveniment.
- Dacă textul încalcă o limită (adresă web, prenume străin), atunci refuz cu motivul (`SCRIPT_URL`, `SCRIPT_NO_NAME`), jobul rămâne `awaiting_script` și un text corectat trece.
- Dacă id-ul nu e al unui clip de cumpărător (necunoscut sau proba), atunci „nu există”.
- Dacă `ai_off` e pus, atunci `AI_OFF`; dacă `read_only` e pus, atunci `READ_ONLY`; jobul rămâne în așteptare; după ridicare, textul trece.
- Dacă acordul s-a retras între timp, atunci `NO_CONSENT` și nu se apelează serviciul.
- Dacă serviciul refuză după primirea textului, atunci „serviciu” cu `HEYGEN_ERROR`, „invalid_parameter: no” și starea `failed`, jobul e `failed` cu `script_by` = `session`, iar ziua scade la 1.
- Dacă textul vine la termen exact, atunci „târziu” (`DEADLINE_PASSED`) și jobul rămâne în așteptare.

### 7.26 Grupul de teste «punte: revenirea la textul aprobat»

- Dacă se întreabă starea cu o milisecundă înainte de termen, atunci nimic nu se schimbă; la termen, jobul devine `processing` cu textul aprobat (`script_by` = `template`, `queued_at` = termen), serviciul primește acel text, există un singur `mesaj.script_fallback` cu `{job}` și ziua rămâne 2; un text al sesiunii venit apoi primește „nu mai așteaptă” cu `processing`.
- Dacă trei apelanți întreabă în același moment (două statusuri și pagina biletului), atunci serviciul e apelat o singură dată și există un singur eveniment de revenire.
- Dacă pagina biletului se desenează înaintea termenului, atunci nu schimbă nimic; după termen, apelanți fără drept (fără sesiune, alt client, artist) nu schimbă nimic, iar cumpărătorul acelui bilet îl mută în `processing` cu `script_by` = `template`.
- Dacă pagina a rămas închisă 5 minute, atunci revenirea are loc la prima întrebare și jobul nu e dat pierdut pe loc (pornirea se numără de la revenire).
- Dacă `ai_off` e pus la termen, atunci jobul eșuează cu `AI_OFF`, serviciul nu e apelat, ziua scade la 1, evenimentul de revenire are `refused: "AI_OFF"`.
- Dacă `read_only` e pus pentru o sesiune de rol la termen, atunci jobul rămâne în așteptare; după ridicare, o întrebare îl mută în `processing`.

### 7.27 Grupul de teste «punte: rutele»

- Dacă cheia nu e configurată (lipsă, goală, „scurta”), atunci ambele rute răspund 404, indiferent de antet, și jobul nu se schimbă.
- Dacă antetul lipsește, e gol, e doar cheia, `Basic <cheie>`, `bearer <cheie>`, `Bearer ` fără cheie, altă cheie, cheia cu un caracter în plus sau în minus, sau două spații, atunci 401 `{ ok: false, code: "NEAUTORIZAT" }` și nimic nu se citește sau se schimbă; verificarea întoarce „ok”, „oprit” sau „refuzat” după caz.
- Dacă cheia e bună, atunci coada răspunde 200 cu `Cache-Control: no-store` și un singur job cu exact cele șapte câmpuri (`approved_text`, `artist`, `buyer_name`, `date_label`, `deadline`, `id`, `lang`).
- Dacă se trimit texte la rută, atunci unul cu „@” primește 422 `{ ok: false, code: "SCRIPT_AT", status: "awaiting_script" }`; `{}`, număr, listă și `null` primesc 422; „nu e json” 400; 9 000 de caractere 413; un id necunoscut 404; id-ul `..` 404; un text bun 200 `{ ok: true, id, status: "processing" }` cu `no-store`; al doilea 409 `{ ok: false, code: "NOT_AWAITING", status: "processing" }`; serviciul a fost apelat de două ori în total (proba și clipul).
- Dacă `ai_off` e pus, atunci 423; după termen 409 `{ ok: false, code: "DEADLINE_PASSED", status: "awaiting_script" }`; dacă serviciul nu poate fi contactat, atunci 502 cu `HEYGEN_ERROR` și starea `failed`.

### 7.28 Grupul de teste «punte: poarta site-ului»

- Dacă se cere `/api/punte/mesaj` sau `/api/punte/mesaj/<id>` fără cookie, atunci poarta lasă să treacă (cheia punții e singura credențială).
- Dacă se cere un vecin al celor două căi (`/api/punte`, `/api/punte/`, `/api/punte/altceva`, `/api/punte/mesaj/`, `/api/punte/mesaj/a/b`, `/api/punte/mesajx`, `/api/punte/mesaj/..`, `/api/punte/mesaj/..%2Fgraphql`, `/api/punte/mesaj/%2e%2e`, `/api/punte/mesaj/a;b`, `/api/punte/mesaj/a b`, `/API/punte/mesaj`, `/api/mesaj-artist/status`, `/api/graphql`), atunci rămâne în spatele parolei; `/api/punte/altceva` primește „neautorizat”.
- Dacă site-ul nu e configurat (fără parolă în producție), atunci nu servește nimic, nici puntea („indisponibil”).

### 7.29 Scenariul de browser 32: „Mesajul artistului” fără cheie HeyGen (server cu cheia punții goală)

- Dacă artistul deschide `/artist/andru` pe telefon (390 px) în română și engleză, atunci vede titlul „Andru”, nota „Artistul demo: chipul și vocea sunt ale lui, folosite cu acordul lui.”, cardul cu titlul „Mesajul tău pentru fani”, avertismentul „HeyGen nu este legat” cu „Lipsește: HEYGEN_API_KEY, HEYGEN_VOICE_ID…”, „Nicio voce setată: lipsește HEYGEN_VOICE_ID.”, starea „Fără acord”, butonul de probă inactiv, folosirea „Generări azi: 0 din 30”, previzualizări care conțin „Maria” și „8 iulie 2027” (EN „8 July 2027”) fără acolade, niciun `<video>`, nicio derulare pe orizontală și nicio eroare în consolă.
- Dacă artistul dă acordul fără cheie (pe ecran lat), atunci butonul e inactiv până se bifează căsuța, apare „Acord dat pe …”, starea devine „Lipsește portretul”, proba rămâne inactivă și avertismentul rămâne; deschiderea `/consola/mesaj-artist` de către artist dă 403.
- Dacă cumpărătorul deschide `/demo/client` în română și engleză, atunci vede grupul „Artistul tău preferat” cu „Andru” (activ, „artistul demo”, nebifat) și „Playboi Carti” (inactiv, „Așteaptă acordul artistului”), niciun video, fără derulare pe orizontală; fără alegere formularul nu pleacă; fără verificarea browserului serverul răspunde „Alege artistul tău preferat.” și nu se cumpără nimic; cu alegerea, biletul se cumpără și cardul are `data-kind="awaiting"`, titlul „Mesajul tău de la Andru” și „Ai ales Andru. Mesajul vine după ce organizatorul îl aprobă. Până atunci nu se generează nimic.”, fără video și fără clip.
- Dacă organizatorul deschide `/consola/mesaj-artist`, atunci titlul e „Mesajul artistului”, legătura din meniu duce acolo, se vede „Lipsește: HEYGEN_API_KEY, HEYGEN_VOICE_ID…”, „Generări azi: 0 din 30”, linia de acord arată „artist”, starea „Lipsește portretul”, „Nicio probă pentru textul și portretul de acum.”, nu există „Aprobă”, „Pregătește mesajul…” e inactiv, „Playboi Carti” arată „Așteaptă acordul artistului” și „…Rândul rămâne închis.” fără butoane, „Cumpărători care au ales un artist neaprobat încă: <n>” (n cel puțin 2), nu există clipuri și niciun video; pe `/qr?act=andru` apare codul artistului „Andru (artistul demo)”; pe telefon, în engleză, pagina are „HeyGen is not connected”, „Waiting for the artist's consent” și nicio derulare pe orizontală.
- Dacă nu există sesiune, atunci statusul răspunde 401; clientul care trimite un portret primește 403 `NEAUTORIZAT` și nu poate citi statusul unui clip care nu e al lui (403); artistul cu acord și fără cheie primește 503 `NOT_CONNECTED` cu `detail` `HEYGEN_API_KEY` și pagina spune în continuare „Niciun portret trimis.”

### 7.30 Scenariul de browser 33: puntea către sesiune (server cu cheia punții și modul fals)

- Dacă se cere coada fără sesiune, atunci fără cheie 401 `{ ok: false, code: "NEAUTORIZAT" }`, cu cheie greșită sau altă schemă 401; cu cheia corectă 200 `{ jobs: [] }` cu `no-store`; trimiterea către un id inexistent cu cheia corectă dă 404; orice altă cale (`/api/punte`, `/api/punte/altceva`, `/api/punte/mesaj/a/b`, `/api/graphql`, statusul) rămâne 401 cu aceeași cheie; pagina organizatorului cu cheia în antet duce la parolă.
- Dacă artistul dă acordul, trimite portretul (cu un JPEG de test) și cere proba, atunci starea trece prin „Lipsește proba” la „Așteaptă aprobarea organizatorului”.
- Dacă organizatorul deschide consola, atunci vede cardul „Cine scrie textul”, explicațiile cu „40 de secunde”, nu vede avertismentul de cheie, comutatorul e pe „Textul aprobat”; aprobă; alege „Asistentul din sesiune” și `data-value` devine `session`.
- Dacă un cumpărător cumpără pe telefon, atunci biletul are `data-status="awaiting_script"`, titlul „Se scrie mesajul tău”, nota cu cele 40 de secunde, niciun video și nicio derulare pe orizontală.
- Dacă sesiunea citește coada, atunci are un singur job cu cele șapte câmpuri, `artist` „Andru”, limba `ro`, „8 iulie 2027”, un prenume, textul aprobat care conține prenumele și data, un termen în viitor și nicio adresă; un text cu „@” este refuzat cu 422 `SCRIPT_AT` și biletul rămâne în așteptare; un text bun este primit (200, `processing`), al doilea primește 409 `NOT_AWAITING`, coada devine goală.
- Dacă biletul se reîmprospătează singur, atunci clipul ajunge `ready` în cel mult 30 de secunde, titlul e „Mesajul tău de la Andru”, eticheta e „Mesaj generat cu AI, cu acordul artistului”, și apare „Text scris de asistentul AI, în limitele aprobate de organizator” (și în engleză); organizatorul vede în rândul clipului sursa „Text: scris de asistentul din sesiune” (`data-source="session"`) și textul exact; la final alegerea revine la „Textul aprobat”.

### 7.31 Scenariul de browser 35: telecomanda, de la voce la biletul juratului (server cu modul fals; patru browsere)

- Dacă prezentatorul trece la pasul „pagina”, atunci ecranul de scenă merge la `/artist/andru` în 5 secunde, telefonul arată „Ecranul a urmat”, faptele spun „Mesajul artistului Andru: Fără acord.”; artistul (cu microfon fals) dă acordul, trimite portretul prin rută (200 `{ ok: true }`), înregistrează (apare „Se înregistrează: <1-9> s din 10”), oprește, ascultă (sursa audio începe cu `blob:`) și trimite organizatorului; scena arată singură „Mostra de voce a fost trimisă organizatorului pe …”, starea „Lipsește proba” și nota despre vocea pregătită; telefonul arată „Portretul a sosit. Mostra de voce a sosit. Proba nu e gata încă.”; după „Generează proba”, starea trece la „Așteaptă aprobarea organizatorului”, apare notificarea „Proba ta e gata” o dată, iar telefonul spune „Proba e gata.” și „Mesajul artistului Andru: Așteaptă aprobarea organizatorului.”
- Dacă prezentatorul trece la pasul „aprobarea”, atunci scena merge la `/consola/mesaj-artist`, rândul lui Andru arată „Așteaptă aprobarea organizatorului”, nota „Artistul Andru a trimis materialele.”, `data-portrait` și `data-voice` `yes`, nu există alegerea destinațiilor, iar „Nicio echipă nu a primit proba.” e vizibil; pe telefon „Aprobă proba” e activ, iar cele trei destinații sunt inactive; după apăsare telefonul scrie „Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.”, scena primește o dată „Mesajul artistului Andru a fost aprobat”, starea devine „Aprobat”, alegerea are `data-value="thanks"` cu „Mesajele de mulțumire” bifat și celelalte nu, butonul de aprobare devine inactiv și `data-on`.
- Dacă prezentatorul bifează „Echipa de conținut” și „Promovare” pe telefon, atunci telefonul scrie „Echipa de conținut: bifat.” și „Promovare: bifat.”, butoanele au `aria-pressed` adevărat, alegerea de pe scenă devine `thanks,content,promo`, cardurile „Echipa de conținut: proba aprobată a artistului Andru…” și cel al promovării conțin „Nu se publică nicăieri”; debifarea promovării scrie „Promovare: debifat.” și cardul dispare; bifarea din caseta organizatorului de pe scenă se vede și pe telefon.
- Dacă prezentatorul trece la pasul „biletul”, atunci telefonul arată „Niciun bilet cumpărat încă în prezentarea asta.” și butonul biletului e inactiv; un jurat cumpără un bilet cu Andru ales; organizatorul primește „Bilet nou vândut”, clipul biletului ajunge `ready` în cel mult 40 de secunde cu eticheta AI, apoi „Clipul unui cumpărător e gata” cu „Mesajul de la Andru a ajuns pe biletul lui.”; telefonul arată „Ultimul bilet cumpărat: <prenume>, cu artistul Andru.”, „Clipul lui: Gata.”; „Biletul cumpărat de <prenume> e pe ecran.” duce scena la `/bilet/<cod>` în 5 secunde, unde clipul e `ready` cu eticheta AI și bannerul de demo; niciun browser nu are erori de consolă sau cereri eșuate în afara adresei de clip oprite.

### 7.32 Scenariul de browser 40: selfie, clipul făcut dinainte și cumpărarea din magazin (server cu modul fals; părțile acestui modul)

- Dacă prezentatorul pregătește prezentarea, atunci numele clientului demo este „Ioana” până îl schimbă (buton de salvare inactiv cât nu e schimbat; după salvare „Clientul demo se numește Ștefania.” și rămâne și după reîncărcare).
- Dacă artistul trimite selfie-ul, atunci mesajul este „Portretul a ajuns. A pornit generarea probei pentru organizator și a clipului pentru Ștefania.”, pagina artistului de pe scenă arată „Portret trimis la HeyGen pe …”, iar faptele telefonului spun pentru clip „Clipul pentru Ștefania: gata.” (cu nota că îl dă aprobarea) numai după ce serviciul a spus „gata”.
- Dacă organizatorul aprobă de pe telefon, atunci faptele spun „Clipul pentru Ștefania: gata.”
- Dacă clientul demo cumpără din magazin cu prenumele „Ștefania”, atunci câmpul de prenume e completat, „Playboi Carti” este inactiv, fără artist apare „Alege artistul tău preferat.” și coșul nu trece; cu Andru ales, plata arată „Mesaj de la Andru pentru Ștefania, pe bilet.”; biletul se deschide cu clipul deja `ready`, cu „Mesajul a fost pregătit dinainte de artist, pentru prenumele tău.” și eticheta AI, iar folosirea zilei nu a crescut.
- Dacă prezentatorul apasă „Arată biletul”, atunci scena merge la `/bilet/<cod>` cu clipul `ready`, iar telefonul spune „Ultimul bilet cumpărat: Ștefania, cu artistul Andru.” și „Clipul lui: Gata.”.
- Dacă se cumpără cu alt prenume („Radu”), atunci biletul nu are nota „pregătit dinainte”, clipul ajunge `ready` în cel mult 40 de secunde și folosirea zilei crește.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Mesajul artistului” al aplicației Cue Drop, exact după fișierul „Modulul 35: Mesajul artistului (avatar video și voce)”. Aplicația are deja poarta cu roluri și sesiunile de rol (modulul 01), magazia de date cu jurnal de evenimente, comutatoarele `ai_off` și `read_only` și colecția `mesaj_artist` (modulul 02), cadrul cu limba RO/EN (modulul 03), datele demo cu biletul de o zi de pe 8 iulie 2027 și cu resetarea (modulul 04), notificările live (modulul 11), cumpărarea cu coș și bilet (modulele 24 și 25) și pagina artistului (modulul 29). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date”, regulile de acces din „05-roluri-si-acces” și integrările din „06-integrari”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele** (secțiunea 4): înregistrările din colecția `mesaj_artist` cu cheile din 4.1, câmpurile din 4.2 până la 4.4, starea calculată din 4.5, constantele din 4.6, datele demo din 4.7 (lista artiștilor, textele implicite, textul acordului cu versiunea).
> 2. **Domeniul** (secțiunea 5.1, regulile MSA-01 până la MSA-36): lista artiștilor, textul și locurile de completat (MSA-04 până la MSA-06), acordul și retragerea (MSA-02, MSA-03), portretul și mostra de voce (MSA-07, MSA-08), poarta și limita zilnică (MSA-09, MSA-10), proba și decizia (MSA-11, MSA-12), destinațiile (MSA-13), alegerea și clipul cumpărătorului (MSA-14 până la MSA-17), clipul din telecomandă (MSA-20), stările jobului (MSA-18), redarea (MSA-22). Fiecare operație este o funcție pură pe magazie, cu ceasul primit ca valoare, care întoarce o valoare sau un refuz cu cod; verificările, în ordinea din reguli.
> 3. **Clientul HeyGen** (secțiunea 5.8 și 6.1): trei operații, cheia doar pe server, 25 de secunde, cheie de idempotență, reducerea statusurilor, erori fără cheie; clientul se injectează, ca testele să nu atingă rețeaua. Adaugă înlocuitorul din 4.7 (modul fals, MSA-34).
> 4. **Operațiile cu apelant** (secțiunile 5.2 până la 5.5 și 5.9): fiecare operație primește apelantul ca valoare, verifică rolul (secțiunea 2), rezervă într-o scriere scurtă, cheamă serviciul în afara scrierii și înregistrează răspunsul într-o a doua scriere (MSA-25, MSA-32); interogarea de stare în ordinea din 5.5.
> 5. **Rutele** (secțiunea 5.6): status, portret, voce (POST și GET) cu codurile și corpurile exacte; apoi puntea (secțiunea 5.7, MSA-26 până la MSA-29): sursa textului, `awaiting_script`, coada, trimiterea, revenirea, autentificarea cu cheia și scutirea căilor exacte de parolă.
> 6. **Notificările** (secțiunea 3.7, MSA-30): evenimentele din 4.8 și textele lor, pentru organizator, artist și cumpărător.
> 7. **Ecranele** (secțiunea 3): cardul artistului cu înregistratorul de voce (3.1, 3.2), consola organizatorului (3.3), playerul de clip (3.4), cardul de pe bilet (3.5) și, în modulele 24 și 25, alegerea artistului la cumpărare (3.6); toate textele RO și EN exact, `data-testid`-urile exacte, stările goale, de eroare și de telefon.
> 8. **Reîmprospătarea** (MSA-36) și legăturile cu celelalte module: telecomanda citește faptele din 4.9 (modulul 34); pornirea de la zero golește colecția (modulul 04).
>
> Reguli care nu se încalcă: nimic nu se generează fără acordul înregistrat al artistului și fără aprobarea organizatorului; nimic nu se păstrează din imaginea portretului sau din adresele de redare, iar browserul nu primește niciodată identificatori ai serviciului video sau cheia; un bilet are cel mult un clip; limita zilnică și comutatoarele `ai_off` și `read_only` se aplică la fiecare generare; clipul arată mereu eticheta „Mesaj generat cu AI, cu acordul artistului”; nimic nu se publică nicăieri; un cumpărător nu vede niciodată cuvintele de eroare ale serviciului; textele sunt cele din document, fără liniuțe lungi; nu folosi fișiere sau cod din versiuni anterioare ale aplicației. Scrie câte un test pentru fiecare linie din secțiunea 7, cu datele din 4.7; ești gata când toate trec, inclusiv scenariile de browser 32, 33 și 35 pe serverul de test cu modul fals.

## 9. Prioritate la demo

**Bonus.** Este singurul loc din demo unde chipul și vocea unui artist ajung la un cumpărător, deci arată clar două lucruri: AI folosit cu acord și aprobare, și un bilet care conține un clip cu prenumele cumpărătorului. Dar cere o cheie externă (HeyGen) și credite, iar toată logica de siguranță (acord, aprobare, limită, comutatoare) se poate arăta și cu modul fals. Fără el demo-ul rămâne întreg: biletul și restul modulelor nu depind de acest modul.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | profilul artistului cu acordul, textul și locurile de completat, starea calculată; proba și aprobarea (cu modul fals); cardul artistului și pagina organizatorului cu „Aprobă”/„Respinge”; alegerea artistului la cumpărare; cardul de pe bilet cu starea și clipul din modul fals; limita zilnică și comutatoarele | 5 ore |
| Bun | clientul HeyGen real cu cheie (portret, video, status, adrese proaspete), portretul micșorat în browser, playerul cu sondaj la 4 secunde, retragerea acordului, destinațiile și lista echipelor, mostra de voce cu înregistratorul, notificările organizatorului, „Pregătește mesajul pentru clientul demo” | plus 4 ore |
| Complet | puntea către sesiune (comutator, coadă, trimitere, revenire, cheie, scutire de parolă), clipul din telecomandă pentru prenumele clientului demo și faptele pentru telefon, răspunsurile din coș, scripturile de pe Mac, scenariile de browser 32, 33 și 35 | plus 4 ore |
